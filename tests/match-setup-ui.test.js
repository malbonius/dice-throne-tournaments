import test from 'node:test';
import assert from 'node:assert/strict';
import {matchController} from '../src/match-ui.js';
import {sets} from '../src/catalogue.js';
import {empty} from '../src/domain.js';
import {newMatch} from '../src/matches.js';

// Exercise the real controller listeners with a minimal form/DOM harness.
function harness(t){
 const oldWindow=globalThis.window;
 globalThis.window={scrollTo(){}};
 t.after(()=>{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;});
 const listeners={},nodes=new Map(),d=empty();
 const values={hero0:{value:'barbarian'},hero1:{value:'loki'},bestOf:{value:'3'},allowDraw:{checked:true},rated:{checked:false},startingHealth0:{value:'40'},startingHealth1:{value:'50'},starterId:{value:'barbarian'},notes:{value:'Keep these settings'}};
 const form={elements:{...values,namedItem:n=>values[n]}};
 let formReady=false;
 const root={addEventListener:(k,fn)=>listeners[k]=fn,querySelector:q=>{if(q==='#match-config')return formReady?form:null;if(!nodes.has(q))nodes.set(q,{textContent:''});return nodes.get(q);}};
 const ui=matchController({root,getData:()=>d,commit:async fn=>{fn(d);return true;},refresh:()=>{},isActive:()=>true});
 const click=(action,id)=>listeners.click({target:{closest:()=>({dataset:{matchAction:action,id}})}});
 const change=(name,value)=>listeners.change({target:{name,value,dataset:{}}});
 const hero=(id,checked)=>listeners.change({target:{dataset:{pool:id},checked}});
 return {ui,click,change,hero,nodes,d,form,values,listeners,ready:()=>{formReady=true;}};
}
const section=(html,set)=>html.split(`data-pool-count="${set.id}"`)[1].split('</div></div>')[0];
const checkedIds=html=>[...html.matchAll(/data-pool="([^"]+)" checked/g)].map(m=>m[1]);

test('standalone match rating wording matches tournament setup; set controls only appear in custom mode',async t=>{
 const h=harness(t);await h.click('new-match');h.ready();
 assert.match(h.ui.render(),/Rated match \(include in Elo\)/);
 assert.doesNotMatch(h.ui.render(),/eligible for future Elo|pool-toggle-set/);
 h.change('poolMode','set');assert.doesNotMatch(h.ui.render(),/pool-toggle-set/);
 h.change('poolMode','custom');assert.equal((h.ui.render().match(/data-match-action="pool-toggle-set"/g)||[]).length,sets.length);
 for(const s of sets){assert.match(section(h.ui.render(),s),/Clear set/);}
});
test('custom set toggles preserve other sets and current match settings; partial set selects all',async t=>{
 const h=harness(t);await h.click('new-match');h.ready();h.change('poolMode','custom');
 const first=sets[0],second=sets[1];
 await h.click('pool-none');assert.equal(checkedIds(h.ui.render()).length,0);
 await h.click('pool-toggle-set',first.id);assert.deepEqual(checkedIds(h.ui.render()),first.heroes.map(x=>x.id));
 assert.match(section(h.ui.render(),first),/Clear set/);assert.match(section(h.ui.render(),second),/Select set/);
 h.hero(first.heroes[0].id,false);
 assert.equal(h.nodes.get(`[data-match-action="pool-toggle-set"][data-id="${first.id}"]`).textContent,'Select set');
 assert.equal(h.nodes.get(`[data-pool-count="${first.id}"]`).textContent,`${first.name} (7/8)`);
 assert.equal(h.nodes.get('summary').textContent,'Random selection pool (7)');
 await h.click('pool-toggle-set',first.id);await h.click('pool-toggle-set',second.id);
 assert.equal(checkedIds(h.ui.render()).length,16);
 await h.click('pool-toggle-set',first.id);assert.deepEqual(checkedIds(h.ui.render()),second.heroes.map(x=>x.id));
 assert.match(h.ui.render(),/Random selection pool \(8\)/);
 assert.match(h.ui.render(),/Keep these settings/);assert.match(h.ui.render(),/name="startingHealth0"[^>]+value="40"/);
 assert.match(h.ui.render(),/name="rated"\s*>Rated match \(include in Elo\)/);
 await h.click('random-both');const html=h.ui.render();const selected=[...html.matchAll(/<select name="hero[01]">([\s\S]*?)<\/select>/g)].map(m=>m[1].match(/value="([^"]+)" selected/)?.[1]);
 assert.equal(selected.length,2);assert.equal(new Set(selected).size,2);assert.ok(selected.every(id=>second.heroes.some(x=>x.id===id)));
 await h.click('pool-all');assert.equal(checkedIds(h.ui.render()).length,45);
});

test('matchup panels use card backs and match lists and result choices retain portrait icons',async t=>{
 const h=harness(t);
 await h.click('new-match');
 h.ready();
 h.change('hero0','barbarian');
 h.change('hero1','loki');
 assert.match(h.ui.render(),/match-choice-portrait"><img[^>]+assets\/card-backs\/barbarian\.webp/);
 assert.match(h.ui.render(),/match-choice-portrait"><img[^>]+assets\/card-backs\/loki\.webp/);
 const m=newMatch({entrantIds:['headless-horseman','spider-man']});
 h.d.matches.push(m);
 h.ui.reset();
 assert.match(h.ui.render(),/matchup-portraits"[^>]*><img[^>]+assets\/portraits\/headless-horseman\.webp/);
 h.ui.open(m.id);
 assert.match(h.ui.render(),/match-score"><div><img[^>]+assets\/card-backs\/headless-horseman\.webp/);
 assert.match(h.ui.render(),/assets\/card-backs\/spider-man\.webp/);
 assert.match(h.ui.render(),/class="row match-actions">\s*<button[^>]+data-match-action="play-offline" class="primary"[^>]*>Play in Dice Throne Offline<\/button>\s*<button[^>]+data-match-action="add-game" class=""[^>]*>Record result<\/button>/);
 m.startingHealth[0]=61;
 assert.doesNotMatch(h.ui.render(),/data-match-action="play-offline"/);
 assert.match(h.ui.render(),/data-match-action="add-game" class="primary"/);
 await h.click('add-game');
 assert.match(h.ui.render(),/outcome-label"><img[^>]+assets\/portraits\/headless-horseman\.webp/);
});
