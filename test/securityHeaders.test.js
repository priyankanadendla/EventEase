'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { securityHeaders } = require('../src/middleware/securityHeaders');
test('sets baseline security headers and continues request', () => {
  const headers={}; let called=false;
  securityHeaders()({}, {setHeader:(k,v)=>headers[k]=v}, ()=>called=true);
  assert.equal(headers['X-Content-Type-Options'],'nosniff');
  assert.equal(headers['X-Frame-Options'],'DENY');
  assert.equal(headers['Referrer-Policy'],'strict-origin-when-cross-origin');
  assert.equal(called,true);
});
test('allows explicit header overrides', () => {
  const headers={};
  securityHeaders({headers:{'X-Frame-Options':'SAMEORIGIN'}})({}, {setHeader:(k,v)=>headers[k]=v}, ()=>{});
  assert.equal(headers['X-Frame-Options'],'SAMEORIGIN');
});
