/**
 * Backend Project Manager: Google Sheets + Google Calendar.
 * 1) Jalankan fungsi setup() sekali.
 * 2) Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 */
const TZ = 'Asia/Jakarta';

const SCHEMA = {
  projects: ['id', 'name', 'clientName', 'clientContact', 'status', 'url', 'repoUrl', 'createdAt', 'updatedAt'],
  assets: ['id', 'projectId', 'type', 'name', 'provider', 'expiryDate', 'renewalCost', 'billingCycle', 'autoRenew', 'calendarEventId', 'syncStatus', 'updatedAt'],
  notes: ['id', 'projectId', 'title', 'content', 'pinned', 'updatedAt']
};

const SERVER_FIELDS = ['id', 'createdAt', 'updatedAt', 'calendarEventId', 'syncStatus'];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SPREADSHEET_ID', ss.getId());

  Object.keys(SCHEMA).forEach(function (name) {
    const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    sheet.getRange(1, 1, 1, SCHEMA[name].length).setValues([SCHEMA[name]]);
    sheet.setFrozenRows(1);
  });

  if (!props.getProperty('API_TOKEN')) {
    props.setProperty('API_TOKEN', Utilities.getUuid() + Utilities.getUuid());
  }
  CalendarApp.getDefaultCalendar(); // memicu izin Calendar
  Logger.log('API_TOKEN: ' + props.getProperty('API_TOKEN'));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    const token = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
    if (!token || body.token !== token) throw new Error('Token tidak valid');

    lock.waitLock(20000);
    return json_({ ok: true, data: handle_(body) });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function handle_(body) {
  if (body.action === 'list') {
    return { projects: readAll_('projects'), assets: readAll_('assets'), notes: readAll_('notes') };
  }
  if (body.action === 'save') return save_(body.entity, body.data || {});
  if (body.action === 'delete') return remove_(body.entity, body.id);
  if (body.action === 'resync') {
    const asset = findById_('assets', body.id);
    if (!asset) throw new Error('Aset tidak ditemukan');
    return syncAsset_(asset);
  }
  throw new Error('Action tidak dikenal');
}

function save_(entity, data) {
  if (!SCHEMA.hasOwnProperty(entity)) throw new Error('Entity tidak dikenal');

  const existing = data.id ? findById_(entity, data.id) : null;
  if (data.id && !existing) throw new Error('Data tidak ditemukan');

  const record = {};
  SCHEMA[entity].forEach(function (col) {
    const fromClient = SERVER_FIELDS.indexOf(col) === -1 && data[col] !== undefined;
    record[col] = fromClient ? data[col] : (existing ? existing[col] : '');
  });

  const now = new Date().toISOString();
  record.id = existing ? existing.id : Utilities.getUuid();
  record.updatedAt = now;
  if (entity === 'projects' && !existing) record.createdAt = now;

  validate_(entity, record);
  if (entity === 'assets') record.syncStatus = 'pending';
  writeRow_(entity, record);

  if (entity === 'assets') return syncAsset_(record);

  // Nama proyek/klien tampil di event, jadi perbarui event kalau berubah
  if (entity === 'projects' && existing &&
      (existing.name !== record.name || existing.clientName !== record.clientName)) {
    readAll_('assets')
      .filter(function (a) { return a.projectId === record.id; })
      .forEach(syncAsset_);
  }
  return record;
}

function validate_(entity, r) {
  if (entity === 'projects' && !r.name) throw new Error('Nama proyek wajib diisi');
  if (entity === 'notes' && !r.title) throw new Error('Judul catatan wajib diisi');
  if (entity === 'assets') {
    if (!r.name || !r.type) throw new Error('Nama dan tipe aset wajib diisi');
    const d = String(r.expiryDate);
    const parsed = new Date(d + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== d) {
      throw new Error('Tanggal habis tidak valid (format YYYY-MM-DD)');
    }
  }
}

function remove_(entity, id) {
  if (!SCHEMA.hasOwnProperty(entity)) throw new Error('Entity tidak dikenal');
  const record = findById_(entity, id);
  if (!record) throw new Error('Data tidak ditemukan');

  if (entity === 'assets') deleteEvent_(record.calendarEventId);
  if (entity === 'projects') {
    readAll_('assets')
      .filter(function (a) { return a.projectId === id; })
      .forEach(function (a) { remove_('assets', a.id); });
    readAll_('notes')
      .filter(function (n) { return n.projectId === id; })
      .forEach(function (n) { remove_('notes', n.id); });
  }
  deleteRow_(entity, id);
  return { id: id };
}

// ---------- Calendar ----------

function calendar_() {
  const id = PropertiesService.getScriptProperties().getProperty('CALENDAR_ID');
  const cal = id ? CalendarApp.getCalendarById(id) : CalendarApp.getDefaultCalendar();
  if (!cal) throw new Error('Kalender tidak ditemukan');
  return cal;
}

/** Buat event baru dulu, baru hapus yang lama, supaya pengingat tidak pernah hilang. */
function syncAsset_(asset) {
  const oldId = asset.calendarEventId;
  let event = null;
  try {
    const project = asset.projectId ? findById_('projects', asset.projectId) : null;
    const labels = { domain: 'Domain', server: 'Server', ssl: 'SSL', lainnya: 'Layanan' };
    const title = '[Perpanjang ' + (labels[asset.type] || 'Layanan') + '] ' + asset.name +
      (project ? ' - ' + project.name : '');
    const description = [
      'Provider: ' + (asset.provider || '-'),
      'Biaya: Rp ' + (asset.renewalCost || '-'),
      'Auto renew: ' + (asset.autoRenew === true ? 'Ya' : 'Tidak'),
      'Klien: ' + ((project && project.clientName) || '-')
    ].join('\n');

    const start = new Date(asset.expiryDate + 'T09:00:00+07:00');
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    event = calendar_().createEvent(title, start, end, { description: description });

    event.removeAllReminders();
    event.addEmailReminder(40320); // H-28
    event.addEmailReminder(20160); // H-14
    event.addPopupReminder(10080); // H-7
    event.addPopupReminder(1440);  // H-1
    event.addPopupReminder(5);     // hari H, 08.55

    asset.calendarEventId = event.getId();
    asset.syncStatus = 'synced';
    deleteEvent_(oldId);
  } catch (err) {
    console.error(err);
    // Buang event baru yang setengah jadi; event lama tetap dipakai
    if (event && asset.calendarEventId !== event.getId()) deleteEvent_(event.getId());
    asset.syncStatus = 'error';
  }
  writeRow_('assets', asset);
  return asset;
}

function deleteEvent_(eventId) {
  if (!eventId) return;
  try {
    const event = calendar_().getEventById(eventId);
    if (event) event.deleteEvent();
  } catch (err) {
    console.warn('Event sudah tidak ada atau gagal dihapus: ' + err);
  }
}

// ---------- Sheets ----------

function sheet_(entity) {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return SpreadsheetApp.openById(id).getSheetByName(entity);
}

function readAll_(entity) {
  const values = sheet_(entity).getDataRange().getValues();
  const cols = SCHEMA[entity];
  return values.slice(1)
    .filter(function (row) { return row[0] !== ''; })
    .map(function (row) {
      const obj = {};
      cols.forEach(function (col, i) {
        let v = row[i];
        if (v instanceof Date) { // kalau diedit manual di Sheet
          v = col === 'expiryDate' ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : v.toISOString();
        }
        obj[col] = v === undefined ? '' : v;
      });
      return obj;
    });
}

function findById_(entity, id) {
  return readAll_(entity).filter(function (r) { return r.id === id; })[0] || null;
}

function rowNumber_(sheet, id) {
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === id) return i + 1;
  }
  return -1;
}

function writeRow_(entity, record) {
  const sheet = sheet_(entity);
  const found = rowNumber_(sheet, record.id);
  const row = found > 0 ? found : sheet.getLastRow() + 1;
  // Awalan ' memaksa teks: tanggal, nomor HP, dan "=rumus" tidak diubah Sheets
  const values = SCHEMA[entity].map(function (col) {
    const v = record[col];
    return typeof v === 'string' ? "'" + v : v;
  });
  sheet.getRange(row, 1, 1, values.length).setValues([values]);
}

function deleteRow_(entity, id) {
  const sheet = sheet_(entity);
  const row = rowNumber_(sheet, id);
  if (row > 0) sheet.deleteRow(row);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
