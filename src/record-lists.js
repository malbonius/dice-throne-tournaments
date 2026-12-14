// Read-only list projections. Filter and order the full collection before
// slicing; a page limit must never change the underlying records.
import {tournamentComplete} from './swiss.js';
import {stageLocked} from './stages.js';
export const RECORD_PAGE_SIZE=10;
export const DEFAULT_TOURNAMENT_FILTER='notArchived';
export const TOURNAMENT_FILTERS=[
 [DEFAULT_TOURNAMENT_FILTER,'All except archived'],
 ['active','Active / awaiting advancement'],['draft','Drafts / stage setup'],
 ['completed','Completed'],['archived','Archived'],['all','All tournaments (including archived)']
];
export function tournamentListStatus(t,matches){
 if(t.status!=='active')return t.status;
 if(t.stages.some(s=>s.configurationPending))return 'draft';
 if(!tournamentComplete(t,matches)||t.stages.some(s=>s.advancePlan&&!stageLocked(t,s)))return 'active';
 return 'completed';
}
export function tournamentRecords(tournaments,matches,filter=DEFAULT_TOURNAMENT_FILTER){
 return tournaments.filter(t=>filter==='all'||(filter===DEFAULT_TOURNAMENT_FILTER?t.status!=='archived':tournamentListStatus(t,matches)===filter))
 .sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
}
export function matchRecords(records,source,filter,search,title){
 const all=records.filter(m=>source==='all'||(source==='standalone'?!m.context:!!m.context));
 const matches=all.filter(m=>(filter==='all'||(filter==='open'?!['completed','cancelled'].includes(m.status):m.status===filter))&&title(m).toLowerCase().includes(search.toLowerCase()))
 .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 return {all,matches};
}
export function recordPage(records,limit=RECORD_PAGE_SIZE){
 const visible=records.slice(0,limit),remaining=records.length-visible.length;
 return {visible,total:records.length,remaining,nextCount:Math.min(RECORD_PAGE_SIZE,remaining)};
}
