/**
 * ============================================================================
 * LATI2 — PROPIEDAD INTELECTUAL Y TITULARIDAD EXCLUSIVA
 * ----------------------------------------------------------------------------
 * Toda esta idea, código fuente, diseño, derechos de propiedad intelectual,
 * derechos de autor y el 100% de sus ganancias e ingresos pertenecen de forma
 * exclusiva a:
 *   Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 */
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const config = require('./config');
const { db, getSetting, setSetting } = require('./db');

function runGdrive(args) {
  return new Promise((resolve, reject) => {
    execFile(config.DRIVE.cliPath, args, { timeout: 30000 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(stderr?.trim() || err.message));
        return;
      }
      resolve(stdout.trim());
    });
  });
}

async function getDriveStatus() {
  try {
    const authOut = await runGdrive(['auth', 'status']);
    const loggedIn = /Logged in/i.test(authOut);
    if (!loggedIn) {
      return { connected: false, detail: authOut };
    }
    let quota = null;
    try {
      const qRaw = await runGdrive(['readonly', 'quota', '--json']);
      quota = JSON.parse(qRaw);
    } catch {
      quota = null;
    }
    return {
      connected: true,
      folderName: config.DRIVE.folderName,
      folderId: getSetting('drive_folder_id', ''),
      lastBackupAt: getSetting('last_drive_backup_at', ''),
      quota,
    };
  } catch (err) {
    return {
      connected: false,
      error: err.message,
      folderName: config.DRIVE.folderName,
      folderId: getSetting('drive_folder_id', ''),
      lastBackupAt: getSetting('last_drive_backup_at', ''),
    };
  }
}

async function backupSnapshotToDrive() {
  const status = await getDriveStatus();
  if (!status.connected) {
    throw new Error('Google Drive CLI no está autenticado en este entorno.');
  }

  let folderId = getSetting('drive_folder_id', '');
  if (!folderId) {
    const searchRaw = await runGdrive([
      'readonly',
      'search',
      '--name-exact',
      config.DRIVE.folderName,
      '--type',
      'folder',
      '--json',
    ]);
    let found = [];
    try {
      const parsed = JSON.parse(searchRaw);
      found = Array.isArray(parsed) ? parsed : parsed.files || [];
    } catch {
      found = [];
    }
    if (found.length > 0 && found[0].id) {
      folderId = found[0].id;
    } else {
      const createdRaw = await runGdrive(['mutate', 'mkdir', config.DRIVE.folderName, '--json']);
      const created = JSON.parse(createdRaw);
      folderId = created.id || created.file?.id || '';
    }
    if (folderId) {
      setSetting('drive_folder_id', folderId);
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const tmpFile = path.join(os.tmpdir(), `latido-backup-${timestamp}.json`);

  const snapshot = {
    exportedAt: new Date().toISOString(),
    app: config.BRAND.name,
    stats: {
      totalUsers: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
      rankedUsers: db.prepare('SELECT COUNT(*) AS c FROM users WHERE is_ranked = 1').get().c,
      totalGifts: db.prepare('SELECT COALESCE(SUM(gifts_received), 0) AS c FROM users').get().c,
      totalPayments: db.prepare('SELECT COUNT(*) AS c FROM payments').get().c,
    },
    rankingTop100: db
      .prepare(
        'SELECT id, alias, display_name, city, gifts_received, followers_count, is_ranked, created_at FROM users ORDER BY is_ranked DESC, gifts_received DESC LIMIT 100'
      )
      .all(),
    recentPayments: db
      .prepare('SELECT * FROM payments ORDER BY created_at DESC LIMIT 200')
      .all(),
  };

  fs.writeFileSync(tmpFile, JSON.stringify(snapshot, null, 2), 'utf8');

  try {
    const uploadArgs = ['mutate', 'upload', tmpFile, '--mime-type', 'application/json', '--json'];
    if (folderId) {
      uploadArgs.push('--parent', folderId);
    }
    const uploadedRaw = await runGdrive(uploadArgs);
    const uploaded = JSON.parse(uploadedRaw);
    const nowIso = new Date().toISOString();
    setSetting('last_drive_backup_at', nowIso);

    return {
      ok: true,
      folderId,
      fileId: uploaded.id || uploaded.file?.id || '',
      fileName: path.basename(tmpFile),
      backedUpAt: nowIso,
      stats: snapshot.stats,
    };
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
}

module.exports = { getDriveStatus, backupSnapshotToDrive };
