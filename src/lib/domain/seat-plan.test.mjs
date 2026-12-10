import test from 'node:test';
import assert from 'node:assert/strict';
import { seatIds, chooseSeats } from './seat-plan.mjs';
test('capacity growth preserves existing identifiers',()=>{assert.deepEqual(seatIds(9).slice(0,8),seatIds(8));assert.equal(new Set(seatIds(81)).size,81)});
test('specific seats are selected exactly',()=>{assert.deepEqual(chooseSeats(16,['N-001'],2,['E-001','W-002']),['E-001','W-002'])});
test('reject duplicates, unavailable and unknown seats',()=>{for(const s of [['N-001','N-001'],['N-001','E-001'],['E-001','W-999']])assert.throws(()=>chooseSeats(16,['N-001'],2,s))});
test('quantity-only booking allocates open seats',()=>{assert.deepEqual(chooseSeats(8,['N-001'],2),['NE-001','E-001']);assert.throws(()=>chooseSeats(2,[],3))});
