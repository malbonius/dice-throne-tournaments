import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {newMatch,blankGame,withGames} from '../src/matches.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {statsController} from '../src/statistics-ui.js';
import {exportCSV} from '../src/csv.js';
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

function matchupFixture(){
 const data=empty(),ids=['rogue','storm'];
 const game=(day,fields={})=>({...blankGame(),outcome:'rogue',playedAt:`2026-12-${day}T12:00:00Z`,...fields});
 const telemetry=(players)=>({...base.telemetry,players:players.map(fields=>({...player(),...fields}))});
 const detailed=game('10',{
  telemetry:telemetry([{primaryDealt:30,prevented:8,hpLost:20,hpGained:4},{primaryDealt:10,prevented:2,hpLost:50}]),
  telemetryDetail:{...base.telemetryDetail,sources:['Attack','Return','Unknown','Steal'],damage:b.packDetailRows([
   [1,0,0,0,34,30,30,1],[1,0,1,1,4,4,4,1],[0,1,0,0,10,10,10,1],[1,2,2,2,12,12,12,1],[1,0,4,3,3,3,3,1]
  ],8)},
  telemetryMechanics:packet(['Poison','Hex','Targeted'],[[0,0,0,16,3,2],[1,0,1,16,1,1],[0,0,2,2,6,6]]),
  telemetryRemovals:{v:1,names:['Hex','Poison','Shame','Cleanse','Buh, Bye!','Natural','Transference'],rows:b.packDetailRows([
   [0,0,3,0,3,2,1],[1,0,3,1,4,1,1],[0,1,3,2,4,1,1],[1,2,2,1,5,1,1],[1,0,4,1,6,1,1]
  ],7)}
 });
 const excluded={...detailed,playedAt:'2026-12-11T12:00:00Z',telemetryExcluded:true};
 const legacy=game('12',{telemetry:telemetry([{primaryDealt:28,prevented:6},{primaryDealt:20}])});
 data.matches.push(
  withGames(newMatch({entrantIds:ids,bestOf:3,rated:true}),[detailed,excluded]),
  withGames(newMatch({entrantIds:[...ids].reverse(),bestOf:3,rated:false}),[legacy,game('13')]),
  withGames(newMatch({entrantIds:ids,bestOf:3}),[detailed]),
  withGames(newMatch({entrantIds:['rogue','monk']}),[detailed]),
  withGames(newMatch({entrantIds:['rogue','paladin']}),[game('13')])
 );
 return validateBackup(data);
}

test('pair performance uses individual games with per-metric coverage and keeps actor and holder distinct',()=>{
 const data=matchupFixture();
 const opponents=filters=>calculateStatistics(data.matches,filters).rows;
 const rows=opponents({}),rogue=rows.get('rogue').byOpponentGames.get('storm'),storm=rows.get('storm').byOpponentGames.get('rogue');
 assert.equal(rogue.games.played,4);
 assert.deepEqual(rogue.combat.opponentDealt,{sum:34,count:1});
 assert.deepEqual(storm.combat.opponentDealt,{sum:10,count:1});
 assert.deepEqual(rogue.combat.primaryDealt,{sum:50,count:2});
 assert.deepEqual(storm.combat.primaryDealt,{sum:38,count:2});
 assert.deepEqual(rogue.combat.prevented,{sum:8,count:2});
 assert.deepEqual(storm.combat.hpGained,{sum:0,count:2});
 assert.deepEqual(rogue.inflictions,{games:1,tokens:new Map([['Poison',3]])});
 assert.deepEqual(storm.inflictions,{games:1,tokens:new Map([['Hex',1]])});
 assert.deepEqual(rogue.removals,{games:1,own:new Map([['Hex',2]]),opponent:new Map([['Poison',1]])});
 assert.deepEqual(storm.removals,{games:1,own:new Map(),opponent:new Map([['Shame',1]])});
 const casual=opponents({rating:'casual'}).get('rogue').byOpponentGames.get('storm');
 assert.deepEqual(casual.combat.primaryDealt,{sum:20,count:1});
 assert.equal(casual.combat.opponentDealt,undefined);
 assert.equal(casual.inflictions,undefined);
 assert.equal(casual.removals,undefined);
});

test('matrix opens the exact record and links to game performance in character match-ups and comparison',()=>{
 const u=controller(matchupFixture());
 u.click('global-page','matrix');u.click('pair','rogue|storm');
 assert.match(u.html(),/Rogue vs Storm: 2 wins, 0 losses, 0 draws/);
 assert.doesNotMatch(u.html(),/class="stats-matchup-performance"/);
 assert.match(u.html(),/data-stats-action="pair-profile" data-id="rogue\|storm"/);
 u.click('pair-profile','rogue|storm');
 assert.match(u.html(),/X-Men · Match-ups/);
 assert.match(u.html(),/<option value="storm" selected>Storm<\/option>/);
 assert.match(u.html(),/Rogue vs Storm · game performance/);
 assert.match(u.html(),/Attributed damage dealt<\/th><td>34\.0<small>n=1<\/small><\/td><td>10\.0/);
 assert.match(u.html(),/Primary damage dealt<\/th><td>25\.0<small>n=2<\/small><\/td><td>19\.0/);
 assert.match(u.html(),/Known status stacks inflicted<\/th><td>3\.0<small>3 total · n=1/);
 assert.match(u.html(),/Own status stacks removed<\/th><td>2\.0<small>2 total · n=1<\/small><\/td><td>0\.0/);
 assert.match(u.html(),/Breakdown by status · totals/);
 u.click('back');assert.match(u.html(),/Rogue vs Storm: 2 wins/);assert.doesNotMatch(u.html(),/class="stats-matchup-performance"/);
 u.ctl.open('storm');u.click('profile-tab','matchups');u.change('headOpponent','rogue');
 assert.match(u.html(),/Storm vs Rogue · game performance/);
 assert.match(u.html(),/Primary damage dealt<\/th><td>19\.0<small>n=2<\/small><\/td><td>25\.0/);
 u.ctl.open('rogue');u.click('profile-tab','matchups');u.change('headOpponent','paladin');
 assert.match(u.html(),/No combat or status tracking is available/);
 assert.match(u.html(),/data-id="paladin"[^>]*>.*Paladin<\/button><\/th><td>1<\/td><td>1<\/td>/);
 assert.doesNotMatch(u.html(),/Known status stacks inflicted|Damage prevented/);
 u.change('rating','casual');u.change('headOpponent','storm');
 assert.match(u.html(),/Primary damage dealt<\/th><td>20\.0<small>n=1<\/small><\/td><td>28\.0/);
 assert.doesNotMatch(u.html(),/Attributed damage dealt<\/th>|Status activity/);
 u.click('global-page','compare');u.change('compare0','rogue');u.change('compare1','storm');
 u.change('compareGroup','matchups');
 assert.match(u.html(),/Rogue vs Storm · game performance/);
 assert.equal((u.html().match(/class="stats-comparison-card"/g)??[]).length,2);
 assert.match(u.html(),/<dt>Primary damage dealt<\/dt><dd>20\.0 \(n=1\)<\/dd>/);
 assert.match(u.html(),/<dt>Primary damage dealt<\/dt><dd>28\.0 \(n=1\)<\/dd>/);
 assert.doesNotMatch(u.html(),/Primary damage dealt<\/th>/);
 assert.doesNotMatch(u.html(),/data-stats-field="comparePair"/);
 u.change('compare2','paladin');u.change('comparePair','rogue|paladin');
 assert.match(u.html(),/data-stats-field="comparePair"/);
 assert.match(u.html(),/Rogue vs Paladin · game performance/);
 assert.match(u.html(),/No completed games between these characters/);
 u.change('rating','all');assert.match(u.html(),/No combat or status tracking is available/);
 u.change('compare0','storm');u.change('compare2','');
 assert.match(u.html(),/Choose two distinct characters/);
});

test('matrix initiative distinguishes a gap, a single observed position and missing starters',()=>{
 const data=empty(),hero='rogue';
 function record(opponent,starterId,outcome){
  data.matches.push(withGames(newMatch({entrantIds:[hero,opponent],allowDraw:true}),[
   {...blankGame(starterId),outcome,playedAt:'2026-12-15T12:00:00Z'}
  ]));
 }
 record('storm',hero,hero);
 record('storm','storm','draw');
 record('storm',null,hero);
 record('monk',hero,'monk');
 record('paladin',null,hero);
 record('thor',hero,hero);
 record('thor','thor',hero);
 const u=controller(data);u.click('global-page','matrix');u.change('matrixMetric','initiative');
 const cell=(a,b)=>u.html().match(new RegExp(`data-id="${a}\\|${b}" aria-label="[^"]+">([^<]+)<small>([^<]+)<`))?.slice(1);
 assert.deepEqual(cell(hero,'storm'),['+100.0 pp','n=2']);
 assert.deepEqual(cell('storm',hero),['0.0 pp','n=2']);
 assert.deepEqual(cell(hero,'monk'),['0.0%','Starts first · n=1']);
 assert.deepEqual(cell('monk',hero),['100.0%','Starts second · n=1']);
 assert.deepEqual(cell(hero,'paladin'),['—','Starter unknown · n=0']);
 assert.deepEqual(cell(hero,'thor'),['0.0 pp','n=2']);
 u.click('pair','rogue|storm');
 assert.match(u.html(),/First − second win rate: \+100\.0 pp\. 2 of 3 games have a recorded starter/);
 assert.match(u.html(),/Starts second<\/th><td>1<\/td><td>0<\/td><td>0<\/td><td>1<\/td><td>0\.0%/);
 assert.doesNotMatch(u.html(),/class="stats-matchup-performance"/);
 const [,row]=exportCSV(data,'matchups',{heroIds:[hero],opponentIds:['storm']}).trim().split('\r\n');
 assert.deepEqual(row.split(',').slice(-5),['1','100','1','0','1']);
});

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

test('comparison switches to covered own turns for summary, event and status rates',()=>{
 const data=matchupFixture();
 const legacy=data.matches[1].games[0];
 legacy.telemetry.players[0].turnsTaken=4;
 legacy.telemetry.players[1].turnsTaken=5;
 const rows=calculateStatistics(data.matches).rows,rogue=rows.get('rogue').byOpponentGames.get('storm');
 assert.deepEqual(rogue.turnRates.primaryDealt,{sum:50,count:8});
 assert.deepEqual(rogue.turnRates.opponentDealt,{sum:34,count:3});
 assert.deepEqual(rogue.turnRates.inflicted,{sum:3,count:3});
 assert.deepEqual(rogue.turnRates.ownRemoved,{sum:2,count:3});
 const u=controller(data);
 u.click('global-page','compare');u.change('compare0','rogue');u.change('compare1','storm');
 u.change('compareGroup','matchups');u.change('compareUnit','turn');
 assert.match(u.html(),/Primary damage dealt<\/dt><dd>6\.25 \(8 own turns\)/);
 assert.match(u.html(),/Attributed damage dealt<\/dt><dd>11\.33 \(3 own turns\)/);
 assert.match(u.html(),/Known status stacks inflicted<\/dt><dd>1\.00 \(3 total · 3 own turns\)/);
 u.change('compareGroup','combat');
 assert.match(u.html(),/Lowest health \(per game\)/);
 assert.match(u.html(),/Attributed damage dealt<\/dt><dd>11\.33 \(6 own turns\)/);
 u.change('compareUnit','game');
 assert.match(u.html(),/Attributed damage dealt\/game<\/dt><dd>34\.0 \(n=2\)/);
 u.change('compareGroup','performance');
 assert.doesNotMatch(u.html(),/data-stats-field="compareUnit"/);
 legacy.telemetry.players[1].turnsTaken=0;
 const known=calculateStatistics(data.matches).rows.get('rogue').byOpponentGames.get('storm');
 assert.deepEqual(known.turnRates.primaryDealt,{sum:30,count:3});
 assert.deepEqual(known.combat.primaryDealt,{sum:50,count:2});
});
