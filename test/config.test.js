'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {loadConfig}=require('../src/utils/config');
test('uses development defaults',()=>{const config=loadConfig({});assert.equal(config.port,4200);assert.equal(config.nodeEnv,'development');});
test('parses a valid port and environment',()=>{const config=loadConfig({PORT:'8080',NODE_ENV:'test'});assert.equal(config.port,8080);assert.equal(config.nodeEnv,'test');});
test('rejects invalid ports and environment names',()=>{assert.throws(()=>loadConfig({PORT:'70000'}),/PORT/);assert.throws(()=>loadConfig({NODE_ENV:'staging'}),/NODE_ENV/);});
test('requires a strong JWT secret in production',()=>{assert.throws(()=>loadConfig({NODE_ENV:'production',JWT_SECRET:'short'}),/JWT_SECRET/);assert.equal(loadConfig({NODE_ENV:'production',JWT_SECRET:'x'.repeat(40)}).nodeEnv,'production');});
