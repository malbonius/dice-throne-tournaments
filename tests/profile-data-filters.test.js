import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {statsController} from '../src/statistics-ui.js';
import {sets,heroes} from '../src/catalogue.js';
import {statusKey} from '../src/status-statistics.js';
import {profileContext} from '../src/statistics-pages.js';
const b=globalThis.DTBridge,player=(abilities=[])=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),turnsTaken:4,lowestHp:0,abilities,activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const sources=['Tip It!','Getting Paid!','Vapors of Valtorr','Smoke Bomb','Shadow Strike','Burn','Tithe'];
const packet={v:1,type:'result',resultId:'profile-data-filter',link:null,heroes:['ninja','doctor-strange'],outcome:'ninja',starterId:'ninja',playedAt:'2026-12-13T06:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:8,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.119',telemetry:{v:1,players:[player([['Shadow Strike',2,2,0]]),player()],maxDeficit:[0,0],timeline:[[0,50,50],[8,10,0]],truncated:false},telemetryDetail:{v:1,sources,dice:b.packDetailRows([[1,0,0,0,0,3,1,4],[2,3,1,1,0,4,1,2]],8),damage:b.packDetailRows([[1,0,0,4,10,10,10,1]],8),components:'',cards:b.packDetailRows([[0,0,8,2,0],[0,1,8,1,0],[0,0,9,2,1],[1,13,19,1,2]],5),cp:b.packDetailRows([[0,0,6,2,1],[1,1,2,2,1]],5)},telemetryMechanics:{v:1,names:['Smoke Bomb','Shadow Strike','Burn'],rows:b.packDetailRows([[0,0,0,6,1,1],[0,3,1,12,10,1],[0,0,2,13,2,1]],6)}};
const storage={getItem:()=>null};
function make(){const data=empty();commitResult(data,storage,packet);return data;}
function controller(data){
 const events={},groups=[],root={addEventListener:(k,f)=>events[k]=f,querySelector:()=>null,querySelectorAll:(sel)=>sel==='[data-stats-character-set]'?groups:[]};
 const c=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 return {c,html:()=>c.render(),click:(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change:(statsField,value)=>events.change({target:{dataset:{statsField},value}}),search:(value)=>events.input({target:{dataset:{statsSearch:'browse'},value,selectionStart:value.length,selectionEnd:value.length}}),toggle:(id,open)=>{const g={dataset:{statsCharacterSet:id},open};groups.splice(0,groups.length,g);events.toggle({target:g});}};
}
const options=(html,field)=>{const select=html.match(new RegExp('<select data-stats-field="'+field+'">([\\s\\S]*?)</select>'))?.[1];return select?[...select.matchAll(/<option value="([^"]*)"/g)].map(m=>m[1]):[];};
const selected=(html,field)=>html.match(new RegExp('<select data-stats-field="'+field+'">[\\s\\S]*?<option value="([^"]*)" selected'))?.[1];
test('profile card ranking and types use recorded movements, not the roster-wide catalogue; unavailable sort resets',()=>{
 const data=make(),u=controller(data);u.c.open('doctor-strange');u.click('profile-tab','cards');assert.deepEqual(options(u.html(),'cardMetric'),['Spell cast']);assert.equal(selected(u.html(),'cardMetric'),'Spell cast');
 assert.match(u.html(),/Vapors of Valtorr/);u.change('cardMetric','Spell cast');
 u.c.open('ninja');u.click('profile-tab','cards');
 assert.deepEqual(options(u.html(),'cardMetric'),['Drawn from deck','Played normally']);
 assert.equal(selected(u.html(),'cardMetric'),'Played normally');assert.deepEqual(options(u.html(),'cardType'),['all','shared']);
 assert.match(u.html(),/Tip It!/);assert.doesNotMatch(u.html(),/Getting Paid!/);
 u.change('cardMetric','Drawn from deck');assert.match(u.html(),/Getting Paid!/);
 u.click('detail',JSON.stringify(['card',9,'Getting Paid!']));assert.doesNotMatch(u.html(),/<small>Played<\/small>|<small>Sold<\/small>|Recorded base CP cost/);
 assert.match(u.html(),/Drawn from deck/);
 u.click('home');u.click('global-page','cards');assert.ok(options(u.html(),'cardMetric').includes('Spell cast')); // global comparisons unchanged
});
test('outcome, damage-source, dice and payment choices offer only current hero records and fall back safely',()=>{
 const u=controller(make());u.c.open('ninja');u.click('profile-tab','combat');
 assert.deepEqual(options(u.html(),'combatMetric'),['Damage dealt','Damage received']);assert.deepEqual(options(u.html(),'combatCategory'),['','Offensive ability (combined)']);
 u.change('combatMetric','Damage received');assert.deepEqual(options(u.html(),'combatCategory'),['','Status effect']);assert.doesNotMatch(u.html(),/<strong>Offensive ability \(combined\)<\/strong>/);
 u.change('combatCategory','Status effect');u.change('combatMetric','Damage dealt');assert.equal(selected(u.html(),'combatCategory'),'');
 u.click('profile-tab','dice');assert.deepEqual(options(u.html(),'diceKind'),['all','0']);assert.deepEqual(options(u.html(),'mechanicResult'),['combined','wins']);
 u.change('diceKind','3');assert.equal(selected(u.html(),'diceKind'),'all');
 u.click('profile-tab','cp');assert.deepEqual(options(u.html(),'cpKind'),['all','0']);u.change('cpKind','1');assert.equal(selected(u.html(),'cpKind'),'all');
 u.click('profile-tab','status');assert.match(u.html(),/Own effects/);assert.match(u.html(),/Received effects/);assert.doesNotMatch(u.html(),/Removal actions|Other acquired \/ uncertain/);
 u.change('mechanicResult','losses');assert.deepEqual(options(u.html(),'mechanicResult'),['combined','wins']);assert.equal(selected(u.html(),'mechanicResult'),'combined');
 u.click('profile-tab','events');assert.deepEqual(options(u.html(),'eventView'),['summary','dice','damage','cards','cp']);
 u.change('eventView','dice');assert.deepEqual(options(u.html(),'eventKind'),['all','0','3']);u.change('eventOwner','own');assert.deepEqual(options(u.html(),'eventKind'),['all','0']);
});
test('profile browser contains all portrait/name buttons grouped by set, stores open state and expands search matches',()=>{
 const u=controller(make());u.click('global-page','characters');let h=u.html();
 assert.equal((h.match(/data-stats-character-set=/g)??[]).length,sets.length);
 assert.equal((h.match(/class="stats-list-row stats-character-button"/g)??[]).length,heroes.length);
 assert.equal((h.match(/class="hero-portrait hero-portrait-medium"/g)??[]).length,heroes.length);
 assert.doesNotMatch(h,/Show 10 more/);
 const set=sets.find(s=>s.heroes.some(h=>h.id==='ninja'));
 u.toggle(set.id,true);assert.match(u.html(),new RegExp('data-stats-character-set="'+set.id+'" open'));
 u.click('hero','ninja');u.click('back');assert.match(u.html(),new RegExp('data-stats-character-set="'+set.id+'" open'));
 u.search('Doctor Strange');assert.match(u.html(),/1 character · 1 set/);assert.match(u.html(),/stats-character-set" data-stats-character-set="[^"]+" open/);assert.doesNotMatch(u.html(),/data-id="ninja"/);
 u.search('');assert.match(u.html(),new RegExp('data-stats-character-set="'+set.id+'" open'));
});
test('empty profiles have no fabricated metric sorts; existing record is unchanged, covered zero failures remains valid',()=>{
 const data=make(),before=structuredClone(data),u=controller(data);u.c.open('barbarian');u.click('profile-tab','cards');assert.equal(options(u.html(),'cardMetric').length,0);
 u.click('profile-tab','combat');assert.equal(options(u.html(),'combatMetric').length,0);
 u.click('profile-tab','dice');assert.equal(options(u.html(),'diceKind').length,0);
 u.click('profile-tab','cp');assert.equal(options(u.html(),'cpKind').length,0);
 u.c.open('ninja');u.click('profile-tab','abilities');u.click('detail','Shadow Strike');assert.match(u.html(),/<small>Failed<\/small><strong>0<\/strong>/);
 assert.deepEqual(profileContext(calculateStatistics(data.matches).rows.get('ninja'),{mechanicResult:'draws'},'status').mechanicResult,'combined');
 assert.deepEqual(data,before);assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(data))),data);
});
