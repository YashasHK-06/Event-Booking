export function adminSetupAllowed(email:string,code:unknown,owner:string|undefined,secret:string|undefined):boolean {
 return Boolean(owner&&secret&&secret.length>=24&&typeof code==="string"&&email.trim().toLowerCase()===owner.trim().toLowerCase()&&code.trim()===secret.trim());
}
export function isLocalReservation(offline:boolean,external:boolean,localId:boolean):boolean {
 return offline||external||localId;
}
export function isLocalEventId(id:string):boolean {return /^(demo-|sample-)/.test(id)}
