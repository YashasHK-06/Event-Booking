import {describe,it,expect} from "vitest";
import {checkoutMatches,scopeCollection,canDemoAccess} from "../src/lib/domain/checkout-policy";
const intent={userId:"u1",eventId:"e1",tickets:2,seatIds:["A","B"],expiresAt:2000,status:"pending",unitPriceMinor:100};
describe("checkout",()=>{
 it("accepts the matching unexpired checkout",()=>expect(checkoutMatches(intent,"u1","e1",2,["B","A"],100,1000)).toBe(true));
 it("rejects another user, wrong event, quantity, price, seats or expired intent",()=>{
  expect(checkoutMatches(intent,"u2","e1",2,["A","B"],100,1000)).toBe(false);
  expect(checkoutMatches(intent,"u1","e2",2,["A","B"],100,1000)).toBe(false);
  expect(checkoutMatches(intent,"u1","e1",1,["A","B"],100,1000)).toBe(false);
  expect(checkoutMatches(intent,"u1","e1",2,["A","B"],101,1000)).toBe(false);
  expect(checkoutMatches(intent,"u1","e1",2,["A","C"],100,1000)).toBe(false);
  expect(checkoutMatches(intent,"u1","e1",2,["A","B"],100,2000)).toBe(false);
  expect(checkoutMatches({...intent,status:"paid"},"u1","e1",2,["A","B"],100,1000)).toBe(false);
 });
});
describe("demo isolation",()=>{
 it("never maps sandbox collections to production",()=>expect(scopeCollection("events",true)).toBe("demo_events"));
 it("preserves owner collections",()=>expect(scopeCollection("events",false)).toBe("events"));
 it("allows admin routes but rejects checkout and customer data",()=>{
  expect(canDemoAccess("GET","/api/events",true)).toBe(true);
  expect(canDemoAccess("POST","/api/events/e/book",false)).toBe(false);
  expect(canDemoAccess("GET","/api/bookings/me",false)).toBe(false);
  expect(canDemoAccess("POST","/api/auth/admin/register",false)).toBe(false);
 });
});
