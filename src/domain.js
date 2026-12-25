import './integration.js';
import {FORMATS,formatRounds,configureBracket,singleBracket,syncFormat} from './formats.js';
import {heroes,sets,heroById} from './catalogue.js';
import {validateFixtures,TIEBREAKERS,BYE_ADJUSTMENTS} from './swiss.js';
import {latestStage,stageView,stageMatches,stageComplete,resolveQualification,stageLocked,remainingEntrants,startingPoints,validateAdvancePlan,qualificationRows,qualificationBracketSeeds,validateKnockoutSeeding} from './stages.js';
import {matchResultIds,validateMatch} from './matches.js';
export const VERSION='1.0.47', SCHEMA=8;
export const uid=()=>globalThis.crypto.randomUUID();
export const now=()=>new Date().toISOString();
// UTC with milliseconds; filename-safe on Windows and Android.
export const jsonExportFilename=(prefix,at=new Date())=>`${prefix}-${at.toISOString().replaceAll(':','-')}.json`;
export const rules=()=>({win:3,loss:0,draw:1,bye:3,allowDraw:false,byeAllocation:'lowest',repeat:'prohibit',opening:'random',bestOf:1,crossGroup:false,tiebreakers:['buchholz','wins','headToHead']});
export const empty=()=>({schemaVersion:SCHEMA,appVersion:VERSION,tournaments:[],matches:[],templates:[]});
export const recommend=n=>n<2?0:Math.ceil(Math.log2(n));
export const maxRounds=n=>n<2?0:n%2?n:n-1;
export function shuffle(ids){const a=[...ids];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function group(name,entrantIds=[]){return {id:uid(),name,entrantIds:[...entrantIds],roundCount:recommend(entrantIds.length)||1,rounds:[]};}
export function newTournament(){const id=uid();return {id,name:'',status:'draft',createdAt:now(),updatedAt:now(),entrantIds:heroes.map(h=>h.id),stages:[{id:uid(),tournamentId:id,name:'Main stage',autoGroups:true,format:'swiss',status:'draft',dependencies:[],rules:rules(),groups:defaultGroups(heroes.map(h=>h.id))}]};}
export function bySet(ids,combined=false){let result=sets.map(s=>group(s.name,s.heroes.map(h=>h.id).filter(id=>ids.includes(id))));if(combined){const a=result[2],b=result[3];result.splice(2,2,group('Outcasts + Vanguard',[...a.entrantIds,...b.entrantIds]));}return result.filter(g=>g.entrantIds.length);}
// Keep whole selected sets together; distribute partial sets into those groups.
export function defaultGroups(ids){const full=sets.filter(s=>s.heroes.every(h=>ids.includes(h.id)));if(!full.length)return [group('Main group',ids)];const gs=full.map(s=>group(s.name,s.heroes.map(h=>h.id)));for(const id of ids.filter(id=>!gs.some(g=>g.entrantIds.includes(id)))){const g=[...gs].sort((a,b)=>a.entrantIds.length-b.entrantIds.length)[0];g.entrantIds.push(id);}for(const g of gs)g.roundCount=recommend(g.entrantIds.length)||1;return gs;}
export function randomGroups(ids,count){if(!Number.isInteger(count)||count<1||count>ids.length)throw Error('Choose a group count between 1 and the number of entrants.');const a=shuffle(ids), bins=Array.from({length:count},()=>[]);a.forEach((id,i)=>bins[i%count].push(id));return bins.map((b,i)=>group(`Group ${i+1}`,b));}
export function setEntrants(t,ids){const s=t.stages[0],wasSingle=s.format==='knockout'&&singleBracket(s,t.entrantIds);t.entrantIds=[...new Set(ids)];for(const g of s.groups)g.entrantIds=g.entrantIds.filter(id=>ids.includes(id));if(wasSingle)configureBracket(s,t.entrantIds);else if(s.autoGroups&&s.format!=='knockout')s.groups=defaultGroups(t.entrantIds);}
// Bulk allocation is validated before any membership changes are made.
export function allocationLocation(t,id){return t.stages[0].groups.find(g=>g.entrantIds.includes(id))?.id??'';}
function validateSelection(t,ids){if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!t.entrantIds.includes(id)))throw Error('Choose distinct selected characters.');}
export function moveGroupEntrants(t,ids,destination){
 validateSelection(t,ids);const gs=t.stages[0].groups,target=gs.find(g=>g.id===destination);
 if(destination!==''&&!target)throw Error('Group not found.');
 const moving=new Set(ids.filter(id=>allocationLocation(t,id)!==destination));
 for(const g of gs)if(g!==target)g.entrantIds=g.entrantIds.filter(id=>!moving.has(id));
 if(target)target.entrantIds.push(...ids.filter(id=>moving.has(id)));t.stages[0].autoGroups=false;
}
export function move(t,id,destination){moveGroupEntrants(t,[id],destination);}
// Equal-sized selections from distinct groups (including Unassigned).
// Pair by existing seed order, not tap order; replace slots without changing group sizes.
export function swapGroupSelections(t,first,second){
 validateSelection(t,first);validateSelection(t,second);
 if(first.length!==second.length||first.some(id=>second.includes(id)))throw Error('Select equal numbers of different characters.');
 const a=allocationLocation(t,first[0]),b=allocationLocation(t,second[0]);
 if(a===b||first.some(id=>allocationLocation(t,id)!==a)||second.some(id=>allocationLocation(t,id)!==b))throw Error('Choose two different groups, one per selection.');
 const gs=t.stages[0].groups,ga=gs.find(g=>g.id===a),gb=gs.find(g=>g.id===b);
 const aa=(ga?.entrantIds??t.entrantIds).filter(id=>first.includes(id)),bb=(gb?.entrantIds??t.entrantIds).filter(id=>second.includes(id));
 if(ga)ga.entrantIds=ga.entrantIds.map(id=>first.includes(id)?bb[aa.indexOf(id)]:id);
 if(gb)gb.entrantIds=gb.entrantIds.map(id=>second.includes(id)?aa[bb.indexOf(id)]:id);t.stages[0].autoGroups=false;
}
export function swapGroupEntrants(t,a,b){swapGroupSelections(t,[a],[b]);}
function singleWorkload(t){const s=t.stages[0];if(s.format==='knockout')return s.groups.reduce((a,g)=>({matches:a.matches+Math.max(0,g.entrantIds.length-1),byes:a.byes+(g.entrantIds.length>=2?2**Math.ceil(Math.log2(g.entrantIds.length))-g.entrantIds.length:0)}),{matches:0,byes:0});if(s.rules.crossGroup){let matches=0,byes=0;for(let i=0;i<Math.max(0,...s.groups.map(g=>g.roundCount));i++){const n=s.groups.filter(g=>g.roundCount>i).reduce((a,g)=>a+g.entrantIds.length,0);matches+=Math.floor(n/2);byes+=n%2;}return {matches,byes};}return t.stages[0].groups.reduce((a,g)=>({matches:a.matches+Math.floor(g.entrantIds.length/2)*g.roundCount,byes:a.byes+(g.entrantIds.length%2)*g.roundCount}),{matches:0,byes:0});}
export function workload(t){return t.stages.reduce((a,s)=>{const w=singleWorkload(stageView(t,s));return {matches:a.matches+w.matches,byes:a.byes+w.byes};},{matches:0,byes:0});}
export function saveAdvancePlan(t,sourceId,plan){const s=t.stages.find(x=>x.id===sourceId);if(!s||t.status!=='active'||s.configurationPending||stageLocked(t,s))throw Error('This stage cannot be planned.');if(plan)s.advancePlan=structuredClone(validateAdvancePlan(s,plan));else delete s.advancePlan;t.updatedAt=now();}
export function addStage(t,m,policy,ids,name,options={}){
 const source=t.stages.find(s=>s.id===(options.sourceId??latestStage(t)?.id));if(t.status!=='active'||!source||source.configurationPending)throw Error('Only a completed active stage can advance.');
 const records=resolveQualification(source,m,policy,ids);if(!name.trim()||name.trim().length>120)throw Error('Enter a stage name (up to 120 characters).');
 if(ids.some(id=>!remainingEntrants(t,source).includes(id)))throw Error('A character has already advanced to another branch of this stage.');
 const format=options.format??'swiss';if(!Object.hasOwn(FORMATS,format))throw Error('Invalid stage format.');
 const carry=options.carry??{mode:'reset',bonus:0},points=startingPoints(records,carry);if(format==='knockout'&&!['reset','seeding'].includes(carry.mode))throw Error('Knockout stages cannot carry points.');
 const ordered=carry.mode==='seeding'?[...records].sort((a,b)=>a.rank-b.rank||b.points/b.roundCount-a.points/a.roundCount):records;
 const s={id:uid(),tournamentId:t.id,name:name.trim(),format,status:'draft',dependencies:[source.id],configurationPending:true,qualification:{sourceStageId:source.id,policy:structuredClone(policy),selectedIds:records.map(r=>r.id),records,createdAt:now(),carry:structuredClone(carry)},rules:structuredClone(source.rules),groups:[group(name.trim(),ordered.map(r=>r.id))]};s.rules.crossGroup=false;delete s.rules.format;delete s.rules.startingPoints;if(carry.mode==='points'||carry.mode==='bonus')s.rules.startingPoints=points;if(carry.mode==='seeding'){s.rules.opening='seededHalves';delete s.rules.openingSeedSource;}
 if(format==='knockout'){
  const bracket=configureBracket(s,ordered.map(r=>r.id));
  if(options.knockoutSeeding!==undefined){
   validateKnockoutSeeding(options.knockoutSeeding);
   const rows=new Map(qualificationRows(source,m).map(r=>[r.id,r]));
   bracket.entrantIds=qualificationBracketSeeds(ordered.map(r=>rows.get(r.id)),options.knockoutSeeding);
   s.qualification.knockoutSeeding=structuredClone(options.knockoutSeeding);
  }
 }else syncFormat(s);
 if(format==='swiss'&&options.rounds!==undefined&&options.rounds!==0){if(!Number.isInteger(options.rounds)||options.rounds<1||options.rounds>45)throw Error('Invalid planned rounds.');s.groups[0].roundCount=options.rounds;}
 t.stages.push(s);t.updatedAt=now();return s;
}
// Run the existing engine against one unlocked leaf stage and only its matches.
export function applyStageChange(data,tournamentId,stageId,fn){
 const t=data.tournaments.find(x=>x.id===tournamentId),s=t?.stages.find(x=>x.id===stageId);if(!s||stageLocked(t,s)||s.configurationPending||t.status!=='active')throw Error('This stage is read-only.');
 const p=stageView(t,s),m=stageMatches(s,data.matches);fn(p,m);const next=new Map(m.map(x=>[x.id,x])),prior=new Set(data.matches.map(x=>x.id));t.stages[t.stages.findIndex(x=>x.id===s.id)]=p.stages[0];t.updatedAt=p.updatedAt;data.matches=data.matches.filter(x=>x.context?.stageId!==s.id||next.has(x.id)).map(x=>x.context?.stageId===s.id?next.get(x.id):x).concat(m.filter(x=>!prior.has(x.id)));
}
export function cancelStage(t,stageId=latestStage(t)?.id){const s=t.stages.find(x=>x.id===stageId);if(t.status!=='active'||!s?.qualification||!s.configurationPending||stageLocked(t,s)||s.groups.some(g=>g.rounds.length))throw Error('Only a pending stage can be cancelled.');t.stages=t.stages.filter(x=>x.id!==stageId);t.updatedAt=now();}
export function validate(t){const errors=[],warnings=[];if(!t.name.trim())errors.push('Enter a tournament name.');if(t.entrantIds.length<2)errors.push('Select at least two characters.');const stage=t.stages[0],gs=stage.groups;const assigned=gs.flatMap(g=>g.entrantIds);if(new Set(assigned).size!==assigned.length)errors.push('A character is assigned more than once.');if(t.entrantIds.some(id=>!assigned.includes(id)))errors.push('Assign every selected character to a group.');if(assigned.some(id=>!t.entrantIds.includes(id)))errors.push('A group contains an unselected character.');if(!gs.length)errors.push('Create at least one group.');for(const g of gs){const n=g.entrantIds.length;if(!g.name.trim())errors.push('Every group needs a name.');if(n<2)errors.push(`${g.name||'Unnamed group'} needs at least two entrants.`);if(!Number.isInteger(g.roundCount)||g.roundCount<1||g.roundCount>45)errors.push(`${g.name}: enter 1–45 whole rounds.`);else if(stage.format!=='swiss'&&g.roundCount!==formatRounds(stage.format,n))errors.push(`${g.name}: incorrect fixed-format round count.`);else if(t.stages[0].rules.repeat==='prohibit'&&g.roundCount>maxRounds(n))errors.push(`${g.name}: exceeds the no-repeat limit of ${maxRounds(n)} rounds.`);if(n%2&&stage.format!=='knockout'&&!t.stages[0].rules.crossGroup)warnings.push(`${g.name}: one bye per round.`);}const r=t.stages[0].rules;if(!Object.hasOwn(FORMATS,stage.format)||stage.format==='swiss'&&r.format!==undefined||stage.format!=='swiss'&&(r.format!==stage.format||r.crossGroup||r.repeat!=='prohibit'||stage.format==='knockout'&&r.allowDraw))errors.push('Invalid format rules.');if(r.crossGroup)warnings.push('Cross-group mode synchronises active groups; the independent no-repeat round limits are retained conservatively.');for(const k of ['win','loss','draw','bye'])if(!Number.isFinite(r[k]))errors.push(`Enter valid ${k} points.`);if(stage.format!=='knockout'&&r.win<=r.loss)warnings.push('Victory points are not greater than defeat points.');return {errors,warnings};}
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const uniqueStrings=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.length>0)&&new Set(a).size===a.length;
function validateSingleBackup(data){if(isObj(data)&&data.schemaVersion===1&&Array.isArray(data.tournaments)&&!('matches' in data))data={...data,schemaVersion:SCHEMA,appVersion:VERSION,matches:[]};if(isObj(data)&&[2,3,4,5,6,7].includes(data.schemaVersion))data={...data,schemaVersion:SCHEMA,appVersion:VERSION};if(!isObj(data)||data.schemaVersion!==SCHEMA||!Array.isArray(data.tournaments)||!Array.isArray(data.matches))throw Error('Unsupported or invalid backup schema.');const ids=new Set();for(const t of data.tournaments){if(!isObj(t)||typeof t.id!=='string'||!t.id||ids.has(t.id)||typeof t.name!=='string'||!['draft','active','archived'].includes(t.status)||!uniqueStrings(t.entrantIds)||!t.entrantIds.every(id=>heroById.has(id))||!Array.isArray(t.stages)||t.stages.length!==1||typeof t.createdAt!=='string'||typeof t.updatedAt!=='string')throw Error('Invalid tournament record.');ids.add(t.id);const s=t.stages[0];if(!isObj(s)||typeof s.id!=='string'||s.tournamentId!==t.id||!Object.hasOwn(FORMATS,s.format)||!['draft','active'].includes(s.status)||!Array.isArray(s.groups)||!isObj(s.rules)||!Array.isArray(s.dependencies)||s.dependencies.length)throw Error('Invalid or unsupported stage.');if(s.advancePlan)validateAdvancePlan(s,s.advancePlan);const r=s.rules;if(!['win','loss','draw','bye'].every(k=>Number.isFinite(r[k]))||typeof r.allowDraw!=='boolean'||(r.rated!==undefined&&typeof r.rated!=='boolean')||!['lowest','random','highest','manual','rotation','lowestSeed'].includes(r.byeAllocation)||!['prohibit','lastResort','allow'].includes(r.repeat)||![1,3,5].includes(r.bestOf)||!['random','seededHalves','seededAdjacent'].includes(r.opening)||(r.openingSeedSource!==undefined&&r.openingSeedSource!=='elo')||typeof r.crossGroup!=='boolean'||!Array.isArray(r.tiebreakers)||new Set(r.tiebreakers).size!==r.tiebreakers.length||r.tiebreakers.some(k=>!Object.hasOwn(TIEBREAKERS,k))||(r.byeAdjustment!==undefined&&!Object.hasOwn(BYE_ADJUSTMENTS,r.byeAdjustment)))throw Error('Invalid stage rules.');const gids=new Set(),assigned=new Set();for(const g of s.groups){if(!isObj(g)||typeof g.id!=='string'||gids.has(g.id)||typeof g.name!=='string'||!uniqueStrings(g.entrantIds)||!Number.isInteger(g.roundCount)||g.roundCount<1||g.roundCount>45||!Array.isArray(g.rounds))throw Error('Invalid or unsupported group.');gids.add(g.id);for(const id of g.entrantIds){if(!t.entrantIds.includes(id)||assigned.has(id))throw Error('Invalid group membership.');assigned.add(id);}}if(t.status!=='draft'&&validate(t).errors.length)throw Error('Invalid active tournament configuration.');}const matchIds=new Set();for(const m of data.matches){validateMatch(m);if(matchIds.has(m.id))throw Error('Duplicate match ID.');matchIds.add(m.id);}validateFixtures(data);return data;}

export function validateBackup(data){
 if(isObj(data)&&[1,2,3,4,5,6,7].includes(data.schemaVersion))data={...data,schemaVersion:SCHEMA,appVersion:VERSION,...(data.schemaVersion===1&&!('matches' in data)?{matches:[]}: {})};
 if(!isObj(data)||data.schemaVersion!==SCHEMA||!Array.isArray(data.tournaments)||!Array.isArray(data.matches))throw Error('Unsupported or invalid backup schema.');
 if(data.bridgeReceipts!==undefined){const ids=new Set();if(!Array.isArray(data.bridgeReceipts)||!data.bridgeReceipts.every(r=>{if(!r||typeof r.resultId!=='string'||!r.resultId||typeof r.matchId!=='string'||!r.matchId||r.result?.resultId!==r.resultId||ids.has(r.resultId))return false;ids.add(r.resultId);try{globalThis.DTBridge.validate(r.result,'result');return true;}catch{return false;}}))throw Error('Invalid integration receipts.');}
 // Each imported result belongs to one match for its entire lifetime, including
 // undo/edit history and receipts retained after deletion. Historical snapshots
 // of the same match may legitimately contain the same ID many times.
 const owners=new Map();
 function claim(resultId,matchId){if(owners.has(resultId)&&owners.get(resultId)!==matchId)throw Error('Imported result ID belongs to multiple matches. Nothing was imported.');owners.set(resultId,matchId);}
 for(const r of data.bridgeReceipts??[]){if(r.result.link&&r.result.link.matchId!==r.matchId)throw Error('Integration receipt does not match its original fixture.');claim(r.resultId,r.matchId);}
 for(const m of data.matches){validateMatch(m);for(const id of matchResultIds(m))claim(id,m.id);}
 if(data.templates===undefined)data.templates=[];if(!Array.isArray(data.templates))throw Error('Invalid templates.');const templateIds=new Set();for(const p of data.templates){if(!p||typeof p.id!=='string'||templateIds.has(p.id)||typeof p.name!=='string'||!p.name.trim())throw Error('Invalid template.');templateIds.add(p.id);validateSingleBackup({schemaVersion:SCHEMA,appVersion:VERSION,tournaments:[p.config],matches:[]});if(p.config.status!=='draft'||p.config.stages[0].groups.some(g=>g.rounds.length)||validate(p.config).errors.length)throw Error('Invalid template configuration.');}
 if(data.tournaments.every(t=>Array.isArray(t?.stages)&&t.stages.length===1&&!t.stages[0]?.qualification&&!t.stages[0]?.configurationPending)){if(data.tournaments.some(t=>t.stages[0].rules?.startingPoints!==undefined))throw Error('Unexpected starting points.');return validateSingleBackup(data);}
 const tids=new Set(),sids=new Set(),gids=new Set(),rids=new Set(),mids=new Set(),projections=[];
 for(const m of data.matches){validateMatch(m);if(mids.has(m.id))throw Error('Duplicate match ID.');mids.add(m.id);}
 for(const t of data.tournaments){if(!t||tids.has(t.id)||!Array.isArray(t.stages)||!t.stages.length||!['draft','active','archived'].includes(t.status)||t.status==='draft'&&t.stages.length>1)throw Error('Invalid tournament stages.');tids.add(t.id);
 for(const [i,s] of t.stages.entries()){
  if(!s||sids.has(s.id)||!Array.isArray(s.groups))throw Error('Duplicate or invalid stage.');sids.add(s.id);
  for(const g of s.groups){if(gids.has(g.id))throw Error('Duplicate group ID.');gids.add(g.id);for(const r of g.rounds){if(rids.has(r.id))throw Error('Duplicate round ID.');rids.add(r.id);}}
  if(i){const q=s.qualification,prev=t.stages.slice(0,i).find(x=>x.id===q?.sourceStageId);if(typeof s.configurationPending!=='boolean'||!q||!prev||JSON.stringify(s.dependencies)!==JSON.stringify([prev.id])||!stageComplete(prev,data.matches)||!Number.isFinite(Date.parse(q.createdAt)))throw Error('Invalid stage dependency.');if(q.knockoutSeeding!==undefined)validateKnockoutSeeding(q.knockoutSeeding);const records=resolveQualification(prev,data.matches,q.policy,q.selectedIds);if(JSON.stringify(records)!==JSON.stringify(q.records))throw Error('Invalid qualification snapshot.');const earlierSiblings=t.stages.slice(0,i).filter(x=>x.qualification?.sourceStageId===prev.id);if(earlierSiblings.some(x=>x.qualification.selectedIds.some(id=>q.selectedIds.includes(id))))throw Error('Overlapping stage branches.');const carry=q.carry??{mode:'reset',bonus:0},points=startingPoints(records,carry);if(['points','bonus'].includes(carry.mode)){if(!s.rules.startingPoints||Object.keys(s.rules.startingPoints).length!==records.length||records.some(r=>s.rules.startingPoints[r.id]!==points[r.id]))throw Error('Invalid starting points.');}else if(s.rules.startingPoints!==undefined)throw Error('Unexpected starting points.');if(s.configurationPending&&(stageLocked(t,s)||s.groups.some(g=>g.rounds.length)))throw Error('Invalid pending stage.');}
  else if(s.qualification||s.configurationPending||s.dependencies?.length||s.rules?.startingPoints!==undefined)throw Error('Invalid first stage.');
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

// Templates contain configuration only, never historical fixtures or results.
export function cloneConfiguration(t,name=t.name){const fresh=newTournament(),source=t.stages[0],s=fresh.stages[0];fresh.name=name;fresh.entrantIds=[...t.entrantIds];s.name=source.name;s.autoGroups=false;s.format=source.format;s.rules=structuredClone(source.rules);delete s.rules.startingPoints;s.groups=source.groups.map(g=>({...group(g.name,Array.isArray(g.preEloOrder)&&g.preEloOrder.length===g.entrantIds.length&&new Set(g.preEloOrder).size===g.entrantIds.length&&g.preEloOrder.every(id=>g.entrantIds.includes(id))?g.preEloOrder:g.entrantIds),roundCount:g.roundCount}));if(source.advancePlan){s.advancePlan=structuredClone(source.advancePlan);if(s.advancePlan.policy.counts)s.advancePlan.policy.counts=Object.fromEntries(source.groups.map((g,i)=>[s.groups[i].id,source.advancePlan.policy.counts[g.id]??0]));}return fresh;}
export function saveTemplate(data,t,name){name=name.trim();if(!name||name.length>120)throw Error('Enter a template name (up to 120 characters).');const config=cloneConfiguration(t);if(validate(config).errors.length)throw Error('Complete a valid first-stage configuration before saving a template.');const p={id:uid(),name,config};data.templates.push(p);return p;}
export function fromTemplate(data,id){const p=data.templates.find(p=>p.id===id);if(!p)throw Error('Template not found.');const t=cloneConfiguration(p.config);data.tournaments.push(t);return t;}

// Prepare a complete replacement without mutating either source. Existing receipt
// tombstones survive restores; conflicting immutable receipts cannot be merged.
export function prepareRestore(current,raw){
 const incoming=validateBackup(structuredClone(raw));
 const receipts=new Map((incoming.bridgeReceipts??[]).map(r=>[r.resultId,r]));
 for(const r of current.bridgeReceipts??[]){
  const prior=receipts.get(r.resultId);
  if(prior&&JSON.stringify(prior)!==JSON.stringify(r))throw Error('Backup contains a conflicting integration receipt. Nothing was restored.');
  receipts.set(r.resultId,structuredClone(r));
 }
 if(receipts.size)incoming.bridgeReceipts=[...receipts.values()];
 return validateBackup(incoming);
}
