import './integration.js';
import {fixtureEditable,groupComplete,roundComplete} from './swiss.js';
import {stageComplete,stageLocked} from './stages.js';

export function fixtureQueue(t,stage,matches){
 const groups=new Map();
 if(t?.status!=='active'||!stage||stage.configurationPending||stageLocked(t,stage))return {all:[],groups};
 const editable=new Map(matches.filter(m=>m.context?.tournamentId===t.id&&m.context.stageId===stage.id&&
  ['unplayed','inProgress'].includes(m.status)&&fixtureEditable([t],m)).map(m=>[m.id,m]));
 const order=(a,b)=>a.round-b.round||Number(b.match.status==='inProgress')-Number(a.match.status==='inProgress');
 const entries=[];
 for(const g of stage.groups){
  const round=g.rounds.at(-1);
  if(!round)continue;
  const ready=round.matchIds.filter(id=>editable.has(id)).map(id=>({match:editable.get(id),round:round.number})).sort(order);
  if(ready.length)groups.set(g.id,ready.map(item=>item.match));
  entries.push(...ready);
 }
 entries.sort(order);
 // Coordinated Swiss rounds reference the same shared fixture from both groups.
 const all=[...new Map(entries.map(({match})=>[match.id,match])).values()];
 return {all,groups};
}

export function fixtureForShortcut({all,groups},action,groupId,random=Math.random){
 const inGroup=action==='fixture-group'||action==='fixture-group-random';
 const candidates=inGroup?(groups.get(groupId)??[]):all;
 const index=action==='fixture-random'||action==='fixture-group-random'
  ?Math.floor(random()*candidates.length):0;
 return candidates[index];
}

export function nextAction(data,m){
 if(!m)return {kind:'none'};
 const eligible=x=>!DTBridge.eligibility(x,fixtureEditable(data.tournaments,x));
 if(eligible(m))return {kind:'game',match:m};
 if(!m.context)return {kind:'standalone'};
 const c=m.context,t=data.tournaments.find(x=>x.id===c.tournamentId),s=t?.stages.find(x=>x.id===c.stageId),g=s?.groups.find(x=>x.id===c.groupId);
 if(!g||t.status!=='active'||stageLocked(t,s))return {kind:'overview'};
 const candidates=data.matches.filter(x=>x.id!==m.id&&x.context?.tournamentId===t.id&&x.context.stageId===s.id&&eligible(x));
 const round=g.rounds.find(x=>x.id===c.roundId);
 const next=candidates.find(x=>round?.matchIds.includes(x.id));
 if(next)return {kind:'fixture',match:next};
 if(round&&!roundComplete(round,data.matches))return {kind:'group'};
 if(!groupComplete(g,data.matches))return {kind:'round'};
 if(!stageComplete(s,data.matches))return {kind:'groups'};
 return {kind:s.advancePlan?'advance':'overview'};
}
