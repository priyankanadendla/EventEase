'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../src/middleware/rateLimiter');

function response() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    set(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

test('allows requests up to the configured maximum', () => {
  let calls = 0;
  const limiter = createRateLimiter({ max: 2, windowMs: 1000, now: () => 10 });
  limiter({ ip: 'a' }, response(), () => calls++);
  limiter({ ip: 'a' }, response(), () => calls++);
  assert.equal(calls, 2);
});

test('rejects requests above the limit with Retry-After', () => {
  const limiter = createRateLimiter({ max: 1, windowMs: 5000, now: () => 1000 });
  limiter({ ip: 'a' }, response(), () => {});
  const res = response();
  limiter({ ip: 'a' }, res, () => assert.fail('next must not run'));
  assert.equal(res.statusCode, 429);
  assert.equal(res.headers['Retry-After'], '5');
});

test('resets an expired window', () => {
  let time = 0;
  let calls = 0;
  const limiter = createRateLimiter({ max: 1, windowMs: 100, now: () => time });
  limiter({ ip: 'a' }, response(), () => calls++);
  time = 100;
  limiter({ ip: 'a' }, response(), () => calls++);
  assert.equal(calls, 2);
});

test('tracks clients independently', () => {
  let calls = 0;
  const limiter = createRateLimiter({ max: 1, now: () => 0 });
  limiter({ ip: 'a' }, response(), () => calls++);
  limiter({ ip: 'b' }, response(), () => calls++);
  assert.equal(calls, 2);
});
