import {performanceRows,metricSamples,rankAbilities,performanceMetrics,isUltimate} from './ability-statistics.js';
import {cardEffectiveness,combineCardEffects,cardEffectValue,cardOutcomeMetrics,cardDiceMetrics,movementUses} from './card-statistics.js';
import {defenceMetrics,defenceResult,defenceKey,defenceFormName,defenceFormRows,sumDefences,defenceRate,defenceCombined} from './defence-statistics.js';
import {boardFormNames,formResult,formEntries,formTransitions,formKey,formComparisonKey,formMetricOrder,formValue} from './form-statistics.js';
import {removalMetrics,removalResult} from './removal-statistics.js';
// Mobile-first, derived statistics views. Only the active route is rendered.
import {heroes,heroById,sets} from './catalogue.js';
import {portrait} from './portraits.js';
import {average,winRate,recentStreaks} from './statistics.js';
import {achievementColumns,calculateAchievements} from './achievements.js';
import {CARD_KINDS,CP_KINDS,DICE_KINDS,DETAIL_FIELDS} from './event-statistics.js';
import {mechanicPerformanceMetrics,mechanicPerformanceRows,mechanicPerformanceKey,mechanicCategories,mechanicMetrics,mechanicResult,sourceComparison,mechanicUtilisation,rowKey,mechanicMetricCoverage,mechanicMetricGames,heroMechanicEntries,auditedTokenMetric,mechanicMetricAmount,reductionMetric,reductionEffect} from './mechanic-statistics.js';
import {statusDirections,statusDirectionLabel,knownReceivedMetric,statusKey,isArmourEffect,armourNames} from './status-statistics.js';
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=id=>heroById.get(id)?.name??id;
const day=t=>new Date(t).toLocaleDateString('en-GB');
const fmt=n=>Number.isFinite(n)?n.toLocaleString('en-GB',{maximumFractionDigits:2}):'—';
const pct=n=>Number.isFinite(n)?(100*n).toFixed(1)+'%':'—';
const avg=m=>m?.count?fmt(average(m))+' (n='+m.count+')':'—';
const metricVal=(obj,k)=>Object.hasOwn(obj??{},k)?obj[k]:null;
const outcome=x=>({wins:'Win',losses:'Loss',draws:'Draw'})[x]??x;
const button=(action,label,id='',cls='')=>`<button type="button" class="${cls}" data-stats-action="${action}" data-id="${esc(id)}">${esc(label)}</button>`;
const opt=(items,v)=>items.map(([id,n])=>`<option value="${esc(id)}" ${String(v)===String(id)?'selected':''}>${esc(n)}</option>`).join('');
const select=(k,label,items,v)=>`<label>${esc(label)}<select data-stats-field="${k}">${opt(items,v)}</select></label>`;
const measure=(label,value,note='')=>`<div class="stats-mini-metric"><small>${esc(label)}</small><strong>${esc(value)}</strong>${note?`<small>${esc(note)}</small>`:''}</div>`;
const mini=entries=>`<div class="stats-mini-grid">${entries.map(e=>measure(...e)).join('')}</div>`;
const empty=(label='No recorded data in this selection.')=>`<p class="stats-empty muted">${esc(label)}</p>`;
const lines=entries=>`<dl class="stats-kv">${entries.map(([label,value,note])=>`<div><dt>${esc(label)}${note?`<small>${esc(note)}</small>`:''}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
const resultOptions=[['combined','All results'],['wins','Wins'],['losses','Losses'],['draws','Draws']];
const resultControl=state=>{const options=state.profileResultOptions??resultOptions;return options.length>1?select('mechanicResult','Game result',options,state.mechanicResult??'combined'):'';};
const chosen=(options,value,fallback)=>options.some(([key])=>key===value)?value:options.some(([key])=>key===fallback)?fallback:options[0]?.[0];
const relevantSelect=(key,label,options,value)=>options.length>0?select(key,label,options,value):'';
// Keep covered zero values (e.g. zero failed activations) distinct from missing
// counters. Movement/source criteria require actual recorded events/rows.
export function profileContext(r,state,tab){
 const has=(result)=>{
  const summary=(r.telemetryByResult[result]??r.telemetry).turnsTaken?.count??0,events=result==='combined'?r.events.games:r.events.byResult[result]?.natural?.count??0;
  const mechanic=mechanicResult(r.mechanics,result),rem=removalResult(r.removals,result);
  if(tab==='history')return r.gameSamples.some(g=>result==='combined'||g.result===result);
  if(tab==='status')return mechanic.statusRows.size>0||rem.rows.size>0||rem.sourceRows.size>0;
  if(tab==='mechanics')return heroMechanicEntries(mechanic).size>0||formResult(r.forms,result).games>0;
  if(tab==='cards')return summary>0||events>0||[...mechanic.rows.values()].some(v=>v.category==='Card')||rem.sourceRows.size>0;
  if(tab==='defences')return defenceResult(r.defences,result).games>0;
  if(tab==='abilities'||tab==='ultimates')return summary>0;
  if(tab==='combat')return summary>0||events>0||mechanic.rows.size>0;
  if(tab==='dice'||tab==='cp')return summary>0||events>0;
  return true;
 };
 const options=resultOptions.filter(([key])=>has(key));
 return {...state,profileResultOptions:options,mechanicResult:chosen(options,state.mechanicResult??'combined','combined')??'combined'};
}

const pageCoverage=(out,total)=>`<p class="stats-coverage">${out.games} covered games · ${out.turns} own turns${total===undefined?'':' · '+total+' total games'}.</p>`;
const phaseNote='Missing telemetry is not zero. Nominal bonuses and combined damage components are not additional settled damage. Historical source splits can be incomplete; individual audited outcomes use their own rate coverage.';
const phase5Coverage=r=>`${r.mechanics.games} of ${r.games.played} games have Phase 5 data`;
const sourceFields=['Damage dealt','Damage received','Health restored','Damage prevented','Self damage','Damage received (owner unknown)'];
const unitOptions=[['game','Per covered game'],['turn','Per own turn'],['total','Total']];
const unitValue=(n,g,t,u)=>n===null?null:u==='total'?n:u==='turn'?(t?n/t:null):(g?n/g:null);
const units=state=>state.measureUnit??'game';
const unitLabel=u=>unitOptions.find(([k])=>k===u)?.[1]??'Per covered game';
const searchQ=s=>String(s.browseQuery??'').toLocaleLowerCase().trim();
const matchesSearch=(x,s)=>String(x).toLocaleLowerCase().includes(searchQ(s));
const limit=s=>s.browseLimit??10;
const search=(s,label)=>`<label class="stats-search">${esc(label)}<input type="search" data-stats-search="browse" value="${esc(s.browseQuery??'')}" placeholder="Search…" autocomplete="off"></label>`;
function list(items,state,{label='Items',action='detail',searchable=true}={}){
 const found=items.filter(x=>matchesSearch(x.label,state));
 const shown=found.slice(0,limit(state));
 return `${searchable?search(state,'Search '+label.toLowerCase()):''}<p class="stats-coverage">${found.length} ${esc(label.toLowerCase())} · showing ${shown.length}</p>
 <div class="stats-list">${shown.map(x=>`<button type="button" class="stats-list-row" data-stats-action="${action}" data-id="${esc(x.key)}"><span class="stats-list-main"><strong>${esc(x.label)}</strong>${x.sub?`<small>${esc(x.sub)}</small>`:''}</span><span class="stats-list-value">${esc(x.value??'')}</span><span aria-hidden="true" class="stats-chevron">›</span></button>`).join('')}</div>
 ${!shown.length?empty('No matching entries.'):''}${found.length>shown.length?button('more','Show '+Math.min(10,found.length-shown.length)+' more','','stats-more'):''}`;
}
const dashboardEntry=(key,label,desc)=>({key,label,desc});
const matchRecordsTitle='Match & game records';
const personalBestsTitle='Personal bests';
const tournamentResultsTitle='Tournament results';
export const globalSections=[
 dashboardEntry('characters','Character profiles','Browse heroes by set'),
 dashboardEntry('overview','Overview','Coverage and trends'),dashboardEntry('rankings','Rankings & Elo','Performance rankings'),dashboardEntry('recent','Recent form','Current match streaks'),
 dashboardEntry('compare','Compare characters','Up to four heroes'),dashboardEntry('matrix','Match-up matrix','Head-to-head records'),
 dashboardEntry('combat','Combat & sources','Damage, healing and prevention'),dashboardEntry('abilities','Ability performance','Offensive, defensive and Ultimate abilities'),
 dashboardEntry('mechanics','Hero mechanics','Compare character-specific effects and resources'),
 dashboardEntry('cards','Cards','Usage and outcomes'),dashboardEntry('status','Status effects','Own, inflicted and received'),
 dashboardEntry('dice','Dice','Natural rolls and changes'),dashboardEntry('cp','Combat Points','Income and spending'),
 dashboardEntry('records',matchRecordsTitle,'Streaks, match-ups and best results'),dashboardEntry('achievements',tournamentResultsTitle,'Titles, group wins and placements'),
 dashboardEntry('history','Game history','Individual game records')
];
export const profileSections=[
 dashboardEntry('games','Performance','Results, averages and trends'),dashboardEntry('elo','Elo history','Rating changes'),dashboardEntry('recent','Recent form','Recent matches'),
 dashboardEntry('matchups','Match-ups','Records by opponent and set'),
 dashboardEntry('combat','Combat','Damage, healing and prevention'),dashboardEntry('abilities','Abilities','Offensive, defensive and Ultimate abilities'),
 dashboardEntry('mechanics','Hero mechanics','Character-specific effects, resources and board forms'),
 dashboardEntry('cards','Cards','Usage and outcomes'),dashboardEntry('status','Status effects','Own and opponent effects'),
 dashboardEntry('dice','Dice','Rolls and manipulation'),dashboardEntry('cp','Combat Points','Income and spending'),
 dashboardEntry('records',personalBestsTitle,'Records and streaks'),dashboardEntry('achievements',tournamentResultsTitle,'Titles, group wins and placements'),
 dashboardEntry('history','Game history','Individual game records')
];
const dashboardGroups=[
 {key:'results',label:'Results & rankings',global:['overview','rankings','recent'],profile:['games','elo','recent']},
 {key:'matchups',label:'Match-ups & comparisons',global:['compare','matrix'],profile:['matchups']},
 {key:'gameplay',label:'Gameplay',topics:[
  ['Combat & abilities',['combat','abilities','mechanics']],
  ['Cards & effects',['cards','status']],
  ['Dice & CP',['dice','cp']]
 ]},
 {key:'records',label:'Records & tournaments',pages:['records','achievements','history']}
];
function dashboard(sections,scope,expanded){
 const action=scope==='global'?'global-page':'profile-tab';
 const link=(id,shortcut=false)=>{
  const {label,desc}=sections.find(item=>item.key===id);
  return `<button type="button" class="stats-list-row${shortcut?' stats-dashboard-shortcut':''}" data-stats-action="${action}" data-id="${id}"><span class="stats-list-main"><strong>${esc(label)}</strong><small>${esc(desc)}</small></span><span class="stats-chevron" aria-hidden="true">›</span></button>`;
 };
 const links=pages=>pages.map(id=>link(id)).join('');
 const groups=dashboardGroups.map(({key,label,pages,topics,[scope]:scopedPages})=>{
  const destinations=scopedPages??pages;
  if(destinations?.length===1)return link(destinations[0],true);
  const content=topics
   ?`<div class="stats-dashboard-topics">${topics.map(([title,items])=>`<section><h2>${esc(title)}</h2><div class="stats-dashboard-links">${links(items)}</div></section>`).join('')}</div>`
   :`<div class="stats-dashboard-links">${links(destinations)}</div>`;
  return `<details class="stats-dashboard-group" name="stats-dashboard-${scope}" data-stats-group="${key}"${expanded===key?' open':''}><summary>${esc(label)}</summary>${content}</details>`;
 }).join('');
 return `<div class="stats-dashboard">${scope==='global'?link('characters',true):''}${groups}</div>`;
}
export function globalDashboard(stats,expanded){const all=[...stats.rows.values()];return mini([['Matches',stats.selected.length],['Games',all.reduce((n,r)=>n+r.games.played,0)/2],['Active heroes',all.filter(r=>r.played).length+' / 45']])+dashboard(globalSections,'global',expanded);}
export function profileDashboard(r,g,expanded){return mini([['Games',r.games.played],['Match win rate',pct(winRate(r))],['Elo (all-time)',g.ratedPlayed?Math.round(g.rating):'Unrated']])+dashboard(profileSections,'profile',expanded)+`<p class="stats-coverage">Telemetry: ${r.telemetryGames}/${r.games.played} summary · ${r.events.games} event · ${r.mechanics.games} mechanic games.</p>`;}
export function characterList(stats,state,history=false){
 const query=searchQ(state),groups=sets.map(set=>({set,members:set.heroes.filter(h=>matchesSearch(h.name+' '+set.name,state))})).filter(g=>g.members.length);
 const total=groups.reduce((n,g)=>n+g.members.length,0);
 return `${search(state,'Search characters')}<p class="stats-coverage">${total} ${total===1?'character':'characters'} · ${groups.length} ${groups.length===1?'set':'sets'}</p><div class="stats-character-sets">${groups.map(({set,members})=>`<details class="stats-character-set" data-stats-character-set="${esc(set.id)}" ${query||state.characterSetOpen?.[set.id]?'open':''}><summary><span>${esc(set.name)}</span><small>${members.length} / ${set.heroes.length}</small></summary><div class="stats-character-grid">${members.map(h=>`<button type="button" class="stats-list-row stats-character-button" data-stats-action="${history?'hero-history':'hero'}" data-id="${esc(h.id)}">${portrait(h.id,'medium')}<span class="stats-list-main"><strong>${esc(h.name)}</strong><small>${stats.rows.get(h.id).games.played} games</small></span><span class="stats-chevron" aria-hidden="true">›</span></button>`).join('')}</div></details>`).join('')}</div>${total?'':empty('No matching characters.')}`;
}
const statusNote='Own effects are native tokens held or used by this character, not proof of self-generation. Forgemaster armour is also available in Hero mechanics; the same outcomes are not added twice. Received effects include adverse effects observed on the hero and known grants from opponents; not every grant has an identified source. Non-native held effects are listed separately. Inflicted outcomes include recorded opponent grants and beneficial effects from adverse tokens on opponents. Stock changes, shared grants and spends are overlapping evidence, not additive. Audited outcome rates use only matches with the new tracking; older named totals are retained. Reduction of attack damage is distinct from prevention.';
const mechanicNote='Phase 5 only. '+phaseNote+' Balance changes are net observations; shared grants, removals and confirmed spends may overlap. Armour is shown in both Status effects and Hero mechanics, but counted only once in Combat. Named armour outcomes use the new armour-covered games; older numeric tiers supply only known start/end materials.';
const directionControl=(state,directions=statusDirections)=>`<div class="stats-direction" role="group" aria-label="Status effect direction">${directions.map(([k,v])=>`<button type="button" data-stats-action="direction" data-id="${k}" aria-pressed="${(state.direction??'own')===k}">${esc(v)}</button>`).join('')}</div>`;
const metricOrder=[...mechanicMetrics,knownReceivedMetric];
const effectSort=(a,b)=>(isArmourEffect(a)?'Armour '+armourNames.indexOf(a):a).localeCompare(isArmourEffect(b)?'Armour '+armourNames.indexOf(b):b);
const availableMetrics=r=>metricOrder.filter(k=>Object.hasOwn(r.totals,k));
const stockMetricLabel=k=>({'Observed increase':'Gained (observed)','Observed decrease':'Lost (observed)','Shared grants':'Recorded grants (includes transfers)'})[k]??k;
const armourMetricLabel=(name,k)=>(isArmourEffect(name)||['Skyward','Back Strike','Retribution'].includes(name))&&k==='Bonus damage (nominal)'?'Return damage (nominal)':isArmourEffect(name)&&k==='Starting stock'?'Games started with this armour':isArmourEffect(name)&&k==='Ending stock'?'Games ended with this armour':k;
const armourCoverageNote=(r,out)=>r.id==='forgemaster'&&(out.armourOwn.games||out.armourStock.size)?`<p class="stats-coverage">Armour outcomes: ${out.armourOwn.games} covered games · ${out.armourOwn.turns} own turns.</p>`:'';
function detailMetrics(r,out,hideShared=false){
 const keys=availableMetrics(r).filter(k=>!hideShared||k!=='Shared removals'),rate=mechanicUtilisation(r),u=keys.filter(k=>!['Starting stock','Ending stock','Observed increase','Observed decrease','Shared grants','Shared removals'].includes(k)),primary=(u.length?u:keys).slice(0,4);
 const armour=isArmourEffect(r.name),wind=r.name==='Wind Shear';
 const label=k=>hideShared?stockMetricLabel(armourMetricLabel(r.name,k)):armourMetricLabel(r.name,k);
 const outcomes=['Damage dealt','Damage prevented','Health restored','Damage received','Self damage','Damage received (owner unknown)','Bonus damage (nominal)','Prevention (nominal)'].filter(k=>keys.includes(k));
 const reductions=keys.filter(reductionMetric);
 const activity=['Observed increase','Observed decrease','Shared grants','Confirmed spends','Inflicted (known grant)',knownReceivedMetric].filter(k=>keys.includes(k));
 const tiles=ks=>mini(ks.map(k=>[label(k),fmt(r.totals[k]),r.events[k]+' recorded events']));
 const reductionSummary=reductions.length?'<h3>Damage reduction</h3>'+tiles(reductions):'';
 const summary=hideShared?
  `${outcomes.length||!reductions.length?'<h3>Damage, healing &amp; prevention</h3>'+(outcomes.length?tiles(outcomes):empty('No separately attributed outcomes recorded for this effect.')):''}${reductionSummary}${activity.length?'<h3>Token activity</h3>'+tiles(activity):''}`:
  tiles(primary.filter(k=>!reductionMetric(k)))+reductionSummary;
 return summary+(rate===null?'':`<p class="notice">Recorded roll success: ${pct(rate)} (${r.totals['Roll successes']??0}/${r.totals['Roll attempts']}).</p>`)+`<h3>Recorded metrics</h3>`+lines(keys.map(k=>{const c=mechanicMetricCoverage(out,r,k),amount=mechanicMetricAmount(r,k);return [label(k),fmt(r.totals[k]),`${r.events[k]} events · ${fmt(unitValue(amount,c.games,c.turns,'game'))}/game · ${fmt(unitValue(amount,c.games,c.turns,'turn'))}/own turn`+(armour||wind&&['Damage prevented','Prevention (nominal)'].includes(k)||auditedTokenMetric(r.name,k)||reductionMetric(k)?' · '+c.games+' covered games':'')+(auditedTokenMetric(r.name,k)&&amount!==r.totals[k]?' · '+fmt(amount)+' recorded in audit-covered games':'')];}))+(armour?'<p class="muted">Nominal armour effects are before mitigation or over-prevention; settled damage and prevention are credited only when attributable. Mixed effects stay pooled. Historic tiers contribute only known start/end materials.</p>':'')+(keys.some(k=>auditedTokenMetric(r.name,k))?`<p class="muted">Audited token outcomes: ${out.tokenAudit.games} covered games. Historical named totals remain visible; affected rates use only audit-covered games. Nominal bonuses are not additional settled damage. Mixed prevention remains pooled.</p>`:'')+(reductionEffect(r.name)?`<p class="muted">Damage reduction telemetry: ${out.reductionCoverage.games} covered games. Reduction is the settled decrease to attack damage before prevention. Beneficiary and affected attacker figures are two views of the same events. Combined capped effects are pooled where attribution is ambiguous.</p>`:'')+(wind?`<p class="muted">Wind Shear prevention telemetry: ${out.windShearPrevention.games} covered games. Historic named isolated damage is recovered, but old unlabelled prevention cannot be reconstructed. Nominal prevention is the offered amount, not necessarily actual prevented damage.</p>`:'');
}
const metricSummary=row=>{const keys=availableMetrics(row).filter(k=>k!=='Shared removals');const k=['Confirmed spends','Inflicted (known grant)',knownReceivedMetric,'Damage dealt','Damage received','Damage prevented','Damage reduced','Own attack damage reduced','Health restored','Bonus damage (nominal)','Prevention (nominal)','Observed increase','Shared grants','Roll attempts',...(isArmourEffect(row.name)?['Ending stock','Starting stock']:[])].find(k=>keys.includes(k))??keys[0];return {sub:row.games+' games with recorded activity',value:k?fmt(row.totals[k])+' '+armourMetricLabel(row.name,k).toLowerCase():Object.hasOwn(row.totals,'Shared removals')?'Legacy record':''};};

const removalCoverage=out=>`<p class="stats-coverage">Reason-specific removal telemetry: ${out.games} covered games · ${out.turns} own turns.</p>`;
const removalNote='Reason-specific removal figures use only games with the removal packet. Spent, natural resolution, expiry, explicit removal, transfer and unclassified decreases describe different token-loss causes. Actor credit and transfer receipt describe the same events from another perspective; do not add them to holder losses. Transfers caused by a card have their own actor totals, distinct from explicit discards/removals. Unclassified decreases include observed net changes without proven reasons. A successful transfer is counted only if the other hero actually gains the token. Transfer receipt unconfirmed identifies a known card/effect and actor that caused the token loss, but the recorded data does not establish receipt (including older delayed-grant recordings). It counts as targeting activity, not a confirmed successful transfer. Older Shared removals were mixed, not deliberate-removal totals.';
const removalViewControl=(state,options=[['tokens','By affected token'],['sources','By card / effect']])=>state.direction==='removed'&&options.length?select('removalView','View removal actions',options,state.removalView??'tokens'):'';
function statusItems(base,removals,state){
 const dir=state.direction??'own',sources=dir==='removed'&&state.removalView==='sources',out=new Map();
 if(dir!=='removed')for(const [key,r] of base.statusRows)if(r.direction===dir)out.set(key,{key,name:r.name,base:r});
 for(const [key,r] of (sources?removals.sourceRows:removals.rows))if(sources||r.direction===dir){const v=out.get(key)??{key,name:r.name};v.removal=r;out.set(key,v);}
 return out;
}
function removalDetail(row,out,{label='Token removal reasons',sources=false}={}){
 const heading=`<h3>${esc(label)}</h3>${removalCoverage(out)}`;
 if(!out.games)return heading+empty('No games with reason-specific removal telemetry. Older combined counts cannot be separated retrospectively.');
 if(!row)return heading+empty('No reason-specific removal activity recorded for this selection.');
 const keys=removalMetrics.filter(k=>Object.hasOwn(row.totals,k));
 const breakdown=[...row.breakdown].map(([k,v])=>{const [metric,detail]=JSON.parse(k);return [detail+' · '+metric,fmt(v[0]),v[1]+' events'];}).sort((a,b)=>a[0].localeCompare(b[0]));
 return heading+mini(keys.slice(0,4).map(k=>[k,fmt(row.totals[k]),row.events[k]+' events']))+lines(keys.map(k=>[k,fmt(row.totals[k]),row.events[k]+' events · '+fmt(unitValue(row.totals[k],out.games,out.turns,'game'))+'/covered game · '+fmt(unitValue(row.totals[k],out.games,out.turns,'turn'))+'/own turn']))+`<details class="stats-notes" ${breakdown.length<=5?'open':''}><summary>${sources?'Tokens affected':'Removing / transferring cards and effects'} (${breakdown.length})</summary>${lines(breakdown)}</details>`;
}
function statusListSummary(v,actor){
 const base=v.base?.totals??{},rem=v.removal?.totals??{};
 if(actor)return removalMetrics.filter(k=>Object.hasOwn(rem,k)).map(k=>fmt(rem[k])+' '+k.toLowerCase()).join(' · ');
 const summaries=[
  ['Observed increase','gained',base],
  ['Spent','spent',rem],
  ['Transferred out','transferred out',rem],
  ['Transferred in','transferred in',rem],
  ['Transfer receipt unconfirmed','transfer receipt unconfirmed',rem],
  ['Removed by opponent','removed by opponent',rem],
  ['Removed by self','removed by self',rem]
 ].filter(([k,,totals])=>Object.hasOwn(totals,k)).map(([k,l,totals])=>fmt(totals[k])+' '+l);
 if(summaries.length)return summaries.join(' · ');
 const k=removalMetrics.find(k=>Object.hasOwn(rem,k));
 return k?fmt(rem[k])+' '+k.toLowerCase():v.base?metricSummary(v.base).value:'';
}
function statusProfile(r,state){
 state=profileContext(r,state,'status');
 const base=mechanicResult(r.mechanics,state.mechanicResult),rem=removalResult(r.removals,state.mechanicResult);
 const directions=statusDirections.filter(([dir])=>dir==='removed'?rem.sourceRows.size>0||[...rem.rows.values()].some(v=>v.direction==='removed'):statusItems(base,rem,{...state,direction:dir}).size>0);
 const direction=chosen(directions,state.direction??'own','own')??'own';
 const removalViews=[['tokens','By affected token'],['sources','By card / effect']].filter(([key])=>key==='tokens'?[...rem.rows.values()].some(v=>v.direction==='removed'):rem.sourceRows.size>0);
 state={...state,direction,removalView:chosen(removalViews,state.removalView??'tokens','tokens')??'tokens'};
 const items=statusItems(base,rem,state),selected=items.get(state.detailKey),actor=direction==='removed',sources=actor&&state.removalView==='sources';
 const rows=[...items.values()].sort((a,b)=>effectSort(a.name,b.name));
 const legacy=selected?.base?.totals['Shared removals'];
 const scope=`${pageCoverage(base,r.games.played)}${armourCoverageNote(r,base)}<p class="muted">${phase5Coverage(r)}</p>${resultControl(state)}${!selected&&directions.length?directionControl(state,directions)+removalViewControl(state,removalViews):''}${button('export-status','Export base status CSV')}${button('export-removals','Export removal CSV')}`;
 if(selected)return `<h2>Status effects · ${esc(selected.name)}</h2>${scope}${selected.base?detailMetrics(selected.base,base,true):''}${isArmourEffect(selected.name)&&!selected.removal?'':removalDetail(selected.removal,rem,{label:actor?'Removal actions performed':'Token removal reasons',sources})}${legacy===undefined?'':`<details class="stats-notes"><summary>Legacy combined removal counter</summary><p>Shared removals: ${fmt(legacy)}. This mixed counter includes various causes and may overlap the newer reasons above.</p></details>`}<details class="stats-notes"><summary>How to interpret removals</summary><p>${esc(removalNote)}</p></details>`;
 return `<h2>Status effects</h2>${scope}${removalCoverage(rem)}${!base.games?empty('No Phase 5 games in this selection.'):list(rows.map(v=>{const summary=v.base?metricSummary(v.base):{sub:'Reason-specific removal record',value:''};return {key:v.key,label:v.name,sub:v.base?summary.sub:v.removal?v.removal.games+' games with removal / transfer activity':summary.sub,value:statusListSummary(v,actor)};}),state,{label:sources?'Removal sources':actor?'Removed tokens':'Effects'})}<details class="stats-notes"><summary>Ownership and removal definitions</summary><p>${esc(statusNote)}</p><p>${esc(removalNote)}</p></details>`;
}
// Actor rows contain one action credit per actual loss. Aggregate the
// breakdown by token (source selected) or by source (token selected), without
// adding the holder/recipient views of the same event.
function globalRemovalBreakdown(entries,key,sources){
 const totals=new Map();
 for(const {items} of entries){
  const row=items.get(key)?.removal;
  for(const [entry,[amount,count]] of row?.breakdown??[]){
   const [metric,detail]=JSON.parse(entry);
   const a=totals.get(detail)??{amount:0,events:0,metrics:new Map()};
   a.amount+=amount;a.events+=count;a.metrics.set(metric,(a.metrics.get(metric)??0)+amount);totals.set(detail,a);
  }
 }
 if(!totals.size)return '';
 const rows=[...totals].sort((a,b)=>b[1].amount-a[1].amount||a[0].localeCompare(b[0])).map(([detail,a])=>[detail,fmt(a.amount),[...a.metrics].map(([metric,n])=>fmt(n)+' '+metric.toLowerCase()).join(' · ')]);
 return `<h3>${sources?'Tokens affected by this source':'Removing / transferring sources'}</h3><p class="muted">Total losses across selected characters and results, sorted by amount. Confirmed and unconfirmed transfer receipts are distinguished; each actor-side loss is counted once.</p>${lines(rows.slice(0,10))}${rows.length>10?`<details class="stats-notes"><summary>Show ${rows.length-10} more</summary>${lines(rows.slice(10))}</details>`:''}`;
}
function globalStatus(stats,state){
 const dir=state.direction??'own',sources=dir==='removed'&&state.removalView==='sources';
 const entries=entriesFor(stats,state).map(r=>{const base=mechanicResult(r.mechanics,state.mechanicResult),rem=removalResult(r.removals,state.mechanicResult);return {r,base,rem,items:statusItems(base,rem,state)};});
 const found=new Map();
 for(const {items} of entries)for(const [key,v] of items){const a=found.get(key)??{key,label:v.name,heroes:0,metrics:new Set()};a.heroes++;if(v.base)availableMetrics(v.base).filter(k=>k!=='Shared removals').forEach(k=>a.metrics.add(k));if(v.removal)Object.keys(v.removal.totals).forEach(k=>a.metrics.add(k));found.set(key,a);}
 const selected=found.get(state.detailKey),coverage=entries.reduce((n,e)=>n+e.rem.games,0);
 const controls=`${resultControl(state)}${characterSelection(state)}<p class="stats-coverage">${coverage} removal-covered character-game records in selection.</p>`;
 if(!selected)return `<h2>Status effects</h2><p class="muted">Choose an individual effect to compare across characters.</p>${directionControl(state)}${removalViewControl(state)}${controls}${list([...found.values()].sort((a,b)=>a.label.localeCompare(b.label)).map(x=>({...x,sub:x.heroes+' characters with recorded activity'})),state,{label:sources?'Removal sources':dir==='removed'?'Removed tokens':'Effects'})}${button('export-removals','Export removal CSV')}<details class="stats-notes"><summary>Definitions and coverage</summary><p>${esc(statusNote)}</p><p>${esc(removalNote)}</p></details>`;
 const opts=[...selected.metrics];if(opts.includes('Roll attempts'))opts.push('Roll success rate');
 const preferred=['Opponent tokens removed','Own tokens removed','Opponent tokens transferred','Own tokens transferred','Opponent token transfers unconfirmed','Own token transfers unconfirmed','Transfer receipt unconfirmed','Removed by opponent','Removed by self','Spent','Confirmed spends','Inflicted (known grant)',knownReceivedMetric,'Damage dealt','Damage received','Damage prevented','Damage reduced','Own attack damage reduced','Health restored','Bonus damage (nominal)','Prevention (nominal)','Observed increase','Shared grants','Roll attempts'].find(k=>opts.includes(k))??opts[0],metric=opts.includes(state.mechanicMetric)?state.mechanicMetric:preferred,reasonMetric=removalMetrics.includes(metric),rate=metric==='Roll success rate';
 const results=entries.map(({r,base,rem,items})=>{const item=items.get(selected.key),a=reasonMetric?item?.removal:item?.base,out=reasonMetric?rem:base,raw=rate?mechanicUtilisation(a):reasonMetric?metricVal(a?.totals,metric):mechanicMetricAmount(a,metric,units(state)),c=reasonMetric||!rate&&units(state)==='total'&&auditedTokenMetric(a?.name,metric)?out:mechanicMetricCoverage(out,a,rate?'Roll attempts':metric);return rankRow(r,c,rate?(raw===null?null:100*raw):unitValue(raw,c.games,c.turns,units(state)),a?`${reasonMetric?a.games:mechanicMetricGames(a,rate?'Roll attempts':metric,units(state))} games with ${reasonMetric?'removal':'effect'} activity${rate?' · '+a.totals['Roll attempts']+' attempts':''}`:'');});
 return `<h2>${esc(selected.label)}</h2><p class="stats-coverage">${esc(sources?'Removal sources':statusDirectionLabel(dir))} · ${reasonMetric?'Reason-specific coverage':reductionMetric(metric)?'Damage reduction coverage':auditedTokenMetric(selected.label,rate?'Roll attempts':metric)?units(state)==='total'&&!rate?'Historical and audited totals':'Audited token outcome coverage':rate?'Roll success %':'Phase 5 coverage'}</p>${select('mechanicMetric','Compare metric',opts.map(k=>[k,stockMetricLabel(armourMetricLabel(selected.label,k))]),metric)}${!rate?unitControl(state):''}${controls}${dir==='removed'?globalRemovalBreakdown(entries,selected.key,sources):''}${ranking(results,state,rate?'rate':units(state))}${button(reasonMetric?'export-removals':'export-status','Export CSV')}<details class="stats-notes"><summary>Coverage and attribution</summary><p>${esc(removalNote)}</p></details>`;
}
const formNote='Form outcomes are attributed to the active board form when the damage, prevention, CP, health or card movement occurs. Ability usage (including failures) belongs to the form of declaration, even if the ability transforms the hero during resolution. A turn with multiple forms counts once for each form visited, including upkeep/end-of-turn changes; own turns started are additive, but turns in form overlap. Rates are per game featuring that form or per game turn spent in that form (not elapsed time). Damage received includes self/unknown-source damage; damage dealt requires known ownership. CP lost includes CP spent. Recorded status-effect gains use shared grant paths (including transfers), not every hero-specific resource change. Form views overlap the overall hero statistics; never add them to the hero total.';
const formExposure=['Game turns in form','Own turns in form','Own turns started in form','Games started in form','Games ended in form'];
const formComparable=['Abilities declared','Abilities activated','Failed declarations','Damage dealt','Damage received','Damage prevented','Health gained','CP gained','CP spent','Cards drawn','Cards played','Recorded status-effect gains','Defence rolls'];
const formUnits=[['total','Total'],['game','Per game with form'],['turn','Per game turn in form']];
const formCoverage=(r,out,state)=>`<p class="stats-coverage">Board form telemetry: ${out.games} of ${r.games[state.mechanicResult]??r.games.played} games covered.</p>`;
const formEntryButton=(r,out)=>`<h3>Board forms</h3><button type="button" class="stats-list-row" data-stats-action="detail" data-id="${formComparisonKey}"><span class="stats-list-main"><strong>Compare board forms</strong><small>${(boardFormNames[r.id]??[]).map(esc).join(' · ')}</small></span><span class="stats-list-value">${out.games?out.games+' covered games':'No form-specific data yet'}</span><span aria-hidden="true" class="stats-chevron">›</span></button>`;
function formProfile(r,state,out){
 const entries=formEntries(out,r.id),selected=entries.find(row=>formKey(row.index)===state.detailKey);
 const title=selected?selected.name:'Board forms';
 const header=`<h2>${esc(title)}</h2>${formCoverage(r,out,state)}${resultControl(state)}${button('profile-tab','Compare defensive effectiveness','defences')}${out.games?button('export-forms','Export board form CSV'):''}`;
 if(!out.games)return header+empty('Earlier games recorded some form changes, but not form-specific outcomes. New tracked matches are needed for this breakdown.');
 const transitions=formTransitions(out,r.id),changesIn=i=>transitions.filter(t=>t.to===i).reduce((n,t)=>n+t.count,0),changesOut=i=>transitions.filter(t=>t.from===i).reduce((n,t)=>n+t.count,0);
 const note=`<details class="stats-notes"><summary>Definitions and coverage</summary><p>${esc(formNote)}</p></details>`;
 if(selected){
  if(!selected.games)return header+empty('This form was not reached in any covered games in this selection.')+note;
  const totals=selected.totals,activity=format=>fmt(totals[format]??0);
  const abilityRows=[...selected.abilities].sort((a,b)=>b[1][1]-a[1][1]||a[0].localeCompare(b[0]));
  const abilityTable=abilityRows.length?`<table class="stats-table stats-form-table"><thead><tr><th scope="col">Ability</th><th scope="col">Declared</th><th scope="col">Activated</th><th scope="col">Failed</th></tr></thead><tbody>${abilityRows.map(([name,counts])=>`<tr><th scope="row">${esc(name)}</th>${counts.map(n=>`<td>${fmt(n)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:empty('No named ability declarations in this form.');
  return header+`<h3>Form activity</h3>${mini([['Games with form',selected.games],['Game turns in form',activity('Game turns in form')],['Own turns in form',activity('Own turns in form')],['Own turns started',activity('Own turns started in form')],['Changes into form',changesIn(selected.index)],['Changes out of form',changesOut(selected.index)],['Games started here',activity('Games started in form')],['Games ended here',activity('Games ended in form')]])}<h3>Outcomes in this form</h3>${lines(formMetricOrder.filter(k=>!formExposure.includes(k)&&(formComparable.includes(k)||(totals[k]??0)>0)).map(k=>[k,activity(k),fmt(formValue(selected,k,'game'))+' / game with form · '+fmt(formValue(selected,k,'turn'))+' / game turn in form']))}<h3>Abilities by declaration form</h3>${abilityTable}${note}`;
 }
 const unit=units(state),compareRows=[['Games with form',row=>row.games],['Game turns in form',row=>row.totals['Game turns in form']??0],['Own turns in form',row=>row.totals['Own turns in form']??0],['Own turns started',row=>row.totals['Own turns started in form']??0],['Changes into form',row=>changesIn(row.index)],...formComparable.map(k=>[k,row=>formValue(row,k,unit)])];
 const table=`<table class="stats-table stats-form-table"><thead><tr><th scope="col">Metric</th>${entries.map(row=>`<th scope="col">${esc(row.name)}</th>`).join('')}</tr></thead><tbody>${compareRows.map(([key,value])=>`<tr><th scope="row">${esc(key)}</th>${entries.map(row=>`<td>${fmt(value(row))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 return header+`<h3>Compare forms</h3>${select('measureUnit','Outcome measures',formUnits,unit)}<p class="muted">Game and turn counts are totals. Outcomes use the selected measure.</p>${table}<h3>Individual forms</h3>${entries.map(row=>`<button type="button" class="stats-list-row" data-stats-action="detail" data-id="${esc(formKey(row.index))}"><span class="stats-list-main"><strong>${esc(row.name)}</strong><small>${row.games?row.games+' games · '+(row.totals['Abilities activated']??0)+' activations':'Not reached in covered games'}</small></span><span aria-hidden="true" class="stats-chevron">›</span></button>`).join('')}<h3>Form changes</h3>${transitions.length?lines(transitions.map(t=>[t.fromName+' → '+t.toName,fmt(t.count)])):empty('No transformations recorded.')}${note}`;
}

export function effectProfile(r,state,isStatus){
 if(isStatus)return statusProfile(r,state);
 state=profileContext(r,state,'mechanics');
 const out=mechanicResult(r.mechanics,state.mechanicResult),direction=state.direction??'own',forms=formResult(r.forms,state.mechanicResult),hasForms=Object.hasOwn(boardFormNames,r.id);
 if(hasForms&&(state.detailKey===formComparisonKey||formEntries(forms,r.id).some(row=>formKey(row.index)===state.detailKey)))return formProfile(r,state,forms);
 const rows=[...heroMechanicEntries(out).entries()].sort((a,b)=>effectSort(a[1].name,b[1].name));
 const selected=rows.find(([k])=>k===state.detailKey)?.[1];
 const heading=isStatus?'Status effects':'Hero mechanics';
 return `<h2>${heading}${selected?' · '+esc(selected.name):''}</h2>${pageCoverage(out,r.games.played)}${armourCoverageNote(r,out)}<p class="muted">${phase5Coverage(r)}</p>${resultControl(state)}${!selected&&isStatus?directionControl(state):''}${button(isStatus?'export-status':'export-mechanics','Export '+(isStatus?'status':'mechanic')+' CSV')}${!selected&&hasForms?formEntryButton(r,forms):''}${!out.games?empty('No Phase 5 games in this selection.'):selected?detailMetrics(selected,out):list(rows.map(([key,v])=>({key,label:v.name,...metricSummary(v)})),state,{label:isStatus?'Effects':'Resources'})}<details class="stats-notes"><summary>How these figures are recorded</summary><p>${esc(isStatus?statusNote:mechanicNote)}</p></details>`;
}
const phases=(r,keys,state)=>{const m=r.telemetryByResult[state.mechanicResult]??r.telemetry;return lines(keys.filter(([k])=>m[k]?.count>0).map(([k,v])=>[v,avg(m[k])]));};
const ownTurns=(r,state)=>{const m=r.telemetryByResult[state.mechanicResult]??r.telemetry;return m.turnsTaken.sum;};
const eventCount=(r,state)=>state.mechanicResult&&state.mechanicResult!=='combined'?r.events.byResult[state.mechanicResult]?.natural.count??0:r.events.games;
const eventTurns=(r,state)=>hist(r,state).reduce((n,h)=>n+(h.turns??0),0);
const summaryCount=(r,state)=>(r.telemetryByResult[state.mechanicResult]??r.telemetry).turnsTaken.count;
const hist=(r,state)=>r.events.histories.filter(h=>!state.mechanicResult||state.mechanicResult==='combined'||h.outcome===state.mechanicResult);
// Card types from the Offline 0.53.118 deck catalogue. Exact labels avoid guessing older or special card IDs.
const upgradeNames={"barbarian":["Smack II","Smack III","Sturdy Blow II","Sturdy Blow III","Mighty Blow II","Crit Bash II","Fortitude II","Overpower II","Reckless II","Thick Skin II"],"moon-elf":["Longbow II","Longbow III","Demising Shot II","Covered Shot II","Exploding Arrow II","Exploding Arrow III","Entangling Shot II","Blinding Shot II","Eclipse II","Missed Me II"],"pyromancer":["Fireball II","Pyroblast II","Pyroblast III","Burning Soul II","Combustion II","Hot Streak II","Ignite II","Meteorite II","Molten Armor II","Molten Armor III"],"shadow-thief":["Dagger Strike II","Pickpocket II","Shifty Strike II","Insidious Strike II","Shadow Dance II","Carducopia II","Shadow Defense II","Counter Strike II"],"monk":["Fist Strike II","Fist Strike III","Meditate II","Fist of Harmony II","Lotus Strike II","Combo Strike II","Tempest Rush II","Fist of Tranquility II","Serenity II","Serenity III"],"paladin":["Tithe II","Retaliate II","Holy Attack II","Righteous Prayer II","Righteous Combat II","Righteous Combat III","Mighty Prayer II","Holy Light II","Divine Defense II","Divine Defense III"],"ninja":["Slash II","Death Blossom II","Smokescreen II","Walk the Line II","Poison Blade II","Shadow Fang II","Shadewalk II","Shade Shift II"],"treant":["Splinter II","Splinter III","Tend II","Overgrowth II","Vengeful Vines II","Call of the Wild II","Nature’s Grasp II","Rooted II"],"cursed-pirate":[],"artificer":["Spanner Strike II","Schematics II","Jolt II","Overclock II","Scrap Collector II","Eureka II","Zapppp! II","Ratchet Up II"],"seraph":["Holy Blade II","Glorious II","Triumphant II","Archangel’s Will II","Highest Power II","Purify II","Holy Smite II","Holy Blade III","Angelic Mantle II","Angelic Mantle III"],"vampire-lord":["Gouge II","Gouge III","Glamour II","Possess II","Blood Thirst II","Sanguimancy II","Rend II","Blood Magic II","Immortal Flesh II"],"gunslinger":["Duel II","Showdown II","Showdown III","Revolver II","Fan the Hammer II","Bounty Hunter II","Take Cover II","Deadeye II","Quick Draw II"],"samurai":["Stand Tall II","Katana Slice II","Katana Slice III","Wakizashi II","Wakizashi III","Solemnity II","Budō II","Masamune II","Hagakure II"],"tactician":["Saber Strike II","Profiteer II","Carpet Bomb II","Strategic Approach II","Flank II","Exploit II","Maneuver II","Countermeasures II","Countermeasures III"],"huntress":["Animalistic II","Onslaught II","Savage II","Resuscitate II","Predatory Advance II","Feral II","Maternal Bond II","Feral Instincts II","Maternal Bond III"],"headless-horseman":["Cleave II","Reap II","Sow Despair II","Horrify II","Ride Down II","Spectral Assault II","Hallowed Reckoning II"],"necromancer":["Shear II","Reanimate II","Blight II","Black Shroud II","Harvest II","Corpse Explosion II","Deadman’s Party II","Resist Death II"],"pale-lady":[],"raveness":["Peck II","Fowl Friend II","Craven II","Chamber II","Murder of Crows II","Raven Sight II","Beguile II","Nothing More II"],"druid":["Ferocity II","Maul II","Protect the Forest II"],"duelist":["Blade Flurry II","Feint Attack II","Bladestorm II","Balestra II","Retreat II"],"forgemaster":[],"sun-elf":["Light Staff II","Solar Burst II","Scorching Staff II","Radiant Energy II","Sunbeam II","Harness the Light II"],"black-panther":["Vibranium Claws II","Stealth Strike II","Heart-Shaped Herb II","Meteoric Punch II","Ancestral Power II","Triple Threat II","Bashenga’s Honor II","Energy Absorption II"],"black-widow":["Baton Strike II","Infiltrate II","Widow’s Gauntlets II","Hacked II","Vengeance II","Grapple II","Sabotage II","Red Room Training II"],"captain-marvel":["Photon Punch II","Inner Light II","Supernova II","Aurora Wave II","Photonic II","Light Torpedo II","Energy Refraction II"],"doctor-strange":[],"loki":["Mockery II","Antics II","Confuddle II","Tip the Scale II","Vex II","Vilify II","Double Take II","Kneel to Me II"],"scarlet-witch":["Hex Bolt II","Jinx II","Darkhold II","Spellcraft II","Pure Chaos II","Bewitch II","Mind Blast II","Double Trouble II"],"spider-man":["Punch II","C-C-C-Combo II","Ensnare II","Venom Punch II"],"thor":["Hammered II","Hammered III","Mighty Summon II","Chain Lightning II","Odinforce II","Lightning Rod II","Thunder Bolt II","Bottled Lightning II","Thunder Wheel II"],"cyclops":["Target Acquired II","Regroup II","Assault II","Never Back Down II","Strafe II","Recourse II"],"gambit":["Bo Staff II","Sleight of Hand II","Poker Face II","Bojutsu II","Ragin’ Cajun II","Creole Crusader II"],"iceman":["Cold Treat II","Thawsome II","Hoarfrost II","Everybody Chill II","Hail the King II","Rime II"],"jean-grey":["Mind Attack II","Occlusion II","Telekinetic Blast II","Firebird II","Psionic Shield II"],"psylocke":["Parry II","Stealth II","Devise II","Paralysis II","Blade Dance II","Clandestine II"],"rogue":["Brawl II","Sass II","Absorption II","Skybound II","Influential II","Duplicate II"],"storm":["Light It Up II","Thunderstorm II","Gust II","Opposites Attract II","Blizzard II"],"wolverine":["Adamantium Claws II","Barrage II","Severe Threat II","Power Level Nine II","Vengeful II"],"alchemist":["Transmute II","Hermetics II","Potion Overload II","Chain Reaction II","The Lab II"],"krampus":["Swat II","Scavenge II","Misbehaving II","Spoils II","Rotter II","Rejection II","Deviled Eggs II"],"mystic-brawler":["Clobber II","Spirit Strike II","Ancestral Strength II","Tidal Blow II","Tectonic Punch II","Wrassle II"],"santa":["Naughty or Nice II","Egg Noggin’ It II","Festivities II","Reindeer Games II","Trim Your Tree II","Holly Jolly II","Rosey Cheeks II"],"deadpool":["Merc With a Mouth Dos","Fiesta Dos","Besmirched Dos","Knife Fight Dos","Mutant Healing Dos","Finger Guns Dos"]};
const sharedNames=["Transference!", "What Status Effects?", "Vegas Baby!", "Get That Outta Here!", "Triple Up!", "Double Up!", "Buh, Bye!", "Tip It!", "Getting Paid!", "Not This Time!", "Twice as Wild!", "Try, Try Again!", "So Wild!", "Samesies!", "One More Time!", "Helping Hand!", "Better D!", "Six-It!"];
function cardRows(r,state){
 const map=new Map();
 for(const h of hist(r,state))for(const [seat,kind,id,count,s] of h.detail.cards){
  if(seat!==h.seat)continue;
  const label=h.detail.sources[s],key=JSON.stringify([kind>=14?'reject':'card',id,label]);const v=map.get(key)??{key,label,id,special:kind>=14,hero:r.id,counts:{},games:new Set()};
  v.counts[CARD_KINDS[kind]]=(v.counts[CARD_KINDS[kind]]??0)+count;v.games.add(h.id);map.set(key,v);
 }
 return [...map.values()];
}
const cardType=c=>c.special?'special':sharedNames[c.id-1]===c.label?'shared':c.counts['Installed upgrade']||upgradeNames[c.hero]?.includes(c.label)?'upgrade':'hero';
const cardTypeFilter=(c,state)=>!state.cardType||state.cardType==='all'||state.cardType===cardType(c);
const cardTotal=v=>Object.values(v.counts).reduce((n,x)=>n+x,0);
const cardSort=state=>state.cardMetric??'Played normally';
const movementSort=state=>CARD_KINDS.includes(cardSort(state))?cardSort(state):'Played normally';
const cardLabel=v=>({special:'Special deck',shared:'Shared card',upgrade:'Upgrade',hero:'Hero card'})[cardType(v)];
const cardTypeOptions=[['all','All cards'],['shared','Shared'],['hero','Hero-specific'],['upgrade','Upgrades'],['special','Special deck']];
function profileCardControls(moves,state){
 const types=cardTypeOptions.filter(([k])=>k==='all'||moves.some(v=>cardType(v)===k));
 const type=chosen(types,state.cardType??'all','all'),filtered=moves.filter(x=>type==='all'||cardType(x)===type);
 const metrics=CARD_KINDS.filter(k=>filtered.some(v=>(v.counts[k]??0)>0)).map(k=>[k,k]);
 const metric=chosen(metrics,state.cardMetric??'Played normally','Played normally');
 return {type,metric,rows:filtered.filter(v=>(v.counts[metric]??0)>0).sort((a,b)=>b.counts[metric]-a.counts[metric]||cardTotal(b)-cardTotal(a)||a.label.localeCompare(b.label)),
  controls:moves.length?`<div class="two">${relevantSelect('cardType','Card type',types,type)}${relevantSelect('cardMetric','Rank by',metrics,metric)}</div>`:''};
}

const cardSection=(state,key,title,body,open=false)=>`<details class="stats-notes" data-card-section="${key}" ${(state.cardSections?.[key]??open)?'open':''}><summary>${esc(title)}</summary>${body}</details>`;
const cardFaceTotal=a=>a.reduce((n,x)=>n+x,0);
function cardFaces(title,a){
 const total=cardFaceTotal(a);if(!total)return '';
 return `<h4>${esc(title)} · ${total} dice</h4>`+lines(a.map((n,i)=>[i===6?'Other effective value':'Face '+(i+1),fmt(n)+' · '+pct(n/total)]).filter((x,i)=>i!==6||a[i]>0));
}
function cardSections(a,state,{profileRemoval=''}={}){
 const played=movementUses(a),gain=a.outcomes['CP gained'],hasDice=cardFaceTotal(a.initial)||a.rerolls||a.changes||a.rollsResolved;
 const metrics=Object.entries(a.outcomes).filter(([k])=>cardOutcomeMetrics.includes(k)||k==='Damage received'||k==='Self damage');
 const overview=[...(Object.hasOwn(a.counts,'Played normally')?[['Played',played]]:[]),...[['Drawn','Drawn from deck'],['Sold','Sold'],['Spell casts','Spell cast'],['Rejects used','Reject used']].filter(([,k])=>Object.hasOwn(a.counts,k)).map(([l,k])=>[l,fmt(a.counts[k])])];
 const top=[...metrics.slice(0,4).map(([k,n])=>[k,fmt(n)]),...(a.basePayments?[['Recorded base CP cost',fmt(a.baseCP)]]:[])];
 const outcomes=metrics.length||a.basePayments?lines([...metrics.map(([k,n])=>[k,fmt(n)]),...(a.basePayments?[['Recorded base CP cost',fmt(a.baseCP),a.basePayments+' payments']]:[]),...(gain!==undefined&&a.mechanicPlays?[['CP gained per covered play',fmt(gain/a.mechanicPlays),a.mechanicPlays+' normal plays in mechanic-covered games']]:[])]):empty('No separately attributed Phase 5 outcomes for this card.');
 const dice=hasDice?`${cardFaces('Attributed initial natural faces',a.initial)}${a.rerolls||a.changes?lines([...(a.rerolls?[['Dice rerolled by card',fmt(a.rerolls)],['Own dice rerolled',fmt(a.ownDiceRerolls)],['Opponent dice rerolled',fmt(a.opponentDiceRerolls)],...(played?[['Rerolls caused per recorded play',fmt(a.rerolls/played)]]:[])]:[]),...(a.changes?[['Dice changed by card',fmt(a.changes)]]:[])])+cardFaces('Natural reroll faces caused by card',a.rerollFaces):''}${a.rollsResolved?lines([['Card rolls resolved',fmt(a.rollsResolved)],['Card rolls rerolled',fmt(a.rollsModified)+' · '+pct(a.rollsModified/a.rollsResolved)],['Rerolls on card roll',fmt(a.receivedRerolls)],['Changes on card roll',fmt(a.receivedChanges)]])+cardFaces('Final effective faces at resolution',a.final):empty('Final faces and roll-level modification counts are unavailable in older games.')}`:empty('No separately attributed card dice activity in this selection.');
 const tokens=[...a.tokens].sort((a,b)=>b[1][0]-a[1][0]||a[0].localeCompare(b[0])).map(([key,[n,count]])=>{const [metric,name]=JSON.parse(key);return [name+' · '+metric,fmt(n),count+' events'];});
 const tokenBody=profileRemoval+lines(Object.entries(a.removals).map(([k,n])=>[k,fmt(n)]))+lines(tokens.slice(0,10))+(tokens.length>10?cardSection(state,'more-tokens','Show remaining '+(tokens.length-10)+' breakdowns',lines(tokens.slice(10))):'');
 return mini([...overview,...top].slice(0,6))+
  cardSection(state,'movement','Card movements',lines(Object.entries(a.counts).map(([k,n])=>[k,fmt(n)])))+
  (metrics.length||a.basePayments?cardSection(state,'outcomes','Phase 5 outcomes · effectiveness & CP',`<p class="stats-coverage">${a.mechanicPlays} normal plays in mechanic-covered games. Base payments use detailed event records.</p>`+(Object.keys(a.outcomes).length&&a.auditGames?`<p class="muted">Audited token outcomes: ${a.auditGames} covered games. Historical named totals remain visible; affected rates use only audit-covered games.</p>`:'')+outcomes):'')+
  (hasDice?cardSection(state,'dice','Dice outcomes & rerolls',dice+`<p class="stats-coverage">${a.rollCoveredPlays} normal plays in games with final-roll telemetry.</p><p class="muted">Initial and reroll faces are natural values; final effective faces include modifications. Each die is counted separately; the modified-roll percentage uses resolved card rolls, not individual dice. Only attributed dice events are counted.</p>`):'')+
  (tokens.length||profileRemoval?cardSection(state,'tokens','Tokens affected ('+tokens.length+' breakdowns)',tokenBody+`<p class="stats-coverage">${a.removalPlays} normal plays in removal-covered games. Actor totals only; confirmed transfers and unconfirmed receipts are separate.</p>`):'')+
  '<p class="muted">Recorded outcomes only. CP, healing and prevention use attributed amounts; nominal bonuses are not settled damage. Earlier games may lack specific outcomes or dice attribution.</p>';
}

export function cardsProfile(r,state){
 state=profileContext(r,state,'cards');
 const moves=cardRows(r,state),selected=moves.find(x=>x.key===state.detailKey),out=mechanicResult(r.mechanics,state.mechanicResult);
 const extra=[...out.rows.values()].filter(x=>x.category==='Card');
 const isolated=extra.find(x=>rowKey(x.category,x.name)===state.detailKey);
 if(isolated)return '<h2>'+esc(isolated.name)+'</h2>'+pageCoverage(out)+detailMetrics(isolated,out);
 if(selected){
  const removal=removalResult(r.removals,state.mechanicResult),cardRemoval=removal.sourceRows.get(statusKey('removed-source',selected.label)),a=cardEffectiveness(r,state,selected);
  const profileRemoval=cardRemoval?'<h3>'+ (Object.hasOwn(cardRemoval.totals,'Opponent tokens transferred')||Object.hasOwn(cardRemoval.totals,'Own tokens transferred')?'Transfers performed':Object.hasOwn(cardRemoval.totals,'Opponent token transfers unconfirmed')||Object.hasOwn(cardRemoval.totals,'Own token transfers unconfirmed')?'Transfer receipt unconfirmed':'Deliberate removals performed')+'</h3>'+removalCoverage(removal):'';
  return `<h2>${esc(selected.label)}</h2><p class="stats-coverage">${esc(cardLabel(selected))} · ${selected.games.size} games with recorded movement · ${eventCount(r,state)} covered games.</p>${resultControl(state)}${cardSections(a,state,{profileRemoval})}`;
 }
 const view=profileCardControls(moves,state),isolatedRows=view.type==='all'?extra.filter(x=>!moves.some(v=>v.label===x.name)):[]; 
 return `<h2>Cards</h2><p class="stats-coverage">${eventCount(r,state)} Phase 4 games · ${phase5Coverage(r)}.</p>${resultControl(state)}${phases(r,[['drawn','Cards drawn'],['played','Cards played'],['sold','Cards sold'],['cardCP','CP spent on standard cards'],['upgrades','Upgrades played']],state)}${view.controls}${moves.length?list(view.rows.map(v=>({key:v.key,label:v.label,sub:cardLabel(v)+' · '+v.games.size+' games',value:fmt(v.counts[view.metric])})),state,{label:'Cards'}):empty('No recorded card movements in this selection.')}${isolatedRows.length?`<h3>Cards with separate outcomes only</h3>${list(isolatedRows.map(v=>({key:rowKey(v.category,v.name),label:v.name,...metricSummary(v)})),state,{label:'Card outcomes',searchable:!moves.length})}`:''}<details class="stats-notes"><summary>Card movements and attribution</summary><p>Each ranking shows only cards with the selected recorded movement. Different movements of one card are separate events; installations are not additional plays. Cards without movement records may appear in Combat source outcomes. Upgrade types use exact names from the card catalogue or recorded installations.</p></details>`;

}
const abilityTypes=[['offensive','Offensive abilities'],['defensive','Defensive abilities'],['ultimate','Ultimates']];
const abilityMetricField={offensive:'abilityOffensiveMetric',defensive:'abilityDefensiveMetric',ultimate:'abilityUltimateMetric'};
const abilityMinimumOptions=[['1','1+'],['5','5+'],['10','10+'],['20','20+'],['50','50+']];
const abilitySampleNote='Samples are the relevant recorded declarations, activations or defences for the selected measure. Primary damage is settled damage from the named attack, including its modifiers, not isolated or token damage. Healing and CP are separately attributed direct contributions; bespoke, indirect or ambiguous effects may be unassigned. Historical primary damage and healing use event/mechanic-covered games with unambiguous sources; direct CP coverage begins with Offline 0.53.134, or earlier explicitly attributed rows. Covered zero outcomes are distinct from missing data. Activation means resolution started, not necessarily damage dealt. Ultimates are identified by their character and exact ability name.';
function performanceList(rows,state,type,global=false){
 const metrics=metricSamples(rows,type),field=abilityMetricField[type],options=metrics.map(([k,d])=>[k,d.label]);
 const key=chosen(options,state[field],type==='ultimate'?'perGame':type==='defensive'?'prevention':'damage'),definition=performanceMetrics[type][key];
 const minField=global?'abilityMin':'profileAbilityMin',minimum=Number(state[minField]??1),ranked=rankAbilities(rows,type,key,minimum,global?Number(state.mechanicMin??1):1);
 const found=ranked.filter(r=>matchesSearch(r.name+' '+name(r.hero)+' '+(r.formName??''),state)),shown=found.slice(0,limit(state));
 const sampleName=type==='defensive'?(key==='preventionFrequency'?'frequency-covered settled defences':key==='started'?'rolls started':['prevention','return','combined','noOutcome','settled','preventTotal','returnTotal'].includes(key)?'settled defences':'resolved defences'):['declared','success','failure','failed'].includes(key)?'declarations':'activations';
 const value=r=>definition?.unit==='percent'?pct(r.value/100):fmt(r.value);
 return `<div class="two">${relevantSelect(field,'Rank by',options,key)}${select(minField,'Minimum recorded sample',abilityMinimumOptions,String(minimum))}</div>
 <p class="muted">Compare ${global?'individual abilities across the selected characters':'this character’s own abilities'}. Select an ability to inspect its full statistics.</p>
 ${search(state,global?'Search ability or character':'Search abilities')}<p class="stats-coverage">${found.length} abilities · showing ${shown.length}${definition?' · '+esc(definition.label):''}</p>
 <div class="stats-list">${shown.map((r,i)=>`<button type="button" class="stats-list-row stats-ability-row" data-stats-action="detail" data-id="${esc(global?JSON.stringify([r.hero,type,r.key]):r.key)}"><span class="stats-ability-position">${i+1}.</span>${global?portrait(r.hero):''}<span class="stats-list-main"><strong>${esc(r.name)}</strong>${global||r.formName?`<small>${esc([global?name(r.hero):'',r.formName].filter(Boolean).join(' · '))}</small>`:''}<small>${fmt(r.sample)} ${sampleName} · ${r.metricGames} covered ${r.metricGames===1?'game':'games'}</small></span><span class="stats-list-value" aria-label="${esc(definition?.label??'Value')}">${value(r)}</span><span aria-hidden="true" class="stats-chevron">›</span></button>`).join('')}</div>${shown.length?'':empty(rows.length?'No abilities meet the selected metric, search or minimum sample. Reduce the minimum sample or choose another metric.':'No recorded abilities in this selection.')}${found.length>shown.length?button('more','Show '+Math.min(10,found.length-shown.length)+' more','','stats-more'):''}`;
}
const abilityNav=active=>`<div class="row" role="group" aria-label="Ability type">${abilityTypes.map(([key,label])=>button('profile-tab',label,key==='offensive'?'abilities':key==='defensive'?'defences':'ultimates',key===active?'primary':'')).join('')}</div>`;
const performanceNote=()=>`<details class="stats-notes"><summary>Definitions and coverage</summary><p>${esc(abilitySampleNote)}</p></details>`;
function abilityEffectivenessDetail(row){
 if(!row)return '';
 const measures=[['Damage dealt','Primary damage'],['Health restored','Attributed healing'],['CP gained','Direct attributed CP']].filter(([key])=>row.outcomes[key].activations);
 return measures.length?`<h3>Effectiveness per activation</h3>${lines(measures.map(([key,label])=>{const m=row.outcomes[key];return [label,fmt(m.amount/m.activations),fmt(m.amount)+' total · '+m.activations+' activations · '+m.games+' covered '+(m.games===1?'game':'games')];}))}`:'';
}
export function abilitiesProfile(r,state,type='offensive'){
 state=profileContext(r,state,type==='ultimate'?'ultimates':'abilities');
 const rows=performanceRows(r,state,type),selected=rows.find(x=>x.key===state.detailKey);
 if(selected){const {declared,activated,failed}=selected,out=mechanicResult(r.mechanics,state.mechanicResult),source=out.rows.get(rowKey('Offensive ability (combined)',selected.name));
 return `<h2>${esc(selected.name)}</h2>${state.globalAbilityDetail?`<p class="stats-coverage">${esc(name(r.id))}</p>`:''}<p class="stats-coverage">${summaryCount(r,state)} summary telemetry games.</p>${resultControl(state)}${mini([['Declared',declared],['Resolution started',activated],['Failed',failed],...(declared?[['Activation rate',pct(activated/declared)]]:[])])}${declared?lines([['Failure rate',pct(failed/declared)]]):''}${abilityEffectivenessDetail(selected)}<h3>Settled damage / healing</h3>${source?pageCoverage(out)+detailMetrics(source,out):empty('No matching Phase 5 source label.')}${performanceNote()}`;}
 return `<h2>${type==='ultimate'?'Ultimates':'Offensive abilities'}</h2>${abilityNav(type)}<p class="stats-coverage">${summaryCount(r,state)} summary telemetry games.</p>${resultControl(state)}${type==='offensive'?phases(r,[['declared','All abilities declared'],['activated','All resolution starts'],['failed','All failures before resolution'],['emptyRolls','Roll phases with no ability']],state):''}${performanceList(rows,state,type)}${performanceNote()}`;
}
const defenceNote='Captured for games started with Offline 0.53.128 or later. A roll belongs to the ability (including its upgrade) and board form at the start of the defence. Rerolls do not create additional defences. Return damage dealt and damage prevented are the marginal settled contribution of the defence with all other modifiers held fixed; they can be zero if other effects already cancel the damage. Return damage generated is before mitigation. Damage prevented and return damage dealt rates use attacks settled; other rates use defences resolved. Health stolen is separate from return damage and healing is actual capped Health gained. Status gains are observed net increases during defence resolution and captured forced choices, not all subsequent token uses. Hero mechanic changes include recorded changes of custom resources, not a measure of damage or benefit. No recorded outcome means no tracked outcome on a settled defence (not necessarily a useless roll). Mixed or indirect effects after the defensive sequence can be absent. The percentage of defences with positive prevention uses only frequency-covered settled defences (Offline 0.53.134 or later). This is a breakdown of existing combat outcomes, never an addition to combat totals.';
const defenceCountLabel=['Defence rolls started','Defences resolved','Attacks settled'];
const defenceLabels=defenceMetrics.map((k,i)=>i<3?defenceCountLabel[i]:i===9?'Own status effects gained':i===10?'Opponent status effects gained':k);
const defenceScope=(rows,i)=>rows.some(row=>row.values[i]>0);
function defenceDetails(row,scopeRows=[row]){
 const counts=mini(defenceCountLabel.map((k,i)=>[k,fmt(row.values[i])]));
 const items=defenceLabels.map((k,i)=>[k,i]).filter(([,i])=>i>=3&&(defenceScope(scopeRows,i)||i===14&&row.values[2]>0));
 return counts+(row.preventionSample?lines([['Settled defences with prevention',pct(row.preventionSuccess/row.preventionSample),row.preventionSuccess+' of '+row.preventionSample+' frequency-covered defences']]):'')+`<h3>Outcomes</h3>${lines(items.map(([k,i])=>[k,fmt(row.values[i]),fmt(defenceRate(row,i))+(i===14?' / settled defence':i===4||i===5?' / settled defence':' / resolved defence')]))}${scopeRows.some(r=>r.values[3]||r.values[4]||r.values[5])?lines([['Combined return damage + prevention',fmt(defenceCombined(row)),'Per settled defence']]):''}`;
}
export function defencesProfile(r,state){
 state=profileContext(r,state,'defences');
 const out=defenceResult(r.defences,state.mechanicResult),rows=[...out.rows.values()],selected=rows.find(row=>defenceKey(row.form,row.name)===state.detailKey);
 const title=selected?selected.name:'Defensive abilities',header=`<h2>${esc(title)}</h2>${state.globalAbilityDetail?`<p class="stats-coverage">${esc(name(r.id))}</p>`:''}${!selected?abilityNav('defensive'):''}<p class="stats-coverage">Defensive telemetry: ${out.games} of ${r.games[state.mechanicResult]??r.games.played} games covered.</p>${resultControl(state)}${out.games?button('export-defences','Export defence CSV'):''}`;
 const note=`<details class="stats-notes"><summary>Definitions and coverage</summary><p>${esc(defenceNote)}</p></details>`;
 if(!out.games)return header+empty('No defence-specific telemetry recorded yet. Earlier games retain their original combat and dice statistics.')+note;
 if(selected)return header+`<p class="muted">${esc(defenceFormName(r.id,selected.form))}${selected.form?' · ':''}${selected.games} ${selected.games===1?'game':'games'} with this defence</p>`+defenceDetails(selected)+note;
 if(!rows.length)return header+empty('No defensive abilities were started in these covered games.')+note;
 const total=sumDefences(rows),forms=defenceFormRows(out,r.id),unit=state.defenceUnit==='total'?'total':'rate';
 const variants=[...new Set(rows.map(row=>row.name))].sort().map(name=>sumDefences(rows.filter(row=>row.name===name),0,name));
 const shown=defenceLabels.map((k,i)=>[k,i]).filter(([,i])=>i<3||i===14&&total.values[2]>0||forms.length&&[3,4,5].includes(i)||defenceScope(rows,i));
 const tableFor=entries=>`<div class="matrix-scroll"><table class="stats-table stats-form-table"><thead><tr><th scope="col">Metric</th>${entries.map(row=>`<th scope="col">${esc(row.name)}</th>`).join('')}</tr></thead><tbody>${shown.map(([k,i])=>`<tr><th scope="row">${esc(k)}</th>${entries.map(row=>`<td>${fmt(i<3||unit==='total'?row.values[i]:defenceRate(row,i))}</td>`).join('')}</tr>`).join('')}${forms.length||rows.some(row=>row.values[3]||row.values[4]||row.values[5])?`<tr><th scope="row">Combined return damage + prevention / settled defence</th>${entries.map(row=>`<td>${fmt(defenceCombined(row))}</td>`).join('')}</tr>`:''}${entries.some(row=>row.preventionSample)?`<tr><th scope="row">Settled defences with prevention (%)</th>${entries.map(row=>`<td>${row.preventionSample?pct(row.preventionSuccess/row.preventionSample):'—'}</td>`).join('')}</tr>`:''}</tbody></table></div>`;
 const compare=(forms.length||variants.length>1)?`${select('defenceUnit','Outcome measures',[['rate','Per defence'],['total','Total']],unit)}<p class="muted">Roll and settlement counts are totals. Rates use resolved or settled defences; a dash means no denominator.</p>${forms.length?`<h3>Compare defensive effectiveness by form</h3>${tableFor(forms)}`:''}${variants.length>1?`<h3>Compare abilities and upgrades</h3>${tableFor(variants)}`:''}`:'';
 return header+`<h3>Compare defensive abilities</h3>${performanceList(performanceRows(r,state,'defensive'),state,'defensive')}${compare}<h3>All defensive abilities</h3>${defenceDetails(total,rows)}${note}`;
}
function bars(entries){
 const max=Math.max(1,...entries.map(x=>x.value));
 return `<div class="stats-ranking">${entries.map(({label,value,note,id},i)=>`<div class="stats-rank-row"><div class="stats-rank-head"><span>${i+1}.</span>${id?`<button type="button" class="stats-rank-hero" data-stats-action="hero" data-id="${esc(id)}">${portrait(id)}<span>${esc(label)}</span></button>`:`<strong>${esc(label)}</strong>`}<strong>${esc(fmt(value))}</strong></div><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.max(0,value/max*100)}%"></div></div>${note?`<small>${esc(note)}</small>`:''}</div>`).join('')}</div>`;
}
function combatEntries(out,metric,unit){
 return sourceComparison(out).map(v=>({label:v.category,value:unitValue(v.totals[metric]??0,out.games,out.turns,unit)})).filter(x=>Number.isFinite(x.value)).sort((a,b)=>b.value-a.value);
}
const outcomeControl=state=>select('combatMetric','Compare outcome',sourceFields.map(k=>[k,k]),state.combatMetric??'Damage dealt');
const unitControl=(state,turn=true)=>select('measureUnit','Measure',turn?unitOptions:unitOptions.filter(([k])=>k!=='turn'),units(state)==='turn'&&!turn?'game':units(state));
export function combatProfile(r,state){
 state=profileContext(r,state,'combat');
 const out=mechanicResult(r.mechanics,state.mechanicResult),all=[...out.rows.entries()],source=state.detailKey&&out.rows.get(state.detailKey);
 if(source)return `<h2>${esc(source.name)}</h2><p class="stats-coverage">${esc(source.category)} · ${source.games} games with source</p>${pageCoverage(out)}${detailMetrics(source,out)}`;
 const metrics=sourceFields.filter(k=>all.some(([,v])=>Object.hasOwn(v.totals,k))).map(k=>[k,k]);
 const metric=chosen(metrics,state.combatMetric??'Damage dealt','Damage dealt'),bearing=all.filter(([,v])=>metric&&Object.hasOwn(v.totals,metric));
 const categories=[['','All sources'],...mechanicCategories.filter(k=>bearing.some(([,v])=>v.category===k)).map(k=>[k,k])];
 const category=chosen(categories,state.combatCategory??'',''),rows=bearing.filter(([,v])=>!category||v.category===category);
 const unit=units(state)==='turn'&&!out.turns?'game':units(state),sums=new Map();
 for(const [,v] of bearing)sums.set(v.category,(sums.get(v.category)??0)+v.totals[metric]);
 const chart=[...sums].map(([label,n])=>({label,value:unitValue(n,out.games,out.turns,unit)})).filter(x=>Number.isFinite(x.value)).sort((a,b)=>b.value-a.value);
 return `<h2>Combat</h2>${resultControl(state)}${phases(r,[['hpLost','Actual Health lost'],['hpGained','Actual Health gained (incl. revival)'],['lowestHp','Lowest Health'],['maxDeficit','Largest Health deficit'],['prevented','Prevented damage'],['primaryDealt','Primary damage dealt'],['primaryReceived','Primary damage received'],['returnReceived','Return damage received'],['sideReceived','Side damage received'],['upkeepReceived','Upkeep damage received']],state)}<h3>Phase 5 source outcomes</h3>${pageCoverage(out,r.games.played)}${metrics.length?`<div class="two">${relevantSelect('combatMetric','Compare outcome',metrics,metric)}${unitControl({...state,measureUnit:unit},out.turns>0)}</div>${bars(chart)}<h3>Explore named sources</h3>${select('combatCategory','Source category',categories,category)}${list(rows.sort((a,b)=>b[1].totals[metric]-a[1].totals[metric]).map(([key,v])=>({key,label:v.name,sub:v.category,value:fmt(unitValue(v.totals[metric],out.games,out.turns,unit))})),state,{label:'Sources'})}`:empty('No recorded Phase 5 combat outcomes in this selection.')}${r.events.damage.size?button('profile-tab','Detailed Phase 4 damage records','damage-audit'):''}<details class="stats-notes"><summary>Attribution notes</summary><p>${esc(mechanicNote)} Primary damage includes modifiers. Resolved damage precedes overkill; actual Health lost is a separate measure.</p></details>`;
}

const diceSummary=[['natural','Natural dice rolled'],['supplementary','Supplementary dice rolled'],['reactive','Reactive rerolls of own dice'],['rerollsCaused','Reactive rerolls caused'],['changed','Own dice changed'],['changesCaused','Changes caused'],['unknownDice','Unattributed natural dice']];
export function diceProfile(r,state){
 state=profileContext(r,state,'dice');
 const e=r.events,m=e.byResult[state.mechanicResult]??e.metrics,faces=[0,0,0,0,0,0],kindFaces=Array.from({length:5},()=>[0,0,0,0,0,0]);
 for(const h of hist(r,state))for(const [,kind,owner,,before,after] of h.detail.dice)if(owner===h.seat&&kind!==5){faces[after-1]++;kindFaces[kind][after-1]++;}
 const kinds=[['all','All natural dice'],...DICE_KINDS.slice(0,5).map((v,i)=>[String(i),v]).filter(([i])=>kindFaces[Number(i)].some(n=>n>0))].filter(([k])=>k!=='all'||faces.some(n=>n>0));
 const chartKind=chosen(kinds,state.diceKind??'all','all')??'all',chart=chartKind==='all'?faces:kindFaces[Number(chartKind)]??faces,total=chart.reduce((a,b)=>a+b,0);
 return `<h2>Dice</h2>${resultControl(state)}${phases(r,[['offensiveAttempts','Offensive roll attempts'],['offensiveRerolls','Offensive dice rerolled'],['defenceAttempts','Defensive rolls started']],state)}<h3>Phase 4 recorded dice</h3><p class="stats-coverage">${eventCount(r,state)} covered games.</p>${lines(diceSummary.filter(([k])=>m[k]?.count>0&&(m[k].sum>0||k==='natural')).map(([k,l])=>[l,avg(m[k])]))}${relevantSelect('diceKind','Natural dice frequency',kinds,chartKind)}${total?bars(chart.map((value,i)=>({label:'Face '+(i+1),value,note:pct(value/total)}))):empty('No matching natural dice.')}${r.events.histories.some(h=>h.detail.dice.length)?button('profile-tab','Per-game dice history','dice-audit'):''}${r.diceFaces.some(n=>n>0)||r.defensiveFaces.some(n=>n>0)||r.activationAttempts.some(n=>n>0)?`<details class="stats-notes"><summary>Earlier summary dice</summary><p>All selected summary telemetry games (regardless of result selector).</p>${r.diceFaces.some(n=>n>0)?lines(r.diceFaces.map((n,i)=>['Offensive face '+(i+1),fmt(n)])):''}${r.defensiveFaces.some(n=>n>0)?lines(r.defensiveFaces.map((n,i)=>['Initial defence face '+(i+1),fmt(n)])):''}${lines(r.activationAttempts.map((n,i)=>[i===3?'Other / special resolution':'Ability resolved on attempt '+(i+1),fmt(n)]).filter((_,i)=>r.activationAttempts[i]>0))}</details>`:''}`;
}
function cpRows(r,state){const map=new Map();for(const h of hist(r,state))for(const [seat,kind,s,amount,count] of h.detail.cp)if(seat===h.seat){const label=h.detail.sources[s],key=JSON.stringify([kind,label]),v=map.get(key)??{key,kind,label,amount:0,count:0};v.amount+=amount;v.count+=count;map.set(key,v);}return [...map.values()];}
export function cpProfile(r,state){
 state=profileContext(r,state,'cp');
 const rows=cpRows(r,state),selected=rows.find(x=>x.key===state.detailKey),kinds=rows.length?[['all','All movements'],...CP_KINDS.map((k,i)=>[String(i),k]).filter(([k])=>rows.some(x=>String(x.kind)===k))]:[],kind=chosen(kinds,state.cpKind??'all','all')??'all';
 if(selected)return `<h2>${esc(selected.label)}</h2><p>${esc(CP_KINDS[selected.kind])}</p>${mini([['CP',fmt(selected.amount)],['Events',selected.count],['CP / game',fmt(unitValue(selected.amount,eventCount(r,state),0,'game'))]])}`;
 return `<h2>Combat Points</h2>${resultControl(state)}${phases(r,[['cpGained','CP gained'],['cpLost','CP lost (all causes)'],['cpSpent','CP paid voluntarily'],['cardCP','Base card cost'],['effectCP','Additional effect CP']],state)}<h3>Payment sources</h3><p class="stats-coverage">${eventCount(r,state)} Phase 4 covered games.</p>${relevantSelect('cpKind','Movement',kinds,kind)}${list(rows.filter(x=>kind==='all'||Number(kind)===x.kind).sort((a,b)=>b.amount-a.amount).map(x=>({key:x.key,label:x.label,sub:CP_KINDS[x.kind]+' · '+x.count+' events',value:x.amount+' CP'})),state,{label:'Sources'})}`;
}
function healthChart(h,r){const x=t=>30+275*t/Math.max(1,h.timeline.at(-1)[0]),y=v=>150-2.15*v;return `<svg class="stats-chart" viewBox="0 0 320 165" role="img" aria-label="Recorded Health progression"><path d="M30 15V150H307" fill="none" stroke="currentColor"/><text x="2" y="21" fill="currentColor" font-size="10">60</text><text x="12" y="149" fill="currentColor" font-size="10">0</text>${[1,2].map((k,i)=>`<polyline points="${h.timeline.map(t=>x(t[0])+','+y(t[k])).join(' ')}" fill="none" stroke="${i?'#8ab3ec':'var(--gold)'}" stroke-width="2"/>`).join('')}</svg><p class="muted">Gold: ${esc(name(r.id))}; blue: ${esc(name(h.opponentId))}. ${h.truncated?'Intermediate late turns omitted.':'Recorded turn boundaries and final Health.'}</p>`;}
export function historyProfile(r,state){
 state=profileContext(r,state,'history');
 const games=[...r.gameSamples].filter(g=>!state.mechanicResult||state.mechanicResult==='combined'||g.result===state.mechanicResult).sort((a,b)=>b.date-a.date),g=games.find(x=>x.id===state.detailKey);
 if(g){const h=r.healthTrajectories.find(x=>x.id===g.id),e=r.events.histories.find(x=>x.id===g.id);return `<h2>${esc(name(r.id))} vs ${esc(name(g.opponentId))}</h2><p>${esc(day(g.date))} · ${outcome(g.result)} · ${g.scope}</p>${mini([['Final Health',g.health],['Health differential',g.margin],['CP',g.cp],['Turns',g.turns],['Minutes',g.minutes]].filter(([,v])=>Number.isFinite(v)).map(([l,v])=>[l,fmt(v)]))}<h3>Health progression</h3>${h?healthChart(h,r):empty('No recorded trajectory.')}${e?.detail.dice.length?button('history-dice','View dice events',g.id):empty('No recorded per-game dice events.')}`;}
 return `<h2>Game history</h2>${resultControl(state)}${list(games.map(x=>({key:x.id,label:name(x.opponentId)+' · '+outcome(x.result),sub:day(x.date)+' · '+x.scope,value:x.health===null?'':fmt(x.health)+' HP'})),state,{label:'Games'})}<div class="row">${r.telemetryGames?button('profile-tab','Summary telemetry audit','telemetry'):''}${r.events.games?button('profile-tab','Detailed event audit','events'):''}</div>`;
}
function characterSelection(state){return `<div class="two">${select('mechanicSet','Character set',[['','All characters'],...sets.map(s=>[s.id,s.name]),['custom','Custom selection']],state.mechanicSet??'')}${select('mechanicMin','Minimum covered games',[['1','1+'],['5','5+'],['10','10+'],['20','20+'],['50','50+']],state.mechanicMin??'1')}</div>${state.mechanicSet==='custom'?button('picker','Choose characters ('+(state.customHeroIds??[]).length+')','custom'):''}`;}
const entriesFor=(stats,state)=>[...stats.rows.values()].filter(r=>state.mechanicSet==='custom'?(state.customHeroIds??[]).includes(r.id):!state.mechanicSet||heroById.get(r.id)?.setId===state.mechanicSet);
function ranking(entries,state,unit=units(state)){
 const found=entries.filter(x=>Number.isFinite(x.value)&&x.games>=Number(state.mechanicMin??1)).sort((a,b)=>b.value-a.value||b.games-a.games||a.label.localeCompare(b.label));
 return `<p class="stats-coverage">${found.length} characters · ${esc((unit==='rate'?'Success / activation rate (%)':unit==='card-rate'?'Resolved card rolls rerolled (%)':unit==='card-per-play'?'CP gained per covered play':unitLabel(unit)))}</p>${found.length?bars(found.slice(0,limit(state)).map(x=>({...x,note:`${x.games} covered games${x.note?' · '+x.note:''}`}))):empty('No characters with matching recorded data.')}${found.length>limit(state)?button('more','Show '+Math.min(10,found.length-limit(state))+' more','','stats-more'):''}`;
}
const rankRow=(r,out,value,note='')=>({id:r.id,label:name(r.id),games:out.games,value,note});
export function globalCombat(stats,state){
 const metric=state.combatMetric??'Damage dealt',category=state.combatCategory??'',unit=units(state);
 const rows=entriesFor(stats,state).map(r=>{const out=mechanicResult(r.mechanics,state.mechanicResult);const sum=sourceComparison(out).filter(v=>!category||v.category===category).reduce((n,v)=>n+(v.totals[metric]??0),0);return rankRow(r,out,unitValue(sum,out.games,out.turns,unit));});
 return `<h2>Combat & sources</h2><p class="muted">Choose one outcome and source, then compare characters. Recorded amounts only.</p><div class="two">${outcomeControl(state)}${select('combatCategory','Source',[['','All sources'],...mechanicCategories.map(k=>[k,k])],category)}${unitControl(state)}${resultControl(state)}</div>${characterSelection(state)}${ranking(rows,state)}<details class="stats-notes"><summary>Source definitions</summary><p>${esc(mechanicNote)} A covered game with no recorded source contribution counts as zero recorded contribution, not proof that no such effect occurred.</p></details>${button('export-mechanics','Export raw mechanic CSV')}`;
}
const mechanicCategoriesForComparison=[['outcomes','Recorded outcomes'],['nominal','Nominal modifiers'],['activity','Resource and roll activity']];
const mechanicComparisonNote='Compare one recorded measure at a time, not the overall strength of unlike mechanics. Actual settled damage and prevention exclude nominal bonuses. Nominal modifiers are offered amounts, not additional settled damage. Resource activity counts observed units or recorded spends; unlike resources have different values and stock changes can overlap with spends, so these rankings indicate activity only. Rates use each outcome’s own covered games or own turns, not all historical results. Missing measurements are not zero. Roll success uses recorded attempts (audited attempts where applicable), not gains divided by spends.';
function globalMechanics(stats,state){
 const entries=entriesFor(stats,state).map(r=>({r,out:mechanicResult(r.mechanics,state.mechanicResult)}));
 // Unique source identities are scoped by hero even when names coincide.
 const selected=entries.flatMap(({r,out})=>[...heroMechanicEntries(out)].map(([key,v])=>({r,key,v}))).find(({r,key})=>mechanicPerformanceKey(r.id,key)===state.detailKey);
 if(selected)return `<div class="stats-coverage"><button type="button" class="stats-rank-hero" data-stats-action="hero" data-id="${esc(selected.r.id)}">${portrait(selected.r.id)}<span>${esc(name(selected.r.id))}</span></button></div>${effectProfile(selected.r,{...state,detailKey:selected.key},false)}`;
 const unit=units(state);
 const available=Object.fromEntries(Object.entries(mechanicPerformanceMetrics).map(([category,metrics])=>[category,metrics.filter(([metric])=>mechanicPerformanceRows(entries,metric,'total').length||mechanicPerformanceRows(entries,metric,unit).length)]));
 const categories=mechanicCategoriesForComparison.filter(([key])=>available[key].length),category=chosen(categories,state.heroMechanicCategory,'outcomes'),options=available[category]??[];
 const metric=chosen(options,state.heroMechanicMetric,'Damage dealt'),rate=metric==='Roll success rate';
 const rows=mechanicPerformanceRows(entries,metric,unit,{minimum:Number(state.mechanicMin??1),minRolls:Number(state.heroMechanicMinRolls??1)}).filter(r=>matchesSearch(r.name+' '+name(r.id),state));
 const shown=rows.slice(0,limit(state)),label=options.find(([key])=>key===metric)?.[1]??'Recorded outcome';
 const note=r=>rate?`${fmt(r.attempts)} attempts · ${r.metricGames} ${r.metricGames===1?'game':'games'} with attempts · ${r.coverage.games} covered ${r.coverage.games===1?'game':'games'}`:`${r.metricGames} ${r.metricGames===1?'game':'games'} with recorded measure · ${r.coverage.games} covered ${r.coverage.games===1?'game':'games'}${unit==='turn'?' · '+r.coverage.turns+' own turns':''}`;
 return `<h2>Hero mechanics · performance</h2><p class="muted">Rank individual hero mechanics using the same recorded measure. Select a mechanic to open its character-specific detail.</p>${resultControl(state)}${characterSelection(state)}${categories.length?`<div class="two">${select('heroMechanicCategory','Comparison type',categories,category)}${select('heroMechanicMetric','Rank by',options,metric)}</div>${rate?select('heroMechanicMinRolls','Minimum recorded roll attempts',[['1','1+'],['5','5+'],['10','10+'],['20','20+'],['50','50+']],String(state.heroMechanicMinRolls??1)):unitControl(state)}${search(state,'Search mechanic or character')}<p class="stats-coverage">${rows.length} mechanics · showing ${shown.length} · ${esc(label)}${rate?'':' · '+esc(unitLabel(unit))}</p><div class="stats-list">${shown.map((r,i)=>`<button type="button" class="stats-list-row stats-ability-row" data-stats-action="detail" data-id="${esc(r.key)}"><span class="stats-ability-position">${i+1}.</span>${portrait(r.id)}<span class="stats-list-main"><strong>${esc(r.name)}</strong><small>${esc(name(r.id))}</small><small>${esc(note(r))}</small></span><span class="stats-list-value" aria-label="${esc(label)}">${rate?pct(r.value/100):fmt(r.value)}</span><span aria-hidden="true" class="stats-chevron">›</span></button>`).join('')}</div>${!shown.length?empty('No mechanics meet the selected measure, unit, filters or minimum sample.'):''}${rows.length>shown.length?button('more','Show '+Math.min(10,rows.length-shown.length)+' more','','stats-more'):''}`:empty('No comparable recorded mechanic outcomes or activity in this selection.')}${button('global-page','Character profiles','characters')}${button('export-mechanics','Export mechanic CSV')}<details class="stats-notes"><summary>Definitions and coverage</summary><p>${esc(mechanicComparisonNote)}</p><p>${esc(mechanicNote)}</p></details>`;
}
export function globalEffects(stats,state,isStatus){
 return isStatus?globalStatus(stats,state):globalMechanics(stats,state);
}

function globalCards(stats,state){
 const rs=entriesFor(stats,state),items=new Map();
 for(const r of rs)for(const v of cardRows(r,state).filter(x=>cardTypeFilter(x,state))){
  const key=cardType(v)==='shared'?v.key:JSON.stringify([r.id,v.key]),item=items.get(key)??{key,label:v.label,sub:cardType(v)==='shared'?'Shared card':name(r.id)+' · '+cardLabel(v),entries:[],counts:{},users:0};
  item.entries.push({r,v});for(const [k,n] of Object.entries(v.counts))item.counts[k]=(item.counts[k]??0)+n;
  if(movementUses(v)||(v.counts['Spell cast']??0)||(v.counts['Reject used']??0))item.users++;
  items.set(key,item);
 }
 const selected=items.get(state.detailKey),rows=[...items.values()];
 if(!selected){
  const metrics=CARD_KINDS.filter(k=>rows.some(v=>v.counts[k]>0)).map(k=>[k,k]),metric=chosen(metrics,movementSort(state),'Played normally');
  return `<h2>Cards</h2><p class="muted">Select a card for outcomes, dice, affected tokens and character comparisons.</p>${resultControl(state)}${characterSelection(state)}<div class="two">${select('cardType','Card type',cardTypeOptions,state.cardType??'all')}${relevantSelect('cardMetric','Rank by',metrics,metric)}</div>${list(rows.filter(x=>x.counts[metric]>0).sort((a,b)=>b.counts[metric]-a.counts[metric]||a.label.localeCompare(b.label)).map(x=>({...x,sub:x.sub+' · '+x.users+' characters used',value:fmt(x.counts[metric])})),state,{label:'Cards'})}`;
 }
 const entries=selected.entries.map(({r,v})=>({r,v,a:cardEffectiveness(r,state,v)})),a=combineCardEffects(entries.map(x=>x.a));
 const metrics=[...CARD_KINDS,'Base CP cost',...cardOutcomeMetrics,'CP gained per covered play',...cardDiceMetrics,...Object.keys(a.removals)].filter((k,i,all)=>all.indexOf(k)===i&&entries.some(x=>cardEffectValue(x.a,k)!==null));
 const metric=chosen(metrics.map(k=>[k,k]),state.cardMetric,'Played normally'),direct=metric?.endsWith('(%)')||metric==='CP gained per covered play',unit=units(state);
 const byCharacter=entries.map(({r,v,a})=>{
  let raw=cardEffectValue(a,metric),games=eventCount(r,state),turns=eventTurns(r,state);
  if(cardOutcomeMetrics.includes(metric)){const out=mechanicResult(r.mechanics,state.mechanicResult);games=out.games;turns=out.turns;if(unit!=='total'&&auditedTokenMetric(v.label,metric)){games=out.tokenAudit.games;turns=out.tokenAudit.turns;raw=mechanicMetricAmount(out.rows.get(rowKey('Card',v.label)),metric,unit);}}
  if(Object.hasOwn(a.removals,metric)){const out=removalResult(r.removals,state.mechanicResult);games=out.games;turns=out.turns;}
  if(['Card rolls resolved','Rerolls on card roll','Changes on card roll','Card rolls rerolled (%)'].includes(metric)){games=a.rollGames;turns=hist(r,state).filter(h=>h.cardRolls!=null).reduce((n,h)=>n+(h.turns??0),0);}
  return {id:r.id,label:name(r.id),games,value:direct?raw:unitValue(raw,games,turns,unit),note:movementUses(v)+' normal plays'};
 });
 const characterBody=metrics.length?`${select('cardMetric','Compare metric',metrics.map(k=>[k,k]),metric)}${!direct?unitControl(state):''}${ranking(byCharacter,state,direct?(metric.endsWith('(%)')?'card-rate':'card-per-play'):unit)}`:empty();
 return `<h2>${esc(selected.label)}</h2><p class="stats-coverage">${esc(selected.sub)} · ${a.users} characters used · ${a.games.size} distinct games with movements.</p>${resultControl(state)}${characterSelection(state)}${cardSections(a,state)}${cardSection(state,'characters','Character comparison ('+selected.entries.length+' with movements)',characterBody)}`;
}
function globalAbilities(stats,state){
 const type=abilityTypes.some(([key])=>key===state.abilityCategory)?state.abilityCategory:'offensive';
 const rows=entriesFor(stats,state).flatMap(r=>performanceRows(r,state,type));
 const selected=rows.find(r=>JSON.stringify([r.hero,type,r.key])===state.detailKey);
 if(selected){const hero=stats.rows.get(selected.hero),local={...state,detailKey:selected.key,globalAbilityDetail:true};return type==='defensive'?defencesProfile(hero,local):abilitiesProfile(hero,local,type);}
 return `<h2>Ability performance</h2>${select('abilityCategory','Ability type',abilityTypes,type)}${resultControl(state)}${characterSelection(state)}${performanceList(rows,state,type,true)}${type==='defensive'?`<details class="stats-notes"><summary>Defensive definitions and coverage</summary><p>${esc(defenceNote)}</p></details>`:performanceNote()}`;
}

function globalResource(stats,state,type){
 const dice=type==='dice',metrics=dice?diceSummary:[['cpGained','CP gained'],['cpLost','CP lost'],['cpSpent','CP paid voluntarily'],['cardCP','Base card cost'],['effectCP','Additional effect CP'],['diceCP','Direct dice/roll CP'],['forcedCP','Forced CP lost']];
 const key=dice?state.diceMetric??'natural':state.cpMetric??'cpGained',isEvent=dice||['diceCP','forcedCP'].includes(key),unit=units(state);
 const rows=entriesFor(stats,state).map(r=>{const m=isEvent?(r.events.byResult[state.mechanicResult]??r.events.metrics)[key]:(r.telemetryByResult[state.mechanicResult]??r.telemetry)[key];const games=m?.count??0;return {id:r.id,label:name(r.id),games,value:unitValue(games?m.sum:null,games,isEvent?eventTurns(r,state):ownTurns(r,state),unit)};});
 return `<h2>${dice?'Dice':'Combat Points'}</h2>${select(dice?'diceMetric':'cpMetric','Compare metric',metrics,key)}${unitControl(state)}${resultControl(state)}${characterSelection(state)}${ranking(rows,state,unit)}`;
}
function recentForm(stats){
 const {wins,losses,draws,unbeaten,winless}=recentStreaks(stats.rows);
 const section=(rows,heading,emptyMessage,suffix='')=>`<section><h3>${heading}</h3>
   ${rows.length?`<div class="stats-ranking">${rows.map((r,i)=>`<button type="button" class="stats-ranking-card" data-stats-action="hero" data-id="${esc(r.id)}">
     <span class="stats-rank-position">${i+1}</span>${portrait(r.id,'medium')}
     <span class="stats-list-main"><strong>${esc(name(r.id))}</strong><small>Avg opponent Elo ${fmt(r.opponentElo)}</small></span>
     <span class="stats-ranking-result"><strong>${r.length}${suffix}</strong>${suffix?'':`<small>${r.length===1?'match':'matches'}</small>`}</span>
   </button>`).join('')}</div>`:empty(emptyMessage)}</section>`;
 return `<h2>Recent form</h2><p class="muted">Current streaks in the selected completed matches. Ties favour stronger opposition for win, draw and unbeaten runs, and weaker opposition for loss and winless runs, using average pre-match Elo.</p>
   <div class="stats-streaks">${section(wins,'Top 3 · win streaks','No current win streaks.','W')}${section(losses,'Bottom 3 · loss streaks','No current loss streaks.','L')}${section(draws,'Top 3 · draw streaks','No current draw streaks.','D')}</div>
   <details class="stats-notes"><summary>Unbeaten and winless runs</summary><p class="muted">Unbeaten runs count wins and draws. Winless runs count losses and draws.</p>
   <div class="stats-streaks">${section(unbeaten,'Top 3 · unbeaten runs','No current unbeaten runs.')}${section(winless,'Top 3 · winless runs','No current winless runs.')}</div></details>`;
}
export function achievementsView(stats,heroId,sections={}){
 const records=calculateAchievements(stats,heroId);
 const holderSource=({heroId:holder,opponentId,matchId,date,startDate,gameNumber,turn,record:matchup,differential})=>{
  const subject=opponentId?(heroId?`vs ${name(opponentId)}`:`${name(holder)} vs ${name(opponentId)}`):heroId?'':name(holder);
  const period=startDate!=null&&day(startDate)!==day(date)?`${day(startDate)} – ${day(date)}`:date!=null?day(date):'';
  const source=[subject,period,gameNumber?`Game ${gameNumber}`:'',turn?`Turn ${turn}`:''].filter(Boolean).join(' · ');
  const matchupRecord=matchup?`${matchup.wins} W / ${matchup.losses} L / ${matchup.draws} D${differential===null?'':` · ${differential>0?'+':''}${fmt(differential)} avg Health differential`}`:'';
  return source||matchupRecord||matchId?`<li class="stats-achievement-source">
   ${source?`<small class="muted">${esc(source)}</small>`:''}${matchupRecord?`<small>${esc(matchupRecord)}</small>`:''}
   ${matchId?button('open-match','View match record',matchId):''}</li>`:'';
 };
 const sourceList=sources=>`<ul class="stats-achievement-sources" role="list">${sources.join('')}</ul>`;
 const groupRows=definitions=>definitions.filter(([key])=>records.has(key)).map(([key,label,unit])=>{
  const {value,holders}=records.get(key);
  const sources=[...holders.values()].sort((a,b)=>name(a.heroId).localeCompare(name(b.heroId))||
   name(a.opponentId??'').localeCompare(name(b.opponentId??''))).map(holderSource).filter(Boolean);
  const more=sources.slice(3);
  const moreId=`${heroId??'overall'}:more:${key}`;
  const overflow=more.length?`<details class="stats-achievement-more" data-achievement-section="${esc(moreId)}"${sections[moreId]===true?' open':''}>
   <summary>${more.length} more tied ${more.length===1?'entry':'entries'}</summary>${sourceList(more)}</details>`:'';
  const sourceBlock=sources.length?`<dd class="stats-achievement-records">${sourceList(sources.slice(0,3))}${overflow}</dd>`:'';
  const units=value===1?({matches:'match',turns:'turn',cards:'card',wins:'win',losses:'loss','tokens or effects':'token or effect'}[unit]??unit):unit;
  const shared=holders.size>1?'<small class="muted stats-achievement-shared">Shared record</small>':'';
  return `<div><dt>${esc(label)}</dt><dd class="stats-achievement-value">${fmt(value)} ${units}${shared}</dd>${sourceBlock}</div>`;
 }).join('');
 const groups=achievementColumns.map(column=>column.map(([key,title,items])=>{
  const rows=groupRows(items);
  if(!rows)return '';
  const sectionId=`${heroId??'overall'}:${key}`;
  return `<details class="stats-comparison-card stats-achievement-group" data-achievement-section="${esc(sectionId)}"${sections[sectionId]===false?'':' open'}>
   <summary>${esc(title)}</summary><dl class="stats-achievement-list">${rows}</dl></details>`;
 }).join('')).filter(Boolean).map(column=>`<div class="stats-achievement-column">${column}</div>`).join('');
 return `<h2>${esc(heroId?personalBestsTitle:matchRecordsTitle)}</h2>${records.size?`<div class="stats-achievement-groups">${groups}</div>`:
  empty('No qualifying records in this selection.')}
  <details class="stats-notes"><summary>How records are counted</summary>
   <p>Streaks use consecutive completed matches in this selection. Draws count towards runs without a loss or without a win.</p>
   <p>Final Health and fewest turns to win or lose come from individual games. ${heroId?'The Health record for losses uses the winning opponent’s remaining Health. ':''}Match totals add every game of the series where that measure is recorded.</p>
   <p>${heroId?'Best and worst match-ups rank by wins and losses respectively':'The best match-up ranks by wins'}, with average final Health differential as the tie-break.</p>
   <p>Equal records are shared. Turn totals list each tied match once. For character records, the most recent result is shown when a character reaches the same record more than once.</p>
   <p>Damage records use resolved, credited damage against the opponent. Healing counts Health actually restored to the character, excluding Health steals and resurrection. Single-turn records require the relevant tracking from the start of the game.</p>
   <p>Token records count recorded stacks. Inflictions require credit for placing an effect on an opponent. Self gains count beneficial effects acquired on the character, excluding known grants by the opponent.</p>
  </details>`;
}

export function globalSubject(stats,ach,state){
 if(state.tab==='characters'||state.tab==='history')return `<h2>${state.tab==='history'?'Choose a character for game history':'Character profiles'}</h2>${characterList(stats,state,state.tab==='history')}`;
 if(state.tab==='recent')return recentForm(stats);
 if(state.tab==='records')return achievementsView(stats,undefined,state.achievementSections);
 if(state.tab==='combat')return globalCombat(stats,state);
 if(state.tab==='status'||state.tab==='mechanics')return globalEffects(stats,state,state.tab==='status');
 if(state.tab==='cards')return globalCards(stats,state);
 if(state.tab==='abilities')return globalAbilities(stats,state);
 if(state.tab==='dice'||state.tab==='cp')return globalResource(stats,state,state.tab);
 if(state.tab==='achievements'){const k=state.achievementMetric??'groupWins',rows=heroes.map(h=>({id:h.id,label:h.name,games:ach.get(h.id).groupsCompleted,value:k==='placement'?average(ach.get(h.id).placement):ach.get(h.id)[k],note:'All-time'})).filter(x=>x.value!==null&&x.value>0).sort((a,b)=>b.value-a.value);return `<h2>${esc(tournamentResultsTitle)} · all time</h2>${select('achievementMetric','Measure',[['groupWins','Group / stage wins'],['titles','Titles'],['qualifications','Advancements'],['entered','Entries'],['completed','Completed tournaments'],['placement','Average normalised group finish (%)']],k)}${rows.length?bars(rows.slice(0,limit(state))):empty()}${rows.length>limit(state)?button('more','Show more'):''}`;}
 return '';
}
export function profileSubject(r,state,tab){
 if(tab==='status'||tab==='mechanics')return effectProfile(r,state,tab==='status');
 if(tab==='cards')return cardsProfile(r,state);
 if(tab==='abilities')return abilitiesProfile(r,state);
 if(tab==='ultimates')return abilitiesProfile(r,state,'ultimate');
 if(tab==='defences')return defencesProfile(r,state);
 if(tab==='combat')return combatProfile(r,state);
 if(tab==='dice')return diceProfile(r,state);
 if(tab==='cp')return cpProfile(r,state);
 if(tab==='history')return historyProfile(r,state);
 return '';
}
