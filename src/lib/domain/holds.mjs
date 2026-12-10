export const HOLD_MS=5*60*1000;
export function activeHolds(holds,now=Date.now()){return (holds||[]).filter(h=>h.expiresAt>now)}
export function replaceHold(holds,owner,seats,now=Date.now()){
 const other=activeHolds(holds,now).filter(h=>h.owner!==owner);
 if(seats.some(id=>other.some(h=>h.seats.includes(id))))throw Error("Another customer is holding one of these seats.");
 return seats.length?[...other,{owner,seats:[...seats],expiresAt:now+HOLD_MS}]:other;
}
export function heldByOthers(holds,owner,now=Date.now()){return activeHolds(holds,now).filter(h=>h.owner!==owner).flatMap(h=>h.seats)}
