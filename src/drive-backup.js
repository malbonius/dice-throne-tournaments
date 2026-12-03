import {validateBackup} from './domain.js';

const name = 'dice-throne-tournament-backup.json';
const automaticName = 'dice-throne-automatic-backup.json';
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
 let accountId;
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
  if (!response.ok) throw Object.assign(Error('Google Drive request failed (HTTP ' + response.status + ').'), {status: response.status});
  return response.status === 204 ? undefined : response.json();
 }
 async function listFiles(filename, properties) {
  const found = new Map();
  const query = new URLSearchParams({
   spaces: 'appDataFolder', q: "name = '" + filename + "'",
   fields: 'nextPageToken,files(id,' + properties + ')', pageSize: '100'
  });
  do {
   const page = await api(files + '?' + query);
   for (const file of page.files ?? []) found.set(file.id, file);
   if (!page.nextPageToken) break;
   query.set('pageToken', page.nextPageToken);
  } while (true);
  return [...found.values()];
 }
 async function list() {
  const found = await listFiles(name, 'createdTime,description');
  return found.map(file => {
   let parents;
   try { parents = JSON.parse(file.description)?.parents; } catch {}
   if (!Array.isArray(parents) || parents.some(parent => typeof parent !== 'string' || parent === file.id)) {
    throw Error('A Drive backup has invalid version information. Your copies were kept.');
   }
   return {id:file.id, at:file.createdTime, parents};
  }).sort((a,b) => b.at.localeCompare(a.at));
 }
 async function read(revision) {
  const data = validateBackup(await api(files + '/' + encodeURIComponent(revision.id) + '?alt=media'));
  return {...revision, data};
 }
 async function create(metadata, json, fields) {
  const boundary = 'dt-' + crypto.randomUUID();
  const body = [
   '--' + boundary, 'Content-Type: application/json; charset=UTF-8', '', JSON.stringify(metadata),
   '--' + boundary, 'Content-Type: application/json', '', json,
   '--' + boundary + '--', ''
  ].join('\r\n');
  return api(uploads + '?uploadType=multipart&fields=' + fields, {
   method:'POST', headers:{'Content-Type':'multipart/related; boundary=' + boundary}, body
  });
 }
 const payload = data => JSON.stringify(validateBackup(structuredClone(data)));
 async function write(data, parents) {
  const metadata = {name, parents:['appDataFolder'], mimeType:'application/json', description:JSON.stringify({parents})};
  const file = await create(metadata, payload(data), 'id,createdTime');
  if (!file.id || !file.createdTime) throw Error('Google Drive did not confirm the backup. Sync again to check.');
  return {id:file.id, at:file.createdTime, parents};
 }
 async function account() {
  if (accountId) return accountId;
  const about = await api('https://www.googleapis.com/drive/v3/about?fields=user(permissionId)');
  if (!about.user?.permissionId) throw Error('Google Drive did not identify this account.');
  return accountId = about.user.permissionId;
 }
 async function reserveAutomaticFile() {
  const result = await api(files + '/generateIds?count=1&space=appDataFolder');
  if (!result.ids?.[0]) throw Error('Google Drive did not reserve a backup file.');
  return result.ids[0];
 }
 async function saveAutomatic(id, data, device) {
  const json = payload(data);
  const update = () => api(uploads + '/' + encodeURIComponent(id) + '?uploadType=media&fields=id,modifiedTime', {
   method:'PATCH', headers:{'Content-Type':'application/json'}, body:json
  });
  let saved;
  try { saved = await update(); }
  catch (error) {
   if (error.status !== 404) throw error;
   try {
    saved = await create({id, name:automaticName, parents:['appDataFolder'], mimeType:'application/json', description:device}, json, 'id,modifiedTime');
   } catch (createError) {
    if (createError.status !== 409) throw createError;
    saved = await update();
   }
  }
  if (saved.id !== id || !saved.modifiedTime) throw Error('Google Drive did not confirm the automatic backup.');
  return {id, at:saved.modifiedTime, device};
 }
 async function listAutomatic() {
  const found = await listFiles(automaticName, 'modifiedTime,description');
  return found.map(file => ({id:file.id, at:file.modifiedTime, device:file.description}))
   .sort((a,b) => b.at.localeCompare(a.at));
 }
 async function deleteSyncBackup(revision) {
  try { await api(files + '/' + encodeURIComponent(revision.id), {method:'DELETE'}); }
  catch (error) { if (error.status !== 404) throw error; }
 }
 return {connected, list, read, write, account, reserveAutomaticFile, saveAutomatic, listAutomatic, deleteSyncBackup};
}
