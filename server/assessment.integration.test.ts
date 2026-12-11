import {afterAll,beforeAll,describe,it,expect} from "vitest";
import type {Server} from "node:http";
import type {AddressInfo} from "node:net";
import {randomUUID} from "node:crypto";
import {app} from "./app";
import {database} from "./mongo";
import {curated} from "../src/lib/curated";

const uri=process.env.TEST_MONGODB_URI;
describe.skipIf(!uri)("REST API with a real MongoDB replica set",()=>{
 let server:Server, base:string, admin:string, alice:string, bob:string, eventId:string, venueId:string;
 let bookingId:string;
 const password="integration-test-password-123";
 async function api(method:string,path:string,body?:unknown,token?:string){
  const response=await fetch(base+path,{method,headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:response.status,data:response.status===204?null:await response.json()};
 }
 const eventBody=(code:string,capacity=4)=>({code,title:"Integration concert",description:"Test fixture",category:"Music",city:"Bengaluru",venueId,startsAt:new Date(Date.now()+86400000).toISOString(),priceMinor:10000,totalSeats:capacity,imageUrl:null,status:"published"});
 beforeAll(async()=>{
  process.env.MONGODB_URI=uri!;
  process.env.MONGODB_DB="afterhours_test_"+randomUUID().replaceAll("-","");
  process.env.JWT_SECRET="integration-test-only-signing-key-1234567890";
  process.env.ADMIN_EMAIL="admin@example.test";process.env.ADMIN_PASSWORD=password;
  process.env.SEED_DEMO="false";process.env.ASSESSMENT_DIRECT_BOOKING="true";
  delete process.env.ADMIN_SETUP_EMAIL;
  server=app.listen(0,"127.0.0.1");await new Promise<void>(resolve=>server.once("listening",resolve));
  base="http://127.0.0.1:"+(server.address() as AddressInfo).port;
  const health=await api("GET","/api/health");expect(health.data.databaseConfigured).toBe(true);
  const login=await api("POST","/api/auth/login",{email:"admin@example.test",password});expect(login.status).toBe(200);admin=login.data.session.accessToken;
  for(const email of ["alice@example.test","bob@example.test"]){
   const r=await api("POST","/api/auth/register",{email,password,name:email,role:"admin"});expect(r.status).toBe(201);expect(r.data.user.role).toBe("customer");
   if(email.startsWith("alice"))alice=r.data.session.accessToken;else bob=r.data.session.accessToken;
  }
  const venue=await api("POST","/api/venues",{name:"Integration hall",city:"Bengaluru",capacity:100,isStadium:false},admin);expect(venue.status).toBe(201);venueId=venue.data.venue.id;
  const event=await api("POST","/api/events",eventBody("INTEGRATION-1"),admin);expect(event.status).toBe(201);eventId=event.data.event.id;
 },60000);
 afterAll(async()=>{if(server)await new Promise<void>(resolve=>server.close(()=>resolve()));if(uri){const {db,client}=await database();if(db.databaseName.startsWith("afterhours_test_"))await db.dropDatabase();await client.close()}},30000);
 const seats=async()=>(await api("GET","/api/events/"+eventId,undefined,alice)).data.event.availableSeats;
 it("resolves public event details by stable database ID or seed code, independent of catalogue filters",async()=>{
  const byId=await api("GET","/api/discover/event/"+eventId);
  expect(byId.status).toBe(200);expect(byId.data.event.id).toBe(eventId);
  const byCode=await api("GET","/api/discover/event/INTEGRATION-1");
  expect(byCode.status).toBe(200);expect(byCode.data.event.id).toBe(eventId);
  expect((await api("GET","/api/discover/event/missing-id")).status).toBe(404);
 });
 it("requires authentication and enforces admin role",async()=>{
  expect((await api("GET","/api/events")).status).toBe(401);
  expect((await api("POST","/api/events",eventBody("DENIED"),alice)).status).toBe(403);
  expect((await api("POST","/api/events/"+eventId+"/book",{tickets:1})).status).toBe(401);
 });
 it("requires a real venue for admin-created and updated events",async()=>{
  expect((await api("POST","/api/events",{...eventBody("NO-VENUE"),venueId:null},admin)).status).toBe(422);
  expect((await api("PUT","/api/events/"+eventId,{...eventBody("INTEGRATION-1"),venueId:null},admin)).status).toBe(422);
 });
 it("rejects duplicate codes, supports search and update",async()=>{
  expect((await api("POST","/api/events",eventBody("INTEGRATION-1"),admin)).status).toBe(409);
  const other=await api("POST","/api/events",eventBody("INTEGRATION-2"),admin);expect(other.status).toBe(201);
  expect((await api("PUT","/api/events/"+other.data.event.id,eventBody("INTEGRATION-1"),admin)).status).toBe(409);
  const search=await api("GET","/api/events/search?q=Integration&venue=hall&category=Music&minPrice=10000&maxPrice=10000",undefined,alice);expect(search.status).toBe(200);expect(search.data.events.some((e:any)=>e.id===eventId)).toBe(true);
  expect((await api("DELETE","/api/events/"+other.data.event.id,undefined,admin)).status).toBe(204);
 });
 it("rejects invalid quantities without changing inventory",async()=>{
  for(const tickets of [0,-1,1.5,5])expect((await api("POST","/api/events/"+eventId+"/book",{tickets},alice)).status).toBeGreaterThanOrEqual(400);
  expect(await seats()).toBe(4);
 });
 it("accepts the assessment's quantity-only contract and snapshots the price",async()=>{
  const r=await api("POST","/api/events/"+eventId+"/book",{tickets:2},alice);expect(r.status).toBe(201);expect(r.data.booking.totalMinor).toBe(20000);expect(r.data.booking.paymentStatus).toBeUndefined();bookingId=r.data.booking.id;expect(await seats()).toBe(2);
 });
 it("persists history across login and protects cancellation",async()=>{
  const login=await api("POST","/api/auth/login",{email:"alice@example.test",password});alice=login.data.session.accessToken;
  expect((await api("GET","/api/bookings/me",undefined,alice)).data.bookings.some((b:any)=>b.id===bookingId)).toBe(true);
  expect((await api("GET","/api/bookings/me",undefined,bob)).data.bookings).toHaveLength(0);
  expect((await api("POST","/api/bookings/"+bookingId+"/cancel",undefined,bob)).status).toBe(404);
  expect((await api("POST","/api/bookings/"+bookingId+"/cancel",undefined,alice)).status).toBe(200);
  expect(await seats()).toBe(4);expect((await api("POST","/api/bookings/"+bookingId+"/cancel",undefined,alice)).status).toBe(409);expect(await seats()).toBe(4);
 });
 it("atomically prevents concurrent overbooking",async()=>{
  const results=await Promise.all([api("POST","/api/events/"+eventId+"/book",{tickets:3},alice),api("POST","/api/events/"+eventId+"/book",{tickets:3},bob)]);
  expect(results.map(r=>r.status).sort()).toEqual([201,409]);expect(await seats()).toBe(1);
 });
 it("adds seats only as admin",async()=>{
  expect((await api("POST","/api/events/"+eventId+"/add-seats",{seats:3},alice)).status).toBe(403);
  expect((await api("POST","/api/events/"+eventId+"/add-seats",{seats:3},admin)).status).toBe(200);expect(await seats()).toBe(4);
 });
 it("requires checkout by default, validates owner and records payment once",async()=>{
  process.env.ASSESSMENT_DIRECT_BOOKING="false";
  expect((await api("POST","/api/events/"+eventId+"/book",{tickets:1},alice)).status).toBe(402);
  const q=await api("POST","/api/events/"+eventId+"/checkout",{tickets:1},alice);expect(q.status).toBe(201);expect(await seats()).toBe(4);
  const request={tickets:1,checkoutId:q.data.checkout.id,paymentAction:"simulate-success"};
  expect((await api("POST","/api/events/"+eventId+"/book",request,bob)).status).toBe(402);
  const paid=await api("POST","/api/events/"+eventId+"/book",request,alice);expect(paid.status).toBe(201);expect(paid.data.booking.paymentStatus).toBe("simulated_paid");expect(paid.data.booking.payableMinor).toBe(10118);
  const verificationPath="/api/tickets/verify/"+paid.data.booking.ticketRef+"/"+paid.data.booking.verificationCode;
  expect(paid.data.booking.verificationCode).toMatch(/^[a-f0-9]{64}$/);
  const verified=await api("GET",verificationPath);
  expect(verified.status).toBe(200);expect(verified.data.status).toBe("confirmed");expect(verified.data.testOnly).toBe(true);expect(verified.data.userId).toBeUndefined();expect(verified.data.email).toBeUndefined();
  expect((await api("GET","/api/tickets/verify/"+paid.data.booking.ticketRef+"/"+"0".repeat(64))).status).toBe(404);
  const retry=await api("POST","/api/events/"+eventId+"/book",request,alice);expect(retry.data.booking.id).toBe(paid.data.booking.id);expect(await seats()).toBe(3);
 });
 it("locks the final seat during checkout and prevents a second customer from holding it",async()=>{
  const fresh=await api("POST","/api/events",eventBody("CHECKOUT-LOCK",1),admin);
  expect(fresh.status).toBe(201);
  const route="/api/events/"+fresh.data.event.id;
  const results=await Promise.all([api("POST",route+"/checkout",{tickets:1},alice),api("POST",route+"/checkout",{tickets:1},bob)]);
  expect(results.map(r=>r.status).sort()).toEqual([201,409]);
  const winner=results[0].status===201?alice:bob,loser=winner===alice?bob:alice;
  const intent=results.find(r=>r.status===201)!.data.checkout;
  const {db}=await database();
  await db.collection("checkouts").updateOne({id:intent.id},{$set:{expiresAt:Date.now()-1}});
  await db.collection("events").updateOne({id:fresh.data.event.id},{$set:{holds:[]}});
  expect((await api("POST",route+"/book",{tickets:1,checkoutId:intent.id,paymentAction:"simulate-success"},winner)).status).toBe(409);
  const retry=await api("POST",route+"/checkout",{tickets:1},loser);expect(retry.status).toBe(201);
  const booked=await api("POST",route+"/book",{tickets:1,checkoutId:retry.data.checkout.id,paymentAction:"simulate-success"},loser);
  expect(booked.status).toBe(201);
  expect((await api("GET",route,undefined,loser)).data.event.availableSeats).toBe(0);
 });
 it("creates persistent mock inventory for external listings and books a fake seat only after checkout",async()=>{
  const source=curated.find(e=>e.id==="external-curated-kannada-run")!;
  const originalStart=source.startsAt;
  source.startsAt=new Date(Date.now()+86400000).toISOString();
  try{
  const path="/api/discover/event/external-curated-kannada-run";
  const a=await api("GET",path);expect(a.status).toBe(200);
  const e=a.data.event;expect(e.isDemo).toBe(true);expect(e.externalUrl).toBeUndefined();expect(e.priceMinor).toBe(79900);expect(e.availableSeats).toBe(200);
  const id=e.id;const route="/api/events/"+id;
  expect((await api("POST",route+"/checkout",{tickets:1})).status).toBe(401);
  const q=await api("POST",route+"/checkout",{tickets:1},alice);expect(q.status).toBe(201);
  const b=await api("POST",route+"/book",{tickets:1,checkoutId:q.data.checkout.id,paymentAction:"simulate-success"},alice);
  expect(b.status).toBe(201);expect(b.data.booking.paymentStatus).toBe("simulated_paid");expect(b.data.booking.event.isDemo).toBe(true);
  expect((await api("GET",path)).data.event.availableSeats).toBe(199);
  expect((await api("GET","/api/bookings/me",undefined,alice)).data.bookings.some((x:any)=>x.id===b.data.booking.id)).toBe(true);
  expect((await api("POST","/api/bookings/"+b.data.booking.id+"/cancel",undefined,alice)).status).toBe(200);
  const checked=await api("GET","/api/tickets/verify/"+b.data.booking.ticketRef+"/"+b.data.booking.verificationCode);expect(checked.status).toBe(200);expect(checked.data.status).toBe("cancelled");
  expect((await api("GET",path)).data.event.availableSeats).toBe(200);
  }finally{source.startsAt=originalStart}
 });
 it("does not resurrect a deleted imported event through discovery",async()=>{
  const source=curated.find(e=>e.id==="external-curated-kannada-run")!;
  const original=source.startsAt,originalId=source.id;
  source.startsAt=new Date(Date.now()+86400000).toISOString();
  source.id="external-delete-regression-"+randomUUID();
  try{
   const path="/api/discover/event/"+source.id;
   expect((await api("GET",path)).status).toBe(200);
   expect((await api("DELETE","/api/events/"+source.id,undefined,admin)).status).toBe(204);
   expect((await api("GET",path)).status).toBe(404);
   const catalogue=await api("GET","/api/discover");
   expect(catalogue.data.events.some((e:any)=>e.id===source.id)).toBe(false);
   expect((await api("PUT","/api/events/"+source.id,eventBody("DELETED-UPDATE"),admin)).status).toBe(404);
   expect((await api("POST","/api/events/"+source.id+"/checkout",{tickets:1},alice)).status).toBe(404);
  }finally{source.startsAt=original;source.id=originalId}
 });
 it("isolates demo administrator mutations from real events",async()=>{
  const d=await api("POST","/api/auth/demo-admin");expect(d.status).toBe(200);const token=d.data.session.accessToken;
  const rows=await api("GET","/api/events?scope=all",undefined,token);expect(rows.status).toBe(200);expect(rows.data.events.some((e:any)=>e.id===eventId)).toBe(false);
  expect((await api("DELETE","/api/events/"+eventId,undefined,token)).status).toBe(404);
  expect((await api("GET","/api/bookings/me",undefined,token)).status).toBe(403);
 });
 it("blocks booking and cancellation after start",async()=>{
  const {db}=await database();const b=await db.collection("bookings").findOne({eventId,status:"confirmed"});
  await db.collection("events").updateOne({id:eventId},{$set:{startsAt:new Date(Date.now()-1000).toISOString()}});
  expect((await api("POST","/api/events/"+eventId+"/checkout",{tickets:1},alice)).status).toBe(422);
  const owner=(await api("GET","/api/bookings/me",undefined,alice)).data.bookings.some((x:any)=>x.id===b?.id)?alice:bob;
  expect((await api("POST","/api/bookings/"+b?.id+"/cancel",undefined,owner)).status).toBe(422);
 });
});
