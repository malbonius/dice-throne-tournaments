import test from 'node:test';
import assert from 'node:assert/strict';
import {backupSettings} from '../src/backup-settings.js';
import {driveHeads, hasNewRecordedGame, prepareDriveRestore, supersededDriveBackups, syncPlan} from '../src/backup-sync.js';
import {driveBackup} from '../src/drive-backup.js';
import {empty, newTournament} from '../src/domain.js';
import {blankGame, newMatch, withGames} from '../src/matches.js';
import {commitResult} from '../src/result-import.js';

const draft = name => ({...empty(), tournaments:[Object.assign(newTournament(), {name})]});
const revision = (id, data, parents = []) => ({id, data, parents, at:'2026-12-03T12:00:00Z'});

function replaceGlobals(t, values) {
 for (const [key, value] of Object.entries(values)) {
  const initial = Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(() => initial ? Object.defineProperty(globalThis,key,initial) : delete globalThis[key]);
 }
}

test('a later Drive copy pulls only into an unchanged or empty database', () => {
 const base = revision('base', draft('Original'));
 const desktop = draft('Desktop');
 const mobile = revision('mobile', draft('Mobile'), ['base']);
 assert.equal(syncPlan(null, undefined, []), 'empty');
 assert.equal(syncPlan(desktop, undefined, []), 'upload');
 assert.equal(syncPlan(desktop, base, [base]), 'upload');
 assert.equal(syncPlan(base.data, base, [mobile]), 'download');
 assert.equal(syncPlan(null, undefined, [mobile]), 'download');
 assert.equal(syncPlan(desktop, undefined, [mobile]), 'conflict');
 assert.equal(syncPlan(desktop, base, [mobile]), 'conflict');
 assert.equal(syncPlan({...mobile.data, appVersion:'1.0.3'}, base, [mobile]), 'current');
});

test('concurrent Drive uploads are both shown until the selected copy supersedes them', () => {
 const base = revision('base', draft('Original'));
 const desktop = revision('desktop', draft('Desktop'), ['base']);
 const mobile = revision('mobile', draft('Mobile'), ['base']);
 const history = [base, desktop, mobile];
 const heads = driveHeads(history);
 assert.deepEqual(heads, [desktop, mobile]);
 assert.equal(syncPlan(base.data, base, heads), 'conflict');
 assert.equal(syncPlan(null, undefined, heads), 'conflict');
 const resolved = revision('chosen', mobile.data, heads.map(head => head.id));
 assert.deepEqual(driveHeads([...history, resolved]), [resolved]);
 assert.equal(syncPlan(resolved.data, base, [resolved]), 'current');
});

test('every partial trim preserves the set of current Drive copies', () => {
 const data = draft('Original');
 const history = [
  revision('a', data), revision('b', data, ['a']),
  revision('desktop', data, ['b']), revision('mobile-past', data, ['b']),
  revision('mobile', data, ['mobile-past']), revision('another-device', data)
 ];
 for (const limit of [2,3,4,5,6]) {
  const discard = supersededDriveBackups(history, limit);
  const remaining = new Set(history);
  for (const old of discard) {
   remaining.delete(old);
   assert.deepEqual(driveHeads([...remaining]).map(head => head.id), ['desktop','mobile','another-device']);
  }
  assert.equal(remaining.size, Math.max(3, limit));
 }
});

test('backup detection includes the first game of a series and excludes edits and deletions', () => {
 const match = newMatch({entrantIds:['monk','paladin'],bestOf:3});
 const previous = {...empty(),matches:[match]};
 const game = {...blankGame(),outcome:'monk',playedAt:'2026-12-03T12:00:00Z'};
 const next = {...empty(),matches:[withGames(match,[game])]};
 assert.equal(next.matches[0].status, 'inProgress');
 assert.equal(hasNewRecordedGame(previous, next), true);
 assert.equal(hasNewRecordedGame(empty(), next), true);
 assert.equal(hasNewRecordedGame(next, previous), false);
 assert.equal(hasNewRecordedGame(next, {...next,matches:[withGames(match,[{...game, turns:8}])]}), false);
});

test('the chosen copy owns a result imported on both devices, and unrelated receipts survive', () => {
 const local = empty(), chosen = empty(), storage = {getItem:()=>null,setItem(){}};
 const result = resultId => ({
  v:1, type:'result', resultId, heroes:['monk','paladin'], link:null, outcome:'monk',
  starterId:'paladin', playedAt:'2026-12-03T12:00:00Z', health:[7,0], cp:[4,2],
  turns:17, testUsed:false, promo:false, gameVersion:'0.53.80'
 });
 commitResult(local, storage, result('shared'), {rated:true});
 commitResult(local, storage, result('local-only'), {rated:true});
 commitResult(chosen, storage, result('shared'), {rated:true});
 const restored = prepareDriveRestore(local, chosen);
 assert.deepEqual(restored.matches, chosen.matches);
 assert.equal(restored.bridgeReceipts.find(r => r.resultId==='shared').matchId, chosen.matches[0].id);
 assert.deepEqual(restored.bridgeReceipts.find(r => r.resultId==='local-only'), local.bridgeReceipts[1]);
});

test('Drive transport appends a private full backup, paginates history, and rejects expired access', async () => {
 const data = draft('Backup');
 const responses = [
  {files:[{id:'one',createdTime:'2026-12-03T10:00:00Z',description:'{"parents":[]}'}],nextPageToken:'two'},
  {files:[{id:'two',createdTime:'2026-12-03T11:00:00Z',description:'{"parents":["one"]}'}]},
  data,
  {id:'three',createdTime:'2026-12-03T12:00:00Z'}
 ];
 const request = async (url, options) => {
  const parsed = new URL(url);
  assert.equal(options.headers.Authorization, 'Bearer test-token');
  if (responses.length === 4) assert.equal(parsed.searchParams.get('spaces'), 'appDataFolder');
  if (responses.length === 3) assert.equal(parsed.searchParams.get('pageToken'), 'two');
  if (responses.length === 2) assert.equal(parsed.searchParams.get('alt'), 'media');
  if (responses.length === 1) {
   assert.equal(options.method, 'POST');
   assert.equal(parsed.searchParams.get('uploadType'), 'multipart');
   const payloads = options.body.split('\r\n').filter(line => line.startsWith('{')).map(JSON.parse);
   assert.deepEqual(payloads[0].parents, ['appDataFolder']);
   assert.deepEqual(JSON.parse(payloads[0].description).parents, ['two']);
   assert.deepEqual(payloads[1], data);
  }
  return responses.length ? Response.json(responses.shift()) : new Response(null, {status:401});
 };
 const drive = driveBackup('test-token', Date.now()+60000, request);
 const [head] = driveHeads(await drive.list());
 assert.equal(head.id, 'two');
 assert.deepEqual((await drive.read(head)).data, data);
 assert.equal((await drive.write(data, [head.id])).id, 'three');
 await assert.rejects(drive.list(), /expired/);
 assert.equal(drive.connected(), false);
});

test('Settings requests persistence and old automatic-download preferences create no files', async t => {
 const handlers = {}, panel = {}, downloads = [];
 const prefs = new Map([['dt-tournament-backups', '{"automatic":true}']]);
 let requested = 0;
 replaceGlobals(t, {
  navigator:{storage:{async persist(){requested++; return true;}}},
  localStorage:{getItem:key=>prefs.get(key) ?? null, setItem:(key, value)=>prefs.set(key,value)},
  location:{origin:'https://example.test'}
 });
 const root = {addEventListener:(type, fn)=>{handlers[type]=fn;},querySelector:selector=>selector==='[data-storage-settings]'?panel:null};
 const controller = backupSettings({root, esc:String, download:(data, filename)=>downloads.push({data,filename})});
 await controller.afterResult();
 assert.equal(downloads.length, 0);
 await handlers.click({target:{closest:()=>({dataset:{backupAction:'persist'}})}});
 assert.equal(requested, 1);
 assert.match(panel.innerHTML,/Persistent storage is enabled/);
 assert.doesNotMatch(panel.innerHTML,/Download a full JSON backup after each/);
});

test('automatic Drive backups reserve once, survive a lost upload response and update the same file', async t => {
 const origin = 'https://example.test';
 const clientId = '123-example.apps.googleusercontent.com';
 const prefs = new Map([['dt-tournament-backups', JSON.stringify({clientId})]]);
 const handlers = {}, panel = {}, downloads = [];
 const files = new Map();
 let account = 'intended-account', local = draft('First game'), reservations = 0, updates = 0;
 let lock = Promise.resolve();
 const navigator = {
  onLine:true, userAgent:'Mozilla Windows',
  locks:{request(_name, run) {
   const next = lock.then(run);
   lock = next.catch(() => {});
   return next;
  }}
 };
 replaceGlobals(t, {
  navigator, location:{origin},
  localStorage:{getItem:key=>prefs.get(key) ?? null, setItem:(key,value)=>prefs.set(key,value)},
  google:{accounts:{oauth2:{
   hasGrantedAllScopes:()=>true,
   initTokenClient:({callback})=>({requestAccessToken:()=>callback({access_token:'test',expires_in:3600})})
  }}},
  fetch:async (url, options) => {
   const path = new URL(url);
   if (path.pathname.endsWith('/about')) return Response.json({user:{permissionId:account}});
   if (path.pathname.endsWith('/generateIds')) {
    assert.equal(path.searchParams.get('space'), 'appDataFolder');
    return Response.json({ids:['saved-' + ++reservations]});
   }
   if (options.method === 'POST') {
    const [metadata, data] = options.body.split('\r\n').filter(line => line.startsWith('{')).map(JSON.parse);
    assert.equal(metadata.name, 'dice-throne-automatic-backup.json');
    assert.deepEqual(metadata.parents, ['appDataFolder']);
    assert.equal(metadata.description, 'Windows');
    const saved = {id:metadata.id, data, description:metadata.description, modifiedTime:'2026-12-03T12:00:00Z'};
    files.set(saved.id, saved);
    throw Error('Connection interrupted after upload');
   }
   if (options.method === 'PATCH') {
    const id = path.pathname.split('/').pop();
    const saved = files.get(id);
    if (!saved) return new Response(null, {status:404});
    updates++;
    saved.data = JSON.parse(options.body);
    return Response.json({id,modifiedTime:saved.modifiedTime});
   }
   if (path.searchParams.get('alt') === 'media') return Response.json(files.get(path.pathname.split('/').pop()).data);
   assert.match(path.searchParams.get('q'), /dice-throne-automatic-backup/);
   return Response.json({files:[...files.values()]});
  }
 });
 const root = {addEventListener:(type,fn)=>{handlers[type]=fn;},querySelector:selector=>selector==='[data-drive-settings]'?panel:null};
 const controller = backupSettings({root, esc:String, latest:async()=>local, download:(data,filename)=>downloads.push({data,filename})});
 const click = (backupAction, copy) => handlers.click({target:{closest:()=>({dataset:{backupAction,copy}})}});
 await click('load-signin');
 await click('connect');
 await click('automatic-on');
 await controller.afterResult();
 assert.match(panel.innerHTML,/Automatic backup pending/);
 assert.equal(files.size, 1);
 assert.equal(reservations, 1);
 assert.deepEqual(files.get('saved-1').data, local);

 local = draft('Next game');
 await Promise.all([controller.afterResult(), controller.afterResult()]);
 assert.equal(updates, 1);
 assert.equal(files.size, 1);
 assert.equal(reservations, 1);
 assert.deepEqual(files.get('saved-1').data, local);
 assert.match(panel.innerHTML,/Automatic Drive backup saved/);

 await click('disconnect');
 navigator.onLine = false;
 local = draft('Offline game');
 await controller.afterResult();
 assert.equal(updates, 1);
 navigator.onLine = true;
 account = 'wrong-account';
 await click('connect');
 await lock;
 assert.match(panel.innerHTML,/Connect the Google account that enabled/);
 assert.equal(updates, 1);
 await click('disconnect');
 account = 'intended-account';
 await click('connect');
 await lock;
 assert.equal(updates, 2);
 assert.deepEqual(files.get('saved-1').data, local);
 await click('automatic-list');
 await click('automatic-download', '0');
 assert.deepEqual(downloads[0].data, local);
 await click('automatic-off');
 local = draft('Unbacked game');
 await controller.afterResult();
 assert.equal(updates, 2);
});

test('Settings can resolve either side and update another device from the chosen Drive copy', async t => {
 const origin = 'https://example.test';
 const clientId = '123-example.apps.googleusercontent.com';
 const checkpoint = draft('Original');
 const remote = draft('Mobile copy');
 const desktop = draft('Desktop copy');
 const versions = new Map([
  ['base', revision('base', checkpoint)],
  ['mobile', revision('mobile', remote, ['base'])]
 ]);
 const prefs = new Map([['dt-tournament-backups',JSON.stringify({clientId,baseId:'base'})]]);
 const handlers = {}, panel = {};
 let local = desktop, recovery;
 replaceGlobals(t, {
  navigator:{}, location:{origin},
  localStorage:{getItem:key=>prefs.get(key) ?? null, setItem:(key,value)=>prefs.set(key,value)},
  google:{accounts:{oauth2:{
   hasGrantedAllScopes:()=>true,
   initTokenClient:({callback})=>({requestAccessToken:()=>callback({access_token:'test',expires_in:3600})})
  }}},
  fetch:async (url, options) => {
   const parsed = new URL(url);
   if (options.method === 'POST') {
    const [metadata, data] = options.body.split('\r\n').filter(line => line.startsWith('{')).map(JSON.parse);
    const id = 'write-' + versions.size;
    const saved = revision(id, data, JSON.parse(metadata.description).parents);
    versions.set(id, saved);
    return Response.json({id,createdTime:saved.at});
   }
   if (parsed.searchParams.has('alt')) return Response.json(versions.get(parsed.pathname.split('/').pop()).data);
   return Response.json({files:[...versions.values()].map(({id,at,parents}) =>
    ({id,createdTime:at,description:JSON.stringify({parents})}))});
  }
 });
 const storagePanel = {};
 const root = {addEventListener:(type,fn)=>{handlers[type]=fn;},querySelector:selector=>selector==='[data-drive-settings]'?panel:storagePanel};
 backupSettings({root, esc:String, latest:async()=>local, async replaceLocal(winner, expected) {
  assert.deepEqual(local, expected);
  recovery = local;
  local = winner;
 }});
 const click = (backupAction, copy) => handlers.click({target:{closest:()=>({dataset:{backupAction,copy}})}});
 await click('load-signin');
 await click('connect');
 await click('sync');
 assert.match(panel.innerHTML,/Choose which copy to keep/);
 assert.deepEqual(local, desktop);
 assert.equal(versions.size, 2);
 await click('keep-local');
 assert.match(panel.innerHTML,/Conflict resolved/);
 const [head] = driveHeads([...versions.values()]);
 assert.deepEqual(head.data, desktop);

 // The other device has unchanged records since its last Drive backup.
 local = remote;
 prefs.set('dt-tournament-backups',JSON.stringify({clientId,baseId:'mobile'}));
 backupSettings({root, esc:String, latest:async()=>local, async replaceLocal(winner) { local=winner; }});
 await click('load-signin');
 await click('connect');
 await click('sync');
 assert.deepEqual(local, desktop);

 // A conflicting device can choose Drive and retain its previous local copy.
 local = draft('Offline edits');
 prefs.set('dt-tournament-backups',JSON.stringify({clientId,baseId:'base'}));
 backupSettings({root, esc:String, latest:async()=>local, async replaceLocal(winner, expected) {
  assert.deepEqual(local, expected);
  recovery=local;
  local=winner;
 }});
 await click('load-signin');
 await click('connect');
 await click('sync');
 assert.match(panel.innerHTML,/Choose which copy to keep/);
 await click('keep-drive','0');
 assert.deepEqual(local, desktop);
 assert.equal(recovery.tournaments[0].name, 'Offline edits');
 assert.match(storagePanel.innerHTML,/Download previous local copy/);
 assert.equal(versions.size, 3);
});

test('sync history is downloadable and trims only after confirming the ten-copy limit', async t => {
 const clientId = '123-example.apps.googleusercontent.com';
 const prefs = new Map([['dt-tournament-backups',JSON.stringify({clientId,baseId:'sync-12'})]]);
 const handlers = {}, panel = {}, deleted = [], downloads = [];
 const versions = new Map(Array.from({length:13}, (_, i) => {
  const id = 'sync-' + i;
  const saved = revision(id, draft(id), i ? ['sync-' + (i-1)] : []);
  saved.at = new Date(Date.UTC(2026, 11, 3, 12, i)).toISOString();
  return [id,saved];
 }));
 const automatic = revision('automatic', draft('Separate automatic backup'));
 let userAgrees = false, fail = true;
 const local = versions.get('sync-12').data;
 replaceGlobals(t, {
  navigator:{}, location:{origin:'https://example.test'},
  localStorage:{getItem:key=>prefs.get(key) ?? null, setItem:(key,value)=>prefs.set(key,value)},
  confirm(message) {
   assert.match(message, /3 older sync backups are currently eligible/);
   return userAgrees;
  },
  google:{accounts:{oauth2:{
   hasGrantedAllScopes:()=>true,
   initTokenClient:({callback})=>({requestAccessToken:()=>callback({access_token:'test',expires_in:3600})})
  }}},
  fetch:async (url, options) => {
   const path = new URL(url);
   if (path.pathname.endsWith('/about')) return Response.json({user:{permissionId:'my-account'}});
   const id = path.pathname.split('/').pop();
   if (options.method === 'DELETE') {
    assert.notEqual(id, automatic.id);
    if (fail && deleted.length > 0) return new Response(null,{status:500});
    assert.ok(versions.delete(id));
    deleted.push(id);
    return new Response(null,{status:204});
   }
   if (path.searchParams.get('alt') === 'media') return Response.json(versions.get(id).data);
   if (path.searchParams.get('q').includes('automatic')) {
    return Response.json({files:[{id:automatic.id,modifiedTime:automatic.at,description:'Windows'}]});
   }
   return Response.json({files:[...versions.values()].map(({id,at,parents}) =>
    ({id,createdTime:at,description:JSON.stringify({parents})}))});
  }
 });
 const root = {addEventListener:(type,fn)=>{handlers[type]=fn;},querySelector:selector=>selector==='[data-drive-settings]'?panel:null};
 backupSettings({root, esc:String, latest:async()=>local, download:data=>downloads.push(data)});
 const click = (backupAction, copy) => handlers.click({target:{closest:()=>({dataset:{backupAction,copy}})}});
 await click('load-signin');
 await click('connect');
 await click('history-list');
 assert.match(panel.innerHTML,/Download sync backups \(13\)/);
 await click('download-history','12');
 assert.deepEqual(downloads[0], versions.get('sync-0').data);
 await click('retention-on');
 assert.equal(deleted.length, 0);

 userAgrees = true;
 await click('retention-on');
 assert.deepEqual(deleted, ['sync-0']);
 assert.match(panel.innerHTML,/Could not trim the sync history/);
 assert.deepEqual(driveHeads([...versions.values()]).map(head=>head.id), ['sync-12']);
 fail = false;
 await click('sync');
 assert.deepEqual(deleted, ['sync-0','sync-1','sync-2']);
 assert.match(panel.innerHTML,/Download sync backups \(10\)/);
 assert.match(panel.innerHTML,/This device and Google Drive are up to date/);
 await click('automatic-list');
 assert.match(panel.innerHTML,/Windows/);
});
