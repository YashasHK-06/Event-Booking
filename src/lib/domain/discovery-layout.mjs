export const SEATS_PER_ROW=10;
export function rowLabel(index){let n=index+1,s="";while(n>0){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)}return s}
export function seatPosition(id){const n=Number(id.split("-").at(-1))-1;return {row:Math.floor(n/SEATS_PER_ROW),seat:n%SEATS_PER_ROW+1}}
export function seatLevel(row,totalRows){if(totalRows<=1)return "Lower";if(row<Math.ceil(totalRows/3))return "Lower";if(row<Math.ceil(totalRows*2/3)&&totalRows>2)return "Middle";return "Upper"}
export function pickTopEvents(events,city,now=Date.now()){
 const eligible=[...new Map(events.map(e=>[e.id,e])).values()].filter(e=>e.city===city&&e.status==="published"&&Date.parse(e.startsAt)>now&&e.availableSeats>0);
 const order=(a,b)=>Number(!!a.isDemo)-Number(!!b.isDemo)||Date.parse(a.startsAt)-Date.parse(b.startsAt)||a.id.localeCompare(b.id);
 eligible.sort(order);
 const cricket=eligible.find(e=>e.category==="Cricket"||e.category==="Sports"&&e.isStadium&&/cricket|chinnaswamy|wankhede/i.test(e.title+" "+e.venueName));
 const picks=cricket?[cricket]:[];
 const genres=new Set(picks.map(e=>e.category));
 for(const e of eligible){if(picks.length===3)break;if(!picks.includes(e)&&!genres.has(e.category)){picks.push(e);genres.add(e.category)}}
 for(const e of eligible){if(picks.length===3)break;if(!picks.includes(e))picks.push(e)}
 return picks;
}
