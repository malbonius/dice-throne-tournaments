// Mobile-friendly, ephemeral generator workspace; no writes until Apply.
import {heroes,sets,heroById} from './catalogue.js';
import {portrait} from './portraits.js';
import {FORMATS} from './formats.js';
import {POOL_CRITERIA,criterionName,RATING_MODES,allocationMethods,defaultPoolConfig,entryPoolData,poolEligible,selectEntryPool,allocateEntryPool,bracketOpening,criterionSummary,allocationSummary} from './entry-pool.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(action,label,attrs='',cls='')=>`<button type="button" data-entry-pool-action="${action}" class="${cls}" ${attrs}>${esc(label)}</button>`;
const opt=(v,label,selected)=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(label)}</option>`;
const select=(key,label,items,value,attrs='')=>`<label>${esc(label)}<select data-entry-pool-field="${key}" ${attrs}>${items.map(([id,name])=>opt(id,name,value)).join('')}</select></label>`;
const number=(key,label,value,min,max,attrs='')=>`<label>${esc(label)}<input type="number" min="${min}" max="${max}" step="1" value="${esc(value)}" data-entry-pool-field="${key}" ${attrs}></label>`;
const check=(field,value,label,on,attrs='')=>`<label class="check"><input type="checkbox" data-entry-pool-field="${field}" value="${esc(value)}" ${on?'checked':''} ${attrs}>${label}</label>`;
const name=id=>heroById.get(id)?.name??id;
const heroLabel=id=>portrait(id)+esc(name(id));
const toggle=(a,id,on)=>on?[...new Set([...a,id])]:a.filter(x=>x!==id);
const fmt=n=>Number(n).toLocaleString('en-GB',{maximumFractionDigits:1});
const labelFor=k=>k==='locked'?'Locked entrant':criterionName.get(k);

export function entryPoolController({root,getData,getTournament,apply,refresh,isActive}){
 let workspace=null,cache=null,working=false;
 const isOpen=t=>!!workspace&&workspace.id===t?.id&&isActive();
 const clear=()=>{workspace=null;cache=null;};
 const sync=t=>{if(workspace&&!isOpen(t))clear();};
 const statistics=()=>{const data=getData(),id=workspace.id;if(cache?.data!==data||cache.id!==id)cache={data,id,stats:entryPoolData(data,id)};return cache.stats;};
 const remember=()=>{if(workspace)for(const el of root.querySelectorAll?.('[data-pool-disclosure]')??[])workspace.open[el.dataset.poolDisclosure]=el.open;};
 const redraw=()=>{refresh();};
 const invalidate=()=>{workspace.plan=null;workspace.allocated=null;workspace.source=null;workspace.error='';};
 const clearAllocation=()=>{workspace.allocated=null;workspace.error='';};
 const fresh=w=>w.source===getData();
 const canAllocate=w=>w.plan?.complete&&fresh(w);
 const goTo=(w,screen)=>{w.screen=screen;w.error='';redraw();globalThis.window?.scrollTo?.(0,0);};
 const setGroupCount=c=>{if(c.format==='knockout')c.groupCount=1;else if(Number.isInteger(c.total)&&c.total>=2)c.groupCount=Math.max(1,Math.min(Math.floor(c.total/2),c.groupCount||1));};
 function open(t){if(t?.status!=='draft')return;workspace={id:t.id,screen:'pool',config:defaultPoolConfig(t),plan:null,allocated:null,source:null,error:'',open:{eligibility:false,heroes:false},lockCredits:new Map()};cache=null;redraw();}
 function reallocate(){
  const w=workspace,c=w.config;
  if(!canAllocate(w)){w.error='Return to step 1 and generate a fresh complete pool.';w.allocated=null;return;}
  try{
   w.allocated={...w.plan,format:c.format,groupCount:c.format==='knockout'?1:c.groupCount,allocation:c.allocation,groups:allocateEntryPool(w.plan.ids,c,statistics())};
   w.error='';
  }catch(e){w.error=e.message;w.allocated=null;}
 }
 function generate(){
  const w=workspace;
  w.allocated=null;
  try{w.plan=selectEntryPool(w.config,statistics());w.source=getData();w.error='';}
  catch(e){w.error=e.message||'Unable to generate entry pool.';w.plan=null;w.source=null;}
 }
 // When locking a generated hero, credit its original fixed quota. A
 // manually locked hero is separate. Keep zero-count rows editable so unlock
 // can restore the exact quota without disturbing other rule priorities.
 function releaseLockCredit(w,id){const rule=w.lockCredits.get(id);if(rule&&w.config.rules.includes(rule)&&rule.count!==null)rule.count++;w.lockCredits.delete(id);}
 function replaceLocks(w,next){for(const id of w.config.locked)if(!next.includes(id))releaseLockCredit(w,id);w.config.locked=next;}
 function ruleEditor(c,r,i){
  const last=i===c.rules.length-1,remaining=r.count===null,attrs=`data-index="${i}"`;
  const options=POOL_CRITERIA.map(([category,items])=>`<optgroup label="${esc(category)}">${items.map(([key,label])=>opt(key,label,r.criterion)).join('')}</optgroup>`).join('');
  return `<div class="group-card pool-rule"><div class="row spread"><strong>Priority ${i+1}</strong><div class="row pool-rule-actions">${btn('rule-up','↑',`${attrs} ${i===0||remaining?'disabled':''} aria-label="Move criterion up"`)}${btn('rule-down','↓',`${attrs} ${last||c.rules[i+1].count===null?'disabled':''} aria-label="Move criterion down"`)}${btn('remove-rule','Remove',attrs,'danger')}</div></div>
   <label>Criterion<select data-entry-pool-field="criterion" ${attrs} aria-describedby="pool-criterion-help-${i}">${options}</select></label>
   <p class="muted pool-explanation" id="pool-criterion-help-${i}">${esc(criterionSummary(r.criterion,c))}</p>
   ${remaining?'<p class="muted">Fill all seats left after previous rules.</p>':number('quota','Additional places',r.count,0,45,attrs)}
   ${last?check('remaining','1','Fill remaining places',remaining,attrs):''}</div>`;
 }
 function shortage(p){
  const short=p.reports.filter(r=>r.shortfall>0);
  return short.length?`<div class="notice"><strong>Criteria with insufficient eligible heroes</strong><ul>${short.map(r=>`<li>${esc(labelFor(r.criterion))}: ${r.selected} of ${r.requested} selected. ${esc(r.note)}</li>`).join('')}</ul>${p.complete?'The final remaining-places rule has filled the shortfall. Review the results before confirming the pool.':'Adjust the filters or quotas, or add a final remaining-places rule.'}</div>`:'';
 }
 function selectedHeroes(w,editable){
  const p=w.plan,c=w.config,section=editable?'preview':'confirmed';
  return `<details class="pool-disclosure" data-pool-disclosure="${section}" ${editable?w.open.preview===false?'':'open':w.open.confirmed?'open':''}><summary>Selected heroes and reasons (${p.entries.length})</summary>
  <div class="pool-selected">${p.entries.map(e=>`<div class="pool-selected-row"><div>${heroLabel(e.id)} <strong>${esc(labelFor(e.criterion))}</strong><small>${esc(e.detail)}</small></div>${editable?btn(c.locked.includes(e.id)?'unlock-preview':'lock-preview',c.locked.includes(e.id)?'Unlock':'Lock',`data-id="${esc(e.id)}"`):''}</div>`).join('')}</div></details>`;
 }
 function selectionPreview(w){
  const p=w.plan;if(!p)return '';
  const stale=!fresh(w);
  return `<section class="group-card pool-preview"><h3>Preview · ${p.ids.length} / ${p.total} entrants</h3>
  ${stale?'<p class="notice error">Locks, criteria or local records changed. Generate a fresh preview before continuing.</p>':''}
  ${shortage(p)}
  ${!p.complete?`<p class="notice error">${p.total-p.ids.length} places still unfilled. Complete the pool before proceeding.</p>`:''}
  <div class="pool-report">${p.reports.map(r=>`<div><span>${esc(labelFor(r.criterion))}</span><strong>${r.selected}/${r.requested}</strong></div>`).join('')}</div>
  ${selectedHeroes(w,true)}
  <div class="row pool-apply">${btn('confirm-pool','Confirm pool & continue',!canAllocate(w)?'disabled':'','primary')}</div>
  </section>`;
 }
 function allocationPreview(w,s){
  const p=w.allocated,c=w.config;if(!p)return '';
  const stale=!fresh(w),avg=members=>members.length?fmt(members.reduce((n,id)=>n+s.rows.get(id).rating,0)/members.length):'—';
  const unseen=members=>members.reduce((n,id,i)=>n+members.slice(i+1).filter(other=>!(s.rows.get(id).byOpponent.get(other)?.played)).length,0);
  return `<section class="group-card pool-preview"><h3>${p.format==='knockout'?'Bracket preview':'Group allocation preview'}</h3>
  ${p.format==='knockout'?
   `<p class="muted">Opening pairings; automatic advances are shown as byes.</p>
    <details class="pool-disclosure" data-pool-disclosure="seeds" ${c.allocation==='manual'||w.open.seeds?'open':''}><summary>Seed order (${p.ids.length})</summary><ol class="pool-seeds">${p.groups[0].map((id,i)=>`<li><span>${heroLabel(id)}</span>${c.allocation==='manual'?`<div class="row">${btn('seed-up','↑',`data-index="${i}" ${i===0?'disabled':''} aria-label="Move ${esc(name(id))} up"`)}${btn('seed-down','↓',`data-index="${i}" ${i===p.ids.length-1?'disabled':''} aria-label="Move ${esc(name(id))} down"`)}</div>`:''}</li>`).join('')}</ol></details><div class="pool-opening">${bracketOpening(p.groups[0]).map(([a,b])=>`<div>${a?heroLabel(a):'Bye'} <small>vs</small> ${b?heroLabel(b):'Bye'}</div>`).join('')}</div>`:
   c.allocation==='manual'?`<p class="notice">${p.groupCount} empty groups will be created. Allocate all ${p.ids.length} selected heroes manually on the next screen.</p>`:
   `<div class="pool-group-grid">${p.groups.map((g,i)=>`<details class="group-card" data-pool-disclosure="group-${i}" ${w.open['group-'+i]===false?'':'open'}><summary>Group ${i+1} · ${g.length} heroes</summary><small>Average Elo: ${avg(g)} · ${unseen(g)} unplayed pairings</small><ul>${g.map(id=>`<li>${heroLabel(id)}</li>`).join('')}</ul></details>`).join('')}</div>`}
  <div class="row pool-apply">${btn('apply','Apply pool and allocation',stale?'disabled':'','primary')}</div>
  </section>`;
 }
 function renderAllocation(w,s){
  const c=w.config,p=w.plan,stale=!fresh(w),validCount=Number.isInteger(c.groupCount)&&c.groupCount>=1&&c.groupCount<=Math.floor(p.ids.length/2);
  return `<p class="notice"><strong>${p.ids.length} entrants confirmed.</strong> Allocation changes cannot change these heroes.</p>
  ${selectedHeroes(w,false)}
  ${shortage(p)}
  ${stale?'<p class="notice error">Local records changed. Return to step 1 and generate a fresh pool.</p>':''}
  <div class="two">${select('format','Stage format',Object.entries(FORMATS),c.format)}${c.format==='knockout'?'':number('groupCount','Number of groups',c.groupCount,1,Math.floor(p.ids.length/2))}</div>
  <p class="muted">${c.format==='knockout'?'Single bracket; no separate groups.':validCount?`${c.groupCount} groups, target sizes ${Math.floor(p.ids.length/c.groupCount)}–${Math.ceil(p.ids.length/c.groupCount)}`:'Choose a group count with at least two entrants per group.'}</p>
  ${select('allocation',c.format==='knockout'?'Seed allocation':'Group allocation',allocationMethods(c.format),c.allocation,'aria-describedby="pool-allocation-help"')}
  <p class="muted pool-explanation" id="pool-allocation-help">${esc(allocationSummary(c.format,c.allocation))}</p>
  ${['balancedElo','strength'].includes(c.allocation)||c.format==='knockout'&&['sets','unexplored'].includes(c.allocation)?'<small class="muted">Unrated heroes use the provisional starting Elo of 1500 for allocation only.</small>':''}
  ${w.error?`<p class="notice error" role="alert">${esc(w.error)}</p>`:''}
  <div class="row">${btn('back-to-pool','← Edit entry pool')}${btn('reallocate',w.allocated?'Regenerate allocation':c.format==='knockout'?'Preview bracket':'Preview groups',stale||c.format!=='knockout'&&!validCount?'disabled':'','primary')}</div>
  ${allocationPreview(w,s)}`;
 }
 function render(t){
  if(!isOpen(t))return btn('open','Automatic entry pool','','primary');
  const w=workspace,c=w.config,s=statistics(),isAllocation=w.screen==='allocation';
  const header=`<div class="pool-workspace" data-entry-pool><div class="row spread"><h2>Automatic entry pool</h2>${btn('close',isAllocation?'Cancel generator':'Back to manual selection')}</div><div class="pool-step-indicator" aria-label="Generator progress"><span ${!isAllocation?'aria-current="step"':''}>1. Establish pool</span><span ${isAllocation?'aria-current="step"':''}>2. Allocate groups</span></div>`;
  if(isAllocation)return header+`<h3>Step 2 · Allocate groups or seeds</h3>${renderAllocation(w,s)}</div>`;
  const eligible=poolEligible(c,s),explicit=c.rules.reduce((n,r)=>n+(r.count??0),0),left=c.total-c.locked.length-explicit,remaining=c.rules.some(r=>r.count===null);
  const open=key=>w.open[key]?'open':'';
  return header+`<h3>Step 1 · Establish your pool</h3>
  <p class="muted">Choose the entrants first. Format, groups and seeding are decided in step 2. Neither step changes the draft until you apply the final preview.</p>
  ${number('total','Total entrants',c.total,2,45)}
  <details class="pool-disclosure" data-pool-disclosure="eligibility" ${open('eligibility')}><summary>Eligibility and statistics · ${eligible.length} eligible</summary>
  ${select('ratingMode','Rating eligibility',RATING_MODES,c.ratingMode)}
  <div class="two">${number('minMatches','Minimum completed matches',c.minMatches,1,10000)}${select('recentWindow','Recent form window',[[5,'Last 5 matches'],[10,'Last 10 matches']],c.recentWindow)}</div>
  ${number('targetElo','Target Elo for closest-target rule',c.targetElo,0,10000)}
  <p class="muted">Win rate uses completed series; recent form counts draws as half a win. Recent-form and rating-movement criteria require their full sample. Unrated heroes do not qualify for Elo selection unless you explicitly include their provisional 1500 rating.</p>
  <h3>Eligible sets</h3><div class="row">${btn('all-sets','All sets')}${btn('no-sets','Clear sets')}</div>
  <div class="pool-sets">${sets.map(set=>check('set',set.id,esc(set.name),c.setIds.includes(set.id))).join('')}</div>
  <p class="muted">Group-finish rankings use completed normalised group positions. Titles are unambiguous tournament titles, not match wins or group wins.</p></details>
  <details class="pool-disclosure" data-pool-disclosure="heroes" ${open('heroes')}><summary>Locks and exclusions · ${c.locked.length} locked · ${c.excluded.length} excluded</summary>
  <div class="row">${btn('lock-current',`Lock current selection (${t.entrantIds.length})`,t.entrantIds.length>c.total?'disabled':'')}${btn('clear-locks','Clear locks')}${btn('clear-exclusions','Clear exclusions')}</div>
  <p class="muted">Lock the heroes you want to guarantee a place. Excluded heroes are unavailable. Locks must still satisfy set and rating filters.</p>
  ${sets.map(set=>`<details class="pool-disclosure pool-hero-set" data-pool-disclosure="hero-${set.id}" ${open('hero-'+set.id)}><summary>${esc(set.name)}</summary>${set.heroes.map(h=>`<div class="pool-hero-row"><span>${heroLabel(h.id)}</span>${check('lock',h.id,'Lock',c.locked.includes(h.id))}${check('exclude',h.id,'Exclude',c.excluded.includes(h.id))}</div>`).join('')}</details>`).join('')}
  </details>
  <div class="row spread"><h3>Selection quotas</h3>${btn('add-rule','+ Add criterion')}</div>
  <p class="muted">Rules run in priority order. Each new rule selects from the remaining eligible heroes. Locking a generated hero credits its fixed quota; locked heroes and additional places count towards the total. A final remaining-places rule may fill shortages from earlier criteria; the preview reports them.</p>
  <p class="notice"><strong>${c.locked.length} locked + ${explicit} fixed = ${c.locked.length+explicit} / ${c.total}</strong><br>${left<0?'Over capacity by '+(-left):remaining?left+' planned remaining places':left+' places not allocated'}</p>
  ${c.rules.map((r,i)=>ruleEditor(c,r,i)).join('')}
  ${w.error?`<p class="notice error" role="alert">${esc(w.error)}</p>`:''}
  <div class="row">${btn('generate',w.plan?'Regenerate preview':'Generate preview',working?'disabled':'','primary')}</div>
  ${selectionPreview(w)}
  </div>`;
 }
 root.addEventListener('click',async e=>{
  const b=e.target.closest('[data-entry-pool-action]');if(!b||!isActive()||working)return;
  const action=b.dataset.entryPoolAction,t=getTournament();
  if(action==='open'){open(t);return;}
  if(!isOpen(t))return;
  remember();const w=workspace,c=w.config,i=Number(b.dataset.index),id=b.dataset.id;
  const allocationActions=['back-to-pool','reallocate','seed-up','seed-down','apply'];
  if(action!=='close'&&(w.screen==='allocation')!==allocationActions.includes(action))return;
  switch(action){
   case'close':clear();redraw();return;
   case'all-sets':c.setIds=sets.map(set=>set.id);break;
   case'no-sets':c.setIds=[];break;
   case'lock-current':if(t.entrantIds.length<=c.total){replaceLocks(w,[...t.entrantIds]);c.excluded=c.excluded.filter(id=>!c.locked.includes(id));}break;
   case'clear-locks':replaceLocks(w,[]);break;
   case'clear-exclusions':c.excluded=[];break;
   case'lock-preview':if(heroById.has(id)&&!c.locked.includes(id)&&c.locked.length<c.total){const entry=w.plan?.entries.find(e=>e.id===id),rule=c.rules[entry?.ruleIndex];if(rule&&rule.count!==null&&rule.count>0){rule.count--;w.lockCredits.set(id,rule);}c.locked=toggle(c.locked,id,true);c.excluded=toggle(c.excluded,id,false);w.source=null;w.allocated=null;w.error='';}redraw();return;
   case'unlock-preview':replaceLocks(w,toggle(c.locked,id,false));w.source=null;w.allocated=null;w.error='';redraw();return;
   case'add-rule':if(c.rules.length<45){const last=c.rules.at(-1);if(last?.count===null)c.rules.splice(c.rules.length-1,0,{criterion:'random',count:1});else c.rules.push({criterion:'random',count:null});}break;
   case'remove-rule':if(c.rules[i])c.rules.splice(i,1);break;
   case'rule-up':case'rule-down':{
    const j=i+(action==='rule-up'?-1:1);if(c.rules[i]&&c.rules[j]&&c.rules[i].count!==null&&c.rules[j].count!==null)[c.rules[i],c.rules[j]]=[c.rules[j],c.rules[i]];break;
   }
   case'generate':generate();redraw();return;
   case'confirm-pool':if(!canAllocate(w)){w.error='Generate a fresh complete pool before continuing.';redraw();return;}setGroupCount(c);goTo(w,'allocation');return;
   case'back-to-pool':goTo(w,'pool');return;
   case'reallocate':reallocate();redraw();return;
   case'seed-up':case'seed-down':{
    const seeds=w.allocated?.groups[0],j=i+(action==='seed-up'?-1:1);
    if(c.format==='knockout'&&c.allocation==='manual'&&seeds?.[i]&&seeds[j]&&w.source===getData())[seeds[i],seeds[j]]=[seeds[j],seeds[i]];
    redraw();return;
   }
   case'apply':{
    if(!canAllocate(w)||!w.allocated){w.error='Confirm a fresh complete pool and preview its allocation before applying.';redraw();return;}
    working=true;try{if(await apply(t.id,structuredClone(w.allocated)))clear();else if(workspace===w)w.error='The draft was not updated. Review the preview and try again.';}catch(err){w.error=err.message||'The draft was not updated.';}finally{working=false;redraw();}return;
   }
   default:return;
  }
  invalidate();redraw();
 });
 root.addEventListener('change',e=>{
  const el=e.target,field=el.dataset.entryPoolField;if(!field||!isOpen(getTournament())||working)return;
  remember();const c=workspace.config,i=Number(el.dataset.index),value=el.value,checked=el.checked;
  if((workspace.screen==='allocation')!==['groupCount','format','allocation'].includes(field))return;
  switch(field){
   case'total':c.total=value===''?0:Number(value);setGroupCount(c);break;
   case'groupCount':c.groupCount=Number(value);clearAllocation();redraw();return;
   case'format':c.format=value;setGroupCount(c);if(!allocationMethods(value).some(([id])=>id===c.allocation))c.allocation='random';clearAllocation();redraw();return;
   case'allocation':c.allocation=value;clearAllocation();redraw();return;
   case'ratingMode':c.ratingMode=value;break;
   case'minMatches':case'recentWindow':case'targetElo':c[field]=value===''?0:Number(value);break;
   case'set':c.setIds=toggle(c.setIds,value,checked);break;
   case'lock':replaceLocks(workspace,toggle(c.locked,value,checked));if(checked)c.excluded=toggle(c.excluded,value,false);break;
   case'exclude':c.excluded=toggle(c.excluded,value,checked);if(checked)replaceLocks(workspace,toggle(c.locked,value,false));break;
   case'criterion':if(c.rules[i])c.rules[i].criterion=value;break;
   case'quota':if(c.rules[i])c.rules[i].count=Number(value);break;
   case'remaining':if(i===c.rules.length-1&&c.rules[i])c.rules[i].count=checked?null:Math.max(0,c.total-c.locked.length-c.rules.slice(0,-1).reduce((n,r)=>n+(r.count??0),0));break;
   default:return;
  }
  invalidate();redraw();
 });
 return {render,isOpen,sync,clear};
}
