import {createHash} from "node:crypto";
import type {Db} from "mongodb";
import type {ApiEvent} from "../src/lib/api/contract.js";

export function demoInventory(event:ApiEvent):ApiEvent{
 const {externalUrl,...source}=event;
 const sport=["Sports","Cricket","Football","Hockey"].includes(event.category);
 const capacity=sport?1440:event.category==="Festival"?800:200;
 const priceMinor=sport?149900:event.category==="Festival"?249900:event.category==="Music"?129900:event.category==="Marathons"?79900:49900;
 return {...source,code:"EXT-"+createHash("sha256").update(event.id).digest("hex").slice(0,24).toUpperCase(),isDemo:true,isStadium:sport,totalSeats:capacity,availableSeats:capacity,priceMinor,currency:"INR",description:"Demonstration reservation for an event inspired by a public listing. All seats, prices and availability are simulated. This is not an official ticket and does not provide admission."};
}

export async function ensureDemoInventory(db:Db,events:ApiEvent[]){
 const rows=events.filter(e=>e.externalUrl&&Date.parse(e.startsAt)>Date.now()).map(demoInventory);
 if(!rows.length)return;
 // Read existing IDs first: established catalogue requests must not rewrite every event.
 const existing=new Set((await db.collection("events").find({id:{$in:rows.map(r=>r.id)}},{projection:{id:1,_id:0}}).toArray()).map(e=>e.id));
 const missing=rows.filter(e=>!existing.has(e.id));
 if(!missing.length)return;
 try{
  await db.collection("events").bulkWrite(missing.map(e=>({updateOne:{filter:{id:e.id},update:{$setOnInsert:{...e,occupied:[]}},upsert:true}})),{ordered:false});
 }catch(e:any){
  // Concurrent cold starts can race; only ignore duplicate errors when every intended row exists.
  if(e.code!==11000||await db.collection("events").countDocuments({id:{$in:rows.map(r=>r.id)}})!==rows.length)throw e;
 }
}
