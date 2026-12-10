import test from "node:test";
import assert from "node:assert/strict";
import {rowLabel,seatPosition,seatLevel,pickTopEvents} from "./discovery-layout.mjs";
test("seat IDs retain a stable row and number",()=>{assert.deepEqual(seatPosition("P-001"),{row:0,seat:1});assert.deepEqual(seatPosition("P-011"),{row:1,seat:1});assert.deepEqual(seatPosition("N-062"),{row:6,seat:2});assert.equal(rowLabel(26),"AA")});
test("levels progress from pitch to back",()=>{assert.equal(seatLevel(0,7),"Lower");assert.equal(seatLevel(3,7),"Middle");assert.equal(seatLevel(6,7),"Upper");assert.equal(seatLevel(1,2),"Upper")});
const e=(id,category,city="Bengaluru",extra={})=>({id,category,city,status:"published",startsAt:"2030-01-01",availableSeats:10,...extra});
test("cricket is preferred and other genres are diversified",()=>{const items=[e("a","Music"),e("b","Music"),e("c","Cricket"),e("d","Comedy")];assert.deepEqual(pickTopEvents(items,"Bengaluru",0).map(x=>x.id),["c","a","d"])});
test("excludes other cities, started, sold-out and draft events",()=>{const items=[e("a","Cricket","Mumbai"),e("b","Music","Bengaluru",{availableSeats:0}),e("c","Theatre","Bengaluru",{status:"draft"}),e("d","Cricket","Bengaluru",{startsAt:"1969-01-01"}),e("e","Music")];assert.deepEqual(pickTopEvents(items,"Bengaluru",0).map(x=>x.id),["e"])});
