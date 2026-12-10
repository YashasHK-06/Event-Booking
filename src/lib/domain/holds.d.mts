export type Hold={owner:string;seats:string[];expiresAt:number};
export const HOLD_MS:number;
export function activeHolds(holds:Hold[]|undefined,now?:number):Hold[];
export function replaceHold(holds:Hold[]|undefined,owner:string,seats:string[],now?:number):Hold[];
export function heldByOthers(holds:Hold[]|undefined,owner:string,now?:number):string[];
