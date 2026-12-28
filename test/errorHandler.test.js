'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {errorHandler}=require('../src/middleware/errorHandler');
function response(){return {code:200,body:null,headersSent:false,status(n){this.code=n;return this;},json(v){this.body=v;return this;}};}
test('maps oversized request bodies to 413',()=>{const res=response();errorHandler({logger:{error(){}}})({type:'entity.too.large'},{},res,()=>{});assert.equal(res.code,413);});
test('maps malformed JSON to 400',()=>{const err=Object.assign(new SyntaxError('bad'),{status:400,body:'{' });const res=response();errorHandler({logger:{error(){}}})(err,{},res,()=>{});assert.equal(res.code,400);});
test('hides unexpected internal errors from clients',()=>{const res=response();errorHandler({logger:{error(){}}})(new Error('secret detail'),{},res,()=>{});assert.equal(res.code,500);assert.deepEqual(res.body,{error:'Unexpected server error.'});});
test('delegates when headers have already been sent',()=>{let delegated=false;const res=response();res.headersSent=true;errorHandler() (new Error('x'),{},res,()=>delegated=true);assert.equal(delegated,true);});
