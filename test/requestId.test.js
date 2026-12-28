'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { requestId } = require('../src/middleware/requestId');
test('attaches generated ID to request and response', () => {
  const middleware=requestId({createId:()=> 'req-test-1'}), req={headers:{'x-request-id':'spoofed'}}, headers={};
  let nextCalled=false;
  middleware(req,{setHeader:(k,v)=>headers[k]=v},()=>{nextCalled=true;});
  assert.equal(req.requestId,'req-test-1'); assert.equal(headers['X-Request-Id'],'req-test-1'); assert.equal(nextCalled,true);
});
test('generates a fresh ID for each request', () => {
  let value=0; const middleware=requestId({createId:()=>String(++value)}), ids=[];
  for(let i=0;i<2;i++){const req={};middleware(req,{setHeader(){}},()=>{});ids.push(req.requestId);}
  assert.deepEqual(ids,['1','2']);
});
