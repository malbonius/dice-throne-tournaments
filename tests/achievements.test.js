import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {blankGame,newMatch,withGames} from '../src/matches.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {calculateAchievements} from '../src/achievements.js';
import {statsController} from '../src/statistics-ui.js';
import {achievementsView} from '../src/statistics-pages.js';

const hero='barbarian';
const holder=(records,key,id=hero)=>records.get(key)?.holders.get(id);
const bridge=globalThis.DTBridge;
const player=(drawn=0,cpGained=0)=>({
 ...Object.fromEntries(bridge.telemetryFields.map(key=>[key,0])),drawn,cpGained,
 lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]
});
const summary=(drawn,cp)=>({v:1,players:[player(drawn,cp),player()],maxDeficit:[0,0],timeline:[[0,50,50]],truncated:false});
const peaks={v:1,players:[
 {turnDamage:[18,3],prevention:[7,4],returned:[4,2]},
 {turnDamage:[11,2],prevention:[0,0],returned:[1,3]}
]};
const withHealing={v:1,players:[
 {...peaks.players[0],healing:5,turnHealing:[4,3]},
 {...peaks.players[1],healing:0,turnHealing:[0,0]}
]};
const game=(outcome,day,fields={})=>({...blankGame(),outcome,playedAt:`2026-12-${String(day).padStart(2,'0')}T12:00:00Z`,...fields});
function add(data,opponent,games,bestOf=1,rated=true){
 const m=withGames(newMatch({entrantIds:[hero,opponent],allowDraw:true,bestOf,rated}),games);
 data.matches.push(m);
 return m;
}

test('career records honour filters, completed series and best/worst match-up tie-breaks',()=>{
 const data=empty();
 add(data,'monk',[game(hero,10,{health:[25,0],turns:5})]);
 add(data,'monk',[game('monk',11,{health:[2,15],turns:4})]);
 add(data,'moon-elf',[game('moon-elf',12,{health:[0,35],turns:10})]);
 add(data,'moon-elf',[game('draw',13,{health:[0,0],turns:8})]);
 add(data,'ninja',[game(hero,14,{health:[34,0],turns:6})]);
 const series=add(data,'ninja',[game(hero,15,{health:[30,0],turns:4,telemetry:summary(6,7),telemetryAchievementPeaks:peaks}),
  game(hero,16,{health:[0,0],turns:9,telemetry:summary(8,9)})],3);
 add(data,'moon-elf',[game(hero,17,{health:[41,0],turns:18,telemetry:summary(99,99)})],3);
 add(data,'monk',[game('monk',18,{health:[0,16],turns:3,telemetry:summary(99,99),telemetryAchievementPeaks:peaks,telemetryExcluded:true})],1,false);
 const stats=calculateStatistics(validateBackup(data).matches);
 const records=calculateAchievements(stats,hero);
 const value=key=>records.get(key)?.value;
 assert.deepEqual(['wins','losses','unbeaten','winless'].map(value),[2,2,3,3]);
 assert.deepEqual(['winningHealth','losingHealth','fastestWin','fastestLoss','longestMatch','shortestMatch'].map(value),[34,35,4,3,13,3]);
 assert.equal(holder(records,'losingHealth').opponentId,'moon-elf');
 assert.deepEqual(['drawn','cpGained','turnDamage','prevention','returned'].map(value),[14,16,18,7,4]);
 assert.equal(holder(records,'turnDamage').matchId,series.id);
 assert.equal(holder(records,'turnDamage').turn,3);
 assert.equal(holder(records,'turnDamage').gameNumber,1);
 assert.deepEqual([...records.get('bestOpponent').holders.keys()],['barbarian:ninja']);
 const rated=calculateAchievements(calculateStatistics(data.matches,{rating:'rated'}),hero);
 assert.deepEqual([...rated.get('worstOpponent').holders.keys()],['barbarian:moon-elf']);
 assert.equal(rated.get('fastestLoss').value,4);
 const global=calculateAchievements(stats);
 assert.deepEqual([...global.get('winningHealth').holders.keys()],['moon-elf']);
 assert.equal(global.get('winningHealth').value,35);
 assert.equal(global.get('bestOpponent').value,2);
 assert.equal(global.has('losingHealth'),false);
 assert.equal(global.has('worstOpponent'),false);
 assert.equal(global.get('fastestWin').value,3);
 assert.equal(global.has('fastestLoss'),false);
 assert.equal(records.has('winningMargin'),false);
});

test('healing and status records combine tracked games and omit missing, excluded and zero totals',()=>{
 const data=empty();
 const names=['Poison','Cleanse','Evasive','Fortitude','Health steal','Resurrect','Blind','Chi'];
 const mechanics=(first,second)=>({
  v:1,names,rows:bridge.packDetailRows([
   [0,0,0,16,2,1],              // Two confirmed Poison inflictions.
   [1,0,0,4,2,1],               // The same stacks on the recipient.
   [0,0,1,4,first,1],[0,0,1,2,first,1], // Same Cleanse from two measurements.
   [0,0,2,2,1,1],[1,0,2,16,1,1], // An opposing grant on the holder.
   [0,3,3,10,second,1],[0,6,4,10,9,1],[0,1,5,10,5,1],
   [0,0,6,4,1,1],               // An adverse effect from an unspecified source.
   [1,0,7,2,2,1],[1,0,7,0,2,1]  // Direct Chi gain and starting stock.
  ],6)
 });
 const cancelled={v:1,names:['Poison','Status prevention'],rows:bridge.packDetailRows([[1,1,6,0,1,1,1]],7)};
 const detail={v:1,sources:[],dice:'',damage:'',components:'',cards:'',cp:''};
 const tracked=(first,second,fields={})=>({health:[25,0],turns:8,telemetry:summary(0,0),telemetryDetail:detail,
  telemetryMechanics:mechanics(first,second),...fields});
 const series=add(data,'monk',[game(hero,10,tracked(2,10,{telemetryAchievementPeaks:withHealing,telemetryRemovals:cancelled})),
  game(hero,11,tracked(1,6))],3);
 add(data,'ninja',[game(hero,12,tracked(9,99)),game(hero,13,{health:[25,0],turns:10})],3);
 add(data,'moon-elf',[game(hero,14,tracked(9,99,{telemetryExcluded:true}))]);
 const stats=calculateStatistics(validateBackup(data).matches);
 const records=calculateAchievements(stats,hero);
 for(const [key,value] of [['tokensInflicted',3],['tokensGained',3],['healing',11],['turnHealing',4]]){
  assert.equal(records.get(key)?.value,value,key);
  assert.equal(holder(records,key)?.matchId,series.id,key);
 }
 assert.equal(holder(records,'turnHealing').gameNumber,1);
 assert.equal(holder(records,'turnHealing').turn,3);
 assert.equal(records.has('drawn'),false);
 assert.equal(records.has('cpGained'),false);
 const overall=calculateAchievements(stats);
 assert.deepEqual([...overall.get('tokensGained').holders.keys()],['monk']);
 assert.equal(overall.get('tokensGained').value,4);
 assert.equal(overall.get('healing').value,11);
 const opponent=calculateAchievements(stats,'monk');
 assert.equal(opponent.has('healing'),false);
 assert.equal(opponent.has('turnHealing'),false);
 assert.equal(opponent.has('prevention'),false);
});

test('opponent Health in a loss follows the winner in either seat and skips unrecorded Health',()=>{
 const data=empty();
 add(data,'monk',[game('monk',18,{health:[28,null]})]);
 add(data,'monk',[game('monk',19,{health:[2,12]})]);
 const loss=withGames(newMatch({entrantIds:['ninja',hero]}),[game('ninja',20,{health:[42,null]})]);
 data.matches.push(loss);
 const records=calculateAchievements(calculateStatistics(data.matches),hero);
 assert.equal(records.get('losingHealth').value,42);
 assert.equal(holder(records,'losingHealth').opponentId,'ninja');
 assert.equal(holder(records,'losingHealth').matchId,loss.id);
});

test('equal game records share one score and show the latest source for each character',()=>{
 const data=empty();
 const tracked=(turns,second=peaks.players[1].turnDamage)=>({turns,telemetry:summary(0,0),
  telemetryAchievementPeaks:{...peaks,players:[peaks.players[0],{...peaks.players[1],turnDamage:second}]}});
 add(data,'monk',[game(hero,9,tracked(8))]);
 const tied=add(data,'ninja',[game('ninja',10,tracked(7,[18,5]))]);
 const latest=add(data,'moon-elf',[game(hero,11,tracked(6))]);
 const stats=calculateStatistics(validateBackup(data).matches);
 const records=calculateAchievements(stats);
 assert.equal(records.get('turnDamage').value,18);
 assert.deepEqual([...records.get('turnDamage').holders.keys()].sort(),[hero,'ninja']);
 assert.equal(holder(records,'turnDamage').matchId,latest.id);
 assert.equal(holder(records,'turnDamage','ninja').matchId,tied.id);
 assert.equal(holder(records,'turnDamage','ninja').turn,5);
 const row=achievementsView(stats).match(/<div><dt>Most damage in one turn<\/dt>([\s\S]*?)<\/div>/)[1];
 assert.match(row,/18 damage[^]*Shared record[^]*Barbarian vs Moon Elf[^]*Turn 3[^]*Ninja vs Barbarian[^]*Turn 5/);
 assert.deepEqual([...row.matchAll(/data-stats-action="open-match" data-id="([^"]+)"/g)].map(([,id])=>id),[latest.id,tied.id]);
 assert.equal(calculateAchievements(stats,'ninja').get('turnDamage').holders.size,1);

 add(data,'monk',[game('monk',12,tracked(7,[19,4]))]);
 const improved=calculateAchievements(calculateStatistics(data.matches)).get('turnDamage');
 assert.equal(improved.value,19);
 assert.deepEqual([...improved.holders.keys()],['monk']);
});

test('match pace totals show each qualifying match once, including distinct ties',()=>{
 const data=empty();
 const series=add(data,'monk',[game(hero,9,{turns:5}),game(hero,10,{turns:6})],3);
 const tied=add(data,'ninja',[game('ninja',11,{turns:11})]);
 const shortest=add(data,'moon-elf',[game('draw',12,{turns:2})]);
 add(data,'monk',[game(hero,13,{turns:20}),game(hero,14)],3);
 add(data,'ninja',[game(hero,15,{turns:1})],3);
 const stats=calculateStatistics(validateBackup(data).matches);
 const records=calculateAchievements(stats);
 assert.equal(records.has('longestGame'),false);
 assert.equal(records.get('longestMatch').value,11);
 assert.deepEqual([...records.get('longestMatch').holders.keys()],[series.id,tied.id]);
 assert.equal(records.get('shortestMatch').value,2);
 assert.deepEqual([...records.get('shortestMatch').holders.keys()],[shortest.id]);

 const page=achievementsView(stats);
 assert.doesNotMatch(page,/Most turns in a game/);
 const longest=page.match(/<div><dt>Most turns in a match<\/dt>([\s\S]*?)<\/div>/)[1];
 assert.match(longest,/11 turns[^]*Shared record[^]*Barbarian vs Monk[^]*Barbarian vs Ninja/);
 const shortestRow=page.match(/<div><dt>Fewest turns in a match<\/dt>([\s\S]*?)<\/div>/)[1];
 assert.match(shortestRow,/2 turns[^]*Barbarian vs Moon Elf/);
 assert.doesNotMatch(shortestRow,/Shared record|Moon Elf vs Barbarian/);
 assert.deepEqual([...shortestRow.matchAll(/data-stats-action="open-match" data-id="([^"]+)"/g)].map(([,id])=>id),[shortest.id]);
 const personal=calculateAchievements(stats,'monk');
 for(const key of ['longestMatch','shortestMatch']){
  assert.equal(personal.get(key).value,11);
  assert.deepEqual([...personal.get(key).holders.keys()],[series.id]);
  assert.equal(holder(personal,key,series.id).opponentId,hero);
 }
});

test('records collapse only the entries beyond the first three ties',()=>{
 const data=empty();
 const rowFrom=html=>html.match(/<div><dt>Most turns in a match<\/dt>([\s\S]*?)<\/div>/)[1];
 const links=html=>[...html.matchAll(/data-stats-action="open-match" data-id="([^"]+)"/g)].map(([,id])=>id);
 for(const [index,opponent] of ['monk','moon-elf','ninja'].entries())add(data,opponent,[game(hero,9+index,{turns:8})]);
 const atLimit=rowFrom(achievementsView(calculateStatistics(data.matches)));
 assert.equal(links(atLimit).length,3);
 assert.doesNotMatch(atLimit,/<details/);
 const fourth=add(data,'paladin',[game(hero,12,{turns:8})]);
 const fifth=add(data,'samurai',[game(hero,13,{turns:8})]);
 const events={};
 let sections=[],opened;
 const root={querySelector:()=>null,querySelectorAll:selector=>selector==='[data-achievement-section]'?sections:[],
  addEventListener:(type,fn)=>events[type]=fn};
 const ui=statsController({root,getData:()=>data,isActive:()=>true,refresh(){},openMatch:id=>{opened=id;}});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 click('global-page','records');
 const [visible,collapsed]=rowFrom(ui.render()).split('<details');
 assert.deepEqual(links(visible),data.matches.slice(0,3).map(match=>match.id));
 assert.match(collapsed,/data-achievement-section="overall:more:longestMatch">\s*<summary>2 more tied entries<\/summary>/);
 assert.deepEqual(links(collapsed),[fourth.id,fifth.id]);
 sections=[{dataset:{achievementSection:'overall:more:longestMatch'},open:true}];
 click('open-match',fifth.id);
 assert.equal(opened,fifth.id);
 const returned=ui.render();
 assert.match(rowFrom(returned),/data-achievement-section="overall:more:longestMatch" open>/);
 assert.match(returned,/data-achievement-section="overall:more:shortestMatch">/);
});

test('match-ups share a record when wins and Health differential both tie',()=>{
 const data=empty();
 add(data,'monk',[game(hero,10,{health:[25,0]})]);
 add(data,'ninja',[game(hero,11,{health:[25,0]})]);
 add(data,'moon-elf',[game(hero,12,{health:[20,0]})]);
 const record=calculateAchievements(calculateStatistics(data.matches),hero).get('bestOpponent');
 assert.equal(record.value,1);
 assert.deepEqual([...record.holders.values()].map(item=>item.opponentId),['monk','ninja']);
});

test('bridge import and backup preserve peaks, records link to the match, and Performance has one streak block',()=>{
 const data=empty();
 const packet={v:1,type:'result',resultId:'achievement-test',link:null,heroes:[hero,'monk'],outcome:hero,starterId:hero,
  playedAt:'2026-12-15T12:00:00Z',health:[18,0],cp:[2,0],turns:5,testUsed:false,promo:false,gameVersion:'0.53.144',
  telemetry:summary(6,7),telemetryAchievementPeaks:withHealing};
 const decoded=bridge.read(new URL(bridge.url(packet,'result')).hash,'result');
 assert.deepEqual(decoded,packet);
 const {matchId}=commitResult(data,{getItem:()=>null},decoded);
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));
 assert.deepEqual(restored.matches[0].games[0].telemetryAchievementPeaks,withHealing);
 assert.throws(()=>bridge.validate({...packet,telemetryAchievementPeaks:{v:1,players:[{}]}},'result'),/achievement peaks/i);
 const invalid=structuredClone(withHealing);
 invalid.players[0].healing=3;
 assert.throws(()=>bridge.validate({...packet,telemetryAchievementPeaks:invalid},'result'),/healing achievement peaks/i);
 let sections=[];
 const events={},root={querySelector:()=>null,querySelectorAll:selector=>selector==='[data-achievement-section]'?sections:[],
  addEventListener:(type,fn)=>events[type]=fn};
 let opened;
 const ui=statsController({root,getData:()=>restored,isActive:()=>true,refresh(){},openMatch:id=>{opened=id;}});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 click('global-page','records');
 let html=ui.render();
 assert.equal((html.match(/Most damage in one turn/g)??[]).length,1);
 assert.match(html,/18 damage[^]*Barbarian vs Monk/);
 assert.match(html,/Highest winning Health/);
 assert.match(html,/Most Health healed in one turn[^]*4 HP/);
 assert.doesNotMatch(html,/Highest opponent Health in a loss|Worst record against an opponent|Fewest turns to lose|Largest winning margin|Tokens and effects/);
 const columns=html.split('class="stats-achievement-column"').slice(1);
 assert.deepEqual(columns.map(column=>[...column.matchAll(/data-achievement-section="overall:([^"]+)" open/g)].map(([,id])=>id)),
  [['streaks','combat'],['results','matchups']]);
 sections=[{dataset:{achievementSection:'overall:streaks'},open:false}];
 assert.match(html,/data-stats-action="open-match"[^>]*>View match record/);
 click('open-match',matchId);
 assert.equal(opened,matchId);
 assert.match(ui.render(),/<details[^>]*data-achievement-section="overall:streaks">\s*<summary>Streaks<\/summary>/);
 sections=[];
 ui.open(hero);click('profile-tab','records');html=ui.render();
 assert.match(html,/vs Monk[^]*Turn 3/);
 assert.match(html,/data-achievement-section="barbarian:streaks" open/);
 assert.doesNotMatch(html,/Highest opponent Health in a loss|Worst record against an opponent|Largest winning margin/);
 assert.doesNotMatch(html,/11 damage/);
 click('profile-tab','games');
 assert.equal((ui.render().match(/Current streak/g)??[]).length,1);
 ui.open('monk');click('profile-tab','records');html=ui.render();
 assert.match(html,/Highest opponent Health in a loss/);
 assert.match(html,/Fewest turns to lose/);
 assert.match(html,/Worst record against an opponent/);
 assert.doesNotMatch(html,/Most Health healed|Most damage prevented/);
});
