import {GROUP_METHODS,BRACKET_METHODS} from './entry-pool.js';
import {portrait} from './portraits.js';
import {FORMATS,singleBracket,formatRounds} from './formats.js';
import {heroById} from './catalogue.js';
import {recommend,workload,validate,allocationLocation} from './domain.js';
import {TIEBREAKERS,BYE_ADJUSTMENTS} from './swiss.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(action,text,cls='',attrs='')=>`<button data-action="${action}" class="${cls}" ${attrs}>${text}</button>`;
const opt=(v,label,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(label)}</option>`;
const stat=(n,label)=>`<div><div class="stat">${n}</div><small>${label}</small></div>`;
const TIEBREAKER_SUMMARIES={
 buchholz:'Adds the current points of your opponents.',
 medianBuchholz:'Adds the opponent scores, dropping the highest and lowest when there are at least three scores.',
 wins:'Favours the entrant with more match wins, excluding byes.',
 headToHead:'If exactly two entrants are still tied, favours the one with more wins in their matches against each other.',
 sonnebornBerger:'Adds the current points of opponents you beat and half the points of opponents you drew with.',
 opponentWinRate:'Averages your opponents’ match win rates, counting their draws as half a win.',
 fewestByes:'Favours the entrant with fewer byes.',
 gameDifferential:'Compares individual games won minus games lost in completed matches.',
 healthDifferential:'Compares total ending Health minus opponents’ ending Health. Skipped if any of the tied entrants is missing Health data.'
};
const BYE_SUMMARIES={
 mean:'Each bye uses the average current points of the opponents you have played, or zero before you have played anyone.',
 zero:'Each bye uses an opponent score of zero. You still receive the configured bye points.',
 own:'Each bye uses your own current points, including bye points.'
};

export function tiebreakerSummary(r) {
 const adjustment=r.byeAdjustment??'mean';
 const applied=r.tiebreakers.filter(key=>['buchholz','medianBuchholz','sonnebornBerger'].includes(key));
 const scope=applied.length
  ? `Applies to ${new Intl.ListFormat('en-GB').format(applied.map(key=>TIEBREAKERS[key]))} in this setup.`
  : 'This setting takes effect when Buchholz, Median Buchholz or Sonneborn–Berger is enabled.';
 const order=r.tiebreakers.length
  ? `<ol>${r.tiebreakers.map(key=>`<li><strong>${esc(TIEBREAKERS[key])}</strong> · ${esc(TIEBREAKER_SUMMARIES[key])}</li>`).join('')}</ol>`
  : '<p>Entrants with equal points share a rank.</p>';
 return `${order}<p><strong>Bye adjustment · ${esc(BYE_ADJUSTMENTS[adjustment])}</strong><br>${esc(BYE_SUMMARIES[adjustment])} ${esc(scope)}</p>`;
}

function tiebreakerPanel(r) {
 const options=Object.entries(TIEBREAKERS).filter(([key])=>!r.tiebreakers.includes(key));
 return `<section class="panel"><h2>Tiebreakers</h2>
 <p>Points always come first. The following criteria are applied in order. Equal standings remain tied if all enabled criteria are exhausted.</p>
 ${r.tiebreakers.map((key,i)=>`<div class="group-card"><strong>${i+1}. ${esc(TIEBREAKERS[key])}</strong><div class="row">
 ${btn('tie-up','↑','',`data-key="${key}" ${i===0?'disabled':''} aria-label="Move up"`)}
 ${btn('tie-down','↓','',`data-key="${key}" ${i===r.tiebreakers.length-1?'disabled':''} aria-label="Move down"`)}
 ${btn('tie-remove','Remove','',`data-key="${key}"`)}</div></div>`).join('')}
 ${options.length?`<label>Add criterion<select id="tie-add"><option value="">Choose a criterion</option>${options.map(([key,name])=>opt(key,name,'')).join('')}</select></label>`:''}
 <label>Bye adjustment for opponent-score tiebreakers<select id="bye-adjustment">${Object.entries(BYE_ADJUSTMENTS)
  .map(([value,name])=>opt(value,name,r.byeAdjustment??'mean')).join('')}</select></label>
 <div id="tiebreaker-summary" class="muted" aria-live="polite">${tiebreakerSummary(r)}</div>
 </section>`;
}

function roundSettings(group) {
 const suggested=recommend(group.entrantIds.length);
 return `<div class="group-rounds">
   <label>Swiss rounds<input type="number" min="1" max="45" step="1" data-rounds="${esc(group.id)}" value="${group.roundCount}"></label>
   <div class="row">
     <small>Suggested: ${suggested||'—'}</small>
     ${btn('recommended','Use suggested','',`data-id="${esc(group.id)}" ${suggested?'':'disabled'}`)}
   </div>
 </div>`;
}

export function groups(t,allocation={}){const stage=t.stages[0],gs=stage.groups;if(stage.format==='knockout'){
 const valid=singleBracket(stage,t.entrantIds),n=t.entrantIds.length,rounds=n>=2?formatRounds('knockout',n):0;
 return `<section class="panel"><h2>Configure bracket</h2><label>Stage format<select id="stage-format">${Object.entries(FORMATS).map(([v,n])=>opt(v,n,stage.format)).join('')}</select></label><p class="notice">All selected characters enter one single-elimination bracket. Round counts are automatic and draws are disabled.</p><div class="grid">${stat(n,'Entrants')}${stat(rounds,'Rounds')}${stat(Math.max(0,n-1),'Matches')}</div>${valid?`<p>First-round automatic advances: ${n>=2?2**rounds-n:0}</p><p class="muted">The highest seeds receive automatic advancement where needed. Seed order is shown below.</p><div class="row">${btn('shuffle-bracket','Randomise seeds')}${btn('elo-seed','Seed by Elo')}</div><div class="row"><label class="grow">Opening-pair method<select id="bracket-allocation-method">${BRACKET_METHODS.filter(([id])=>!['random','balancedElo','manual'].includes(id)).map(([id,label])=>opt(id,label,'strength')).join('')}</select></label>${btn('allocate-seeds','Apply seed method')}</div><details data-manual-seeds><summary>View or edit seed order (${n})</summary><ol class="pool-seeds">${gs[0].entrantIds.map((id,i)=>`<li><span>${portrait(id)}${esc(heroById.get(id).name)}</span><div class="row">${btn('bracket-seed-up','↑','',`data-index="${i}" ${i===0?'disabled':''} aria-label="Move seed up"`)}${btn('bracket-seed-down','↓','',`data-index="${i}" ${i===n-1?'disabled':''} aria-label="Move seed down"`)}</div></li>`).join('')}</ol></details>`:`<p class="notice">This older draft uses a different allocation. Convert it to a single bracket before finalising. Existing next-stage plans may need to be recreated.</p>${btn('combine-bracket','Use single bracket','primary')}`}</section>`;
 }
 const missing=t.entrantIds.filter(id=>!gs.some(g=>g.entrantIds.includes(id)));
 const selected=(allocation.ids??[]).filter(id=>t.entrantIds.includes(id)),targets=allocation.targets??[];
 const sourceIds=[...new Set(selected.map(id=>allocationLocation(t,id)))],source=sourceIds.length===1?sourceIds[0]:null;
 const swapping=selected.length>0&&allocation.swap&&source!==null,targetGroup=targets.length?allocationLocation(t,targets[0]):null;
 const name=gid=>gs.find(g=>g.id===gid)?.name??'Unassigned';
 const chip=(id,gid)=>{const isChosen=selected.includes(id),isTarget=swapping&&targets.includes(id),canSwap=swapping&&gid!==source&&(targetGroup===null||gid===targetGroup)&&(isTarget||targets.length<selected.length);return btn('allocate-hero',portrait(id)+esc(heroById.get(id).name),`allocation-chip${isChosen?' chosen':''}${isTarget?' target-chosen':canSwap?' swap-target':''}`,`data-id="${esc(id)}" aria-pressed="${isChosen||isTarget}" ${swapping&&!canSwap?'disabled':''}`);};
 const dest=gid=>selected.length&&!swapping&&selected.some(id=>allocationLocation(t,id)!==gid)?btn('allocate-move',`Move ${selected.length===1?'here':selected.length+' selected here'}`,'allocation-destination',`data-id="${esc(gid)}"`):'';
 const toolbar=selected.length?`<div class="row spread"><strong>${selected.length} selected${selected.length===1?' · '+esc(heroById.get(selected[0]).name):''}</strong>${btn('allocate-clear','Cancel')}</div><small>${source===null?'Multiple groups':esc(name(source))} · ${swapping?'Select '+selected.length+' from one other group.':'Tap characters to add or remove them; choose a destination.'}</small>${swapping?`<div class="row allocation-actions"><strong>${targets.length} / ${selected.length} swap targets</strong>${btn('allocate-confirm-swap','Confirm swap','primary',targets.length===selected.length?'':'disabled')}${btn('allocate-swap-back','Back')}</div>`:`<div class="row allocation-actions"><select id="allocation-target" aria-label="Destination group"><option value="__choose__" selected>Choose destination</option>${['',...gs.map(g=>g.id)].filter(gid=>selected.some(id=>allocationLocation(t,id)!==gid)).map(gid=>opt(gid,name(gid),null)).join('')}</select>${btn('allocate-target','Move','primary','disabled')}${btn('allocate-swap','Swap','',source===null?'disabled title="Select from one group to swap"':'')}</div>${source===null?'<small>For swaps, select characters from a single group first.</small>':''}`}`:'<strong>Manual allocation</strong><p class="muted">Tap one or more characters to move or swap. Tap again to deselect. Changes save automatically.</p>';
 return `<section class="panel"><h2>Allocate groups</h2><label>Stage format<select id="stage-format">${Object.entries(FORMATS).map(([v,n])=>opt(v,n,stage.format)).join('')}</select></label>${stage.format==='roundRobin'?'<p class="notice">Every character meets every other character once. Round counts are automatic.</p>':''}<details class="allocation-presets" open><summary>Group presets and random allocation</summary><p class="muted">Presets replace the current allocation, not the selected characters. Changing group membership or format clears any copied next-stage plan.</p><div class="grid">${btn('original','Original blocks')}${btn('sets','Separate sets')}${btn('single','One group')}</div><div class="row" style="margin-top:12px"><label class="grow">Group count<input id="group-count" type="number" min="1" max="${Math.max(1,t.entrantIds.length)}" value="${Math.max(1,Math.min(gs.length,Math.floor(t.entrantIds.length/2)))}"></label>${btn('random-groups','Random allocation')}</div><div class="row"><label class="grow">Allocation method<select id="group-allocation-method">${GROUP_METHODS.map(([id,label])=>opt(id,label,'balancedElo')).join('')}</select></label>${btn('allocate-groups','Allocate selected heroes')}</div><small>Uses the group count above and replaces group membership, not the selected entrants.</small></details><hr><div class="row spread"><h3>${gs.length} groups</h3>${btn('add-group','+ Add group')}</div><div class="allocation-toolbar" aria-label="Manual allocation controls">${toolbar}</div><section class="allocation-unassigned ${missing.length?'has-unassigned':''}"><div class="row spread"><strong>Unassigned (${missing.length})</strong>${dest('')}</div>${missing.length?`<div class="allocation-chips">${missing.map(id=>chip(id,'')).join('')}</div>`:'<small>All selected characters are allocated.</small>'}</section><div class="allocation-groups">${gs.map(g=>`<section class="group-card"><div class="row spread"><strong>${g.entrantIds.length} entrants</strong>${btn('remove-group','Remove','danger',`data-id="${esc(g.id)}"`)}</div><label>Group name<input data-group-name="${esc(g.id)}" maxlength="100" value="${esc(g.name)}"></label>${stage.format==='swiss'?roundSettings(g):`<p>${g.roundCount} scheduled rounds</p>`}<div class="allocation-chips">${g.entrantIds.map(id=>chip(id,g.id)).join('')||'<small>No entrants</small>'}</div>${dest(g.id)}</section>`).join('')}</div></section>`;
}
export function scoring(t){const stage=t.stages[0],r=stage.rules;if(stage.format==='knockout')return `<section class="panel"><h2>Knockout rules</h2><p>Elimination determines rank; points and tiebreakers do not determine advancement. First-round automatic advances are not wins or scored byes.</p><label class="check"><input type="checkbox" id="stage-rated" ${r.rated!==false?'checked':''}>Rated matches (include in Elo)</label><label>Match format<select id="series-format">${[1,3,5].map(v=>opt(v,'Best of '+v,r.bestOf)).join('')}</select></label><p class="muted">Bracket seeds follow the seed order in the Bracket step. Draws are disabled.</p></section>`;return `<section class="panel"><h2>Scoring and byes</h2><p class="muted">These settings apply to all groups in this stage. Fractional points are supported.</p><div class="two">${[['win','Victory'],['loss','Defeat'],['draw','Draw'],['bye','Bye']].map(([key,title])=>`<label>${title} points<input type="number" step="any" data-points="${key}" value="${r[key]}"></label>`).join('')}</div><label class="check"><input type="checkbox" id="allow-draw" ${r.allowDraw?'checked':''}>Allow draws</label>${stage.format==='swiss'?`<label>Bye allocation<select id="bye-allocation">${[['lowest','Lowest-ranked eligible'],['random','Random eligible'],['highest','Highest-ranked eligible'],['manual','Manual selection'],['rotation','Rotation'],['lowestSeed','Lowest initial seed']].map(([v,n])=>opt(v,n,r.byeAllocation)).join('')}</select></label><label class="check"><input type="checkbox" id="cross-group" ${r.crossGroup?'checked':''}> Pair otherwise unpaired characters across groups</label><p class="muted">Cross-group mode synchronises rounds across active groups and minimises actual byes.</p>`:'<p class="muted">Round-robin byes are allocated by the rotation; every entrant in an odd group receives exactly one.</p>'}<label class="check"><input type="checkbox" id="stage-rated" ${r.rated!==false?'checked':''}>Rated matches (include in Elo)</label><label>Match format<select id="series-format">${[1,3,5].map(v=>opt(v,'Best of '+v,r.bestOf)).join('')}</select></label>${stage.format==='swiss'?`<label>Opening pairings<select id="opening-policy">${[['random','Random'],['seededHalves','Seeded: prefer top half vs bottom half'],['seededAdjacent','Seeded: adjacent entrants']].map(([v,n])=>opt(v,n,r.opening)).join('')}</select></label><p class="muted">Seeds follow the current group entrant order. Elo seeding sorts each group using all-time rated results and selects seeded top-half pairings.</p>${btn('elo-seed','Seed groups by Elo')}<label>Repeat opponents<select id="repeat-policy">${[['prohibit','Prohibit repeats'],['lastResort','Only if no repeat-free pairing is found'],['allow','Unrestricted']].map(([v,n])=>opt(v,n,r.repeat)).join('')}</select></label>`:''}</section>${tiebreakerPanel(r)}`;}
export function review(t){const {errors,warnings}=validate(t),w=workload(t),s=t.stages[0],ko=s.format==='knockout';if(ko&&!singleBracket(s,t.entrantIds))errors.push('Use a single bracket in the Bracket step.');return `<section class="panel"><h2>Review configuration</h2><p>${esc(FORMATS[t.stages[0].format])} · ${s.rules.rated===false?'Casual':'Rated'}</p><div class="grid">${stat(t.entrantIds.length,'Entrants')}${stat(w.matches,'Planned matches')}${stat(w.byes,t.stages[0].format==='knockout'?'Automatic advances':'Planned byes')}</div><hr>${ko?`<p>${t.entrantIds.length} entrants · ${formatRounds('knockout',t.entrantIds.length)} scheduled rounds</p>`:s.groups.map(g=>`<div class="row spread"><strong>${esc(g.name)}</strong><small>${g.entrantIds.length} entrants · ${g.roundCount} rounds</small></div>`).join('')}<hr>${t.stages[0].format==='knockout'?'<p>Decisive results only. Automatic advances are unscored.</p>':`<p>Win ${t.stages[0].rules.win} · Loss ${t.stages[0].rules.loss} · Bye ${t.stages[0].rules.bye}${t.stages[0].rules.allowDraw?' · Draw '+t.stages[0].rules.draw:''}</p>`}${errors.length?`<div class="notice error"><strong>Resolve before finalising</strong><ul>${errors.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'<p class="good">Configuration valid.</p>'}${warnings.length?`<div class="notice"><ul>${warnings.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}<p class="muted">${ko?'Estimates assume one bracket and decisive match results. Further stages can be created after the bracket finishes.':`Estimates assume ${s.rules.crossGroup?'coordinated groups':'independent groups'}, full participation and no play-offs. Further stages can be created after all groups finish.`}</p>${btn('activate','Finalise configuration','primary',errors.length?'disabled':'')}${!t.stages[0].qualification?btn('save-template','Save as template','',errors.length?'disabled':''):''}</section>`;}
