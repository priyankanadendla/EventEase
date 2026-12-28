'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {success,failure}=require('../src/utils/httpResponse');
test('builds a consistent success envelope with optional metadata',()=>{assert.deepEqual(success([{id:1}],{page:1}),{success:true,data:[{id:1}],meta:{page:1}});});
test('omits metadata when it is not provided',()=>{assert.deepEqual(success({id:1}),{success:true,data:{id:1}});});
test('builds a consistent failure envelope and normalizes message',()=>{assert.deepEqual(failure('Not found','NOT_FOUND'),{success:false,error:{message:'Not found',code:'NOT_FOUND'}});});
