import test from 'node:test';
import assert from 'node:assert/strict';
import { matchRoute } from './route-match.mjs';

test('matches search before event IDs and tolerates trailing slash',()=>{
  assert.deepEqual(matchRoute('/api/events/search/'),{name:'search',params:{}});
});
test('extracts event and booking IDs',()=>{
  assert.deepEqual(matchRoute('/api/events/abc/book'),{name:'book',params:{id:'abc'}});
  assert.deepEqual(matchRoute('/api/bookings/xyz/cancel'),{name:'cancel',params:{id:'xyz'}});
});
test('unknown paths do not match',()=>{
  assert.equal(matchRoute('/api/events/abc/unknown'),null);
  assert.equal(matchRoute('/admin'),null);
});
test('restricts media paths to valid image identifiers',()=>{
  assert.equal(matchRoute('/api/media/../secrets'),null);
  assert.deepEqual(matchRoute('/api/media/events/123abc.jpg'),{name:'media',params:{_splat:'events/123abc.jpg'}});
});
