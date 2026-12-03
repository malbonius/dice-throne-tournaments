import {validateBackup} from './domain.js';

const name = 'dice-throne-tournament-backup.json';
const scope = 'https://www.googleapis.com/auth/drive.appdata';
const files = 'https://www.googleapis.com/drive/v3/files';
const uploads = 'https://www.googleapis.com/upload/drive/v3/files';
let loading;

export function loadGoogleSignIn() {
 if (globalThis.google?.accounts?.oauth2) return Promise.resolve();
 return loading ??= new Promise((resolve, reject) => {
  const script = document.createElement('script');
  const fail = () => {
   clearTimeout(timeout);
   script.remove();
   reject(Error('Google sign-in could not load. Check your connection and try again.'));
  };
  const timeout = setTimeout(fail, 15000);
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  script.onload = () => {
   if (!globalThis.google?.accounts?.oauth2) return fail();
   clearTimeout(timeout);
   resolve();
  };
  script.onerror = fail;
  document.head.append(script);
 }).catch(error => {
  loading = undefined;
  throw error;
 });
}

export function connectDrive(clientId) {
 const oauth = globalThis.google.accounts.oauth2;
 return new Promise((resolve, reject) => {
  const client = oauth.initTokenClient({
   client_id: clientId,
   scope,
   include_granted_scopes: false,
   callback(token) {
    if (token.error || !token.access_token || !oauth.hasGrantedAllScopes(token, scope)) {
     reject(Error('Google Drive access was not granted. Check the client setup and permissions.'));
     return;
    }
    const lifetime = Number(token.expires_in);
    if (!Number.isFinite(lifetime) || lifetime <= 0) {
     reject(Error('Google returned an invalid session. Connect again.'));
     return;
    }
    resolve(driveBackup(token.access_token, Date.now() + lifetime * 1000));
   },
   error_callback(error) {
    reject(Error(error.type === 'popup_closed' ? 'Google sign-in was closed.' : 'Google sign-in could not open. Check your browser’s pop-up settings.'));
   }
  });
  client.requestAccessToken({prompt:'select_account'});
 });
}

export function driveBackup(token, expires, request = globalThis.fetch) {
 const connected = () => Date.now() < expires;
 async function api(url, options = {}) {
  if (!connected()) throw Error('The Google Drive session has expired. Connect again.');
  const response = await request(url, {
   ...options,
   signal: AbortSignal.timeout(20000),
   headers: {...options.headers, Authorization: 'Bearer ' + token}
  });
  if (response.status === 401) {
   expires = 0;
   throw Error('Google Drive access has expired. Connect again.');
  }
  if (response.status === 403) throw Error('Google Drive denied access. Check that the Drive API is enabled and access was granted.');
  if (!response.ok) throw Error('Google Drive request failed (HTTP ' + response.status + ').');
  return response.json();
 }
 async function list() {
  const revisions = new Map();
  const query = new URLSearchParams({
   spaces: 'appDataFolder', q: "name = '" + name + "'",
   fields: 'nextPageToken,files(id,createdTime,description)', pageSize: '100'
  });
  do {
   const page = await api(files + '?' + query);
   for (const file of page.files ?? []) {
    let parents;
    try { parents = JSON.parse(file.description)?.parents; } catch {}
    if (!Array.isArray(parents) || parents.some(parent => typeof parent !== 'string' || parent === file.id)) {
     throw Error('A Drive backup has invalid version information. Your copies were kept.');
    }
    revisions.set(file.id, {id:file.id, at:file.createdTime, parents});
   }
   if (!page.nextPageToken) break;
   query.set('pageToken', page.nextPageToken);
  } while (true);
  return [...revisions.values()].sort((a,b) => b.at.localeCompare(a.at));
 }
 async function read(revision) {
  const data = validateBackup(await api(files + '/' + encodeURIComponent(revision.id) + '?alt=media'));
  return {...revision, data};
 }
 async function write(data, parents) {
  const boundary = 'dt-' + crypto.randomUUID();
  const metadata = {name, parents:['appDataFolder'], mimeType:'application/json', description:JSON.stringify({parents})};
  const body = [
   '--' + boundary, 'Content-Type: application/json; charset=UTF-8', '', JSON.stringify(metadata),
   '--' + boundary, 'Content-Type: application/json', '', JSON.stringify(validateBackup(structuredClone(data))),
   '--' + boundary + '--', ''
  ].join('\r\n');
  const file = await api(uploads + '?uploadType=multipart&fields=id,createdTime', {
   method:'POST', headers:{'Content-Type':'multipart/related; boundary=' + boundary}, body
  });
  if (!file.id || !file.createdTime) throw Error('Google Drive did not confirm the backup. Sync again to check.');
  return {id:file.id, at:file.createdTime, parents};
 }
 return {connected, list, read, write};
}
