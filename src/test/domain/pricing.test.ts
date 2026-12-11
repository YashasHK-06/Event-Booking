import {describe,it,expect} from "vitest";
import {bookingPrice} from "../../lib/domain/pricing";
describe("checkout price",()=>{
 it("charges a 1% platform fee and 18% illustrative tax on the fee",()=>expect(bookingPrice(49900,2)).toEqual({subtotalMinor:99800,platformFeeMinor:998,taxMinor:180,payableMinor:100978}));
 it("caps the fee at INR 15 per order",()=>expect(bookingPrice(149900,2)).toEqual({subtotalMinor:299800,platformFeeMinor:1500,taxMinor:270,payableMinor:301570}));
 it("does not charge for free events",()=>expect(bookingPrice(0,3)).toEqual({subtotalMinor:0,platformFeeMinor:0,taxMinor:0,payableMinor:0}));
 it("uses whole paise and rejects invalid input",()=>{
 expect(bookingPrice(149,1)).toEqual({subtotalMinor:149,platformFeeMinor:1,taxMinor:0,payableMinor:150});
 expect(()=>bookingPrice(100,-1)).toThrow();
 expect(()=>bookingPrice(100,1.5)).toThrow();
 expect(()=>bookingPrice(-1,1)).toThrow();
 });
});
