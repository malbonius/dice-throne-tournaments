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
   ['returned','Most damage returned at once','damage'],['drawn','Most cards drawn in a match','cards'],
   ['cpGained','Most CP gained in a match','CP']
  ]]
 ],
 [
  ['results','Results and pace',[
   ['winningHealth','Highest winning Health','HP'],['losingHealth','Highest opponent Health in a loss','HP'],
   ['winningMargin','Largest winning margin','HP'],['fastestWin','Fewest turns to win','turns'],
   ['fastestLoss','Fewest turns to lose','turns'],['longestGame','Most turns in a game','turns'],
   ['longestMatch','Most turns in a match','turns']
  ]],
  ['matchups','Match-ups',[
   ['bestOpponent','Best record against an opponent','wins'],['worstOpponent','Worst record against an opponent','losses']
  ]]
 ]
];

// Across all characters, the loser’s opponent Health is the winner’s Health,
// and each head-to-head win is the other character’s head-to-head loss.
export const profileOnlyAchievements=new Set(['losingHealth','worstOpponent']);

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

export function calculateAchievements(stats,heroId){
 const records=new Map();
 const offer=(key,value,context,tieBreak=0)=>{
  if(!Number.isFinite(value)||(!heroId&&profileOnlyAchievements.has(key)))return;
  const score=key==='fastestWin'||key==='fastestLoss'?-value:value;
  const previous=records.get(key);
  if(!previous||score>previous.score||score===previous.score&&tieBreak>previous.tieBreak)
   records.set(key,{...context,value,score,tieBreak});
 };
 for(const row of stats.rows.values()){
  if(heroId&&row.id!==heroId)continue;
  addStreakRecords(row,offer);
  addOpponentRecords(row,offer);
 }
 for(const match of stats.selected){
  const date=Math.max(...match.games.map(dateOf));
  const completeTurns=match.games.every(game=>positiveTurns(game.turns));
  const completeTelemetry=match.games.every(game=>game.telemetry&&!game.telemetryExcluded);
  for(const [seat,id] of match.entrantIds.entries()){
   if(heroId&&id!==heroId)continue;
   const context={heroId:id,opponentId:match.entrantIds[1-seat],matchId:match.id,date};
   if(completeTurns)offer('longestMatch',match.games.reduce((sum,g)=>sum+g.turns,0),context);
   if(completeTelemetry){
    for(const key of ['drawn','cpGained'])offer(key,match.games.reduce((sum,g)=>sum+g.telemetry.players[seat][key],0),context);
   }
   for(const [index,game] of match.games.entries()){
    const item={...context,date:dateOf(game),gameNumber:match.games.length>1?index+1:null};
    const health=game.health[seat],opponentHealth=game.health[1-seat];
    if(positiveTurns(game.turns))offer('longestGame',game.turns,item);
    if(game.outcome!=='draw'){
     const won=game.outcome===id;
     offer(won?'winningHealth':'losingHealth',won?health:opponentHealth,item);
     if(positiveTurns(game.turns))offer(won?'fastestWin':'fastestLoss',game.turns,item);
     if(won&&Number.isFinite(health)&&Number.isFinite(opponentHealth))offer('winningMargin',health-opponentHealth,item);
    }
    const peaks=game.telemetryExcluded?null:game.telemetryAchievementPeaks?.players[seat];
    if(peaks)for(const key of ['turnDamage','prevention','returned']){
     const [value,turn]=peaks[key];
     if(value>0)offer(key,value,{...item,turn});
    }
   }
  }
 }
 return records;
}
