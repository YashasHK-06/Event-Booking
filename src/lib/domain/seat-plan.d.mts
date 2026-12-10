export const sections: readonly string[];
export function seatIds(capacity:number):string[];
export function chooseSeats(capacity:number,occupied:string[],quantity:number,requested?:string[]):string[];
