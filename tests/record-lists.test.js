import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,newTournament,group} from '../src/domain.js';
import {newMatch,blankGame,withGames} from '../src/matches.js';
import {commitRound,proposeRound,fixtureEditable} from '../src/swiss.js';
import {calculateStatistics} from '../src/statistics.js';
import {matchController} from '../src/match-ui.js';
import {RECORD_PAGE_SIZE,DEFAULT_TOURNAMENT_FILTER,TOURNAMENT_FILTERS,tournamentListStatus,tournamentRecords,matchRecords,recordPage} from '../src/record-lists.js';

const timestamp=n=>new Date(Date.UTC(2026,11,1,0,n)).toISOString();
const finish=m=>withGames(m,[{...blankGame(),outcome:m.entrantIds[0],playedAt:timestamp(0)}]);

function tournament(d,n,status){
 const t=newTournament(),s=t.stages[0];
 t.name='Cup '+n;t.status=status==='draft'?'draft':'active';t.entrantIds=['barbarian','monk'];
 s.autoGroups=false;s.groups=[group('Main group',t.entrantIds)];s.groups[0].roundCount=1;
 s.status=t.status;s.rules.bestOf=1;
 if(['completed','archived','advancing'].includes(status)){
  const g=s.groups[0];commitRound(t,g,proposeRound(g,s.rules,d.matches),d.matches);
  d.matches[d.matches.length-1]=finish(d.matches.at(-1));
 }
 if(status==='archived')t.status='archived';
 if(status==='advancing')s.advancePlan={};
 if(status==='setup')s.configurationPending=true;
 t.updatedAt=timestamp(n);d.tournaments.push(t);return t;
}

test('tournament list defaults to all non-archived records; completed, pending advancement and stage setup are distinct',()=>{
 const d=empty();
 const [draft,active,completed,archived,advancing,setup]=['draft','active','completed','archived','advancing','setup'].map((s,n)=>tournament(d,n,s));
 const archivedOpen=tournament(d,6,'active');archivedOpen.status='archived';
 const before=structuredClone(d);
 assert.equal(DEFAULT_TOURNAMENT_FILTER,'notArchived');
 assert.equal(TOURNAMENT_FILTERS[0][0],DEFAULT_TOURNAMENT_FILTER);
 assert.deepEqual(d.tournaments.map(t=>tournamentListStatus(t,d.matches)),['draft','active','completed','archived','active','draft','archived']);
 assert.deepEqual(tournamentRecords(d.tournaments,d.matches),[setup,advancing,completed,active,draft]);
 assert.deepEqual(tournamentRecords(d.tournaments,d.matches,'completed'),[completed]);
 assert.deepEqual(tournamentRecords(d.tournaments,d.matches,'archived'),[archivedOpen,archived]);
 assert.deepEqual(tournamentRecords(d.tournaments,d.matches,'active'),[advancing,active]);
 assert.deepEqual(tournamentRecords(d.tournaments,d.matches,'draft'),[setup,draft]);
 assert.deepEqual(tournamentRecords(d.tournaments,d.matches,'all'),[archivedOpen,setup,advancing,archived,completed,active,draft]);
 assert.deepEqual(d,before);
});

test('tournament pagination filters and sorts before slicing, with exact remaining counts',()=>{
 const d=empty();
 for(let i=0;i<36;i++)tournament(d,i,i%3===0?'archived':'draft');
 const records=tournamentRecords(d.tournaments,d.matches);
 assert.equal(records.length,24);
 assert.deepEqual(recordPage(records).visible,records.slice(0,10));
 assert.equal(recordPage(records).visible[0].name,'Cup 35');
 assert.equal(recordPage(records).nextCount,10);
 assert.equal(recordPage(records,20).nextCount,4);
 assert.deepEqual(recordPage(records,30),{visible:records,total:24,remaining:0,nextCount:0});
 assert.equal(recordPage(records.slice(0,10)).remaining,0);
 assert.equal(recordPage([]).nextCount,0);
 assert.ok(records.every(t=>t.status!=='archived'));
});

test('archive and restore retain completed results and statistics, but lock and unlock eligible fixtures',()=>{
 const d=empty(),t=tournament(d,1,'completed'),fixture=d.matches[0];
 const stats=()=>[...calculateStatistics(d.matches).rows.values()].map(r=>[r.id,r.played,r.wins,r.rating]);
 const before=structuredClone(d.matches),beforeStats=stats();
 assert.equal(tournamentListStatus(t,d.matches),'completed');
 assert.equal(fixtureEditable(d.tournaments,fixture),true);
 t.status='archived';
 assert.equal(tournamentListStatus(t,d.matches),'archived');
 assert.equal(fixtureEditable(d.tournaments,fixture),false);
 assert.deepEqual(tournamentRecords(d.tournaments,d.matches),[]);
 assert.deepEqual(stats(),beforeStats);
 t.status='active';
 assert.equal(tournamentListStatus(t,d.matches),'completed');
 assert.equal(fixtureEditable(d.tournaments,fixture),true);
 assert.deepEqual(d.matches,before);
 assert.deepEqual(stats(),beforeStats);
});

function controller(t,d){
 const oldWindow=globalThis.window;
 globalThis.window={scrollTo(){}};
 t.after(()=>{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;});
 const listeners={},search={value:''};
 const root={addEventListener:(k,fn)=>listeners[k]=fn,querySelector:q=>q==='[name=matchSearch]'?search:null};
 const ui=matchController({root,getData:()=>d,commit:async()=>{throw Error('List navigation must not write data');},refresh:()=>{},isActive:()=>true});
 const click=(action,id)=>listeners.click({target:{closest:()=>({dataset:{matchAction:action,id}})}});
 const change=(name,value)=>listeners.change({target:{name,value,dataset:{}}});
 const select=(id,checked)=>listeners.change({target:{dataset:{deleteMatch:id},checked}});
 return {ui,click,change,select,search};
}
const articleCount=html=>(html.match(/<article class="panel">/g)||[]).length;
const openIds=html=>[...html.matchAll(/data-match-action="open-match"[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);

test('real match list controller shows ten and expands by ten; selected visible records survive expansion',async t=>{
 const d=empty();
 for(let i=0;i<23;i++){
  let m=newMatch({entrantIds:['barbarian','monk']});
  m=finish(m);m.updatedAt=timestamp(i);d.matches.push(m);
 }
 const before=structuredClone(d),h=controller(t,d),ordered=[...d.matches].reverse();
 assert.equal(RECORD_PAGE_SIZE,10);
 assert.equal(articleCount(h.ui.render()),10);
 assert.match(h.ui.render(),/Showing 10 of 23 matching records/);
 assert.deepEqual(openIds(h.ui.render()),ordered.slice(0,10).map(m=>m.id));
 await h.click('manage-matches');h.select(ordered[0].id,true);
 await h.click('show-more-matches');
 assert.equal(articleCount(h.ui.render()),20);
 assert.match(h.ui.render(),new RegExp('data-delete-match="'+ordered[0].id+'" checked'));
 assert.match(h.ui.render(),/Show more \(3\)/);
 await h.click('show-more-matches');
 assert.equal(articleCount(h.ui.render()),23);
 assert.doesNotMatch(h.ui.render(),/show-more-matches/);
 await h.click('open-match',ordered[0].id);await h.click('back');
 assert.equal(articleCount(h.ui.render()),23);
 h.ui.reset({resetList:true});
 assert.equal(articleCount(h.ui.render()),10);
 assert.deepEqual(d,before);
});

test('real match controller paginates tournament and mixed sources and resets when source, search or status changes',async t=>{
 const d=empty();
 for(let i=0;i<26;i++){
  let m=newMatch({entrantIds:i%2?['barbarian','monk']:['loki','monk']});
  if(i%3!==0)m=finish(m);
  m.updatedAt=timestamp(i);d.matches.push(m);
 }
 for(let i=26;i<38;i++)tournament(d,i,'completed');
 const before=structuredClone(d),h=controller(t,d);
 await h.click('show-more-matches');assert.match(h.ui.render(),/Showing 20 of 26/);
 h.change('matchSource','tournament');assert.match(h.ui.render(),/Showing 10 of 12/);
 await h.click('show-more-matches');assert.match(h.ui.render(),/Showing 12 of 12/);
 h.change('matchSource','all');assert.match(h.ui.render(),/Showing 10 of 38/);
 await h.click('show-more-matches');assert.match(h.ui.render(),/Showing 20 of 38/);
 h.change('matchFilter','completed');assert.match(h.ui.render(),/Showing 10 of 29/);
 const expected=matchRecords(d.matches,'all','completed','loki',m=>m.entrantIds.join(' ')).matches;
 h.search.value='loki';h.change('matchSearch','loki');await h.click('apply-search');
 assert.deepEqual(openIds(h.ui.render()),expected.slice(0,10).map(m=>m.id));
 assert.match(h.ui.render(),new RegExp('Showing '+Math.min(10,expected.length)+' of '+expected.length));
 h.search.value='no such character';await h.click('apply-search');
 assert.equal(articleCount(h.ui.render()),0);assert.doesNotMatch(h.ui.render(),/show-more-matches/);
 assert.deepEqual(d,before);
});
