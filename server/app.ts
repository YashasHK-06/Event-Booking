import express from "express";
import { matchRoute } from "./route-match.mjs";
import { authenticate, fail, json } from "@/lib/api/http.server";
import {handlers as register} from "./routes/auth/register";
import {handlers as login} from "./routes/auth/login";
import {handlers as me} from "./routes/auth/me";
import {handlers as events} from "./routes/events/index";
import {handlers as search} from "./routes/events/search";
import {handlers as event} from "./routes/events/$id/index";
import {handlers as book} from "./routes/events/$id/book";
import {handlers as addSeats} from "./routes/events/$id/add-seats";
import {handlers as mine} from "./routes/bookings/me";
import {handlers as cancel} from "./routes/bookings/$id/cancel";
import {handlers as venues} from "./routes/venues";
import {handlers as analytics} from "./routes/admin/analytics";
import {handlers as upload} from "./routes/media/upload";
import {handlers as media} from "./routes/media/$";
type Handler=(input:{request:Request;params:Record<string,string>})=>Promise<Response>;
const routes:Record<string,Record<string,Handler>>={register,login,me,events,search,event,book,addSeats,mine,cancel,venues,analytics,upload,media,discover:{GET:search.GET}} as unknown as Record<string,Record<string,Handler>>;
export const app=express();
app.disable("x-powered-by");
app.use((_req,res,next)=>{res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");next()});
app.use(express.raw({type:()=>true,limit:"4mb"}));
app.use(async(req,res)=>{
  try{
    const url=new URL(req.originalUrl,"https://eventora.invalid");
    const routed=url.searchParams.get("__route");
    if(routed){url.pathname="/api/"+routed.replace(/^\/+/, "");url.searchParams.delete("__route");}
    const matched=matchRoute(url.pathname);
    if(!matched){res.status(404).json({error:"Not found"});return}
    if(matched.name==="health"){res.json({status:"ok",databaseConfigured:!!(process.env.SUPABASE_URL&&process.env.SUPABASE_PUBLISHABLE_KEY)});return}
    if(!process.env.SUPABASE_URL||!process.env.SUPABASE_PUBLISHABLE_KEY){res.status(503).json({error:"Database not configured. Demo listings are preview-only."});return}
    const handler=routes[matched.name]?.[req.method];
    if(!handler){res.status(405).json({error:"Method not allowed"});return}
    const headers=new Headers();
    for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(","):value);
    const request=new Request(url,{method:req.method,headers,...(["GET","HEAD"].includes(req.method)?{}:{body:Buffer.isBuffer(req.body)?new Uint8Array(req.body):req.body?JSON.stringify(req.body):undefined})});
    let response:Response;
    const protectedRead=(matched.name==="events"||matched.name==="search"||matched.name==="event")&&req.method==="GET";
    if(protectedRead){const caller=await authenticate(request);response=caller instanceof Response?caller:await handler({request,params:matched.params})}
    else response=await handler({request,params:matched.params});
    response.headers.forEach((v,k)=>res.setHeader(k,v));
    res.status(response.status).send(Buffer.from(await response.arrayBuffer()));
  }catch(e){console.error("Request failed",e instanceof Error?e.name:"unknown");res.status(500).json({error:"Request failed. Please try again."})}
});
app.use((err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{res.status((err as {status?:number})?.status===413?413:500).json({error:"Request could not be processed"})});
