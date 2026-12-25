import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {empty,newTournament,group,addStage,validateBackup,prepareRestore,jsonExportFilename,saveTemplate,applyStageChange,VERSION,SCHEMA} from '../src/domain.js';
import {stageComplete} from '../src/stages.js';
import {proposeRound,commitRound,standings,TIEBREAKERS} from '../src/swiss.js';
import {scoring,tiebreakerSummary} from '../src/config-ui.js';
import {blankGame,newMatch,withGames} from '../src/matches.js';
import {calculateStatistics} from '../src/statistics.js';
import {statsController} from '../src/statistics-ui.js';
import {exportCSV} from '../src/csv.js';
import {exportTournament,importTournament} from '../src/tournament-transfer.js';
import {commitResult,inspectResult} from '../src/result-import.js';
import {sameRecords} from '../src/storage.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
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
 assert.equal(JSON.parse(read('package.json')).version,VERSION);assert.equal(SCHEMA,8);const sw=read('sw.js');assert.ok(sw.includes(`const CACHE='dt-tournament-${VERSION}'`));const assets=sw.match(/const ASSETS=(\[[\s\S]*?\]);/)[1].match(/'([^']+)'/g).map(s=>s.slice(1,-1));assert.equal(new Set(assets).size,assets.length);for(const path of assets)assert.ok(fs.existsSync(new URL('../'+path,import.meta.url)),path);assert.equal(assets.length,92+heroes.length);
 assert.ok(assets.includes('./src/backup-merge.js'));
 assert.ok(assets.includes('./src/achievements.js'));
 for(const module of ['backup-settings','backup-sync','drive-backup'])assert.ok(assets.includes(`./src/${module}.js`));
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
 assert.equal(VERSION,'1.0.47');const src=read('src/app.js');assert.ok(src.includes('Version ${VERSION}') && src.includes('Open Dice Throne Offline'));assert.ok(!src.includes('eligible for future Elo'));
});

test('scoring explains the active tiebreakers and bye option in their configured order',()=>{
 const tournament=newTournament(), stage=tournament.stages[0], rules=stage.rules;
 const html=()=>scoring(tournament);
 const summary=()=>html().match(/<div id="tiebreaker-summary" class="muted" aria-live="polite">([\s\S]*?)<\/div>/)?.[1];
 const names=()=>[...summary().matchAll(/<li><strong>(.*?)<\/strong>/g)].map(([,name])=>name);
 assert.deepEqual(names(),['Buchholz','Actual wins','Head-to-head (two entrants)']);
 assert.match(summary(),/Mean actual opponent points[\s\S]*average current points[\s\S]*Applies to Buchholz/);
 assert.match(html(),/id="bye-adjustment"[\s\S]*?<\/select><\/label>\s*<div id="tiebreaker-summary"/);
 rules.tiebreakers=['sonnebornBerger','wins','buchholz'];
 rules.byeAdjustment='zero';
 assert.deepEqual(names(),['Sonneborn–Berger','Actual wins','Buchholz']);
 assert.match(summary(),/half the points of opponents you drew with/);
 assert.match(summary(),/Zero contribution[\s\S]*opponent score of zero[\s\S]*configured bye points/);
 rules.byeAdjustment='own';
 assert.match(summary(),/Own current points[\s\S]*including bye points/);
 assert.doesNotMatch(summary(),/Zero contribution/);
 rules.tiebreakers=[];
 assert.match(summary(),/Entrants with equal points share a rank/);
 assert.deepEqual(names(),[]);
 stage.format='knockout';
 assert.doesNotMatch(html(),/id="tiebreaker-summary"/);
});

test('all supported tiebreakers have summary copy',()=>{
 const tiebreakers=Object.keys(TIEBREAKERS);
 const summary=tiebreakerSummary({tiebreakers,byeAdjustment:'mean'});
 assert.deepEqual([...summary.matchAll(/<li><strong>(.*?)<\/strong> · [^<]+<\/li>/g)].map(([,name])=>name),Object.values(TIEBREAKERS));
 assert.doesNotMatch(summary,/undefined/);
});

test('game averages switch between combined, wins and losses within completed series',()=>{
 const data=empty(), entrants=['barbarian','monk'];
 const game=(outcome,health,cp,turns,minutes,ultimates)=>({
  ...blankGame(),outcome,health,cp,turns,minutes,ultimates,playedAt:'2026-12-03T08:00:00Z'
 });
 data.matches=[
  withGames(newMatch({entrantIds:entrants,bestOf:3}),[
   game('barbarian',[12,0],[4,2],14,18,[1,0]),
   game('monk',[0,10],[2,3],12,14,[0,1]),
   game('barbarian',[4,0],[null,1],16,22,[1,0])
  ]),
  withGames(newMatch({entrantIds:entrants,allowDraw:true}),[game('draw',[0,0],[5,4],24,45,[2,1])]),
  withGames(newMatch({entrantIds:entrants,bestOf:3}),[game('monk',[0,30],[50,3],50,100,[9,0])])
 ];
 const events={};
 const root={addEventListener:(type,fn)=>{events[type]=fn;},querySelector:()=>null};
 const controller=statsController({root,getData:()=>data,refresh:()=>{},isActive:()=>true});
 controller.open('barbarian');events.click({target:{closest:()=>({dataset:{statsAction:'profile-tab',id:'games'}})}});
 const switchTo=id=>events.click({target:{closest:()=>({dataset:{statsAction:'average-mode',id}})}});
 const metrics=()=>Object.fromEntries([...controller.render().split('<h3>Game averages</h3>')[1].split('</dl>')[0].matchAll(/<dt>([^<]+)<\/dt><dd>((?:\d+\.\d+ \(\d+\)|N\/A|—))<\/dd>/g)].map(([,label,value])=>[label,value]));
 assert.deepEqual(metrics(),{'Winning health':'8.0 (2)','Winning opponent health':'10.0 (1)','Final health':'4.0 (4)','Final CP':'3.7 (3)',Turns:'16.5 (4)',Minutes:'24.8 (4)',Ultimates:'1.0 (4)'});
 switchTo('wins');
 assert.match(controller.render(),/data-id="wins" aria-pressed="true"/);
 assert.deepEqual(metrics(),{'Final health':'8.0 (2)','Final CP':'4.0 (1)',Turns:'15.0 (2)',Minutes:'20.0 (2)',Ultimates:'1.0 (2)'});
 switchTo('losses');
 assert.deepEqual(metrics(),{'Winning opponent health':'10.0 (1)','Final CP':'2.0 (1)',Turns:'12.0 (1)',Minutes:'14.0 (1)',Ultimates:'0.0 (1)'});
 switchTo('combined');
 assert.equal(metrics().Turns,'16.5 (4)');
 assert.doesNotMatch(controller.render(),/Additional game metrics|Winning margin|Losing margin/i);
});

test('matrix mixes individual characters across sets and exports the same directional selection',async t=>{
 const data=empty();
 for(const [a,b] of [['barbarian','rogue'],['thor','rogue'],['thor','monk'],['barbarian','thor']]){
  data.matches.push(withGames(newMatch({entrantIds:[a,b]}),[{...blankGame(),outcome:a,playedAt:'2026-12-03T08:00:00Z'}]));
 }
 const events={};
 let markup='',focused='';
 const rowPicker={open:true,scrollTop:0};
 const root={
  addEventListener:(type,fn)=>{events[type]=fn;},
  querySelector(selector){
   if(selector==='[data-matrix-picker="Row"]')return markup.includes('data-matrix-picker="Row"')?rowPicker:null;
   if(selector==='[data-matrix-picker="Row"] .matrix-picker-list')return rowPicker;
   if(selector.startsWith('.stats-dashboard'))return null;
   return {focus(){focused=selector;}};
  }
 };
 const controller=statsController({root,getData:()=>data,refresh:()=>{markup=controller.render();rowPicker.scrollTop=0;},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 const change=(statsField,value)=>events.change({target:{dataset:{statsField},value}});
 const tick=(axis,matrixHero,checked=true)=>events.change({target:{dataset:{matrixHero},checked,closest:()=>({dataset:{matrixPicker:axis}})}});
 const visiblePairs=()=>[...markup.matchAll(/data-stats-action="pair" data-id="([^"]+)"/g)].map(([,id])=>id);
 click('matrix');
 assert.match(markup,/45 rows × 45 columns/);
 change('matrixColSet','xmen');
 assert.match(markup,/45 rows × 8 columns/);
 change('matrixRowSet','custom');
 assert.match(markup,/Choose at least one character for each axis/);
 assert.match(markup,/data-matrix-picker="Row" open/);
 assert.equal((markup.match(/data-matrix-hero=/g)??[]).length,45);
 rowPicker.scrollTop=125;
 tick('Row','barbarian');
 assert.equal(rowPicker.scrollTop,125);
 assert.equal(focused,'[data-matrix-picker="Row"] [data-matrix-hero="barbarian"]');
 tick('Row','thor');
 assert.match(markup,/2 rows × 8 columns/);
 assert.deepEqual(visiblePairs(),['barbarian|rogue','thor|rogue']);
 change('matrixColSet','custom');
 tick('Col','rogue');
 assert.match(markup,/2 rows × 1 column\./);
 assert.match(markup,/data-matrix-hero="thor" checked/);
 assert.deepEqual(visiblePairs(),['barbarian|rogue','thor|rogue']);

 let downloaded;
 t.mock.method(globalThis.URL,'createObjectURL',blob=>{downloaded=blob;return 'blob:test-csv';});
 const originalDocument=globalThis.document;
 globalThis.document={body:{append(){}},createElement:()=>({click(){},remove(){}})};
 try{click('export-csv');}
 finally{globalThis.document=originalDocument;}
 const csv=await downloaded.text();
 assert.deepEqual(csv.trim().split('\r\n').slice(1).map(row=>row.split(',').slice(0,9).join(',')),[
  'barbarian,Barbarian,rogue,Rogue,1,1,0,0,100',
  'thor,Thor,rogue,Rogue,1,1,0,0,100'
 ]);
 assert.match(csv,/Average winning health/);
 assert.equal(exportCSV(data,'matchups',{opponentIds:[]}).trim().split('\r\n').length,1);

 click('pair','barbarian|rogue');
 assert.match(markup,/Barbarian vs Rogue: 1 wins/);
 tick('Col','rogue',false);
 assert.doesNotMatch(markup,/Barbarian vs Rogue:/);
 assert.match(markup,/Choose at least one character for each axis/);
 click('matrix-same');
 assert.match(markup,/2 rows × 2 columns/);
 assert.deepEqual(visiblePairs(),['barbarian|thor','thor|barbarian']);
 click('matrix-clear','Col');
 assert.match(markup,/2 rows × 0 columns/);
 change('matrixColSet','s2');
 assert.match(markup,/2 rows × 8 columns/);
 click('matrix-reset');
 assert.match(markup,/45 rows × 45 columns/);
 change('matrixRowSet','custom');
 assert.match(markup,/2 rows × 45 columns/);
 click('rankings');
 assert.match(markup,/Characters \(45\/45\)/);
});

test('new tournament scoring defaults to 3 for a win, 1 for a draw and 3 for a bye',()=>{
 const draft=newTournament();
 const {win,loss,draw,bye}=draft.stages[0].rules;
 assert.deepEqual({win,loss,draw,bye},{win:3,loss:0,draw:1,bye:3});
 const backup=empty();
 backup.tournaments.push(draft);
 Object.assign(draft.stages[0].rules,{win:1,draw:0.5,bye:1});
 const saved=validateBackup(roundtrip(backup)).tournaments[0].stages[0].rules;
 assert.deepEqual([saved.win,saved.draw,saved.bye],[1,0.5,1]);
});

test('merge adds standalone and optional completed tournament snapshots, keeping existing data and receipts',()=>{
 const {d:incoming,t:finished,r,storage}=fixtureData();
 finished.status='archived';
 const draft=newTournament();
 const ongoing=newTournament();
 Object.assign(ongoing,{name:'In progress',status:'active',entrantIds:['gambit','samurai']});
 const stage=ongoing.stages[0], groupStage=group('Main',ongoing.entrantIds);
 stage.groups=[groupStage];
 commitRound(ongoing,groupStage,proposeRound(groupStage,stage.rules,incoming.matches),incoming.matches);
 incoming.tournaments.push(draft,ongoing);
 const local=empty();
 local.tournaments.push(newTournament());
 local.templates.push(clone(incoming.templates[0]));
 const repeated=incoming.matches.find(match=>!match.context&&match.status==='inProgress');
 local.matches.push({...clone(repeated),notes:'Keep my copy'});
 const originals=[clone(local),clone(incoming)];

 const standalone=prepareBackupMerge(local,roundtrip(incoming));
 assert.deepEqual(standalone.report,{standaloneMatches:1,tournaments:0,tournamentMatches:0,
  existing:1,conflicts:0,unfinished:2,excludedCompleted:1,templates:1});
 assert.deepEqual(standalone.merged.tournaments,local.tournaments);
 assert.equal(standalone.merged.matches[0].notes,'Keep my copy');
 assert.ok(inspectResult(standalone.merged,storage,r).duplicate);

 const full=prepareBackupMerge(local,roundtrip(incoming),{includeCompleted:true});
 const completedFixtures=incoming.matches.filter(match=>match.context?.tournamentId===finished.id);
 assert.deepEqual(full.report,{standaloneMatches:1,tournaments:1,tournamentMatches:completedFixtures.length,
  existing:1,conflicts:0,unfinished:2,excludedCompleted:0,templates:1});
 assert.deepEqual(full.merged.tournaments,[...local.tournaments,finished]);
 assert.deepEqual(full.merged.matches.filter(match=>match.context),completedFixtures);
 assert.deepEqual(full.merged.templates,local.templates);
 assert.deepEqual(full.merged.bridgeReceipts,incoming.bridgeReceipts);
 assert.deepEqual([local,incoming],originals);
 const repeatedMerge=prepareBackupMerge(full.merged,incoming,{includeCompleted:true});
 assert.deepEqual(repeatedMerge.merged,full.merged);
 assert.equal(repeatedMerge.report.existing,3);
});

test('merge skips a conflicting tournament as a unit and prevents duplicate results from history or receipts',()=>{
 const {d:incoming,t,r,storage}=fixtureData();
 const local=empty();
 commitResult(local,storage,r);
 local.matches=[]; // The result receipt survives deletion.

 const fixture=incoming.matches.find(match=>match.context?.tournamentId===t.id);
 const resultId='previously-revised-result';
 fixture.games[0].bridgeResultId=resultId;
 const unrelated=newMatch({entrantIds:['gambit','samurai']});
 const played=withGames(unrelated,[{...blankGame(),outcome:'gambit',playedAt:'2026-11-30T14:00:00Z',bridgeResultId:resultId}]);
 local.matches.push(withGames(played,[]));
 const {merged,report}=prepareBackupMerge(local,incoming,{includeCompleted:true});

 assert.equal(report.conflicts,2);
 assert.equal(report.tournaments,0);
 assert.equal(report.tournamentMatches,0);
 assert.equal(report.standaloneMatches,1);
 assert.deepEqual(merged.tournaments,[]);
 assert.equal(merged.matches.length,2);
 assert.ok(merged.matches.every(match=>!match.context));
 assert.deepEqual(merged.bridgeReceipts,local.bridgeReceipts);
});

test('merge skips completed rounds with a stage still planned and rejects an invalid backup',()=>{
 const incoming=empty(), t=newTournament(), stage=t.stages[0];
 Object.assign(t,{name:'Qualifier with final planned',status:'active',entrantIds:['gambit','samurai']});
 const g=group('Main',t.entrantIds);
 stage.groups=[g];
 incoming.tournaments.push(t);
 commitRound(t,g,proposeRound(g,stage.rules,incoming.matches),incoming.matches);
 const [fixture]=incoming.matches;
 incoming.matches=[withGames(fixture,[{...blankGame(),outcome:fixture.entrantIds[0],playedAt:'2026-11-30T15:00:00Z'}])];
 stage.advancePlan={name:'Final',policy:{mode:'manual'},format:'swiss',carry:{mode:'reset',bonus:0},rounds:1};
 const local=empty();
 const {merged,report}=prepareBackupMerge(local,incoming,{includeCompleted:true});
 assert.deepEqual(merged,local);
 assert.equal(report.unfinished,1);
 assert.throws(()=>prepareBackupMerge(local,{...incoming,matches:[]},{includeCompleted:true}),/fixture/i);
});
