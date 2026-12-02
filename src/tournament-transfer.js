// A portable snapshot of one competition, not a full database backup.
import {VERSION,SCHEMA,validateBackup,now} from './domain.js';
const KIND='dice-throne-tournament', FORMAT=1;
const check=(ok,message)=>{if(!ok)throw Error(message);};
const linked=(data,id)=>data.matches.filter(m=>m.context?.tournamentId===id);
const snapshot=(data,id)=>({tournament:data.tournaments.find(t=>t.id===id),matches:linked(data,id)});
// IDs are stable and used by HTML controls and foreign keys. Do not rewrite them.
export function tournamentRecordIds(t){return [t.id,...t.stages.flatMap(s=>[s.id,...s.groups.flatMap(g=>[g.id,...g.rounds.map(r=>r.id)])])];}
function same(a,b){ // Compare semantic JSON, not property order or match array order.
 const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
 const normalize=x=>({...x,matches:[...x.matches].sort((a,b)=>a.id.localeCompare(b.id))});
 return JSON.stringify(canonical(normalize(a)))===JSON.stringify(canonical(normalize(b)));
}
export function readTournamentTransfer(raw){
 check(raw&&raw.kind===KIND&&raw.formatVersion===FORMAT,'Not a supported individual tournament file. Use Restore backup for full backups.');
 check(raw.schemaVersion===SCHEMA,'Unsupported tournament data schema. Update the app or export again using a compatible version.');
 check(raw.tournament&&Array.isArray(raw.matches),'Invalid tournament file.');
 const {tournament,matches}=structuredClone(raw);
 check(matches.every(m=>m?.context?.tournamentId===tournament.id),'The file contains unrelated or standalone matches.');
 validateBackup({schemaVersion:SCHEMA,appVersion:VERSION,tournaments:[tournament],matches,templates:[]});
 const ids=[...tournamentRecordIds(tournament),...matches.map(m=>m.id)];
 check(ids.every(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]+$/.test(id))&&new Set(ids).size===ids.length,'Invalid or duplicate record IDs in tournament file.');
 check(Number.isFinite(Date.parse(tournament.createdAt))&&Number.isFinite(Date.parse(tournament.updatedAt)),'Invalid tournament dates.');
 return {tournament,matches};
}
export function exportTournament(data,id){
 const {tournament,matches}=snapshot(data,id);check(tournament,'Choose a tournament to export.');
 const file={kind:KIND,formatVersion:FORMAT,schemaVersion:SCHEMA,appVersion:VERSION,exportedAt:now(),tournament,matches};
 readTournamentTransfer(file);return structuredClone(file);
}
export function inspectTournamentImport(data,raw){
 const incoming=readTournamentTransfer(raw),id=incoming.tournament.id,local=snapshot(data,id);
 const otherIds=new Set([...data.tournaments.filter(t=>t.id!==id).flatMap(tournamentRecordIds),...data.matches.filter(m=>m.context?.tournamentId!==id).map(m=>m.id)]);
 check([...tournamentRecordIds(incoming.tournament),...incoming.matches.map(m=>m.id)].every(x=>!otherIds.has(x)),'Record ID conflicts with unrelated local data. Nothing was imported.');
 const conflict=Boolean(local.tournament),identical=conflict&&same(local,incoming);
 return {incoming,local:conflict?structuredClone(local):null,conflict,identical};
}
export function importTournament(data,raw,{replace=false,expectedLocal=null}={}){
 const p=inspectTournamentImport(data,raw);if(p.identical)return 'unchanged';
 if(p.conflict){check(replace,'This tournament already exists. Explicit replacement is required.');check(expectedLocal&&same(p.local,expectedLocal),'Local tournament changed since preview. Import again to review.');}
 else check(!replace,'The local tournament no longer exists. Import again to review.');
 const id=p.incoming.tournament.id;
 const tournaments=p.conflict?data.tournaments.map(t=>t.id===id?p.incoming.tournament:t):[...data.tournaments,p.incoming.tournament];
 const matches=[...data.matches.filter(m=>m.context?.tournamentId!==id),...p.incoming.matches];
 // Validate the entire prospective database before touching the supplied state.
 validateBackup({...data,tournaments,matches,templates:[...data.templates]});
 data.tournaments=tournaments;data.matches=matches;return p.conflict?'replaced':'added';
}
export function transferSummary(t,matches){return `${t.name||'Untitled tournament'} · ${t.entrantIds.length} characters · ${t.stages.length} stage(s) · ${matches.length} match(es), ${matches.filter(m=>m.status==='completed').length} completed · updated ${new Date(t.updatedAt).toLocaleString('en-GB')}`;}
