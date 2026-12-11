import type {ApiEvent,ApiBooking} from "./api/contract";
import {activeHolds,replaceHold,heldByOthers,type Hold} from "./domain/holds.mjs";
import {eventRetired} from "./domain/tier-capacity.mjs";
import {chooseSeats} from "./domain/seat-plan.mjs";
import {isEventBookable} from "./domain/booking-rules";
const KEY="afterhours-simulated-bookings-v1";
export function readSimulation():ApiBooking[]{try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v:[]}catch{return []}}
function save(rows:ApiBooking[]){localStorage.setItem(KEY,JSON.stringify(rows))}
export function simulationBase(e:ApiEvent):ApiEvent{
 if(!e.externalUrl)return e;
 const sport=["Sports","Cricket","Football","Hockey"].includes(e.category);
 const capacity=sport?1440:e.category==="Festival"?800:200;
 const samplePrice=sport?149900:e.category==="Festival"?249900:e.category==="Music"?129900:e.category==="Marathons"?79900:49900;
 return {...e,isStadium:sport,totalSeats:capacity,availableSeats:capacity,priceMinor:samplePrice,currency:"INR",description:"Explore this published event in the AfterHours booking simulation. Ticket prices, seats and availability are sample data, not official inventory."};
}
export function simulationOccupied(e:ApiEvent,rows:ApiBooking[]=readSimulation()){return rows.filter(b=>b.eventId===e.id&&b.status==="confirmed").flatMap(b=>b.seatIds||[])}
export function simulationRetired(e:ApiEvent,rows:ApiBooking[]=readSimulation()){const base=simulationBase(e);return eventRetired(base,[...simulationOccupied(base,rows),...activeHolds(readHolds()[base.id]).flatMap(h=>h.seats)])}
export function simulationEvent(e:ApiEvent,rows:ApiBooking[]=readSimulation()):ApiEvent{
 const base=simulationBase(e);
 const used=rows.filter(b=>b.eventId===base.id&&b.status==="confirmed").reduce((n,b)=>n+b.quantity,0);
 return {...base,availableSeats:Math.max(0,base.availableSeats-used-simulationRetired(base,rows).length)};
}
export function reserveSimulation(raw:ApiEvent,quantity:number,requested?:string[]){
 const rows=readSimulation(),base=simulationBase(raw),current=simulationEvent(base,rows);
 if(!isEventBookable(base))throw Error("This event has already started.");
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>current.availableSeats)throw Error("Not enough available tickets.");
 const seats=chooseSeats(base.totalSeats,[...simulationOccupied(base,rows),...simulationRetired(base,rows),...localHoldState(base.id).held],quantity,requested);
 const id=crypto.randomUUID();
 const booking:ApiBooking={id,eventId:base.id,quantity,unitPriceMinor:base.priceMinor,totalMinor:base.priceMinor*quantity,currency:base.currency,status:"confirmed",ticketRef:"SIM-"+id.slice(0,8).toUpperCase(),createdAt:new Date().toISOString(),cancelledAt:null,event:base,seatIds:seats};
 save([booking,...rows]);releaseSimulation(base.id);return booking;
}
export function cancelSimulation(id:string){const rows=readSimulation(),b=rows.find(x=>x.id===id);if(!b||b.status!=="confirmed")throw Error("Booking is not available.");if(!b.event||!isEventBookable(b.event))throw Error("This event has started.");save(rows.map(x=>x.id===id?{...x,status:"cancelled",cancelledAt:new Date().toISOString()}:x))}

const HOLD_KEY="afterhours-seat-holds-v1";
const owner=crypto.randomUUID();
function readHolds():Record<string,Hold[]>{try{return JSON.parse(localStorage.getItem(HOLD_KEY)||"{}")}catch{return {}}}
export function localHoldState(id:string){const rows=activeHolds(readHolds()[id]);return {held:heldByOthers(rows,owner),mine:rows.find(h=>h.owner===owner)?.seats||[],expiresAt:rows.find(h=>h.owner===owner)?.expiresAt||null}}
export function holdSimulation(e:ApiEvent,seats:string[]){if(seats.length)chooseSeats(simulationBase(e).totalSeats,[...simulationOccupied(e),...simulationRetired(e)],seats.length,seats);const rows=readHolds();rows[e.id]=replaceHold(rows[e.id],owner,seats);localStorage.setItem(HOLD_KEY,JSON.stringify(rows));return localHoldState(e.id)}
export function releaseSimulation(id:string){const rows=readHolds();rows[id]=replaceHold(rows[id],owner,[]);localStorage.setItem(HOLD_KEY,JSON.stringify(rows))}
