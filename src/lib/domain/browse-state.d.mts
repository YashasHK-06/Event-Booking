export type BrowseFilters={city:string;query:string;category:string;venue:string;from:string;to:string;min:string;max:string;filtersOpen:boolean};
export type BrowseSnapshot={page:"home"|"explore";filters:BrowseFilters;scrollY:number;eventId:string;section:"top-picks"|"events";offset:number};
export const FILTER_KEYS:string[];
export function normalizeBrowse(value:unknown,defaultCity?:string):BrowseFilters;
export function browseSnapshot(page:string,filters:BrowseFilters,scrollY:number,eventId:string,section:string,offset:number):BrowseSnapshot;
export function isBrowseSnapshot(v:unknown):v is BrowseSnapshot;
