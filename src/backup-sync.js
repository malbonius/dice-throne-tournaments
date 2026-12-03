import {prepareRestore} from './domain.js';
import {matchResultIds} from './matches.js';
import {sameRecords} from './storage.js';

export function hasNewRecordedGame(previous, next) {
 const counts = new Map(previous.matches.map(match => [match.id, match.games.length]));
 return next.matches.some(match => match.games.length > (counts.get(match.id) ?? 0));
}

// Each upload is a full copy. Parent IDs record which copies it supersedes.
// Simultaneous uploads remain visible as separate heads until resolved.
export function driveHeads(revisions) {
 const parents = new Set(revisions.flatMap(revision => revision.parents));
 const heads = revisions.filter(revision => !parents.has(revision.id));
 if (revisions.length && !heads.length) throw Error('The Drive backup history is invalid.');
 return heads;
}

export const syncBackupLimit = 10;

export function supersededDriveBackups(revisions, limit = syncBackupLimit) {
 const newest = [...revisions].sort((a,b) => b.at.localeCompare(a.at));
 const byId = new Map(newest.map(revision => [revision.id, revision]));
 const current = driveHeads(newest);
 const keep = new Set(current.map(revision => revision.id));
 const eligible = new Set(current.flatMap(revision => revision.parents));
 // Keep parents only when they have a retained child, so trimming never
 // makes an old version look like a new, unresolved copy.
 while (keep.size < limit) {
  const next = newest.find(revision => eligible.has(revision.id) && !keep.has(revision.id));
  if (!next) break;
  keep.add(next.id);
  for (const parent of next.parents) eligible.add(parent);
 }
 const discard = newest.filter(revision => !keep.has(revision.id)).reverse();
 const unremovedParents = new Map();
 const children = new Map();
 for (const revision of discard) {
  const parents = revision.parents.filter(id => byId.has(id) && !keep.has(id));
  unremovedParents.set(revision.id, parents.length);
  for (const parent of parents) {
   if (!children.has(parent)) children.set(parent, []);
   children.get(parent).push(revision);
  }
 }
 const ordered = discard.filter(revision => unremovedParents.get(revision.id) === 0);
 for (const revision of ordered) {
  for (const child of children.get(revision.id) ?? []) {
   const left = unremovedParents.get(child.id) - 1;
   unremovedParents.set(child.id, left);
   if (!left) ordered.push(child);
  }
 }
 if (ordered.length !== discard.length) throw Error('The Drive backup history is invalid.');
 return ordered;
}

export function syncPlan(local, base, heads) {
 if (!heads.length) return local ? 'upload' : 'empty';
 if (local && heads.every(head => sameRecords(local, head.data))) {
  return heads.length === 1 ? 'current' : 'upload';
 }
 if (heads.length > 1) return 'conflict';
 const [head] = heads;
 if (!local) return 'download';
 if (base?.id === head.id) return 'upload';
 if (base && sameRecords(local, base.data)) return 'download';
 return 'conflict';
}

export function prepareDriveRestore(local, winner) {
 const winningReceipts = new Set((winner.bridgeReceipts ?? []).map(receipt => receipt.resultId));
 const winningMatches = new Map(winner.matches.flatMap(match =>
  matchResultIds(match).map(id => [id, match.id])));
 // The chosen copy owns any overlapping imported results. Unrelated receipts
 // still prevent replay, including for matches that were deleted locally.
 const bridgeReceipts = (local?.bridgeReceipts ?? []).filter(({resultId, matchId}) =>
  !winningReceipts.has(resultId) && (!winningMatches.has(resultId) || winningMatches.get(resultId) === matchId));
 return prepareRestore({bridgeReceipts}, winner);
}
