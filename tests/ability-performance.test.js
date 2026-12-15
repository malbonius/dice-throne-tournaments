import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {performanceRows,performanceMetrics,rankAbilities,metricSamples,isUltimate} from '../src/ability-statistics.js';
import {statsController} from '../src/statistics-ui.js';
import {defenceKey} from '../src/defence-statistics.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {prepareDriveRestore,syncPlan} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
import {withGames} from '../src/matches.js';
import {exportCSV} from '../src/csv.js';
const b=globalThis.DTBridge,player=(abilities=[],turnsTaken=4)=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),turnsTaken,lowestHp:0,abilities,activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const base={v:1,type:'result',resultId:'ability-performance',link:null,heroes:['paladin','barbarian'],outcome:'paladin',starterId:'paladin',playedAt:'2026-12-15T08:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:8,minutes:15,ultimates:[1,0],testUsed:false,promo:true,gameVersion:'0.53.134',telemetry:{v:1,players:[player([['Holy Attack',3,2,1],['Holy Light',1,1,0],['Resolute Faith!',1,1,0]]),player([['Holy Attack',2,2,0]])],maxDeficit:[0,0],timeline:[[0,50,50],[8,10,0]],truncated:false}};
const storage={getItem:()=>null};
const detail=(sources,rows)=>({v:1,sources,dice:'',damage:b.packDetailRows(rows,8),components:'',cards:'',cp:''});
const mechanics=(names,rows)=>({v:1,names,rows:b.packDetailRows(rows,6)});
const fresh={...base,telemetryDetail:detail(['Holy Attack II','Resolute Faith!','Holy Attack'],[[1,0,0,0,16,10,10,2],[1,0,0,1,10,10,10,1],[0,1,0,2,10,8,8,2]]),telemetryMechanics:mechanics(['Holy Attack II','Holy Light','Coverage: direct offensive CP v1'],[[0,3,0,12,10,2],[0,3,1,10,3,1],[0,3,1,18,2,1]])};
function fixture(){
 const data=empty();commitResult(data,storage,fresh);
 const older={...base,resultId:'ability-summary-only',gameVersion:'0.53.116',telemetry:{...base.telemetry,players:[player([['Holy Attack',5,4,1]]),player()]}};
 commitResult(data,storage,older);
 // Shared upgrade name cannot be split between both straight variants.
 const ambiguous={...base,resultId:'ability-ambiguous',outcome:'barbarian',health:[0,8],telemetry:{...base.telemetry,players:[player([['Holy Attack',1,1,0],['Holy Attack (large straight)',1,1,0]]),player()]},telemetryDetail:detail(['Holy Attack II'],[[1,0,0,0,13,11,11,2]]),telemetryMechanics:mechanics(['Holy Attack II'],[[0,3,0,12,11,2]])};
 commitResult(data,storage,ambiguous);
 return data;
}
test('offensive ranking joins only matching outcome coverage, excludes ambiguous upgrades and separates Ultimate and character identities',()=>{
 const data=fixture(),stats=calculateStatistics(data.matches),p=stats.rows.get('paladin'),q=stats.rows.get('barbarian');
 const rows=performanceRows(p,{},'offensive'),attack=rows.find(r=>r.name==='Holy Attack'),heal=rows.find(r=>r.name==='Holy Light');
 assert.equal(attack.activated,7);assert.equal(attack.declared,9);assert.equal(attack.outcomes['Damage dealt'].amount,10);assert.equal(attack.outcomes['Damage dealt'].activations,2);
 assert.equal(performanceMetrics.offensive.damage.value(attack),5);
 assert.equal(performanceMetrics.offensive.perTurn.value(attack),7/12);
 assert.equal(performanceMetrics.offensive.success.value(attack),700/9);
 assert.equal(performanceMetrics.offensive.damage.value(heal),0);assert.equal(performanceMetrics.offensive.heal.value(heal),3);assert.equal(performanceMetrics.offensive.cp.value(heal),2);
 assert.equal(performanceMetrics.offensive.damage.value(rows.find(x=>x.name==='Holy Attack (large straight)')),null);
 const opponent=performanceRows(q,{},'offensive').find(r=>r.name==='Holy Attack');assert.equal(performanceMetrics.offensive.damage.value(opponent),4);
 const ranked=rankAbilities([...rows,opponent],'offensive','damage',2);assert.deepEqual(ranked.map(r=>[r.hero,r.name,r.value]),[['paladin','Holy Attack',5],['barbarian','Holy Attack',4]]);
 assert.ok(!rankAbilities(rows,'offensive','damage',5).length);
 const ultimate=performanceRows(p,{},'ultimate');assert.equal(ultimate.length,1);assert.equal(ultimate[0].name,'Resolute Faith!');assert.equal(performanceMetrics.ultimate.gameRate.value(ultimate[0]),100/3);assert.equal(performanceMetrics.ultimate.perGame.value(ultimate[0]),1/3);
 assert.ok(isUltimate('cursed-pirate','Cursed Touch!'));assert.ok(!isUltimate('barbarian','Cursed Touch!'));
 assert.equal(performanceRows(p,{mechanicResult:'losses'},'offensive').find(r=>r.name==='Holy Attack').outcomes['Damage dealt'].activations,0);
});
test('defence prevention frequency uses newly covered settled samples, form identity, backup/Drive/CSV and exclusion',()=>{
 const data=fixture(),defences={v:1,names:['Thick Hide','Thick Skin'],rows:b.packDetailRows([[0,1,0,2,2,2,2,1,0,0,0,0,0,0,0,0,0,1],[0,2,0,3,3,2,8,6,4,0,0,0,0,0,0,0,0,0],[1,0,1,2,2,2,0,0,0,4,0,0,0,0,0,0,0,1]],18)};
 const tracked={...fresh,heroes:['druid','barbarian'],outcome:'druid',starterId:'druid',resultId:'frequency-new',telemetryDefences:defences,telemetryDefenceFrequency:{v:1,rows:b.packDetailRows([[0,2,0,1]],4)}};
 commitResult(data,storage,b.read(new URL(b.url(tracked,'result')).hash,'result'));
 const legacy={...tracked,resultId:'frequency-old',gameVersion:'0.53.133'};delete legacy.telemetryDefenceFrequency;commitResult(data,storage,legacy);
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');assert.ok(sameRecords(data,prepareBackupMerge(empty(),restored).merged));
 const rows=performanceRows(calculateStatistics(restored.matches).rows.get('druid'),{},'defensive'),bear=rows.find(r=>r.form===2),druid=rows.find(r=>r.form===1);
 assert.equal(bear.values[2],4);assert.equal(bear.preventionSample,2);assert.equal(bear.preventionSuccess,1);assert.equal(performanceMetrics.defensive.preventionFrequency.value(bear),50);assert.equal(performanceMetrics.defensive.preventionFrequency.value(druid),0);
 assert.match(exportCSV(data,'games'),/Defence prevention frequency JSON/);assert.match(exportCSV(data,'defensiveAbilities'),/Defences with prevention \(%\)/);
 assert.throws(()=>b.validate({...tracked,telemetryDefenceFrequency:{v:1,rows:b.packDetailRows([[0,2,0,3]],4)}},'result'),/frequency/i);
 const m=restored.matches.find(m=>m.games[0].bridgeResultId==='frequency-new');restored.matches[restored.matches.indexOf(m)]=withGames(m,[{...m.games[0],telemetryExcluded:true}]);const old=performanceRows(calculateStatistics(restored.matches).rows.get('druid'),{},'defensive');assert.equal(performanceMetrics.defensive.preventionFrequency.value(old.find(r=>r.form===2)),null);
});
test('global and profile leaders are metric-driven, searchable, filterable and drill into the correct ability',()=>{
 const data=fixture(),events={},root={addEventListener:(k,f)=>events[k]=f,querySelector:()=>null},ctl=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change=(statsField,value)=>events.change({target:{dataset:{statsField,value},value}}),html=()=>ctl.render();
 click('home');click('global-page','abilities');assert.match(html(),/Ability performance/);assert.match(html(),/Primary damage per activation/);assert.match(html(),/Paladin/);assert.match(html(),/Barbarian/);assert.doesNotMatch(html(),/Resolute Faith!/);
 change('abilityMin','5');assert.match(html(),/No abilities meet/);
 change('abilityMin','1');click('detail',JSON.stringify(['paladin','offensive','Holy Attack']));assert.match(html(),/Effectiveness per activation/);assert.match(html(),/2 activations · 1 covered game/);click('back');
 change('abilityCategory','ultimate');assert.match(html(),/Resolute Faith!/);assert.doesNotMatch(html(),/>Holy Attack</);
 ctl.open('paladin');click('profile-tab','abilities');change('abilityOffensiveMetric','heal');assert.match(html(),/Attributed healing per activation/);assert.match(html(),/Holy Light/);assert.doesNotMatch(html(),/>Barbarian</);
 change('abilityOffensiveMetric','success');assert.match(html(),/Activation success rate/);click('detail','Holy Light');assert.match(html(),/Effectiveness per activation/);click('back');
 click('profile-tab','ultimates');assert.match(html(),/Resolute Faith!/);assert.doesNotMatch(html(),/>Holy Attack</);assert.doesNotMatch(html(),/NaN|Infinity/);
});
