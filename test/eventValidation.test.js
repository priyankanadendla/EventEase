'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isRealIsoDate, validateEventInput } = require('../src/utils/eventValidation');
const valid = { title:'Tech Summit', category:'Technology', description:'Developer conference', venue:'Convention Centre', event_date:'2027-02-18', capacity:'100', price:'49.5' };
test('accepts and normalizes valid event data', () => { const r=validateEventInput(valid); assert.equal(r.valid,true); assert.equal(r.value.capacity,100); assert.equal(r.value.price,49.5); });
test('rejects impossible calendar dates', () => { assert.equal(isRealIsoDate('2027-02-30'),false); assert.equal(validateEventInput({...valid,event_date:'2027-02-30'}).field,'event_date'); });
test('rejects invalid capacity and negative price', () => { assert.equal(validateEventInput({...valid,capacity:'0'}).field,'capacity'); assert.equal(validateEventInput({...valid,price:'-1'}).field,'price'); });
test('rejects missing and oversized text fields', () => { assert.equal(validateEventInput({...valid,title:''}).field,'title'); assert.equal(validateEventInput({...valid,description:'x'.repeat(2001)}).field,'description'); });
