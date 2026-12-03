import test from 'node:test';
import assert from 'node:assert/strict';
import {backupSettings} from '../src/backup-settings.js';
import {driveHeads, hasNewRecordedGame, prepareDriveRestore, syncPlan} from '../src/backup-sync.js';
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

test('the Settings controls request persistence and export after a result only when enabled', async t => {
 const handlers = {}, panel = {}, downloads = [];
 const prefs = new Map();
 let requested = 0;
 replaceGlobals(t, {
  navigator:{storage:{async persist(){requested++; return true;}}},
  localStorage:{getItem:key=>prefs.get(key) ?? null, setItem:(key, value)=>prefs.set(key,value)},
  location:{origin:'https://example.test'}
 });
 const root = {addEventListener:(type, fn)=>{handlers[type]=fn;},querySelector:()=>panel};
 const controller = backupSettings({root, esc:String, download:(data, filename)=>downloads.push({data,filename})});
 const data = draft('Automatic');
 controller.afterResult(data);
 assert.equal(downloads.length, 0);
 await handlers.click({target:{closest:()=>({dataset:{backupAction:'persist'}})}});
 assert.equal(requested, 1);
 assert.match(panel.innerHTML,/Persistent storage is enabled/);
 handlers.change({target:{matches:()=>true,checked:true}});
 controller.afterResult(data);
 assert.deepEqual(downloads[0].data, data);
 assert.match(downloads[0].filename,/^dt-auto-backup-.*\.json$/);
 handlers.change({target:{matches:()=>true,checked:false}});
 controller.afterResult(data);
 assert.equal(downloads.length, 1);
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
 const root = {addEventListener:(type,fn)=>{handlers[type]=fn;},querySelector:()=>panel};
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
 assert.match(panel.innerHTML,/Download previous local copy/);
 assert.equal(versions.size, 3);
});
