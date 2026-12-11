import {seatIds,sections} from "./seat-plan.mjs";
import {seatPosition,seatLevel,SEATS_PER_ROW} from "./discovery-layout.mjs";
export function isCricketLayout(e){return !!e.isStadium&&(e.category==="Cricket"||e.category==="Sports"&&/cricket|chinnaswamy|wankhede|strikers/i.test(e.title+" "+e.venueName))}
export function retiredSeats(capacity,protectedIds=[]){
 const keep=new Set(protectedIds),retired=[],all=seatIds(capacity);
 for(const section of sections){const ids=all.filter(id=>id.startsWith(section+"-"));const totalRows=Math.ceil(ids.length/SEATS_PER_ROW);const counters={Lower:0,Middle:0};
 for(const id of ids){const level=seatLevel(seatPosition(id).row,totalRows);if(level==="Upper")continue;const factor=level==="Lower"?2.2:1.5;const n=counters[level]++;const retain=Math.round((n+1)/factor)>Math.round(n/factor);if(!retain&&!keep.has(id))retired.push(id)}
 }return retired;
}
export function eventRetired(e,protectedIds=[]){return isCricketLayout(e)?retiredSeats(e.totalSeats,protectedIds):[]}
