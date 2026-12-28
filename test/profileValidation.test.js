'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateProfileUpdate } = require('../src/utils/profileValidation');
test('accepts a name-only update', () => assert.deepEqual(validateProfileUpdate({name:' Priya '}), {valid:true,value:{name:'Priya'}}));
test('normalizes email-only updates', () => assert.deepEqual(validateProfileUpdate({email:' USER@EXAMPLE.COM '}), {valid:true,value:{email:'user@example.com'}}));
test('rejects invalid email and short name', () => { assert.equal(validateProfileUpdate({email:'bad'}).field,'email'); assert.equal(validateProfileUpdate({name:'x'}).field,'name'); });
test('rejects empty, unsupported, and non-object payloads', () => { assert.equal(validateProfileUpdate({}).valid,false); assert.equal(validateProfileUpdate({role:'admin'}).valid,false); assert.equal(validateProfileUpdate([]).valid,false); });
