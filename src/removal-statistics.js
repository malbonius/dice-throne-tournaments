// Separate coverage and actor/holder lenses for reason-specific token accounting.
// A physical token loss appears once in the holder lens. Deliberate actor
// credit and transfer receipt are separate views, not additional token losses.
import './integration.js';
import {statusDirection,statusKey} from './status-statistics.js';
const bridge=globalThis.DTBridge;
export const removalMetrics=['Spent','Natural resolution','Natural expiry','Removed by self','Removed by opponent','Own tokens removed','Opponent tokens removed','Transferred out','Transferred in','Own tokens transferred','Opponent tokens transferred','Transfer receipt unconfirmed','Own token transfers unconfirmed','Opponent token transfers unconfirmed','Unclassified decrease','Infliction cancelled','Converted'];
export const removalResult=(stats,result)=>stats.byResult[result]??stats;
export const decodeRemovals=m=>bridge.decodeRemovals(m);
const empty=()=>({games:0,turns:0,rows:new Map(),sourceRows:new Map()});
export function newRemovalStats(){return {...empty(),byResult:{wins:empty(),losses:empty(),draws:empty()}};}
function collect(out,d,seat,turns,hero){
 out.games++;out.turns+=turns;
 const seen=new Set(),seenSources=new Set();
 function add(map,seen,key,direction,name,metric,amount,count,detail){
  const r=map.get(key)??{direction,name,games:0,totals:{},events:{},breakdown:new Map()};
  r.totals[metric]=(r.totals[metric]??0)+amount;r.events[metric]=(r.events[metric]??0)+count;
  if(!seen.has(key)){seen.add(key);r.games++;}
  const k=JSON.stringify([metric,detail]),row=r.breakdown.get(k)??[0,0];row[0]+=amount;row[1]+=count;r.breakdown.set(k,row);
  map.set(key,r);
 }
 for(const [holder,actor,reason,t,s,amount,count] of d.rows){
  const token=d.names[t],rawSource=d.names[s],why=bridge.removalReasons[reason];
  // Pre-fix queued transfers sometimes logged a proven card-caused loss
  // before the recipient's deferred gain. Preserve that source and actor,
  // but never fabricate a successful receipt from aggregate statistics.
  const unconfirmed=why==='Unclassified decrease'&&actor<2&&rawSource.endsWith(' (not received)');
  const source=unconfirmed?rawSource.slice(0,-' (not received)'.length):rawSource;
  if(holder===seat){
   const metric=why==='Deliberate removal'?(actor===seat?'Removed by self':'Removed by opponent'):why==='Transferred'?'Transferred out':unconfirmed?'Transfer receipt unconfirmed':why;
   // Use native/adverse holder classification, NOT the original grant origin.
   const direction=statusDirection(hero,token,'Observed decrease');
   add(out.rows,seen,statusKey(direction,token),direction,token,metric,amount,count,(why==='Transferred'||unconfirmed)?source+(actor===holder?' (by self)':' (by opponent)'):source);
  }
  if(why==='Transferred'&&holder===1-seat){
   const direction=statusDirection(hero,token,'Observed increase');
   add(out.rows,seen,statusKey(direction,token),direction,token,'Transferred in',amount,count,source);
  }
  if((['Deliberate removal','Transferred'].includes(why)||unconfirmed)&&actor===seat){
   const metric=unconfirmed?(holder===seat?'Own token transfers unconfirmed':'Opponent token transfers unconfirmed'):why==='Transferred'?(holder===seat?'Own tokens transferred':'Opponent tokens transferred'):(holder===seat?'Own tokens removed':'Opponent tokens removed');
   add(out.rows,seen,statusKey('removed',token),'removed',token,metric,amount,count,source);
   add(out.sourceRows,seenSources,statusKey('removed-source',source),'removed-source',source,metric,amount,count,token);
  }
 }
}
export function accumulateRemovalStats(out,d,seat,turns,result,hero){collect(out,d,seat,turns,hero);collect(out.byResult[result],d,seat,turns,hero);}
