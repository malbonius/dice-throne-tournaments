import './integration.js';
import {fixtureEditable,groupComplete,roundComplete} from './swiss.js';
import {stageComplete,stageLocked} from './stages.js';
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
