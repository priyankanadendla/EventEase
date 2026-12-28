const test = require('node:test');
const assert = require('node:assert/strict');
const { createRegistrationReference, verifyRegistrationReference } = require('../src/utils/registrationReference');
test('creates deterministic human-readable references', () => assert.equal(createRegistrationReference(42), createRegistrationReference(42)));
test('verifies a valid reference', () => assert.equal(verifyRegistrationReference(createRegistrationReference(123)), true));
test('detects altered references and prefixes', () => { const ref = createRegistrationReference(123); assert.equal(verifyRegistrationReference(ref.replace('123', '124')), false); assert.equal(verifyRegistrationReference(ref, 'EV'), false); });
test('rejects invalid IDs and prefixes', () => { assert.throws(() => createRegistrationReference(0), TypeError); assert.throws(() => createRegistrationReference(1, 'bad-prefix'), TypeError); });