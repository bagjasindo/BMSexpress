/**
 * BMS EXPRESS — Google Drive Backup API
 * Folder tujuan: 1Ss_iAaCo1zGPeX4slp-xBQHjHtaCfM5t
 *
 * SETUP:
 * 1. Buka https://script.google.com/ lalu buat project baru.
 * 2. Tempel file ini ke Code.gs.
 * 3. Project Settings > Script Properties:
 *    Tambahkan API_TOKEN dengan nilai acak panjang (minimal 32 karakter).
 * 4. Deploy > New deployment > Web app.
 *    Execute as: Me
 *    Who has access: Anyone
 * 5. Salin URL /exec untuk dimasukkan ke pengaturan Backup BMS Express.
 *
 * Jangan bagikan API_TOKEN. Endpoint menolak permintaan tanpa token yang benar.
 */
const DRIVE_FOLDER_ID = '1Ss_iAaCo1zGPeX4slp-xBQHjHtaCfM5t';
const APP_NAME = 'EXPEDISI_BRU_OFFLINE';

function doGet(e) {
  const p = (e && e.parameter) || {};
  const token = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!token || p.token !== token) return output_({ ok:false, error:'Akses ditolak' }, p.callback);

  try {
    const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
    const action = p.action || 'list';
    if (action === 'list') {
      const files = folder.getFiles();
      const items = [];
      while (files.hasNext()) {
        const f = files.next();
        if (f.getName().indexOf('backup-bms-express-') === 0 && f.getMimeType() === MimeType.JSON) {
          items.push({ id:f.getId(), name:f.getName(), updated:f.getLastUpdated().toISOString(), size:f.getSize() });
        }
      }
      items.sort((a,b) => b.updated.localeCompare(a.updated));
      return output_({ ok:true, files:items }, p.callback);
    }
    if (action === 'get') {
      if (!p.id) throw new Error('ID backup tidak ditemukan');
      const file = DriveApp.getFileById(p.id);
      if (file.getMimeType() !== MimeType.JSON || !file.getParents().hasNext()) throw new Error('File backup tidak valid');
      const parents = file.getParents();
      let inFolder = false;
      while (parents.hasNext()) if (parents.next().getId() === DRIVE_FOLDER_ID) inFolder = true;
      if (!inFolder || file.getName().indexOf('backup-bms-express-') !== 0) throw new Error('Backup bukan milik folder BMS Express');
      const data = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      if (!data || data.app !== APP_NAME || !data.state) throw new Error('Format backup tidak valid');
      return output_({ ok:true, backup:data }, p.callback);
    }
    throw new Error('Aksi tidak dikenal');
  } catch (err) {
    return output_({ ok:false, error:String(err.message || err) }, p.callback);
  }
}

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    const token = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
    if (!token || p.token !== token) throw new Error('Akses ditolak');
    const data = JSON.parse(p.payload || '{}');
    if (!data || data.app !== APP_NAME || !data.state ||
        !Array.isArray(data.state.transactions) ||
        !Array.isArray(data.state.areas) ||
        !Array.isArray(data.state.cargos)) throw new Error('Format backup tidak valid');

    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd_HHmmss');
    const name = 'backup-bms-express-' + stamp + '.json';
    const file = DriveApp.getFolderById(DRIVE_FOLDER_ID)
      .createFile(name, JSON.stringify(data, null, 2), MimeType.JSON);
    return htmlResult_({ ok:true, id:file.getId(), name:file.getName() });
  } catch (err) {
    return htmlResult_({ ok:false, error:String(err.message || err) });
  }
}

function output_(obj, callback) {
  const json = JSON.stringify(obj);
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function htmlResult_(result) {
  const safe = JSON.stringify(result).replace(/</g, '\\u003c');
  const html = '<!doctype html><meta charset="utf-8"><script>' +
    'parent.postMessage({type:"BMS_EXPRESS_DRIVE_BACKUP",result:' + safe + '}, "*");' +
    '</script><p>Permintaan backup selesai. Anda dapat menutup jendela ini.</p>';
  return HtmlService.createHtmlOutput(html);
}
