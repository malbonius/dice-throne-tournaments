import {heroes,sets,heroById} from './catalogue.js';
import {validateFixtures,TIEBREAKERS,BYE_ADJUSTMENTS} from './swiss.js';
import {latestStage,stageView,stageMatches,stageComplete,resolveQualification} from './stages.js';
import {validateMatch} from './matches.js';
export const VERSION='0.4.0', SCHEMA=6;
export const uid=()=>globalThis.crypto.randomUUID();
export const now=()=>new Date().toISOString();
export const rules=()=>({win:1,loss:0,draw:0.5,bye:1,allowDraw:false,byeAllocation:'lowest',repeat:'prohibit',opening:'random',bestOf:1,crossGroup:false,tiebreakers:['buchholz','wins','headToHead']});
export const empty=()=>({schemaVersion:SCHEMA,appVersion:VERSION,tournaments:[],matches:[]});
export const recommend=n=>n<2?0:Math.ceil(Math.log2(n));
export const maxRounds=n=>n<2?0:n%2?n:n-1;
export function shuffle(ids){const a=[...ids];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function group(name,entrantIds=[]){return {id:uid(),name,entrantIds:[...entrantIds],roundCount:recommend(entrantIds.length)||1,rounds:[]};}
export function newTournament(){const id=uid();return {id,name:'',status:'draft',createdAt:now(),updatedAt:now(),entrantIds:heroes.map(h=>h.id),stages:[{id:uid(),tournamentId:id,name:'Qualification',format:'swiss',status:'draft',dependencies:[],rules:rules(),groups:bySet(heroes.map(h=>h.id),true)}]};}
export function bySet(ids,combined=false){let result=sets.map(s=>group(s.name,s.heroes.map(h=>h.id).filter(id=>ids.includes(id))));if(combined){const a=result[2],b=result[3];result.splice(2,2,group('Outcasts + Vanguard',[...a.entrantIds,...b.entrantIds]));}return result.filter(g=>g.entrantIds.length);}
export function randomGroups(ids,count){if(!Number.isInteger(count)||count<1||count>ids.length)throw Error('Choose a group count between 1 and the number of entrants.');const a=shuffle(ids), bins=Array.from({length:count},()=>[]);a.forEach((id,i)=>bins[i%count].push(id));return bins.map((b,i)=>group(`Group ${i+1}`,b));}
export function setEntrants(t,ids){t.entrantIds=[...new Set(ids)];for(const g of t.stages[0].groups)g.entrantIds=g.entrantIds.filter(id=>ids.includes(id));}
export function move(t,id,destination){if(!t.entrantIds.includes(id))throw Error('Entrant not selected.');const gs=t.stages[0].groups;const target=gs.find(g=>g.id===destination);if(destination&&!target)throw Error('Group not found.');for(const g of gs)g.entrantIds=g.entrantIds.filter(x=>x!==id);if(target)target.entrantIds.push(id);}
function singleWorkload(t){const s=t.stages[0];if(s.rules.crossGroup){let matches=0,byes=0;for(let i=0;i<Math.max(0,...s.groups.map(g=>g.roundCount));i++){const n=s.groups.filter(g=>g.roundCount>i).reduce((a,g)=>a+g.entrantIds.length,0);matches+=Math.floor(n/2);byes+=n%2;}return {matches,byes};}return t.stages[0].groups.reduce((a,g)=>({matches:a.matches+Math.floor(g.entrantIds.length/2)*g.roundCount,byes:a.byes+(g.entrantIds.length%2)*g.roundCount}),{matches:0,byes:0});}
export function workload(t){return t.stages.reduce((a,s)=>{const w=singleWorkload(stageView(t,s));return {matches:a.matches+w.matches,byes:a.byes+w.byes};},{matches:0,byes:0});}
export function addStage(t,m,policy,ids,name){
 const source=latestStage(t);if(t.status!=='active'||source.configurationPending)throw Error('Only a completed active stage can advance.');
 const records=resolveQualification(source,m,policy,ids);if(!name.trim())throw Error('Enter a stage name.');
 const s={id:uid(),tournamentId:t.id,name:name.trim(),format:'swiss',status:'draft',dependencies:[source.id],configurationPending:true,qualification:{sourceStageId:source.id,policy:structuredClone(policy),selectedIds:records.map(r=>r.id),records,createdAt:now()},rules:structuredClone(source.rules),groups:[group(name.trim(),records.map(r=>r.id))]};s.rules.crossGroup=false;t.stages.push(s);t.updatedAt=now();return s;
}
// Run an existing single-stage engine against only the active stage and its matches.
export function applyStageChange(data,tournamentId,stageId,fn){
 const t=data.tournaments.find(x=>x.id===tournamentId),s=t&&latestStage(t);if(!s||s.id!==stageId||s.configurationPending||t.status!=='active')throw Error('This stage is read-only.');
 const p=stageView(t,s),m=stageMatches(s,data.matches);fn(p,m);const next=new Map(m.map(x=>[x.id,x])),prior=new Set(data.matches.map(x=>x.id));t.stages[t.stages.length-1]=p.stages[0];t.updatedAt=p.updatedAt;data.matches=data.matches.filter(x=>x.context?.stageId!==s.id||next.has(x.id)).map(x=>x.context?.stageId===s.id?next.get(x.id):x).concat(m.filter(x=>!prior.has(x.id)));
}
export function cancelStage(t){const s=latestStage(t);if(t.status!=='active'||!s.qualification||!s.configurationPending||s.groups.some(g=>g.rounds.length))throw Error('Only a pending stage can be cancelled.');t.stages.pop();t.updatedAt=now();}
export function validate(t){const errors=[],warnings=[];if(!t.name.trim())errors.push('Enter a tournament name.');if(t.entrantIds.length<2)errors.push('Select at least two characters.');const gs=t.stages[0].groups;const assigned=gs.flatMap(g=>g.entrantIds);if(new Set(assigned).size!==assigned.length)errors.push('A character is assigned more than once.');if(t.entrantIds.some(id=>!assigned.includes(id)))errors.push('Assign every selected character to a group.');if(assigned.some(id=>!t.entrantIds.includes(id)))errors.push('A group contains an unselected character.');if(!gs.length)errors.push('Create at least one group.');for(const g of gs){const n=g.entrantIds.length;if(!g.name.trim())errors.push('Every group needs a name.');if(n<2)errors.push(`${g.name||'Unnamed group'} needs at least two entrants.`);if(!Number.isInteger(g.roundCount)||g.roundCount<1||g.roundCount>45)errors.push(`${g.name}: enter 1–45 whole rounds.`);else if(t.stages[0].rules.repeat==='prohibit'&&g.roundCount>maxRounds(n))errors.push(`${g.name}: exceeds the no-repeat limit of ${maxRounds(n)} rounds.`);if(n%2&&!t.stages[0].rules.crossGroup)warnings.push(`${g.name}: one bye per round.`);}const r=t.stages[0].rules;if(r.crossGroup)warnings.push('Cross-group mode synchronises active groups; the independent no-repeat round limits are retained conservatively.');for(const k of ['win','loss','draw','bye'])if(!Number.isFinite(r[k]))errors.push(`Enter valid ${k} points.`);if(r.win<=r.loss)warnings.push('Victory points are not greater than defeat points.');return {errors,warnings};}
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const uniqueStrings=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.length>0)&&new Set(a).size===a.length;
function validateSingleBackup(data){if(isObj(data)&&data.schemaVersion===1&&Array.isArray(data.tournaments)&&!('matches' in data))data={...data,schemaVersion:SCHEMA,appVersion:VERSION,matches:[]};if(isObj(data)&&[2,3,4,5].includes(data.schemaVersion))data={...data,schemaVersion:SCHEMA,appVersion:VERSION};if(!isObj(data)||data.schemaVersion!==SCHEMA||!Array.isArray(data.tournaments)||!Array.isArray(data.matches))throw Error('Unsupported or invalid backup schema.');const ids=new Set();for(const t of data.tournaments){if(!isObj(t)||typeof t.id!=='string'||!t.id||ids.has(t.id)||typeof t.name!=='string'||!['draft','active','archived'].includes(t.status)||!uniqueStrings(t.entrantIds)||!t.entrantIds.every(id=>heroById.has(id))||!Array.isArray(t.stages)||t.stages.length!==1||typeof t.createdAt!=='string'||typeof t.updatedAt!=='string')throw Error('Invalid tournament record.');ids.add(t.id);const s=t.stages[0];if(!isObj(s)||typeof s.id!=='string'||s.tournamentId!==t.id||s.format!=='swiss'||!['draft','active'].includes(s.status)||!Array.isArray(s.groups)||!isObj(s.rules)||!Array.isArray(s.dependencies)||s.dependencies.length)throw Error('Invalid or unsupported stage.');const r=s.rules;if(!['win','loss','draw','bye'].every(k=>Number.isFinite(r[k]))||typeof r.allowDraw!=='boolean'||!['lowest','random','highest','manual','rotation','lowestSeed'].includes(r.byeAllocation)||!['prohibit','lastResort','allow'].includes(r.repeat)||![1,3,5].includes(r.bestOf)||!['random','seededHalves','seededAdjacent'].includes(r.opening)||typeof r.crossGroup!=='boolean'||!Array.isArray(r.tiebreakers)||new Set(r.tiebreakers).size!==r.tiebreakers.length||r.tiebreakers.some(k=>!Object.hasOwn(TIEBREAKERS,k))||(r.byeAdjustment!==undefined&&!Object.hasOwn(BYE_ADJUSTMENTS,r.byeAdjustment)))throw Error('Invalid stage rules.');const gids=new Set(),assigned=new Set();for(const g of s.groups){if(!isObj(g)||typeof g.id!=='string'||gids.has(g.id)||typeof g.name!=='string'||!uniqueStrings(g.entrantIds)||!Number.isInteger(g.roundCount)||g.roundCount<1||g.roundCount>45||!Array.isArray(g.rounds))throw Error('Invalid or unsupported group.');gids.add(g.id);for(const id of g.entrantIds){if(!t.entrantIds.includes(id)||assigned.has(id))throw Error('Invalid group membership.');assigned.add(id);}}if(t.status!=='draft'&&validate(t).errors.length)throw Error('Invalid active tournament configuration.');}const matchIds=new Set();for(const m of data.matches){validateMatch(m);if(matchIds.has(m.id))throw Error('Duplicate match ID.');matchIds.add(m.id);}validateFixtures(data);return data;}

export function validateBackup(data){
 if(isObj(data)&&[1,2,3,4,5].includes(data.schemaVersion))data={...data,schemaVersion:SCHEMA,appVersion:VERSION,...(data.schemaVersion===1&&!('matches' in data)?{matches:[]}: {})};
 if(!isObj(data)||data.schemaVersion!==SCHEMA||!Array.isArray(data.tournaments)||!Array.isArray(data.matches))throw Error('Unsupported or invalid backup schema.');
 if(data.tournaments.every(t=>Array.isArray(t?.stages)&&t.stages.length===1&&!t.stages[0]?.qualification&&!t.stages[0]?.configurationPending))return validateSingleBackup(data);
 const tids=new Set(),sids=new Set(),gids=new Set(),rids=new Set(),mids=new Set(),projections=[];
 for(const m of data.matches){validateMatch(m);if(mids.has(m.id))throw Error('Duplicate match ID.');mids.add(m.id);}
 for(const t of data.tournaments){if(!t||tids.has(t.id)||!Array.isArray(t.stages)||!t.stages.length||!['draft','active','archived'].includes(t.status)||t.status==='draft'&&t.stages.length>1)throw Error('Invalid tournament stages.');tids.add(t.id);
 for(const [i,s] of t.stages.entries()){
  if(!s||sids.has(s.id)||!Array.isArray(s.groups))throw Error('Duplicate or invalid stage.');sids.add(s.id);
  for(const g of s.groups){if(gids.has(g.id))throw Error('Duplicate group ID.');gids.add(g.id);for(const r of g.rounds){if(rids.has(r.id))throw Error('Duplicate round ID.');rids.add(r.id);}}
  if(i){const prev=t.stages[i-1],q=s.qualification;if(typeof s.configurationPending!=='boolean'||!q||q.sourceStageId!==prev.id||JSON.stringify(s.dependencies)!==JSON.stringify([prev.id])||!stageComplete(prev,data.matches)||!Number.isFinite(Date.parse(q.createdAt)))throw Error('Invalid stage dependency.');const records=resolveQualification(prev,data.matches,q.policy,q.selectedIds);if(JSON.stringify(records)!==JSON.stringify(q.records))throw Error('Invalid qualification snapshot.');if(s.configurationPending&&(i!==t.stages.length-1||s.groups.some(g=>g.rounds.length)))throw Error('Invalid pending stage.');}
  else if(s.qualification||s.configurationPending||s.dependencies?.length)throw Error('Invalid first stage.');
  const p=stageView(t,s);p.stages=[{...s,dependencies:[]}];if(s.configurationPending)p.status='draft';projections.push(p);
  validateSingleBackup({...data,tournaments:[p],matches:data.matches.filter(m=>m.context?.tournamentId===t.id&&m.context.stageId===s.id)});
 }}
 for(const m of data.matches)if(m.context&&!projections.some(t=>t.id===m.context.tournamentId&&t.stages[0].id===m.context.stageId))throw Error('Orphan tournament fixture.');return data;
}

// Deletion is applied to a cloned snapshot by the persistence layer.
export function tournamentDeletionPlan(data, ids){
 const selected=new Set(ids);
 if(!selected.size)throw Error('Select at least one tournament.');
 const tournaments=data.tournaments.filter(t=>selected.has(t.id));
 if(tournaments.length!==selected.size)throw Error('Tournament not found.');
 const matches=data.matches.filter(m=>selected.has(m.context?.tournamentId));
 return {tournaments,matches};
}
export function deleteTournaments(data, ids){
 const {tournaments,matches}=tournamentDeletionPlan(data,ids);
 const tIds=new Set(tournaments.map(t=>t.id)),mIds=new Set(matches.map(m=>m.id));
 data.tournaments=data.tournaments.filter(t=>!tIds.has(t.id));
 data.matches=data.matches.filter(m=>!mIds.has(m.id));
}
export function standaloneDeletionPlan(data, ids){
 const selected=new Set(ids);
 if(!selected.size)throw Error('Select at least one match.');
 const matches=data.matches.filter(m=>selected.has(m.id));
 if(matches.length!==selected.size)throw Error('Match not found.');
 if(matches.some(m=>m.context))throw Error('Tournament fixtures cannot be deleted individually. Delete their tournament or discard an untouched round instead.');
 return matches;
}
export function deleteStandaloneMatches(data, ids){
 const selected=new Set(standaloneDeletionPlan(data,ids).map(m=>m.id));
 data.matches=data.matches.filter(m=>!selected.has(m.id));
}
