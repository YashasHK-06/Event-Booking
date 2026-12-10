import type {ApiEvent} from "../src/lib/api/contract";
export async function externalEvents(filters:Record<string,any>):Promise<ApiEvent[]>{
 const key=process.env.TICKETMASTER_API_KEY;if(!key)return [];
 const p=new URLSearchParams({apikey:key,countryCode:"IN",size:"100",sort:"date,asc",startDateTime:new Date().toISOString().replace(/\.\d{3}Z$/,"Z")});
 if(filters.city&&filters.city!=="All cities")p.set("city",filters.city);
 if(filters.q)p.set("keyword",filters.q);
 if(filters.from)p.set("startDateTime",new Date(filters.from).toISOString().replace(/\.\d{3}Z$/,"Z"));
 if(filters.to)p.set("endDateTime",new Date(filters.to).toISOString().replace(/\.\d{3}Z$/,"Z"));
 const response=await fetch("https://app.ticketmaster.com/discovery/v2/events.json?"+p,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error("Event source unavailable");
 const data=await response.json();return (data._embedded?.events||[]).flatMap((e:any)=>{const v=e._embedded?.venues?.[0],startsAt=e.dates?.start?.dateTime;if(!startsAt||!e.url?.startsWith("https://")||Date.parse(startsAt)<=Date.now())return [];const c=e.classifications?.[0]?.segment?.name||"Culture",category=c==="Sports"?"Sports":c==="Music"?"Music":c==="Arts & Theatre"?"Theatre":c;const amount=e.priceRanges?.[0]?.min;const currency=e.priceRanges?.[0]?.currency||"INR";return [{id:"external-"+e.id,code:e.id,title:e.name,description:e.info||"View the official event provider for details and availability.",category,city:v?.city?.name||filters.city||"",venueId:null,venueName:v?.name||null,isStadium:false,startsAt,priceMinor:Number.isFinite(amount)?Math.round(amount*100):0,currency,totalSeats:0,availableSeats:0,imageUrl:e.images?.find((i:any)=>i.ratio==="16_9"&&i.width>=640)?.url||null,status:"published",isDemo:false,externalUrl:e.url,externalSource:"Ticketmaster"}]});
}
