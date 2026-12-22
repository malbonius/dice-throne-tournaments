import './integration.js';
import {newMatch,withGames} from './matches.js';
import {fixtureEditable} from './swiss.js';
const b=globalThis.DTBridge;
// Receipts are committed in the same database transaction as the match.
export function inspectResult(data,storage,r,{rated=false}={}) {
 b.validate(r,'result');
 const prior=(data.bridgeReceipts??[]).find(x=>x.resultId===r.resultId);
 if(prior){if(JSON.stringify(prior.result)!==JSON.stringify(r))throw Error('Result ID conflicts with an already processed result.');return {duplicate:true,matchId:prior.matchId};}
 // Individual tournament imports retain the ID on the game, including revisions.
 const existing=data.matches.find(m=>[m,...(Array.isArray(m.revisions)?m.revisions.map(x=>x?.before):[])].some(x=>Array.isArray(x?.games)&&x.games.some(g=>g?.bridgeResultId===r.resultId)));
 if(existing)return {duplicate:true,matchId:existing.id};
 // Reject impossible new results without invalidating previously stored v1 receipts.
 if(r.outcome!=='draw'&&r.health.every(h=>h===0))throw Error('Both characters have zero health. The result must be a draw.');
 if(r.link){
  const m=data.matches.find(x=>x.id===r.link.matchId);
  b.verifyReturn(storage,b.returnTicket(r.link),m);
  const stored=JSON.parse(storage.getItem(`dt-tournament-bridge-v1:${r.link.ticketId}`));
  if(JSON.stringify(stored)!==JSON.stringify(r.link))throw Error('Result does not match the original launch ticket.');
  if(!r.link.matchUpdatedAt||r.link.matchUpdatedAt!==m.updatedAt||r.link.revisionCount!==m.revisions.length||m.games.length!==r.link.gameIndex)throw Error('This fixture changed after launch. Review it and record manually if appropriate.');
  const reason=b.eligibility(m,fixtureEditable(data.tournaments,m));if(reason)throw Error(reason);
  if(r.outcome==='draw'&&!m.allowDraw)throw Error('Draws are not permitted for this fixture. Replay the game or review manually; no points have been awarded.');
  if(r.testUsed&&m.rated)throw Error('Test-mode games cannot be imported into rated fixtures. Review manually or discard the pending result.');
  return {duplicate:false,matchId:m.id,match:m};
 }
 if(r.testUsed&&rated)throw Error('Test-mode games may only be imported as casual matches.');
 return {duplicate:false,matchId:null,match:null};
}
export function commitResult(data,storage,r,options={}){
 const p=inspectResult(data,storage,r,options);if(p.duplicate)return p;
 const m=p.match??newMatch({entrantIds:r.heroes,allowDraw:r.outcome==='draw',rated:!!options.rated,starterId:r.starterId,startingHealth:r.startingHealth??[50,50]});
 const game={outcome:r.outcome,starterId:r.starterId,playedAt:r.playedAt,health:[...r.health],cp:[...r.cp],turns:r.turns,minutes:r.minutes??null,ultimates:r.ultimates?[...r.ultimates]:[null,null],bridgeResultId:r.resultId,...(r.telemetry?{telemetry:structuredClone(r.telemetry)}:{}),...(r.telemetryAchievementPeaks?{telemetryAchievementPeaks:structuredClone(r.telemetryAchievementPeaks)}:{}),...(r.telemetryDetail?{telemetryDetail:structuredClone(r.telemetryDetail)}:{}),...(r.telemetryCardRolls?{telemetryCardRolls:structuredClone(r.telemetryCardRolls)}:{}),...(r.telemetryMechanics?{telemetryMechanics:structuredClone(r.telemetryMechanics)}:{}),...(r.telemetryRemovals?{telemetryRemovals:structuredClone(r.telemetryRemovals)}:{}),...(r.telemetryReductions?{telemetryReductions:structuredClone(r.telemetryReductions)}:{}),...(r.telemetryDefences?{telemetryDefences:structuredClone(r.telemetryDefences)}:{}),...(r.telemetryDefenceFrequency?{telemetryDefenceFrequency:structuredClone(r.telemetryDefenceFrequency)}:{}),...(r.telemetryForms?{telemetryForms:structuredClone(r.telemetryForms)}:{}),notes:`Imported from Dice Throne Offline ${r.gameVersion}. Promos: ${r.promo?'on':'off'}. Test mode: ${r.testUsed?'used':'not used'}.`};
 const updated=withGames(m,[...m.games,game]);if(p.match)data.matches[data.matches.indexOf(m)]=updated;else data.matches.push(updated);
 if(m.context)data.tournaments.find(t=>t.id===m.context.tournamentId).updatedAt=new Date().toISOString();
 (data.bridgeReceipts??=[]).push({resultId:r.resultId,matchId:m.id,result:structuredClone(r)});
 return {duplicate:false,matchId:m.id};
}
