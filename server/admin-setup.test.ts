import {describe,it,expect} from "vitest";
import {adminSetupAllowed,isLocalReservation} from "../src/lib/domain/access-policy";
describe("administrator registration",()=>{
 it("fails closed without a configured setup secret",()=>expect(adminSetupAllowed("owner@example.com","anything","owner@example.com",undefined)).toBe(false));
 it("rejects wrong email and wrong code",()=>{
  const secret="a-long-unique-setup-secret";
  expect(adminSetupAllowed("other@example.com",secret,"owner@example.com",secret)).toBe(false);
  expect(adminSetupAllowed("owner@example.com","wrong","owner@example.com",secret)).toBe(false);
 });
 it("accepts a matching code with surrounding paste whitespace",()=>{
  const secret="a-long-unique-setup-secret";
  expect(adminSetupAllowed("owner@example.com","  "+secret+"\n","owner@example.com",secret)).toBe(true);
 });
 it("allows only the configured owner with the matching code",()=>{
  const secret="a-long-unique-setup-secret";
  expect(adminSetupAllowed("OWNER@example.com",secret,"owner@example.com",secret)).toBe(true);
 });
});
describe("reservation routing",()=>{
 it("keeps database-backed samples persistent",()=>expect(isLocalReservation(false,false,false)).toBe(false));
 it("keeps offline and external listings simulated",()=>{
  expect(isLocalReservation(true,false,false)).toBe(true);
  expect(isLocalReservation(false,true,false)).toBe(true);
  expect(isLocalReservation(false,false,true)).toBe(true);
 });
});
