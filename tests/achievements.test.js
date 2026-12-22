import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {blankGame,newMatch,withGames} from '../src/matches.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {calculateAchievements} from '../src/achievements.js';
import {statsController} from '../src/statistics-ui.js';

const hero='barbarian';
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
 assert.deepEqual(['winningHealth','losingHealth','fastestWin','fastestLoss','longestGame','longestMatch'].map(value),[34,35,4,3,10,13]);
 assert.equal(records.get('losingHealth').opponentId,'moon-elf');
 assert.deepEqual(['drawn','cpGained','turnDamage','prevention','returned'].map(value),[14,16,18,7,4]);
 assert.equal(records.get('turnDamage').matchId,series.id);
 assert.equal(records.get('turnDamage').turn,3);
 assert.equal(records.get('turnDamage').gameNumber,1);
 assert.equal(records.get('bestOpponent').opponentId,'ninja');
 const rated=calculateAchievements(calculateStatistics(data.matches,{rating:'rated'}),hero);
 assert.equal(rated.get('worstOpponent').opponentId,'moon-elf');
 assert.equal(rated.get('fastestLoss').value,4);
 const global=calculateAchievements(stats);
 assert.equal(global.get('winningHealth').heroId,'moon-elf');
 assert.equal(global.get('winningHealth').value,35);
 assert.equal(global.get('bestOpponent').value,2);
 assert.equal(global.has('losingHealth'),false);
 assert.equal(global.has('worstOpponent'),false);
});

test('opponent Health in a loss follows the winner in either seat and skips unrecorded Health',()=>{
 const data=empty();
 add(data,'monk',[game('monk',18,{health:[28,null]})]);
 add(data,'monk',[game('monk',19,{health:[2,12]})]);
 const loss=withGames(newMatch({entrantIds:['ninja',hero]}),[game('ninja',20,{health:[42,null]})]);
 data.matches.push(loss);
 const record=calculateAchievements(calculateStatistics(data.matches),hero).get('losingHealth');
 assert.equal(record.value,42);
 assert.equal(record.opponentId,'ninja');
 assert.equal(record.matchId,loss.id);
});

test('bridge import and backup preserve peaks, records link to the match, and Performance has one streak block',()=>{
 const data=empty();
 const packet={v:1,type:'result',resultId:'achievement-test',link:null,heroes:[hero,'monk'],outcome:hero,starterId:hero,
  playedAt:'2026-12-15T12:00:00Z',health:[18,0],cp:[2,0],turns:5,testUsed:false,promo:false,gameVersion:'0.53.144',
  telemetry:summary(6,7),telemetryAchievementPeaks:peaks};
 const decoded=bridge.read(new URL(bridge.url(packet,'result')).hash,'result');
 assert.deepEqual(decoded,packet);
 const {matchId}=commitResult(data,{getItem:()=>null},decoded);
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));
 assert.deepEqual(restored.matches[0].games[0].telemetryAchievementPeaks,peaks);
 assert.throws(()=>bridge.validate({...packet,telemetryAchievementPeaks:{v:1,players:[{}]}},'result'),/achievement peaks/i);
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
 assert.doesNotMatch(html,/Highest opponent Health in a loss|Worst record against an opponent/);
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
 assert.match(html,/Highest opponent Health in a loss/);
 assert.match(html,/Worst record against an opponent/);
 assert.doesNotMatch(html,/11 damage/);
 click('profile-tab','games');
 assert.equal((ui.render().match(/Current streak/g)??[]).length,1);
});
