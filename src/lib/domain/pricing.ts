export type PriceBreakdown={subtotalMinor:number;platformFeeMinor:number;taxMinor:number;payableMinor:number};
export function bookingPrice(unitPriceMinor:number,tickets:number):PriceBreakdown{
 if(!Number.isSafeInteger(unitPriceMinor)||unitPriceMinor<0||!Number.isSafeInteger(tickets)||tickets<1)throw new Error("Invalid ticket price or quantity");
 const subtotalMinor=unitPriceMinor*tickets;
 if(!Number.isSafeInteger(subtotalMinor)||subtotalMinor>Number.MAX_SAFE_INTEGER-2000)throw new Error("Order value exceeds limit");
 const platformFeeMinor=Math.min(1500,Math.round(subtotalMinor/100));
 const taxMinor=Math.round(platformFeeMinor*18/100);
 return {subtotalMinor,platformFeeMinor,taxMinor,payableMinor:subtotalMinor+platformFeeMinor+taxMinor};
}
