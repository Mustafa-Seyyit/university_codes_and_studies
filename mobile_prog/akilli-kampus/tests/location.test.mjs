import assert from 'node:assert/strict';
import { setImmediate, setTimeout } from 'node:timers/promises';
import test from 'node:test';
import { addressLabel, firstObservation } from '../src/native/location-workflow.mjs';

test('accepts only the first location update and releases the native watch', async () => {
  let updates;
  let removals = 0;
  const observation = firstObservation(async receive => {
    updates = receive;
    return { remove: () => { removals += 1; } };
  }, { timeoutMs: 500, timeoutError: new Error('timeout') });
  await setImmediate();
  updates({ latitude: 41 });
  updates({ latitude: 42 });
  assert.deepEqual(await observation, { latitude: 41 });
  assert.equal(removals, 1);
});

test('GPS timeout rejects and releases a subscription that becomes ready afterward', async () => {
  let complete;
  let removals = 0;
  const observation = firstObservation(() => new Promise(resolve => { complete = resolve; }), {
    timeoutMs: 10, timeoutError: new Error('timeout'),
  });
  await assert.rejects(observation, /timeout/);
  complete({ remove: () => { removals += 1; } });
  await setImmediate();
  assert.equal(removals, 1);
});

test('native subscription failure rejects and active native errors release the watch', async () => {
  const options = { timeoutMs: 200, timeoutError: new Error('timeout') };
  await assert.rejects(firstObservation(async () => { throw new Error('not available'); }, options), /not available/);
  let removals = 0;
  await assert.rejects(firstObservation(async (_receive, fail) => {
    setTimeout(10).then(() => fail(new Error('service stopped')));
    return { remove: () => { removals += 1; } };
  }, options), /service stopped/);
  assert.equal(removals, 1);
});

test('address labels discard duplicates, use available locality and tolerate no results', () => {
  assert.equal(addressLabel(null), '');
  assert.equal(addressLabel({ street: 'Kampüs', district: 'Merkez', subregion: 'Karabük',
    region: 'Karabük', country: 'Türkiye' }), 'Kampüs, Merkez, Karabük, Türkiye');
  assert.equal(addressLabel({ street: 'a'.repeat(260) }).length, 250);
});
