import {portrait} from './portraits.js';
import {tournamentPicker} from './tournament-picker.js';
import {exportCSV,downloadCSV} from './csv.js';
import {heroes,heroById,sets} from './catalogue.js';
import {calculateStatistics,tournamentStatistics,winRate,scoreRate,average,localDay,coverage,initiativeGap,rollingForm} from './statistics.js';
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
 const heading=`<h1>Statistics</h1><p class="muted">Historical performance across your Dice Throne matches.</p><div class="stats-nav" role="group" aria-label="Statistics sections">${[['overview','Overview'],['rankings','Rankings'],['matrix','Match-up matrix'],['compare','Compare characters']].map(([id,label])=>`<button data-stats-action="${id}" aria-pressed="${state.tab===id}">${label}</button>`).join('')}</div><div class="row">${button('export-csv',state.tab==='matrix'?'Export head-to-head CSV':state.tab==='compare'?'Export comparison CSV':'Export rankings CSV')}</div>${filter}<section class="panel">`;
 if(state.tab==='matrix')return heading+matrixView(stats,state)+'</section>';
 if(state.tab==='overview')return heading+overview(stats,global,ach,state)+'</section>';
 if(state.tab==='compare')return heading+compare(stats,global,ach,state)+'</section>';

 const sort=state.sort;rows.sort((a,b)=>{if(sort==='elo')return Number(global.rows.get(b.id).ratedPlayed>0)-Number(global.rows.get(a.id).ratedPlayed>0)||global.rows.get(b.id).rating-global.rows.get(a.id).rating||name(a.id).localeCompare(name(b.id));if(sort==='wins')return Number(b.played>0)-Number(a.played>0)||b.wins-a.wins||b.played-a.played||name(a.id).localeCompare(name(b.id));if(sort==='played')return b.played-a.played||name(a.id).localeCompare(name(b.id));if(sort==='losingMargin')return (average(a.losingMargin)??Infinity)-(average(b.losingMargin)??Infinity)||b.played-a.played||name(a.id).localeCompare(name(b.id));if(rankMetrics[sort])return (rankMetrics[sort](b,global,ach)??-Infinity)-(rankMetrics[sort](a,global,ach)??-Infinity)||b.played-a.played||name(a.id).localeCompare(name(b.id));return (winRate(b)??-1)-(winRate(a)??-1)||b.played-a.played||name(a.id).localeCompare(name(b.id));});
 return heading+`<details class="ranking-selection" ${state.rankOpen?'open':''}><summary>Characters (${rankingIds(state).length}/45)</summary><div class="row">${button('rank-all','Select all')}${button('rank-none','Clear selection')}</div>${sets.map(s=>{const ids=s.heroes.map(h=>h.id),chosen=rankingIds(state);return `<section class="set"><div class="row spread"><strong>${esc(s.name)} (${ids.filter(id=>chosen.includes(id)).length}/${ids.length})</strong>${button('rank-set',ids.every(id=>chosen.includes(id))?'Clear set':'Select set',s.id)}</div>${heroChecks(s.heroes,chosen,'data-rank-hero')}</section>`;}).join('')}</details><label>Rank by<select data-stats-field="sort">${options([['elo','Elo (all-time)'],['rate','Win percentage'],['wins','Wins'],['played','Matches played'],...Object.entries(rankLabels)],sort)}</select></label><label>Minimum completed matches<select data-stats-field="minGames">${options([['0','All characters'],['1','1+'],['5','5+'],['10','10+'],['20','20+'],['50','50+']],String(state.minGames??0))}</select></label><h2>Character rankings</h2>${!rows.length?'<p class="muted">No characters selected. Choose sets or individual characters above.</p>':''}${!stats.selected.length?'<p class="notice">No completed matches in this selection. Record results to populate the statistics.</p>':''}${table(['#','Character','P','W','L','D','Win %','Elo',...(rankMetrics[sort]?[rankLabels[sort]]:[])],rows.map((r,i)=>`<tr><td>${sort==='elo'?!global.rows.get(r.id).ratedPlayed?'—':i+1:rankMetrics[sort]&&rankMetrics[sort](r,global,ach)==null?'—':!r.played?'—':i+1}</td><th scope="row">${button('hero',name(r.id),r.id)}</th>${recordCells(r)}<td>${global.rows.get(r.id).ratedPlayed?fmt(global.rows.get(r.id).rating):'—'}</td>${rankMetrics[sort]?cells([rankValue(sort,r,global,ach)]):''}</tr>`).join(''))}<p class="muted">Unrated characters start at 1500 internally. Elo uses rated completed series only, K = 32; a draw scores ½.</p></section>`;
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
 <label>Cell metric<select data-stats-field="matrixMetric">${options([['rate','Win percentage'],['score','Score percentage (draw = half)'],['played','Matches played'],['difference','Win–loss differential']],state.matrixMetric??'rate')}</select></label>
 ${matrixPicker(state,'Row','Row characters',rowIds)}${matrixPicker(state,'Col','Column opponents',colIds)}
 <p class="muted">${dimensions}.${hasMatrix?' Cells show the selected metric and match count against the column opponent. Colour treats a draw as half a win. Tap a cell for the exact record.':''}</p>
 ${pair?pairDetail(stats,pair):''}${hasMatrix?matrix(rows,cols,state.matrixMetric):'<p class="notice">Choose at least one character for each axis to show the matrix.</p>'}`;
}
function pairDetail(stats,[a,b]){const r=stats.rows.get(a)?.byOpponent.get(b);return `<p class="notice">${esc(name(a))} vs ${esc(name(b))}: ${r?`${r.wins} wins, ${r.losses} losses, ${r.draws} draws (${percent(r)} wins)`:'No matches recorded.'}</p>`;}
function matrix(rows,cols,metric='rate'){return `<div class="matrix-scroll" tabindex="0" aria-label="Scrollable match-up matrix"><table class="matrix-table"><thead><tr><th scope="col">Character</th>${cols.map(h=>`<th scope="col">${esc(h.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${button('hero',name(r.id),r.id)}</th>${cols.map(h=>{if(r.id===h.id)return '<td class="matrix-self">—</td>';const rec=r.byOpponent.get(h.id);if(!rec)return '<td class="muted">—</td>';const p=winRate(rec),strength=scoreRate(rec);return `<td><button class="matrix-cell ${strength>.5?'matrix-good':strength<.5?'matrix-bad':''}" data-stats-action="pair" data-id="${r.id}|${h.id}" aria-label="${esc(name(r.id)+' against '+h.name+': '+percent(rec)+', '+rec.played+' matches')}">${metric==='played'?rec.played:metric==='difference'?rec.wins-rec.losses:Math.round((metric==='score'?strength:p)*100)+'%'}<small>n=${rec.played}</small></button></td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;}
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
function profile(r,g,a,state){const streak=r.streak===0?'—':Math.abs(r.streak)+(r.streak>0?' W':' L');return `<section class="panel"><h2>Match performance</h2><div class="grid">${tile(r.played,'Matches')}${tile(r.wins,'Wins')}${tile(r.losses,'Losses')}${tile(r.draws,'Draws')}${tile(percent(r),'Win rate')}${tile(streak,'Current streak')}${tile(r.longestWinStreak,'Longest win streak')}</div><hr><h3>Game statistics</h3>${table(['Record','P','W','L','D','Win %'],[['All games',r.games],['Starts first',r.first],['Starts second',r.second]].map(([n,s])=>`<tr><th scope="row">${n}</th>${recordCells(s)}</tr>`).join(''))}<p class="muted">Games from completed series only. Starter records use known starters. Combined includes draws. Averages show sample size in brackets and exclude missing values.</p>${gameAverages(r,state.averageMode)}${advancedProfile(r)}</section><section class="panel"><h2>Elo · all time</h2><div class="grid">${tile(g.ratedPlayed?fmt(g.rating):'Unrated','Rating')}${tile(g.ratedPlayed,'Rated matches')}${tile(avg(g.opponentRating),'Average opponent rating')}</div>${trend(g.ratingHistory)}${g.ratingHistory.length?table(['Date','Opponent','Change','Rating'],g.ratingHistory.slice(-10).reverse().map(e=>`<tr>${cells([day(e.date),name(e.opponentId),(e.change>=0?'+':'')+e.change.toFixed(1),fmt(e.rating)])}</tr>`).join('')):'<p class="muted">No rated completed matches.</p>'}</section><section class="panel"><h2>Tournament achievements · all time</h2><div class="grid">${tile(a.entered,'Entered')}${tile(a.completed,'Completed')}${tile(a.qualifications,'Advancements')}${tile(a.groupWins,'Group/stage wins')}${tile(a.titles,'Unambiguous titles')}${tile(avg(a.placement,'%'),'Average group finish')}${tile(a.groupsCompleted?pct(a.groupWins/a.groupsCompleted):'—','Group win rate')}${tile(a.groupsCompleted,'Groups completed')}</div><p class="muted">Average group finish is normalised by group size: 100% for first, 0% for an outright last place; shared ranks receive the same score. Each completed group counts once; brackets show the number of groups. A title requires one completed terminal stage with one group and one outright winner. Parallel branches and tied winners are not inferred as overall champions.</p></section><section class="panel"><h2>By opponent set</h2>${table(['Set','P','W','L','D','Win %'],sets.map(s=>`<tr><th scope="row">${esc(s.name)}</th>${recordCells(r.bySet.get(s.id)??{played:0,wins:0,losses:0,draws:0})}</tr>`).join(''))}</section><section class="panel"><h2>Head-to-head</h2>${headToHead(r,state)}</section><section class="panel"><h2>Recent form · last 10 matches</h2>${r.recent.length?table(['Date','Opponent','Result','Source'],r.recent.slice(-10).reverse().map(e=>`<tr>${cells([day(e.date),name(e.opponentId),e.result==='wins'?'Win':e.result==='losses'?'Loss':'Draw',e.scope+(e.rated?' · Rated':' · Casual')])}</tr>`).join('')):'<p class="muted">No results in selection.</p>'}</section>`;}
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
   case'hero':
    state.hero=id;state.headSet='';state.headOpponent='';refresh();window.scrollTo(0,0);return;
   case'back':state.hero=null;break;
   case'overview':case'compare':case'rankings':case'matrix':state.tab=action;state.hero=null;state.pair=null;break;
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
   case'average-mode':{
    const mode=averageModes.find(([value])=>value===id)?.[0];
    if(!mode)return;
    state.averageMode=mode;
    refresh();
    root.querySelector('[data-stats-action="average-mode"][aria-pressed="true"]')?.focus({preventScroll:true});
    return;
   }
   case'head-reset':state.headSet='';state.headOpponent='';break;
   case'export-csv':{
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
  else if(['set','sort','minGames','headSet','headOpponent','matrixMetric'].includes(key)){
   state[key]=input.value;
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
  open:id=>{state.hero=id;state.headSet='';state.headOpponent='';},
  reset:()=>{state.hero=null;}
 };
}

const pct=v=>v==null?'—':(100*v).toFixed(1)+'%';
const rankLabels={margin:'Average health differential',winningMargin:'Average winning margin',losingMargin:'Average losing margin',coverage:'Match-up coverage',initiative:'First-player advantage',ultimate:'Games with an Ultimate',groupRate:'Group win rate (all-time)',expected:'Actual − expected score'};
const rankMetrics={
 margin:r=>average(r.margin),winningMargin:r=>average(r.winningMargin),losingMargin:r=>average(r.losingMargin),coverage:r=>r.played?coverage(r):null,initiative:initiativeGap,ultimate:r=>average(r.ultimateGames),
 groupRate:(r,g,a)=>a.get(r.id).groupsCompleted?a.get(r.id).groupWins/a.get(r.id).groupsCompleted:null,
 expected:r=>r.expectedScore.count?average(r.actualScore)-average(r.expectedScore):null
};
function rankValue(key,r,g,a){const v=rankMetrics[key](r,g,a);return v==null?'—':['coverage','initiative','ultimate','groupRate','expected'].includes(key)?pct(v):v.toFixed(1);}
const compareNames=[['','No character'],...heroes.map(h=>[h.id,h.name])];
function compare(stats,global,ach,state){
 const chosen=[...new Set((state.compareIds??['barbarian','moon-elf']).filter(id=>heroById.has(id)))];
 const controls=Array.from({length:4},(_,i)=>`<label>Character ${i+1}<select data-stats-field="compare${i}">${options(compareNames,state.compareIds?.[i]??'')}</select></label>`).join('');
 const values=[['Matches',r=>r.played],['Win rate',r=>percent(r)],['Elo (all-time)',r=>global.rows.get(r.id).ratedPlayed?fmt(global.rows.get(r.id).rating):'—'],['Match-up coverage',r=>pct(coverage(r))],['First-player win rate',r=>percent(r.first)],['Second-player win rate',r=>percent(r.second)],...Object.keys(rankMetrics).filter(k=>k!=='coverage').map(k=>[rankLabels[k],r=>rankValue(k,r,global,ach)]),['Average group finish (all-time)',r=>avg(ach.get(r.id).placement,'%')],['Average turns',r=>avg(r.turns)],['Average minutes',r=>avg(r.minutes)]];
 return `<h2>Character comparison</h2><div class="two">${controls}</div><p class="muted">Choose up to four distinct characters. Blank values mean no usable data; match filters apply except to all-time achievements and Elo.</p>${chosen.length?table(['Metric',...chosen.map(name)],values.map(([label,fn])=>`<tr><th scope="row">${esc(label)}</th>${cells(chosen.map(id=>fn(stats.rows.get(id))))}</tr>`).join(''),'stats-compare'):'<p class="notice">Choose at least one character.</p>'}`;
}
function bar(label,value,max,display){return `<div class="stats-bar"><small>${esc(label)}</small><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${max?Math.min(100,Math.max(0,value/max*100)):0}%"></div></div><small>${esc(display)}</small></div>`;}
function lineChart(points,label){if(!points.length)return '<p class="muted">Not enough recorded data.</p>';const x=i=>30+275*i/Math.max(1,points.length-1),y=v=>145-125*v;return `<svg class="stats-chart" viewBox="0 0 320 165" role="img" aria-label="${esc(label)}"><line x1="30" x2="305" y1="${y(.5)}" y2="${y(.5)}" stroke="currentColor" opacity=".5" stroke-dasharray="4 4"/><text x="1" y="24" font-size="10" fill="currentColor">100%</text><text x="7" y="85" font-size="10" fill="currentColor">50%</text><text x="14" y="148" font-size="10" fill="currentColor">0%</text><polyline points="${points.map((p,i)=>x(i)+','+y(p)).join(' ')}" fill="none" stroke="var(--gold)" stroke-width="2"/>${points.length===1?`<circle cx="30" cy="${y(points[0])}" r="3" fill="var(--gold)"/>`:''}</svg>`;}
function advancedProfile(r){const form=rollingForm(r),distribution=[0,0,0,0,0,0],wins=r.healthSamples.filter(s=>s.result==='wins');
 for(const s of wins)distribution[Math.min(5,Math.max(0,Math.floor(s.health/10)))]++;
 return `<h3>Additional game metrics</h3>${table(['Metric','Value'],[['Winning margin',avg(r.winningMargin)],['Losing margin',avg(r.losingMargin)],['Health differential',avg(r.margin)],['Known games with ≥1 Ultimate',pct(average(r.ultimateGames))+' ('+r.ultimateGames.count+')'],['Match-up coverage',r.byOpponent.size+' / '+(heroes.length-1)],['First − second win rate',pct(initiativeGap(r))],['Rated actual score',pct(average(r.actualScore))],['Rated expected score',pct(average(r.expectedScore))]].map(([l,v])=>`<tr><th scope="row">${esc(l)}</th><td><span>${esc(v)}</span></td></tr>`).join(''))}<p class="muted">Margins require both final health values. Initiative gap requires both starter groups. Expected score uses the historical pre-match all-time Elo (draw = half).</p><div class="stats-visuals"><div><h3>Rolling win rate · last 10 series</h3>${lineChart(form.map(p=>p.winRate),'Rolling match win rate')}${form.length?`<p class="muted">Latest: ${pct(form.at(-1).winRate)} (n=${form.at(-1).count})</p>`:''}</div><div><h3>Winning final health distribution</h3>${wins.length?distribution.map((n,i)=>bar(i===5?'50+ HP':i*10+'–'+(i*10+9)+' HP',n,wins.length,n)).join(''):'<p class="muted">No wins with known final health on both sides.</p>'}</div></div><h3>By tournament format</h3>${table(['Format','P','W','L','D','Win %'],[...r.byFormat].map(([key,v])=>`<tr><th scope="row">${esc(({roundRobin:'Round robin',swiss:'Swiss',knockout:'Knockout',doubleRoundRobin:'Double round robin'})[key]??key)}</th>${recordCells(v)}</tr>`).join(''))}`;
}
function overview(stats,global,ach,state){const rs=[...stats.rows.values()],played=rs.filter(r=>r.played),games=rs.reduce((n,r)=>n+r.games.played,0)/2,first=rs.reduce((out,r)=>({played:out.played+r.first.played,wins:out.wins+r.first.wins}),{played:0,wins:0}),pairCount=rs.reduce((n,r)=>n+r.byOpponent.size,0)/2,maxPairs=heroes.length*(heroes.length-1)/2;
 const top=played.filter(r=>r.played>=Number(state.minGames??0)).sort((a,b)=>b.played-a.played).slice(0,10),form=rs.filter(r=>r.expectedScore.count).sort((a,b)=>(average(b.actualScore)-average(b.expectedScore))-(average(a.actualScore)-average(a.expectedScore))).slice(0,8);
 const points=played.filter(r=>r.turns.count&&r.health.count),maxX=Math.max(1,...points.map(r=>average(r.turns))),maxY=Math.max(1,...points.map(r=>average(r.health)));
 const scatter=`<svg class="stats-chart" viewBox="0 0 320 180" role="img" aria-label="Average turns versus average final health"><path d="M30 10V150H310" fill="none" stroke="currentColor"/><text x="160" y="175" fill="currentColor" font-size="10">Average turns (0–${maxX.toFixed(0)})</text><text x="35" y="12" fill="currentColor" font-size="10">HP (0–${maxY.toFixed(0)})</text>${points.map(r=>`<circle cx="${30+280*average(r.turns)/maxX}" cy="${150-130*average(r.health)/maxY}" r="4" fill="var(--gold)"><title>${esc(name(r.id))}: ${avg(r.turns)}, ${avg(r.health)} HP</title></circle>`).join('')}</svg>`;
 return `<h2>Performance overview</h2><div class="stats-overview">${tile(stats.selected.length,'Completed matches')}${tile(games,'Recorded games')}${tile(played.length+'/'+heroes.length,'Active characters')}${tile(pairCount+'/'+maxPairs,'Unique match-ups')}${tile(pct(pairCount/maxPairs),'Match-up coverage')}${tile(first.played?pct(first.wins/first.played):'—','First-player wins (n='+first.played+')')}</div><div class="stats-visuals"><div><h3>Most played characters</h3>${top.length?top.map(r=>bar(name(r.id),r.played,top[0].played,r.played)).join(''):'<p class="muted">No completed matches.</p>'}</div><div><h3>Average turns vs final health</h3>${points.length?scatter:'<p class="muted">No recorded turn and health averages.</p>'}</div></div><h3>Above/below Elo expectation</h3>${form.length?table(['Character','Rated sample','Actual','Expected','Difference'],form.map(r=>`<tr><th scope="row">${button('hero',name(r.id),r.id)}</th>${cells([r.expectedScore.count,pct(average(r.actualScore)),pct(average(r.expectedScore)),pct(average(r.actualScore)-average(r.expectedScore))])}</tr>`).join('')):'<p class="muted">No rated matches in the selection.</p>'}<p class="muted">Expected results use pre-match Elo; this is descriptive, not a prediction of future results. Draws are half a score.</p>`;
}
