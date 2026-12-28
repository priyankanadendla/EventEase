'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createLogger}=require('../src/utils/logger');
test('writes structured JSON with timestamp, level, message, and context',()=>{const lines=[];const logger=createLogger({sink:line=>lines.push(line),clock:()=>new Date('2026-12-28T00:00:00.000Z')});logger.info('request completed',{status:200});const record=JSON.parse(lines[0]);assert.deepEqual(record,{timestamp:'2026-12-28T00:00:00.000Z',level:'info',message:'request completed',context:{status:200}});});
test('supports warning and error levels',()=>{const records=[];const logger=createLogger({sink:line=>records.push(JSON.parse(line))});logger.warn('slow');logger.error('failed');assert.deepEqual(records.map(x=>x.level),['warn','error']);});
test('rejects invalid logger dependencies',()=>assert.throws(()=>createLogger({sink:'not a function'}),/functions/));
