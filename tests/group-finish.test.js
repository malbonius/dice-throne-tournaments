import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,newTournament,group,validateBackup} from '../src/domain.js';
import {heroes} from '../src/catalogue.js';
import {setFormat,commitFixed,fixedProposal} from '../src/formats.js';
import {withGames,blankGame} from '../src/matches.js';
import {standings} from '../src/swiss.js';
import {tournamentStatistics,average} from '../src/statistics.js';
import {statsController} from '../src/statistics-ui.js';
import {exportCSV} from '../src/csv.js';

const ids=heroes.map(h=>h.id);
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,`${actual} != ${expected}`);
function tournament(data,lists,{format='roundRobin',outcome,unfinished=false}={}){
 const t=newTournament();
 Object.assign(t,{name:'Historical tournament',status:'active',entrantIds:lists.flat()});
 const stage=t.stages[0];
 stage.autoGroups=false;
 stage.groups=lists.map((list,i)=>group('Group '+(i+1),list));
 setFormat(stage,format);
 if(format==='roundRobin')stage.rules.allowDraw=true;
 data.tournaments.push(t);
 for(const g of stage.groups){
  for(let i=0;i<g.roundCount;i++){
   const round=commitFixed(t,g,fixedProposal(g,stage.format,data.matches),data.matches);
   if(unfinished&&i===g.roundCount-1)break;
   data.matches=data.matches.map(m=>round.matchIds.includes(m.id)?withGames(m,[{
    ...blankGame(),
    outcome:outcome?outcome(m):m.entrantIds.reduce((a,b)=>g.entrantIds.indexOf(a)<g.entrantIds.indexOf(b)?a:b),
    playedAt:'2026-12-10T12:00:00Z'
   }]):m);
  }
 }
 return t;
}
test('normalised group finish is retroactive, equally weighted, and ignores unfinished groups',()=>{
 const data=empty(),third=ids[2];
 data.appVersion='1.0.10';
 const three=tournament(data,[ids.slice(0,4),ids.slice(4,16),ids.slice(16,22)]);
 three.status='archived';
 const stats=tournamentStatistics(data);
 close(average(stats.get(third).placement),100/3);
 assert.equal(stats.get(ids[0]).placement.sum,100);
 assert.equal(stats.get(ids[3]).placement.sum,0);
 for(const winner of [ids[0],ids[4],ids[16]]){
  assert.equal(stats.get(winner).groupWins,1);
  assert.equal(stats.get(winner).titles,0);
 }
 const larger=[ids[22],ids[23],third,...ids.slice(24,33)];
 tournament(data,[larger]);
 tournament(data,[[third,ids[33],ids[34],ids[35]]],{unfinished:true});
 // Simulate loading a real old-version saved backup, without any migration.
 const old=JSON.parse(JSON.stringify(data)),loaded=validateBackup(old),before=structuredClone(loaded);
 const rows=tournamentStatistics(loaded),expected=(100/3+900/11)/2;
 assert.equal(rows.get(third).placement.count,2);
 close(average(rows.get(third).placement),expected);
 assert.equal(rows.get(larger[0]).titles,1);
 assert.equal(rows.get(larger[0]).groupWins,1);
 assert.equal(average(rows.get(ids.at(-1)).placement),null);
 const events={},controller=statsController({root:{addEventListener(type,fn){events[type]=fn;},querySelector:()=>null},getData:()=>loaded,refresh(){},isActive:()=>true});
 const achievements=()=>events.click({target:{closest:()=>({dataset:{statsAction:'profile-tab',id:'achievements'}})}});
 controller.open(third);achievements();
 assert.match(controller.render(),/57\.6% \(2\)<\/div><small>Average group finish<\/small>/);
 controller.open(ids.at(-1));achievements();
 assert.match(controller.render(),/—<\/div><small>Average group finish<\/small>/);
 const [header,row,missing]=exportCSV(loaded,'statistics',{heroIds:[third,ids.at(-1)]}).trim().split('\r\n').map(line=>line.split(','));
 const finishColumn=header.indexOf('All-time average group finish (%)')-header.length;
 const sampleColumn=header.indexOf('All-time completed group samples')-header.length;
 close(Number(row.at(finishColumn)),expected);
 assert.equal(row.at(sampleColumn),'2');
 assert.equal(missing.at(finishColumn),'');
 assert.equal(missing.at(sampleColumn),'0');
 assert.deepEqual(loaded,before);
});
test('normalised group finish respects existing shared ranks, including knockout stages',()=>{
 const data=empty();
 const tied=tournament(data,[[ids[0],ids[1]]],{outcome:()=> 'draw'});
 const group1=tied.stages[0].groups[0];
 assert.deepEqual(standings(group1,tied.stages[0].rules,data.matches).map(r=>r.rank),[1,1]);
 const ko=tournament(data,[ids.slice(2,6)],{format:'knockout'});
 const stage=ko.stages[0],g=stage.groups[0];
 const ranks=standings(g,stage.rules,data.matches);
 assert.deepEqual(ranks.map(r=>r.rank),[1,2,3,3]);
 const rows=tournamentStatistics(validateBackup(data));
 for(const id of group1.entrantIds){
  assert.equal(average(rows.get(id).placement),100);
  assert.equal(rows.get(id).groupWins,0);
  assert.equal(rows.get(id).titles,0);
 }
 for(const r of ranks)close(average(rows.get(r.id).placement),(4-r.rank)/3*100);
});
