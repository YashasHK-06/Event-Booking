import type {PriceBreakdown} from "./domain/pricing";
import type {ApiEvent,ApiBooking,ApiVenue,EventInput} from "./api/contract";
export type User={id:string;email?:string;role:"admin"|"customer";demo?:boolean};
export type Session={accessToken:string;refreshToken:string;expiresAt?:number};
export type Filters={q?:string;city?:string;category?:string;venue?:string;from?:string;to?:string;minPrice?:number;maxPrice?:number};
let accessToken:string|null=null;
export function setToken(value:string|null){accessToken=value}
export async function request<T>(path:string,method="GET",body?:unknown,auth=false):Promise<T>{
  const headers=new Headers();
  if(auth){if(!accessToken)throw new Error("Please sign in first");headers.set("Authorization","Bearer "+accessToken)}
  if(body!==undefined&&!(body instanceof FormData))headers.set("Content-Type","application/json");
  const response=await fetch(path,{method,headers,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)});
  if(response.status===204)return undefined as T;
  const result=await response.json().catch(()=>({error:"The server returned an invalid response."}));
  if(!response.ok)throw new Error(result.error||"Request failed");
  return result as T;
}
type DiscoveryResult={events:ApiEvent[];databaseConfigured?:boolean};
const discoveryInFlight=new Map<string,Promise<DiscoveryResult>>();
export function discover(filters:Filters){
 const p=new URLSearchParams();
 Object.entries(filters).sort(([a],[b])=>a.localeCompare(b)).forEach(([k,v])=>{if(v!==undefined&&v!=="")p.set(k,String(v))});
 const path="/api/discover?"+p;
 const existing=discoveryInFlight.get(path);if(existing)return existing;
 // Share concurrent identical reads only. Never retain a completed availability response.
 const pending=request<DiscoveryResult>(path).finally(()=>discoveryInFlight.delete(path));
 discoveryInFlight.set(path,pending);
 return pending;
}
export const authApi={demoAdmin:()=>request<{user:User;session:Session}>("/api/auth/demo-admin","POST"),registerAdmin:(name:string,email:string,password:string,setupCode:string)=>request<{user:User;session:Session}>("/api/auth/admin/register","POST",{name,email,password,setupCode}),login:(email:string,password:string)=>request<{user:User;session:Session}>("/api/auth/login","POST",{email,password}),register:(name:string,email:string,password:string)=>request<{session:Session|null;confirmationRequired:boolean}>("/api/auth/register","POST",{name,email,password}),me:()=>request<User>("/api/auth/me","GET",undefined,true)};
export const eventApi={all:()=>request<{events:ApiEvent[]}>("/api/events?scope=all","GET",undefined,true),create:(body:EventInput)=>request<{event:ApiEvent}>("/api/events","POST",body,true),update:(id:string,body:EventInput)=>request<{event:ApiEvent}>("/api/events/"+id,"PUT",body,true),remove:(id:string)=>request<void>("/api/events/"+id,"DELETE",undefined,true),seats:(id:string,auth=false)=>request<{capacity:number;occupied:string[];retired?:string[];held:string[];mine:string[];expiresAt:number|null}>("/api/events/"+id+"/seats","GET",undefined,auth),hold:(id:string,seatIds:string[])=>request<{held:string[];mine:string[];expiresAt:number|null}>("/api/events/"+id+"/holds","PUT",{seatIds},true),checkout:(id:string,tickets:number,seatIds?:string[])=>request<{checkout:PriceBreakdown&{id:string;tickets:number;totalMinor:number;expiresAt:number}}>("/api/events/"+id+"/checkout","POST",{tickets,seatIds},true),book:(id:string,tickets:number,seatIds:string[]|undefined,checkoutId:string)=>request<{booking:ApiBooking}>("/api/events/"+id+"/book","POST",{tickets,seatIds,checkoutId,paymentAction:"simulate-success"},true),add:(id:string,seats:number)=>request<{event:ApiEvent}>("/api/events/"+id+"/add-seats","POST",{seats},true)};
export const bookingApi={mine:()=>request<{bookings:ApiBooking[]}>("/api/bookings/me","GET",undefined,true),cancel:(id:string)=>request<{booking:ApiBooking}>("/api/bookings/"+id+"/cancel","POST",undefined,true)};
export const venueApi={list:()=>request<{venues:ApiVenue[]}>("/api/venues","GET",undefined,true),save:(body:Omit<ApiVenue,"id">)=>request<{venue:ApiVenue}>("/api/venues","POST",body,true)};
export const adminApi={analytics:()=>request<{totals:{events:number;bookings:number;ticketsSold:number;revenueMinor:number;cancellations:number}}>("/api/admin/analytics","GET",undefined,true),upload:(file:File)=>{return fetch("/api/media/upload",{method:"POST",headers:{"Content-Type":file.type,"Authorization":"Bearer "+accessToken},body:file}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||"Upload failed");return data as {url:string}})}};
export const price=(minor:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(minor/100);
export const date=(iso:string)=>new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(iso));
