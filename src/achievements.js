import {adverseStatuses} from './status-statistics.js';

const streaks=[
 ['wins','Longest winning streak',result=>result==='wins'],
 ['losses','Longest losing streak',result=>result==='losses'],
 ['unbeaten','Longest run without a loss',result=>result!=='losses'],
 ['winless','Longest run without a win',result=>result!=='wins'],
 ['draws','Longest drawing streak',result=>result==='draws']
];

export const achievementColumns=[
 [
  ['streaks','Streaks',streaks.map(([id,label])=>[id,label,'matches'])],
  ['combat','Combat and resources',[
   ['turnDamage','Most damage in one turn','damage'],['prevention','Most damage prevented at once','damage'],
   ['returned','Most damage returned at once','damage'],
   ['turnHealing','Most Health healed in one turn','HP'],['healing','Most Health healed in a match','HP'],
   ['drawn','Most cards drawn in a match','cards'],
   ['cpGained','Most CP gained in a match','CP']
  ]]
 ],
 [
  ['results','Results and pace',[
   ['winningHealth','Highest winning Health','HP'],['losingHealth','Highest opponent Health in a loss','HP'],
   ['fastestWin','Fewest turns to win','turns'],
   ['fastestLoss','Fewest turns to lose','turns'],
   ['longestMatch','Most turns in a match','turns'],['shortestMatch','Fewest turns in a match','turns']
  ]],
  ['matchups','Match-ups',[
   ['bestOpponent','Best record against an opponent','wins'],['worstOpponent','Worst record against an opponent','losses']
  ]],
  ['statuses','Tokens and effects',[
   ['tokensInflicted','Most tokens or effects inflicted on an opponent in a match','tokens or effects'],
   ['tokensGained','Most tokens or effects gained on self in a match','tokens or effects']
  ]]
 ]
];

// Each decisive game supplies both perspectives on Health and pace.
// Head-to-head wins also mirror the other character's losses.
const profileOnlyAchievements=new Set(['losingHealth','fastestLoss','worstOpponent']);
const matchPaceAchievements=new Set(['longestMatch','shortestMatch']);
const minimumAchievements=new Set(['fastestWin','fastestLoss','shortestMatch']);

function addStreakRecords(row,offer){
 for(const [key,,continues] of streaks){
  let start=0;
  row.recent.forEach((match,index)=>{
   if(!continues(match.result)){start=index+1;return;}
   const next=row.recent[index+1];
   if(!next||!continues(next.result))offer(key,index-start+1,{
    heroId:row.id,date:match.date,startDate:row.recent[start].date
   });
  });
 }
}

function addOpponentRecords(row,offer){
 const differences=new Map();
 for(const {opponentId,margin} of row.gameSamples){
  if(!Number.isFinite(margin))continue;
  const total=differences.get(opponentId)??{sum:0,count:0};
  total.sum+=margin;
  total.count++;
  differences.set(opponentId,total);
 }
 for(const [opponentId,record] of row.byOpponent){
  const total=differences.get(opponentId);
  const differential=total?total.sum/total.count:null;
  const context={heroId:row.id,opponentId,record,differential};
  if(record.wins)offer('bestOpponent',record.wins,context,differential??-Infinity);
  if(record.losses)offer('worstOpponent',record.losses,context,differential===null?-Infinity:-differential);
 }
}

const positiveTurns=n=>Number.isSafeInteger(n)&&n>0;
const dateOf=game=>Date.parse(game.playedAt);
const matchTotalKeys=['drawn','cpGained','healing','tokensInflicted','tokensGained'];

function mechanicAchievementTotals(game){
 const {decodeMechanics,decodeRemovals,mechanicCategories,mechanicMetrics,removalReasons}=globalThis.DTBridge;
 const {names,rows}=decodeMechanics(game.telemetryMechanics);
 const healing=[0,0],statuses=[new Map(),new Map()];
 function status(seat,name){
  const map=statuses[seat];
  if(!map.has(name))map.set(name,{grants:0,increases:0,inflicted:0,cancelled:0});
  return map.get(name);
 }
 for(const [seat,category,index,metric,amount] of rows){
  const kind=mechanicCategories[category],measure=mechanicMetrics[metric],name=names[index];
  if(measure==='Health restored'&&kind!=='Health transfer'&&name!=='Resurrect')healing[seat]+=amount;
  if(kind!=='Status effect')continue;
  if(measure==='Inflicted (known grant)')status(seat,name).inflicted+=amount;
  if(measure==='Shared grants')status(seat,name).grants+=amount;
  if(measure==='Observed increase')status(seat,name).increases+=amount;
 }
 if(game.telemetryRemovals){
  const removals=decodeRemovals(game.telemetryRemovals);
  for(const [holder,,reason,name,,amount] of removals.rows)
   if(removalReasons[reason]==='Infliction cancelled')status(holder,removals.names[name]).cancelled+=amount;
 }
 return statuses.map((map,seat)=>{
  let tokensInflicted=0,tokensGained=0;
  for(const [name,{grants,increases,inflicted}] of map){
   tokensInflicted+=Math.max(0,inflicted-(statuses[1-seat].get(name)?.cancelled??0));
   // The two measurements can describe the same placement.
   if(!adverseStatuses.has(name))tokensGained+=Math.max(0,Math.max(grants,increases)-(statuses[1-seat].get(name)?.inflicted??0));
  }
  return {healing:healing[seat],tokensInflicted,tokensGained};
 });
}

function gameAchievementTotals(game){
 if(game.telemetryExcluded)return [{},{}];
 const mechanics=game.telemetryMechanics?mechanicAchievementTotals(game):null;
 return [0,1].map(seat=>{
  const telemetry=game.telemetry?.players[seat];
  const peaks=game.telemetryAchievementPeaks?.players[seat];
  return {...mechanics?.[seat],healing:peaks?.healing??mechanics?.[seat].healing,
   drawn:telemetry?.drawn,cpGained:telemetry?.cpGained};
 });
}

export function calculateAchievements(stats,heroId){
 const records=new Map();
 const offer=(key,value,context,tieBreak=0)=>{
  if(!Number.isFinite(value)||(!heroId&&profileOnlyAchievements.has(key)))return;
  const score=minimumAchievements.has(key)?-value:value;
  let record=records.get(key);
  if(record&&(score<record.score||score===record.score&&tieBreak<record.tieBreak))return;
  if(!record||score>record.score||tieBreak>record.tieBreak){
   record={value,score,tieBreak,holders:new Map()};
   records.set(key,record);
  }
  const matchup=key==='bestOpponent'||key==='worstOpponent';
  const holder=matchPaceAchievements.has(key)?context.matchId:
   matchup?`${context.heroId}:${context.opponentId}`:context.heroId;
  const previous=record.holders.get(holder);
  // Keep the latest source when the same character sets the record again.
  const order=previous&&(context.date-previous.date||
   (context.matchId??'').localeCompare(previous.matchId??'')||(context.gameNumber??0)-(previous.gameNumber??0));
  if(!previous||order>0)record.holders.set(holder,context);
 };
 for(const row of stats.rows.values()){
  if(heroId&&row.id!==heroId)continue;
  addStreakRecords(row,offer);
  addOpponentRecords(row,offer);
 }
 for(const match of stats.selected){
  if(heroId&&!match.entrantIds.includes(heroId))continue;
  const date=Math.max(...match.games.map(dateOf));
  if(match.games.every(game=>positiveTurns(game.turns))){
   const [first,second]=match.entrantIds;
   const context={heroId:heroId??first,opponentId:heroId===second?first:second,matchId:match.id,date};
   const turns=match.games.reduce((sum,game)=>sum+game.turns,0);
   offer('longestMatch',turns,context);
   offer('shortestMatch',turns,context);
  }
  const gameTotals=match.games.map(gameAchievementTotals);
  for(const [seat,id] of match.entrantIds.entries()){
   if(heroId&&id!==heroId)continue;
   const context={heroId:id,opponentId:match.entrantIds[1-seat],matchId:match.id,date};
   for(const key of matchTotalKeys){
    const amounts=gameTotals.map(totals=>totals[seat][key]);
    if(amounts.every(Number.isFinite)){
     const total=amounts.reduce((sum,amount)=>sum+amount,0);
     if(total>0)offer(key,total,context);
    }
   }
   for(const [index,game] of match.games.entries()){
    const item={...context,date:dateOf(game),gameNumber:match.games.length>1?index+1:null};
    const health=game.health[seat],opponentHealth=game.health[1-seat];
    if(game.outcome!=='draw'){
     const won=game.outcome===id;
     offer(won?'winningHealth':'losingHealth',won?health:opponentHealth,item);
     if(positiveTurns(game.turns))offer(won?'fastestWin':'fastestLoss',game.turns,item);
    }
    const peaks=game.telemetryExcluded?null:game.telemetryAchievementPeaks?.players[seat];
    if(peaks)for(const key of ['turnDamage','prevention','returned','turnHealing']){
     const [value,turn]=peaks[key]??[];
     if(value>0)offer(key,value,{...item,turn});
    }
   }
  }
 }
 return records;
}
