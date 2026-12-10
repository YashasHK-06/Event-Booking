import test from "node:test";import assert from "node:assert/strict";import {replaceHold,heldByOthers,HOLD_MS} from "./holds.mjs";
test("different customers cannot hold the same seat",()=>{const h=replaceHold([],"a",["N-001"],0);assert.throws(()=>replaceHold(h,"b",["N-001"],1));assert.deepEqual(heldByOthers(h,"b",1),["N-001"])});
test("expired holds can be acquired by someone else",()=>{const h=replaceHold([],"a",["N-001"],0);assert.equal(replaceHold(h,"b",["N-001"],HOLD_MS)[0].owner,"b")});
test("release and replace affect only the owner's seats",()=>{const h=replaceHold(replaceHold([],"a",["N-001"],0),"b",["S-001"],0);assert.deepEqual(heldByOthers(replaceHold(h,"a",[],1),"a",1),["S-001"])});
