import type {ApiEvent} from "../api/contract";
export const SEATS_PER_ROW:number;
export function rowLabel(index:number):string;
export function seatPosition(id:string):{row:number;seat:number};
export function seatLevel(row:number,totalRows:number):"Lower"|"Middle"|"Upper";
export function pickTopEvents(events:ApiEvent[],city:string,now?:number):ApiEvent[];
