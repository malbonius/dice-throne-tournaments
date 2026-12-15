import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {newMatch,blankGame,withGames} from '../src/matches.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {statsController} from '../src/statistics-ui.js';
import {mechanicPerformanceRows,mechanicPerformanceKey,mechanicResult,rowKey} from '../src/mechanic-statistics.js';
import {sameRecords} from '../src/storage.js';
const b=globalThis.DTBridge,storage={getItem:()=>null};
function controller(data){
 const events={},root={addEventListener:(k,f)=>events[k]=f,querySelector:()=>null},ctl=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change=(statsField,value)=>events.change({target:{dataset:{statsField,value},value}});
 return {ctl,click,change,html:()=>ctl.render(),search:value=>events.input({target:{dataset:{statsSearch:'browse'},value,selectionStart:value.length}})};
}
test('character opponents sort by all six columns in both directions, with stable ties and independent opponent selection',()=>{
 const data=empty(),hero='barbarian';
 const records={monk:['w','w','w'],ninja:['w','l','l','l'],paladin:['w','w','l','l','d']};
 for(const [opponent,results] of Object.entries(records))for(const result of results){
  const outcome=result==='w'?hero:result==='l'?opponent:'draw';
  data.matches.push(withGames(newMatch({entrantIds:[hero,opponent],allowDraw:true}),[{...blankGame(),outcome,playedAt:'2026-12-15T06:00:00Z'}]));
 }
 const {ctl,click,change,html}=controller(data);ctl.open(hero);click('profile-tab','matchups');
 const ordered=()=>[...html().matchAll(/<th scope="row"><button data-stats-action="hero" data-id="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(ordered(),['monk','ninja','paladin']);
 const ranks={played:['paladin','ninja','monk'],wins:['monk','paladin','ninja'],losses:['ninja','paladin','monk'],draws:['paladin','monk','ninja'],winRate:['monk','paladin','ninja']};
 for(const [key,expected] of Object.entries(ranks)){change('headSort',key);assert.deepEqual(ordered(),expected,key);change('headOrder','asc');assert.deepEqual(ordered(),key==='draws'?['monk','ninja','paladin']:[...expected].reverse(),key+' ascending');}
 change('headSort','name');change('headOrder','desc');assert.deepEqual(ordered(),['paladin','ninja','monk']);
 change('headOpponent','ninja');assert.deepEqual(ordered(),['ninja']);click('head-reset','');assert.deepEqual(ordered(),['paladin','ninja','monk']);
 change('headSort','wins');assert.match(html(),/data-stats-field="headOpponent"><option value="" selected>All opponents<\/option><option value="monk"/);
});
const player=()=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),turnsTaken:3,lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const base={v:1,type:'result',resultId:'mechanic-performance-a',link:null,heroes:['rogue','storm'],outcome:'rogue',starterId:'rogue',playedAt:'2026-12-15T07:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:6,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.134',telemetry:{v:1,players:[player(),player()],maxDeficit:[0,0],timeline:[[0,50,50],[6,10,0]],truncated:false},telemetryDetail:{v:1,sources:[],dice:'',damage:'',components:'',cards:'',cp:''}};
const packet=(names,rows)=>({v:1,names,rows:b.packDetailRows(rows,6)});
function mechanicsFixture(){
 const data=empty();
 const first={...base,telemetryMechanics:packet(['Skyward','Same-name mechanic','Stock only','Recorded roll','Coverage: token outcome audit v1','Poison'],[[0,1,0,12,6,1],[0,1,1,12,4,1],[1,1,1,12,8,1],[0,1,2,0,1,1],[0,1,3,7,4,4],[0,1,3,8,3,3],[0,0,5,12,12,1],[1,1,1,21,3,1]])};
 commitResult(data,storage,first);
 const second={...base,resultId:'mechanic-performance-b',outcome:'storm',health:[0,9],telemetryMechanics:packet(['Skyward','Same-name mechanic','Recorded roll'],[[0,1,0,12,20,1],[0,1,1,10,2,1],[0,1,2,7,2,2],[0,1,2,8,1,1]])};
 commitResult(data,storage,second);
 const older={...base,resultId:'mechanic-performance-legacy',gameVersion:'0.53.114'};delete older.telemetryDetail;commitResult(data,storage,older);
 return data;
}
test('global mechanic rankings scope same-named entries by hero, use correct covered-game and audited denominators, and exclude unrelated stock/status rows',()=>{
 const data=mechanicsFixture(),stats=calculateStatistics(data.matches),entries=[...stats.rows.values()].map(r=>({r,out:mechanicResult(r.mechanics,'combined')}));
 const ranked=mechanicPerformanceRows(entries,'Damage dealt','game');
 assert.deepEqual(ranked.map(r=>[r.id,r.name,r.value,r.coverage.games,r.metricGames]),[['rogue','Skyward',6,1,1],['storm','Same-name mechanic',4,2,1],['rogue','Same-name mechanic',2,2,1]]);
 assert.notEqual(ranked[1].key,ranked[2].key);
 assert.deepEqual(mechanicPerformanceRows(entries,'Damage dealt','game',{minimum:2}).map(r=>r.id),['storm','rogue']);
 const total=mechanicPerformanceRows(entries,'Damage dealt','total');assert.equal(total[0].amount,26);assert.equal(total[0].coverage.games,2);assert.equal(total[0].metricGames,2);
 assert.equal(mechanicPerformanceRows(entries,'Damage dealt','turn')[0].value,2);
 const rate=mechanicPerformanceRows(entries,'Roll success rate','game');assert.equal(rate[0].value,100*4/6);assert.equal(rate[0].attempts,6);assert.deepEqual(mechanicPerformanceRows(entries,'Roll success rate','game',{minRolls:10}),[]);
 assert.ok(sameRecords(data,validateBackup(JSON.parse(JSON.stringify(data)))));
});
test('global mechanic UI ranks outcomes, keeps nominal values separate, navigates exact hero details and retains character resources',()=>{
 const data=mechanicsFixture(),u=controller(data);u.click('home');u.click('global-page','mechanics');
 assert.match(u.html(),/Hero mechanics · performance/);assert.match(u.html(),/Settled damage dealt/);assert.match(u.html(),/Skyward/);assert.doesNotMatch(u.html(),/>Stock only</);assert.doesNotMatch(u.html(),/>Poison</);
 const ranked=()=>[...u.html().matchAll(/class="stats-list-row stats-ability-row" data-stats-action="detail" data-id="([^"]+)"/g)].map(m=>JSON.parse(m[1].replaceAll('&quot;','"')));
 assert.deepEqual(ranked().map(x=>x[0]),['rogue','storm','rogue']);
 u.change('heroMechanicMetric','Health restored');assert.equal(ranked().length,1);assert.equal(ranked()[0][0],'rogue');assert.match(u.html(),/1 game with recorded measure/);
 u.change('heroMechanicCategory','nominal');assert.match(u.html(),/Nominal damage bonuses/);assert.equal(ranked().length,1);assert.equal(ranked()[0][0],'storm');
 u.click('detail',mechanicPerformanceKey('storm',rowKey('Hero mechanic','Same-name mechanic')));assert.match(u.html(),/Hero mechanics · Same-name mechanic/);assert.match(u.html(),/Storm/);u.click('back');assert.equal(ranked().length,1);
 u.change('heroMechanicCategory','activity');u.change('heroMechanicMetric','Roll success rate');assert.match(u.html(),/66\.7%/);u.change('heroMechanicMinRolls','10');assert.match(u.html(),/No mechanics meet/);
 u.ctl.open('rogue');u.click('profile-tab','mechanics');assert.match(u.html(),/Stock only/);u.click('detail',rowKey('Hero mechanic','Stock only'));assert.match(u.html(),/Hero mechanics · Stock only/);
});

test('mechanic comparison shows ten rows, paginates, searches the hero name, and respects selected character sets/results',()=>{
 const data=mechanicsFixture(),names=Array.from({length:12},(_,i)=>'Mechanic '+String(i+1).padStart(2,'0')),rows=names.map((_,i)=>[0,1,i,12,i+1,1]);
 commitResult(data,storage,{...base,heroes:['barbarian','monk'],outcome:'barbarian',starterId:'barbarian',resultId:'mechanic-pagination',telemetryMechanics:packet(names,rows)});
 const u=controller(data);u.click('home');u.click('global-page','mechanics');u.change('measureUnit','total');
 const count=()=>[...u.html().matchAll(/class="stats-list-row stats-ability-row"/g)].length;
 assert.equal(count(),10);assert.match(u.html(),/Show 5 more/);u.click('more','');assert.equal(count(),15);
 u.search('Barbarian');assert.equal(count(),10);assert.match(u.html(),/12 mechanics · showing 10/);
 u.search('');u.change('mechanicSet','s1');assert.equal(count(),10);assert.match(u.html(),/12 mechanics · showing 10/);
 u.change('mechanicResult','losses');assert.equal(count(),0);assert.match(u.html(),/No comparable recorded mechanic outcomes or activity/);
});
