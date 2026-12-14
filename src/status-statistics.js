// Native holders derived from Offline 0.53.118 leafletPositives plus audited non-copyable, permanent and special holder tokens. Never infer who actually granted a token from its name.
export const nativeStatuses={
 "barbarian": [],
 "moon-elf": [
  "Evasive"
 ],
 "pyromancer": [
  "Fire Mastery"
 ],
 "shadow-thief": [
  "Shadows",
  "Sneak Attack"
 ],
 "monk": [
  "Chi",
  "Evasive",
  "Cleanse"
 ],
 "paladin": [
  "Retribution",
  "Crit",
  "Protect",
  "Accuracy",
  "Blessing of Divinity"
 ],
 "ninja": [
  "Smoke Bomb",
  "Ninjutsu"
 ],
 "treant": [
  "Wellspring"
 ],
 "cursed-pirate": [],
 "artificer": [
  "Synth"
 ],
 "seraph": [
  "Flight",
  "Cleanse",
  "Holy Presence",
  "Blessing of Divinity"
 ],
 "vampire-lord": [
  "Blood Power",
  "Mesmerize"
 ],
 "gunslinger": [
  "Evasive",
  "Reload"
 ],
 "samurai": [
  "Honor",
  "Back Strike"
 ],
 "tactician": [
  "Tactical Advantage",
  "Protect"
 ],
 "huntress": [
  "Nyra’s Bond"
 ],
 "headless-horseman": [
  "Dreadful",
  "Grim Pursuit"
 ],
 "necromancer": [],
 "pale-lady": [],
 "raveness": [
  "Feather"
 ],
 "druid": [
  "Regenerate (2)",
  "Regenerate (1)",
  "Regenerate"
 ],
 "duelist": [
  "Guard Break"
 ],
 "forgemaster": ["Gold Helmet","Diamond Helmet","Ultimanium Helmet","Gold Shield","Diamond Shield","Ultimanium Shield"],
 "sun-elf": [
  "Charged Gem"
 ],
 "black-panther": [
  "Kinetic Energy",
  "Vibranium Suit"
 ],
 "black-widow": [
  "Agility",
  "Covert Ops"
 ],
 "captain-marvel": [
  "Cosmic Flare",
  "Radiance",
  "Cosmic Ray"
 ],
 "doctor-strange": [
  "Premonition",
  "Déjà Vu"
 ],
 "loki": [
  "Bag of Tricks",
  "Illusion"
 ],
 "scarlet-witch": [
  "Probability Manipulation",
  "Conjure",
  "Crackle"
 ],
 "spider-man": [
  "Combo",
  "Invisibility"
 ],
 "thor": [
  "Guard Break",
  "Electrokinesis"
 ],
 "cyclops": [
  "Battle Plan",
  "Support"
 ],
 "gambit": [
  "Dissolution"
 ],
 "iceman": [
  "Ice Shard",
  "Glide"
 ],
 "jean-grey": [
  "Force Field",
  "Acuity",
  "Flame Blast"
 ],
 "psylocke": [
  "Agility",
  "Infiltration"
 ],
 "rogue": [
  "Ionic Energy (1)",
  "Ionic Energy (2)",
  "Skyward"
 ],
 "storm": [
  "Tornado",
  "Wind Shear"
 ],
 "wolverine": [
  "Rage"
 ],
 "alchemist": [
  "Punchify",
  "Bolsterate",
  "Cleansitude",
  "Toxification"
 ],
 "krampus": [
  "Gift"
 ],
 "mystic-brawler": [
  "Strength of the Ocean",
  "Strength of the Mountain",
  "Strength of the Sky"
 ],
 "santa": [
  "Cheer",
  "Egg Nog"
 ],
 "deadpool": [
  "Donut",
  "RPS",
  "Onomatopoeia"
 ]
};
export const armourNames=Object.freeze([...nativeStatuses.forgemaster]);
export const isArmourEffect=name=>armourNames.includes(name);
export const adverseStatuses=new Set(["Entangle", "Blind", "Concussion", "Targeted", "Burn", "Knockdown", "Poison", "Delayed Poison", "Barbed Vine", "Powder Keg", "Wither", "Parlay", "Nanite", "Blinding Light", "Bleed", "Bounty", "Shame", "Constrict", "Decrep-ify", "Prey", "Hex", "Wound", "Disarm", "Sun Marked", "Time Bomb", "Crimson Bands", "Reality Warp", "Webbed", "Focus Fire", "Disruption", "Dice Cube", "Phoenix Burn", "Paralyze", "Influence", "Coal", "Spellbound", "Cursed Doubloon", "Alpha"]);

export const statusDirections=[['own','Own effects'],['inflicted','Inflicted on opponents / benefits'],['received','Received effects'],['other','Other acquired / uncertain'],['removed','Removal actions']];
export const statusDirectionLabel=id=>id==='removed-source'?'Removal sources':statusDirections.find(([k])=>k===id)?.[1]??id;
export const statusKey=(direction,name)=>JSON.stringify([direction,name]);
export const knownReceivedMetric='Received (known opponent grant)';
export function statusDirection(hero,token,metric){
 const native=nativeStatuses[hero]?.includes(token)??false,adverse=adverseStatuses.has(token);
 if(metric==='Damage reduced')return 'inflicted';
 if(metric==='Own attack damage reduced')return 'received';
 if(metric==='Inflicted (known grant)'||token==='Sun Marked'&&metric==='Health restored')return 'inflicted';
 if(metric===knownReceivedMetric||metric==='Damage received'||metric==='Damage received (owner unknown)')return 'received';
 // Effects benefiting the actor from an adverse token on the opponent,
 // distinct from balance/trigger observations on the holder. Damage dealt
 // has known damage ownership, but does not prove the original infliction.
 if(adverse&&['Damage dealt','Bonus damage (nominal)','CP gained','Damage prevented','Prevention (nominal)'].includes(metric))return 'inflicted';
 if(adverse)return 'received';
 if(native)return 'own';
 return 'other';
}
export function collectStatusDirections(out,d,seat,hero,categories,metrics,audited=false){
 const seen=new Set(),seenMetric=new Set();
 function add(direction,name,metric,amount,count){
  const key=statusKey(direction,name),r=out.statusRows.get(key)??{direction,name,games:0,totals:{},events:{},metricGames:{},auditTotals:{},auditMetricGames:{}};
  r.totals[metric]=(r.totals[metric]??0)+amount;r.events[metric]=(r.events[metric]??0)+count;
  const meter=JSON.stringify([key,metric]);if(audited)r.auditTotals[metric]=(r.auditTotals[metric]??0)+amount;if(!seenMetric.has(meter)){r.metricGames[metric]=(r.metricGames[metric]??0)+1;if(audited)r.auditMetricGames[metric]=(r.auditMetricGames[metric]??0)+1;seenMetric.add(meter);}
  if(!seen.has(key)){seen.add(key);r.games++;}
  out.statusRows.set(key,r);
 }
 for(const [p,c,n,m,amount,count] of d.rows){
  if(categories[c]!=='Status effect')continue;
  const name=d.names[n],metric=metrics[m];
  if(p===seat)add(statusDirection(hero,name,metric),name,metric,amount,count);
  // The packet records the source seat for a confirmed grant on its opponent.
  // Add recipient-side evidence without replacing or adding to the stock total.
  else if(p===1-seat&&metric==='Inflicted (known grant)')add('received',name,knownReceivedMetric,amount,count);
 }
}
