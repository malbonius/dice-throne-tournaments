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
