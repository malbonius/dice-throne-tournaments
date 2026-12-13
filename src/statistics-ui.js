import {mechanicCategories,mechanicMetrics,mechanicResult,sourceComparison,rowKey,mechanicUtilisation} from './mechanic-statistics.js';
import {portrait} from './portraits.js';
import {DETAIL_FIELDS,DICE_KINDS,CARD_KINDS,DAMAGE_KINDS} from './event-statistics.js';
import {tournamentPicker} from './tournament-picker.js';
import {exportCSV,downloadCSV} from './csv.js';
import {heroes,heroById,sets} from './catalogue.js';
import {calculateStatistics,tournamentStatistics,winRate,scoreRate,average,localDay,coverage,initiativeGap,rollingForm,TELEMETRY_FIELDS} from './statistics.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=id=>heroById.get(id)?.name??id;
const percent=r=>winRate(r)===null?'—':(winRate(r)*100).toFixed(1)+'%';
const avg=(m,suffix='')=>average(m)===null?'—':average(m).toFixed(1)+suffix+' ('+m.count+')';
const fmt=v=>Math.round(v).toLocaleString('en-GB');
const day=t=>new Date(t).toLocaleDateString('en-GB');
const button=(a,label,id='')=>`<button data-stats-action="${a}" ${id?`data-id="${esc(id)}"`:''}>${a==='hero'?portrait(id):''}${esc(label)}</button>`;
const options=(items,value)=>items.map(([id,n])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(n)}</option>`).join('');
const tile=(n,l)=>`<div><div class="stat">${esc(n)}</div><small>${esc(l)}</small></div>`;
const table=(heads,body,cls='')=>`<div class="standings-scroll"><table class="stats-table ${cls}"><thead><tr>${heads.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const cells=arr=>arr.map(x=>`<td>${esc(x)}</td>`).join('');
const recordCells=r=>cells([r.played,r.wins,r.losses,r.draws,percent(r)]);
const groupName=id=>sets.find(s=>s.id===id)?.name??id;
const setOptions=[['','All sets'],...sets.map(s=>[s.id,s.name])];
const inSet=(id,set)=>!set||heroById.get(id)?.setId===set;
const matrixOptions=[...setOptions,['custom','Choose characters…']];
const matrixAxes=['Row','Col'];
const matrixSet=(state,axis)=>state[`matrix${axis}Set`]??(axis==='Row'?state.set??'':'');
const matrixHeroIds=(state,axis)=>{
 const set=matrixSet(state,axis),chosen=state[`matrix${axis}Ids`]??[];
 return heroes.filter(h=>set==='custom'?chosen.includes(h.id):inSet(h.id,set)).map(h=>h.id);
};
function heroChecks(members,chosen,attribute){
 return `<div class="hero-list">${members.map(h=>`<label class="check"><input type="checkbox" ${attribute}="${esc(h.id)}" ${chosen.includes(h.id)?'checked':''}>${portrait(h.id)}<span>${esc(h.name)}</span></label>`).join('')}</div>`;
}
function matrixPicker(state,axis,label,chosen){
 if(matrixSet(state,axis)!=='custom')return '';
 return `<details class="matrix-picker" data-matrix-picker="${axis}" ${state[`matrix${axis}Open`]?'open':''}>
  <summary>${label} (${chosen.length} selected)</summary>
  <div class="row">${button('matrix-clear','Clear selection',axis)}</div>
  <div class="matrix-picker-list">${sets.map(s=>`<section class="set"><h3>${esc(s.name)}</h3>${heroChecks(s.heroes,chosen,'data-matrix-hero')}</section>`).join('')}</div>
 </details>`;
}
const defaultFilters=()=>({scope:'all',rating:'all',from:'',to:'',tournamentId:''});
export const profileTournaments=(data,id)=>id?data.tournaments.filter(t=>t.status!=='draft'&&t.entrantIds.includes(id)):data.tournaments;
export const rankingIds=state=>state.rankIds??heroes.filter(h=>!state.set||h.setId===state.set).map(h=>h.id);
export function statisticsView(data,state){const tournaments=profileTournaments(data,state.hero);if(state.filters.tournamentId&&!tournaments.some(t=>t.id===state.filters.tournamentId))state.filters={...state.filters,tournamentId:''};const f=state.filters,stats=calculateStatistics(data.matches,f,data.tournaments),global=calculateStatistics(data.matches,{},data.tournaments),ach=tournamentStatistics(data);const rows=[...stats.rows.values()].filter(r=>rankingIds(state).includes(r.id)&&r.played>=Number(state.minGames??0));const selected=stats.rows.get(state.hero);const filtered=Boolean(f.scope!=='all'||f.rating!=='all'||f.from||f.to||f.tournamentId);const filter=`<section class="panel stats-filters"><details ${state.filtersOpen?'open':''}><summary>Match filters${filtered?' · active':''}</summary><div class="two"><label>Match source<select data-stats-field="scope">${options([['all','All matches'],['tournament','Tournament'],['standalone','Standalone']],f.scope)}</select></label><label>Match type<select data-stats-field="rating">${options([['all','Rated and casual'],['rated','Rated only'],['casual','Casual only']],f.rating)}</select></label><label>From date<input type="date" data-stats-field="from" value="${esc(f.from)}"></label><label>To date (inclusive)<input type="date" data-stats-field="to" value="${esc(f.to)}"></label></div><label>Tournament</label>${tournamentPicker(tournaments,f.tournamentId,{id:'statistics',allowAll:true,disabled:f.scope==='standalone'})}${button('reset','Clear filters')}</details><p class="muted">${stats.selected.length} completed matches in selection. Match win rate = wins ÷ matches, including draws in the denominator. Elo and tournament achievements always use all-time records.</p>${f.from&&f.to&&f.from>f.to?'<p class="notice error">From date is after To date.</p>':''}</section>`;
 if(selected)return `<div class="hero-profile-heading">${portrait(selected.id,'large')}<div><h1>${esc(name(selected.id))}</h1><p class="muted">${esc(groupName(heroById.get(selected.id).setId))}</p></div></div>${button('back','← Back')}${filter}${profile(selected,global.rows.get(selected.id),ach.get(selected.id),state)}`;
 const heading=`<h1>Statistics</h1><p class="muted">Historical performance across your Dice Throne matches.</p><div class="stats-nav" role="group" aria-label="Statistics sections">${[['overview','Overview'],['rankings','Rankings'],['matrix','Match-up matrix'],['compare','Compare characters'],['status','Status effects & sources']].map(([id,label])=>`<button data-stats-action="${id}" aria-pressed="${state.tab===id}">${label}</button>`).join('')}</div><div class="row">${button('export-csv',state.tab==='status'?'Export mechanic CSV':state.tab==='matrix'?'Export head-to-head CSV':state.tab==='compare'?'Export comparison CSV':'Export rankings CSV')}</div>${filter}<section class="panel">`;
 if(state.tab==='status')return heading+mechanicsGlobal(stats,state)+'</section>';
 if(state.tab==='matrix')return heading+matrixView(stats,state)+'</section>';
 if(state.tab==='overview')return heading+overview(stats,global,ach,state)+'</section>';
 if(state.tab==='compare')return heading+compare(stats,global,ach,state)+'</section>';

 const sort=state.sort,extra=state.rankExtra,visibleMetrics=[...new Set([sort,extra].filter(k=>rankMetrics[k]))];rows.sort((a,b)=>{if(sort==='elo')return Number(global.rows.get(b.id).ratedPlayed>0)-Number(global.rows.get(a.id).ratedPlayed>0)||global.rows.get(b.id).rating-global.rows.get(a.id).rating||name(a.id).localeCompare(name(b.id));if(sort==='wins')return Number(b.played>0)-Number(a.played>0)||b.wins-a.wins||b.played-a.played||name(a.id).localeCompare(name(b.id));if(sort==='played')return b.played-a.played||name(a.id).localeCompare(name(b.id));if(sort==='losingMargin')return (average(a.losingMargin)??Infinity)-(average(b.losingMargin)??Infinity)||b.played-a.played||name(a.id).localeCompare(name(b.id));if(rankMetrics[sort])return (rankMetrics[sort](b,global,ach)??-Infinity)-(rankMetrics[sort](a,global,ach)??-Infinity)||b.played-a.played||name(a.id).localeCompare(name(b.id));return (winRate(b)??-1)-(winRate(a)??-1)||b.played-a.played||name(a.id).localeCompare(name(b.id));});
 return heading+`<details class="ranking-selection" ${state.rankOpen?'open':''}><summary>Characters (${rankingIds(state).length}/45)</summary><div class="row">${button('rank-all','Select all')}${button('rank-none','Clear selection')}</div>${sets.map(s=>{const ids=s.heroes.map(h=>h.id),chosen=rankingIds(state);return `<section class="set"><div class="row spread"><strong>${esc(s.name)} (${ids.filter(id=>chosen.includes(id)).length}/${ids.length})</strong>${button('rank-set',ids.every(id=>chosen.includes(id))?'Clear set':'Select set',s.id)}</div>${heroChecks(s.heroes,chosen,'data-rank-hero')}</section>`;}).join('')}</details><label>Rank by<select data-stats-field="sort">${options([['elo','Elo (all-time)'],['rate','Win percentage'],['wins','Wins'],['played','Matches played'],...Object.entries(rankLabels)],sort)}</select></label><label>Minimum completed matches<select data-stats-field="minGames">${options([['0','All characters'],['1','1+'],['5','5+'],['10','10+'],['20','20+'],['50','50+']],String(state.minGames??0))}</select></label><label>Additional ranking column<select data-stats-field="rankExtra">${options([['','None'],...Object.entries(rankLabels)],state.rankExtra??'')}</select></label><h2>Character rankings</h2>${!rows.length?'<p class="muted">No characters selected. Choose sets or individual characters above.</p>':''}${!stats.selected.length?'<p class="notice">No completed matches in this selection. Record results to populate the statistics.</p>':''}${table(['#','Character','P','W','L','D','Win %','Elo',...visibleMetrics.map(k=>rankLabels[k])],rows.map((r,i)=>`<tr><td>${sort==='elo'?!global.rows.get(r.id).ratedPlayed?'—':i+1:rankMetrics[sort]&&rankMetrics[sort](r,global,ach)==null?'—':!r.played?'—':i+1}</td><th scope="row">${button('hero',name(r.id),r.id)}</th>${recordCells(r)}<td>${global.rows.get(r.id).ratedPlayed?fmt(global.rows.get(r.id).rating):'—'}</td>${cells(visibleMetrics.map(k=>rankValue(k,r,global,ach)))}</tr>`).join(''))}<p class="muted">Unrated characters start at 1500 internally. Elo uses rated completed series only, K = 32; a draw scores ½.</p></section>`;
}
function matrixView(stats,state){
 const rowIds=matrixHeroIds(state,'Row'),colIds=matrixHeroIds(state,'Col');
 const rows=rowIds.map(id=>stats.rows.get(id)),cols=colIds.map(id=>heroById.get(id));
 const pair=state.pair&&rowIds.includes(state.pair[0])&&colIds.includes(state.pair[1])?state.pair:null;
 const hasMatrix=rows.length>0&&cols.length>0;
 const dimensions=`${rows.length} ${rows.length===1?'row':'rows'} × ${cols.length} ${cols.length===1?'column':'columns'}`;
 return `<h2>Match-up matrix</h2><div class="two">
  <label>Row characters<select data-stats-field="matrixRowSet">${options(matrixOptions,matrixSet(state,'Row'))}</select></label>
  <label>Column opponents<select data-stats-field="matrixColSet">${options(matrixOptions,matrixSet(state,'Col'))}</select></label>
 </div><div class="row">${button('matrix-same','Copy rows to columns')}${button('matrix-reset','Show all sets')}</div>
 <label>Cell metric<select data-stats-field="matrixMetric">${options([['rate','Win percentage'],['score','Score percentage (draw = half)'],['played','Matches played'],['difference','Win–loss differential'],['winningHealth','Average winning health'],['minutes','Average minutes'],['turns','Average turns'],['initiative','First-player advantage'],['ultimate','Games with an Ultimate']],state.matrixMetric??'rate')}</select></label>
 ${matrixPicker(state,'Row','Row characters',rowIds)}${matrixPicker(state,'Col','Column opponents',colIds)}
 <p class="muted">${dimensions}.${hasMatrix?' Cells show the selected metric and match count against the column opponent. Colour treats a draw as half a win. Tap a cell for the exact record.':''}</p>
 ${pair?pairDetail(stats,pair):''}${hasMatrix?matrix(rows,cols,state.matrixMetric):'<p class="notice">Choose at least one character for each axis to show the matrix.</p>'}`;
}
function matrixValue(key,r,pair){if(key==='played')return {text:r.played,n:r.played};if(key==='difference')return {text:r.wins-r.losses,n:r.played};if(key==='rate'||key==='score')return {text:Math.round((key==='score'?scoreRate(r):winRate(r))*100)+'%',n:r.played};if(key==='initiative'){const v=pair?initiativeGap(pair):null;return {text:pct(v),n:(pair?.first.played??0)+(pair?.second.played??0)};}const m=pair?.[key==='ultimate'?'ultimateGames':key];return {text:m?.count?(key==='ultimate'?pct(average(m)):average(m).toFixed(1)):'—',n:m?.count??0};}
function pairDetail(stats,[a,b]){const hero=stats.rows.get(a),r=hero?.byOpponent.get(b);return `<p class="notice">${esc(name(a))} vs ${esc(name(b))}: ${r?`${r.wins} wins, ${r.losses} losses, ${r.draws} draws (${percent(r)} wins)`:'No matches recorded.'}</p>${r?table(['Date','Result','Source'],hero.recent.filter(e=>e.opponentId===b).slice(-12).reverse().map(e=>`<tr>${cells([day(e.date),e.result==='wins'?'Win':e.result==='losses'?'Loss':'Draw',e.scope])}</tr>`).join('')):''}`;}
function matrix(rows,cols,metric='rate'){return `<div class="matrix-scroll" tabindex="0" aria-label="Scrollable match-up matrix"><table class="matrix-table"><thead><tr><th scope="col">Character</th>${cols.map(h=>`<th scope="col">${esc(h.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${button('hero',name(r.id),r.id)}</th>${cols.map(h=>{if(r.id===h.id)return '<td class="matrix-self">—</td>';const rec=r.byOpponent.get(h.id);if(!rec)return '<td class="muted">—</td>';const p=winRate(rec),strength=scoreRate(rec),pair=r.byOpponentGames.get(h.id),value=matrixValue(metric,rec,pair);return `<td><button class="matrix-cell ${['rate','score','difference'].includes(metric)?(strength>.5?'matrix-good':strength<.5?'matrix-bad':''):''}" data-stats-action="pair" data-id="${r.id}|${h.id}" aria-label="${esc(name(r.id)+' against '+h.name+': '+value.text+', '+value.n+' samples')}">${esc(value.text)}<small>n=${value.n}</small></button></td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;}
const averageModes=[['combined','Combined'],['wins','Wins'],['losses','Losses']];
function gameAverages(r,mode='combined'){
 const metrics=r.gameMetricsByResult[mode]??r;
 const rows=[
  ...(mode==='combined'?[['Winning health',avg(r.winningHealth)]]:[]),
  ['Final health',mode==='losses'?'N/A':avg(metrics.health)],
  ['Final CP',avg(metrics.cp)],
  ['Turns',avg(metrics.turns)],
  ['Minutes',avg(metrics.minutes)],
  ['Ultimates',avg(metrics.ultimates)]
 ];
 const controls=averageModes.map(([value,label])=>`<button type="button" class="${value===mode?'primary':''}" data-stats-action="average-mode" data-id="${value}" aria-pressed="${value===mode}">${label}</button>`).join('');
 return `<div class="row" role="group" aria-label="Game averages by result">${controls}</div>${table(['Metric','Average (n)'],rows.map(([label,value])=>`<tr><th scope="row">${label}</th>${cells([value])}</tr>`).join(''))}`;
}
const profileSections=[['summary','Summary'],['games','Game analytics'],['telemetry','Detailed telemetry'],['events','Event statistics'],['mechanics','Status effects & sources'],['elo','Elo'],['achievements','Tournaments'],['matchups','Match-ups'],['recent','Recent form']];
function profile(r,g,a,state){const panel=(id)=>`<section class="panel" ${(state.profileTab??'summary')===id?'':'hidden'}>`;const nav=`<div class="stats-nav" role="group" aria-label="Character statistics sections">${profileSections.map(([id,label])=>`<button data-stats-action="profile-tab" data-id="${id}" aria-pressed="${(state.profileTab??'summary')===id}">${label}</button>`).join('')}</div>`;const streak=r.streak===0?'—':Math.abs(r.streak)+(r.streak>0?' W':' L');return `${nav}${panel('summary')}<h2>Match performance</h2><div class="grid">${tile(r.played,'Matches')}${tile(r.wins,'Wins')}${tile(r.losses,'Losses')}${tile(r.draws,'Draws')}${tile(percent(r),'Win rate')}${tile(streak,'Current streak')}${tile(r.longestWinStreak,'Longest win streak')}</div></section>${panel('games')}<h2>Game statistics</h2>${table(['Record','P','W','L','D','Win %'],[['All games',r.games],['Starts first',r.first],['Starts second',r.second]].map(([n,s])=>`<tr><th scope="row">${n}</th>${recordCells(s)}</tr>`).join(''))}<p class="muted">Games from completed series only. Starter records use known starters. Combined includes draws. Averages show sample size in brackets and exclude missing values.</p>${gameAverages(r,state.averageMode)}${advancedProfile(r,state)}</section>${panel('telemetry')}${telemetryProfile(r,state)}</section>${panel('events')}${eventsProfile(r,state)}</section>${panel('mechanics')}${mechanicsProfile(r,state)}</section>${panel('elo')}<h2>Elo · all time</h2><div class="grid">${tile(g.ratedPlayed?fmt(g.rating):'Unrated','Rating')}${tile(g.ratedPlayed,'Rated matches')}${tile(avg(g.opponentRating),'Average opponent rating')}</div>${trend(g.ratingHistory)}${g.ratingHistory.length?table(['Date','Opponent','Change','Rating'],g.ratingHistory.slice(-10).reverse().map(e=>`<tr>${cells([day(e.date),name(e.opponentId),(e.change>=0?'+':'')+e.change.toFixed(1),fmt(e.rating)])}</tr>`).join('')):'<p class="muted">No rated completed matches.</p>'}</section>${panel('achievements')}<h2>Tournament achievements · all time</h2><div class="grid">${tile(a.entered,'Entered')}${tile(a.completed,'Completed')}${tile(a.qualifications,'Advancements')}${tile(a.groupWins,'Group/stage wins')}${tile(a.titles,'Unambiguous titles')}${tile(avg(a.placement,'%'),'Average group finish')}${tile(a.groupsCompleted?pct(a.groupWins/a.groupsCompleted):'—','Group win rate')}${tile(a.groupsCompleted,'Groups completed')}</div><p class="muted">Average group finish is normalised by group size: 100% for first, 0% for an outright last place; shared ranks receive the same score. Each completed group counts once; brackets show the number of groups. A title requires one completed terminal stage with one group and one outright winner. Parallel branches and tied winners are not inferred as overall champions.</p></section>${panel('matchups')}<h2>By opponent set</h2>${table(['Set','P','W','L','D','Win %'],sets.map(s=>`<tr><th scope="row">${esc(s.name)}</th>${recordCells(r.bySet.get(s.id)??{played:0,wins:0,losses:0,draws:0})}</tr>`).join(''))}<h2>Head-to-head</h2>${headToHead(r,state)}</section>${panel('recent')}<h2>Recent form · last 10 matches</h2>${r.recent.length?table(['Date','Opponent','Result','Source'],r.recent.slice(-10).reverse().map(e=>`<tr>${cells([day(e.date),name(e.opponentId),e.result==='wins'?'Win':e.result==='losses'?'Loss':'Draw',e.scope+(e.rated?' · Rated':' · Casual')])}</tr>`).join('')):'<p class="muted">No results in selection.</p>'}</section>`;}
function headToHead(r,state){const set=state.headSet??'',opponent=state.headOpponent??'',available=[...r.byOpponent].filter(([id])=>inSet(id,set)).sort((a,b)=>name(a[0]).localeCompare(name(b[0]))),shown=available.filter(([id])=>!opponent||id===opponent);return `<div class="two"><label>Opponent set<select data-stats-field="headSet">${options(setOptions,set)}</select></label><label>Opponent<select data-stats-field="headOpponent">${options([['','All opponents'],...available.map(([id])=>[id,name(id)]),...(opponent&&!available.some(([id])=>id===opponent)?[[opponent,name(opponent)+' (no matches)']]:[])],opponent)}</select></label></div>${button('head-reset','Clear opponent filters')}<p class="muted">${shown.length} of ${r.byOpponent.size} recorded opponents in the current match selection.</p>${shown.length?table(['Opponent','P','W','L','D','Win %'],shown.map(([id,s])=>`<tr><th scope="row">${button('hero',name(id),id)}</th>${recordCells(s)}</tr>`).join('')):'<p class="muted">No opponents match these filters.</p>'}`;}
function trend(history){if(!history.length)return '';const vals=[1500,...history.map(e=>e.rating)],lo=vals.reduce((a,b)=>Math.min(a,b),1500)-10,hi=vals.reduce((a,b)=>Math.max(a,b),1500)+10,x=i=>12+296*i/(vals.length-1),y=v=>86-70*(v-lo)/(hi-lo);return `<svg class="elo-trend" viewBox="0 0 320 100" role="img" aria-label="Elo trend from 1500 to ${fmt(vals.at(-1))}"><line x1="12" x2="308" y1="${y(1500)}" y2="${y(1500)}" stroke="currentColor" opacity=".4" stroke-dasharray="4 4"/><polyline points="${vals.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--gold)" stroke-width="2"/><circle cx="308" cy="${y(vals.at(-1))}" r="3" fill="var(--gold)"/></svg><p class="muted">Rating trend · ${history.length} rated matches · dashed line = 1500</p>`;}
export function statsController({root,getData,refresh,isActive}){
 const state={rankIds:heroes.map(h=>h.id),rankOpen:false,filters:defaultFilters(),filtersOpen:false,
  tab:'overview',compareIds:['barbarian','moon-elf'],minGames:'0',set:'',matrixRowSet:'',matrixColSet:'',matrixRowIds:[],matrixColIds:[],
  headSet:'',headOpponent:'',sort:'elo',hero:null,pair:null};
 const matrixPickerSelector=axis=>`[data-matrix-picker="${axis}"]`;
 const rememberDisclosures=()=>{
  state.filtersOpen=root.querySelector('.stats-filters details')?.open??false;
  state.rankOpen=root.querySelector('.ranking-selection')?.open??state.rankOpen;
  for(const axis of matrixAxes){
   const picker=root.querySelector(matrixPickerSelector(axis));
   if(picker)state[`matrix${axis}Open`]=picker.open;
  }
 };
 const refreshMatrix=focus=>{
  const lists=matrixAxes.map(axis=>`${matrixPickerSelector(axis)} .matrix-picker-list`);
  const positions=lists.map(selector=>root.querySelector(selector)?.scrollTop);
  refresh();
  lists.forEach((selector,i)=>{
   const list=root.querySelector(selector);
   if(list&&positions[i]!==undefined)list.scrollTop=positions[i];
  });
  if(focus)root.querySelector(focus)?.focus({preventScroll:true});
 };

 root.addEventListener('click',e=>{
  if(!isActive())return;
  const b=e.target.closest('[data-stats-action]');
  if(!b)return;
  rememberDisclosures();
  const {statsAction:action,id}=b.dataset;
  switch(action){
   case'rank-all':state.rankIds=heroes.map(h=>h.id);break;
   case'rank-none':state.rankIds=[];break;
   case'rank-set':{
    const ids=sets.find(s=>s.id===id).heroes.map(h=>h.id);
    state.rankIds=ids.every(id=>state.rankIds.includes(id))?state.rankIds.filter(id=>!ids.includes(id)):[...new Set([...state.rankIds,...ids])];
    break;
   }
   case'event-page':state.eventPage=String(Math.max(0,Number(state.eventPage??0)+Number(id)));break;
   case'profile-tab':if(profileSections.some(([key])=>key===id))state.profileTab=id;break;
   case'hero':
    state.profileTab='summary';state.hero=id;state.headSet='';state.headOpponent='';refresh();window.scrollTo(0,0);return;
   case'back':state.hero=null;break;
   case'overview':case'compare':case'rankings':case'matrix':case'status':state.tab=action;state.hero=null;state.pair=null;break;
   case'pair':{
    state.pair=id.split('|');
    const scroll=root.querySelector('.matrix-scroll'),left=scroll?.scrollLeft??0,top=scroll?.scrollTop??0;
    refreshMatrix();
    const next=root.querySelector('.matrix-scroll');
    if(next){next.scrollLeft=left;next.scrollTop=top;}
    return;
   }
   case'matrix-same':
    state.matrixColSet=state.matrixRowSet;
    if(state.matrixRowSet==='custom')state.matrixColIds=state.matrixRowIds.slice();
    state.pair=null;
    refreshMatrix('[data-stats-action="matrix-same"]');
    return;
   case'matrix-reset':
    state.matrixRowSet='';state.matrixColSet='';state.pair=null;
    refreshMatrix('[data-stats-action="matrix-reset"]');
    return;
   case'matrix-clear':
    if(!matrixAxes.includes(id))return;
    state[`matrix${id}Ids`]=[];state.pair=null;
    refreshMatrix(`${matrixPickerSelector(id)} [data-stats-action="matrix-clear"]`);
    return;
   case'telemetry-mode':if(['combined','wins','losses','draws'].includes(id))state.telemetryMode=id;break;
   case'average-mode':{
    const mode=averageModes.find(([value])=>value===id)?.[0];
    if(!mode)return;
    state.averageMode=mode;
    refresh();
    root.querySelector('[data-stats-action="average-mode"][aria-pressed="true"]')?.focus({preventScroll:true});
    return;
   }
   case'head-reset':state.headSet='';state.headOpponent='';break;
   case'export-mechanics':{downloadCSV(exportCSV(getData(),'mechanics',{filters:state.filters,heroIds:state.hero?[state.hero]:undefined,mechanicResult:state.mechanicResult}),`dt-mechanics-${new Date().toISOString().slice(0,10)}.csv`);return;}
   case'export-csv':{
    if(state.tab==='status'){downloadCSV(exportCSV(getData(),'mechanics',{filters:state.filters,set:state.mechanicSet??'',mechanicResult:state.mechanicResult}),`dt-mechanics-${new Date().toISOString().slice(0,10)}.csv`);return;}
    const exportStats=calculateStatistics(getData().matches,state.filters),matchup=state.tab==='matrix',type=matchup?'matchups':'statistics';
    const selection=matchup?{heroIds:matrixHeroIds(state,'Row'),opponentIds:matrixHeroIds(state,'Col')}
     :{heroIds:state.tab==='compare'?[...new Set(state.compareIds.filter(Boolean))]:rankingIds(state).filter(id=>exportStats.rows.get(id).played>=Number(state.minGames??0))};
    downloadCSV(exportCSV(getData(),type,{filters:state.filters,...selection}),`dt-${type}-filtered-${new Date().toISOString().slice(0,10)}.csv`);
    return;
   }
   case'reset':state.filters=defaultFilters();state.headOpponent='';state.pair=null;break;
   default:return;
  }
  refreshMatrix();
 });

 root.addEventListener('change',e=>{
  if(!isActive())return;
  const input=e.target,{rankHero,matrixHero,statsField:key}=input.dataset;
  if(!rankHero&&!matrixHero&&!key)return;
  rememberDisclosures();
  if(rankHero){
   state.rankOpen=true;
   state.rankIds=input.checked?[...new Set([...state.rankIds,rankHero])]:state.rankIds.filter(h=>h!==rankHero);
   refresh();
   return;
  }
  if(matrixHero){
   const axis=input.closest('[data-matrix-picker]')?.dataset.matrixPicker;
   if(!matrixAxes.includes(axis)||!heroById.has(matrixHero))return;
   const field=`matrix${axis}Ids`;
   state[field]=input.checked?[...new Set([...state[field],matrixHero])]:state[field].filter(id=>id!==matrixHero);
   state.pair=null;
   refreshMatrix(`${matrixPickerSelector(axis)} [data-matrix-hero="${matrixHero}"]`);
   return;
  }
  const axis=matrixAxes.find(axis=>key===`matrix${axis}Set`);
  if(axis){
   state[key]=input.value;
   state[`matrix${axis}Open`]=input.value==='custom';
   state.pair=null;
   refreshMatrix(`[data-stats-field="${key}"]`);
   return;
  }
  if(key.startsWith('compare')){const i=Number(key.slice(7));state.compareIds[i]=input.value;state.compareIds=[...state.compareIds];}
  else if(['set','sort','rankExtra','minGames','headSet','headOpponent','matrixMetric','scatterX','scatterY','telemetryGame','distribution','eventView','eventResult','eventGame','eventOwner','eventKind','eventPage','mechanicResult','mechanicCategory','mechanicName','mechanicMetric','mechanicSet'].includes(key)){
   state[key]=input.value;if(['eventView','eventGame','eventOwner','eventKind'].includes(key))state.eventPage='0';
   if(key==='headSet')state.headOpponent='';
   if(key==='set')state.rankIds=heroes.filter(h=>!state.set||h.setId===state.set).map(h=>h.id);
  }else{
   state.headOpponent='';
   state.filters[key]=input.value;
   if(key==='scope'&&input.value==='standalone')state.filters.tournamentId='';
   if(key==='tournamentId'&&input.value)state.filters.scope='tournament';
  }
  state.pair=null;
  refreshMatrix();
 });
 return {
  tournaments:()=>profileTournaments(getData(),state.hero),
  render:()=>statisticsView(getData(),state),
  chooseTournament:id=>{state.headOpponent='';state.filtersOpen=true;state.filters.tournamentId=id;if(id)state.filters.scope='tournament';state.pair=null;},
  open:id=>{state.profileTab='summary';state.hero=id;state.headSet='';state.headOpponent='';},
  reset:()=>{state.hero=null;}
 };
}

const pct=v=>v==null?'—':(100*v).toFixed(1)+'%';
const rankLabels={margin:'Average health differential',winningMargin:'Average winning margin',losingMargin:'Average losing margin',coverage:'Match-up coverage',initiative:'First-player advantage',ultimate:'Games with an Ultimate',groupRate:'Group win rate (all-time)',expected:'Actual − expected score',eventOpponentDealt:'Attributed damage dealt/game',eventReactive:'Reactive rerolls caused/game',eventChanges:'Non-random changes caused/game',eventCards:'Special card movements/game'};
const rankMetrics={
 margin:r=>average(r.margin),winningMargin:r=>average(r.winningMargin),losingMargin:r=>average(r.losingMargin),coverage:r=>r.played?coverage(r):null,initiative:initiativeGap,ultimate:r=>average(r.ultimateGames),
 groupRate:(r,g,a)=>a.get(r.id).groupsCompleted?a.get(r.id).groupWins/a.get(r.id).groupsCompleted:null,
 expected:r=>r.expectedScore.count?average(r.actualScore)-average(r.expectedScore):null,eventOpponentDealt:r=>average(r.events.metrics.opponentDealt),eventReactive:r=>average(r.events.metrics.rerollsCaused),eventChanges:r=>average(r.events.metrics.changesCaused),eventCards:r=>average(r.events.metrics.specialCards)
};
function rankValue(key,r,g,a){const v=rankMetrics[key](r,g,a);return v==null?'—':key.startsWith('event')?v.toFixed(1)+' (n='+r.events.games+')':['coverage','initiative','ultimate','groupRate','expected'].includes(key)?pct(v):v.toFixed(1);}
const compareNames=[['','No character'],...heroes.map(h=>[h.id,h.name])];
function compare(stats,global,ach,state){
 const chosen=[...new Set((state.compareIds??['barbarian','moon-elf']).filter(id=>heroById.has(id)))];
 const controls=Array.from({length:4},(_,i)=>`<label>Character ${i+1}<select data-stats-field="compare${i}">${options(compareNames,state.compareIds?.[i]??'')}</select></label>`).join('');
 const values=[['Matches',r=>r.played],['Win rate',r=>percent(r)],['Elo (all-time)',r=>global.rows.get(r.id).ratedPlayed?fmt(global.rows.get(r.id).rating):'—'],['Match-up coverage',r=>pct(coverage(r))],['First-player win rate',r=>percent(r.first)],['Second-player win rate',r=>percent(r.second)],...Object.keys(rankMetrics).filter(k=>k!=='coverage').map(k=>[rankLabels[k],r=>rankValue(k,r,global,ach)]),['Average group finish (all-time)',r=>avg(ach.get(r.id).placement,'%')],['Average turns',r=>avg(r.turns)],['Average minutes',r=>avg(r.minutes)],['Telemetry coverage',r=>r.telemetryGames+'/'+r.games.played],['Phase 4 coverage',r=>r.events.games+'/'+r.games.played],...TELEMETRY_FIELDS.map(k=>[telemetryLabels[k],r=>avg(r.telemetry[k])])];
 return `<h2>Character comparison</h2><div class="two">${controls}</div><p class="muted">Choose up to four distinct characters. Blank values mean no usable data; match filters apply except to all-time achievements and Elo.</p>${chosen.length?table(['Metric',...chosen.map(name)],values.map(([label,fn])=>`<tr><th scope="row">${esc(label)}</th>${cells(chosen.map(id=>fn(stats.rows.get(id))))}</tr>`).join(''),'stats-compare')+compareElo(chosen,global):'<p class="notice">Choose at least one character.</p>'}`;
}
function bar(label,value,max,display){return `<div class="stats-bar"><small>${esc(label)}</small><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${max?Math.min(100,Math.max(0,value/max*100)):0}%"></div></div><small>${esc(display)}</small></div>`;}
function lineChart(points,label){if(!points.length)return '<p class="muted">Not enough recorded data.</p>';const x=i=>30+275*i/Math.max(1,points.length-1),y=v=>145-125*v;return `<svg class="stats-chart" viewBox="0 0 320 165" role="img" aria-label="${esc(label)}"><line x1="30" x2="305" y1="${y(.5)}" y2="${y(.5)}" stroke="currentColor" opacity=".5" stroke-dasharray="4 4"/><text x="1" y="24" font-size="10" fill="currentColor">100%</text><text x="7" y="85" font-size="10" fill="currentColor">50%</text><text x="14" y="148" font-size="10" fill="currentColor">0%</text><polyline points="${points.map((p,i)=>x(i)+','+y(p)).join(' ')}" fill="none" stroke="var(--gold)" stroke-width="2"/>${points.length===1?`<circle cx="30" cy="${y(points[0])}" r="3" fill="var(--gold)"/>`:''}</svg>`;}
function advancedProfile(r,state){const form=rollingForm(r),key=state.distribution??'health',distOptions=[['health','Winning final health'],['margin','Health differential (all results)'],['turns','Turns'],['minutes','Duration (minutes)'],['cp','Final CP']],distLabel=distOptions.find(([id])=>id===key)?.[1]??'Winning final health',samples=r.gameSamples.filter(g=>key!=='health'||g.result==='wins').map(g=>g[key]).filter(Number.isFinite);
 const min=samples.length?samples.reduce((a,b)=>Math.min(a,b),Infinity):0,max=samples.length?samples.reduce((a,b)=>Math.max(a,b),-Infinity):0,step=Math.max(1,Math.ceil((max-min+1)/6)),start=Math.floor(min/step)*step,bins=Array.from({length:Math.min(8,Math.ceil((max-start+1)/step))},(_,i)=>({lo:start+i*step,hi:start+(i+1)*step-1,n:0}));
 for(const n of samples){const i=Math.floor((n-start)/step);if(bins[i])bins[i].n++;}
 return `<h3>Additional game metrics</h3>${table(['Metric','Value'],[['Winning margin',avg(r.winningMargin)],['Losing margin',avg(r.losingMargin)],['Health differential',avg(r.margin)],['Known games with ≥1 Ultimate',pct(average(r.ultimateGames))+' ('+r.ultimateGames.count+')'],['Match-up coverage',r.byOpponent.size+' / '+(heroes.length-1)],['First − second win rate',pct(initiativeGap(r))],['Rated actual score',pct(average(r.actualScore))],['Rated expected score',pct(average(r.expectedScore))]].map(([l,v])=>`<tr><th scope="row">${esc(l)}</th><td><span>${esc(v)}</span></td></tr>`).join(''))}<p class="muted">Margins require both final health values. Initiative gap requires both starter groups. Expected score uses the historical pre-match all-time Elo (draw = half).</p><div class="stats-visuals"><div><h3>Rolling win rate · last 10 series</h3>${lineChart(form.map(p=>p.winRate),'Rolling match win rate')}${form.length?`<p class="muted">Latest: ${pct(form.at(-1).winRate)} (n=${form.at(-1).count})</p>`:''}</div><div><h3>Game distribution</h3><label>Measure<select data-stats-field="distribution">${options(distOptions,key)}</select></label><p class="muted">${esc(distLabel)} · n=${samples.length}</p>${samples.length?bins.map(b=>bar(b.lo===b.hi?String(b.lo):b.lo+'–'+b.hi,b.n,samples.length,b.n)).join(''):'<p class="muted">No usable measurements.</p>'}</div></div><h3>By tournament format</h3>${table(['Format','P','W','L','D','Win %'],[...r.byFormat].map(([key,v])=>`<tr><th scope="row">${esc(({roundRobin:'Round robin',swiss:'Swiss',knockout:'Knockout',doubleRoundRobin:'Double round robin'})[key]??key)}</th>${recordCells(v)}</tr>`).join(''))}`;
}
function overview(stats,global,ach,state){const rs=[...stats.rows.values()],played=rs.filter(r=>r.played),games=rs.reduce((n,r)=>n+r.games.played,0)/2,first=rs.reduce((out,r)=>({played:out.played+r.first.played,wins:out.wins+r.first.wins}),{played:0,wins:0}),pairCount=rs.reduce((n,r)=>n+r.byOpponent.size,0)/2,maxPairs=heroes.length*(heroes.length-1)/2;
 const top=played.sort((a,b)=>b.played-a.played).slice(0,10),form=rs.filter(r=>r.expectedScore.count).sort((a,b)=>(average(b.actualScore)-average(b.expectedScore))-(average(a.actualScore)-average(a.expectedScore))).slice(0,8);
 const axes={elo:['Elo (all-time)',r=>global.rows.get(r.id).ratedPlayed?global.rows.get(r.id).rating:null],win:['Win rate (%)',r=>r.played?winRate(r)*100:null],minutes:['Average minutes',r=>average(r.minutes)],turns:['Average turns',r=>average(r.turns)],health:['Average final health',r=>average(r.health)],ultimate:['Ultimate game frequency (%)',r=>r.ultimateGames.count?average(r.ultimateGames)*100:null],finish:['Group finish (%) all-time',r=>average(ach.get(r.id).placement)]};
 const xKey=state.scatterX??'turns',yKey=state.scatterY??'health',xAxis=axes[xKey]??axes.turns,yAxis=axes[yKey]??axes.health,axisOptions=Object.entries(axes).map(([id,a])=>[id,a[0]]);
 const points=played.filter(r=>Number.isFinite(xAxis[1](r))&&Number.isFinite(yAxis[1](r))),maxX=Math.max(1,...points.map(xAxis[1])),maxY=Math.max(1,...points.map(yAxis[1]));
 const scatter=`<svg class="stats-chart" viewBox="0 0 320 180" role="img" aria-label="${esc(xAxis[0]+' versus '+yAxis[0])}"><path d="M30 10V150H310" fill="none" stroke="currentColor"/><text x="160" y="175" fill="currentColor" font-size="10">${esc(xAxis[0])} (0–${maxX.toFixed(0)})</text><text x="35" y="12" fill="currentColor" font-size="10">${esc(yAxis[0])} (0–${maxY.toFixed(0)})</text>${points.map(r=>`<circle cx="${30+280*xAxis[1](r)/maxX}" cy="${150-130*yAxis[1](r)/maxY}" r="4" fill="var(--gold)"><title>${esc(name(r.id))}: ${xAxis[1](r).toFixed(1)}, ${yAxis[1](r).toFixed(1)}</title></circle>`).join('')}</svg>`;
 return `<h2>Performance overview</h2><div class="stats-overview">${tile(stats.selected.length,'Completed matches')}${tile(games,'Recorded games')}${tile(played.length+'/'+heroes.length,'Active characters')}${tile(pairCount+'/'+maxPairs,'Unique match-ups')}${tile(pct(pairCount/maxPairs),'Match-up coverage')}${tile(first.played?pct(first.wins/first.played):'—','First-player wins (n='+first.played+')')}</div><div class="stats-visuals"><div><h3>Most played characters</h3>${top.length?top.map(r=>bar(name(r.id),r.played,top[0].played,r.played)).join(''):'<p class="muted">No completed matches.</p>'}</div><div><h3>Compare statistical relationships</h3><div class="two"><label>Horizontal axis<select data-stats-field="scatterX">${options(axisOptions,xKey)}</select></label><label>Vertical axis<select data-stats-field="scatterY">${options(axisOptions,yKey)}</select></label></div>${points.length?scatter:'<p class="muted">No recorded turn and health averages.</p>'}</div></div><h3>Above/below Elo expectation</h3>${form.length?table(['Character','Rated sample','Actual','Expected','Difference'],form.map(r=>`<tr><th scope="row">${button('hero',name(r.id),r.id)}</th>${cells([r.expectedScore.count,pct(average(r.actualScore)),pct(average(r.expectedScore)),pct(average(r.actualScore)-average(r.expectedScore))])}</tr>`).join('')):'<p class="muted">No rated matches in the selection.</p>'}<p class="muted">Expected results use pre-match Elo; this is descriptive, not a prediction of future results. Draws are half a score.</p>`;
}

const telemetryLabels={hpLost:'Health lost',hpGained:'Health gained (incl. revival)',lowestHp:'Lowest health',maxDeficit:'Largest health deficit',prevented:'Prevented damage',primaryDealt:'Primary damage dealt',primaryReceived:'Primary damage received',returnReceived:'Return damage received',sideReceived:'Side damage received',upkeepReceived:'Upkeep damage received',drawn:'Cards drawn (deck routine)',played:'Cards played (standard)',sold:'Cards sold',cardCP:'CP spent on standard cards',cpGained:'CP gained',cpLost:'CP lost (all causes)',cpSpent:'CP paid voluntarily',effectCP:'CP paid beyond base card costs',upgrades:'Upgrade cards played',turnsTaken:'Turns started',defenceAttempts:'Defensive rolls started',activated:'Abilities entering resolution',failed:'Abilities failing before resolution',offensiveAttempts:'Offensive roll attempts',offensiveRerolls:'Offensive dice rerolled',declared:'Offensive abilities declared',emptyRolls:'Offensive rolls ended without ability'};
function telemetryProfile(r,state){
 const mode=state.telemetryMode??'combined',metrics=r.telemetryByResult[mode]??r.telemetry;
 const controls=[['combined','Combined'],['wins','Wins'],['losses','Losses'],['draws','Draws']].map(([id,label])=>`<button data-stats-action="telemetry-mode" data-id="${id}" aria-pressed="${id===mode}" class="${id===mode?'primary':''}">${label}</button>`).join('');
 const faces=r.diceFaces,total=faces.reduce((a,b)=>a+b,0),histories=[...r.healthTrajectories].sort((a,b)=>b.date-a.date),latest=histories.find(h=>h.id===state.telemetryGame)??histories[0];
 let chart='';
 if(latest){const x=v=>32+275*v/Math.max(1,latest.timeline.at(-1)[0]),y=v=>148-2.2*v;chart=`<svg class="stats-chart" viewBox="0 0 320 160" role="img" aria-label="Health progression, latest telemetry game"><text x="2" y="18" font-size="10" fill="currentColor">60 HP</text><text x="2" y="150" font-size="10" fill="currentColor">0 HP</text><path d="M32 16V148H307" stroke="currentColor" fill="none"/><polyline points="${latest.timeline.map(t=>x(t[0])+','+y(t[1])).join(' ')}" stroke="var(--gold)" fill="none" stroke-width="2"/><polyline points="${latest.timeline.map(t=>x(t[0])+','+y(t[2])).join(' ')}" stroke="#8ab3ec" fill="none" stroke-width="2"/></svg><p class="muted">Gold: ${esc(name(r.id))}; blue: ${esc(name(latest.opponentId))}. ${day(latest.date)} · ${latest.truncated?'Long game: intermediate late turns omitted.':'Recorded turn boundaries and final health.'}</p>`;}
 return `<h3>Detailed game telemetry</h3><p class="muted">${r.telemetryGames} of ${r.games.played} games recorded detailed non-test telemetry. Older games remain in historical statistics; missing telemetry is not zero.</p>${r.telemetryGames?`<div class="row">${controls}</div><div class="stats-visuals"><div>${table(['Measure','Average (n)'],TELEMETRY_FIELDS.slice(0,10).map(k=>`<tr><th scope="row">${esc(telemetryLabels[k])}</th><td><span>${esc(avg(metrics[k]))}</span></td></tr>`).join(''))}</div><div>${table(['Measure','Average (n)'],TELEMETRY_FIELDS.slice(10).map(k=>`<tr><th scope="row">${esc(telemetryLabels[k])}</th><td><span>${esc(avg(metrics[k]))}</span></td></tr>`).join(''))}</div></div><p class="muted">Health change is actual hero HP change, including revival; primary, return, side and upkeep values are resolved damage before overkill. Return damage may include self/status damage. Prevented excludes attack reductions and Nyra redirection. CP gained/lost records actual resource changes; card counters cover their named routines, and dice counts cover the main offensive roll attempts and initial defence-triggered rolls, not all supplementary or modified dice.</p><div class="stats-visuals"><div><h3>Natural offensive dice · all recorded games</h3>${faces.map((n,i)=>bar('Face '+(i+1),n,total,total?n+' ('+pct(n/total)+')':'0')).join('')}<p class="muted">${total} natural offensive dice rolled.</p><h3>Initial defence dice · all recorded games</h3>${r.defensiveFaces.map((n,i)=>bar('Face '+(i+1),n,r.defensiveFaces.reduce((x,y)=>x+y,0),n)).join('')}<h3>Ability resolution by roll attempt</h3>${r.activationAttempts.map((n,i)=>bar(i===3?'Other / special':'Attempt '+(i+1),n,r.activationAttempts.reduce((x,y)=>x+y,0),n)).join('')}</div><div><h3>Health progression by game</h3><label>Recorded game<select data-stats-field="telemetryGame">${options(histories.map(h=>[h.id,day(h.date)+' · '+name(h.opponentId)+' · '+h.outcome]),latest?.id)}</select></label>${chart}</div></div><h3>Offensive abilities · all recorded games</h3>${r.abilityBreakdown.size?table(['Ability','Declared','Resolution started','Failed'],[...r.abilityBreakdown].sort((a,b)=>b[1][0]-a[1][0]).map(([ability,counts])=>`<tr><th scope="row">${esc(ability)}</th>${cells(counts)}</tr>`).join('')):'<p class="muted">No ability declarations recorded.</p>'}`:'<p class="notice">Play a new match with the telemetry-enabled game app to populate these measures.</p>'}`;
}

function compareElo(ids,global){const histories=ids.map(id=>[id,global.rows.get(id).ratingHistory]).filter(([,h])=>h.length);if(!histories.length)return '<p class="muted">No rated match history for the chosen characters.</p>';
 const vals=histories.flatMap(([,h])=>[1500,...h.map(v=>v.rating)]),lo=Math.min(...vals)-10,hi=Math.max(...vals)+10,n=Math.max(...histories.map(([,h])=>h.length)),colours=['#edc36a','#8ab3ec','#9fdfb7','#f5a9c1'],x=i=>40+268*i/n,y=v=>147-125*(v-lo)/(hi-lo),line=histories.map(([id,h],i)=>`<polyline points="${[1500,...h.map(v=>v.rating)].map((v,j)=>x(j)+','+y(v)).join(' ')}" stroke="${colours[i]}" stroke-width="2" fill="none"><title>${esc(name(id))}</title></polyline>`).join('');
 return `<h3>All-time Elo comparison</h3><svg viewBox="0 0 320 175" class="stats-chart" role="img" aria-label="Elo by career rated-match number"><path d="M40 15V147H308" stroke="currentColor" fill="none"/><text x="1" y="24" fill="currentColor" font-size="10">${Math.round(hi)}</text><text x="1" y="147" fill="currentColor" font-size="10">${Math.round(lo)}</text><text x="40" y="164" fill="currentColor" font-size="10">0</text><text x="284" y="164" fill="currentColor" font-size="10">${n}</text>${line}</svg><div class="row">${histories.map(([id],i)=>`<small style="color:${colours[i]}">${esc(name(id))}</small>`).join('')}</div><p class="muted">Horizontal axis is each character’s own career rated-series number, not calendar time.</p>`;
}

function eventsProfile(r,state){
 const e=r.events,view=state.eventView??'summary',result=state.eventResult??'combined',metrics=e.byResult[result]??e.metrics;
 const controls=`<div class="two"><label>Event view<select data-stats-field="eventView">${options([['summary','Summary'],['dice','Dice history'],['damage','Damage sources'],['cards','Card movements'],['cp','CP payments']],view)}</select></label>${view==='summary'?`<label>Game results<select data-stats-field="eventResult">${options([['combined','Combined'],['wins','Wins'],['losses','Losses'],['draws','Draws']],result)}</select></label>`:''}</div>`;
 if(!e.games)return `<h2>Event statistics</h2><p class="muted">No games with Phase 4 event records. Older games remain included in all applicable historical and summary statistics.</p>`;
 let body='';
 if(view==='summary'){
  const total=e.naturalFaces.reduce((a,b)=>a+b,0);
  body=`<p class="muted">Means per complete Phase 4 game. Unknown attribution is shown separately, not assigned to the other character.</p>${table(['Measure','Average (n)'],Object.entries(DETAIL_FIELDS).map(([k,label])=>`<tr><th scope="row">${esc(label)}</th><td>${esc(avg(metrics[k]))}</td></tr>`).join(''))}<h3>All natural dice · all recorded games</h3>${e.naturalFaces.map((n,i)=>bar('Face '+(i+1),n,total,total?n+' ('+pct(n/total)+')':'0')).join('')}<p class="muted">Natural values only; changes after the roll do not affect the frequency chart. Initiative rolls are excluded.</p>${table(['Face',...DICE_KINDS.slice(0,5)],Array.from({length:6},(_,i)=>`<tr><th scope="row">${i+1}</th>${cells(e.facesByKind.map(a=>a[i]))}</tr>`).join(''))}`;
 }else if(view==='dice'){
  const games=[...e.histories].sort((a,b)=>b.date-a.date),g=games.find(g=>g.id===state.eventGame)??games[0],d=g.detail,ownerFilter=state.eventOwner??'all',kindFilter=state.eventKind??'all';
  const ownerLabel=o=>o===g.seat?name(r.id):o===1-g.seat?name(g.opponentId):'Unknown';
  const rows=d.dice.map((row,i)=>[row,i+1]).filter(([[,kind,owner]])=>(ownerFilter==='all'||(ownerFilter==='own'?owner===g.seat:ownerFilter==='opponent'?owner===1-g.seat:owner===2))&&(kindFilter==='all'||kind===Number(kindFilter)));
  const pageSize=50,last=Math.max(0,Math.ceil(rows.length/pageSize)-1),page=Math.max(0,Math.min(last,Number(state.eventPage??0)||0));
  body=`<label>Recorded game<select data-stats-field="eventGame">${options(games.map(h=>[h.id,day(h.date)+' · '+name(h.opponentId)+' · '+h.outcome]),g.id)}</select></label><div class="two"><label>Die owner<select data-stats-field="eventOwner">${options([['all','Both characters'],['own',name(r.id)],['opponent',name(g.opponentId)],['unknown','Unknown']],ownerFilter)}</select></label><label>Event type<select data-stats-field="eventKind">${options([['all','All events'],...DICE_KINDS.map((v,i)=>[String(i),v])],kindFilter)}</select></label></div><p class="muted">${rows.length} individual events. The actor caused the event; owner is whose die was rolled or changed.</p>${table(['#','Turn','Kind','Die owner','Actor','Before','After','Slot','Source'],rows.slice(page*pageSize,(page+1)*pageSize).map(([[turn,kind,owner,actor,before,after,slot,source],n])=>`<tr>${cells([n,turn,DICE_KINDS[kind],ownerLabel(owner),ownerLabel(actor),before||'—',after,slot||'—',d.sources[source]])}</tr>`).join(''))}<div class="row"><button data-stats-action="event-page" data-id="-1" ${page===0?'disabled':''}>Previous 50</button><span>Page ${page+1} of ${last+1}</span><button data-stats-action="event-page" data-id="1" ${page===last?'disabled':''}>Next 50</button></div>`;
 }else if(view==='damage'){
  body=`<p class="muted">All selected Phase 4 games. Gross is before mitigation; resolved is after mitigation, before overkill; HP lost is the tracked actual removal. Health transfers are separate. Ambiguous source ownership or combined mitigation is not guessed.</p>${table(['Direction','Category','Source','Gross','Resolved','HP lost','Events'],[...e.damage].sort((a,b)=>b[1][1]-a[1][1]).map(([k,v])=>`<tr>${cells([...JSON.parse(k),...v])}</tr>`).join(''))}<h3>Raw damage components</h3><p class="muted">The following gross components describe combined damage pools. They are not additional damage and cannot be added to the settled table.</p>${table(['Direction','Category','Source','Gross'],[...e.components].map(([k,v])=>`<tr>${cells([...JSON.parse(k),v[0]])}</tr>`).join(''))}`;
 }else if(view==='cp'){
  body=`<p class="muted">Actual CP gained or removed, grouped by payment type and known source. Dice/roll effect payments are distinct from base card prices; a die-changing card still has its normal card price.</p>${table(['Category','Source','CP','Events'],[...e.cp].sort((a,b)=>b[1][0]-a[1][0]).map(([k,v])=>`<tr>${cells([...JSON.parse(k),...v])}</tr>`).join(''))}`;
 }else{
  body=`<p class="muted">Events across all selected Phase 4 games. Different movements of the same card are separate events; installations are not additional card plays.</p>${table(['Movement','Card','ID','Count'],[...e.cards].sort((a,b)=>{const ak=JSON.parse(a[0]),bk=JSON.parse(b[0]);return ak[0]-bk[0]||b[1][0]-a[1][0];}).map(([k,v])=>{const [kind,id,label]=JSON.parse(k);return `<tr>${cells([CARD_KINDS[kind],label,id,v[0]])}</tr>`;}).join(''))}`;
 }
 return `<h2>Event statistics</h2><p class="muted">${e.games} of ${r.games.played} games contain full Phase 4 event data.</p>${controls}${body}`;
}

const sourceOutcomeFields=['Damage dealt','Damage received','Self damage','Damage received (owner unknown)','Health restored','Damage prevented'];
const mechanicModes=[['combined','All results'],['wins','Wins'],['losses','Losses'],['draws','Draws']];
const mechanicControls=state=>`<div class="two"><label>Game result<select data-stats-field="mechanicResult">${options(mechanicModes,state.mechanicResult??'combined')}</select></label><label>Source category<select data-stats-field="mechanicCategory">${options([['','All categories'],...mechanicCategories.map(x=>[x,x])],state.mechanicCategory??'')}</select></label></div>`;
const mechanicNote='<p class="muted">Only games with Phase 5 data are included. Damage is settled damage, not overkill-limited Health loss. Primary ability damage includes attack modifiers. Mixed mitigation and unknown ownership are shown separately. Balance changes are net observations; shared grants/removals and confirmed spends are overlapping evidence, not additive totals. A missing row is not proof that a mechanic has never been used.</p>';
function mechanicSources(out){
 const sources=sourceComparison(out);
 return sources.length?table(['Source category',...sourceOutcomeFields],sources.map(r=>`<tr><th scope="row">${esc(r.category)}</th>${cells(sourceOutcomeFields.map(k=>r.totals[k]??0))}</tr>`).join('')):'<p class="muted">No source outcomes recorded in this selection.</p>';
}
const mechanicRate=(amount,n)=>n?(amount/n).toFixed(2):'—';
function mechanicsProfile(r,state){
 const out=mechanicResult(r.mechanics,state.mechanicResult);
 if(!r.mechanics.games)return '<h2>Status effects & source outcomes</h2><p class="muted">No Phase 5 games recorded for this character. Historical statistics remain available.</p>';
 const rows=[...out.rows.values()].filter(x=>!state.mechanicCategory||x.category===state.mechanicCategory).sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));
 const names=rows.map(x=>[rowKey(x.category,x.name),x.category+' · '+x.name]);
 const selected=rows.find(x=>rowKey(x.category,x.name)===state.mechanicName);
 const shown=selected?[selected]:rows;
 return `<h2>Status effects & source outcomes</h2><p class="muted">${out.games} covered games (${r.mechanics.games} of ${r.games.played} total games have Phase 5 data) · ${out.turns} own turns.</p>${mechanicControls(state)}${button('export-mechanics','Export mechanic CSV')}${mechanicNote}<h3>Damage, healing and prevention by source</h3>${mechanicSources(out)}<h3>Individual tokens, resources and sources</h3><label>Mechanic / source<select data-stats-field="mechanicName">${options([['','All recorded sources'],...names],selected?state.mechanicName:'')}</select></label>${shown.length?table(['Category','Mechanic / source','Metric','Total','Events','Per covered game','Per own turn'],shown.flatMap(row=>mechanicMetrics.filter(k=>Object.hasOwn(row.totals,k)).map(k=>`<tr>${cells([row.category,row.name,k,row.totals[k],row.events[k],mechanicRate(row.totals[k],out.games),mechanicRate(row.totals[k],out.turns)])}</tr>`)).join('')):'<p class="muted">No matching entries.</p>'}${selected&&mechanicUtilisation(selected)!==null?`<p>Recorded roll success: ${(100*mechanicUtilisation(selected)).toFixed(1)}% (${selected.totals['Roll successes']??0}/${selected.totals['Roll attempts']}).</p>`:''}`;
}
function mechanicsGlobal(stats,state){
 const rows=[...stats.rows.values()].filter(r=>r.mechanics.games&&inSet(r.id,state.mechanicSet??''));
 const entries=rows.map(r=>({r,out:mechanicResult(r.mechanics,state.mechanicResult)}));
 const names=new Map();
 for(const {out} of entries)for(const [key,v] of out.rows)if(!state.mechanicCategory||v.category===state.mechanicCategory)names.set(key,v.category+' · '+v.name);
 const nameOptions=[...names].sort((a,b)=>a[1].localeCompare(b[1]));
 const key=names.has(state.mechanicName)?state.mechanicName:nameOptions[0]?.[0];
 const metric=state.mechanicMetric??'Damage dealt';
 const selected=entries.filter(({out})=>out.rows.has(key)).sort((a,b)=>(b.out.rows.get(key).totals[metric]??0)/b.out.games-(a.out.rows.get(key).totals[metric]??0)/a.out.games);
 const coverage=entries.reduce((n,{out})=>n+out.games,0);
 return `<h2>Status effects & source comparison</h2><p class="muted">${coverage} covered character-game records across ${entries.length} characters. Each game can contribute two character records.</p><label>Character set<select data-stats-field="mechanicSet">${options(setOptions,state.mechanicSet??'')}</select></label>${mechanicControls(state)}${mechanicNote}${entries.length? `<h3>Source outcome comparison by character</h3>${table(['Character','Source category','Covered games',...sourceOutcomeFields.map(k=>k+' / game')],entries.flatMap(({r,out})=>sourceComparison(out).map(x=>`<tr><th scope="row">${button('hero',name(r.id),r.id)}</th>${cells([x.category,out.games,...sourceOutcomeFields.map(k=>mechanicRate(x.totals[k]??0,out.games))])}</tr>`)).join(''))}<h3>Individual token or mechanic comparison</h3><div class="two"><label>Mechanic / source<select data-stats-field="mechanicName">${options(nameOptions,key)}</select></label><label>Compare metric<select data-stats-field="mechanicMetric">${options(mechanicMetrics.map(k=>[k,k]),metric)}</select></label></div>${selected.length?table(['Character','Covered games','Games with source','Total','Per game','Per own turn','Roll success','Wins / losses / draws with source'],selected.map(({r,out})=>{const a=out.rows.get(key),rate=mechanicUtilisation(a),total=a.totals[metric];return `<tr><th scope="row">${button('hero',name(r.id),r.id)}</th>${cells([out.games,a.games,total??'—',total===undefined?'—':mechanicRate(total,out.games),total===undefined?'—':mechanicRate(total,out.turns),rate===null?'—':(100*rate).toFixed(1)+'%', ['wins','losses','draws'].map(k=>r.mechanics.byResult[k].rows.get(key)?.games??0).join(' / ')])}</tr>`;}).join('')):'<p class="muted">No recorded entries for this source.</p>'}`:'<p class="muted">No eligible Phase 5 games in the selection yet.</p>'}`;
}
