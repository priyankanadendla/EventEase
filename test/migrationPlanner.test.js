'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {getPendingMigrations}=require('../src/database/migrationPlanner');
const migrations=[{version:3,name:'third',statements:['SELECT 3']},{version:1,name:'first',statements:['SELECT 1']},{version:2,name:'second',statements:['SELECT 2']}];
test('returns unapplied migrations in version order without mutating input',()=>{const result=getPendingMigrations(migrations,[1]);assert.deepEqual(result.map(x=>x.version),[2,3]);assert.equal(migrations[0].version,3);});
test('returns an empty list when every migration is applied',()=>assert.deepEqual(getPendingMigrations(migrations,[1,2,3]),[]));
test('rejects duplicate migration versions',()=>assert.throws(()=>getPendingMigrations([...migrations,{...migrations[0]}]),/Duplicate/));
test('rejects malformed migration records and duplicate applied versions',()=>{assert.throws(()=>getPendingMigrations([{version:0,name:'bad',statements:[]}]),/positive integer/);assert.throws(()=>getPendingMigrations(migrations,[1,1]),/unique/);});
