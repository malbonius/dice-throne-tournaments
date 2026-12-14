import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {defenceFormRows,defenceRate,defenceCombined,defenceKey,defenceResult} from '../src/defence-statistics.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {prepareDriveRestore,syncPlan} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
import {withGames} from '../src/matches.js';
import {exportCSV} from '../src/csv.js';
import {statsController} from '../src/statistics-ui.js';

const b=globalThis.DTBridge,player=()=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),turnsTaken:2,lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const base={v:1,type:'result',resultId:'defence-test',link:null,heroes:['druid','barbarian'],outcome:'druid',starterId:'druid',playedAt:'2026-12-14T06:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:4,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.128',telemetry:{v:1,players:[player(),player()],maxDeficit:[0,0],timeline:[[0,50,50],[4,10,0]],truncated:false},telemetryDetail:{v:1,sources:[],dice:'',damage:'',components:'',cards:'',cp:''},telemetryMechanics:{v:1,names:[],rows:''}};
const rawRows=[
 [0,1,0,2,2,2,2,1,0,0,0,0,0,0,0,0,0,1],
 [0,2,0,3,3,2,8,6,4,0,0,0,0,0,0,0,0,0],
 [0,3,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1],
 [1,0,1,2,2,2,0,0,0,4,0,0,0,0,0,0,0,1],
 [1,0,2,1,1,1,0,0,0,6,0,0,0,0,0,0,0,0]
];
const tracked={...base,telemetryDefences:{v:1,names:['Thick Hide','Thick Skin','Thick Skin II'],rows:b.packDetailRows(rawRows,18)}};
const storage={getItem:()=>null};
function make(){
 const data=empty();
 for(const p of [tracked,{...base,resultId:'legacy',gameVersion:'0.53.127'},{...base,resultId:'no-defences',outcome:'barbarian',health:[0,9],telemetryDefences:{v:1,names:[],rows:''}}])commitResult(data,storage,b.read(new URL(b.url(p,'result')).hash,'result'));
 return data;
}
test('defence packet preserves separate coverage, result filters, exact rates, backups, Drive and revisions',()=>{
 const data=make(), restored=validateBackup(JSON.parse(JSON.stringify(data)));
 assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');
 const merged=prepareBackupMerge(empty(),restored).merged;assert.ok(sameRecords(merged,data));assert.ok(commitResult(merged,storage,tracked).duplicate);
 const r=calculateStatistics(merged.matches).rows.get('druid');
 assert.equal(r.games.played,3);assert.equal(r.defences.games,2);assert.equal(r.defences.byResult.wins.games,1);assert.equal(r.defences.byResult.losses.games,1);
 const forms=defenceFormRows(r.defences,r.id);
 assert.deepEqual(forms.map(x=>x.values[0]),[2,3,1]);
 assert.deepEqual(forms.map(x=>defenceRate(x,4)),[.5,3,0]);
 assert.deepEqual(forms.map(x=>defenceRate(x,5)),[0,2,0]);
 assert.deepEqual(forms.map(defenceCombined),[.5,5,0]);
 assert.equal(defenceRate(forms[1],3),8/3);
 assert.equal(defenceRate(defenceFormRows(defenceResult(r.defences,'losses'),r.id)[0],4),null);
 assert.equal(r.mechanics.rows.size,0,'defence overlay must not inflate combat sources');
 const csv=exportCSV(data,'defensiveAbilities');
 assert.match(csv,/druid,Druid,combined,2,Bear Form,Thick Hide,1,3,3,2,8,6,4/);
 assert.match(csv,/Return damage dealt per settled defence/);assert.match(exportCSV(data,'games'),/Defensive ability telemetry JSON/);
 const m=merged.matches.find(m=>m.games[0].bridgeResultId==='defence-test');merged.matches[merged.matches.indexOf(m)]=withGames(m,[{...m.games[0],telemetryExcluded:true}]);
 assert.equal(calculateStatistics(merged.matches).rows.get('druid').defences.games,1);assert.deepEqual(validateBackup(merged).matches.find(m=>m.games[0].bridgeResultId==='defence-test').revisions.at(-1).before.games[0].telemetryDefences,tracked.telemetryDefences);
});
test('bridge rejects malformed form identities, counts, duplicate rows, Test mode and missing prerequisites',()=>{
 assert.doesNotThrow(()=>b.validate(tracked,'result'));
 const replace=(r,i,v)=>r.map((x,j)=>i===j?v:x);
 for(const rows of [[replace(rawRows[0],0,2)],[replace(rawRows[0],1,0)],[replace(rawRows[3],1,1)],[replace(rawRows[0],4,3)],[replace(rawRows[0],5,3)],[replace(rawRows[0],7,3)],[replace(rawRows[0],17,3)],[rawRows[0],rawRows[0]]])
  assert.throws(()=>b.validate({...tracked,telemetryDefences:{...tracked.telemetryDefences,rows:b.packDetailRows(rows,18)}},'result'),/Invalid defence/i);
 for(const p of [{...tracked,telemetryMechanics:undefined},{...tracked,testUsed:true}])assert.throws(()=>b.validate(p,'result'),/requires detailed|Test-mode/);
 assert.doesNotThrow(()=>b.validate(base,'result'));
});
test('actual mobile statistics controller navigates defence view, three forms, upgrade comparison, result and unit filters',()=>{
 const d=make(),event={},root={addEventListener:(type,fn)=>event[type]=fn,querySelector:()=>null};
 const ctl=statsController({root,getData:()=>d,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>event.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change=(statsField,value)=>event.change({target:{dataset:{statsField},value}});
 ctl.open('druid');click('profile-tab','abilities');assert.match(ctl.render(),/Offensive abilities/);assert.match(ctl.render(),/Defensive abilities/);
 click('profile-tab','defences');let html=ctl.render();assert.match(html,/Defensive telemetry: 2 of 3 games covered/);assert.match(html,/Compare defensive effectiveness by form/);
 assert.match(html,/Druid Form.*Bear Form.*Cat Form/);assert.match(html,/Return damage dealt<\/th><td>0.5<\/td><td>3<\/td><td>0<\/td>/);
 change('defenceUnit','total');assert.match(ctl.render(),/Return damage dealt<\/th><td>1<\/td><td>6<\/td><td>0<\/td>/);
 click('detail',defenceKey(2,'Thick Hide'));assert.match(ctl.render(),/Bear Form · 1 game with this defence/);
 click('back');change('mechanicResult','losses');assert.match(ctl.render(),/No defensive abilities were started/);
 ctl.open('barbarian');click('profile-tab','abilities');click('profile-tab','defences');change('mechanicResult','combined');html=ctl.render();assert.match(html,/Compare abilities and upgrades/);assert.match(html,/Thick Skin II/);assert.match(html,/Health restored/);
 assert.doesNotMatch(html,/<dt>Cards drawn/);assert.doesNotMatch(html,/<dt>CP gained/);
 ctl.open('ninja');click('profile-tab','abilities');click('profile-tab','defences');assert.match(ctl.render(),/No defence-specific telemetry recorded/);
});
