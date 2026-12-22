/* Shared Dice Throne bridge v1. Keep byte-identical in both apps. */
(function (root) {
  'use strict';
  const GAME_URL = 'https://malbonius.github.io/dice-throne/';
  const MANAGER_URL = 'https://malbonius.github.io/dice-throne-tournaments/';
  const PREFIX = '#dt-bridge=';
  const ids = Object.freeze('barbarian moon-elf pyromancer shadow-thief monk paladin ninja treant cursed-pirate artificer seraph vampire-lord gunslinger samurai tactician huntress headless-horseman necromancer pale-lady raveness druid duelist forgemaster sun-elf black-panther black-widow captain-marvel doctor-strange loki scarlet-witch spider-man thor cyclops gambit iceman jean-grey psylocke rogue storm wolverine alchemist krampus mystic-brawler santa deadpool'.split(' '));
  const validId = s => typeof s === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(s);
  const validHealth = h => Array.isArray(h) && h.length===2 && h.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=60);
  function validate(ticket, type) {
    if (!ticket || ticket.v !== 1 || ticket.type !== type || !['launch','return','result','ack'].includes(type)) throw Error('Unsupported Dice Throne integration message.');
    if (type==='ack') { if (!validId(ticket.resultId)) throw Error('Invalid result receipt.'); return ticket; }
    if (type==='result') return validateResult(ticket);
    if (!validId(ticket.ticketId) || !validId(ticket.matchId) || !Number.isInteger(ticket.gameIndex) || ticket.gameIndex < 0 || ticket.gameIndex > 4) throw Error('Invalid fixture reference.');
    if (!Array.isArray(ticket.heroes) || ticket.heroes.length !== 2 || ticket.heroes[0] === ticket.heroes[1] || !ticket.heroes.every(id => ids.includes(id))) throw Error('Invalid or unsupported characters.');
    if (type === 'launch' && ticket.ackResultId!==undefined && !validId(ticket.ackResultId)) throw Error('Invalid combined receipt.');
    if (type === 'launch' && (!validHealth(ticket.health) || ticket.initiative !== 'game-roll')) throw Error('Automatic launch requires 1–60 starting health per character and normal initiative.');
    return ticket;
  }
  function url(ticket, type) {
    validate(ticket, type);
    return (['launch','ack'].includes(type) ? GAME_URL : MANAGER_URL) + PREFIX + encodeURIComponent(JSON.stringify(ticket));
  }
  function read(hash, type) {
    if (!hash.startsWith(PREFIX)) return null;
    if (hash.length > 8192) throw Error('Integration message is too large.');
    let ticket; try { ticket = JSON.parse(decodeURIComponent(hash.slice(PREFIX.length))); } catch { throw Error('Invalid integration message.'); }
    return validate(ticket, type);
  }
  function eligibility(m, editable) {
    if (!m || !editable || !['unplayed','inProgress'].includes(m.status)) return 'This match is not available to play.';
    if (!validHealth(m.startingHealth)) return 'Automatic launch requires known starting health from 1 to 60 for each character.';
    if (!m.games.length && m.starterId) return 'Clear the predetermined starting character to use the normal in-game initiative roll.';
    return null;
  }
  function makeTicket(m, ticketId) {
    const reason = eligibility(m, true); if (reason) throw Error(reason);
    return validate({v:1,type:'launch',ticketId,matchId:m.id,gameIndex:m.games.length,heroes:[...m.entrantIds],health:[...m.startingHealth],initiative:'game-roll',matchUpdatedAt:m.updatedAt,revisionCount:m.revisions.length},'launch');
  }
  function returnTicket(t) {
    validate(t,'launch'); const {v,ticketId,matchId,gameIndex,heroes}=t;
    return validate({v,type:'return',ticketId,matchId,gameIndex,heroes},'return');
  }
  function matchesTicket(t,m) { return !!m && m.id===t.matchId && m.entrantIds.length===2 && m.entrantIds.every((id,i)=>id===t.heroes[i]); }
  // Foundation tickets are read-only navigation references, keyed by attempt.
  const storageKey = t => `dt-tournament-bridge-v1:${t.ticketId}`;
  function remember(storage,t) { validate(t,'launch'); storage.setItem(storageKey(t), JSON.stringify(t)); }
  function verifyReturn(storage,t,m) {
    validate(t,'return');
    let old; try { old=JSON.parse(storage.getItem(storageKey(t))); } catch { throw Error('Launch ticket is unavailable.'); }
    if (!old || old.type!=='launch' || old.v!==1 || old.ticketId!==t.ticketId || !matchesTicket(t,m) || !matchesTicket(old,m) || old.gameIndex!==t.gameIndex) throw Error('This launch ticket or fixture is no longer available. Open the match manually.');
    return m;
  }
  // Optional compact telemetry stays inside bridge protocol v1. Older senders
  // and saved packets remain valid, and no historical values are fabricated.
  const telemetryFields=Object.freeze(['hpLost','hpGained','lowestHp','prevented','primaryDealt','primaryReceived','returnReceived','sideReceived','upkeepReceived','drawn','played','sold','cardCP','cpGained','cpLost','cpSpent','effectCP','upgrades','turnsTaken','defenceAttempts','activated','failed','offensiveAttempts','offensiveRerolls','declared','emptyRolls']);
  function validateTelemetry(t) {
    const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
    const hp=n=>count(n)&&n<=60;
    const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
    if(!exact(t,['v','players','maxDeficit','timeline','truncated'])||t.v!==1||typeof t.truncated!=='boolean'||!Array.isArray(t.players)||t.players.length!==2||!t.players.every(p=>exact(p,[...telemetryFields,'offensiveFaces','defensiveFaces','activationAttempts','abilities'])&&telemetryFields.every(k=>count(p[k]))&&hp(p.lowestHp)&&Array.isArray(p.offensiveFaces)&&p.offensiveFaces.length===6&&p.offensiveFaces.every(count)&&Array.isArray(p.defensiveFaces)&&p.defensiveFaces.length===6&&p.defensiveFaces.every(count)&&Array.isArray(p.activationAttempts)&&p.activationAttempts.length===4&&p.activationAttempts.every(count)&&Array.isArray(p.abilities)&&p.abilities.length<=16&&new Set(p.abilities.map(r=>r?.[0])).size===p.abilities.length&&p.abilities.every(r=>Array.isArray(r)&&r.length===4&&typeof r[0]==='string'&&r[0].length>0&&r[0].length<=40&&r.slice(1).every(count)))||!Array.isArray(t.maxDeficit)||t.maxDeficit.length!==2||!t.maxDeficit.every(hp)||!Array.isArray(t.timeline)||t.timeline.length<1||t.timeline.length>64||!t.timeline.every((row,i)=>Array.isArray(row)&&row.length===3&&count(row[0])&&hp(row[1])&&hp(row[2])&&(i===0?row[0]===0:row[0]>t.timeline[i-1][0])))throw Error('Invalid match telemetry.');
    return t;
  }
  // URL-safe variable-width integer encoding. Full ordered dice histories can
  // travel in the normal bridge; unusually large results use an offline JSON file.
  const detailAlphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const detailDiceKinds=Object.freeze(['offensive','offensiveReroll','defence','supplementary','reactiveReroll','change']);
  const detailCPKinds=Object.freeze(['gain','card','dice','effect','forced']);
  const detailCardKinds=Object.freeze(['draw','play','sell','discard','retrieve','search','install','returnDeck','store','release','deckDiscard','recycle','reveal','spellCast','rejectDraw','rejectUse','rejectDiscard','rejectRecycle']);
  const detailDamageKinds=Object.freeze(['primary','return','side','upkeep','healthTransfer']);
  const detailCount=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
  function packDetailRows(rows,width){
    let result='';
    for(const row of rows){if(!Array.isArray(row)||row.length!==width||!row.every(detailCount))throw Error('Invalid detail row.');
      for(let v of row){while(v>=32){result+=detailAlphabet[(v%32)+32];v=Math.floor(v/32);}result+=detailAlphabet[v];}}
    return result;
  }
  function unpackDetailRows(value,width,limit=100000){
    if(typeof value!=='string'||value.length>2000000)throw Error('Invalid detailed telemetry encoding.');
    const rows=[];let row=[],n=0,mul=1,parts=0;
    for(const ch of value){const c=detailAlphabet.indexOf(ch);if(c<0||++parts>5)throw Error('Invalid detailed telemetry encoding.');
      n+=(c%32)*mul;if(c>=32){mul*=32;continue;}
      if(!detailCount(n)||(parts>1&&c===0))throw Error('Invalid detailed telemetry number.');
      row.push(n);if(row.length===width){rows.push(row);if(rows.length>limit)throw Error('Too many detailed telemetry rows.');row=[];}
      n=0;mul=1;parts=0;
    }
    if(parts||row.length)throw Error('Incomplete detailed telemetry row.');
    return rows;
  }
  function validateDetail(d){
    if(!d||typeof d!=='object'||Array.isArray(d)||d.v!==1||Object.keys(d).length!==7||!['sources','dice','damage','components','cards','cp'].every(k=>Object.hasOwn(d,k))||!Array.isArray(d.sources)||d.sources.length>512||d.sources.some(s=>typeof s!=='string'||!s.length||s.length>80)||new Set(d.sources).size!==d.sources.length)throw Error('Invalid detailed telemetry.');
    const source=i=>i<d.sources.length;
    const dice=unpackDetailRows(d.dice,8),damage=unpackDetailRows(d.damage,8,10000),components=unpackDetailRows(d.components,5,10000),cards=unpackDetailRows(d.cards,5,5000),cp=unpackDetailRows(d.cp,5,5000);
    let turn=0;for(const [t,k,o,a,b,f,i,s] of dice){if(t<turn||k>=detailDiceKinds.length||o>2||a>2||b>100||f<1||f>(k===5?100:6)||i>100||!source(s)||([0,2,3].includes(k)&&b!==0))throw Error('Invalid dice history.');turn=t;}
    if(damage.some(([r,o,k,s,g,n,h,count])=>r>1||o>2||k>=detailDamageKinds.length||!source(s)||!count))throw Error('Invalid damage breakdown.');
    if(components.some(([r,o,k,s,n])=>r>1||o>2||k>=detailDamageKinds.length||!source(s)||!n))throw Error('Invalid damage component.');
    if(cards.some(([p,k,id,n,s])=>p>1||k>=detailCardKinds.length||id<1||id>100||!n||!source(s)))throw Error('Invalid card movement.');
    if(cp.some(([p,k,s,n,count])=>p>1||k>=detailCPKinds.length||!source(s)||!n||!count))throw Error('Invalid CP movement.');
    return d;
  }
  function decodeDetail(d){validateDetail(d);return {sources:d.sources,dice:unpackDetailRows(d.dice,8),damage:unpackDetailRows(d.damage,8),components:unpackDetailRows(d.components,5),cards:unpackDetailRows(d.cards,5),cp:unpackDetailRows(d.cp,5)};}
  const mechanicCategories=Object.freeze(['Status effect','Hero mechanic','Card','Offensive ability (combined)','Defensive ability / mixed return','Mixed / unclassified','Health transfer','Unclassified']);
  const mechanicMetrics=Object.freeze(['Starting stock','Ending stock','Observed increase','Observed decrease','Shared grants','Shared removals','Confirmed spends','Roll attempts','Roll successes','Abilities blocked','Health restored','Damage prevented','Damage dealt','Damage received','Self damage','Damage received (owner unknown)','Inflicted (known grant)','Cards drawn','CP gained','Dice rerolled','Statuses removed','Bonus damage (nominal)','Prevention (nominal)','Extra roll phases','Roll attempts lost','Health transferred out','Health transferred in']);
  function validateMechanics(m){
    if(!m||typeof m!=='object'||Array.isArray(m)||m.v!==1||Object.keys(m).length!==3||!Array.isArray(m.names)||m.names.length>512||m.names.some(n=>typeof n!=='string'||!n.length||n.length>80)||new Set(m.names).size!==m.names.length)throw Error('Invalid mechanic telemetry.');
    const rows=unpackDetailRows(m.rows,6,20000),seen=new Set();
    for(const [seat,category,name,metric,amount,count] of rows){
      const key=[seat,category,name,metric].join(':');
      if(seat>1||category>=mechanicCategories.length||name>=m.names.length||metric>=mechanicMetrics.length||!count||(!amount&&metric>1)||seen.has(key)||(metric<2&&count!==1))throw Error('Invalid mechanic telemetry row.');
      seen.add(key);
    }
    return m;
  }
  function decodeMechanics(m){validateMechanics(m);return {names:m.names,rows:unpackDetailRows(m.rows,6,20000)};}
  const removalReasons=Object.freeze(['Spent','Natural resolution','Natural expiry','Deliberate removal','Transferred','Unclassified decrease','Infliction cancelled','Converted']);
  // Each row is one resolved card roll: seat, card ID, rerolls, changes,
  // followed by counts of effective faces 1–6 and other effective values.
  function validateCardRolls(m){
    if(!m||typeof m!=='object'||Array.isArray(m)||m.v!==1||Object.keys(m).length!==2)throw Error('Invalid card roll telemetry.');
    const rows=unpackDetailRows(m.rows,11,10000);
    for(const [seat,id,rerolls,changes,...faces] of rows){const n=faces.reduce((a,b)=>a+b,0);if(seat>1||id<1||id>100||n<1||n>100||rerolls>10000||changes>10000)throw Error('Invalid card roll result.');}
    return m;
  }
  function decodeCardRolls(m){validateCardRolls(m);return unpackDetailRows(m.rows,11,10000);}
  function validateRemovals(m){
    if(!m||typeof m!=='object'||Array.isArray(m)||m.v!==1||Object.keys(m).length!==3||!Array.isArray(m.names)||m.names.length>512||m.names.some(n=>typeof n!=='string'||!n.length||n.length>80)||new Set(m.names).size!==m.names.length)throw Error('Invalid removal telemetry.');
    const rows=unpackDetailRows(m.rows,7,20000),seen=new Set();
    for(const [holder,actor,reason,token,source,amount,count] of rows){
      const key=[holder,actor,reason,token,source].join(':');
      if(holder>1||actor>2||reason>=removalReasons.length||token>=m.names.length||source>=m.names.length||!amount||!count||count>amount||seen.has(key)||(reason===0&&actor!==holder)||([3,4].includes(reason)&&actor===2))throw Error('Invalid removal telemetry row.');
      seen.add(key);
    }
    return m;
  }
  function decodeRemovals(m){validateRemovals(m);return {names:m.names,rows:unpackDetailRows(m.rows,7,20000)};}
  // Optional independent packet. Legacy v1 managers can ignore it without
  // rejecting the ordinary result or the existing mechanic metric indices.
  const reductionKinds=Object.freeze(['Wither','Shame','Decrep-ify','Combined reductions']);
  function validateReductions(d){
    if(!d||typeof d!=='object'||Array.isArray(d)||d.v!==1||Object.keys(d).length!==2||!Object.hasOwn(d,'rows'))throw Error('Invalid damage reduction telemetry.');
    const rows=unpackDetailRows(d.rows,4,8),seen=new Set();
    for(const [attacker,kind,amount,count] of rows){
      const key=attacker+':'+kind;
      if(attacker>1||kind>=reductionKinds.length||!amount||!count||count>amount||seen.has(key))throw Error('Invalid damage reduction telemetry row.');
      seen.add(key);
    }
    return d;
  }
  function decodeReductions(d){validateReductions(d);return unpackDetailRows(d.rows,4,8);}
  const boardFormNames=Object.freeze({
    'cursed-pirate':Object.freeze(['Uncursed form','Cursed form']),
    'pale-lady':Object.freeze(['Pale Lady','Werewolf']),
    'druid':Object.freeze(['Druid Form','Bear Form','Cat Form']),
    'jean-grey':Object.freeze(['Jean Grey','Dark Phoenix'])
  });
  const formMetrics=Object.freeze(['Games started in form','Games ended in form','Game turns in form','Own turns in form','Own turns started in form','Damage dealt','Damage received','Self damage','Damage prevented','Health gained','Health lost','CP gained','CP spent','CP lost (includes spent)','Cards drawn','Cards played','Cards sold','Defence rolls','Offensive roll attempts','Offensive rerolled dice','Empty offensive rolls','Ultimates activated','Damage reduced','Own attack damage reduced','Health transferred in','Health transferred out','Recorded status-effect gains']);
  function validateForms(d,heroes){
    if(!d||typeof d!=='object'||Array.isArray(d)||d.v!==1||Object.keys(d).length!==5||!['names','rows','abilities','changes'].every(k=>Object.hasOwn(d,k))||!Array.isArray(d.names)||d.names.length>128||d.names.some(n=>typeof n!=='string'||!n.length||n.length>40)||new Set(d.names).size!==d.names.length||!Array.isArray(heroes)||heroes.length!==2)throw Error('Invalid board form telemetry.');
    const namesFor=seat=>Object.hasOwn(boardFormNames,heroes[seat])?boardFormNames[heroes[seat]]:null;
    const valid=(seat,form)=>seat<=1&&!!namesFor(seat)&&form<namesFor(seat).length;
    const rows=unpackDetailRows(d.rows,4,200),abilities=unpackDetailRows(d.abilities,6,256),changes=unpackDetailRows(d.changes,4,12),seen=new Set(),started=[0,0],ended=[0,0],visited=new Set();
    for(const [seat,form,metric,amount] of rows){
      const key=[seat,form,metric].join(':');
      if(!valid(seat,form)||metric>=formMetrics.length||!amount||seen.has(key)||(metric<2&&amount!==1))throw Error('Invalid board form metric.');
      seen.add(key);if(metric===0)started[seat]++;if(metric===1)ended[seat]++;if(metric===2)visited.add(seat+':'+form);
    }
    if(!heroes.some((_,seat)=>namesFor(seat)))throw Error('No supported board forms.');
    for(let seat=0;seat<2;seat++)if(namesFor(seat)&&(started[seat]!==1||ended[seat]!==1))throw Error('Incomplete board form coverage.');
    for(const [seat,form] of rows)if(!visited.has(seat+':'+form))throw Error('Board form metric without recorded presence.');
    seen.clear();
    for(const [seat,form,name,declared,activated,failed] of abilities){
      const key=[seat,form,name].join(':');
      if(!valid(seat,form)||!visited.has(seat+':'+form)||name>=d.names.length||!declared||activated+failed>declared||seen.has(key))throw Error('Invalid board form ability.');
      seen.add(key);
    }
    seen.clear();
    for(const [seat,from,to,count] of changes){
      const key=[seat,from,to].join(':');
      if(!valid(seat,from)||!valid(seat,to)||from===to||!count||!visited.has(seat+':'+from)||!visited.has(seat+':'+to)||seen.has(key))throw Error('Invalid board form transition.');
      seen.add(key);
    }
    return d;
  }
  function decodeForms(d,heroes){validateForms(d,heroes);return {names:[...d.names],rows:unpackDetailRows(d.rows,4,200),abilities:unpackDetailRows(d.abilities,6,256),changes:unpackDetailRows(d.changes,4,12)};}
  // Separate optional coverage, including games with zero defence rolls.
  const defenceMetrics=Object.freeze(['Rolls started','Defences resolved','Attacks settled','Return damage generated','Return damage dealt','Damage prevented','Health restored','CP gained','Cards drawn','Own status gains','Opponent status gains','Hero mechanic changes','Health stolen','Statuses prevented','No recorded outcome']);
  function validateDefences(d,heroes){
    if(!d||typeof d!=='object'||Array.isArray(d)||d.v!==1||Object.keys(d).length!==3||!Array.isArray(d.names)||d.names.length>128||d.names.some(n=>typeof n!=='string'||!n.length||n.length>80)||new Set(d.names).size!==d.names.length||!Array.isArray(heroes)||heroes.length!==2||!heroes.every(h=>ids.includes(h)))throw Error('Invalid defence telemetry.');
    const seen=new Set(),width=3+defenceMetrics.length;
    for(const [seat,form,name,started,resolved,settled,...v] of unpackDetailRows(d.rows,width,256)){
      const forms=Object.hasOwn(boardFormNames,heroes[seat])?boardFormNames[heroes[seat]]:null,key=[seat,form,name].join(':');
      if(seat>1||(forms?form<1||form>forms.length:form!==0)||name>=d.names.length||!started||resolved>started||settled>resolved||v[1]>v[0]||v.at(-1)>settled||!resolved&&v.some(Boolean)||!settled&&(v[1]||v[2]||v.at(-1))||seen.has(key))throw Error('Invalid defence telemetry row.');
      seen.add(key);
    }
    return d;
  }
  function decodeDefences(d,heroes){validateDefences(d,heroes);return {names:[...d.names],rows:unpackDetailRows(d.rows,3+defenceMetrics.length,256)};}
  // Optional counts of settled defences with positive marginal prevention.
  // Rows reference the existing validated defence dictionary and identity.
  function validateDefenceFrequency(packet,defences,heroes){
    if(!packet||typeof packet!=='object'||Array.isArray(packet)||packet.v!==1||Object.keys(packet).length!==2)throw Error('Invalid defence frequency telemetry.');
    const d=decodeDefences(defences,heroes),rows=unpackDetailRows(packet.rows,4,256),seen=new Set();
    for(const [seat,form,name,count] of rows){
      const key=[seat,form,name].join(':'),base=d.rows.find(r=>r[0]===seat&&r[1]===form&&r[2]===name);
      if(!base||!count||count>base[5]||count>base[8]||seen.has(key))throw Error('Invalid defence prevention frequency.');
      seen.add(key);
    }
    if(d.rows.some(r=>r[8]>0&&!seen.has(r.slice(0,3).join(':'))))throw Error('Missing positive defence prevention frequency.');
    return packet;
  }
  function decodeDefenceFrequency(packet,defences,heroes){validateDefenceFrequency(packet,defences,heroes);return unpackDetailRows(packet.rows,4,256);}
  function validateAchievementPeaks(packet) {
    const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
    const validPeak=row=>Array.isArray(row)&&row.length===2&&row.every(count)&&(row[0]===0)===(row[1]===0);
    if(packet?.v!==1||!Array.isArray(packet.players)||packet.players.length!==2||
       !packet.players.every(p=>p&&['turnDamage','prevention','returned'].every(key=>validPeak(p[key]))))
      throw Error('Invalid achievement peaks.');
    const hasHealing=packet.players.some(p=>p.healing!==undefined||p.turnHealing!==undefined);
    if(hasHealing&&!packet.players.every(p=>count(p.healing)&&validPeak(p.turnHealing)&&
       p.turnHealing[0]<=p.healing&&(p.healing===0)===(p.turnHealing[0]===0)))
      throw Error('Invalid healing achievement peaks.');
    return packet;
  }
  function validateResult(r) {
    if (!validId(r.resultId) || !Array.isArray(r.heroes) || r.heroes.length!==2 || r.heroes[0]===r.heroes[1] || !r.heroes.every(id=>ids.includes(id))) throw Error('Invalid result characters or ID.');
    if (r.link!==null) { validate(r.link,'launch'); if (!r.heroes.every((id,i)=>id===r.link.heroes[i])) throw Error('Result characters do not match the launch.'); }
    const count=x=>Number.isSafeInteger(x)&&x>=0;
    if (![...r.heroes,'draw'].includes(r.outcome) || !(r.starterId===null||r.heroes.includes(r.starterId)) || typeof r.playedAt!=='string' || !Number.isFinite(Date.parse(r.playedAt)) || typeof r.testUsed!=='boolean' || typeof r.promo!=='boolean' || typeof r.gameVersion!=='string' || !/^\d+\.\d+\.\d+$/.test(r.gameVersion)) throw Error('Invalid result metadata.');
    for (const k of ['health','cp']) if (!Array.isArray(r[k]) || r[k].length!==2 || !r[k].every(count)) throw Error('Invalid result statistics.');
    if (!(r.turns===null||count(r.turns))) throw Error('Invalid turn count.');
    // Optional additions preserve existing v1 pending results and receipts byte-for-byte.
    if (r.startingHealth!==undefined && !validHealth(r.startingHealth)) throw Error('Invalid starting health.');
    if (r.link && (r.startingHealth===undefined ? r.link.health.some(h=>h!==50) : !r.startingHealth.every((h,i)=>h===r.link.health[i]))) throw Error('Result starting health does not match the launch.');
    if (r.minutes!==undefined && r.minutes!==null && !count(r.minutes)) throw Error('Invalid game duration.');
    if (r.ultimates!==undefined && (!Array.isArray(r.ultimates)||r.ultimates.length!==2||!r.ultimates.every(n=>n===null||count(n)))) throw Error('Invalid ultimate counts.');
    if(r.telemetry!==undefined){validateTelemetry(r.telemetry);if(r.testUsed)throw Error('Test-mode results must not contain gameplay telemetry.');}
    if(r.telemetryAchievementPeaks!==undefined){
      if(!r.telemetry||r.testUsed)throw Error('Achievement peaks require non-Test game telemetry.');
      validateAchievementPeaks(r.telemetryAchievementPeaks);
    }
    if(r.telemetryDetail!==undefined){if(!r.telemetry||r.testUsed)throw Error('Detailed telemetry requires a non-Test game and base telemetry.');validateDetail(r.telemetryDetail);}
    if(r.telemetryMechanics!==undefined){if(!r.telemetryDetail||!r.telemetry||r.testUsed)throw Error('Mechanic telemetry requires detailed non-Test telemetry.');validateMechanics(r.telemetryMechanics);}
    if(r.telemetryCardRolls!==undefined){if(!r.telemetryDetail||!r.telemetry||r.testUsed)throw Error('Card rolls require detailed non-Test telemetry.');validateCardRolls(r.telemetryCardRolls);}
    if(r.telemetryRemovals!==undefined){if(!r.telemetryMechanics||!r.telemetryDetail||!r.telemetry||r.testUsed)throw Error('Removal telemetry requires detailed non-Test mechanic telemetry.');validateRemovals(r.telemetryRemovals);}
    if(r.telemetryReductions!==undefined){if(!r.telemetryMechanics||!r.telemetryDetail||!r.telemetry||r.testUsed)throw Error('Damage reduction telemetry requires detailed non-Test mechanic telemetry.');validateReductions(r.telemetryReductions);}
    if(r.telemetryDefenceFrequency!==undefined){if(!r.telemetryDefences||r.testUsed)throw Error('Defence frequency requires non-Test defence telemetry.');validateDefenceFrequency(r.telemetryDefenceFrequency,r.telemetryDefences,r.heroes);}
    if(r.telemetryDefences!==undefined){if(!r.telemetryMechanics||!r.telemetryDetail||!r.telemetry||r.testUsed)throw Error('Defence telemetry requires detailed non-Test mechanic telemetry.');validateDefences(r.telemetryDefences,r.heroes);}
    if(r.telemetryForms!==undefined){if(!r.telemetryMechanics||!r.telemetryDetail||!r.telemetry||r.testUsed)throw Error('Board form telemetry requires detailed non-Test mechanic telemetry.');validateForms(r.telemetryForms,r.heroes);}
    if (r.outcome==='draw' ? r.health.some(h=>h!==0) : r.health[1-r.heroes.indexOf(r.outcome)]!==0) throw Error('Result does not agree with final health.');
    return r;
  }
  const outboxKey='dt-offline-result-outbox-v1';
  function readOutbox(storage) {
    const raw=storage.getItem(outboxKey); if (!raw) return {pending:[],handled:[]};
    const box=JSON.parse(raw); if (!Array.isArray(box.pending)||!Array.isArray(box.handled)) throw Error('Invalid result outbox.');
    box.pending.forEach(r=>validate(r,'result')); if (!box.handled.every(validId)) throw Error('Invalid result receipts.'); return box;
  }
  function queueResult(storage,r) {
    validate(r,'result'); const box=readOutbox(storage);
    if (!box.handled.includes(r.resultId)&&!box.pending.some(x=>x.resultId===r.resultId)) {box.pending.push(r);storage.setItem(outboxKey,JSON.stringify(box));} return box;
  }
  function handleResult(storage,id) {
    if (!validId(id)) throw Error('Invalid result receipt.');const box=readOutbox(storage);
    if (box.pending.some(r=>r.resultId===id)) {box.pending=box.pending.filter(r=>r.resultId!==id);if(!box.handled.includes(id))box.handled.push(id);storage.setItem(outboxKey,JSON.stringify(box));} return box;
  }
  function receipt(resultId) {return validate({v:1,type:'ack',resultId},'ack');}
  root.DTBridge = Object.freeze({validateAchievementPeaks,validateDefenceFrequency,decodeDefenceFrequency,validateCardRolls,decodeCardRolls,validateDefences,decodeDefences,defenceMetrics,validateForms,decodeForms,boardFormNames,formMetrics,validateReductions,decodeReductions,reductionKinds,validateRemovals,decodeRemovals,removalReasons,validateMechanics,decodeMechanics,mechanicCategories,mechanicMetrics,validateTelemetry,telemetryFields,packDetailRows,unpackDetailRows,validateDetail,decodeDetail,detailDiceKinds,detailCardKinds,detailDamageKinds,detailCPKinds,GAME_URL,MANAGER_URL,ids,validate,url,read,eligibility,makeTicket,returnTicket,matchesTicket,remember,verifyReturn,readOutbox,queueResult,handleResult,receipt});
})(globalThis);
