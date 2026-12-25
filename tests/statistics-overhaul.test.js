import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateStatistics,average,coverage,initiativeGap,rollingForm} from '../src/statistics.js';
import {newMatch,withGames,blankGame} from '../src/matches.js';
import {empty,validateBackup} from '../src/domain.js';
import {statsController} from '../src/statistics-ui.js';
import {exportCSV} from '../src/csv.js';

const make=(a,b,date,outcome,extra={},rules={})=>withGames(newMatch({entrantIds:[a,b],allowDraw:true,...rules}),[{...blankGame(),outcome,playedAt:date,...extra}]);
test('historical game margins and counts exclude missing values and unfinished series',()=>{
 const data=empty(),a='barbarian',b='monk';
 data.matches=[
  make(a,b,'2026-12-01T12:00:00Z',a,{health:[15,0],ultimates:[1,0],starterId:a}),
  make(a,b,'2026-12-02T12:00:00Z',b,{health:[0,10],ultimates:[0,null],starterId:b}),
  make(a,'thor','2026-12-03T12:00:00Z','draw',{health:[null,null],starterId:null}),
  make(a,b,'2026-12-04T12:00:00Z',a,{health:[50,0]},{bestOf:3})
 ];
 const saved=structuredClone(validateBackup(data)),r=calculateStatistics(data.matches).rows.get(a);
 assert.equal(r.played,3);assert.equal(r.margin.count,2);assert.equal(average(r.margin),2.5);
 assert.equal(average(r.winningMargin),15);assert.equal(average(r.losingMargin),10);
 assert.equal(average(r.ultimateGames),.5);assert.equal(coverage(r),2/44);
 assert.equal(initiativeGap(r),1);assert.equal(rollingForm(r).at(-1).winRate,1/3);
 const later=calculateStatistics(data.matches,{from:'2026-12-02'}).rows.get(a);
 assert.ok(average(later.expectedScore)>.5); // prior rated win included in expectation
 assert.deepEqual(data,saved);
 assert.match(exportCSV(data,'statistics'),/Average winning margin/);
});
test('winning opponent health records the remaining health of the winner in a loss',()=>{
 const data=empty(),a='barbarian',b='monk',c='thor';
 data.matches=[
  make(a,b,'2026-12-01T12:00:00Z',b,{health:[3,17]}),
  make(a,b,'2026-12-02T12:00:00Z',b,{health:[null,7]}),
  make(a,c,'2026-12-03T12:00:00Z',c,{health:[0,null]}),
  make(a,b,'2026-12-04T12:00:00Z',a,{health:[18,0]}),
  make(a,c,'2026-12-05T12:00:00Z','draw',{health:[4,4]}),
  make(b,c,'2026-12-06T12:00:00Z',c,{health:[null,3]}),
 ];
 const r=calculateStatistics(data.matches).rows.get(a);
 assert.deepEqual(r.winningOpponentHealth,{sum:24,count:2});
 assert.deepEqual(r.gameMetricsByResult.losses.winningOpponentHealth,r.winningOpponentHealth);
 assert.equal(r.gameMetricsByResult.wins.winningOpponentHealth.count,0);
 assert.equal(average(r.losingMargin),14);

 const events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null};
 const controller=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 controller.open(a);click('profile-tab','games');
 assert.match(controller.render(),/Game averages/);
 assert.doesNotMatch(controller.render(),/<th scope="col">(?:Metric|Value)<\/th>/);
 assert.match(controller.render(),/Winning opponent health<\/dt><dd>12\.0 \(2\)/);
 click('average-mode','wins');
 assert.doesNotMatch(controller.render(),/Winning opponent health|Additional game metrics/);
 controller.open(b);click('profile-tab','games');click('average-mode','losses');
 assert.match(controller.render(),/Winning opponent health<\/dt><dd>10\.5 \(2\)/);

 click('home');click('global-page','rankings');
 events.change({target:{dataset:{statsField:'sort'},value:'winningOpponentHealth'}});
 const rankings=controller.render();
 assert.match(rankings,/Average winning health/);
 assert.doesNotMatch(rankings,/winning margin|losing margin/i);
 assert.ok(rankings.indexOf('Average winning opponent health: 10.5')<rankings.indexOf('Average winning opponent health: 12.0'));
});

test('all four statistics sections and comparison controls render with empty data',()=>{
 const events={},data=empty(),root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null};
 const c=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 assert.match(c.render(),/Character profiles/);
 events.click({target:{closest:()=>({dataset:{statsAction:'global-page',id:'overview'}})}});assert.match(c.render(),/Performance overview/);
 for(const [action,title] of [['rankings','Character rankings'],['matrix','Cell metric'],['compare','Character comparison']]){
  events.click({target:{closest:()=>({dataset:{statsAction:action}})}});assert.ok(c.render().includes(title));
 }
 assert.match(c.render(),/data-id="compare3"/);
 assert.doesNotMatch(c.render(),/NaN|Infinity/);
});
