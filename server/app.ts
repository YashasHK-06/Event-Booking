import {eventRetired} from "../src/lib/domain/tier-capacity.mjs";
import {activeHolds,replaceHold,heldByOthers} from "../src/lib/domain/holds.mjs";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {randomUUID,createHash,createHmac,timingSafeEqual} from "node:crypto";
import {adminSetupAllowed} from "../src/lib/domain/access-policy.js";
import {bookingPrice} from "../src/lib/domain/pricing.js";
import {checkoutMatches,scopeCollection,canDemoAccess} from "../src/lib/domain/checkout-policy.js";
import {Binary} from "mongodb";
import {database} from "./mongo.js";
import {eventInputSchema,bookSchema,addSeatsSchema,authSchema} from "../src/lib/api/contract.js";
import {seatIds,chooseSeats} from "../src/lib/domain/seat-plan.mjs";
import {externalEvents} from "./external.js";
import {ensureDemoInventory} from "./demo-inventory.js";
import {curated,filterCatalogue} from "../src/lib/curated.js";
export const app=express();
app.disable("x-powered-by");
app.use((req,res,next)=>{const url=new URL(req.url,"http://localhost");const path=url.searchParams.get("__route");if(path){url.pathname="/api/"+path.replace(/^\/+/,"");url.searchParams.delete("__route");req.url=url.pathname+url.search}res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Cache-Control","no-store");next()});
app.use(express.json({limit:"64kb"}));
const problem=(status:number,message:string)=>Object.assign(new Error(message),{status});
const wrap=(fn:any)=>(req:any,res:any,next:any)=>Promise.resolve(fn(req,res)).catch(next);
const reducedSeats=(e:any)=>eventRetired(e,[...(e.occupied||[]),...activeHolds(e.holds).flatMap(h=>h.seats)]);
const publicEvent=(e:any)=>{const {_id,occupied,holds,...event}=e;return {...event,availableSeats:Math.max(0,event.availableSeats-reducedSeats(e).length)}};
const verificationCode=(b:any)=>createHmac("sha256",process.env.JWT_SECRET!).update("afterhours-ticket-v1:"+b.id+":"+b.ticketRef).digest("hex");
const publicBooking=(b:any)=>{const {_id,userId,...booking}=b;return {...booking,...(b.paymentStatus==="simulated_paid"?{verificationCode:verificationCode(b)}:{})}};

const clean=(v:unknown)=>typeof v==="string"?v.trim():"";
const escapeRegex=(v:string)=>v.replace(/[.*+?^$\u007b\u007d()|[\]\\]/g,"\\$&");
const parsed=(schema:any,input:unknown)=>{const p=schema.safeParse(input);if(!p.success)throw problem(422,p.error.issues[0]?.message||"Invalid input");return p.data};
const cfg=()=>!!process.env.MONGODB_URI&&(process.env.JWT_SECRET||"").length>=32;
function sign(user:any){return {user:{id:user.id,email:user.email,role:user.role,demo:!!user.demo},session:{accessToken:jwt.sign({sub:user.id,...(user.demo?{scope:"demo-admin"}:{})},process.env.JWT_SECRET!,{expiresIn:user.demo?"1h":"8h",algorithm:"HS256"}),refreshToken:""}}}
const demoUser=(id:string)=>({id,email:"demo@afterhours.invalid",role:"admin",demo:true});
app.use((req:any,res,next)=>{
 const token=req.get("authorization")?.replace(/^Bearer /,"");
 if(token&&cfg())try{
  const claims=jwt.verify(token,process.env.JWT_SECRET!,{algorithms:["HS256"]});
  if(typeof claims!=="string"&&claims.scope==="demo-admin"&&typeof claims.sub==="string"&&claims.sub.startsWith("demo-admin:")){
   if(!canDemoAccess(req.method,req.path,req.query.scope==="all")||req.path==="/api/media/upload")return res.status(403).json({error:"Demo administrators can only manage isolated demo events and venues."});
   req.demoAdmin=demoUser(claims.sub);
  }
 }catch{}
 next();
});
async function scopedDatabase(req:any){
 const connection=await database();
 if(!req.demoAdmin)return connection;
 const db=new Proxy(connection.db,{get(target,key){if(key==="collection")return (name:string)=>target.collection(scopeCollection(name,true));const v=Reflect.get(target,key,target);return typeof v==="function"?v.bind(target):v}});
 return {...connection,db};
}

async function caller(req:any,admin=false){if(req.demoAdmin)return req.demoAdmin;const token=req.get("authorization")?.replace(/^Bearer /,"");if(!token)throw problem(401,"Sign in required");let id;try{id=jwt.verify(token,process.env.JWT_SECRET!,{algorithms:["HS256"]}).sub}catch{throw problem(401,"Invalid or expired token")}const {db}=await database();const user=await db.collection("users").findOne({id});if(!user)throw problem(401,"Account not found");if(admin&&user.role!=="admin")throw problem(403,"Admin access required");return user}
function queryFilter(q:any){const f:any={status:"published",startsAt:{$gt:new Date().toISOString()}};if(clean(q.city)&&q.city!=="All cities")f.city=clean(q.city);if(clean(q.category))f.category=q.category==="Sports"?{$in:["Sports","Cricket","Football","Hockey","Marathons","Racing","Go-karting"]}:clean(q.category);if(clean(q.q)){const rx=new RegExp(escapeRegex(clean(q.q).slice(0,150)),"i");f.$or=[{title:rx},{description:rx},{venueName:rx},{code:rx}]}if(clean(q.venue))f.venueName=new RegExp(escapeRegex(clean(q.venue).slice(0,150)),"i");if(clean(q.from)&&Number.isFinite(Date.parse(q.from)))f.startsAt.$gte=new Date(q.from).toISOString();if(clean(q.to)&&Number.isFinite(Date.parse(q.to)))f.startsAt.$lte=new Date(q.to).toISOString();if(clean(q.minPrice)&&Number.isFinite(Number(q.minPrice)))f.priceMinor={$gte:Number(q.minPrice)};if(clean(q.maxPrice)&&Number.isFinite(Number(q.maxPrice)))f.priceMinor={...(f.priceMinor||{}),$lte:Number(q.maxPrice)};return f}
app.get("/api/health",wrap(async(_req:any,res:any)=>{let connected=false;if(cfg())try{const {db}=await database();await db.command({ping:1});connected=true}catch{}res.json({status:"ok",databaseConfigured:connected,adminSetupConfigured:!!process.env.ADMIN_SETUP_EMAIL&&/^[a-f0-9]{64}$/i.test(process.env.ADMIN_SETUP_CODE_SHA256?.trim()||""),externalConfigured:!!process.env.TICKETMASTER_API_KEY})}));
app.get("/api/discover",wrap(async(req:any,res:any)=>{
 let external:any[]=[];let externalError=false;
 try{external=await externalEvents(req.query)}catch{externalError=true}
 const sources=[...curated,...external];
 if(cfg()){
  const {db}=await database();
  // Persist source-based demo events without resetting existing seats or bookings.
  await ensureDemoInventory(db,sources);
  const own=(await db.collection("events").find(queryFilter(req.query)).sort({startsAt:1}).limit(500).toArray()).map(publicEvent);
  return res.json({events:own,externalError,databaseConfigured:true});
 }
 res.json({events:filterCatalogue(sources,req.query),externalError,databaseConfigured:false});
}));
app.get("/api/discover/event/:id",wrap(async(req:any,res:any)=>{
 const key=clean(req.params.id).slice(0,150);
 if(cfg()){
  const {db}=await database();
  const source=curated.find(e=>e.id===key);
  if(source)await ensureDemoInventory(db,[source]);
  const event=await db.collection("events").findOne({status:"published",$or:[{id:key},{code:key.toUpperCase()}]});
  if(event)return res.json({event:publicEvent(event),databaseConfigured:true});
  if(await db.collection("events").findOne({status:"deleted",$or:[{id:key},{code:key.toUpperCase()}]}))throw problem(404,"Event not found");
 }
 const external=curated.find(e=>e.id===key);
 if(external)return res.json({event:external,databaseConfigured:cfg()});
 throw problem(404,"Event not found");
}));
app.use("/api",(req,res,next)=>{if(!cfg()){res.status(503).json({error:"MongoDB is not configured. Booking is unavailable."});return}next()});
app.post("/api/auth/register",wrap(async(req:any,res:any)=>{const a=parsed(authSchema,req.body),{db}=await database();if(process.env.ADMIN_SETUP_EMAIL?.trim().toLowerCase()===a.email.toLowerCase())throw problem(403,"Use the administrator portal for this email");const user={id:randomUUID(),email:a.email.toLowerCase(),name:a.name||"",role:"customer",passwordHash:await bcrypt.hash(a.password,12)};await db.collection("users").insertOne(user);res.status(201).json({...sign(user),confirmationRequired:false})}));
app.post("/api/auth/admin/register",wrap(async(req:any,res:any)=>{
 const a=parsed(authSchema,req.body);
 const code=req.body?.setupCode,expected=process.env.ADMIN_SETUP_CODE_SHA256?.trim().toLowerCase(),owner=process.env.ADMIN_SETUP_EMAIL?.trim();
 if(!owner||!expected||!/^[a-f0-9]{64}$/.test(expected))throw problem(503,"Administrator setup is not configured. Contact the site owner.");
 const actual=typeof code==="string"?createHash("sha256").update(code.trim()).digest("hex"):"";
 if(actual.length!==64||!timingSafeEqual(Buffer.from(actual,"hex"),Buffer.from(expected,"hex"))||!adminSetupAllowed(a.email,actual,owner,expected))throw problem(403,"Incorrect administrator setup credentials. Check your email and setup code.");
 if(a.password.length<12||Buffer.byteLength(a.password,"utf8")>72)throw problem(422,"Use an administrator password of at least 12 characters and at most 72 bytes");
 const {db}=await database();
 if(await db.collection("users").findOne({role:"admin"}))throw problem(409,"Administrator setup is already complete. Sign in instead.");
 const user={id:randomUUID(),email:a.email.toLowerCase(),name:a.name||"Administrator",role:"admin",passwordHash:await bcrypt.hash(a.password,12)};
 await db.collection("users").insertOne(user);
 res.status(201).json(sign(user));
}));
app.post("/api/auth/login",wrap(async(req:any,res:any)=>{const a=parsed(authSchema,req.body),{db}=await database();const user=await db.collection("users").findOne({email:a.email.toLowerCase()});if(!user||!await bcrypt.compare(a.password,user.passwordHash))throw problem(401,"Incorrect email or password");res.json(sign(user))}));
app.post("/api/auth/demo-admin",wrap(async(_req:any,res:any)=>{
 if(process.env.DEMO_ADMIN_ENABLED==="false")throw problem(403,"Demo administrator access is disabled");
 const {db,client}=await database();
 await client.withSession(async session=>session.withTransaction(async()=>{
  const marker=await db.collection("demo_settings").findOne({key:"seed-v1"},{session});
  if(marker)return;
  await db.collection("demo_settings").insertOne({key:"seed-v1"},{session});
  const venue={id:"00000000-0000-4000-8000-000000000001",name:"AfterHours Demo Arena",city:"Bengaluru",address:"Illustrative venue",capacity:500,isStadium:true};
  await db.collection("demo_venues").insertOne(venue,{session});
  await db.collection("demo_events").insertOne({id:randomUUID(),code:"RECRUITER-DEMO",title:"AfterHours Recruiter Showcase",description:"Isolated demonstration event for assessment reviewers.",category:"Music",city:venue.city,venueId:venue.id,venueName:venue.name,isStadium:false,startsAt:new Date(Date.now()+30*86400000).toISOString(),priceMinor:99900,currency:"INR",totalSeats:150,availableSeats:150,occupied:[],status:"published",isDemo:true,imageUrl:null},{session});
 }));
 res.json(sign(demoUser("demo-admin:"+randomUUID())));
}));
app.get("/api/auth/me",wrap(async(req:any,res:any)=>{const u=await caller(req);res.json({id:u.id,email:u.email,role:u.role,demo:!!u.demo})}));
app.get("/api/events/search",wrap(async(req:any,res:any)=>{await caller(req);const {db}=await database();res.json({events:(await db.collection("events").find(queryFilter(req.query)).sort({startsAt:1}).limit(500).toArray()).map(publicEvent)})}));
app.get("/api/events",wrap(async(req:any,res:any)=>{await caller(req,req.query.scope==="all");const {db}=await scopedDatabase(req);res.json({events:(await db.collection("events").find(req.query.scope==="all"?{status:{$ne:"deleted"}}:queryFilter(req.query)).sort({startsAt:1}).limit(500).toArray()).map(publicEvent)})}));
async function eventData(body:any,db:any){const e=parsed(eventInputSchema,body);if(e.totalSeats>100000||e.priceMinor>100000000)throw problem(422,"Capacity or price exceeds limit");if(Date.parse(e.startsAt)<=Date.now())throw problem(422,"Event must start in the future");const v=e.venueId?await db.collection("venues").findOne({id:e.venueId}):null;if(e.venueId&&!v)throw problem(422,"Venue not found");if(v&&v.city!==e.city)throw problem(422,"Venue city must match");return {...e,venueName:v?.name||null,isStadium:v?.isStadium||false,currency:"INR"}}
app.post("/api/events",wrap(async(req:any,res:any)=>{await caller(req,true);const {db}=await scopedDatabase(req);const e=await eventData(req.body,db);const doc={...e,id:randomUUID(),availableSeats:e.totalSeats,occupied:[],isDemo:false};await db.collection("events").insertOne(doc);res.status(201).json({event:publicEvent(doc)})}));
app.get("/api/events/:id/seats",wrap(async(req:any,res:any)=>{const {db}=await database();const e=await db.collection("events").findOne({id:req.params.id,status:"published"});if(!e)throw problem(404,"Event not found");let owner="";if(req.get("authorization"))owner=(await caller(req)).id;const holds=activeHolds(e.holds);const mine=holds.find(h=>h.owner===owner);res.json({capacity:e.totalSeats,occupied:e.occupied||[],retired:reducedSeats(e),held:heldByOthers(holds,owner),mine:mine?.seats||[],expiresAt:mine?.expiresAt||null})}));
app.put("/api/events/:id/holds",wrap(async(req:any,res:any)=>{const u=await caller(req),{db,client}=await database();const ids=req.body?.seatIds;if(!Array.isArray(ids)||ids.length>1000||ids.some((v:any)=>typeof v!=="string"))throw problem(422,"Invalid seat selection");let result:any;await client.withSession(async s=>s.withTransaction(async()=>{const events=db.collection("events"),e=await events.findOne({id:req.params.id,status:"published"},{session:s});if(!e)throw problem(404,"Event not found");if(ids.length&&Date.parse(e.startsAt)<=Date.now())throw problem(422,"Event started");let holds;try{if(ids.length)chooseSeats(e.totalSeats,[...(e.occupied||[]),...reducedSeats(e)],ids.length,ids);holds=replaceHold(e.holds,u.id,ids)}catch(err:any){throw problem(409,err.message)}await events.updateOne({id:e.id},{$set:{holds}},{session:s});const mine=holds.find(h=>h.owner===u.id);result={held:heldByOthers(holds,u.id),mine:mine?.seats||[],expiresAt:mine?.expiresAt||null}}));res.json(result)}));
app.get("/api/events/:id",wrap(async(req:any,res:any)=>{await caller(req);const {db}=await scopedDatabase(req);const e=await db.collection("events").findOne({id:req.params.id,status:"published"});if(!e)throw problem(404,"Event not found");res.json({event:publicEvent(e)})}));
app.put("/api/events/:id",wrap(async(req:any,res:any)=>{await caller(req,true);const {db,client}=await scopedDatabase(req);const updates=await eventData(req.body,db);let result:any;await client.withSession(async s=>s.withTransaction(async()=>{const events=db.collection("events"),e=await events.findOne({id:req.params.id,status:{$ne:"deleted"}},{session:s});if(!e)throw problem(404,"Event not found");const occupied=e.occupied||[];const valid=new Set(seatIds(updates.totalSeats));if([...occupied,...activeHolds(e.holds).flatMap(h=>h.seats)].some((id:string)=>!valid.has(id)))throw problem(409,"Cannot remove already booked seats");if((occupied.length||activeHolds(e.holds).length)&&updates.venueId!==e.venueId)throw problem(409,"Cannot move a venue with active bookings");result=await events.findOneAndUpdate({id:e.id},{$set:{...updates,availableSeats:updates.totalSeats-occupied.length}},{session:s,returnDocument:"after"})}));res.json({event:publicEvent(result)})}));
app.delete("/api/events/:id",wrap(async(req:any,res:any)=>{await caller(req,true);const {db,client}=await scopedDatabase(req);await client.withSession(async s=>s.withTransaction(async()=>{const e=await db.collection("events").findOne({id:req.params.id,status:{$ne:"deleted"}},{session:s});if(!e)throw problem(404,"Event not found");if(await db.collection("bookings").findOne({eventId:e.id},{session:s}))throw problem(409,"Event has booking history; unpublish it instead");await db.collection("events").updateOne({id:e.id},{$set:{status:"deleted",deletedAt:new Date().toISOString(),holds:[]}},{session:s})}));res.status(204).end()}));
app.post("/api/events/:id/add-seats",wrap(async(req:any,res:any)=>{await caller(req,true);const {db}=await scopedDatabase(req);const {seats}=parsed(addSeatsSchema,req.body);const e=await db.collection("events").findOneAndUpdate({id:req.params.id,status:{$ne:"deleted"},totalSeats:{$lte:100000-seats}},{$inc:{totalSeats:seats,availableSeats:seats}},{returnDocument:"after"});if(!e)throw problem(409,"Event unavailable or capacity limit exceeded");res.json({event:publicEvent(e)})}));
app.post("/api/events/:id/checkout",wrap(async(req:any,res:any)=>{
 const u=await caller(req),{db,client}=await database();
 const {tickets,seatIds:requested}=parsed(bookSchema,req.body);
 let intent:any;
 await client.withSession(async session=>session.withTransaction(async()=>{
  const events=db.collection("events"),checkouts=db.collection("checkouts");
  const e=await events.findOne({id:req.params.id,status:"published"},{session});
  if(!e)throw problem(404,"Event not found");
  if(Date.parse(e.startsAt)<=Date.now())throw problem(422,"Event has already started");
  if(tickets>e.availableSeats)throw problem(409,"Not enough seats available");
  const now=Date.now();
  let selected:string[],holds:any[];
  try{
   selected=chooseSeats(e.totalSeats,[...(e.occupied||[]),...heldByOthers(e.holds,u.id,now),...reducedSeats(e)],tickets,requested);
   holds=replaceHold(e.holds,u.id,selected,now);
  }catch(err:any){throw problem(409,err.message)}
  const expiresAt=holds.find(h=>h.owner===u.id).expiresAt;
  intent={id:randomUUID(),userId:u.id,eventId:e.id,tickets,seatIds:requested||[],reservedSeatIds:selected,unitPriceMinor:e.priceMinor,totalMinor:e.priceMinor*tickets,...bookingPrice(e.priceMinor,tickets),expiresAt,status:"pending"};
  await events.updateOne({id:e.id},{$set:{holds}},{session});
  await checkouts.updateMany({userId:u.id,eventId:e.id,status:"pending"},{$set:{status:"superseded"}},{session});
  await checkouts.insertOne(intent,{session});
 }));
 res.status(201).json({checkout:{id:intent.id,tickets,totalMinor:intent.totalMinor,subtotalMinor:intent.subtotalMinor,platformFeeMinor:intent.platformFeeMinor,taxMinor:intent.taxMinor,payableMinor:intent.payableMinor,expiresAt:intent.expiresAt}});
}));
app.post("/api/events/:id/book",wrap(async(req:any,res:any)=>{
 const u=await caller(req);
 const {tickets,seatIds:requested}=parsed(bookSchema,req.body);
 const checkoutId=clean(req.body?.checkoutId);
 // Explicit local-only kata mode; hosted production never accepts a payment bypass.
 const direct=!checkoutId&&process.env.ASSESSMENT_DIRECT_BOOKING==="true"&&!process.env.VERCEL&&process.env.NODE_ENV!=="production";
 if(!direct&&(!checkoutId||req.body?.paymentAction!=="simulate-success"))throw problem(402,"Complete the simulated payment checkout first");
 const {client,db}=await database();
 let booking:any;
 await client.withSession(async session=>session.withTransaction(async()=>{
  const events=db.collection("events"),checkouts=db.collection("checkouts"),bookings=db.collection("bookings");
  const intent=direct?null:await checkouts.findOne({id:checkoutId,userId:u.id,eventId:req.params.id},{session});
  if(!direct&&!intent)throw problem(402,"Checkout not found");
  if(intent?.status==="paid"){
   booking=await bookings.findOne({checkoutId,userId:u.id},{session});
   if(!booking)throw problem(409,"Checkout already used");
   return;
  }
  const event=await events.findOne({id:req.params.id,status:"published"},{session});
  if(!event)throw problem(404,"Event not found");
  if(Date.parse(event.startsAt)<=Date.now())throw problem(422,"Event has already started");
  if(tickets>event.availableSeats)throw problem(409,"Not enough seats available");
  const charges=bookingPrice(event.priceMinor,tickets);
  if(intent){
   if(!checkoutMatches(intent as any,u.id,event.id,tickets,requested||[],event.priceMinor))throw problem(409,"Checkout expired or booking details changed. Start checkout again.");
   if(intent.payableMinor!==charges.payableMinor||intent.platformFeeMinor!==charges.platformFeeMinor||intent.taxMinor!==charges.taxMinor)throw problem(409,"Pricing changed. Start checkout again.");
  }
  let selected:string[];
  try{
   const reserved=intent?.reservedSeatIds as string[]|undefined;
   if(reserved){
    const hold=activeHolds(event.holds).find(h=>h.owner===u.id);
    if(!hold||reserved.some(id=>!hold.seats.includes(id)))throw Error("Checkout seat hold expired or changed. Start checkout again.");
   }
   selected=chooseSeats(event.totalSeats,[...(event.occupied||[]),...heldByOthers(event.holds,u.id),...reducedSeats(event)],tickets,reserved||requested);
  }catch(err:any){throw problem(409,err.message)}
  const update=await events.updateOne({id:event.id,availableSeats:{$gte:tickets},occupied:{$nin:selected}},{$inc:{availableSeats:-tickets},$push:{occupied:{$each:selected}},$set:{holds:activeHolds(event.holds).filter(h=>h.owner!==u.id)}} as any,{session});
  if(update.modifiedCount!==1)throw problem(409,"Seats no longer available");
  booking={
   id:randomUUID(),eventId:event.id,userId:u.id,quantity:tickets,seatIds:selected,
   unitPriceMinor:event.priceMinor,totalMinor:event.priceMinor*tickets,currency:event.currency,
   status:"confirmed",ticketRef:randomUUID().slice(0,12).toUpperCase(),createdAt:new Date().toISOString(),cancelledAt:null,event:publicEvent(event),
   ...(direct?{}:{checkoutId,paymentStatus:"simulated_paid",paymentRef:"SIM-"+randomUUID(),paidAt:new Date().toISOString(),...charges})
  };
  await bookings.insertOne(booking,{session});
  if(intent){
   const paid=await checkouts.updateOne({id:checkoutId,status:"pending"},{$set:{status:"paid",bookingId:booking.id}},{session});
   if(paid.modifiedCount!==1)throw problem(409,"Checkout already used");
  }
 }));
 res.status(201).json({booking:publicBooking(booking)});
}));
app.get("/api/tickets/verify/:ref/:code",wrap(async(req:any,res:any)=>{
 const ref=String(req.params.ref),code=String(req.params.code);
 if(!/^[A-Z0-9-]{12}$/.test(ref)||!/^[a-f0-9]{64}$/.test(code))throw problem(404,"Ticket not found");
 const {db}=await database();
 const booking=await db.collection("bookings").findOne({ticketRef:ref,paymentStatus:"simulated_paid"});
 if(!booking||!timingSafeEqual(Buffer.from(code,"hex"),Buffer.from(verificationCode(booking),"hex")))throw problem(404,"Ticket not found");
 res.json({status:booking.status,testOnly:true,ticketRef:booking.ticketRef,eventTitle:booking.event?.title||"Event",quantity:booking.quantity});
}));
app.get("/api/bookings/me",wrap(async(req:any,res:any)=>{const u=await caller(req),{db}=await database();const rows=await db.collection("bookings").find({userId:u.id}).sort({createdAt:-1}).toArray();const events=await db.collection("events").find({id:{$in:rows.map(b=>b.eventId)}}).toArray();res.json({bookings:rows.map(b=>publicBooking({...b,event:events.find(e=>e.id===b.eventId)?publicEvent(events.find(e=>e.id===b.eventId)):b.event}))})}));
app.post("/api/bookings/:id/cancel",wrap(async(req:any,res:any)=>{const u=await caller(req),{db,client}=await database();let booking:any;await client.withSession(async s=>s.withTransaction(async()=>{const b=await db.collection("bookings").findOne({id:req.params.id,userId:u.id},{session:s});if(!b)throw problem(404,"Booking not found");if(b.status!=="confirmed")throw problem(409,"Already cancelled");const e=await db.collection("events").findOne({id:b.eventId},{session:s});if(!e||Date.parse(e.startsAt)<=Date.now())throw problem(422,"Event has started");await db.collection("events").updateOne({id:e.id},{$inc:{availableSeats:b.quantity},$pull:{occupied:{$in:b.seatIds}}} as any,{session:s});booking=await db.collection("bookings").findOneAndUpdate({id:b.id,status:"confirmed"},{$set:{status:"cancelled",cancelledAt:new Date().toISOString()}},{session:s,returnDocument:"after"})}));res.json({booking:publicBooking(booking)})}));
app.get("/api/venues",wrap(async(req:any,res:any)=>{if(req.get("authorization"))await caller(req,true);const {db}=await scopedDatabase(req);res.json({venues:(await db.collection("venues").find({}).limit(1000).toArray()).map(({_id,...v})=>v)})}));
app.post("/api/venues",wrap(async(req:any,res:any)=>{await caller(req,true);const {db}=await scopedDatabase(req);const v={id:randomUUID(),name:clean(req.body.name),city:clean(req.body.city),address:clean(req.body.address),capacity:Number(req.body.capacity),isStadium:req.body.isStadium===true};if(!v.name||!v.city||!Number.isSafeInteger(v.capacity)||v.capacity<0||v.capacity>100000)throw problem(422,"Invalid venue");await db.collection("venues").insertOne(v);res.status(201).json({venue:v})}));
app.get("/api/admin/analytics",wrap(async(req:any,res:any)=>{await caller(req,true);const {db}=await scopedDatabase(req);const b=db.collection("bookings"),confirmed=await b.aggregate([{$match:{status:"confirmed"}},{$group:{_id:null,bookings:{$sum:1},ticketsSold:{$sum:"$quantity"},revenueMinor:{$sum:"$totalMinor"}}}]).toArray();res.json({totals:{events:await db.collection("events").countDocuments({status:{$ne:"deleted"}}),bookings:confirmed[0]?.bookings||0,ticketsSold:confirmed[0]?.ticketsSold||0,revenueMinor:confirmed[0]?.revenueMinor||0,cancellations:await b.countDocuments({status:"cancelled"})}})}));
app.post("/api/media/upload",express.raw({type:()=>true,limit:"4mb"}),wrap(async(req:any,res:any)=>{await caller(req,true);const {db}=await database();const type=req.get("content-type")||"";if(!Buffer.isBuffer(req.body))throw problem(422,"Image required");const data=req.body as Buffer;const valid=(type==="image/jpeg"&&data[0]===255&&data[1]===216)||(type==="image/png"&&data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))||(type==="image/webp"&&data.subarray(0,4).toString()==="RIFF"&&data.subarray(8,12).toString()==="WEBP");if(!valid)throw problem(422,"JPEG, PNG or WebP required");const id=randomUUID();await db.collection("media").insertOne({id,type,data:new Binary(data)});res.status(201).json({url:"/api/media/"+id})}));
app.get("/api/media/:id",wrap(async(req:any,res:any)=>{const {db}=await database();const m=await db.collection("media").findOne({id:req.params.id});if(!m)throw problem(404,"Image not found");res.set("Cache-Control","public,max-age=86400").type(m.type).send(Buffer.from(m.data.buffer))}));
app.use((_req,res)=>res.status(404).json({error:"Not found"}));
app.use((e:any,_req:any,res:any,_next:any)=>{if(e.code===11000)return res.status(409).json({error:"Email or event code already in use"});const status=e.status||500;if(status===500)console.error("Request failed",e.name);res.status(status).json({error:status===500?"Request failed. Please try again.":e.message})});
