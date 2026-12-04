import {jsonExportFilename, validateBackup} from './domain.js';
import {sameRecords, readSyncRecovery} from './storage.js';
import {driveHeads, prepareDriveRestore, supersededDriveBackups, syncBackupLimit, syncPlan} from './backup-sync.js';
import {connectDrive, loadGoogleSignIn} from './drive-backup.js';

const preferenceKey = 'dt-tournament-backups';
const date = value => new Date(value).toLocaleString('en-GB');
const deviceLabel = agent => ['Android','Windows','iPhone','iPad','Macintosh','Linux']
 .find(platform => agent?.includes(platform)) ?? 'Browser';
function readPreferences() {
 try { return JSON.parse(localStorage.getItem(preferenceKey)) ?? {}; }
 catch { return {}; }
}

export function backupSettings({root, esc, download, latest, replaceLocal}) {
 let preferences = readPreferences();
 let initialised = false, persistent = null, storageMessage = '', recovery = false, busy = false;
 let drive, googleReady = false, history = [], conflict, driveMessage = '', downloadMessage = '';
 let listedHistory = false, retentionMessage = '';
 let automaticCopies, automaticMessage = '';
 const canPersist = typeof navigator.storage?.persist === 'function';
 const button = (action, label, attrs = '') =>
  `<button type="button" data-backup-action="${action}" ${busy ? 'disabled' : ''} ${attrs}>${label}</button>`;

 function configure(change) {
  const updated = {...readPreferences(), ...change};
  localStorage.setItem(preferenceKey, JSON.stringify(updated));
  preferences = updated;
 }
 function counts(data) {
  const games = data.matches.flatMap(match => match.games);
  const last = games.reduce((latest, game) => game.playedAt > latest ? game.playedAt : latest, '');
  return `${data.tournaments.length} tournaments · ${data.matches.length} match records · ${games.length} recorded games · ${data.templates.length} templates${last ? ' · Last game ' + date(last) : ''}`;
 }
 function conflictHTML() {
  if (!conflict) return '';
  const {local, heads} = conflict;
  return `<div class="notice"><h3>Choose which copy to keep</h3>
   <p>The copies contain different records. Your choice becomes the current copy on this device and in Drive.</p>
   ${local ? `<p><strong>This device</strong><br>${esc(counts(local))}</p>
    <div class="row">${button('keep-local', 'Keep this device')}${button('download-local', 'Download this copy')}</div>` : ''}
   ${heads.map((head, index) => `<p><strong>Google Drive · ${esc(date(head.at))}</strong><br>${esc(counts(head.data))}</p>
    <div class="row">${button('keep-drive', 'Keep this Drive copy', `data-copy="${index}"`)}
    ${button('download-drive', 'Download this copy', `data-copy="${index}"`)}</div>`).join('')}
  </div>`;
 }
 function storageHTML() {
  return `<section class="settings-section"><h3>Storage protection</h3>
   <p role="status">${esc(storageMessage || (persistent ? 'Persistent storage is enabled.' : canPersist ? 'Ask your browser to keep this app’s data when storage space is low.' : 'This browser cannot request persistent storage.'))}</p>
   <div class="row">${canPersist && !persistent ? button('persist', 'Request persistent storage') : ''}
   ${recovery ? button('download-recovery', 'Download previous local copy') : ''}</div>
   ${downloadMessage ? `<p role="status">${esc(downloadMessage)}</p>` : ''}
  </section>`;
 }
 function driveHTML() {
  const connected = drive?.connected();
  const automatic = preferences.automaticAccount;
  const retention = preferences.syncRetention?.clientId === preferences.clientId && Boolean(preferences.syncRetention);
  return `<section class="settings-section">
   <p>Sync on demand with the same Google account and OAuth client ID on each device. Backups are stored in the app’s private Drive folder.</p>
   <details ${preferences.clientId ? '' : 'open'}><summary>Google Drive setup</summary>
    <label>Google OAuth web client ID<input type="text" data-drive-client value="${esc(preferences.clientId || '')}" autocomplete="off" spellcheck="false"></label>
    <p class="muted">Enable the Google Drive API, create a Web application OAuth client and add ${esc(location.origin)} as an authorised JavaScript origin. Use the client ID from Google Cloud.</p>
    ${button('save-client', 'Save client ID')}
   </details>
   <div class="row">${connected ? button('sync', 'Sync now') + button('disconnect', 'Disconnect') :
    preferences.clientId ? button(googleReady ? 'connect' : 'load-signin', googleReady ? 'Connect Google Drive' : 'Load Google sign-in') : ''}</div>
   <p role="status">${esc(driveMessage || (connected ? 'Google Drive connected for this tab.' : 'Google Drive is disconnected.'))}</p>
   ${conflictHTML()}
  </section>
  <section class="settings-section">
   <h3>Sync backup history</h3>
   ${connected ? `<div class="row">${button('history-list', 'Show sync backups')}
    ${retention ? button('retention-off', 'Turn off sync backup limit') : button('retention-on', 'Keep latest ' + syncBackupLimit + ' sync backups')}</div>` : ''}
   <p role="status">${esc(retentionMessage || (retention ? 'Sync backup limit is on for this browser.' : 'Sync backup limit is off.'))}</p>
   ${connected && listedHistory ? history.length ? `<details><summary>Download sync backups (${history.length})</summary><ul>${history.map((revision, index) =>
    `<li>${esc(date(revision.at))} ${button('download-history', 'Download JSON', `data-copy="${index}"`)}</li>`).join('')}</ul></details>` :
    '<p>No sync backups found.</p>' : ''}
  </section>
  <section class="settings-section">
   <h3>Automatic backup</h3>
   <p>Update one backup for this browser in Drive after each recorded game. Connect to Drive to upload while online.</p>
   <div class="row">${automatic ? button('automatic-off', 'Turn off automatic backup') :
    connected && navigator.locks?.request ? button('automatic-on', 'Back up to Drive after each game') : ''}
   ${connected && automatic && preferences.automaticPending ? button('automatic-retry', 'Retry automatic backup') : ''}
   ${connected ? button('automatic-list', 'Show automatic backups') : ''}</div>
   <p role="status">${esc(automaticMessage || (automatic ? 'Automatic backup is on.' : 'Automatic backup is off.'))}</p>
   ${automaticCopies ? automaticCopies.length ? `<ul>${automaticCopies.map((copy, index) =>
    `<li>${esc(copy.device || 'Browser')} · ${esc(date(copy.at))}
     ${button('automatic-download', 'Download JSON', `data-copy="${index}"`)}</li>`).join('')}</ul>` :
    '<p>No automatic backups found.</p>' : ''}
  </section>`;
 }
 function render() {
  const storage = root.querySelector('[data-storage-settings]');
  const drivePanel = root.querySelector('[data-drive-settings]');
  if (storage) storage.innerHTML = storageHTML();
  if (drivePanel) drivePanel.innerHTML = driveHTML();
 }
 function opened() {
  if (initialised) return;
  initialised = true;
  Promise.allSettled([navigator.storage?.persisted?.(), readSyncRecovery()]).then(([storage, previous]) => {
   if (storage.status === 'fulfilled' && storage.value === true) persistent = true;
   if (previous.status === 'fulfilled') recovery = Boolean(previous.value);
   render();
  });
 }
 async function requestPersistence() {
  persistent = await navigator.storage.persist();
  storageMessage = persistent ? 'Persistent storage is enabled.' : 'The browser did not grant persistent storage.';
 }
 async function flushAutomaticBackup() {
  const session = drive;
  const settings = readPreferences();
  if (!session?.connected() || navigator.onLine === false || !settings.automaticPending || !navigator.locks?.request) return;
  try {
   await navigator.locks.request(preferenceKey, async () => {
    const snapshot = readPreferences();
    const pending = snapshot.automaticPending;
    const intended = snapshot.automaticAccount;
    if (!pending || !intended || drive !== session || !session.connected() ||
        snapshot.clientId !== intended.clientId || preferences.clientId !== intended.clientId) return;
    if (await session.account() !== intended.account) {
     automaticMessage = 'Connect the Google account that enabled automatic backups on this browser.';
     return;
    }
    const key = intended.clientId + '/' + intended.account;
    let file = snapshot.automaticFiles?.[key];
    if (!file) {
     file = await session.reserveAutomaticFile();
     const current = readPreferences();
     configure({automaticFiles:{...current.automaticFiles, [key]:file}});
    }
    const data = await latest();
    const current = readPreferences();
    if (!data || !current.automaticPending || drive !== session || current.automaticAccount?.account !== intended.account ||
        current.automaticAccount?.clientId !== intended.clientId) return;
    const saved = await session.saveAutomatic(file, data, deviceLabel(navigator.userAgent));
    if (readPreferences().automaticPending === pending) configure({automaticPending:null});
    if (drive === session) {
     if (automaticCopies) automaticCopies = [saved, ...automaticCopies.filter(copy => copy.id !== file)];
     automaticMessage = 'Automatic Drive backup saved at ' + date(saved.at) + '.';
    }
   });
  } catch (error) {
   if (drive === session) automaticMessage = 'Automatic backup pending. ' + error.message;
  } finally { render(); }
 }
 function afterResult() {
  if (!readPreferences().automaticAccount) return;
  try {
   configure({automaticPending:crypto.randomUUID()});
  } catch {
   automaticMessage = 'Automatic backup could not be queued. Export a full backup from Settings.';
   return;
  }
  automaticMessage = 'Automatic backup pending. Connect to Drive to upload it.';
  return flushAutomaticBackup();
 }
 function remember(id) {
  try { configure({baseId:id}); } catch {}
 }
 async function upload(local, heads) {
  const revision = await drive.write(local, heads.map(head => head.id));
  history = [revision, ...history];
  remember(revision.id);
 }
 async function ensureLocal(expected) {
  const data = await latest();
  if (Boolean(data) !== Boolean(expected) || (data && !sameRecords(expected, data))) {
   throw Error('This device’s records changed while syncing. Select Sync now to review again.');
  }
 }
 async function applyDrive(local, head, heads) {
  const restored = prepareDriveRestore(local, head.data);
  await replaceLocal(restored, local);
  recovery ||= Boolean(local);
  if (heads.length > 1 || !sameRecords(restored, head.data)) {
   try { await upload(restored, heads); }
   catch (error) {
    throw Error('This device was updated. Drive sync is incomplete. ' + error.message);
   }
  } else remember(head.id);
 }
 async function trimSyncBackups() {
  const settings = readPreferences();
  const retention = settings.syncRetention;
  if (!retention || retention.clientId !== settings.clientId) return;
  try {
   if (await drive.account() !== retention.account) {
    retentionMessage = 'The backup limit applies to the Google account that enabled it.';
    return;
   }
   history = await drive.list();
   listedHistory = true;
   const expired = supersededDriveBackups(history);
   const deleted = new Set();
   try {
    // Delete ancestors first. An interrupted clean-up cannot resurrect an
    // older version as a second current copy on the next sync.
    for (const revision of expired) {
     const current = readPreferences().syncRetention;
     if (current?.account !== retention.account || current?.clientId !== retention.clientId) break;
     await drive.deleteSyncBackup(revision);
     deleted.add(revision.id);
    }
   } finally { history = history.filter(revision => !deleted.has(revision.id)); }
   retentionMessage = history.length > syncBackupLimit
    ? 'Kept all ' + history.length + ' competing sync copies.'
    : history.length + ' sync backups on Drive. Limit ' + syncBackupLimit + '.';
  } catch (error) {
   retentionMessage = 'Could not trim the sync history. ' + error.message;
  }
 }
 async function enableRetention() {
  const account = await drive.account();
  history = await drive.list();
  listedHistory = true;
  const count = supersededDriveBackups(history).length;
  const preview = count ? count + ' older sync backups are currently eligible for deletion.' :
   'No older sync backups are currently eligible for deletion.';
  if (!confirm('Keep the latest ' + syncBackupLimit + ' sync backups? This permanently deletes older superseded sync backups now and after future syncs from this browser. Current copies and conflicts are kept.\n\n' + preview)) return;
  configure({syncRetention:{account,clientId:preferences.clientId}});
  await trimSyncBackups();
 }
 async function sync() {
  conflict = undefined;
  const local = await latest();
  history = await drive.list();
  listedHistory = true;
  const heads = await Promise.all(driveHeads(history).map(drive.read));
  let base = history.find(revision => revision.id === preferences.baseId);
  if (base) base = heads.find(head => head.id === base.id) ?? await drive.read(base);
  await ensureLocal(local);
  switch (syncPlan(local, base, heads)) {
   case 'empty': driveMessage = 'There are no backups or local records yet.'; return;
   case 'current': remember(heads[0].id); break;
   case 'upload': await upload(local, heads); break;
   case 'download': await applyDrive(local, heads[0], heads); break;
   case 'conflict':
    conflict = {local, heads};
    driveMessage = 'Review the copies below.';
    await trimSyncBackups();
    return;
  }
  driveMessage = 'This device and Google Drive are up to date.';
  await trimSyncBackups();
 }
 async function resolveConflict(which, index) {
  const {local, heads} = conflict;
  conflict = undefined;
  const present = driveHeads(await drive.list());
  if (present.length !== heads.length || present.some(revision => !heads.some(head => head.id === revision.id))) {
   throw Error('The Drive copy changed since this review. Select Sync now to review again.');
  }
  await ensureLocal(local);
  if (which === 'keep-local') await upload(local, heads);
  else await applyDrive(local, heads[index], heads);
  driveMessage = 'Conflict resolved. This device and Google Drive now match.';
  await trimSyncBackups();
 }
 async function click(action, index) {
  switch (action) {
   case 'save-client': {
    const clientId = root.querySelector('[data-drive-client]').value.trim();
    if (clientId && !/^[a-zA-Z0-9-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
     throw Error('Enter the OAuth web client ID from Google Cloud.');
    }
    if (clientId !== preferences.clientId) {
     configure({clientId, baseId:null, automaticAccount:null, automaticPending:null, syncRetention:null});
     drive = conflict = undefined;
     history = [];
     listedHistory = false;
     retentionMessage = '';
     automaticCopies = undefined;
     automaticMessage = '';
    }
    driveMessage = clientId ? 'Client ID saved.' : 'Client ID removed.';
    break;
   }
   case 'load-signin': await loadGoogleSignIn(); googleReady = true; driveMessage = 'Google sign-in is ready.'; break;
   case 'connect':
    drive = await connectDrive(preferences.clientId);
    conflict = automaticCopies = undefined;
    history = [];
    listedHistory = false;
    retentionMessage = '';
    driveMessage = 'Google Drive connected. Select Sync now.';
    void flushAutomaticBackup();
    break;
   case 'disconnect':
    drive = conflict = automaticCopies = undefined;
    history = [];
    listedHistory = false;
    retentionMessage = '';
    driveMessage = '';
    break;
   case 'sync': await sync(); break;
   case 'history-list': history = await drive.list(); listedHistory = true; break;
   case 'retention-on': await enableRetention(); break;
   case 'retention-off': configure({syncRetention:null}); retentionMessage = ''; break;
   case 'automatic-on': {
    const account = await drive.account();
    configure({automaticAccount:{account,clientId:preferences.clientId},automaticPending:null});
    automaticMessage = 'The next recorded game will start the automatic backup.';
    break;
   }
   case 'automatic-off':
    configure({automaticAccount:null, automaticPending:null});
    automaticMessage = '';
    break;
   case 'automatic-retry': await flushAutomaticBackup(); break;
   case 'automatic-list':
    automaticCopies = await drive.listAutomatic();
    break;
   case 'automatic-download': {
    const copy = automaticCopies[index];
    download((await drive.read(copy)).data, jsonExportFilename('dt-automatic-drive-backup', new Date(copy.at)));
    break;
   }
   case 'keep-local': case 'keep-drive': await resolveConflict(action, index); break;
   case 'download-local': download(conflict.local, jsonExportFilename('dt-local-copy')); break;
   case 'download-drive': download(conflict.heads[index].data, jsonExportFilename('dt-drive-copy')); break;
   case 'download-history': {
    const revision = history[index];
    download((await drive.read(revision)).data, jsonExportFilename('dt-drive-backup', new Date(revision.at)));
    break;
   }
   case 'download-recovery': download(validateBackup(await readSyncRecovery()), jsonExportFilename('dt-before-drive-sync')); break;
  }
 }
 globalThis.addEventListener?.('online', flushAutomaticBackup);
 globalThis.addEventListener?.('storage', event => {
  if (event.key !== preferenceKey) return;
  preferences = readPreferences();
  void flushAutomaticBackup();
 });
 root.addEventListener('click', async event => {
  const target = event.target.closest('[data-backup-action]');
  if (!target || busy) return;
  const {backupAction:action, copy} = target.dataset;
  busy = true;
  target.disabled = true;
  try {
   if (action === 'persist') await requestPersistence();
   else await click(action, Number(copy));
  } catch (error) {
   if (action === 'persist') storageMessage = 'Persistent storage could not be requested.';
   else if (action === 'download-recovery') downloadMessage = error.message;
   else driveMessage = error.message;
   if (drive && !drive.connected()) { drive = conflict = automaticCopies = undefined; history = []; listedHistory=false; }
  } finally { busy = false; render(); }
 });
 return {storageHTML, driveHTML, opened, afterResult};
}
