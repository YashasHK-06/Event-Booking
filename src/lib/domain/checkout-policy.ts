export type CheckoutIntent={userId:string;eventId:string;tickets:number;seatIds:string[];expiresAt:number;status:string;unitPriceMinor:number};
export function checkoutMatches(intent:CheckoutIntent,userId:string,eventId:string,tickets:number,seatIds:string[],unitPriceMinor:number,now=Date.now()){
 return intent.status==="pending"&&intent.expiresAt>now&&intent.userId===userId&&intent.eventId===eventId&&intent.tickets===tickets&&intent.unitPriceMinor===unitPriceMinor&&JSON.stringify([...intent.seatIds].sort())===JSON.stringify([...seatIds].sort());
}
export function scopeCollection(name:string,demo:boolean){return demo?"demo_"+name:name}
export function canDemoAccess(method:string,path:string,all:boolean){
 if(method==="GET"&&path==="/api/auth/me")return true;
 if(method==="GET"&&path==="/api/events")return all;
 if(method==="POST"&&path==="/api/events")return true;
 if(/^[\w/.-]+$/.test(path)&&/^\/api\/events\/[^/]+$/.test(path)&&["PUT","DELETE"].includes(method))return true;
 if(method==="POST"&&/^\/api\/events\/[^/]+\/add-seats$/.test(path))return true;
 if(path==="/api/venues"&&["GET","POST"].includes(method))return true;
 return (method==="GET"&&path==="/api/admin/analytics")||(method==="POST"&&path==="/api/media/upload");
}
