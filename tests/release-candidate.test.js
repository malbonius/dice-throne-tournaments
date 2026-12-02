import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {empty,newTournament,group,addStage,validateBackup,prepareRestore,jsonExportFilename,saveTemplate,applyStageChange,VERSION,SCHEMA} from '../src/domain.js';
import {stageComplete} from '../src/stages.js';
import {proposeRound,commitRound,standings} from '../src/swiss.js';
import {blankGame,newMatch,withGames} from '../src/matches.js';
import {calculateStatistics} from '../src/statistics.js';
import {exportTournament,importTournament} from '../src/tournament-transfer.js';
import {commitResult,inspectResult} from '../src/result-import.js';
import {sameRecords} from '../src/storage.js';
import {heroes} from '../src/catalogue.js';
import {portrait,matchupPortraits} from '../src/portraits.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const clone=structuredClone;
const roundtrip=x=>JSON.parse(JSON.stringify(x));
function fixtureData(){
 const d=empty(),t=newTournament();t.name='Release verification';t.status='active';t.entrantIds=t.entrantIds.slice(0,7);const s=t.stages[0];s.groups=[group('A',t.entrantIds.slice(0,3)),group('B',t.entrantIds.slice(3))];s.groups.forEach(g=>g.roundCount=1);d.tournaments.push(t);
 const play=stage=>{applyStageChange(d,t.id,stage.id,(p,m)=>{for(const g of p.stages[0].groups)commitRound(p,g,proposeRound(g,p.stages[0].rules,m),m);});d.matches=d.matches.map(m=>m.context?.stageId===stage.id&&m.status!=='completed'?withGames(m,[{...blankGame(),outcome:m.entrantIds[0],playedAt:'2026-11-29T22:00:00Z'}]):m);assert.ok(stageComplete(t.stages.find(x=>x.id===stage.id),d.matches));};
 saveTemplate(d,t,'Release verification template');play(s);
 for(const [ids,name] of [[t.entrantIds.slice(0,3),'Championship'],[t.entrantIds.slice(3),'Consolation']]){const child=addStage(t,d.matches,{mode:'manual'},ids,name,{sourceId:s.id,rounds:1});child.configurationPending=false;play(child);}
 const r={v:1,type:'result',resultId:'rc-test-result',heroes:['gambit','samurai'],link:null,outcome:'samurai',starterId:'gambit',playedAt:'2026-11-30T12:00:00Z',health:[0,7],cp:[2,4],turns:17,testUsed:false,promo:false,gameVersion:'0.53.57'};
 const storage={getItem:()=>null,setItem:()=>{}};commitResult(d,storage,r,{rated:true});
 const series=newMatch({entrantIds:['monk','paladin'],bestOf:3});d.matches.push(withGames(series,[{...blankGame(),outcome:'monk',playedAt:'2026-11-30T13:00:00Z'}]));
 validateBackup(d);return {d,t,r,storage};
}
const stats=d=>[...calculateStatistics(d.matches).rows.values()].map(x=>[x.id,x.played,x.wins,x.losses,x.rating]);
test('release metadata agrees and all precache entries exist',()=>{
 assert.equal(JSON.parse(read('package.json')).version,VERSION);assert.equal(SCHEMA,8);const sw=read('sw.js');assert.ok(sw.includes(`const CACHE='dt-tournament-${VERSION}'`));const assets=sw.match(/const ASSETS=(\[[\s\S]*?\]);/)[1].match(/'([^']+)'/g).map(s=>s.slice(1,-1));assert.equal(new Set(assets).size,assets.length);for(const path of assets)assert.ok(fs.existsSync(new URL('../'+path,import.meta.url)),path);assert.equal(assets.length,74+heroes.length);
 for(const {id,artwork,cardBack} of heroes){
  assert.equal(cardBack,`./assets/card-backs/${id}.webp`);
  assert.ok(assets.includes(cardBack));
  assert.ok(portrait(id,'matchup').includes(`src="${cardBack}"`));
  assert.ok(portrait(id,'large').includes(`src="${artwork}"`));
  assert.ok(matchupPortraits([id]).includes(`src="${artwork}"`));
 }
});
test('full mixed backup round-trip retains branches, byes, series, revisions, templates, receipts and ratings',()=>{
 const {d,r,storage}=fixtureData();const backup=roundtrip(d);const restored=prepareRestore(empty(),backup);assert.deepEqual(restored,d);assert.deepEqual(stats(restored),stats(d));assert.ok(inspectResult(restored,storage,r).duplicate);assert.ok(restored.tournaments[0].stages.length===3);assert.ok(restored.tournaments[0].stages[0].groups[0].rounds.length);assert.equal(restored.templates.length,1);assert.equal(restored.bridgeReceipts.length,1);assert.ok(restored.matches.some(m=>m.status==='inProgress'||m.status==='in-progress'));assert.ok(restored.matches.some(m=>m.revisions.length));
});
test('RC accepts 0.8.6 data without changing records and transfer preserves unrelated history',()=>{
 const {d,t}=fixtureData();const old={...clone(d),appVersion:'0.8.6'};assert.ok(sameRecords(old,d));assert.deepEqual(validateBackup(old),old);const exported=exportTournament(d,t.id);const unrelated=clone(d);unrelated.tournaments=[];unrelated.matches=unrelated.matches.filter(m=>!m.context);const oldMatches=clone(unrelated.matches);const oldTemplates=clone(unrelated.templates);const oldReceipts=clone(unrelated.bridgeReceipts);importTournament(unrelated,roundtrip(exported));assert.deepEqual(unrelated.matches.filter(m=>!m.context),oldMatches);assert.deepEqual(unrelated.templates,oldTemplates);assert.deepEqual(unrelated.bridgeReceipts,oldReceipts);assert.deepEqual(stats(unrelated),stats(d));validateBackup(unrelated);
});

test('JSON backup, individual tournament and recovery filenames retain UTC time and milliseconds',()=>{
 const a=new Date('2026-12-01T10:08:21.347Z'), b=new Date('2026-12-01T10:08:21.348Z');
 for(const prefix of ['dt-tournaments-backup','dt-raw-recovery','dt-tournament-cup-abcd1234']) {
  const first=jsonExportFilename(prefix,a),second=jsonExportFilename(prefix,b);
  assert.equal(first,`${prefix}-2026-12-01T10-08-21.347Z.json`);assert.notEqual(first,second);assert.ok(!/[:<>"|?*\\/]/.test(first));
 }
 const src=read('src/app.js');assert.ok(src.includes("download(data,jsonExportFilename('dt-tournaments-backup'))"));assert.ok(src.includes("download(raw,jsonExportFilename('dt-raw-recovery'))"));assert.ok(src.includes('jsonExportFilename(`dt-tournament-${slug}-${file.tournament.id.slice(0,8)}`,new Date(file.exportedAt))'));
});
test('stable release settings identify current integrated functionality',()=>{
 assert.equal(VERSION,'1.0.1');const src=read('src/app.js');assert.ok(src.includes('Version ${VERSION} · Offline tournaments &amp; match management · Elo, statistics &amp; Dice Throne Offline integration'));assert.ok(!src.includes('eligible for future Elo'));
});
