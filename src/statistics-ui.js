import {achievementsView,globalSections,profileSections as mobileProfileSections,globalDashboard,profileDashboard,globalSubject,profileSubject,profileContext} from './statistics-pages.js';
import {portrait} from './portraits.js';
import {DETAIL_FIELDS,DICE_KINDS,CARD_KINDS,DAMAGE_KINDS} from './event-statistics.js';
import {tournamentPicker} from './tournament-picker.js';
import {exportCSV,downloadCSV} from './csv.js';
import {heroes,heroById,sets} from './catalogue.js';
import {calculateStatistics,tournamentStatistics,winRate,scoreRate,average,localDay,coverage,initiativeGap,rollingForm,streakLabel,TELEMETRY_FIELDS} from './statistics.js';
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
const keyValues=rows=>`<dl class="stats-kv">${rows.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;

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
const filterCount=f=>Number(f.scope!=='all')+Number(f.rating!=='all')+Number(!!f.from)+Number(!!f.to)+Number(!!f.tournamentId);
function filterSheet(data,state){
 if(!state.filtersOpen)return '';
 const f=state.filters,tournaments=[...profileTournaments(data,state.hero)];
 if(f.tournamentId&&!tournaments.some(t=>t.id===f.tournamentId)){const t=data.tournaments.find(t=>t.id===f.tournamentId);if(t)tournaments.push(t);}
 return `<div class="stats-overlay" data-stats-sheet="filters"><div class="stats-sheet" role="dialog" aria-modal="true" aria-label="Match filters"><div class="stats-sheet-head"><h2>Match filters</h2>${button('filters-close','Done')}</div><div class="stats-sheet-body"><div class="two"><label>Match source<select data-stats-field="scope">${options([['all','All matches'],['tournament','Tournament'],['standalone','Standalone']],f.scope)}</select></label><label>Match type<select data-stats-field="rating">${options([['all','Rated and casual'],['rated','Rated only'],['casual','Casual only']],f.rating)}</select></label><label>From date<input type="date" data-stats-field="from" value="${esc(f.from)}"></label><label>To date (inclusive)<input type="date" data-stats-field="to" value="${esc(f.to)}"></label></div><label>Tournament</label>${tournamentPicker(tournaments,f.tournamentId,{id:'statistics',allowAll:true,disabled:f.scope==='standalone'})}${f.from&&f.to&&f.from>f.to?'<p class="notice error">From date is after To date.</p>':''}${button('reset','Clear filters')}<p class="muted">Match win rate = wins ÷ matches, including draws. Elo and tournament achievements use all-time records.</p></div></div></div>`;
}
function pickerSheet(stats,state){
 if(!state.picker)return '';
 const query=(state.pickerQuery??'').trim().toLowerCase(),kind=state.picker;
 let items='';
 if(kind==='event-game'||kind==='telemetry-game'){
  const r=stats.rows.get(state.hero),records=kind==='event-game'?r?.events.histories.filter(h=>h.detail.dice.length):r?.healthTrajectories;
  items=[...(records??[])].sort((a,b)=>b.date-a.date).filter(h=>(day(h.date)+' '+name(h.opponentId)+' '+h.outcome).toLowerCase().includes(query)).map(h=>`<button class="stats-picker-item" data-stats-action="picker-game" data-id="${esc(h.id)}">${esc(day(h.date)+' · '+name(h.opponentId)+' · '+h.outcome)}</button>`).join('');
 }else{
  const multi=kind==='custom';
  items=(kind.startsWith('compare')?button('picker-hero','No character',''):'')+sets.map(set=>{const members=set.heroes.filter(h=>(h.name+' '+set.name).toLowerCase().includes(query));return members.length?`<section class="stats-picker-set"><h3>${esc(set.name)}</h3>${members.map(h=>`<button type="button" class="stats-picker-item" data-stats-action="picker-hero" data-id="${h.id}" ${multi?`aria-pressed="${(state.customHeroIds??[]).includes(h.id)}"`:''}>${portrait(h.id)}<span>${esc(h.name)}</span>${multi?`<small>${(state.customHeroIds??[]).includes(h.id)?'Selected':'Select'}</small>`:''}</button>`).join('')}</section>`:'';}).join('');
 }
 return `<div class="stats-overlay" data-stats-sheet="picker"><div class="stats-sheet" role="dialog" aria-modal="true" aria-label="Choose ${kind.endsWith('game')?'recorded game':'characters'}"><div class="stats-sheet-head"><h2>${kind.endsWith('game')?'Choose recorded game':'Choose characters'}</h2>${button('picker-close','Done')}</div><div class="stats-sheet-body"><label>Search<input type="search" data-stats-search="picker" value="${esc(state.pickerQuery??'')}" placeholder="Search…" autocomplete="off"></label>${kind==='custom'?`<div class="row">${button('custom-all','Select all')}${button('custom-none','Clear')}${(state.customHeroIds??[]).length} selected</div>`:''}<div class="stats-picker-list">${items||'<p class="muted">No matching entries.</p>'}</div></div></div></div>`;
}
export function statisticsView(data,state,derived){
 const f=state.filters,stats=derived?.stats??calculateStatistics(data.matches,f,data.tournaments),global=derived?.global??(filterCount(f)?calculateStatistics(data.matches,{},data.tournaments):stats),ach=derived?.ach??tournamentStatistics(data);
 const rows=[...stats.rows.values()].filter(r=>rankingIds(state).includes(r.id)&&r.played>=Number(state.minGames??0)),selected=stats.rows.get(state.hero),tab=state.tab??'dashboard',pTab=state.profileTab??'summary';
 const count=filterCount(f),active=count?' · '+count+' active':'',sub=selected?(mobileProfileSections.find(x=>x.key===pTab)?.label??(pTab==='summary'?'Profile':pTab==='defences'?'Defensive abilities':pTab==='ultimates'?'Ultimates':'Detailed records')):(globalSections.find(x=>x.key===tab)?.label??'Dashboard');
 const canBack=selected||tab!=='dashboard';
 const top=`<div class="stats-route-buttons">${canBack?button('back','← Back'):''}${canBack?button('home','Statistics home'):''}${button('filters-open','Filters'+active)}</div><div class="stats-route-head"><div class="stats-title">${selected?portrait(selected.id,'large'):''}<div><h1 tabindex="-1">${esc(selected?name(selected.id):'Statistics')}</h1><p class="muted">${esc(selected?groupName(heroById.get(selected.id).setId)+' · '+sub:sub)} · ${stats.selected.length} matches</p></div></div></div>`;
 const sheets=filterSheet(data,state)+pickerSheet(stats,state);
 const shell=body=>`<div class="stats-workspace">${top}<div class="stats-route-content" ${state.filtersOpen||state.picker?'inert':''}>${body}</div>${sheets}</div>`;
 if(selected&&pTab==='records')return shell(`<section class="panel stats-subpage">${achievementsView(stats,selected.id,state.achievementSections)}</section>`);
 if(selected)return shell(profile(selected,global.rows.get(selected.id),ach.get(selected.id),state,stats.rows));
 if(tab==='dashboard')return shell(globalDashboard(stats,state.dashboardGroup));
 if(tab==='matrix')return shell(`<section class="panel">${matrixView(stats,state)}${button('export-csv','Export head-to-head CSV')}</section>`);
 if(tab==='overview')return shell(`<section class="panel">${overview(stats,global,ach,state)}</section>`);
 if(tab==='compare')return shell(`<section class="panel">${compare(stats,global,ach,state)}${button('export-csv',state.compareGroup==='matchups'?'Export character summary CSV':'Export comparison CSV')}</section>`);
 if(tab!=='rankings')return shell(`<section class="panel">${globalSubject(stats,ach,state)}</section>`);
 const sort=state.sort,extra=state.rankExtra,visibleMetrics=[...new Set([sort,extra].filter(k=>rankMetrics[k]))];rows.sort((a,b)=>{if(sort==='elo')return Number(global.rows.get(b.id).ratedPlayed>0)-Number(global.rows.get(a.id).ratedPlayed>0)||global.rows.get(b.id).rating-global.rows.get(a.id).rating||name(a.id).localeCompare(name(b.id));if(sort==='wins')return Number(b.played>0)-Number(a.played>0)||b.wins-a.wins||b.played-a.played||name(a.id).localeCompare(name(b.id));if(sort==='played')return b.played-a.played||name(a.id).localeCompare(name(b.id));if(sort==='winningOpponentHealth')return (average(a.winningOpponentHealth)??Infinity)-(average(b.winningOpponentHealth)??Infinity)||b.played-a.played||name(a.id).localeCompare(name(b.id));if(rankMetrics[sort])return (rankMetrics[sort](b,global,ach)??-Infinity)-(rankMetrics[sort](a,global,ach)??-Infinity)||b.played-a.played||name(a.id).localeCompare(name(b.id));return (winRate(b)??-1)-(winRate(a)??-1)||b.played-a.played||name(a.id).localeCompare(name(b.id));});
 const visible=rows.slice(0,state.browseLimit??10);
 return shell(`<section class="panel"><h2>Character rankings</h2><details class="ranking-selection" ${state.rankOpen?'open':''}><summary>Characters (${rankingIds(state).length}/45)</summary><div class="row">${button('rank-all','Select all')}${button('rank-none','Clear selection')}</div>${sets.map(s=>{const ids=s.heroes.map(h=>h.id),chosen=rankingIds(state);return `<section class="set"><div class="row spread"><strong>${esc(s.name)} (${ids.filter(id=>chosen.includes(id)).length}/${ids.length})</strong>${button('rank-set',ids.every(id=>chosen.includes(id))?'Clear set':'Select set',s.id)}</div>${heroChecks(s.heroes,chosen,'data-rank-hero')}</section>`;}).join('')}</details><label>Rank by<select data-stats-field="sort">${options([['elo','Elo (all-time)'],['rate','Win percentage'],['wins','Wins'],['played','Matches played'],...Object.entries(rankLabels)],sort)}</select></label><label>Minimum completed matches<select data-stats-field="minGames">${options([['0','All characters'],['1','1+'],['5','5+'],['10','10+'],['20','20+'],['50','50+']],String(state.minGames??0))}</select></label><label>Additional ranking column<select data-stats-field="rankExtra">${options([['','None'],...Object.entries(rankLabels)],state.rankExtra??'')}</select></label>${!rows.length?'<p class="muted">No characters selected. Choose sets or individual characters above.</p>':''}${!stats.selected.length?'<p class="notice">No completed matches in this selection. Record results to populate the statistics.</p>':''}<p class="stats-coverage">${rows.length} characters · showing ${visible.length}</p><div class="stats-ranking">${visible.map((r,i)=>`<button class="stats-ranking-card" data-stats-action="hero" data-id="${r.id}"><span class="stats-rank-position">${sort==='elo'?!global.rows.get(r.id).ratedPlayed?'—':i+1:rankMetrics[sort]&&rankMetrics[sort](r,global,ach)==null?'—':!r.played?'—':i+1}</span>${portrait(r.id,'medium')}<span class="stats-list-main"><strong>${esc(name(r.id))}</strong><small>${r.played} matches · ${r.wins} W / ${r.losses} L / ${r.draws} D</small><small>${visibleMetrics.map(k=>esc(rankLabels[k])+': '+esc(rankValue(k,r,global,ach))).join(' · ')}</small></span><span class="stats-ranking-result"><strong>${percent(r)}</strong><small>${global.rows.get(r.id).ratedPlayed?'Elo '+fmt(global.rows.get(r.id).rating):'Unrated'}</small></span></button>`).join('')}</div>${visible.length<rows.length?button('more','Show more characters'):''}${button('export-csv','Export rankings CSV')}<p class="muted">Unrated characters start at 1500 internally. Elo uses rated completed series only, K = 32; a draw scores ½.</p></section>`);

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
 <p class="muted">${dimensions}.${hasMatrix?(state.matrixMetric==='initiative'?' The gap is the row character’s win rate starting first minus its rate starting second. If only one position was recorded, the cell shows that position’s win rate. n counts games with a known starter.':' Cells show the selected metric and its sample count. Colour treats a draw as half a win.'):''}</p>
 ${pair?pairDetail(stats,pair,state.matrixMetric):''}${hasMatrix?matrix(rows,cols,state.matrixMetric):'<p class="notice">Choose at least one character for each axis to show the matrix.</p>'}`;
}
const percentagePoints=v=>`${v>0?'+':''}${(100*v).toFixed(1)} pp`;
function matrixValue(key,r,pair){
 if(key==='played')return {text:r.played,n:r.played};
 if(key==='difference')return {text:r.wins-r.losses,n:r.played};
 if(key==='rate'||key==='score')return {text:Math.round((key==='score'?scoreRate(r):winRate(r))*100)+'%',n:r.played};
 if(key==='initiative'){
  if(!pair)return {text:'—',n:0};
  const {first,second}=pair,gap=initiativeGap(pair),n=first.played+second.played;
  if(gap!==null)return {text:percentagePoints(gap),n};
  if(n)return {text:pct(winRate(first.played?first:second)),n,note:first.played?'Starts first':'Starts second'};
  return {text:'—',n,note:'Starter unknown'};
 }
 const m=pair?.[key==='ultimate'?'ultimateGames':key];
 return {text:m?.count?(key==='ultimate'?pct(average(m)):average(m).toFixed(1)):'—',n:m?.count??0};
}
function starterBreakdown(pair){
 const {first,second,games}=pair,gap=initiativeGap(pair),n=first.played+second.played,unknown=games.played-n;
 const rows=[['Starts first',first],['Starts second',second]].map(([label,r])=>`<tr><th scope="row">${label}</th>${recordCells(r)}</tr>`).join('');
 return `<h3>First-player advantage</h3>${table(['Position','P','W','L','D','Win %'],rows)}
  <p class="muted">${gap===null?'The gap requires games in both starting positions.':`First − second win rate: ${percentagePoints(gap)}.`} ${n} of ${games.played} games have a recorded starter.${unknown?' Games with an unknown starter are excluded from both rows.':''}</p>`;
}
function pairDetail(stats,[a,b],metric){
 const hero=stats.rows.get(a),r=hero?.byOpponent.get(b);
 const record=`<p class="notice">${esc(name(a))} vs ${esc(name(b))}: ${r?`${r.wins} wins, ${r.losses} losses, ${r.draws} draws (${percent(r)} wins)`:'No matches recorded.'}</p>`;
 if(!r)return record;
 const recent=table(['Date','Result','Source'],hero.recent.filter(e=>e.opponentId===b).slice(-12).reverse().map(e=>`<tr>${cells([day(e.date),e.result==='wins'?'Win':e.result==='losses'?'Loss':'Draw',e.scope])}</tr>`).join(''));
 return `<section class="stats-pair-detail" tabindex="-1" aria-label="${esc(name(a)+' vs '+name(b))}">
  ${record}${metric==='initiative'?starterBreakdown(hero.byOpponentGames.get(b)):recent}
  ${button('pair-profile',`View ${name(a)}’s match-up with ${name(b)}`,`${a}|${b}`)}</section>`;
}

const matchupCombatRows=[['opponentDealt','Attributed damage dealt'],['primaryDealt','Primary damage dealt'],
 ['prevented','Damage prevented'],['hpLost','Health lost'],['hpGained','Health gained (incl. revival)']];

function matchupPerformance(rows,a,b,compareCards=false,perTurn=false){
 const pairs=[rows.get(a).byOpponentGames.get(b),rows.get(b).byOpponentGames.get(a)];
 const heading=`<h3>${esc(name(a))} vs ${esc(name(b))} · game performance</h3>`;
 if(!pairs[0])return `<section class="stats-matchup-performance">${heading}<p class="muted">No completed games between these characters in the current selection.</p></section>`;
 const heads=['Metric',name(a),name(b)];
 const combat=matchupCombatRows.map(([key,label])=>[label,pairs.map(p=>perTurn?p?.turnRates[key]:p?.combat?.[key])]);
 const activity=[
  ['Known status stacks inflicted',pairs.map(p=>[p?.inflictions?.tokens,p?.inflictions?.games??0])],
  ['Own status stacks removed',pairs.map(p=>[p?.removals?.own,p?.removals?.games??0])],
  ['Opponent status stacks removed',pairs.map(p=>[p?.removals?.opponent,p?.removals?.games??0])]
 ];
 const status=activity.map(([label,entries],i)=>[label,perTurn
  ?pairs.map(p=>p?.turnRates[['inflicted','ownRemoved','opponentRemoved'][i]])
  :entries.map(([tokens,count])=>({sum:[...(tokens?.values()??[])].reduce((n,v)=>n+v,0),count}))]);
 const precision=perTurn?2:1;
 const sampleLabel=metric=>perTurn?`${fmt(metric.count)} own turns`:`n=${metric.count}`;
 const summary=(metrics,showTotal=false)=>metrics.filter(([,values])=>values.some(v=>v?.count)).map(([label,values])=>
  `<tr><th scope="row">${esc(label)}</th>${values.map(v=>v?.count
   ?`<td>${average(v).toFixed(precision)}<small>${showTotal?`${fmt(v.sum)} total · `:''}${sampleLabel(v)}</small></td>`:'<td>—</td>').join('')}</tr>`).join('');
 const combatRows=summary(combat),statusRows=summary(status,true);
 const cards=compareCards?comparisonCards([a,b].map((id,i)=>{
  const games=pairs[i].games;
  const values=[['Games',games.played],['Wins',games.wins],['Losses',games.losses],['Draws',games.draws],['Game win rate',percent(games)]];
  for(const [metrics,totals] of [[combat,false],[status,true]])for(const [label,samples] of metrics){
   if(!samples.some(m=>m?.count))continue;
   const metric=samples[i];
   values.push([label,metric?.count?`${average(metric).toFixed(precision)} (${totals?`${fmt(metric.sum)} total · `:''}${sampleLabel(metric)})`:'—']);
  }
  return {id,values};
 })):'';
 const breakdown=activity.map(([label,entries])=>{
  const tokens=[...new Set(entries.flatMap(([byToken])=>[...(byToken?.keys()??[])]))].sort((a,b)=>a.localeCompare(b,'en-GB'));
  if(!tokens.length)return '';
  return `<h4>${esc(label)}</h4>${table(['Status',...heads.slice(1)],tokens.map(token=>
   `<tr><th scope="row">${esc(token)}</th>${cells(entries.map(([counts,n])=>n?fmt(counts?.get(token)??0):'—'))}</tr>`).join(''),'stats-matchup-table')}`;
 }).join('');
 if(!combatRows&&!statusRows)return `<section class="stats-matchup-performance">${heading}${cards}<p class="muted">No combat or status tracking is available for these games.</p></section>`;
 return `<section class="stats-matchup-performance">${heading}
  <p class="muted">${perTurn?'Rates use recorded own turns from games that cover each metric.':`Averages per game. Each sample size (n) is out of ${pairs[0].games.played} games in this match-up.`}</p>
  ${compareCards?cards:(combatRows?table(heads,combatRows,'stats-matchup-table'):'')+
   (statusRows?`<h4>Status activity</h4>${table(heads,statusRows,'stats-matchup-table')}`:'')}
  ${breakdown?`<details class="stats-notes"><summary>Breakdown by status · totals</summary>${breakdown}</details>`:''}
  <details class="stats-notes"><summary>How these figures are counted</summary>
    <p>Attributed damage sums resolved damage with this character as the known source, including primary, return and other damage. Health lost and Health gained measure actual changes.</p>
    <p>Status inflictions count recorded grants to opponents. Removals count deliberate removals credited to the acting character.</p>
  </details></section>`;
}
function matrix(rows,cols,metric='rate'){return `<div class="matrix-scroll" tabindex="0" aria-label="Scrollable match-up matrix"><table class="matrix-table"><thead><tr><th scope="col">Character</th>${cols.map(h=>`<th scope="col">${esc(h.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${button('hero',name(r.id),r.id)}</th>${cols.map(h=>{
 if(r.id===h.id)return '<td class="matrix-self">—</td>';
 const rec=r.byOpponent.get(h.id);if(!rec)return '<td class="muted">—</td>';
 const strength=scoreRate(rec),value=matrixValue(metric,rec,r.byOpponentGames.get(h.id));
 const label=`${name(r.id)} against ${h.name}: ${value.text}${value.note?`, ${value.note.toLowerCase()}`:''}, ${value.n} samples`;
 return `<td><button class="matrix-cell ${['rate','score','difference'].includes(metric)?(strength>.5?'matrix-good':strength<.5?'matrix-bad':''):''}" data-stats-action="pair" data-id="${r.id}|${h.id}" aria-label="${esc(label)}">${esc(value.text)}<small>${value.note?`${esc(value.note)} · `:''}n=${value.n}</small></button></td>`;
 }).join('')}</tr>`).join('')}</tbody></table></div>`;}
const averageModes=[['combined','Combined'],['wins','Wins'],['losses','Losses']];
function gameAverages(r,mode='combined'){
 const has=(m,key)=>['health','winningOpponentHealth','cp','turns','minutes','ultimates'].some(k=>(key!=='losses'||k!=='health')&&(m[k]?.count??0)>0);
 const opts=averageModes.filter(([key])=>has(r.gameMetricsByResult[key]??r,key));
 mode=opts.some(([key])=>key===mode)?mode:opts[0]?.[0]??'combined';
 const metrics=r.gameMetricsByResult[mode]??r;
 const rows=[
  ...(mode==='combined'&&r.winningHealth.count?[['Winning health',avg(r.winningHealth)]]:[]),
  ...(metrics.winningOpponentHealth.count?[['Winning opponent health',avg(metrics.winningOpponentHealth)]]:[]),
  ...(mode!=='losses'&&metrics.health.count?[['Final health',avg(metrics.health)]]:[]),
  ...[['cp','Final CP'],['turns','Turns'],['minutes','Minutes'],['ultimates','Ultimates']].filter(([k])=>metrics[k].count).map(([k,l])=>[l,avg(metrics[k])])
 ];
 const controls=opts.map(([value,label])=>`<button type="button" class="${value===mode?'primary':''}" data-stats-action="average-mode" data-id="${value}" aria-pressed="${value===mode}">${label}</button>`).join('');
 return `<h3>Game averages</h3>${controls?`<div class="row" role="group" aria-label="Game averages by result">${controls}</div>`:''}${rows.length?keyValues(rows):'<p class="muted">No game averages recorded.</p>'}`;
}

const validProfileTabs=new Set(['summary','telemetry','events','damage-audit','components-audit','dice-audit','defences','ultimates',...mobileProfileSections.map(x=>x.key)]);
const streakTiles=s=>tile(streakLabel(s),'Current streak')+tile(s.unbeatenStreak,'Without a loss')+tile(s.winlessStreak,'Without a win');
function profile(r,g,a,state,rows){
 const tab=state.profileTab??'summary';
 if(tab==='summary')return profileDashboard(r,g,state.dashboardGroup);
 let body='';
 switch(tab){
 case'games':body=`<h2>Match performance</h2><div class="grid">${tile(r.played,'Matches')}${tile(r.wins,'Wins')}${tile(r.losses,'Losses')}${tile(r.draws,'Draws')}${tile(percent(r),'Match win rate')}${streakTiles(r)}${tile(r.longestWinStreak,'Longest win streak')}</div><h2>Game statistics</h2>${table(['Record','P','W','L','D','Win %'],[['All games',r.games],['Starts first',r.first],['Starts second',r.second]].filter(([,v])=>v.played>0).map(([n,s])=>`<tr><th scope="row">${n}</th>${recordCells(s)}</tr>`).join(''))}<p class="muted">Games from completed series only. Starter records use known starters. Combined includes draws. Averages show sample size in brackets and exclude missing values.</p>${gameAverages(r,state.averageMode)}${advancedProfile(r,state)}`;break;
 case'elo':body=`<h2>Elo history · all time</h2><div class="grid">${tile(g.ratedPlayed?fmt(g.rating):'Unrated','Rating')}${tile(g.ratedPlayed,'Rated matches')}${tile(avg(g.opponentRating),'Average opponent rating')}</div>${trend(g.ratingHistory)}${g.ratingHistory.length?table(['Date','Opponent','Change','Rating'],g.ratingHistory.slice(-10).reverse().map(e=>`<tr>${cells([day(e.date),name(e.opponentId),(e.change>=0?'+':'')+e.change.toFixed(1),fmt(e.rating)])}</tr>`).join('')):'<p class="muted">No rated completed matches.</p>'}`;break;
 case'achievements':body=`<h2>Tournament results · all time</h2><div class="grid">${tile(a.entered,'Entered')}${tile(a.completed,'Completed')}${tile(a.qualifications,'Advancements')}${tile(a.groupWins,'Group/stage wins')}${tile(a.titles,'Unambiguous titles')}${tile(avg(a.placement,'%'),'Average group finish')}${tile(a.groupsCompleted?pct(a.groupWins/a.groupsCompleted):'—','Group win rate')}${tile(a.groupsCompleted,'Groups completed')}</div><p class="muted">Average group finish is normalised by group size: 100% for first, 0% for an outright last place; shared ranks receive the same score. Each completed group counts once; brackets show the number of groups. A title requires one completed terminal stage with one group and one outright winner. Parallel branches and tied winners are not inferred as overall champions.</p>`;break;
 case'matchups':body=`<h2>By opponent set</h2>${table(['Set','P','W','L','D','Win %'],sets.filter(s=>r.bySet.get(s.id)?.played>0).map(s=>`<tr><th scope="row">${esc(s.name)}</th>${recordCells(r.bySet.get(s.id))}</tr>`).join(''))}<h2>Head-to-head</h2>${headToHead(r,state,rows)}`;break;
 case'recent':body=`<h2>Recent form</h2>${r.recent.length?`<div class="grid">${streakTiles(r)}</div><h3>Last 10 matches</h3>`:''}${r.recent.length?table(['Date','Opponent','Result','Source'],r.recent.slice(-10).reverse().map(e=>`<tr>${cells([day(e.date),name(e.opponentId),e.result==='wins'?'Win':e.result==='losses'?'Loss':'Draw',e.scope+(e.rated?' · Rated':' · Casual')])}</tr>`).join('')):'<p class="muted">No results in selection.</p>'}`;break;
 case'telemetry':body=telemetryProfile(r,state);break;
 case'events':body=eventsProfile(r,state);break;
 case'damage-audit':body=eventsProfile(r,{...state,eventView:'damage',auditOnly:true});break;
 case'components-audit':body=eventsProfile(r,{...state,eventView:'components',auditOnly:true});break;
 case'dice-audit':body=eventsProfile(r,{...state,eventView:'dice',auditOnly:true});break;
 default:body=profileSubject(r,state,tab);
 }
 return `<section class="panel stats-subpage">${body}</section>`;
}

// The opponent selector stays alphabetical, independently of the ranked table.
const headSortOptions=[['name','Opponent name'],['played','Matches played (P)'],['wins','Wins (W)'],['losses','Losses (L)'],['draws','Draws (D)'],['winRate','Win percentage']];
function headToHead(r,state,rows){
 if(!r.byOpponent.size)return '<p class="muted">No recorded opponents in this selection.</p>';
 const validSets=setOptions.filter(([id])=>!id||[...r.byOpponent.keys()].some(h=>inSet(h,id))),set=validSets.some(([id])=>id===state.headSet)?state.headSet:'';
 const available=[...r.byOpponent].filter(([id])=>inSet(id,set)).sort((a,b)=>name(a[0]).localeCompare(name(b[0]))),opponent=available.some(([id])=>id===state.headOpponent)?state.headOpponent:'';
 const sort=headSortOptions.some(([k])=>k===state.headSort)?state.headSort:'name',order=state.headOrder==='asc'||state.headOrder==='desc'?state.headOrder:sort==='name'?'asc':'desc',sign=order==='asc'?1:-1;
 const val=s=>sort==='winRate'?winRate(s):s[sort];
 const shown=available.filter(([id])=>!opponent||id===opponent).sort((a,b)=>{
  const cmp=sort==='name'?name(a[0]).localeCompare(name(b[0])):(val(a[1])??0)-(val(b[1])??0);
  return sign*cmp||name(a[0]).localeCompare(name(b[0]));
 });
 return `<div class="two"><label>Opponent set<select data-stats-field="headSet">${options(validSets,set)}</select></label><label>Opponent<select data-stats-field="headOpponent">${options([['','All opponents'],...available.map(([id])=>[id,name(id)])],opponent)}</select></label></div><div class="two"><label>Sort opponents by<select data-stats-field="headSort">${options(headSortOptions,sort)}</select></label><label>Sort order<select data-stats-field="headOrder">${options(sort==='name'?[['asc','A–Z'],['desc','Z–A']]:[['desc','Highest first'],['asc','Lowest first']],order)}</select></label></div>${button('head-reset','Clear opponent filters')}<p class="muted">${shown.length} of ${r.byOpponent.size} recorded opponents in the current match selection.</p>${table(['Opponent','P','W','L','D','Win %'],shown.map(([id,s])=>`<tr><th scope="row">${button('hero',name(id),id)}</th>${recordCells(s)}</tr>`).join(''))}${opponent?matchupPerformance(rows,r.id,opponent):'<p class="muted">Choose an opponent to see game performance for that match-up.</p>'}`;
}

function trend(history){if(!history.length)return '';const vals=[1500,...history.map(e=>e.rating)],lo=vals.reduce((a,b)=>Math.min(a,b),1500)-10,hi=vals.reduce((a,b)=>Math.max(a,b),1500)+10,x=i=>12+296*i/(vals.length-1),y=v=>86-70*(v-lo)/(hi-lo);return `<svg class="elo-trend" viewBox="0 0 320 100" role="img" aria-label="Elo trend from 1500 to ${fmt(vals.at(-1))}"><line x1="12" x2="308" y1="${y(1500)}" y2="${y(1500)}" stroke="currentColor" opacity=".4" stroke-dasharray="4 4"/><polyline points="${vals.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--gold)" stroke-width="2"/><circle cx="308" cy="${y(vals.at(-1))}" r="3" fill="var(--gold)"/></svg><p class="muted">Rating trend · ${history.length} rated matches · dashed line = 1500</p>`;}
export function statsController({root,getData,refresh,isActive,openMatch}){
 const state={rankIds:heroes.map(h=>h.id),rankOpen:false,filters:defaultFilters(),filtersOpen:false,dashboardGroup:'',
  tab:'dashboard',profileTab:'summary',detailKey:'',direction:'own',browseQuery:'',browseLimit:10,customHeroIds:[],compareIds:['barbarian','moon-elf'],minGames:'0',set:'',matrixRowSet:'',matrixColSet:'',matrixRowIds:[],matrixColIds:[],
  characterSetOpen:{},headSet:'',headOpponent:'',sort:'elo',hero:null,pair:null};
 const matrixPickerSelector=axis=>`[data-matrix-picker="${axis}"]`;
 const rememberDashboardGroup=()=>{
  const dashboard=root.querySelector('.stats-dashboard');
  if(dashboard)state.dashboardGroup=dashboard.querySelector('[data-stats-group][open]')?.dataset.statsGroup??'';
 };
 const rememberDisclosures=()=>{
  rememberDashboardGroup();
  state.cardSections??={};for(const group of root.querySelectorAll?.('[data-card-section]')??[])state.cardSections[group.dataset.cardSection]=group.open;
  for(const group of root.querySelectorAll?.('[data-achievement-section]')??[])(state.achievementSections??={})[group.dataset.achievementSection]=group.open;
  if(!String(state.browseQuery??'').trim())for(const group of root.querySelectorAll?.('[data-stats-character-set]')??[])state.characterSetOpen[group.dataset.statsCharacterSet]=group.open;
  state.rankOpen=root.querySelector('.ranking-selection')?.open??state.rankOpen;
  for(const axis of matrixAxes){
   const picker=root.querySelector(matrixPickerSelector(axis));
   if(picker)state[`matrix${axis}Open`]=picker.open;
  }
 };
 const refreshMatrix=focus=>{
  const lists=matrixAxes.map(axis=>`${matrixPickerSelector(axis)} .matrix-picker-list`);
  const positions=lists.map(selector=>root.querySelector(selector)?.scrollTop);const sheetTop=root.querySelector('.stats-sheet-body')?.scrollTop;
  refresh();
  lists.forEach((selector,i)=>{
   const list=root.querySelector(selector);
   if(list&&positions[i]!==undefined)list.scrollTop=positions[i];
  });
  const sheetBody=root.querySelector('.stats-sheet-body');if(sheetBody&&sheetTop!==undefined)sheetBody.scrollTop=sheetTop;
  if(focus)root.querySelector(focus)?.focus({preventScroll:true});
 };

 const stack=[],routeMemory=new Map();
 // App updates replace the authoritative data object after successful storage
 // commits, including Drive restoration. Cache derived views only for that
 // immutable snapshot; keep the public statisticsView pure for direct callers.
 let cachedData,cachedFilter,cachedDerived;
 const renderStats=()=>{
  const data=getData(),key=JSON.stringify(state.filters);
  if(cachedData!==data){cachedData=data;cachedFilter=null;cachedDerived=null;}
  if(!cachedDerived||cachedFilter!==key){
   const stats=calculateStatistics(data.matches,state.filters,data.tournaments);
   const global=filterCount(state.filters)?(cachedDerived?.global??calculateStatistics(data.matches,{},data.tournaments)):stats;
   cachedDerived={stats,global,ach:cachedDerived?.ach??tournamentStatistics(data)};cachedFilter=key;
  }
  return statisticsView(data,state,cachedDerived);
 };

 const route=()=>({tab:state.tab,hero:state.hero,profileTab:state.profileTab,detailKey:state.detailKey,direction:state.direction,eventView:state.eventView,eventGame:state.eventGame});
 const routeKey=r=>JSON.stringify([r.tab,r.hero,r.profileTab,r.detailKey,r.direction]);
 const saveRoute=()=>{
  const r=route();
  routeMemory.set(routeKey(r),{
   query:state.browseQuery,limit:state.browseLimit,scroll:globalThis.window?.scrollY??0,
   dashboardGroup:state.dashboardGroup,dashboardFocus:root.querySelector('.stats-dashboard button:focus')?.dataset.id
  });
  return r;
 };
 const enter=(patch,push=true)=>{
  const prior=saveRoute(),next={...prior,...patch};
  if(push&&routeKey(prior)!==routeKey(next))stack.push(prior);
  if(routeKey(prior)!==routeKey(next))state.cardSections={};
  Object.assign(state,next);
  const remembered=routeMemory.get(routeKey(next));state.browseQuery=remembered?.query??'';state.browseLimit=remembered?.limit??10;state.picker=null;
  state.dashboardGroup=remembered?.dashboardGroup??'';
  refresh();globalThis.window?.scrollTo(0,remembered?.scroll??0);
  root.querySelector('.stats-route-head h1')?.focus?.({preventScroll:true});
 };
 const back=()=>{
  const next=stack.pop()??(state.detailKey?{detailKey:''}:state.hero&&state.profileTab!=='summary'?{profileTab:'summary',detailKey:''}:state.hero?{hero:null,detailKey:''}:{tab:'dashboard',detailKey:''});
  enter(next,false);
  const focus=routeMemory.get(routeKey(route()))?.dashboardFocus;
  if(focus)root.querySelector(`.stats-dashboard button[data-id="${focus}"]`)?.focus({preventScroll:true});
 };
 const closeSheet=()=>{state.picker=null;state.filtersOpen=false;refresh();root.querySelector('.stats-route-buttons button:last-child')?.focus?.();};

 root.addEventListener('toggle',e=>{
  if(!isActive())return;
  const {statsGroup,statsCharacterSet}=e.target?.dataset??{};
  if(statsGroup)rememberDashboardGroup();
  if(statsCharacterSet&&!String(state.browseQuery??'').trim())state.characterSetOpen[statsCharacterSet]=e.target.open;
 },true);
 root.addEventListener('click',e=>{
  if(!isActive())return;
  const b=e.target.closest('[data-stats-action]');
  if(!b){if(e.target?.dataset?.statsSheet)closeSheet();return;}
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
   case'global-page':if(globalSections.some(x=>x.key===id)){enter({tab:id,hero:null,profileTab:'summary',detailKey:''});return;}return;
   case'profile-tab':if(validProfileTabs.has(id)){state.eventPage='0';enter({profileTab:id,detailKey:''});return;}return;
   case'hero':case'hero-history':
    if(!heroById.has(id))return;
    state.headSet='';state.headOpponent='';enter({hero:id,profileTab:action==='hero-history'?'history':'summary',detailKey:''});return;
   case'open-match':if(getData().matches.some(match=>match.id===id))openMatch?.(id);return;
   case'back':back();return;
   case'home':stack.length=0;enter({tab:'dashboard',hero:null,profileTab:'summary',detailKey:''},false);return;
   case'overview':case'compare':case'rankings':case'matrix':case'status':enter({tab:action,hero:null,profileTab:'summary',detailKey:''});return;
   case'detail':enter({detailKey:id});return;
   case'direction':enter({direction:id,detailKey:''},false);return;
   case'more':state.browseLimit=(state.browseLimit??10)+10;break;
   case'filters-open':state.filtersOpen=true;state.picker=null;refresh();root.querySelector('.stats-sheet button')?.focus?.();return;
   case'filters-close':case'picker-close':closeSheet();return;
   case'picker':state.picker=id;state.pickerQuery='';state.filtersOpen=false;refresh();root.querySelector('[data-stats-search="picker"]')?.focus?.();return;
   case'picker-hero':{
    if(state.picker==='custom'&&heroById.has(id)){state.customHeroIds=state.customHeroIds.includes(id)?state.customHeroIds.filter(x=>x!==id):[...state.customHeroIds,id];break;}
    if(state.picker?.startsWith('compare')){const i=Number(state.picker.slice(7));if(i>=0&&i<4){state.compareIds[i]=id??'';state.compareIds=[...state.compareIds];}closeSheet();return;}
    return;
   }
   case'custom-all':state.customHeroIds=heroes.map(h=>h.id);break;
   case'custom-none':state.customHeroIds=[];break;
   case'picker-game':if(state.picker==='event-game'){state.eventGame=id;state.eventPage='0';}else if(state.picker==='telemetry-game')state.telemetryGame=id;closeSheet();return;
   case'history-dice':state.eventPage='0';enter({profileTab:'dice-audit',detailKey:'',eventGame:id});return;
   case'pair':{
    state.pair=id.split('|');
    const scroll=root.querySelector('.matrix-scroll'),left=scroll?.scrollLeft??0,top=scroll?.scrollTop??0;
    refreshMatrix();
    const next=root.querySelector('.matrix-scroll');
    if(next){next.scrollLeft=left;next.scrollTop=top;}
    root.querySelector('.stats-pair-detail')?.focus?.();
    return;
   }
   case'pair-profile':{
    const [hero,opponent]=id.split('|');
    if(hero!==opponent&&heroById.has(hero)&&heroById.has(opponent)){
     state.headSet='';state.headOpponent=opponent;
     enter({hero,profileTab:'matchups',detailKey:''});
    }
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
   case'export-defences':case'export-forms':case'export-removals':case'export-status':case'export-mechanics':{const type=action==='export-defences'?'defensiveAbilities':action==='export-forms'?'boardForms':action==='export-removals'?'statusRemovals':action==='export-status'?'statusEffects':'mechanics';downloadCSV(exportCSV(getData(),type,{filters:state.filters,heroIds:state.hero?[state.hero]:state.mechanicSet==='custom'?state.customHeroIds:undefined,set:state.hero||state.mechanicSet==='custom'?'':state.mechanicSet??'',mechanicResult:state.hero?profileContext(calculateStatistics(getData().matches,state.filters,getData().tournaments).rows.get(state.hero),state,state.profileTab).mechanicResult:state.mechanicResult}),`dt-${type}-${new Date().toISOString().slice(0,10)}.csv`);return;}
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
  if(['comparePair','compareUnit'].includes(key)){state[key]=input.value;refreshMatrix(`[data-stats-field="${key}"]`);return;}
  if(/^compare[0-3]$/.test(key)){const i=Number(key.slice(7));state.compareIds[i]=input.value;state.compareIds=[...state.compareIds];}
  else if(['set','sort','rankExtra','minGames','headSet','headOpponent','headSort','headOrder','matrixMetric','scatterX','scatterY','telemetryGame','distribution','eventView','eventResult','eventGame','eventOwner','eventKind','eventPage','mechanicResult','mechanicCategory','mechanicName','mechanicMetric','mechanicSet','mechanicMin','heroMechanicMetric','heroMechanicCategory','heroMechanicMinRolls','removalView','compareGroup','combatCategory','combatMetric','measureUnit','defenceUnit','cardType','cardMetric','abilityMetric','abilityCategory','abilityOffensiveMetric','abilityDefensiveMetric','abilityUltimateMetric','abilityMin','profileAbilityMin','diceKind','diceMetric','cpKind','cpMetric','achievementMetric'].includes(key)){
   state[key]=input.value;state.browseLimit=10;if(key==='abilityCategory')state.detailKey='';if(['eventView','eventGame','eventOwner','eventKind'].includes(key))state.eventPage='0';
   if(key==='headSet')state.headOpponent='';
   if(key==='headSort')state.headOrder=input.value==='name'?'asc':'desc';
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
 root.addEventListener('input',e=>{
  if(!isActive())return;const k=e.target.dataset?.statsSearch;if(!['browse','picker'].includes(k))return;
  const input=e.target,from=input.selectionStart,to=input.selectionEnd;
  if(k==='browse'){rememberDisclosures();state.browseQuery=input.value;state.browseLimit=10;state.eventPage='0';}else state.pickerQuery=input.value;
  refreshMatrix(`[data-stats-search="${k}"]`);
  root.querySelector(`[data-stats-search="${k}"]`)?.setSelectionRange?.(from,to);
 });
 root.addEventListener('keydown',e=>{if(!isActive()||!(state.picker||state.filtersOpen))return;if(e.key==='Escape'){e.preventDefault();closeSheet();}if(e.key==='Tab'){const sheet=root.querySelector('.stats-sheet');const tabs=[...(sheet?.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary,[tabindex="0"]')??[])].filter(x=>x.getClientRects().length);const first=tabs[0],last=tabs.at(-1);if(!first)return;if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});

 return {
  tournaments:()=>{const data=getData(),ts=[...profileTournaments(data,state.hero)],t=data.tournaments.find(x=>x.id===state.filters.tournamentId);if(t&&!ts.some(x=>x.id===t.id))ts.push(t);return ts;},
  render:renderStats,
  chooseTournament:id=>{state.headOpponent='';state.filtersOpen=true;state.filters.tournamentId=id;if(id)state.filters.scope='tournament';state.pair=null;},
  open:id=>{stack.length=0;state.tab='dashboard';state.profileTab='summary';state.hero=id;state.detailKey='';state.headSet='';state.headOpponent='';state.browseQuery='';state.browseLimit=10;state.picker=null;state.filtersOpen=false;state.dashboardGroup='';},
  reset:()=>{stack.length=0;state.hero=null;state.tab='dashboard';state.detailKey='';state.profileTab='summary';state.browseQuery='';state.browseLimit=10;state.filtersOpen=false;state.picker=null;state.dashboardGroup='';}
 };
}

const pct=v=>v==null?'—':(100*v).toFixed(1)+'%';
const rankLabels={margin:'Average health differential',winningHealth:'Average winning health',winningOpponentHealth:'Average winning opponent health',coverage:'Match-up coverage',initiative:'First-player advantage',ultimate:'Games with an Ultimate',groupRate:'Group win rate (all-time)',expected:'Actual − expected score',eventOpponentDealt:'Attributed damage dealt/game',eventReactive:'Reactive rerolls caused/game',eventChanges:'Non-random changes caused/game',eventCards:'Special card movements/game'};
const rankMetrics={
 margin:r=>average(r.margin),winningHealth:r=>average(r.winningHealth),winningOpponentHealth:r=>average(r.winningOpponentHealth),coverage:r=>r.played?coverage(r):null,initiative:initiativeGap,ultimate:r=>average(r.ultimateGames),
 groupRate:(r,g,a)=>a.get(r.id).groupsCompleted?a.get(r.id).groupWins/a.get(r.id).groupsCompleted:null,
 expected:r=>r.expectedScore.count?average(r.actualScore)-average(r.expectedScore):null,eventOpponentDealt:r=>average(r.events.metrics.opponentDealt),eventReactive:r=>average(r.events.metrics.rerollsCaused),eventChanges:r=>average(r.events.metrics.changesCaused),eventCards:r=>average(r.events.metrics.specialCards)
};
function rankValue(key,r,g,a){const v=rankMetrics[key](r,g,a);return v==null?'—':key.startsWith('event')?v.toFixed(1)+' (n='+r.events.games+')':['coverage','initiative','ultimate','groupRate','expected'].includes(key)?pct(v):v.toFixed(1);}
function compareMatchups(rows,chosen,selected,perTurn){
 const pairs=chosen.flatMap((a,i)=>chosen.slice(i+1).map(b=>({a,b,key:`${a}|${b}`})));
 if(!pairs.length)return '<p class="notice">Choose two distinct characters to compare their games against each other.</p>';
 const {a,b,key}=pairs.find(pair=>pair.key===selected)??pairs.find(({a,b})=>rows.get(a).byOpponentGames.has(b))??pairs[0];
 const picker=pairs.length>1?`<label>Match-up<select data-stats-field="comparePair">${options(pairs.map(({a,b,key})=>[key,`${name(a)} vs ${name(b)}`]),key)}</select></label>`:'';
 return picker+matchupPerformance(rows,a,b,true,perTurn);
}
function comparisonCards(entries){
 return `<div class="stats-compare-cards">${entries.map(({id,coverage,values})=>`
  <article class="stats-comparison-card"><h3>${button('hero',name(id),id)}</h3>
   ${coverage?`<p class="stats-coverage">${esc(coverage)}</p>`:''}
   ${keyValues(values)}
  </article>`).join('')}</div>`;
}
function compare(stats,global,ach,state){
 const chosen=[...new Set((state.compareIds??['barbarian','moon-elf']).filter(id=>heroById.has(id)))];
 const controls=Array.from({length:4},(_,i)=>button('picker',state.compareIds?.[i]?name(state.compareIds[i]):'Choose character '+(i+1),'compare'+i)).join('');
 const group=state.compareGroup??'performance',groups=[['performance','Performance'],['matchups','Head-to-head game performance'],['combat','Combat'],['abilities','Abilities'],['cards','Cards'],['dice','Dice'],['cp','Combat Points'],['tournaments','Tournaments'],['elo','Elo']];
 const rateSubject=['matchups','combat','abilities','cards','dice','cp'].includes(group);
 const perTurn=rateSubject&&state.compareUnit==='turn';
 const unitPicker=rateSubject?`<label>Measure<select data-stats-field="compareUnit">${options([['game','Per game'],['turn','Per own turn']],perTurn?'turn':'game')}</select></label>`:'';
 const controlsHtml=`<h2>Character comparison</h2><div class="two stats-compare-picks">${controls}</div><label>Compare subject<select data-stats-field="compareGroup">${options(groups,group)}</select></label>${unitPicker}`;
 if(group==='matchups')return controlsHtml+compareMatchups(stats.rows,chosen,state.comparePair,perTurn);
 const summary={
 performance:[['Matches',r=>r.played],['Win rate',r=>percent(r)],['Match-up coverage',r=>pct(coverage(r))],['First-player win rate',r=>percent(r.first)],['Second-player win rate',r=>percent(r.second)],['Average turns',r=>avg(r.turns)],['Average minutes',r=>avg(r.minutes)],...['margin','winningHealth','winningOpponentHealth','initiative','ultimate','expected'].map(k=>[rankLabels[k],r=>rankValue(k,r,global,ach)])],
 combat:['hpLost','hpGained','lowestHp','maxDeficit','prevented','primaryDealt','primaryReceived','returnReceived','sideReceived','upkeepReceived'],
 abilities:['declared','activated','failed','emptyRolls'],cards:['drawn','played','sold','upgrades','cardCP'],dice:['offensiveAttempts','offensiveRerolls','defenceAttempts'],cp:['cpGained','cpLost','cpSpent','effectCP','cardCP'],
 tournaments:[['Average group finish (all-time)',r=>avg(ach.get(r.id).placement,'%')],['Group win rate',r=>rankValue('groupRate',r,global,ach)],['Group wins',r=>ach.get(r.id).groupWins],['Titles',r=>ach.get(r.id).titles]],
 elo:[['Elo (all-time)',r=>global.rows.get(r.id).ratedPlayed?fmt(global.rows.get(r.id).rating):'—'],['Rated matches',r=>global.rows.get(r.id).ratedPlayed]]
 };
 const turnRate=(r,key)=>{
  const metric=r.turnRates[key];
  return metric?.count?`${average(metric).toFixed(2)} (${fmt(metric.count)} own turns)`:'—';
 };
 const raw=summary[group]??summary.performance,values=raw.map(v=>typeof v==='string'
  ?perTurn&&['lowestHp','maxDeficit'].includes(v)?[telemetryLabels[v]+' (per game)',r=>avg(r.telemetry[v])]
   :[telemetryLabels[v],r=>perTurn?turnRate(r,v):avg(r.telemetry[v])]
  :v);
 const events={combat:[['eventOpponentDealt','opponentDealt']],dice:[['eventReactive','rerollsCaused'],['eventChanges','changesCaused']],cards:[['eventCards','specialCards']]};
 for(const [label,key] of events[group]??[])values.push(perTurn
  ?[rankLabels[label].replace('/game',''),r=>turnRate(r,key)]
  :[rankLabels[label],r=>rankValue(label,r,global,ach)]);
 return `${controlsHtml}<p class="muted">Choose up to four distinct characters.${perTurn?' Rates use recorded own turns from games that cover each metric.':''}</p>${chosen.length?`${comparisonCards(chosen.map(id=>{
  const r=stats.rows.get(id);
  return {id,coverage:`${r.telemetryGames} summary · ${r.events.games} event · ${r.mechanics.games} mechanic games`,
   values:values.map(([label,fn])=>[label,fn(r)])};
 }))}${group==='elo'?compareElo(chosen,global):''}`:'<p class="notice">Choose at least one character.</p>'}`;
}

function bar(label,value,max,display){return `<div class="stats-bar"><small>${esc(label)}</small><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${max?Math.min(100,Math.max(0,value/max*100)):0}%"></div></div><small>${esc(display)}</small></div>`;}
function lineChart(points,label){if(!points.length)return '<p class="muted">Not enough recorded data.</p>';const x=i=>30+275*i/Math.max(1,points.length-1),y=v=>145-125*v;return `<svg class="stats-chart" viewBox="0 0 320 165" role="img" aria-label="${esc(label)}"><line x1="30" x2="305" y1="${y(.5)}" y2="${y(.5)}" stroke="currentColor" opacity=".5" stroke-dasharray="4 4"/><text x="1" y="24" font-size="10" fill="currentColor">100%</text><text x="7" y="85" font-size="10" fill="currentColor">50%</text><text x="14" y="148" font-size="10" fill="currentColor">0%</text><polyline points="${points.map((p,i)=>x(i)+','+y(p)).join(' ')}" fill="none" stroke="var(--gold)" stroke-width="2"/>${points.length===1?`<circle cx="30" cy="${y(points[0])}" r="3" fill="var(--gold)"/>`:''}</svg>`;}
function advancedProfile(r,state){const form=rollingForm(r),distOptions=[['health','Winning final health'],['margin','Health differential (all results)'],['turns','Turns'],['minutes','Duration (minutes)'],['cp','Final CP']].filter(([id])=>r.gameSamples.some(g=>(id!=='health'||g.result==='wins')&&Number.isFinite(g[id]))),key=distOptions.some(([id])=>id===state.distribution)?state.distribution:distOptions[0]?.[0],distLabel=distOptions.find(([id])=>id===key)?.[1]??'',samples=r.gameSamples.filter(g=>key!=='health'||g.result==='wins').map(g=>g[key]).filter(Number.isFinite);
 const min=samples.length?samples.reduce((a,b)=>Math.min(a,b),Infinity):0,max=samples.length?samples.reduce((a,b)=>Math.max(a,b),-Infinity):0,step=Math.max(1,Math.ceil((max-min+1)/6)),start=Math.floor(min/step)*step,bins=Array.from({length:Math.min(8,Math.ceil((max-start+1)/step))},(_,i)=>({lo:start+i*step,hi:start+(i+1)*step-1,n:0}));
 for(const n of samples){const i=Math.floor((n-start)/step);if(bins[i])bins[i].n++;}
 const groups=[
  ['Health and Ultimates',[
   ['Health differential',avg(r.margin)],['Games with an Ultimate',r.ultimateGames.count?`${pct(average(r.ultimateGames))} (${r.ultimateGames.count})`:'—']
  ]],
  ['Match-ups and ratings',[
   ['Match-up coverage',r.played?`${r.byOpponent.size} / ${heroes.length-1}`:'—'],
   ['First − second win rate',pct(initiativeGap(r))],
   ['Rated actual score',pct(average(r.actualScore))],['Rated expected score',pct(average(r.expectedScore))]
  ]]
 ];
 const summaries=groups.map(([heading,rows])=>{
  const recorded=rows.filter(([,value])=>value!=='—');
  return recorded.length?`<h3>${heading}</h3>${keyValues(recorded)}`:'';
 }).join('');
 return `${summaries}<div class="stats-visuals"><div><h3>Rolling win rate · last 10 series</h3>${lineChart(form.map(p=>p.winRate),'Rolling match win rate')}${form.length?`<p class="muted">Latest: ${pct(form.at(-1).winRate)} (n=${form.at(-1).count})</p>`:''}</div><div><h3>Game distribution</h3>${distOptions.length?`<label>Measure<select data-stats-field="distribution">${options(distOptions,key)}</select></label><p class="muted">${esc(distLabel)} · n=${samples.length}</p>`:''}${samples.length?bins.map(b=>bar(b.lo===b.hi?String(b.lo):b.lo+'–'+b.hi,b.n,samples.length,b.n)).join(''):'<p class="muted">No usable measurements.</p>'}</div></div><h3>By tournament format</h3>${table(['Format','P','W','L','D','Win %'],[...r.byFormat].map(([key,v])=>`<tr><th scope="row">${esc(({roundRobin:'Round robin',swiss:'Swiss',knockout:'Knockout',doubleRoundRobin:'Double round robin'})[key]??key)}</th>${recordCells(v)}</tr>`).join(''))}`;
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
 const modes=[['combined','Combined'],['wins','Wins'],['losses','Losses'],['draws','Draws']].filter(([k])=>(r.telemetryByResult[k]??r.telemetry).turnsTaken.count>0),mode=modes.some(([k])=>k===state.telemetryMode)?state.telemetryMode:'combined',metrics=r.telemetryByResult[mode]??r.telemetry;
 const controls=modes.map(([id,label])=>`<button data-stats-action="telemetry-mode" data-id="${id}" aria-pressed="${id===mode}" class="${id===mode?'primary':''}">${label}</button>`).join('');
 const faces=r.diceFaces,total=faces.reduce((a,b)=>a+b,0),histories=[...r.healthTrajectories].sort((a,b)=>b.date-a.date),latest=histories.find(h=>h.id===state.telemetryGame)??histories[0];
 let chart='';
 if(latest){const x=v=>32+275*v/Math.max(1,latest.timeline.at(-1)[0]),y=v=>148-2.2*v;chart=`<svg class="stats-chart" viewBox="0 0 320 160" role="img" aria-label="Health progression, latest telemetry game"><text x="2" y="18" font-size="10" fill="currentColor">60 HP</text><text x="2" y="150" font-size="10" fill="currentColor">0 HP</text><path d="M32 16V148H307" stroke="currentColor" fill="none"/><polyline points="${latest.timeline.map(t=>x(t[0])+','+y(t[1])).join(' ')}" stroke="var(--gold)" fill="none" stroke-width="2"/><polyline points="${latest.timeline.map(t=>x(t[0])+','+y(t[2])).join(' ')}" stroke="#8ab3ec" fill="none" stroke-width="2"/></svg><p class="muted">Gold: ${esc(name(r.id))}; blue: ${esc(name(latest.opponentId))}. ${day(latest.date)} · ${latest.truncated?'Long game: intermediate late turns omitted.':'Recorded turn boundaries and final health.'}</p>`;}
 return `<h3>Detailed game telemetry</h3><p class="muted">${r.telemetryGames} of ${r.games.played} games recorded detailed non-test telemetry. Older games remain in historical statistics; missing telemetry is not zero.</p>${r.telemetryGames?`<div class="row">${controls}</div><div class="stats-visuals"><div>${table(['Measure','Average (n)'],TELEMETRY_FIELDS.slice(0,10).filter(k=>metrics[k]?.count>0).map(k=>`<tr><th scope="row">${esc(telemetryLabels[k])}</th><td><span>${esc(avg(metrics[k]))}</span></td></tr>`).join(''))}</div><div>${table(['Measure','Average (n)'],TELEMETRY_FIELDS.slice(10).filter(k=>metrics[k]?.count>0).map(k=>`<tr><th scope="row">${esc(telemetryLabels[k])}</th><td><span>${esc(avg(metrics[k]))}</span></td></tr>`).join(''))}</div></div><p class="muted">Health change is actual hero HP change, including revival; primary, return, side and upkeep values are resolved damage before overkill. Return damage may include self/status damage. Prevented excludes attack reductions and Nyra redirection. CP gained/lost records actual resource changes; card counters cover their named routines, and dice counts cover the main offensive roll attempts and initial defence-triggered rolls, not all supplementary or modified dice.</p><div class="stats-visuals"><div>${total?`<h3>Natural offensive dice · all recorded games</h3>${faces.map((n,i)=>bar('Face '+(i+1),n,total,n+' ('+pct(n/total)+')')).join('')}<p class="muted">${total} natural offensive dice rolled.</p>`:''}${r.defensiveFaces.some(n=>n>0)?`<h3>Initial defence dice · all recorded games</h3>${r.defensiveFaces.map((n,i)=>bar('Face '+(i+1),n,r.defensiveFaces.reduce((x,y)=>x+y,0),n)).join('')}`:''}${r.activationAttempts.some(n=>n>0)?`<h3>Ability resolution by roll attempt</h3>${r.activationAttempts.map((n,i)=>n>0?bar(i===3?'Other / special':'Attempt '+(i+1),n,r.activationAttempts.reduce((x,y)=>x+y,0),n):'').join('')}`:''}</div><div><h3>Health progression by game</h3>${latest?button('picker',day(latest.date)+' · '+name(latest.opponentId),'telemetry-game')+chart:'<p class="muted">No recorded Health trajectory.</p>'}</div></div><h3>Offensive abilities · all recorded games</h3>${r.abilityBreakdown.size?table(['Ability','Declared','Resolution started','Failed'],[...r.abilityBreakdown].sort((a,b)=>b[1][0]-a[1][0]).map(([ability,counts])=>`<tr><th scope="row">${esc(ability)}</th>${cells(counts)}</tr>`).join('')):'<p class="muted">No ability declarations recorded.</p>'}`:'<p class="notice">Play a new match with the telemetry-enabled game app to populate these measures.</p>'}`;
}

function compareElo(ids,global){const histories=ids.map(id=>[id,global.rows.get(id).ratingHistory]).filter(([,h])=>h.length);if(!histories.length)return '<p class="muted">No rated match history for the chosen characters.</p>';
 const vals=histories.flatMap(([,h])=>[1500,...h.map(v=>v.rating)]),lo=Math.min(...vals)-10,hi=Math.max(...vals)+10,n=Math.max(...histories.map(([,h])=>h.length)),colours=['#edc36a','#8ab3ec','#9fdfb7','#f5a9c1'],x=i=>40+268*i/n,y=v=>147-125*(v-lo)/(hi-lo),line=histories.map(([id,h],i)=>`<polyline points="${[1500,...h.map(v=>v.rating)].map((v,j)=>x(j)+','+y(v)).join(' ')}" stroke="${colours[i]}" stroke-width="2" fill="none"><title>${esc(name(id))}</title></polyline>`).join('');
 return `<h3>All-time Elo comparison</h3><svg viewBox="0 0 320 175" class="stats-chart" role="img" aria-label="Elo by career rated-match number"><path d="M40 15V147H308" stroke="currentColor" fill="none"/><text x="1" y="24" fill="currentColor" font-size="10">${Math.round(hi)}</text><text x="1" y="147" fill="currentColor" font-size="10">${Math.round(lo)}</text><text x="40" y="164" fill="currentColor" font-size="10">0</text><text x="284" y="164" fill="currentColor" font-size="10">${n}</text>${line}</svg><div class="row">${histories.map(([id],i)=>`<small style="color:${colours[i]}">${esc(name(id))}</small>`).join('')}</div><p class="muted">Horizontal axis is each character’s own career rated-series number, not calendar time.</p>`;
}

function auditTable(headers,rows,state){
 const query=String(state.browseQuery??'').toLowerCase().trim();
 const matching=rows.filter(r=>r.some(x=>String(x??'').toLowerCase().includes(query)));
 const size=25,last=Math.max(0,Math.ceil(matching.length/size)-1),page=Math.max(0,Math.min(last,Number(state.eventPage??0)||0));
 return `<label>Search raw records<input type="search" data-stats-search="browse" value="${esc(state.browseQuery??'')}" placeholder="Search…"></label><p class="stats-coverage">${matching.length} matching records · page ${page+1} of ${last+1}</p>${matching.length?table(headers,matching.slice(page*size,(page+1)*size).map(r=>`<tr>${cells(r)}</tr>`).join('')):'<p class="muted">No matching raw records.</p>'}<div class="row"><button data-stats-action="event-page" data-id="-1" ${page===0?'disabled':''}>Previous</button><button data-stats-action="event-page" data-id="1" ${page===last?'disabled':''}>Next 25</button></div>`;
}
function eventsProfile(r,state){
 const e=r.events,diceGames=e.histories.filter(h=>h.detail.dice.length>0),views=[['summary','Summary'],['dice','Dice history'],['damage','Damage sources'],['components','Gross components'],['cards','Card movements'],['cp','CP payments']].filter(([k])=>({summary:e.games>0,dice:diceGames.length>0,damage:e.damage.size>0,components:e.components.size>0,cards:e.cards.size>0,cp:e.cp.size>0})[k]);
 const view=views.some(([key])=>key===state.eventView)?state.eventView:views[0]?.[0],results=[['combined','Combined'],['wins','Wins'],['losses','Losses'],['draws','Draws']].filter(([k])=>(e.byResult[k]??e.metrics).natural.count>0),result=results.some(([k])=>k===state.eventResult)?state.eventResult:'combined',metrics=e.byResult[result]??e.metrics;
 const controls=`<div class="two">${views.length?`<label>Event view<select data-stats-field="eventView">${options(views,view)}</select></label>`:''}${view==='summary'&&results.length>1?`<label>Game results<select data-stats-field="eventResult">${options(results,result)}</select></label>`:''}</div>`;
 if(!e.games)return '<h2>Event statistics</h2><p class="muted">No games with Phase 4 event records. Older games remain included in all applicable historical and summary statistics.</p>';
 if(state.auditOnly&&view!==state.eventView)return '<h2>Event statistics</h2><p class="muted">No matching recorded events in this selection.</p>';
 let body='';
 if(view==='summary'){
  const total=e.naturalFaces.reduce((a,b)=>a+b,0),kinds=e.facesByKind.map((a,i)=>({a,k:DICE_KINDS[i]})).filter(x=>x.a.some(n=>n>0));
  body=`<p class="muted">Means per complete Phase 4 game. Unknown attribution is shown separately, not assigned to the other character.</p>${table(['Measure','Average (n)'],Object.entries(DETAIL_FIELDS).filter(([k])=>metrics[k]?.count>0&&metrics[k].sum>0).map(([k,label])=>`<tr><th scope="row">${esc(label)}</th><td>${esc(avg(metrics[k]))}</td></tr>`).join(''))}${total?`<h3>All natural dice · all recorded games</h3>${e.naturalFaces.map((n,i)=>bar('Face '+(i+1),n,total,n+' ('+pct(n/total)+')')).join('')}<p class="muted">Natural values only; changes after the roll do not affect the frequency chart. Initiative rolls are excluded.</p>`:''}${kinds.length?table(['Face',...kinds.map(x=>x.k)],Array.from({length:6},(_,i)=>`<tr><th scope="row">${i+1}</th>${cells(kinds.map(x=>x.a[i]))}</tr>`).join('')):''}`;
 }else if(view==='dice'){
  const games=[...diceGames].sort((a,b)=>b.date-a.date),g=games.find(g=>g.id===state.eventGame)??games[0],d=g.detail;
  const owners=[['all','All recorded owners'],['own',name(r.id)],['opponent',name(g.opponentId)],['unknown','Unknown']].filter(([k])=>k==='all'||d.dice.some(([, ,owner])=>k==='own'?owner===g.seat:k==='opponent'?owner===1-g.seat:owner===2)),ownerFilter=owners.some(([k])=>k===state.eventOwner)?state.eventOwner:'all',owned=d.dice.filter(([, ,owner])=>ownerFilter==='all'||(ownerFilter==='own'?owner===g.seat:ownerFilter==='opponent'?owner===1-g.seat:owner===2)),kinds=[['all','All events'],...DICE_KINDS.map((v,i)=>[String(i),v]).filter(([k])=>owned.some(([,kind])=>String(kind)===k))],kindFilter=kinds.some(([k])=>k===state.eventKind)?state.eventKind:'all';
  const ownerLabel=o=>o===g.seat?name(r.id):o===1-g.seat?name(g.opponentId):'Unknown';
  const rows=d.dice.map((row,i)=>[row,i+1]).filter(([[,kind,owner]])=>(ownerFilter==='all'||(ownerFilter==='own'?owner===g.seat:ownerFilter==='opponent'?owner===1-g.seat:owner===2))&&(kindFilter==='all'||kind===Number(kindFilter)));
  const pageSize=50,last=Math.max(0,Math.ceil(rows.length/pageSize)-1),page=Math.max(0,Math.min(last,Number(state.eventPage??0)||0));
  body=`${button('picker',day(g.date)+' · '+name(g.opponentId)+' · '+g.outcome,'event-game')}<div class="two"><label>Die owner<select data-stats-field="eventOwner">${options(owners,ownerFilter)}</select></label><label>Event type<select data-stats-field="eventKind">${options(kinds,kindFilter)}</select></label></div><p class="muted">${rows.length} individual events. The actor caused the event; owner is whose die was rolled or changed.</p>${table(['#','Turn','Kind','Die owner','Actor','Before','After','Slot','Source'],rows.slice(page*pageSize,(page+1)*pageSize).map(([[turn,kind,owner,actor,before,after,slot,source],n])=>`<tr>${cells([n,turn,DICE_KINDS[kind],ownerLabel(owner),ownerLabel(actor),before||'—',after,slot||'—',d.sources[source]])}</tr>`).join(''))}<div class="row"><button data-stats-action="event-page" data-id="-1" ${page===0?'disabled':''}>Previous 50</button><span>Page ${page+1} of ${last+1}</span><button data-stats-action="event-page" data-id="1" ${page===last?'disabled':''}>Next 50</button></div>`;
 }else if(view==='damage'){
  body=`<p class="muted">All selected Phase 4 games. Gross is before mitigation; resolved is after mitigation, before overkill; HP lost is tracked actual removal. Health transfers are separate. Ambiguous ownership is not guessed.</p>${auditTable(['Direction','Category','Source','Gross','Resolved','HP lost','Events'],[...e.damage].sort((a,b)=>b[1][1]-a[1][1]).map(([k,v])=>[...JSON.parse(k),...v]),state)}${e.components.size?button('profile-tab','Gross damage components','components-audit'):''}`;
 }else if(view==='components'){
  body=`<h3>Raw damage components</h3><p class="muted">Gross components describe combined damage pools. They are not additional settled damage.</p>${auditTable(['Direction','Category','Source','Gross'],[...e.components].map(([k,v])=>[...JSON.parse(k),v[0]]),state)}`;
 }else if(view==='cp'){
  body=`<p class="muted">Actual CP gained or removed, grouped by payment type and known source. Dice/roll effect payments are distinct from base card prices.</p>${auditTable(['Category','Source','CP','Events'],[...e.cp].sort((a,b)=>b[1][0]-a[1][0]).map(([k,v])=>[...JSON.parse(k),...v]),state)}`;
 }else{
  body=`<p class="muted">Different movements of the same card are separate events; installations are not additional card plays.</p>${auditTable(['Movement','Card','ID','Count'],[...e.cards].sort((a,b)=>{const ak=JSON.parse(a[0]),bk=JSON.parse(b[0]);return ak[0]-bk[0]||b[1][0]-a[1][0];}).map(([k,v])=>{const [kind,id,label]=JSON.parse(k);return [CARD_KINDS[kind],label,id,v[0]];}),state)}`;
 }

 return `<h2>Event statistics</h2><p class="muted">${e.games} of ${r.games.played} games contain full Phase 4 event data.</p>${state.auditOnly?'':controls}${body}`;
}

