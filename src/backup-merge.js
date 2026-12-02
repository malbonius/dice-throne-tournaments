import {validateBackup} from './domain.js';
import {matchResultIds} from './matches.js';
import {stageLocked} from './stages.js';
import {tournamentComplete} from './swiss.js';
import {tournamentRecordIds} from './tournament-transfer.js';

export function prepareBackupMerge(current, raw, {includeCompleted = false} = {}) {
 const incoming = validateBackup(structuredClone(raw));
 const merged = {...current, tournaments:[...current.tournaments], matches:[...current.matches]};
 const report = {
  standaloneMatches:0, tournaments:0, tournamentMatches:0,
  existing:0, conflicts:0, unfinished:0, excludedCompleted:0, templates:incoming.templates.length
 };
 const existingMatches = new Set(current.matches.map(match=>match.id));
 const existingTournaments = new Set(current.tournaments.map(tournament=>tournament.id));
 const recordIds = new Set([...current.tournaments.flatMap(tournamentRecordIds), ...existingMatches]);
 const receipts = new Map((current.bridgeReceipts??[]).map(receipt=>[receipt.resultId,receipt]));
 const resultOwners = new Map([...receipts.values()].map(receipt=>[receipt.resultId,receipt.matchId]));
 for (const match of current.matches) {
  for (const id of matchResultIds(match)) resultOwners.set(id,match.id);
 }

 const tournamentMatches = new Map();
 const incomingReceipts = new Map();
 for (const receipt of incoming.bridgeReceipts??[]) {
  const entries = incomingReceipts.get(receipt.matchId)??[];
  entries.push(receipt);
  incomingReceipts.set(receipt.matchId,entries);
 }

 function resultConflict(match) {
  const ownedByOtherMatch = id=>resultOwners.has(id)&&resultOwners.get(id)!==match.id;
  return matchResultIds(match).some(ownedByOtherMatch) || (incomingReceipts.get(match.id)??[]).some(receipt=>{
   const prior = receipts.get(receipt.resultId);
   return ownedByOtherMatch(receipt.resultId) || (prior && JSON.stringify(prior.result)!==JSON.stringify(receipt.result));
  });
 }

 function addRecords(matches, otherIds = []) {
  const ids = [...otherIds,...matches.map(match=>match.id)];
  if (new Set(ids).size!==ids.length || ids.some(id=>recordIds.has(id)) || matches.some(resultConflict)) {
   report.conflicts++;
   return false;
  }
  for (const id of ids) recordIds.add(id);
  for (const match of matches) {
   merged.matches.push(match);
   for (const receipt of incomingReceipts.get(match.id)??[]) {
    if (!receipts.has(receipt.resultId)) receipts.set(receipt.resultId,receipt);
   }
  }
  return true;
 }

 for (const match of incoming.matches) {
  if (match.context) {
   const id = match.context.tournamentId;
   const fixtures = tournamentMatches.get(id)??[];
   fixtures.push(match);
   tournamentMatches.set(id,fixtures);
  } else if (existingMatches.has(match.id)) report.existing++;
  else if (addRecords([match])) report.standaloneMatches++;
 }

 for (const tournament of incoming.tournaments) {
  const fixtures = tournamentMatches.get(tournament.id)??[];
  const complete = tournament.status!=='draft' && tournamentComplete(tournament,fixtures) &&
   !tournament.stages.some(stage=>stage.advancePlan&&!stageLocked(tournament,stage));
  if (!complete) report.unfinished++;
  else if (!includeCompleted) report.excludedCompleted++;
  else if (existingTournaments.has(tournament.id)) report.existing++;
  else if (addRecords(fixtures,tournamentRecordIds(tournament))) {
   merged.tournaments.push(tournament);
   report.tournaments++;
   report.tournamentMatches+=fixtures.length;
  }
 }

 if (receipts.size) merged.bridgeReceipts=[...receipts.values()];
 validateBackup(merged);
 return {merged,report};
}
