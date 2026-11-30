export const sets = [
 ['s1','Season One Rerolled','Barbarian|Moon Elf|Pyromancer|Shadow Thief|Monk|Paladin|Ninja|Treant'],
 ['s2','Season Two','Gunslinger|Samurai|Tactician|Huntress|Cursed Pirate|Artificer|Seraph|Vampire Lord'],
 ['outcasts','Outcasts','Headless Horseman|Necromancer|Pale Lady|Raveness'],
 ['vanguard','Vanguard','Druid|Duelist|Forgemaster|Sun Elf'],
 ['marvel','Marvel','Black Panther|Black Widow|Captain Marvel|Doctor Strange|Loki|Scarlet Witch|Spider-Man|Thor'],
 ['xmen','X-Men','Cyclops|Gambit|Iceman|Jean Grey|Psylocke|Rogue|Storm|Wolverine'],
 ['singles','Individual releases','Alchemist|Deadpool|Krampus|Mystic Brawler|Santa']
].map(([id,name,names])=>({id,name,heroes:names.split('|').map(name=>({id:name.toLowerCase().replaceAll(' ','-'),name,setId:id,artwork:`./assets/portraits/${name.toLowerCase().replaceAll(' ','-')}.webp`}))}));
export const heroes=sets.flatMap(s=>s.heroes);
export const heroById=new Map(heroes.map(h=>[h.id,h]));
