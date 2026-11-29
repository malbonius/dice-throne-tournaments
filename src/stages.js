// Qualification is explicit and auditable; all new stages start with zero points.
import {standings,groupComplete} from './swiss.js';
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
export const stageEntrants=s=>s.groups.flatMap(g=>g.entrantIds);
export const latestStage=t=>t.stages.at(-1);
export const stageComplete=(s,m)=>s.groups.length>0&&s.groups.every(g=>groupComplete(g,m));
export const stageMatches=(s,m)=>m.filter(x=>x.context?.stageId===s.id);
export function stageView(t,s=latestStage(t)){
 return {...t,entrantIds:s.qualification?.selectedIds??t.entrantIds,stages:[s],status:s!==latestStage(t)?'archived':s.configurationPending?'draft':t.status};
}
export function qualificationRows(s,m){return s.groups.flatMap(g=>standings(g,s.rules,m,s.rules.crossGroup?s.groups:[g]).map(r=>({...r,groupId:g.id,groupName:g.name,roundCount:g.roundCount,pointsPerRound:r.points/g.roundCount})));}
export function qualificationPlan(s,m,policy){
 fail(stageComplete(s,m),'Complete every group in this stage before qualifying characters.');
 const rows=qualificationRows(s,m),selected=[],ties=[];
 const pick=(rs,n,label,metric)=>{fail(Number.isInteger(n)&&n>=0&&n<=rs.length,'Invalid qualification count for '+label+'.');if(!n)return;if(n===rs.length){selected.push(...rs);return;}const boundary=metric(rs[n-1]),sure=rs.filter(r=>metric(r)<boundary-1e-9),tied=rs.filter(r=>Math.abs(metric(r)-boundary)<1e-9);selected.push(...sure);const slots=n-sure.length;if(tied.length===slots)selected.push(...tied);else ties.push({label,slots,ids:tied.map(r=>r.id)});};
 fail(['top','percent','points','wins','bottom','manual'].includes(policy.mode),'Unknown qualification method.');
 if(policy.mode==='manual')return {rows,selectedIds:[],ties:[]};
 if(policy.mode==='points'||policy.mode==='wins'){fail(Number.isFinite(policy.threshold)&&(policy.mode!=='wins'||Number.isInteger(policy.threshold)&&policy.threshold>=0),'Invalid qualification threshold.');selected.push(...rows.filter(r=>r[policy.mode]>=policy.threshold));}
 else for(const g of s.groups){const rs=rows.filter(r=>r.groupId===g.id);let n=policy.mode==='percent'?Math.ceil(rs.length*policy.percent/100):policy.counts?.[g.id];if(policy.mode==='percent')fail(Number.isFinite(policy.percent)&&policy.percent>=0&&policy.percent<=100,'Enter a percentage from 0 to 100.');if(policy.mode==='bottom')pick([...rs].reverse(),n,g.name,r=>-r.rank);else pick(rs,n,g.name,r=>r.rank);}
 const wild=policy.wildcards??0;fail(Number.isInteger(wild)&&wild>=0,'Invalid wildcard count.');
 if(wild){fail(!ties.length,'Resolve group cutoff ties first (use manual selection to combine with wildcards).');const rest=rows.filter(r=>!selected.includes(r)).sort((a,b)=>b.pointsPerRound-a.pointsPerRound);pick(rest,wild,'Wildcards',r=>-r.pointsPerRound);}
 return {rows,selectedIds:selected.map(r=>r.id),ties};
}
export function resolveQualification(s,m,policy,ids){
 const p=qualificationPlan(s,m,policy),chosen=new Set(ids);fail(Array.isArray(ids)&&chosen.size===ids.length&&ids.length>=2&&ids.every(h=>p.rows.some(r=>r.id===h)),'Select at least two unique eligible characters.');
 if(policy.mode!=='manual'){const allowed=new Set([...p.selectedIds,...p.ties.flatMap(t=>t.ids)]);fail(ids.every(h=>allowed.has(h))&&p.selectedIds.every(h=>chosen.has(h))&&p.ties.every(t=>t.ids.filter(h=>chosen.has(h)).length===t.slots),'Select the required qualifiers and resolve each cutoff tie.');}
 return p.rows.filter(r=>chosen.has(r.id)).map(r=>({id:r.id,groupId:r.groupId,rank:r.rank,points:r.points,wins:r.wins,roundCount:r.roundCount}));
}
