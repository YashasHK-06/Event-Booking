import {randomUUID} from "node:crypto";
import type {Db, MongoClient} from "mongodb";
import {bookingPrice} from "../../src/lib/domain/pricing.js";
import {activeHolds,heldByOthers,replaceHold} from "../../src/lib/domain/holds.mjs";
import {eventRetired} from "../../src/lib/domain/tier-capacity.mjs";
import {chooseSeats} from "../../src/lib/domain/seat-plan.mjs";

type ReservationRequest = {userId:string;eventId:string;tickets:number;requested?:string[]};
const problem=(status:number,message:string)=>Object.assign(new Error(message),{status});

/** Atomically replace the customer's previous hold and create a payment intent. */
export async function reserveCheckout(db:Db,client:MongoClient,{userId,eventId,tickets,requested}:ReservationRequest){
 let intent:any;
 await client.withSession(async session=>session.withTransaction(async()=>{
  const events=db.collection("events"),checkouts=db.collection("checkouts");
  const e=await events.findOne({id:eventId,status:"published"},{session});
  if(!e)throw problem(404,"Event not found");
  if(Date.parse(e.startsAt)<=Date.now())throw problem(422,"Event has already started");
  if(tickets>e.availableSeats)throw problem(409,"Not enough seats available");
  const now=Date.now();
  let selected:string[],holds:any[];
  try{
   const retired=eventRetired(e,[...(e.occupied||[]),...activeHolds(e.holds).flatMap(h=>h.seats)]);
   selected=chooseSeats(e.totalSeats,[...(e.occupied||[]),...heldByOthers(e.holds,userId,now),...retired],tickets,requested);
   holds=replaceHold(e.holds,userId,selected,now);
  }catch(err:any){throw problem(409,err.message)}
  const expiresAt=holds.find(h=>h.owner===userId).expiresAt;
  intent={id:randomUUID(),userId,eventId:e.id,tickets,seatIds:requested||[],reservedSeatIds:selected,unitPriceMinor:e.priceMinor,totalMinor:e.priceMinor*tickets,...bookingPrice(e.priceMinor,tickets),expiresAt,status:"pending"};
  await events.updateOne({id:e.id},{$set:{holds}},{session});
  await checkouts.updateMany({userId,eventId:e.id,status:"pending"},{$set:{status:"superseded"}},{session});
  await checkouts.insertOne(intent,{session});
 }));
 return {id:intent.id,tickets,totalMinor:intent.totalMinor,subtotalMinor:intent.subtotalMinor,platformFeeMinor:intent.platformFeeMinor,taxMinor:intent.taxMinor,payableMinor:intent.payableMinor,expiresAt:intent.expiresAt};
}
