import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {statusKey} from '../src/status-statistics.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {prepareDriveRestore,syncPlan} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
import {withGames} from '../src/matches.js';
import {exportCSV} from '../src/csv.js';
import {statsController} from '../src/statistics-ui.js';
const b=globalThis.DTBridge,player=()=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),turnsTaken:3,lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const names=['Smoke Bomb','Buh, Bye!','Poison','Cleanse','Hex','Delayed Poison','Burn','Transference!','Evasive','Regenerate (2)'];
const removals={v:1,names,rows:b.packDetailRows([[0,1,3,0,1,1,1],[0,0,3,2,3,2,1],[0,2,2,4,4,1,1],[0,2,1,5,5,2,1],[0,1,4,6,7,1,1],[0,0,0,8,8,1,1],[0,2,5,2,2,1,1],[1,2,7,9,9,1,1]],7)};
const packet={v:1,type:'result',resultId:'removal-new',link:null,heroes:['ninja','pyromancer'],outcome:'ninja',starterId:'ninja',playedAt:'2026-12-13T06:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:6,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.119',telemetry:{v:1,players:[player(),player()],maxDeficit:[0,0],timeline:[[0,50,50],[6,10,0]],truncated:false},telemetryDetail:{v:1,sources:['Buh, Bye!'],dice:'',damage:'',components:'',cards:b.packDetailRows([[1,1,7,1,0]],5),cp:''},telemetryMechanics:{v:1,names:['Smoke Bomb','Poison'],rows:b.packDetailRows([[0,0,0,5,3,3],[0,0,1,5,5,3]],6)},telemetryRemovals:removals};
const storage={getItem:()=>null};
function construct(){const data=empty();commitResult(data,storage,b.read(new URL(b.url(packet,'result')).hash,'result'));
 const old=structuredClone(packet);delete old.telemetryRemovals;old.resultId='removal-old';old.gameVersion='0.53.118';commitResult(data,storage,old);return data;}
test('reason telemetry round trips, older games not in denominator; holder, actor, transfer and source explained separately',()=>{
 const data=construct(),restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');
 const merged=prepareBackupMerge(empty(),restored).merged;assert.ok(sameRecords(data,merged));assert.ok(commitResult(merged,storage,packet).duplicate);
 const stats=calculateStatistics(merged.matches),a=stats.rows.get('ninja'),p=stats.rows.get('pyromancer');
 assert.equal(a.games.played,2);assert.equal(a.mechanics.games,2);assert.equal(a.removals.games,1);assert.equal(a.removals.turns,3);
 assert.equal(a.removals.rows.get(statusKey('own','Smoke Bomb')).totals['Removed by opponent'],1);
 assert.equal(p.removals.rows.get(statusKey('removed','Smoke Bomb')).totals['Opponent tokens removed'],1);
 assert.equal(p.removals.sourceRows.get(statusKey('removed-source','Buh, Bye!')).totals['Opponent tokens removed'],1);
 assert.equal(a.removals.rows.get(statusKey('received','Poison')).totals['Removed by self'],2);
 assert.equal(a.removals.sourceRows.get(statusKey('removed-source','Cleanse')).totals['Own tokens removed'],2);
 assert.equal(a.removals.rows.get(statusKey('received','Poison')).totals['Unclassified decrease'],1);
 assert.equal(a.removals.rows.get(statusKey('received','Burn')).totals['Transferred out'],1);
 assert.equal(p.removals.rows.get(statusKey('received','Burn')).totals['Transferred in'],1);
 assert.equal(a.removals.rows.get(statusKey('received','Hex')).totals['Natural expiry'],1);
 assert.equal(a.removals.rows.get(statusKey('received','Delayed Poison')).totals['Natural resolution'],2);
 assert.equal(a.removals.rows.get(statusKey('other','Evasive')).totals.Spent,1);
 assert.equal(p.removals.rows.get(statusKey('other','Regenerate (2)')).totals.Converted,1);
 assert.equal(a.removals.byResult.losses.games,0);
 const csv=exportCSV(merged,'statusRemovals');assert.match(csv,/Removed by opponent/);assert.match(csv,/Opponent tokens removed/);assert.match(csv,/Removal-covered games/);
 const games=exportCSV(merged,'games');assert.match(games,/Removal telemetry JSON/);
 const m=merged.matches[0];merged.matches[0]=withGames(m,[{...m.games[0],telemetryExcluded:true}]);
 assert.equal(calculateStatistics(merged.matches).rows.get('ninja').removals.games,0);assert.deepEqual(validateBackup(merged).matches[0].revisions.at(-1).before.games[0].telemetryRemovals,removals);
});
test('new packet validates strict widths, attribution, coverage prerequisites and test-mode rejection',()=>{
 for(const rows of ['?',b.packDetailRows([[0,2,3,0,1,1,1]],7),b.packDetailRows([[0,1,0,0,1,1,1]],7),b.packDetailRows([[0,1,3,0,1,1,2]],7),b.packDetailRows([[0,1,3,0,1,1,1],[0,1,3,0,1,1,1]],7)])
  assert.throws(()=>b.validate({...packet,telemetryRemovals:{...removals,rows}},'result'),/Invalid|Incomplete/);
 const bad={...packet};delete bad.telemetryMechanics;assert.throws(()=>b.validate(bad,'result'),/requires detailed/);assert.throws(()=>b.validate({...packet,testUsed:true},'result'),/Test-mode/);
});
test('mobile profile distinguishes legacy and reason-specific coverage and opponent removal action source; global comparison uses new denominator',()=>{
 const data=construct(),events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null},c=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 const change=(statsField,value)=>events.change({target:{dataset:{statsField},value}});
 c.open('ninja');click('profile-tab','status');click('detail',statusKey('own','Smoke Bomb'));
 assert.match(c.render(),/Reason-specific removal telemetry: 1 covered games/);assert.match(c.render(),/Removed by opponent/);assert.match(c.render(),/Legacy combined removal counter/);
 c.open('pyromancer');click('profile-tab','status');click('direction','removed');assert.match(c.render(),/Smoke Bomb/);
 change('removalView','sources');assert.match(c.render(),/Buh, Bye!/);click('detail',statusKey('removed-source','Buh, Bye!'));assert.match(c.render(),/Opponent tokens removed/);assert.match(c.render(),/Smoke Bomb/);
 c.open('pyromancer');click('profile-tab','cards');click('detail',JSON.stringify(['card',7,'Buh, Bye!']));assert.match(c.render(),/Deliberate removals performed/);
 click('home');click('global-page','status');click('direction','removed');change('removalView','tokens');click('detail',statusKey('removed','Smoke Bomb'));change('mechanicMetric','Opponent tokens removed');assert.match(c.render(),/Reason-specific coverage/);assert.match(c.render(),/1 covered games/);assert.doesNotMatch(c.render(),/2 covered games/);
});

test('Wind Shear preserves both gains, identifies Transference and recovers historical damage without inventing prevention',()=>{
 const n=['Wind Shear','Flat prevention','Coverage: Wind Shear prevention v1'];
 const balances=[[1,0,0,2,2,2],[1,0,0,3,2,2],[1,0,0,4,2,2],[1,0,0,5,2,2],[1,0,0,6,1,1],[0,0,0,2,1,1],[0,0,0,4,1,1]];
 const used={...packet,resultId:'wind-new',heroes:['scarlet-witch','storm'],outcome:'scarlet-witch',starterId:'scarlet-witch',gameVersion:'0.53.124',
  telemetryDetail:{...packet.telemetryDetail,sources:['Transference!'],cards:b.packDetailRows([[0,1,1,1,0]],5)},
  telemetryRemovals:{v:1,names:['Wind Shear','Transference!'],rows:b.packDetailRows([[1,1,0,0,0,1,1],[1,0,4,0,1,1,1]],7)},
  telemetryMechanics:{v:1,names:n,rows:b.packDetailRows([...balances,[1,0,0,12,2,1],[0,0,0,13,2,1],[1,0,0,11,2,1],[1,0,0,22,2,1]],6)}};
 const old={...used,resultId:'wind-old',gameVersion:'0.53.123',telemetryMechanics:{v:1,names:n.slice(0,2),rows:b.packDetailRows([...balances,[1,5,0,12,2,1],[0,5,0,13,2,1],[1,5,1,11,2,1]],6)}};
 let data=empty();commitResult(data,storage,b.read(new URL(b.url(old,'result')).hash,'result'));
 const events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null},ctl=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 const change=(statsField,value)=>events.change({target:{dataset:{statsField},value}});
 ctl.open('storm');click('profile-tab','status');assert.match(ctl.render(),/2 gained · 1 spent · 1 transferred out/);
 click('detail',statusKey('own','Wind Shear'));assert.match(ctl.render(),/Damage, healing &amp; prevention/);assert.match(ctl.render(),/Damage dealt/);assert.match(ctl.render(),/Transference! \(by opponent\)/);assert.match(ctl.render(),/Wind Shear prevention telemetry: 0 covered games/);assert.doesNotMatch(ctl.render(),/>Damage prevented</);
 commitResult(data,storage,b.read(new URL(b.url(used,'result')).hash,'result'));
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));
 const stats=calculateStatistics(restored.matches),storm=stats.rows.get('storm'),witch=stats.rows.get('scarlet-witch'),w=storm.mechanics.statusRows.get(statusKey('own','Wind Shear'));
 assert.equal(w.totals['Observed increase'],4);assert.equal(w.totals['Confirmed spends'],2);assert.equal(w.totals['Damage dealt'],4);assert.equal(w.totals['Damage prevented'],2);assert.equal(w.metricGames['Damage prevented'],1);
 assert.equal(storm.mechanics.windShearPrevention.games,1);assert.equal(storm.mechanics.windShearPrevention.turns,3);assert.equal(storm.mechanics.games,2);
 assert.equal(storm.mechanics.rows.has(JSON.stringify(['Mixed / unclassified','Wind Shear'])),false);
 assert.equal(storm.mechanics.rows.get(JSON.stringify(['Mixed / unclassified','Flat prevention'])).totals['Damage prevented'],2);
 assert.equal(storm.removals.rows.get(statusKey('own','Wind Shear')).totals['Transferred out'],2);
 assert.equal(witch.mechanics.statusRows.get(statusKey('other','Wind Shear')).totals['Observed increase'],2);
 assert.equal(witch.mechanics.statusRows.get(statusKey('received','Wind Shear')).totals['Damage received'],4);
 assert.equal(witch.removals.rows.get(statusKey('other','Wind Shear')).totals['Transferred in'],2);
 const trans=witch.removals.sourceRows.get(statusKey('removed-source','Transference!'));
 assert.equal(trans.totals['Opponent tokens transferred'],2);assert.equal(trans.totals['Opponent tokens removed'],undefined);
 assert.match(exportCSV(restored,'statusEffects'),/storm,Storm,combined,1,3,Own effects,Wind Shear,1,Damage prevented,2,1,2/);
 assert.match(exportCSV(restored,'statusRemovals'),/Opponent tokens transferred/);assert.match(exportCSV(restored,'games'),/Mixed|Flat prevention/);
 data=restored;ctl.open('storm');click('profile-tab','status');click('detail',statusKey('own','Wind Shear'));assert.match(ctl.render(),/Wind Shear prevention telemetry: 1 covered games/);assert.match(ctl.render(),/Damage prevented/);
 ctl.open('scarlet-witch');click('profile-tab','status');click('direction','other');assert.match(ctl.render(),/2 gained · 2 transferred in/);
 click('direction','removed');change('removalView','sources');click('detail',statusKey('removed-source','Transference!'));assert.match(ctl.render(),/Opponent tokens transferred/);
 ctl.open('scarlet-witch');click('profile-tab','cards');click('detail',JSON.stringify(['card',1,'Transference!']));assert.match(ctl.render(),/Transfers performed/);
 click('home');click('global-page','status');click('direction','own');click('detail',statusKey('own','Wind Shear'));change('mechanicMetric','Damage prevented');assert.match(ctl.render(),/1 covered games/);
});
