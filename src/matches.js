// Shared match domain. No UI, storage or tournament engine dependencies.
import './integration.js';
import {heroById} from './catalogue.js';
const stamp=()=>new Date().toISOString();
const uid=()=>globalThis.crypto.randomUUID();
const check=(condition,message)=>{if(!condition)throw Error(message);};
const dateOK=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const numOK=v=>v===null||(Number.isSafeInteger(v)&&v>=0);
const textOK=v=>typeof v==='string'&&v.length<=10000;
export const blankGame=(starterId=null)=>({outcome:null,starterId,playedAt:null,health:[null,null],cp:[null,null],turns:null,minutes:null,ultimates:[null,null],notes:''});
export function newMatch({entrantIds,bestOf=1,allowDraw=false,rated=true,startingHealth=[50,50],starterId=null,context=null,notes=''}={}){
 const t=stamp();const m={id:uid(),context,entrantIds:[...entrantIds],bestOf,allowDraw,rated,startingHealth:[...startingHealth],starterId,status:'unplayed',createdAt:t,updatedAt:t,notes,games:[],revisions:[]};validateMatch(m);return m;
}
export function seriesResult(m){let a=0,b=0,d=0;const target=(m.bestOf+1)/2;let complete=false,outcome=null;for(const g of m.games){if(complete)throw Error('Remove games after the series is decided.');if(g.outcome===m.entrantIds[0])a++;else if(g.outcome===m.entrantIds[1])b++;else if(g.outcome==='draw')d++;else throw Error('Select a result for each recorded game.');if(a>=target||b>=target||a+b+d===m.bestOf){complete=true;outcome=a>b?m.entrantIds[0]:b>a?m.entrantIds[1]:'draw';}}return {wins:[a,b],draws:d,complete,outcome,played:a+b+d};}
function validateSnapshot(m){
 check(m&&typeof m==='object'&&typeof m.id==='string'&&m.id.length>0,'Invalid match ID.');
 check(m.context===null||(m.context&&['tournamentId','stageId','roundId','groupId'].every(k=>typeof m.context[k]==='string'&&m.context[k])),'Invalid match context.');
 check(Array.isArray(m.entrantIds)&&m.entrantIds.length===2&&new Set(m.entrantIds).size===2&&m.entrantIds.every(id=>heroById.has(id)),'Select two different characters.');
 check([1,3,5].includes(m.bestOf)&&typeof m.allowDraw==='boolean'&&typeof m.rated==='boolean','Invalid match rules.');
 check(Array.isArray(m.startingHealth)&&m.startingHealth.length===2&&m.startingHealth.every(v=>v===null||(numOK(v)&&v>0)),'Starting health must be positive or unknown.');
 check(m.starterId===null||m.entrantIds.includes(m.starterId),'Invalid starting character.');
 check(dateOK(m.createdAt)&&dateOK(m.updatedAt)&&textOK(m.notes),'Invalid match metadata.');
 check(Array.isArray(m.games)&&m.games.length<=m.bestOf,'Invalid games or too many games.');
 const resultIds=new Set();
 for(const g of m.games){if(g?.bridgeResultId!==undefined){check(!resultIds.has(g.bridgeResultId),'Duplicate imported result ID within match.');resultIds.add(g.bridgeResultId);}check(g?.bridgeResultId===undefined||typeof g.bridgeResultId==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(g.bridgeResultId),'Invalid imported result ID.');check(g&&((m.entrantIds.includes(g.outcome))||(m.allowDraw&&g.outcome==='draw')),'Invalid game result.');check(g.starterId===null||m.entrantIds.includes(g.starterId),'Invalid game starter.');check(dateOK(g.playedAt),'Invalid date played.');for(const k of ['health','cp','ultimates'])check(Array.isArray(g[k])&&g[k].length===2&&g[k].every(numOK),'Enter non-negative whole numbers or leave statistics blank.');check(numOK(g.turns)&&numOK(g.minutes)&&textOK(g.notes),'Invalid optional game statistics.');if(g.telemetry!==undefined)globalThis.DTBridge.validateTelemetry(g.telemetry);if(g.telemetryAchievementPeaks!==undefined){check(g.telemetry!==undefined,'Achievement peaks require base telemetry.');globalThis.DTBridge.validateAchievementPeaks(g.telemetryAchievementPeaks);}if(g.telemetryDetail!==undefined){check(g.telemetry!==undefined,'Detailed telemetry requires base telemetry.');globalThis.DTBridge.validateDetail(g.telemetryDetail);}if(g.telemetryCardRolls!==undefined){check(g.telemetryDetail!==undefined,'Card roll telemetry requires detailed telemetry.');globalThis.DTBridge.validateCardRolls(g.telemetryCardRolls);}if(g.telemetryMechanics!==undefined){check(g.telemetryDetail!==undefined&&g.telemetry!==undefined,'Mechanic telemetry requires detailed telemetry.');globalThis.DTBridge.validateMechanics(g.telemetryMechanics);}if(g.telemetryRemovals!==undefined){check(g.telemetryMechanics!==undefined,'Removal telemetry requires mechanic telemetry.');globalThis.DTBridge.validateRemovals(g.telemetryRemovals);}if(g.telemetryReductions!==undefined){check(g.telemetryMechanics!==undefined,'Reduction telemetry requires mechanic telemetry.');globalThis.DTBridge.validateReductions(g.telemetryReductions);}if(g.telemetryDefenceFrequency!==undefined){check(g.telemetryDefences!==undefined,'Defence frequency requires defence telemetry.');globalThis.DTBridge.validateDefenceFrequency(g.telemetryDefenceFrequency,g.telemetryDefences,m.entrantIds);}if(g.telemetryDefences!==undefined){check(g.telemetryMechanics!==undefined,'Defence telemetry requires mechanic telemetry.');globalThis.DTBridge.validateDefences(g.telemetryDefences,m.entrantIds);}if(g.telemetryForms!==undefined){check(g.telemetryMechanics!==undefined,'Board form telemetry requires mechanic telemetry.');globalThis.DTBridge.validateForms(g.telemetryForms,m.entrantIds);}check(g.telemetryExcluded===undefined||g.telemetry!==undefined&&typeof g.telemetryExcluded==='boolean','Invalid telemetry exclusion.');}
 const r=seriesResult(m);check(['unplayed','inProgress','completed','postponed','cancelled'].includes(m.status),'Invalid match status.');check(r.complete===(m.status==='completed'),'Match status does not agree with game results.');check(m.status!=='unplayed'||!m.games.length,'Unplayed match has recorded games.');check(m.status!=='inProgress'||!r.complete,'Series already completed.');
 return m;
}
export function validateMatch(m){
 validateSnapshot(m);
 check(Array.isArray(m.revisions),'Invalid match revision history.');
 for(const r of m.revisions){
  check(r&&dateOK(r.at)&&typeof r.action==='string'&&r.before&&typeof r.before==='object'&&!Array.isArray(r.before),'Invalid match revision history.');
  const b=r.before;
  check(b.id===m.id&&b.createdAt===m.createdAt&&!Object.hasOwn(b,'revisions'),'Invalid match revision identity.');
  const sameContext=b.context===null?m.context===null:!!b.context&&!!m.context&&Object.keys(b.context).length===Object.keys(m.context).length&&Object.keys(b.context).every(k=>b.context[k]===m.context[k]);
  check(sameContext,'Invalid match revision context.');
  try{validateSnapshot(b);}catch(e){throw Error(`Invalid match revision history: ${e.message}`);}
 }
 return m;
}
export function matchResultIds(match){
 return [match,...match.revisions.map(revision=>revision.before)]
  .flatMap(snapshot=>snapshot.games.map(game=>game.bridgeResultId))
  .filter(id=>id!==undefined);
}
export function reviseMatch(old,patch,action='edit'){
 const {revisions,...before}=old;const m={...structuredClone(old),...structuredClone(patch),id:old.id,context:old.context,createdAt:old.createdAt,updatedAt:stamp(),revisions:[...revisions,{at:stamp(),action,before:structuredClone(before)}]};validateMatch(m);return m;
}
export function withGames(m,games){const r=seriesResult({...m,games});return reviseMatch(m,{games,status:r.complete?'completed':['cancelled','postponed'].includes(m.status)?m.status:games.length?'inProgress':'unplayed'},'results');}
export function rematch(m){return newMatch({entrantIds:m.entrantIds,bestOf:m.bestOf,allowDraw:m.allowDraw,rated:m.rated,startingHealth:m.startingHealth,starterId:null});}
export function randomEntrant(pool,exclude=null,rng=Math.random){const ids=[...new Set(pool)].filter(id=>heroById.has(id)&&id!==exclude);check(ids.length,'No eligible character in the random pool.');return ids[Math.floor(rng()*ids.length)];}
