import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createRepository } from '../src/data/repository.mjs';
import { defaultReport } from '../src/domain/reports.mjs';

const position = { latitude: 41.2, longitude: 32.65, accuracy: 8 };
const input = {
  ...defaultReport, title: 'Kaldırım arızası', description: 'Taşlar kırılmış.',
  address: 'Merkez Kütüphane', coordinates: position,
};
const picture = { uri: 'file:///temporary/photo.jpg', width: 640, height: 480 };
const legacyReport = {
  id: '101', baslik: 'Kampüs ışıkları', aciklama: 'Lambalar söndü.', kategori: 'Elektrik', durum: 'Beklemede',
  tarih: '2026-11-30T10:30:00Z', konum: position, fotograf: 'file:///obsolete/sandbox/bildirimler/101.jpg',
};

function adapter(native, before = () => {}) {
  const db = {
    async execAsync(sql) {
      before(sql);
      native.exec(sql);
    },
    async runAsync(sql, args = []) {
      before(sql, args);
      return native.prepare(sql).run(...args);
    },
    async getFirstAsync(sql, args = []) {
      before(sql, args);
      return native.prepare(sql).get(...args) ?? null;
    },
    async getAllAsync(sql, args = []) {
      before(sql, args);
      return native.prepare(sql).all(...args);
    },
    async withExclusiveTransactionAsync(callback) {
      native.exec('BEGIN IMMEDIATE');
      try {
        await callback(db);
        native.exec('COMMIT');
      } catch (error) {
        native.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return db;
}

async function fixture(t, initialLegacy = null) {
  const root = await mkdtemp(join(tmpdir(), 'akilli-kampus-test-'));
  const connections = [];
  const path = 'kampus.db';
  const controls = { raw: initialLegacy, writes: 0, removals: 0 };
  let id = 0;
  let date = Date.UTC(2026, 11, 1);
  const legacyStorage = {
    async read() {
      if (controls.readFails) throw new Error('storage unavailable');
      return controls.raw;
    },
    async digest(value) { return createHash('sha256').update(value).digest('hex'); },
    async remove() {
      if (controls.legacyRemoveFails) throw new Error('legacy storage busy');
      controls.raw = null;
    },
  };
  const media = {
    async prepare(asset, filename) {
      await mkdir(dirname(join(root, filename)), { recursive: true });
      await writeFile(join(root, filename), asset.uri);
      controls.writes += 1;
      if (controls.badPhoto === asset.uri) throw new Error('copy interrupted');
    },
    async remove(filename) {
      if (controls.removeFails) throw new Error('file locked');
      await rm(join(root, filename), { force: true });
      controls.removals += 1;
    },
    async listManaged() {
      await mkdir(join(root, 'media-v2'), { recursive: true });
      return (await readdir(join(root, 'media-v2'))).map(name => 'media-v2/' + name);
    },
  };
  function open() {
    const native = new DatabaseSync(join(root, path));
    connections.push(native);
    const db = adapter(native, (sql, args) => controls.before?.(sql, args));
    return {
      db, repository: createRepository(db, {
        legacyStorage, media, makeId: () => 'test-' + (++id), now: () => controls.sameTime ? date : date++,
      }),
    };
  }
  t.after(async () => {
    for (const connection of connections) connection.close();
    await rm(root, { recursive: true, force: true });
  });
  return { root, controls, open, ...open() };
}

const save = (repository, fields = {}) => repository.save({ ...input, ...fields }, { added: [picture] });
const files = root => readdir(join(root, 'media-v2'));

test('fresh install opens, validates API input, persists media and report across connections', async t => {
  const { repository, root, open, controls } = await fixture(t);
  assert.deepEqual(await repository.dashboard(), { counts: { total: 0, statuses: {}, categories: {} }, recent: [], skipped: 0 });
  await assert.rejects(repository.save({ ...input, title: '' }, { added: [picture] }), { code: 'validation' });
  await assert.rejects(repository.save(input, { added: Array(5).fill(picture) }), { code: 'photos' });
  assert.equal(controls.writes, 0);
  const id = await save(repository);
  const { repository: restarted } = open();
  const row = await restarted.report(id);
  assert.equal(await readFile(join(root, row.photos[0]), 'utf8'), picture.uri);
  assert.deepEqual(row.coordinates, position);
  assert.equal(row.status, 'pending');
  assert.equal(row.history.length, 1);
  assert.equal(row.updatedAt, row.createdAt);
  assert.equal((await restarted.list()).reports[0].cover, row.photos[0]);
  assert.equal(await restarted.report(['id']), null);
  assert.equal(await restarted.report('missing'), null);
});

test('atomically imports compatible legacy records and keeps malformed data in quarantine', async t => {
  const { repository, controls, root, open, db } = await fixture(t, JSON.stringify([legacyReport, null]));
  await mkdir(join(root, 'bildirimler'));
  await writeFile(join(root, 'bildirimler/101.jpg'), 'legacy photo');
  const dashboard = await repository.dashboard();
  assert.equal(dashboard.counts.total, 1);
  assert.equal(dashboard.skipped, 1);
  assert.deepEqual((await repository.report('101')).photos, ['bildirimler/101.jpg']);
  assert.equal(await readFile(join(root, 'bildirimler/101.jpg'), 'utf8'), 'legacy photo');
  assert.equal(controls.raw, null);
  assert.equal((await db.getFirstAsync("SELECT value FROM settings WHERE key = 'legacy_quarantine'")).value, '[null]');
  assert.equal((await open().repository.list()).reports.length, 1);
});

test('failed migration rolls back all records and preserves the source for retry', async t => {
  const { repository, controls, db } = await fixture(t, JSON.stringify([legacyReport]));
  controls.before = sql => {
    if (sql.startsWith('INSERT INTO status_history')) throw new Error('insert aborted');
  };
  await assert.rejects(repository.dashboard(), /insert aborted/);
  assert.ok(controls.raw);
  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, 0);
  await assert.rejects(db.getFirstAsync('SELECT * FROM reports'), /no such table/);
  controls.before = undefined;
  assert.equal((await repository.dashboard()).counts.total, 1);
  assert.equal(controls.raw, null);
});

test('legacy cleanup retries an interrupted removal and preserves a changed source', async t => {
  const raw = JSON.stringify([legacyReport]);
  const { repository, controls, open } = await fixture(t, raw);
  controls.legacyRemoveFails = true;
  assert.equal((await repository.dashboard()).counts.total, 1);
  assert.equal(controls.raw, raw);
  controls.legacyRemoveFails = false;
  controls.raw = 'different data';
  assert.equal((await open().repository.dashboard()).counts.total, 1);
  assert.equal(controls.raw, 'different data');
  controls.raw = raw;
  assert.equal((await open().repository.dashboard()).counts.total, 1);
  assert.equal(controls.raw, null);
});

test('does not downgrade a database from a future release', async t => {
  const { repository, db } = await fixture(t);
  await db.execAsync('PRAGMA user_version = 12');
  await assert.rejects(repository.list(), { code: 'version' });
  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, 12);
});

test('concurrent writes each commit exactly once and pagination has no gaps with equal timestamps', async t => {
  const { repository, controls } = await fixture(t);
  controls.sameTime = true;
  const ids = await Promise.all(Array.from({ length: 45 }, (_, index) => save(repository, {
    title: 'Sorun #' + index, priority: index % 3 + 1,
  })));
  for (const sort of ['newest', 'oldest', 'priority']) {
    const paginated = [];
    let cursor = null;
    do {
      const page = await repository.list({ sort }, cursor);
      assert.ok(page.reports.length <= 20);
      paginated.push(...page.reports);
      cursor = page.next;
    } while (cursor);
    assert.equal(paginated.length, ids.length);
    assert.deepEqual(new Set(paginated.map(row => row.id)), new Set(ids));
    if (sort === 'priority') {
      assert.deepEqual(paginated.map(row => row.priority), [...paginated].map(row => row.priority).sort((a, b) => b - a));
    } else {
      assert.deepEqual(paginated.map(row => row.id), sort === 'newest' ? [...ids].sort().reverse() : [...ids].sort());
    }
  }
});

test('filters jointly by Turkish terms, category and status, and binds untrusted search safely', async t => {
  const { repository } = await fixture(t);
  const first = await save(repository, { title: 'Işık arızası', category: 'electrical' });
  await save(repository, { title: 'Arıza yok', category: 'internet' });
  const pending = await save(repository, { title: 'Işık arızası', category: 'electrical' });
  await repository.setStatus(first, 'resolved');
  const page = await repository.list({ search: 'ISIK KUTUPHANE', category: 'electrical', status: 'resolved' });
  assert.deepEqual(page.reports.map(row => row.id), [first]);
  assert.deepEqual((await repository.list({ search: 'ışık', status: 'pending' })).reports.map(row => row.id), [pending]);
  assert.equal((await repository.list({ search: "x'; DROP TABLE reports; --", sort: '__proto__' })).reports.length, 0);
  assert.equal((await repository.statistics()).total, 3);
});

test('detail edits keep creation date, update search fields and reconcile removed photos', async t => {
  const { repository, root } = await fixture(t);
  const id = await repository.save(input, { added: [picture, { ...picture, uri: 'file:///temporary/second.jpg' }] });
  const old = await repository.report(id);
  await repository.setStatus(id, 'in_progress');
  await repository.save({ ...input, title: 'Sorun değişti', category: 'cleaning', priority: 3 }, { id, kept: [old.photos[1]] });
  const edited = await repository.report(id);
  assert.equal(edited.status, 'in_progress');
  assert.equal(edited.createdAt, old.createdAt);
  assert.ok(edited.updatedAt > old.updatedAt);
  assert.equal(edited.title, 'Sorun değişti');
  assert.equal(edited.priority, 3);
  assert.deepEqual(edited.photos, [old.photos[1]]);
  assert.deepEqual(await files(root), [old.photos[1].split('/')[1]]);
  assert.equal((await repository.list({ search: 'Degisti', category: 'cleaning' })).reports[0].id, id);
  await assert.rejects(repository.save(input, { id, kept: ['bildirimler/unrelated.jpg'] }), { code: 'photos' });
  await assert.rejects(repository.save(input, { id }), { code: 'validation' });
});

test('partial photo preparation or SQL failure removes only the new files and permits retry', async t => {
  const { repository, root, controls } = await fixture(t);
  const id = await save(repository);
  const before = await files(root);
  controls.badPhoto = 'file:///temporary/broken.jpg';
  await assert.rejects(repository.save(input, {
    added: [picture, { ...picture, uri: controls.badPhoto }],
  }), /copy interrupted/);
  assert.deepEqual(await files(root), before);
  controls.before = sql => {
    if (sql.startsWith('INSERT INTO status_history')) throw new Error('SQL write failed');
  };
  await assert.rejects(save(repository), /SQL write failed/);
  assert.equal((await repository.statistics()).total, 1);
  assert.deepEqual(await files(root), before);
  assert.ok(await repository.report(id));
  controls.before = undefined;
  await save(repository);
  assert.equal((await repository.statistics()).total, 2);
});

test('status history ignores repeat submissions and rolls back with status on SQL errors', async t => {
  const { repository, controls } = await fixture(t);
  const id = await save(repository);
  await Promise.all([repository.setStatus(id, 'in_progress'), repository.setStatus(id, 'in_progress')]);
  controls.before = sql => {
    if (sql.startsWith('INSERT INTO status_history')) throw new Error('history unavailable');
  };
  await assert.rejects(repository.setStatus(id, 'resolved'), /history unavailable/);
  assert.equal((await repository.report(id)).status, 'in_progress');
  controls.before = undefined;
  await repository.setStatus(id, 'resolved');
  const row = await repository.report(id);
  assert.deepEqual(row.history.map(event => event.status), ['resolved', 'in_progress', 'pending']);
  await assert.rejects(repository.setStatus(id, 'bad'), { code: 'status' });
  assert.equal((await repository.dashboard()).counts.statuses.resolved, 1);
});

test('delete is idempotent, with recovery of deferred and orphaned media on startup', async t => {
  const { repository, open, root, db, controls } = await fixture(t);
  const id = await save(repository);
  await repository.setStatus(id, 'resolved');
  controls.removeFails = true;
  await repository.remove(id);
  await repository.remove(id);
  assert.equal(await repository.report(id), null);
  assert.equal((await db.getFirstAsync('SELECT count(*) AS total FROM status_history')).total, 0);
  assert.equal((await db.getFirstAsync('SELECT count(*) AS total FROM media_removals')).total, 1);
  assert.equal((await files(root)).length, 1);
  await writeFile(join(root, 'media-v2', 'orphan.jpg'), 'orphan');
  await writeFile(join(root, 'media-v2', 'keep.txt'), 'unmanaged');
  controls.removeFails = false;
  assert.equal((await open().repository.dashboard()).counts.total, 0);
  assert.deepEqual(await files(root), ['keep.txt']);
});

test('a shared legacy photo is removed only after its last reference is deleted', async t => {
  const { repository, root } = await fixture(t, JSON.stringify([legacyReport, { ...legacyReport, id: '102' }]));
  await mkdir(join(root, 'bildirimler'));
  const path = join(root, 'bildirimler/101.jpg');
  await writeFile(path, 'shared');
  await repository.remove('101');
  assert.equal(await readFile(path, 'utf8'), 'shared');
  await repository.remove('102');
  await assert.rejects(readFile(path), { code: 'ENOENT' });
});

test('map and analytics share the current data and omit reports without a valid location', async t => {
  const { repository } = await fixture(t, JSON.stringify([{ ...legacyReport, konum: null }]));
  const id = await save(repository, { category: 'cleaning' });
  await repository.setStatus(id, 'resolved');
  const stats = await repository.statistics();
  assert.deepEqual(stats, { total: 2, statuses: { resolved: 1, pending: 1 }, categories: { cleaning: 1, electrical: 1 } });
  assert.deepEqual((await repository.mapPoints()).map(point => point.id), [id]);
  assert.deepEqual(await repository.mapPoints('electrical'), []);
  assert.equal((await repository.mapPoints('cleaning'))[0].status, 'resolved');
});

test('nearby results are limited to open same-category reports within 150 m of the point', async t => {
  const { repository } = await fixture(t);
  const center = { latitude: 0, longitude: 179.9999 };
  const close = await save(repository, { coordinates: { latitude: 0, longitude: -179.9999 } });
  const same = await save(repository, { coordinates: center });
  const resolved = await save(repository, { coordinates: center });
  await repository.setStatus(resolved, 'resolved');
  await save(repository, { coordinates: center, category: 'cleaning' });
  await save(repository, { coordinates: { latitude: 0, longitude: 179.997 } });
  const results = await repository.nearby(center, 'infrastructure');
  assert.deepEqual(results.map(row => row.id), [same, close]);
  assert.equal(results[0].distance, 0);
  assert.ok(results[1].distance < 30);
  assert.deepEqual(await repository.nearby(null, 'infrastructure'), []);
});
