import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {newMatch,blankGame,withGames} from '../src/matches.js';
import {calculateStatistics} from '../src/statistics.js';
import {statsController} from '../src/statistics-ui.js';
import {globalSections,profileSections} from '../src/statistics-pages.js';
import {statusKey,statusDirection,nativeStatuses,knownReceivedMetric} from '../src/status-statistics.js';
import {exportCSV} from '../src/csv.js';
import {heroes} from '../src/catalogue.js';
const bridge=globalThis.DTBridge,storage={getItem:()=>null};
const player=(abilities=[])=>({...Object.fromEntries(bridge.telemetryFields.map(k=>[k,0])),turnsTaken:3,lowestHp:0,abilities,activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const names=['Smoke Bomb','Ninjutsu','Knockdown','Evasive','Delayed Poison','Holy Presence','Heal Bot','Shadow Strike','Tip It!','Burn'];
const mechanicRows=[
 [0,0,0,2,3,3],[0,0,0,6,2,2],[0,0,0,7,2,2],[0,0,0,8,1,1],[0,0,0,11,8,1],
 [0,0,1,2,1,1],[0,0,2,2,1,1],[0,0,2,9,1,1],[1,0,2,16,1,1],
 [0,0,3,2,2,2],[0,0,4,16,2,2],[0,0,4,12,4,2],[1,0,4,13,4,2],
 [0,0,5,13,4,1],[0,1,6,10,3,1],[0,3,7,12,10,1],[0,2,8,10,2,1],
 [0,0,9,13,3,1],[1,0,9,16,1,1]
];
const mechanics={v:1,names,rows:bridge.packDetailRows(mechanicRows,6)};
const sources=['Tip It!','Smoke Bomb','Shadow Strike','Cleanse','Ninjutsu'];
const detail={v:1,sources,dice:bridge.packDetailRows([[1,0,0,0,0,3,1,0],[2,3,0,0,0,2,1,1]],8),damage:bridge.packDetailRows([[1,0,0,2,12,10,10,1]],8),components:'',cards:bridge.packDetailRows([[0,0,9,3,0],[0,1,9,2,0],[0,2,9,1,0]],5),cp:bridge.packDetailRows([[0,1,0,2,2]],5)};
function dataFixture(){
 const data=empty(),packet={v:1,type:'result',resultId:'mobile-stats-test',link:null,heroes:['ninja','barbarian'],outcome:'ninja',starterId:'ninja',playedAt:'2026-12-13T06:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:6,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.118',telemetry:{v:1,players:[player([['Shadow Strike',3,2,1]]),player()],maxDeficit:[0,0],timeline:[[0,50,50],[6,10,0]],truncated:false},telemetryDetail:detail,telemetryMechanics:mechanics};
 commitResult(data,storage,packet);
 data.matches.push(withGames(newMatch({entrantIds:['ninja','barbarian']}),[{...blankGame(),outcome:'barbarian',playedAt:'2026-12-01T08:00:00Z',health:[0,5]}]));
 return data;
}
function controller(data){
 const events={},root={addEventListener:(k,f)=>events[k]=f,querySelector:()=>null};
 const c=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 return {c,html:()=>c.render(),click:(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change:(statsField,value)=>events.change({target:{dataset:{statsField},value}}),search:(value,key='browse')=>events.input({target:{dataset:{statsSearch:key},value,selectionStart:value.length,selectionEnd:value.length}})};
}
test('directional status aggregation never places an opponent Knockdown in Ninja native effects; both seats and historical coverage are retained',()=>{
 const data=dataFixture(),before=structuredClone(data),r=calculateStatistics(data.matches).rows.get('ninja'),out=r.mechanics,rows=out.statusRows;
 const own=rows.get(statusKey('own','Smoke Bomb'));assert.equal(own.totals['Confirmed spends'],2);assert.equal(own.totals['Damage prevented'],8);
 assert.equal(rows.has(statusKey('own','Knockdown')),false);assert.equal(rows.has(statusKey('own','Evasive')),false);
 assert.equal(rows.get(statusKey('received','Knockdown')).totals[knownReceivedMetric],1);
 assert.equal(rows.get(statusKey('received','Knockdown')).totals['Observed increase'],1);
 assert.equal(rows.get(statusKey('other','Evasive')).totals['Observed increase'],2);
 assert.equal(rows.get(statusKey('inflicted','Delayed Poison')).totals['Inflicted (known grant)'],2);
 assert.equal(rows.get(statusKey('inflicted','Delayed Poison')).totals['Damage dealt'],4);
 assert.equal(rows.get(statusKey('received','Holy Presence')).totals['Damage received'],4);
 assert.equal(out.games,1);assert.equal(r.games.played,2);assert.equal(out.byResult.losses.games,0);
 assert.equal(out.byResult.wins.statusRows.get(statusKey('received','Knockdown')).games,1);
 const opponent=calculateStatistics(data.matches).rows.get('barbarian').mechanics.statusRows;
 assert.equal(opponent.get(statusKey('received','Delayed Poison')).totals[knownReceivedMetric],2);
 assert.equal(statusDirection('ninja','Knockdown','Observed increase'),'received');
 assert.equal(statusDirection('paladin','Blessing of Divinity','Observed increase'),'own');
 assert.deepEqual(Object.keys(nativeStatuses).sort(),heroes.map(h=>h.id).sort());
 assert.deepEqual(data,before);assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(data))),data);
 const csv=exportCSV(data,'statusEffects',{heroIds:['ninja']});assert.match(csv,/Received effects,Knockdown/);assert.match(csv,/Received \(known opponent grant\)/);assert.doesNotMatch(csv,/Own effects,Knockdown/);
});
test('dashboard renders only current subject and native status list; drilldown, search, return and direction filters are usable',()=>{
 const u=controller(dataFixture());u.c.open('ninja');
 assert.match(u.html(),/stats-dashboard/);assert.doesNotMatch(u.html(),/Shadow Strike|Knockdown|stats-table/);
 u.click('profile-tab','status');assert.match(u.html(),/Smoke Bomb/);assert.doesNotMatch(u.html(),/Knockdown|Evasive|Delayed Poison/);
 u.search('smoke');assert.match(u.html(),/Smoke Bomb/);assert.doesNotMatch(u.html(),/>Ninjutsu</);
 u.click('detail',statusKey('own','Smoke Bomb'));assert.match(u.html(),/Recorded roll success: 50\.0%/);assert.match(u.html(),/Damage prevented/);
 u.click('back');assert.match(u.html(),/value="smoke"/);assert.doesNotMatch(u.html(),/>Ninjutsu</);
 u.click('direction','received');assert.match(u.html(),/Knockdown/);assert.doesNotMatch(u.html(),/>Smoke Bomb</);
 u.click('detail',statusKey('received','Knockdown'));assert.match(u.html(),/Received \(known opponent grant\)/);
 u.click('back');u.click('direction','inflicted');assert.match(u.html(),/Delayed Poison/);
 u.click('direction','other');assert.match(u.html(),/Evasive/);
 u.change('mechanicResult','losses');assert.doesNotMatch(u.html(),/<option value="losses"/);
 u.click('home');assert.match(u.html(),/Character profiles/);assert.doesNotMatch(u.html(),/Smoke Bomb/);
});
test('grouped dashboards keep each destination reachable and restore the open group on Back',t=>{
 const events={},data=empty();
 let openGroup='',restoredFocus='';
 const viewport={scrollY:0,scrollTo(_x,y){this.scrollY=y;}};
 Object.defineProperty(globalThis,'window',{value:viewport,configurable:true});
 t.after(()=>delete globalThis.window);
 const dashboard={querySelector:()=>openGroup?{dataset:{statsGroup:openGroup}}:null};
 const root={
  addEventListener:(type,fn)=>events[type]=fn,
  querySelector(selector){
   if(!ui.render().includes('class="stats-dashboard"'))return null;
   if(selector==='.stats-dashboard')return dashboard;
   if(selector==='.stats-dashboard button:focus')return {dataset:{id:'cards'}};
   if(selector==='.stats-dashboard button[data-id="cards"]')return {focus(){restoredFocus='cards';}};
   return null;
  }
 };
 const ui=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 const verifyLinks=(html,action,sections)=>{
  const ids=[...html.matchAll(new RegExp(`data-stats-action="${action}" data-id="([^"]+)"`,'g'))].map(([,id])=>id);
  assert.deepEqual(ids.sort(),sections.map(x=>x.key).sort());
 };
 let html=ui.render();
 verifyLinks(html,'global-page',globalSections);
 assert.equal((html.match(/name="stats-dashboard-global"/g)??[]).length,4);
 assert.match(html,/data-stats-group="gameplay"[^]*Combat &amp; abilities[^]*Cards &amp; effects[^]*Dice &amp; CP/);
 assert.match(html,/class="stats-list-row stats-dashboard-shortcut" data-stats-action="global-page" data-id="characters"/);
 assert.doesNotMatch(html,/data-stats-group="[^"]+" open/);
 openGroup='gameplay';
 events.toggle({target:{dataset:{statsGroup:'gameplay'}}});
 assert.match(ui.render(),/data-stats-group="gameplay" open/);
 viewport.scrollY=160;
 click('global-page','cards');
 assert.equal(viewport.scrollY,0);
 click('back');
 assert.match(ui.render(),/data-stats-group="gameplay" open/);
 assert.equal(viewport.scrollY,160);
 assert.equal(restoredFocus,'cards');
 click('global-page','records');
 assert.match(ui.render(),/<h2>Match &amp; game records<\/h2>/);
 openGroup='';ui.open('ninja');html=ui.render();
 verifyLinks(html,'profile-tab',profileSections);
 assert.equal((html.match(/name="stats-dashboard-profile"/g)??[]).length,3);
 assert.match(html,/class="stats-list-row stats-dashboard-shortcut" data-stats-action="profile-tab" data-id="matchups"/);
 click('profile-tab','records');
 assert.match(ui.render(),/<h2>Personal bests<\/h2>/);
});
test('all dashboard subjects and their populated detail pages navigate without hidden panels or non-finite values',()=>{
 const data=dataFixture(),u=controller(data);
 for(const x of globalSections){u.click('home');u.click('global-page',x.key);const h=u.html();assert.match(h,/stats-route-content/);assert.doesNotMatch(h,/NaN|Infinity/);assert.doesNotMatch(h,/class="panel" hidden/);}
 for(const x of profileSections){u.c.open('ninja');u.click('profile-tab',x.key);const h=u.html();assert.match(h,/stats-subpage/);assert.doesNotMatch(h,/NaN|Infinity/);}
 u.c.open('ninja');u.click('profile-tab','cards');assert.match(u.html(),/Tip It!/);u.click('detail',JSON.stringify(['card',9,'Tip It!']));assert.match(u.html(),/Phase 5 outcomes/);assert.match(u.html(),/Recorded base CP cost/);
 u.c.open('ninja');u.click('profile-tab','abilities');u.click('detail','Shadow Strike');assert.match(u.html(),/66\.7%/);assert.match(u.html(),/Settled damage/);
 u.c.open('ninja');u.click('profile-tab','dice');assert.match(u.html(),/Per-game dice history/);u.click('profile-tab','dice-audit');assert.match(u.html(),/Tip It!/);u.click('picker','event-game');assert.match(u.html(),/Choose recorded game/);u.click('picker-close');
 u.c.open('ninja');u.click('profile-tab','cp');u.click('detail',JSON.stringify([1,'Tip It!']));assert.match(u.html(),/CP \/ game/);
 u.c.open('ninja');u.click('profile-tab','history');const game=calculateStatistics(data.matches).rows.get('ninja').gameSamples.find(x=>x.result==='wins');u.click('detail',game.id);assert.match(u.html(),/Recorded Health progression/);u.click('history-dice',game.id);assert.match(u.html(),/Tip It!/);u.click('back');assert.match(u.html(),/Recorded Health progression/);
});
test('bounded rankings, searchable picker, custom character selection and filter sheet preserve navigation',()=>{
 const u=controller(dataFixture());
 u.click('global-page','characters');assert.match(u.html(),/45 characters · 7 sets/);assert.equal((u.html().match(/class="stats-character-button|class="stats-list-row stats-character-button/g)??[]).length,45);assert.doesNotMatch(u.html(),/Show 10 more/);u.search('Ninja');assert.match(u.html(),/1 character · 1 set/);u.click('hero','ninja');u.click('back');assert.match(u.html(),/value="Ninja"/);
 u.click('home');u.click('global-page','combat');assert.match(u.html(),/Combat & sources/);assert.doesNotMatch(u.html(),/Source outcome comparison by character/);
 u.change('mechanicSet','custom');u.click('picker','custom');u.search('Ninja','picker');assert.match(u.html(),/Choose characters/);assert.match(u.html(),/data-id="ninja"/);u.click('picker-hero','ninja');u.click('picker-close');assert.match(u.html(),/1 characters · Per covered game/);
 u.click('filters-open');assert.match(u.html(),/aria-modal="true"/);u.change('rating','casual');u.click('filters-close');assert.match(u.html(),/Filters · 1 active/);
 u.click('home');u.click('global-page','compare');u.click('picker','compare0');u.search('Monk','picker');assert.match(u.html(),/data-id="monk"/);u.click('picker-hero','monk');assert.match(u.html(),/Monk/);
});
test('empty datasets retain usable dashboard routes; Phase 6 UI does not require a newer game packet',()=>{
 const u=controller(empty());for(const x of globalSections){u.click('home');u.click('global-page',x.key);assert.doesNotMatch(u.html(),/NaN|Infinity/);}
 u.c.open('ninja');u.click('profile-tab','status');assert.match(u.html(),/No Phase 5 games/);assert.doesNotMatch(u.html(),/Knockdown/);
});
