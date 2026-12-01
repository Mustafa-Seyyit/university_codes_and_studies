import {
  categories, categoryFor, distanceMeters, MAX_PHOTOS, NEARBY_DISTANCE, normalize, searchBounds,
  searchTerms, statuses, toCoordinates, validCoordinates, validId, validateReport,
} from '../domain/reports.mjs';
import { readLegacy } from './legacy.mjs';
import { isMediaPath } from './media-paths.mjs';
import { DATABASE_VERSION, insertHistory, insertReport, schema } from './schema.mjs';

export class ReportError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function photoPaths(value) {
  return JSON.parse(value).filter(isMediaPath);
}

function coordinatesOf(row) {
  return toCoordinates({ latitude: row.latitude, longitude: row.longitude, accuracy: row.accuracy });
}

function reportOf(row) {
  if (!row) return null;
  return {
    id: row.id, title: row.title, description: row.description, category: row.category, status: row.status,
    priority: row.priority, address: row.address, coordinates: coordinatesOf(row), photos: photoPaths(row.photos),
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function searchText(report) {
  return normalize([report.title, report.description, categoryFor(report.category).label, report.address].join(' '));
}

function insertValues(report) {
  return [
    report.id, report.title, report.description, report.category, report.status, report.priority, report.address,
    report.coordinates?.latitude ?? null, report.coordinates?.longitude ?? null, report.coordinates?.accuracy ?? null,
    JSON.stringify(report.photos), searchText(report), report.createdAt, report.createdAt,
  ];
}

const covers = `id, title, category, status, priority, created_at, json_extract(photos, '$[0]') AS cover`;
const sortOptions = {
  newest: { columns: 'created_at, id', direction: 'DESC', comparison: '<', key: row => [row.created_at, row.id] },
  oldest: { columns: 'created_at, id', direction: 'ASC', comparison: '>', key: row => [row.created_at, row.id] },
  priority: { columns: 'priority, created_at, id', direction: 'DESC', comparison: '<', key: row => [row.priority, row.created_at, row.id] },
};

function matching(filters) {
  const where = [];
  const params = [];
  for (const [field, options] of [['category', categories], ['status', statuses]]) {
    if (options.some(item => item.id === filters[field])) {
      where.push(field + ' = ?');
      params.push(filters[field]);
    }
  }
  for (const term of searchTerms(filters.search ?? '')) {
    where.push('instr(search_text, ?) > 0');
    params.push(term);
  }
  return { where, params };
}

const summaryOf = row => ({
  id: row.id, title: row.title, category: row.category, status: row.status, priority: row.priority,
  createdAt: row.created_at, cover: isMediaPath(row.cover) ? row.cover : null,
});

export function createRepository(db, { legacyStorage, media, makeId, now = Date.now }) {
  let initialization;
  let writes = Promise.resolve();

  async function transaction(work) {
    let result;
    await db.withExclusiveTransactionAsync(async tx => {
      result = await work(tx);
    });
    return result;
  }

  async function removeUnreferenced(path) {
    if (!isMediaPath(path)) return;
    const used = await db.getFirstAsync(
      'SELECT 1 FROM reports, json_each(reports.photos) WHERE json_each.value = ? LIMIT 1', [path],
    );
    if (!used) await media.remove(path);
  }

  async function drainRemovals() {
    const pending = await db.getAllAsync('SELECT path FROM media_removals');
    for (const { path } of pending) {
      try {
        await removeUnreferenced(path);
        await db.runAsync('DELETE FROM media_removals WHERE path = ?', [path]);
      } catch {
        // The committed report change stays valid. Retry the file cleanup next time.
      }
    }
  }

  async function recoverFiles() {
    const rows = await db.getAllAsync('SELECT DISTINCT value AS path FROM reports, json_each(reports.photos)');
    const referenced = new Set(rows.map(row => row.path));
    for (const path of await media.listManaged()) {
      if (isMediaPath(path) && !referenced.has(path)) {
        await db.runAsync('INSERT OR IGNORE INTO media_removals (path) VALUES (?)', [path]);
      }
    }
    await drainRemovals();
  }

  async function finishLegacyMigration() {
    const pending = await db.getFirstAsync("SELECT value FROM settings WHERE key = 'legacy_digest'");
    if (!pending) return;
    const current = await legacyStorage.read();
    if (current !== null && await legacyStorage.digest(current) !== pending.value) return;
    if (current !== null) await legacyStorage.remove();
    await db.runAsync("DELETE FROM settings WHERE key = 'legacy_digest'");
  }

  function initialize() {
    if (initialization) return initialization;
    initialization = (async () => {
      const { user_version: version } = await db.getFirstAsync('PRAGMA user_version');
      if (version > DATABASE_VERSION) {
        throw new ReportError('version', 'Kayıtlar daha yeni bir uygulama sürümüyle oluşturulmuş.');
      }
      await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
      if (version === 0) {
        const raw = await legacyStorage.read();
        const legacy = readLegacy(raw);
        const digest = raw === null ? null : await legacyStorage.digest(raw);
        await transaction(async tx => {
          await tx.execAsync(schema);
          for (const report of legacy.reports) {
            await tx.runAsync(insertReport, insertValues(report));
            await tx.runAsync(insertHistory, [report.id, report.status, report.createdAt]);
          }
          await tx.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', ['legacy_skipped', String(legacy.skipped)]);
          if (legacy.quarantine !== undefined) {
            await tx.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', ['legacy_quarantine', legacy.quarantine]);
          }
          if (digest !== null) {
            await tx.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', ['legacy_digest', digest]);
          }
          await tx.execAsync('PRAGMA user_version = ' + DATABASE_VERSION);
        });
      }
      // The original remains available until the transaction is durable.
      await finishLegacyMigration().catch(() => {});
      try {
        await recoverFiles();
      } catch {
        // Startup can continue if the file directory is temporarily unavailable.
      }
    })().catch(error => {
      initialization = undefined;
      throw error;
    });
    return initialization;
  }

  function write(work) {
    const operation = writes.then(async () => {
      await initialize();
      return work();
    });
    writes = operation.catch(() => {});
    return operation;
  }

  async function enqueueRemovals(tx, paths) {
    for (const path of paths) {
      await tx.runAsync('INSERT OR IGNORE INTO media_removals (path) VALUES (?)', [path]);
    }
  }

  async function cleanupAfterWrite() {
    try {
      await drainRemovals();
    } catch {
      // Queued cleanup will be retried without failing an already-committed action.
    }
  }

  async function statistics() {
    await initialize();
    const rows = await db.getAllAsync('SELECT category, status, count(*) AS total FROM reports GROUP BY category, status');
    const counts = { total: 0, statuses: {}, categories: {} };
    for (const { category, status, total } of rows) {
      counts.total += total;
      counts.statuses[status] = (counts.statuses[status] ?? 0) + total;
      counts.categories[category] = (counts.categories[category] ?? 0) + total;
    }
    return counts;
  }

  return {
    async report(id) {
      if (!validId(id)) return null;
      await initialize();
      const row = await db.getFirstAsync('SELECT * FROM reports WHERE id = ?', [id]);
      if (!row) return null;
      const history = await db.getAllAsync(
        'SELECT sequence, status, recorded_at AS recordedAt FROM status_history WHERE report_id = ? ORDER BY sequence DESC',
        [id],
      );
      return { ...reportOf(row), history };
    },

    async list(filters = {}, cursor = null) {
      await initialize();
      const order = Object.hasOwn(sortOptions, filters.sort) ? sortOptions[filters.sort] : sortOptions.newest;
      const { where, params } = matching(filters);
      if (cursor?.length === order.columns.split(', ').length) {
        where.push('(' + order.columns + ') ' + order.comparison + ' (' + cursor.map(() => '?').join(',') + ')');
        params.push(...cursor);
      }
      const pageSize = 20;
      const sqlWhere = where.length ? ' WHERE ' + where.join(' AND ') : '';
      const orderBy = order.columns.split(', ').map(column => column + ' ' + order.direction).join(', ');
      const rows = await db.getAllAsync(
        'SELECT ' + covers + ' FROM reports' + sqlWhere + ' ORDER BY ' + orderBy + ' LIMIT ?',
        [...params, pageSize + 1],
      );
      const page = rows.slice(0, pageSize);
      return { reports: page.map(summaryOf), next: rows.length > pageSize ? order.key(page.at(-1)) : null };
    },

    statistics,

    async dashboard() {
      await initialize();
      const [counts, recent, skipped] = await Promise.all([
        statistics(),
        db.getAllAsync('SELECT ' + covers + ' FROM reports ORDER BY created_at DESC, id DESC LIMIT 3'),
        db.getFirstAsync("SELECT value FROM settings WHERE key = 'legacy_skipped'"),
      ]);
      return { counts, recent: recent.map(summaryOf), skipped: Number(skipped?.value ?? 0) };
    },

    async mapPoints(category) {
      await initialize();
      const filtered = categories.some(item => item.id === category);
      const rows = await db.getAllAsync(
        'SELECT id, title, category, status, latitude, longitude FROM reports WHERE latitude IS NOT NULL' +
          (filtered ? ' AND category = ?' : '') + ' ORDER BY created_at DESC, id DESC',
        filtered ? [category] : [],
      );
      return rows.map(row => ({
        id: row.id, title: row.title, category: row.category, status: row.status, coordinates: coordinatesOf(row),
      }));
    },

    async nearby(coordinates, category) {
      if (!validCoordinates(coordinates) || !categories.some(item => item.id === category)) return [];
      await initialize();
      const { south, north, west, east } = searchBounds(coordinates, NEARBY_DISTANCE);
      const longitudeSql = west <= east ? 'longitude BETWEEN ? AND ?' : '(longitude >= ? OR longitude <= ?)';
      const rows = await db.getAllAsync(
        "SELECT id, title, latitude, longitude FROM reports WHERE category = ? AND status <> 'resolved' " +
          'AND latitude BETWEEN ? AND ? AND ' + longitudeSql,
        [category, south, north, west, east],
      );
      return rows.map(row => ({ id: row.id, title: row.title, distance: distanceMeters(coordinates, row) }))
        .filter(row => row.distance <= NEARBY_DISTANCE).sort((a, b) => a.distance - b.distance).slice(0, 3);
    },

    save(input, { id, kept = [], added = [] }) {
      return write(async () => {
        const current = id && validId(id)
          ? reportOf(await db.getFirstAsync('SELECT * FROM reports WHERE id = ?', [id])) : null;
        if (id && !current) throw new ReportError('missing', 'Bildirim bulunamadı.');
        if (!Array.isArray(kept) || !Array.isArray(added) || kept.length + added.length > MAX_PHOTOS ||
            new Set(kept).size !== kept.length || kept.some(path => !current?.photos.includes(path))) {
          throw new ReportError('photos', 'Fotoğraf seçimini kontrol edin.');
        }
        const { clean, errors } = validateReport(input, kept.length + added.length, {
          original: current,
        });
        const firstError = Object.values(errors)[0];
        if (firstError) throw new ReportError('validation', firstError);

        const reportId = current?.id ?? makeId();
        const newPaths = [];
        try {
          for (const asset of added) {
            const path = 'media-v2/' + makeId() + '.jpg';
            newPaths.push(path);
            await media.prepare(asset, path);
          }
          const report = { ...clean, id: reportId, status: 'pending', photos: [...kept, ...newPaths], createdAt: now() };
          await transaction(async tx => {
            if (!current) {
              await tx.runAsync(insertReport, insertValues(report));
              await tx.runAsync(insertHistory, [reportId, report.status, report.createdAt]);
              return;
            }
            await tx.runAsync(
              'UPDATE reports SET title=?, description=?, category=?, priority=?, address=?, latitude=?, longitude=?, ' +
                'accuracy=?, photos=?, search_text=?, updated_at=? WHERE id=?',
              [
                report.title, report.description, report.category, report.priority, report.address,
                report.coordinates?.latitude ?? null, report.coordinates?.longitude ?? null, report.coordinates?.accuracy ?? null,
                JSON.stringify(report.photos), searchText(report), report.createdAt, reportId,
              ],
            );
            await enqueueRemovals(tx, current.photos.filter(path => !kept.includes(path)));
          });
        } catch (error) {
          await Promise.allSettled(newPaths.map(removeUnreferenced));
          throw error;
        }
        await cleanupAfterWrite();
        return reportId;
      });
    },

    setStatus(id, status) {
      return write(() => transaction(async tx => {
        if (!validId(id) || !statuses.some(item => item.id === status)) {
          throw new ReportError('status', 'Geçerli bir durum seçin.');
        }
        const row = await tx.getFirstAsync('SELECT status FROM reports WHERE id = ?', [id]);
        if (!row) throw new ReportError('missing', 'Bildirim bulunamadı.');
        if (row.status === status) return;
        const timestamp = now();
        await tx.runAsync('UPDATE reports SET status = ?, updated_at = ? WHERE id = ?', [status, timestamp, id]);
        await tx.runAsync(insertHistory, [id, status, timestamp]);
      }));
    },

    remove(id) {
      return write(async () => {
        if (!validId(id)) return;
        await transaction(async tx => {
          const row = await tx.getFirstAsync('SELECT photos FROM reports WHERE id = ?', [id]);
          if (!row) return;
          await tx.runAsync('DELETE FROM status_history WHERE report_id = ?', [id]);
          await tx.runAsync('DELETE FROM reports WHERE id = ?', [id]);
          await enqueueRemovals(tx, photoPaths(row.photos));
        });
        await cleanupAfterWrite();
      });
    },
  };
}
