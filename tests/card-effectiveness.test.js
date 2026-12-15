import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {cardEffectiveness,combineCardEffects,cardEffectValue} from '../src/card-statistics.js';
import {globalSubject,cardsProfile} from '../src/statistics-pages.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {prepareDriveRestore,syncPlan} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
import {withGames} from '../src/matches.js';
import {exportCSV} from '../src/csv.js';
const b=globalThis.DTBridge,player=()=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),turnsTaken:2,lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const sources=['Vegas Baby!','Card 3','Buh, Bye!','Try, Try Again!','Tip It!'];
const packet={v:1,type:'result',resultId:'card-effects-new',link:null,heroes:['barbarian','monk'],outcome:'barbarian',starterId:'barbarian',playedAt:'2026-12-15T06:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:4,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.133',telemetry:{v:1,players:[player(),player()],maxDeficit:[0,0],timeline:[[0,50,50],[4,10,0]],truncated:false},telemetryDetail:{v:1,sources,dice:b.packDetailRows([[1,3,0,0,0,2,1,1],[1,5,0,0,2,3,1,4],[2,3,1,1,0,6,1,1],[2,4,0,0,1,5,1,3],[2,4,0,0,2,6,2,3]],8),damage:'',components:'',cards:b.packDetailRows([[0,1,3,1,0],[1,1,3,1,0],[0,1,7,2,2],[0,1,12,1,3],[0,1,8,1,4]],5),cp:b.packDetailRows([[0,1,3,1,1]],5)},telemetryMechanics:{v:1,names:sources,rows:b.packDetailRows([[0,2,0,18,2,1],[1,2,0,18,1,1]],6)},telemetryRemovals:{v:1,names:['Burn','Buh, Bye!','Evasive'],rows:b.packDetailRows([[0,0,3,0,1,1,1],[1,0,3,2,1,1,1]],7)},telemetryCardRolls:{v:1,rows:b.packDetailRows([[0,3,0,1,0,0,1,0,0,0,0],[1,3,1,0,0,0,0,0,0,1,0]],11)}};
const storage={getItem:()=>null};
function setup(){
 const data=empty();commitResult(data,storage,b.read(new URL(b.url(packet,'result')).hash,'result'));
 const old=structuredClone(packet);delete old.telemetryCardRolls;old.resultId='card-effects-old';old.gameVersion='0.53.132';commitResult(data,storage,old);return data;
}
const card=(id,label,played)=>({id,label,counts:{'Played normally':played},games:new Set(['fixture']),special:false});
test('card outcomes aggregate by actor, historical natural dice and newly covered final faces remain separate',()=>{
 const data=setup(),stats=calculateStatistics(data.matches),p=stats.rows.get('barbarian'),q=stats.rows.get('monk');
 const a=cardEffectiveness(p,{},card(3,'Vegas Baby!',2)),z=cardEffectiveness(q,{},card(3,'Vegas Baby!',2)),all=combineCardEffects([a,z]);
 assert.deepEqual(a.initial,[0,2,0,0,0,0,0]);assert.deepEqual(z.initial,[0,0,0,0,0,2,0]);assert.deepEqual(all.final,[0,0,1,0,0,1,0]);assert.equal(all.rollsResolved,2);assert.equal(all.rollsModified,1);assert.equal(all.rollCoveredPlays,2);assert.equal(all.mechanicPlays,4);assert.equal(all.outcomes['CP gained'],6);assert.equal(cardEffectValue(all,'CP gained per covered play'),1.5);assert.equal(cardEffectValue(all,'Card rolls rerolled (%)'),50);
 const bye=cardEffectiveness(p,{},card(7,'Buh, Bye!',4));assert.equal(bye.removals['Own tokens removed'],2);assert.equal(bye.removals['Opponent tokens removed'],2);assert.equal(bye.tokens.size,2);assert.equal(cardEffectiveness(q,{},card(7,'Buh, Bye!',0)).tokens.size,0);
 assert.equal(cardEffectiveness(p,{},card(12,'Try, Try Again!',2)).rerolls,4);assert.equal(cardEffectiveness(p,{},card(8,'Tip It!',2)).changes,2);
 const v=globalSubject(stats,null,{tab:'cards',detailKey:JSON.stringify(['card',3,'Vegas Baby!'])});
 assert.match(v,/Final effective faces at resolution/);assert.match(v,/50\.0%/);assert.match(v,/CP gained per covered play/);assert.match(v,/Character comparison \(2 with movements\)/);assert.match(v,/data-card-section="characters"\s*>/);
 const buh=globalSubject(stats,null,{tab:'cards',detailKey:JSON.stringify(['card',7,'Buh, Bye!'])});assert.match(buh,/Burn · Own tokens removed/);assert.match(buh,/Evasive · Opponent tokens removed/);
 const profile=cardsProfile(p,{detailKey:JSON.stringify(['card',12,'Try, Try Again!'])});assert.match(profile,/Dice rerolled by card/);assert.match(profile,/Natural reroll faces caused by card/);
});
test('new telemetry survives backup/Drive restore, merge, exclusions and CSV, and rejects malformed or test data',()=>{
 const data=setup(),restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');
 const merged=prepareBackupMerge(empty(),restored).merged;assert.ok(sameRecords(data,merged));assert.ok(commitResult(merged,storage,packet).duplicate);
 assert.match(exportCSV(data,'games'),/Card roll telemetry JSON/);
 const m=merged.matches.find(m=>m.games[0].telemetryCardRolls);merged.matches[merged.matches.indexOf(m)]=withGames(m,[{...m.games[0],telemetryExcluded:true}]);
 const r=calculateStatistics(merged.matches).rows.get('barbarian'),a=cardEffectiveness(r,{},card(3,'Vegas Baby!',1));assert.equal(a.rollsResolved,0);assert.equal(a.rollGames,0);assert.equal(a.initial[1],1);
 assert.deepEqual(validateBackup(merged).matches.find(m=>m.id===merged.matches.find(m=>m.games[0].telemetryExcluded).id).revisions.at(-1).before.games[0].telemetryCardRolls,packet.telemetryCardRolls);
 for(const row of [[2,3,0,0,0,0,1,0,0,0,0],[0,0,0,0,0,0,1,0,0,0,0],[0,3,0,0,0,0,0,0,0,0,0]])assert.throws(()=>b.validate({...packet,telemetryCardRolls:{v:1,rows:b.packDetailRows([row],11)}},'result'),/Invalid card roll/);
 assert.throws(()=>b.validate({...packet,testUsed:true},'result'),/Test-mode/);
});
