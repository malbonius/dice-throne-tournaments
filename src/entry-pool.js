// Read-only selection and allocation previews. A plan does not change a
// tournament or its historical statistics until explicitly applied to a draft.
import {heroes,sets,heroById} from './catalogue.js';
import {calculateStatistics,tournamentStatistics,average,winRate,ELO_START} from './statistics.js';
import {group} from './domain.js';
import {FORMATS,setFormat,singleBracket} from './formats.js';

export const POOL_CRITERIA=[
 ['Elo',[['eloHigh','Highest Elo'],['eloLow','Lowest Elo'],['eloTarget','Closest to target Elo'],['eloGain','Biggest Elo gains (last 10 rated matches)'],['eloLoss','Biggest Elo losses (last 10 rated matches)'],['closeElo','Closest competition (small Elo spread)'],['mixedElo','Balanced strengths (high / middle / low Elo)']]],
 ['Match performance',[['winHigh','Highest match win rate'],['winLow','Lowest match win rate'],['formHigh','Best recent form'],['formLow','Worst recent form']]],
 ['Participation',[['playedHigh','Most played'],['playedLow','Least played'],['unplayed','Never played'],['inactive','Longest since last played']]],
 ['Tournament history',[['finishHigh','Highest average group finish'],['finishLow','Lowest average group finish'],['titlesHigh','Most tournament titles'],['titlesLow','Fewest tournament titles'],['neverWon','Never won a tournament title'],['enteredHigh','Most tournaments entered'],['enteredLow','Fewest tournaments entered'],['absentLast','Absent from last played tournament']]],
 ['Variety',[['random','Random'],['balancedSets','Random balanced across sets'],['unexplored','Unexplored match-ups'],['mixedDifficulty','Mixed complexity (low / middle / high)']]]
];
export const criterionName=new Map(POOL_CRITERIA.flatMap(([,items])=>items));
export const RATING_MODES=[['all','All heroes; Elo criteria use rated heroes only'],['rated','Rated heroes only'],['provisional','Include unrated in Elo criteria at provisional 1500'],['unrated','Unrated heroes only (non-Elo criteria)']];
export const GROUP_METHODS=[['random','Random groups'],['balancedElo','Balanced Elo (snake)'],['strength','Grouped by strength'],['sets','Balanced sets'],['unexplored','Unexplored match-ups'],['manual','Manual allocation']];
export const BRACKET_METHODS=[['random','Random seeds'],['balancedElo','Standard Elo seeding'],['strength','Similar-strength opening pairs'],['sets','Different-set opening pairs'],['unexplored','Unexplored opening pairs'],['manual','Manual seed order']];
export const allocationMethods=format=>format==='knockout'?BRACKET_METHODS:GROUP_METHODS;
// Brief, contextual descriptions shown beside the active option, not a long
// catalogue of explanations. Keep these aligned with the selection algorithms.
export function criterionSummary(key,c={}){
 const window=c.recentWindow??5,min=c.minMatches??3;
 const descriptions={
  eloHigh:'Select the highest-rated eligible heroes first.',
  eloLow:'Select the lowest-rated eligible heroes first.',
  eloTarget:`Select heroes whose Elo is closest to ${c.targetElo??ELO_START}.`,
  eloGain:`Select the largest positive Elo changes over the last 10 rated matches (at least ${Math.max(10,min)} rated matches).`,
  eloLoss:`Select the largest negative Elo changes over the last 10 rated matches (at least ${Math.max(10,min)} rated matches).`,
  closeElo:'Find the narrowest Elo range for the requested places, taking previously selected rated heroes into account.',
  mixedElo:'Spread picks as evenly as possible across the lower, middle and upper thirds of the eligible Elo rankings.',
  winHigh:`Select the highest match win percentages, with at least ${min} completed matches.`,
  winLow:`Select the lowest match win percentages, with at least ${min} completed matches.`,
  formHigh:`Select the best scores over the last ${window} completed matches (draws count half; at least ${Math.max(window,min)} matches).`,
  formLow:`Select the weakest scores over the last ${window} completed matches (draws count half; at least ${Math.max(window,min)} matches).`,
  playedHigh:'Select the heroes with the most completed matches.',
  playedLow:'Select the heroes with the fewest completed matches, including those never played.',
  unplayed:'Select only heroes without a completed match.',
  inactive:'Select heroes never played first, then those whose last completed match was longest ago.',
  finishHigh:`Select the best average normalised group finishes (actual completed groups and at least ${min} matches).`,
  finishLow:`Select the lowest average normalised group finishes (actual completed groups and at least ${min} matches).`,
  titlesHigh:'Select heroes with the most unambiguous overall tournament titles, not group wins.',
  titlesLow:'Select heroes with the fewest overall tournament titles, including zero.',
  neverWon:'Select only heroes without a recorded overall tournament title, including those never entered.',
  enteredHigh:'Select the heroes entered in the most non-draft tournaments.',
  enteredLow:'Select the heroes entered in the fewest non-draft tournaments, including zero.',
  absentLast:'Select heroes who were not entrants in the tournament with the most recent completed match.',
  random:'Choose at random from the remaining eligible heroes.',
  balancedSets:'Randomly favour sets with the fewest heroes already in the pool, as capacity allows.',
  unexplored:'Favour heroes with the most unplayed pairings against earlier picks, then fewer repeat encounters.',
  mixedDifficulty:'Spread picks across complexity bands 1–2, 3–4 and 5–6, as available.'
 };
 return descriptions[key]??'';
}
export function allocationSummary(format,key){
 const groups={
  random:'Shuffle the selected heroes into groups of as equal a size as possible.',
  balancedElo:'Sort by Elo, then distribute forwards and backwards through the groups (snake seeding) to mix strengths.',
  strength:'Sort by Elo and place similarly rated heroes together, with the highest-rated group first.',
  sets:'Spread heroes from each character set across the groups as evenly as capacity allows.',
  unexplored:'Favour unplayed pairings within each group and fewer repeat encounters, using a balanced-size allocation heuristic.',
  manual:'Create the requested number of empty groups; assign the selected heroes yourself on the next screen.'
 };
 const bracket={
  random:'Shuffle the entrants into bracket seed positions; any required byes follow the resulting seed order.',
  balancedElo:'Rank entrants by Elo using standard bracket seeding; the highest seeds receive any required byes.',
  strength:'Pair similarly rated heroes in the opening round, reserving required byes for the highest-rated heroes.',
  sets:'Favour opening pairs from different character sets, reserving required byes for the highest-rated heroes.',
  unexplored:'Favour opening pairs with fewer previous matches, reserving required byes for the highest-rated heroes.',
  manual:'Start with the selected pool order. Move seeds up or down to decide opening pairs and any byes.'
 };
 return (format==='knockout'?bracket:groups)[key]??'';
}
const fail=(ok,message)=>{if(!ok)throw Error(message);};
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
const fmt=n=>Number(n).toLocaleString('en-GB',{maximumFractionDigits:1});
function shuffle(ids,rng){const a=[...ids];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const ranked=(ids,score,rng,desc=false)=>shuffle(ids,rng).sort((a,b)=>desc?score(b)-score(a):score(a)-score(b));
export function entryPoolData(data,tournamentId){
 const {rows,selected}=calculateStatistics(data.matches,{},data.tournaments),achievements=tournamentStatistics(data);
 // Updating or archiving an older tournament must not make it the latest played.
 const latest=selected.filter(m=>m.context&&m.context.tournamentId!==tournamentId).at(-1);
 const last=data.tournaments.find(t=>t.id===latest?.context?.tournamentId);
 return {rows,achievements,lastTournament:last?{id:last.id,name:last.name||'Untitled tournament',entrants:new Set(last.entrantIds)}:null};
}
export function defaultPoolConfig(t){
 const n=t.entrantIds.length;
 return {total:n>=2&&n<heroes.length?n:16,format:t.stages[0].format,groupCount:t.stages[0].format==='knockout'?1:Math.max(1,Math.min(4,Math.floor((n>=2&&n<heroes.length?n:16)/2))),
  allocation:'random',minMatches:3,recentWindow:5,targetElo:ELO_START,ratingMode:'all',setIds:sets.map(s=>s.id),locked:[],excluded:[],rules:[{criterion:'random',count:null}]};
}
export function poolEligible(config,stats){
 return heroes.filter(h=>config.setIds.includes(h.setId)&&!config.excluded.includes(h.id)&&(config.ratingMode!=='rated'||stats.rows.get(h.id).ratedPlayed>0)&&(config.ratingMode!=='unrated'||stats.rows.get(h.id).ratedPlayed===0)).map(h=>h.id);
}
const rating=stats=>id=>stats.rows.get(id).rating;
const ratedEligible=(id,c,s)=>s.rows.get(id).ratedPlayed>0||c.ratingMode==='provisional';
const difficulty=id=>Math.ceil(heroById.get(id).complexity/2)-1;
const bands=['Low','Middle','High'];
const matchesBetween=(s,a,b)=>s.rows.get(a).byOpponent.get(b)?.played??0;
const pairStats=(s,id,ids)=>({unseen:ids.filter(other=>!matchesBetween(s,id,other)).length,total:ids.reduce((sum,other)=>sum+matchesBetween(s,id,other),0)});
function balancedPick(candidates,selected,quota,bucket,reason,rng){
 const left=[...candidates],adds=[],counts=new Map();
 for(const id of selected){const k=bucket(id);if(k!==undefined)counts.set(k,(counts.get(k)??0)+1);}
 while(left.length&&adds.length<quota){
  const id=ranked(left,id=>counts.get(bucket(id))??0,rng)[0],k=bucket(id);
  adds.push({id,detail:reason(id,k)});counts.set(k,(counts.get(k)??0)+1);left.splice(left.indexOf(id),1);
 }
 return adds;
}
function closestPick(candidates,selected,quota,s,c,rng){
 const get=rating(s),a=ranked(candidates,get,rng),n=Math.min(quota,a.length);
 if(!n)return [];
 const seed=selected.filter(id=>ratedEligible(id,c,s)).map(get);
 let best=Infinity,windows=[];
 // An optimal width interval can be found in the ordered ratings. Existing
 // eligible picks extend the interval, so include their rating extremes.
 for(let i=0;i<=a.length-n;i++){
  const block=a.slice(i,i+n),lo=Math.min(get(block[0]),...seed),hi=Math.max(get(block.at(-1)),...seed),spread=hi-lo;
  if(spread<best){best=spread;windows=[block];}else if(spread===best)windows.push(block);
 }
 return windows[Math.floor(rng()*windows.length)].map(id=>({id,detail:`Elo ${fmt(get(id))} · selected rating spread ${fmt(best)}`}));
}
function quotaPicks(rule,candidates,selected,quota,c,s,eligible,rng){
 const criterion=rule.criterion,r=id=>s.rows.get(id),t=id=>s.achievements.get(id),get=rating(s);
 const eloIds=candidates.filter(id=>ratedEligible(id,c,s));
 const ed=id=>`Elo ${fmt(get(id))}${r(id).ratedPlayed?'':' (provisional)'}`;
 const finish=id=>average(t(id).placement);
 const form=id=>r(id).recent.slice(-c.recentWindow);
 const formScore=id=>form(id).reduce((n,m)=>n+(m.result==='wins'?1:m.result==='draws'?.5:0),0)/c.recentWindow;
 const change=id=>r(id).ratingHistory.slice(-10).reduce((n,m)=>n+m.change,0);
 const min=id=>r(id).played>=c.minMatches;
 const take=(a,score,desc,detail)=>ranked(a,score,rng,desc).slice(0,quota).map(id=>({id,detail:detail(id)}));
 switch(criterion){
 case'eloHigh':case'eloLow':return take(eloIds,get,criterion==='eloHigh',ed);
 case'eloTarget':return take(eloIds,id=>Math.abs(get(id)-c.targetElo),false,ed);
 case'eloGain':case'eloLoss':return take(candidates.filter(id=>r(id).ratedPlayed>=Math.max(10,c.minMatches)&&(criterion==='eloGain'?change(id)>0:change(id)<0)),change,criterion==='eloGain',id=>`${change(id)>=0?'+':''}${fmt(change(id))} Elo in 10 rated matches`);
 case'closeElo':return closestPick(eloIds,selected,quota,s,c,rng);
 case'mixedElo':{
  const ordered=ranked(eligible.filter(id=>ratedEligible(id,c,s)),get,rng),bucket=new Map(ordered.map((id,i)=>[id,Math.min(2,Math.floor(i*3/ordered.length))]));
  return balancedPick(eloIds,selected,quota,id=>bucket.get(id),(id,k)=>`${bands[k]} Elo band · ${ed(id)}`,rng);
 }
 case'winHigh':case'winLow':return take(candidates.filter(id=>min(id)&&r(id).played>0),id=>winRate(r(id)),criterion==='winHigh',id=>`${fmt(100*winRate(r(id)))}% wins · ${r(id).played} matches`);
 case'formHigh':case'formLow':return take(candidates.filter(id=>min(id)&&r(id).recent.length>=c.recentWindow),formScore,criterion==='formHigh',id=>`${fmt(100*formScore(id))}% score in last ${c.recentWindow} matches`);
 case'playedHigh':case'playedLow':return take(candidates,id=>r(id).played,criterion==='playedHigh',id=>`${r(id).played} completed matches`);
 case'unplayed':return take(candidates.filter(id=>!r(id).played),()=>0,false,()=> 'No completed matches');
 case'inactive':return take(candidates,id=>r(id).recent.at(-1)?.date??-1,false,id=>r(id).recent.length?`Last played ${new Date(r(id).recent.at(-1).date).toLocaleDateString('en-GB')}`:'Never played');
 case'finishHigh':case'finishLow':return take(candidates.filter(id=>min(id)&&finish(id)!==null),finish,criterion==='finishHigh',id=>`${fmt(finish(id))}% normalised finish · ${t(id).placement.count} groups`);
 case'titlesHigh':case'titlesLow':return take(candidates,id=>t(id).titles,criterion==='titlesHigh',id=>`${t(id).titles} tournament titles`);
 case'neverWon':return take(candidates.filter(id=>!t(id).titles),()=>0,false,()=> 'No recorded tournament title');
 case'enteredHigh':case'enteredLow':return take(candidates,id=>t(id).entered,criterion==='enteredHigh',id=>`${t(id).entered} tournaments entered`);
 case'absentLast':return s.lastTournament?take(candidates.filter(id=>!s.lastTournament.entrants.has(id)),()=>0,false,()=>`Absent from ${s.lastTournament.name}`):[];
 case'balancedSets':return balancedPick(candidates,selected,quota,id=>heroById.get(id).setId,id=>sets.find(set=>set.id===heroById.get(id).setId).name,rng);
 case'mixedDifficulty':return balancedPick(candidates,selected,quota,difficulty,(id,k)=>`${bands[k]} complexity · ${heroById.get(id).complexity}/6`,rng);
 case'unexplored':{
  const left=[...candidates],picks=[],pool=[...selected];
  while(left.length&&picks.length<quota){
   const id=pool.length?shuffle(left,rng).sort((a,b)=>{const x=pairStats(s,a,pool),y=pairStats(s,b,pool);return y.unseen-x.unseen||x.total-y.total;})[0]:
    ranked(left,id=>r(id).byOpponent.size,rng)[0];
   const detail=pool.length?`${pairStats(s,id,pool).unseen}/${pool.length} unplayed pairings with earlier picks`:`${r(id).byOpponent.size} previous opponents`;
   picks.push({id,detail});pool.push(id);left.splice(left.indexOf(id),1);
  }
  return picks;
 }
 case'random':return shuffle(candidates,rng).slice(0,quota).map(id=>({id,detail:'Random eligible pick'}));
 default:throw Error('Unknown selection criterion.');
 }
}
export function selectEntryPool(c,s,rng=Math.random){
 fail(int(c.total,2,heroes.length),'Choose 2–45 entrants.');
 fail(int(c.minMatches,1,10000)&&[5,10].includes(c.recentWindow)&&Number.isFinite(c.targetElo)&&c.targetElo>=0&&c.targetElo<=10000,'Enter valid statistics criteria.');
 fail(RATING_MODES.some(([id])=>id===c.ratingMode)&&unique(c.setIds)&&c.setIds.every(id=>sets.some(set=>set.id===id)),'Choose valid eligibility filters.');
 fail(unique(c.locked)&&unique(c.excluded)&&[...c.locked,...c.excluded].every(id=>heroById.has(id)),'Choose valid locked and excluded heroes.');
 fail(c.locked.length<=c.total,'Locked heroes exceed the target pool size.');
 fail(Array.isArray(c.rules)&&c.rules.length<=45&&c.rules.every((r,i)=>criterionName.has(r.criterion)&&(r.count===null?i===c.rules.length-1:int(r.count,0,45))),'Use non-negative whole quotas and at most one final remaining-places criterion.');
 const requested=c.rules.reduce((n,r)=>n+(r.count??0),0),remainder=c.rules.some(r=>r.count===null);
 fail(requested+c.locked.length<=c.total,'Locked heroes and quotas exceed the target pool size.');
 fail(remainder||requested+c.locked.length===c.total,'Quotas must fill the pool, or use a final remaining-places criterion.');
 const eligible=poolEligible(c,s),allowed=new Set(eligible);
 // Locks are explicit, but inconsistent constraints are not silently ignored.
 fail(c.locked.every(id=>allowed.has(id)),'A locked hero is excluded by the current filters. Unlock it or change the filters.');
 const entries=c.locked.map(id=>({id,criterion:'locked',detail:'Manually locked'})),used=new Set(c.locked),reports=[];
 for(const [ruleIndex,rule] of c.rules.entries()){
  const available=eligible.filter(id=>!used.has(id)),quota=rule.count??c.total-used.size,picks=quotaPicks(rule,available,[...used],quota,c,s,eligible,rng);
  for(const pick of picks){entries.push({...pick,criterion:rule.criterion,ruleIndex});used.add(pick.id);}
  reports.push({criterion:rule.criterion,requested:quota,selected:picks.length,shortfall:quota-picks.length,
   note:rule.criterion==='absentLast'&&!s.lastTournament?'No previously played tournament.':''});
 }
 const ids=entries.map(e=>e.id),complete=ids.length===c.total;
 return {ids,entries,reports,eligibleCount:eligible.length,total:c.total,complete,lastTournament:s.lastTournament?.name??null};
}
// Compose the two independent steps for existing callers and tests.
export function generateEntryPool(c,s,rng=Math.random){
 fail(int(c.total,2,heroes.length),'Choose 2–45 entrants.');
 fail(Object.hasOwn(FORMATS,c.format),'Choose a tournament format.');
 fail(c.format==='knockout'||int(c.groupCount,1,Math.floor(c.total/2)),'Choose a group count with at least two entrants per group.');
 fail(allocationMethods(c.format).some(([id])=>id===c.allocation),'Choose an allocation method.');
 const selection=selectEntryPool(c,s,rng);
 return {...selection,format:c.format,groupCount:c.format==='knockout'?1:c.groupCount,allocation:c.allocation,
  groups:selection.complete?allocateEntryPool(selection.ids,c,s,rng):[]};
}
function capacities(n,count){return Array.from({length:count},(_,i)=>Math.floor(n/count)+(i<n%count?1:0));}
function seedSlots(n){let slots=[1,2];while(slots.length<n){const size=slots.length*2;slots=slots.flatMap(v=>[v,size+1-v]);}return slots;}
export function bracketOpening(ids){
 const slots=seedSlots(ids.length).map(seed=>ids[seed-1]??null),pairs=[];
 for(let i=0;i<slots.length;i+=2)pairs.push([slots[i],slots[i+1]]);
 return pairs;
}
function bracketSeeds(ids,method,s,rng){
 if(method==='manual')return [...ids];
 if(method==='random')return shuffle(ids,rng);
 const ordered=ranked(ids,rating(s),rng,true);
 if(method==='balancedElo')return ordered;
 const n=ids.length,slots=seedSlots(n),seeds=Array(n),remaining=[...ordered];
 // Preserve the standard allocation of first-round byes to highest seeds.
 const pairs=[];
 for(let i=0;i<slots.length;i+=2){const a=slots[i],b=slots[i+1];if(a>n||b>n)seeds[Math.min(a,b)-1]=null;else pairs.push([a,b]);}
 for(let i=0;i<n;i++)if(seeds[i]===null)seeds[i]=remaining.shift();
 pairs.sort((a,b)=>Math.min(...a)-Math.min(...b));
 for(const pair of pairs){
  const first=remaining.shift(),other=method==='strength'?ranked(remaining,id=>Math.abs(rating(s)(id)-rating(s)(first)),rng)[0]:
    method==='sets'?ranked(remaining,id=>Number(heroById.get(id).setId===heroById.get(first).setId),rng)[0]:
    ranked(remaining,id=>matchesBetween(s,id,first),rng)[0];
  remaining.splice(remaining.indexOf(other),1);
  const [a,b]=pair.sort((x,y)=>x-y);seeds[a-1]=first;seeds[b-1]=other;
 }
 return seeds;
}
export function allocateEntryPool(ids,c,s,rng=Math.random){
 fail(unique(ids)&&ids.length>=2&&ids.every(id=>heroById.has(id)),'Choose distinct entrants.');
 fail(Object.hasOwn(FORMATS,c.format)&&allocationMethods(c.format).some(([id])=>id===c.allocation),'Invalid format or allocation method.');
 if(c.format==='knockout')return [bracketSeeds(ids,c.allocation,s,rng)];
 fail(int(c.groupCount,1,Math.floor(ids.length/2)),'Groups need at least two entrants.');
 const caps=capacities(ids.length,c.groupCount),bins=caps.map(()=>[]),get=rating(s);
 if(c.allocation==='manual')return bins;
 const ordered=c.allocation==='random'?shuffle(ids,rng):ranked(ids,get,rng,true);
 if(c.allocation==='strength'||c.allocation==='random'){
  let offset=0;return caps.map(size=>ordered.slice(offset,(offset+=size)));
 }
 if(c.allocation==='balancedElo'){
  let offset=0,forward=true;
  while(offset<ordered.length){const order=bins.map((_,i)=>i);if(!forward)order.reverse();
   for(const i of order)if(bins[i].length<caps[i]&&offset<ordered.length)bins[i].push(ordered[offset++]);
   forward=!forward;
  }
  return bins;
 }
 if(c.allocation==='sets'){
  // Spread same-set heroes first, then remaining capacity for even group sizes.
  const bySet=sets.map(set=>shuffle(ids.filter(id=>heroById.get(id).setId===set.id),rng)).sort((a,b)=>b.length-a.length);
  for(const set of bySet)for(const id of set){
   const free=bins.map((_,i)=>i).filter(i=>bins[i].length<caps[i]);
   const i=shuffle(free,rng).sort((a,b)=>bins[a].filter(x=>heroById.get(x).setId===heroById.get(id).setId).length-bins[b].filter(x=>heroById.get(x).setId===heroById.get(id).setId).length||bins[a].length-bins[b].length)[0];
   bins[i].push(id);
  }
  return bins;
 }
 // Seed one at a time; prioritise unseen pairings and fewer repeat encounters.
 for(const id of shuffle(ids,rng)){
  const free=bins.map((_,i)=>i).filter(i=>bins[i].length<caps[i]);
  const i=shuffle(free,rng).sort((a,b)=>{
   const x=pairStats(s,id,bins[a]),y=pairStats(s,id,bins[b]);
   const seenA=bins[a].length-x.unseen,seenB=bins[b].length-y.unseen;
   return seenA-seenB||x.total-y.total||bins[a].length-bins[b].length;
  })[0];bins[i].push(id);
 }
 // Improve the greedy assignment with strictly improving equal-size swaps.
 // Existing matches are a secondary objective; unseen pair count is primary.
 const score=(id,members)=>members.filter(other=>other!==id).reduce((q,other)=>{const n=matchesBetween(s,id,other);return [q[0]+Number(n>0),q[1]+n];},[0,0]);
 let improved=true,passes=0;
 while(improved&&passes++<100){
  improved=false;
  outer:for(let a=0;a<bins.length;a++)for(let b=a+1;b<bins.length;b++)for(let i=0;i<bins[a].length;i++)for(let j=0;j<bins[b].length;j++){
   const x=bins[a][i],y=bins[b][j],oldX=score(x,bins[a]),oldY=score(y,bins[b]);
   const newX=score(x,bins[b].filter(id=>id!==y)),newY=score(y,bins[a].filter(id=>id!==x));
   const seen=newX[0]+newY[0]-oldX[0]-oldY[0],repeats=newX[1]+newY[1]-oldX[1]-oldY[1];
   if(seen<0||seen===0&&repeats<0){bins[a][i]=y;bins[b][j]=x;improved=true;break outer;}
  }
 }
 return bins;
}
export function applyEntryPool(t,plan){
 fail(t?.status==='draft'&&t.stages?.length===1&&!t.stages[0].groups.some(g=>g.rounds.length),'Only an unplayed initial draft can be changed.');
 const {ids,format,groups,allocation,groupCount,total,complete}=plan;
 fail(complete&&unique(ids)&&ids.length===total&&int(total,2,45)&&ids.every(id=>heroById.has(id)),'Generate a complete valid pool first.');
 fail(Object.hasOwn(FORMATS,format)&&allocationMethods(format).some(([id])=>id===allocation)&&Array.isArray(groups)&&groups.every(Array.isArray)&&groups.length===(format==='knockout'?1:groupCount),'Invalid allocation preview.');
 const assigned=groups.flat();
 const manual=format!=='knockout'&&allocation==='manual';
 fail(format==='knockout'||int(groupCount,1,Math.floor(total/2)),'Invalid group count.');
 fail(manual?assigned.length===0:unique(assigned)&&assigned.length===ids.length&&assigned.every(id=>ids.includes(id))&&groups.every(g=>g.length>=2)&&(format==='knockout'||Math.max(...groups.map(g=>g.length))-Math.min(...groups.map(g=>g.length))<=1),'Allocation must contain each entrant exactly once in balanced-size groups.');
 t.entrantIds=[...ids];
 const stage=t.stages[0];stage.autoGroups=false;stage.groups=groups.map((members,i)=>group(format==='knockout'?'Bracket':groups.length===1?'Main group':`Group ${i+1}`,members));
 setFormat(stage,format);delete stage.advancePlan;
 if(format==='knockout')fail(singleBracket(stage,ids),'Invalid bracket.');
 return t;
}
