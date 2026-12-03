import {jsonExportFilename, validateBackup} from './domain.js';
import {sameRecords, readSyncRecovery} from './storage.js';
import {driveHeads, prepareDriveRestore, syncPlan} from './backup-sync.js';
import {connectDrive, loadGoogleSignIn} from './drive-backup.js';

const preferenceKey = 'dt-tournament-backups';
const date = value => new Date(value).toLocaleString('en-GB');

export function backupSettings({root, esc, download, latest, replaceLocal}) {
 let preferences = {};
 try { preferences = JSON.parse(localStorage.getItem(preferenceKey)) ?? {}; } catch {}
 let initialised = false, persistent = null, storageMessage = '', recovery = false, busy = false;
 let drive, googleReady = false, history = [], conflict, driveMessage = '', downloadMessage = '';
 const canPersist = typeof navigator.storage?.persist === 'function';
 const button = (action, label, attrs = '') =>
  `<button type="button" data-backup-action="${action}" ${busy ? 'disabled' : ''} ${attrs}>${label}</button>`;

 function configure(change) {
  const updated = {...preferences, ...change};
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
 function html() {
  const connected = drive?.connected();
  return `<section class="panel"><h2>Storage protection</h2>
   <p role="status">${esc(storageMessage || (persistent ? 'Persistent storage is enabled.' : canPersist ? 'Ask your browser to keep this app’s data when storage space is low.' : 'This browser cannot request persistent storage.'))}</p>
   ${canPersist && !persistent ? button('persist', 'Request persistent storage') : ''}
   <label class="check"><input type="checkbox" data-auto-backup ${preferences.automatic ? 'checked' : ''}>
   Download a full JSON backup after each recorded game</label>
   <p class="muted">Uses your browser’s download settings. Includes standalone games and games in a series.</p>
   ${downloadMessage ? `<p role="status">${esc(downloadMessage)}</p>` : ''}
   ${recovery ? button('download-recovery', 'Download previous local copy') : ''}
  </section>
  <section class="panel"><h2>Google Drive backup</h2>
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
   ${connected && history.length ? `<details><summary>Download Drive backups</summary><ul>${history.slice(0,10).map((revision, index) =>
    `<li>${esc(date(revision.at))} ${button('download-history', 'Download JSON', `data-copy="${index}"`)}</li>`).join('')}</ul></details>` : ''}
  </section>`;
 }
 function render() {
  const panel = root.querySelector('[data-backup-settings]');
  if (panel) panel.innerHTML = html();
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
 function afterResult(data) {
  if (!preferences.automatic) return;
  try { download(data, jsonExportFilename('dt-auto-backup')); }
  catch { downloadMessage = 'Automatic download failed. Use Export full backup to save a JSON copy.'; }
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
 async function sync() {
  conflict = undefined;
  const local = await latest();
  history = await drive.list();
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
    return;
  }
  driveMessage = 'This device and Google Drive are up to date.';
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
 }
 async function click(action, index) {
  switch (action) {
   case 'save-client': {
    const clientId = root.querySelector('[data-drive-client]').value.trim();
    if (clientId && !/^[a-zA-Z0-9-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
     throw Error('Enter the OAuth web client ID from Google Cloud.');
    }
    if (clientId !== preferences.clientId) {
     configure({clientId, baseId:null});
     drive = conflict = undefined;
     history = [];
    }
    driveMessage = clientId ? 'Client ID saved.' : 'Client ID removed.';
    break;
   }
   case 'load-signin': await loadGoogleSignIn(); googleReady = true; driveMessage = 'Google sign-in is ready.'; break;
   case 'connect': drive = await connectDrive(preferences.clientId); driveMessage = 'Google Drive connected. Select Sync now.'; break;
   case 'disconnect': drive = conflict = undefined; history = []; driveMessage = ''; break;
   case 'sync': await sync(); break;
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
 root.addEventListener('change', event => {
  if (!event.target.matches('[data-auto-backup]')) return;
  try {
   configure({automatic:event.target.checked});
   downloadMessage = '';
  } catch { downloadMessage = 'The backup setting could not be saved.'; }
  render();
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
   if (drive && !drive.connected()) { drive = conflict = undefined; history = []; }
  } finally { busy = false; render(); }
 });
 return {html, opened, afterResult};
}
