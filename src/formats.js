// Fixed-format scheduling. All played fixtures use the shared match model.
import {newMatch,seriesResult} from './matches.js';
export const FORMATS={swiss:'Swiss',roundRobin:'Round-robin',knockout:'Single elimination'};
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
export const formatRounds=(format,n)=>n<2?1:format==='roundRobin'?n-1+n%2:format==='knockout'?Math.ceil(Math.log2(n)):Math.ceil(Math.log2(n));
export function syncFormat(s){if(s.format==='swiss'){delete s.rules.format;return;}s.rules.format=s.format;s.rules.crossGroup=false;s.rules.repeat='prohibit';if(s.format==='knockout')s.rules.allowDraw=false;for(const g of s.groups)g.roundCount=formatRounds(s.format,g.entrantIds.length);}
export function setFormat(s,format){fail(Object.hasOwn(FORMATS,format)&&!s.groups.some(g=>g.rounds.length),'Invalid format change.');s.format=format;syncFormat(s);if(format==='swiss')for(const g of s.groups)g.roundCount=formatRounds(format,g.entrantIds.length);}
// A new knockout stage has one internal bracket, never separate qualifying pools.
export function singleBracket(s,ids){return s.groups.length===1&&s.groups[0].entrantIds.length===ids.length&&ids.every(id=>s.groups[0].entrantIds.includes(id));}
export function configureBracket(s,ids){
 fail(s.format==='knockout'&&!s.groups.some(g=>g.rounds.length),'Cannot change a bracket with fixtures.');
 const ordered=[...new Set([...s.groups.flatMap(g=>g.entrantIds),...ids])].filter(id=>ids.includes(id));
 const g=s.groups.length===1?s.groups[0]:{id:crypto.randomUUID(),rounds:[]};
 g.name='Bracket';g.entrantIds=ordered;s.groups=[g];syncFormat(s);return g;
}
export function robinRound(ids,index){let a=[...ids];if(a.length%2)a.push(null);for(let i=0;i<index;i++)a=[a[0],a.at(-1),...a.slice(1,-1)];const pairs=[];let byeId=null;for(let i=0;i<a.length/2;i++){const p=[a[i],a[a.length-1-i]];if(p.includes(null))byeId=p.find(Boolean);else pairs.push(p);}return {pairs,byeId};}
export function bracketSeedSlots(count){
 let order=[1,2];
 while(order.length<count){const size=order.length*2;order=order.flatMap(seed=>[seed,size+1-seed]);}
 return order;
}
const bracket=ids=>bracketSeedSlots(ids.length).map(seed=>ids[seed-1]??null);
// Read-only bracket projection: null is an empty seed; undefined is an unresolved feeder.
export function bracketProgress(g,matches){
 let slots=bracket(g.entrantIds),rounds=[];const map=new Map(matches.map(m=>[m.id,m]));
 for(let i=0;i<g.roundCount;i++){
  const r=g.rounds[i],fixtures=(r?.matchIds??[]).map(id=>map.get(id)),nodes=[],next=[];
  for(let j=0;j<slots.length;j+=2){
   const pair=slots.slice(j,j+2),[a,b]=pair;
   const automatic=i===0&&pair.includes(null),match=a&&b?fixtures.find(m=>m?.entrantIds.includes(a)&&m.entrantIds.includes(b)):null;
   const res=match?seriesResult(match):null,winner=automatic?(a||b):res?.complete?res.outcome:undefined;
   nodes.push({pair,automatic,match,winner});next.push(winner);
  }
  rounds.push(nodes);slots=next;
 }
 return {rounds,champion:slots[0]};
}
function pairSlots(slots){const pairs=[],advanceIds=[];for(let i=0;i<slots.length;i+=2){const p=slots.slice(i,i+2);if(p.every(Boolean))pairs.push(p);else if(p.some(Boolean))advanceIds.push(p.find(Boolean));}return {pairs,advanceIds,byeId:null};}
function nextSlots(slots,round,map){const result=[];for(let i=0;i<slots.length;i+=2){const [a,b]=slots.slice(i,i+2);if(!a||!b){result.push(a||b);continue;}const m=round.matchIds.map(id=>map.get(id)).find(m=>m?.entrantIds.includes(a)&&m.entrantIds.includes(b));fail(m?.status==='completed','Finish outstanding knockout matches first.');const winner=seriesResult(m).outcome;fail(winner===a||winner===b,'Knockout requires a decisive result.');result.push(winner);}return result;}
export function fixedProposal(g,format,matches){const index=g.rounds.length;fail(index<g.roundCount,'All rounds have been generated.');const map=new Map(matches.map(m=>[m.id,m]));fail(g.rounds.every(r=>r.matchIds.every(id=>map.get(id)?.status==='completed')),'Finish outstanding fixtures first.');if(format==='roundRobin')return {number:index+1,...robinRound(g.entrantIds,index)};let slots=bracket(g.entrantIds);for(const r of g.rounds)slots=nextSlots(slots,r,map);return {number:index+1,...pairSlots(slots)};}
export function commitFixed(t,g,proposal,matches){const s=t.stages[0];fail(t.status==='active'&&s.groups.includes(g)&&s.format!=='swiss','Stage is not active.');const expected=fixedProposal(g,s.format,matches);fail(JSON.stringify(expected)===JSON.stringify(proposal),'Schedule changed; generate a new preview.');const round={id:crypto.randomUUID(),number:proposal.number,byeId:proposal.byeId,matchIds:[],createdAt:new Date().toISOString(),...(s.format==='knockout'?{advanceIds:proposal.advanceIds}: {})};const fixtures=proposal.pairs.map(entrantIds=>newMatch({entrantIds,bestOf:s.rules.bestOf,allowDraw:s.rules.allowDraw,rated:s.rules.rated??true,context:{tournamentId:t.id,stageId:s.id,groupId:g.id,roundId:round.id}}));round.matchIds=fixtures.map(m=>m.id);g.rounds.push(round);matches.push(...fixtures);s.status='active';t.updatedAt=round.createdAt;return round;}
// Opening-round redraw changes the bracket seeds, not its format or entrant membership.
export function canRedrawOpening(t,g,matches){const s=t.stages[0];return Boolean(t.status==='active'&&s.format==='knockout'&&g&&s.groups.includes(g)&&g.entrantIds.length>2&&g.rounds.length<=1&&(!g.rounds.length||g.rounds[0].matchIds.every(id=>{const m=matches.find(x=>x.id===id);return m?.status==='unplayed'&&!m.games.length&&!m.revisions.length;})));}
export function redrawOpening(t,g,matches,rng=Math.random){
 fail(canRedrawOpening(t,g,matches),'Only an untouched opening knockout round can be redrawn.');
 const old=g.rounds[0],ids=[...g.entrantIds],signature=a=>{const p=pairSlots(bracket(a));return JSON.stringify([p.pairs.map(pair=>[...pair].sort().join('|')).sort(),[...p.advanceIds].sort()]);},before=signature(ids);
 let next=[...ids];for(let i=next.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[next[i],next[j]]=[next[j],next[i]];}
 // Avoid a redraw which merely swaps the two sides of the same fixtures.
 if(signature(next)===before){outer:for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){next=[...ids];[next[i],next[j]]=[next[j],next[i]];if(signature(next)!==before)break outer;}}
 g.entrantIds=next;
 if(old){for(let i=matches.length-1;i>=0;i--)if(old.matchIds.includes(matches[i].id))matches.splice(i,1);g.rounds=[];commitFixed(t,g,fixedProposal(g,'knockout',matches),matches);}else t.updatedAt=new Date().toISOString();
 return g;
}
export function knockoutRanks(g,matches){const map=new Map(matches.map(m=>[m.id,m])),ranks=new Map(g.entrantIds.map(id=>[id,1]));let slots=bracket(g.entrantIds);for(const r of g.rounds){for(const id of r.matchIds){const m=map.get(id);if(m?.status==='completed'){const winner=seriesResult(m).outcome;const loser=m.entrantIds.find(h=>h!==winner);ranks.set(loser,slots.length/2+1);}}if(!r.matchIds.every(id=>map.get(id)?.status==='completed'))break;slots=nextSlots(slots,r,map);}return ranks;}
export function validateFixedFixtures(t,map,referenced,roundIds){const s=t.stages[0];fail(!s.rules.crossGroup&&s.rules.format===s.format&&s.rules.repeat==='prohibit'&&(s.format!=='knockout'||!s.rules.allowDraw),'Invalid fixed-format rules.');for(const g of s.groups){fail(g.roundCount===formatRounds(s.format,g.entrantIds.length)&&g.rounds.length<=g.roundCount,'Invalid fixed-format round count.');const previous={...g,rounds:[]};for(const r of g.rounds){const p=fixedProposal(previous,s.format,[...map.values()]);fail(t.status!=='draft'&&s.status==='active'&&r.number===p.number&&typeof r.id==='string'&&r.id&&!roundIds.has(r.id)&&Number.isFinite(Date.parse(r.createdAt))&&Array.isArray(r.matchIds)&&r.matchIds.length===p.pairs.length&&r.byeId===p.byeId&&JSON.stringify(r.advanceIds??[])===JSON.stringify(p.advanceIds??[]),'Invalid scheduled round.');roundIds.add(r.id);for(const [i,id] of r.matchIds.entries()){const m=map.get(id),c=m?.context;fail(c&&c.tournamentId===t.id&&c.stageId===s.id&&c.groupId===g.id&&c.roundId===r.id&&!c.crossGroupId&&!c.crossRoundId&&!referenced.has(id)&&JSON.stringify(m.entrantIds)===JSON.stringify(p.pairs[i])&&m.bestOf===s.rules.bestOf&&m.allowDraw===s.rules.allowDraw&&m.rated===(s.rules.rated??true)&&m.status!=='cancelled','Invalid scheduled fixture.');referenced.add(id);}previous.rounds.push(r);}}fail(s.status===(s.groups.some(g=>g.rounds.length)?'active':'draft'),'Invalid stage status.');}
