export function artworkPool(event:{title:string;category:string;venueName?:string|null}):string|null;

export function artworkCount(pool:string):number;
export function artworkVariant(pool:string,random?:()=>number):number;
