import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {withGames,blankGame,newMatch} from '../src/matches.js';
import {calculateStatistics,average} from '../src/statistics.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {statsController} from '../src/statistics-ui.js';
import {exportCSV} from '../src/csv.js';
import {prepareDriveRestore,syncPlan} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
const b=globalThis.DTBridge;
const player=overrides=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0],...overrides});
const packet={v:1,type:'result',resultId:'telemetry-test',link:null,heroes:['barbarian','monk'],outcome:'barbarian',starterId:'monk',playedAt:'2026-12-12T14:00:00Z',health:[12,0],startingHealth:[50,50],cp:[2,3],turns:15,minutes:18,ultimates:[1,0],testUsed:false,promo:true,gameVersion:'0.53.115',telemetry:{v:1,players:[player({hpLost:50,hpGained:12,lowestHp:12,primaryDealt:42,offensiveFaces:[1,2,3,4,5,6]}),player({hpLost:50,primaryReceived:42})],maxDeficit:[20,12],timeline:[[0,50,50],[1,45,39],[15,12,0]],truncated:false}};
test('optional telemetry round trips through bridge, import, revisions, backup merge and CSV',()=>{
 const data=empty(),storage={getItem:()=>null};
 assert.deepEqual(b.read(new URL(b.url(packet,'result')).hash,'result'),packet);
 commitResult(data,storage,packet);
 const m=data.matches[0];assert.deepEqual(m.games[0].telemetry,packet.telemetry);
 const legacy=withGames(newMatch({entrantIds:packet.heroes}),[{...blankGame(),outcome:'monk',playedAt:'2025-01-01T12:00:00Z'}]);data.matches.push(legacy);
 const before=JSON.parse(JSON.stringify(data)),restored=validateBackup(structuredClone(before));
 assert.equal(syncPlan(data,null,[{id:'drivehead',data:restored}]),'current');assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));
 assert.deepEqual(restored,before);
 const merged=prepareBackupMerge(empty(),restored).merged;
 assert.deepEqual(merged.matches,data.matches);
 assert.ok(commitResult(merged,storage,packet).duplicate);
 const r=calculateStatistics(merged.matches).rows.get('barbarian');
 assert.equal(r.played,2);assert.equal(r.telemetryGames,1);assert.equal(average(r.telemetry.hpLost),50);
 assert.equal(r.telemetry.hpLost.count,1);assert.deepEqual(r.diceFaces,[1,2,3,4,5,6]);assert.equal(average(r.byOpponentGames.get('monk').winningHealth),12);
 assert.deepEqual(r.healthTrajectories[0].timeline,packet.telemetry.timeline);
 assert.match(exportCSV(merged,'games'),/Telemetry JSON/);assert.match(exportCSV(merged,'statistics'),/Telemetry game samples/);
 const events={},controller=statsController({root:{addEventListener(type,fn){events[type]=fn;},querySelector:()=>null},getData:()=>merged,refresh(){},isActive:()=>true});controller.open('barbarian');events.click({target:{closest:()=>({dataset:{statsAction:'profile-tab',id:'telemetry'}})}});assert.match(controller.render(),/1 of 2 games recorded detailed/);
 merged.matches[0]=withGames(merged.matches[0],[{...m.games[0],telemetryExcluded:true}]);
 assert.equal(calculateStatistics(merged.matches).rows.get('barbarian').telemetryGames,0);
 assert.deepEqual(validateBackup(merged).matches[0].revisions.at(-1).before.games[0].telemetry,packet.telemetry);
});
test('old bridge packets remain valid; telemetry rejects malformed data and test-mode',()=>{
 const old=structuredClone(packet);delete old.telemetry;assert.equal(b.validate(old,'result'),old);
 for(const mutate of [t=>t.players[0].hpLost=-1,t=>t.players.pop(),t=>t.timeline.push([1,4,5]),t=>t.maxDeficit=[61,0],t=>t.players[0].offensiveFaces=[1,2],t=>t.extra=true]){
  const malformed=structuredClone(packet);mutate(malformed.telemetry);assert.throws(()=>b.validate(malformed,'result'),/telemetry/i);
 }
 assert.throws(()=>b.validate({...packet,testUsed:true},'result'),/Test-mode/);
 const long=structuredClone(packet);long.telemetry.timeline=Array.from({length:64},(_,i)=>[i?9999900+i:0,60,60]);long.telemetry.truncated=true;assert.ok(new URL(b.url(long,'result')).hash.length<=8192);
});
