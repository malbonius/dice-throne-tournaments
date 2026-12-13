import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {newMatch,blankGame,withGames} from '../src/matches.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics,average} from '../src/statistics.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {prepareDriveRestore,syncPlan} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
import {exportCSV} from '../src/csv.js';
import {statsController} from '../src/statistics-ui.js';
const b=globalThis.DTBridge,player=()=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const detail={v:1,cp:b.packDetailRows([[0,2,2,2,2],[1,4,4,1,1]],5),sources:['Offensive','Supplementary','Reactive','Tip It','Attack','Recoil','Mixed return','Card Name','Poison'],dice:b.packDetailRows([[1,0,0,0,0,6,1,0],[1,3,1,0,0,2,1,1],[1,4,1,0,2,2,1,2],[1,5,0,1,6,4,1,3],[2,3,2,2,0,3,1,1]],8),damage:b.packDetailRows([[1,0,0,4,9,6,5,1],[0,0,1,5,4,4,4,1],[0,2,1,6,6,3,3,1],[0,1,3,8,2,2,2,1]],8),components:b.packDetailRows([[0,0,1,5,2],[0,1,1,4,4]],5),cards:b.packDetailRows([[0,0,12,2,7],[0,4,12,1,7],[1,5,12,3,7]],5)};
const packet={v:1,type:'result',resultId:'phase4-event-test',link:null,heroes:['barbarian','monk'],outcome:'barbarian',starterId:'barbarian',playedAt:'2026-12-13T06:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:2,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.116',telemetry:{v:1,players:[player(),player()],maxDeficit:[0,0],timeline:[[0,50,50],[2,10,0]],truncated:false},telemetryDetail:detail};
const storage={getItem:()=>null};
test('Phase 4 persists complete event history with old summary-only games, filters, exact attribution and duplicate protection',()=>{
 const d=empty();commitResult(d,storage,packet);
 const summary=structuredClone(packet);delete summary.telemetryDetail;summary.resultId='old-summary';summary.gameVersion='0.53.115';commitResult(d,storage,summary);
 const old=withGames(newMatch({entrantIds:packet.heroes}),[{...blankGame(),outcome:'monk',playedAt:'2025-01-01T12:00:00Z'}]);d.matches.push(old);
 const restored=validateBackup(JSON.parse(JSON.stringify(d)));assert.ok(sameRecords(d,restored));assert.ok(sameRecords(d,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(d,null,[{id:'head',data:restored}]),'current');
 const merged=prepareBackupMerge(empty(),restored).merged;assert.ok(sameRecords(d,merged));assert.ok(commitResult(merged,storage,packet).duplicate);
 const r=calculateStatistics(merged.matches).rows.get('barbarian'),other=calculateStatistics(merged.matches).rows.get('monk');
 assert.equal(r.games.played,3);assert.equal(r.telemetryGames,2);assert.equal(r.events.games,1);
 assert.equal(average(r.events.metrics.natural),1);assert.deepEqual(r.events.naturalFaces,[0,0,0,0,0,1]);assert.equal(average(r.events.metrics.rerollsCaused),1);assert.equal(average(r.events.metrics.changed),1);assert.equal(average(r.events.metrics.changesCaused),0);
 assert.equal(average(other.events.metrics.reactive),1);assert.equal(average(other.events.metrics.changesCaused),1);assert.equal(average(r.events.metrics.unknownDice),1);
 assert.equal(average(r.events.metrics.opponentDealt),6);assert.equal(average(r.events.metrics.hpDealt),5);assert.equal(average(r.events.metrics.opponentReceived),2);assert.equal(average(r.events.metrics.selfDamage),4);assert.equal(average(r.events.metrics.unknownDamage),3);
 assert.equal(average(r.events.metrics.specialCards),1);assert.equal(average(r.events.metrics.diceCP),2);assert.equal(average(other.events.metrics.forcedCP),1);
 assert.equal(average(r.events.byResult.losses.natural),null);
 for(const [kind,word] of [['diceEvents','Tip It'],['damageSources','Mixed return'],['damageComponents','Recoil'],['cardMovements','Card Name'],['cpMovements','Reactive'],['statistics','Phase 4 game samples']])assert.match(exportCSV(merged,kind),new RegExp(word));
 const original=merged.matches[0];assert.deepEqual(original.games[0].telemetryDetail,detail);merged.matches[0]=withGames(original,[{...original.games[0],telemetryExcluded:true}]);
 assert.equal(calculateStatistics(merged.matches).rows.get('barbarian').events.games,0);assert.deepEqual(validateBackup(merged).matches[0].revisions.at(-1).before.games[0].telemetryDetail,detail);
});
test('strict optional codec, full large-file result accepted and short URL validated without changing bridge v1',()=>{
 assert.deepEqual(b.read(new URL(b.url(packet,'result')).hash,'result'),packet);
 for(const patch of [{dice:'?'},{dice:'g'},{dice:b.packDetailRows([[1,5,3,0,1,6,1,0]],8)},{cards:b.packDetailRows([[0,20,1,1,0]],5)},{sources:['dup','dup']}])assert.throws(()=>b.validate({...packet,telemetryDetail:{...detail,...patch}},'result'),/Invalid|Incomplete/);
 assert.throws(()=>b.validate({...packet,testUsed:true},'result'),/Test-mode/);
 const large=structuredClone(packet);large.resultId='large-file';large.telemetryDetail.dice=b.packDetailRows(Array.from({length:2300},(_,i)=>[Math.floor(i/30)+1,3,0,0,0,6,1,1]),8);
 assert.ok(new URL(b.url(large,'result')).hash.length>8192);assert.throws(()=>b.read(new URL(b.url(large,'result')).hash,'result'),/too large/);
 const d=empty(),file=JSON.parse(JSON.stringify(large));commitResult(d,storage,file);assert.equal(b.decodeDetail(d.matches[0].games[0].telemetryDetail).dice.length,2300);assert.ok(commitResult(d,storage,file).duplicate);
});
test('event UI shows sample size and drill-down views with actual names',()=>{
 const data=empty();commitResult(data,storage,packet);
 const events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null};
 const controller=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});controller.open('barbarian');events.click({target:{closest:()=>({dataset:{statsAction:'profile-tab',id:'events'}})}});
 assert.match(controller.render(),/1 of 1 games contain full Phase 4 event data/);
 const change=(key,value)=>events.change({target:{dataset:{statsField:key},value}});
 for(const [key,text] of [['dice','Tip It'],['damage','Mixed return'],['cards','Card Name'],['cp','Reactive']]){change('eventView',key);assert.match(controller.render(),new RegExp(text));}
});
