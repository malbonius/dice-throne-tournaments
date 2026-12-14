// Complexity values mirror the Offline hero roster (1–6).
const complexities=Object.freeze({
 'alchemist':5,
 'artificer':6,
 'barbarian':1,
 'black-panther':2,
 'black-widow':4,
 'captain-marvel':2,
 'cursed-pirate':4,
 'cyclops':4,
 'deadpool':3,
 'doctor-strange':5,
 'druid':4,
 'duelist':3,
 'forgemaster':4,
 'gambit':5,
 'gunslinger':2,
 'headless-horseman':4,
 'huntress':5,
 'iceman':4,
 'jean-grey':6,
 'krampus':4,
 'loki':4,
 'monk':4,
 'moon-elf':2,
 'mystic-brawler':3,
 'necromancer':6,
 'ninja':2,
 'paladin':5,
 'pale-lady':3,
 'psylocke':3,
 'pyromancer':3,
 'raveness':3,
 'rogue':3,
 'samurai':3,
 'santa':3,
 'scarlet-witch':4,
 'seraph':3,
 'shadow-thief':5,
 'spider-man':2,
 'storm':4,
 'sun-elf':3,
 'tactician':5,
 'thor':3,
 'treant':6,
 'vampire-lord':4,
 'wolverine':2
});
export const sets = [
 ['s1','Season One Rerolled','Barbarian|Moon Elf|Pyromancer|Shadow Thief|Monk|Paladin|Ninja|Treant'],
 ['s2','Season Two','Gunslinger|Samurai|Tactician|Huntress|Cursed Pirate|Artificer|Seraph|Vampire Lord'],
 ['outcasts','Outcasts','Headless Horseman|Necromancer|Pale Lady|Raveness'],
 ['vanguard','Vanguard','Druid|Duelist|Forgemaster|Sun Elf'],
 ['marvel','Marvel','Black Panther|Black Widow|Captain Marvel|Doctor Strange|Loki|Scarlet Witch|Spider-Man|Thor'],
 ['xmen','X-Men','Cyclops|Gambit|Iceman|Jean Grey|Psylocke|Rogue|Storm|Wolverine'],
 ['singles','Individual releases','Alchemist|Deadpool|Krampus|Mystic Brawler|Santa']
].map(([id,name,names])=>({
 id,name,heroes:names.split('|').map(name=>{
  const heroId=name.toLowerCase().replaceAll(' ','-');
  return {id:heroId,name,setId:id,complexity:complexities[heroId],artwork:`./assets/portraits/${heroId}.webp`,cardBack:`./assets/card-backs/${heroId}.webp`};
 })
}));
export const heroes=sets.flatMap(s=>s.heroes);
export const heroById=new Map(heroes.map(h=>[h.id,h]));
