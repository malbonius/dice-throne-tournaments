/* Shared Dice Throne bridge v1. Keep byte-identical in both apps. */
(function (root) {
  'use strict';
  const GAME_URL = 'https://malbonius.github.io/dice-throne/';
  const MANAGER_URL = 'https://malbonius.github.io/dice-throne-tournaments/';
  const PREFIX = '#dt-bridge=';
  const ids = Object.freeze('barbarian moon-elf pyromancer shadow-thief monk paladin ninja treant cursed-pirate artificer seraph vampire-lord gunslinger samurai tactician huntress headless-horseman necromancer pale-lady raveness druid duelist forgemaster sun-elf black-panther black-widow captain-marvel doctor-strange loki scarlet-witch spider-man thor cyclops gambit iceman jean-grey psylocke rogue storm wolverine alchemist krampus mystic-brawler santa deadpool'.split(' '));
  const validId = s => typeof s === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(s);
  function validate(ticket, type) {
    if (!ticket || ticket.v !== 1 || ticket.type !== type || !['launch','return'].includes(type)) throw Error('Unsupported Dice Throne integration message.');
    if (!validId(ticket.ticketId) || !validId(ticket.matchId) || !Number.isInteger(ticket.gameIndex) || ticket.gameIndex < 0 || ticket.gameIndex > 4) throw Error('Invalid fixture reference.');
    if (!Array.isArray(ticket.heroes) || ticket.heroes.length !== 2 || ticket.heroes[0] === ticket.heroes[1] || !ticket.heroes.every(id => ids.includes(id))) throw Error('Invalid or unsupported characters.');
    if (type === 'launch' && (!Array.isArray(ticket.health) || ticket.health.length !== 2 || !ticket.health.every(h => h === 50) || ticket.initiative !== 'game-roll')) throw Error('This integration version requires 50 health and normal initiative.');
    return ticket;
  }
  function url(ticket, type) {
    validate(ticket, type);
    return (type === 'launch' ? GAME_URL : MANAGER_URL) + PREFIX + encodeURIComponent(JSON.stringify(ticket));
  }
  function read(hash, type) {
    if (!hash.startsWith(PREFIX)) return null;
    if (hash.length > 8192) throw Error('Integration message is too large.');
    let ticket; try { ticket = JSON.parse(decodeURIComponent(hash.slice(PREFIX.length))); } catch { throw Error('Invalid integration message.'); }
    return validate(ticket, type);
  }
  function eligibility(m, editable) {
    if (!m || !editable || !['unplayed','inProgress'].includes(m.status)) return 'This match is not available to play.';
    if (!Array.isArray(m.startingHealth) || m.startingHealth.length !== 2 || !m.startingHealth.every(h => h === 50)) return 'Automatic launch currently requires 50 starting health for each character.';
    if (!m.games.length && m.starterId) return 'Clear the predetermined starting character to use the normal in-game initiative roll.';
    return null;
  }
  function makeTicket(m, ticketId) {
    const reason = eligibility(m, true); if (reason) throw Error(reason);
    return validate({v:1,type:'launch',ticketId,matchId:m.id,gameIndex:m.games.length,heroes:[...m.entrantIds],health:[...m.startingHealth],initiative:'game-roll'},'launch');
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
  root.DTBridge = Object.freeze({GAME_URL,MANAGER_URL,ids,validate,url,read,eligibility,makeTicket,returnTicket,matchesTicket,remember,verifyReturn});
})(globalThis);
