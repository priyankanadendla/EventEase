const test = require('node:test');
const assert = require('node:assert/strict');
const { withBusyRetry } = require('../src/database/retry');

test('retries transient SQLite busy errors and returns success', async () => {
  let calls = 0;
  const delays = [];
  const result = await withBusyRetry(() => {
    calls += 1;
    if (calls < 3) throw Object.assign(new Error('locked'), { code: 'SQLITE_BUSY' });
    return 'ok';
  }, { attempts: 3, delayMs: 10, sleepFn: async ms => delays.push(ms) });
  assert.equal(result, 'ok');
  assert.equal(calls, 3);
  assert.deepEqual(delays, [10, 20]);
});
test('does not retry non-transient failures', async () => {
  let calls = 0;
  await assert.rejects(withBusyRetry(() => { calls += 1; throw new Error('bad query'); }, { sleepFn: async () => {} }), /bad query/);
  assert.equal(calls, 1);
});
test('throws after exhausting retry attempts', async () => {
  let calls = 0;
  await assert.rejects(withBusyRetry(() => { calls += 1; throw Object.assign(new Error('busy'), { code: 'SQLITE_LOCKED' }); }, { attempts: 2, sleepFn: async () => {} }), /busy/);
  assert.equal(calls, 2);
});
test('validates retry options', async () => {
  await assert.rejects(withBusyRetry(null), TypeError);
  await assert.rejects(withBusyRetry(() => {}, { attempts: 0 }), TypeError);
});