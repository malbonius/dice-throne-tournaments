import {heroById} from './catalogue.js';
// Decorative artwork accompanies visible character names. No user-controlled URLs.
export function portrait(id, size='small') {
 const h=heroById.get(id),matchup=size==='matchup',large=matchup||size==='large',medium=size==='medium';
 const cls='hero-portrait'+(large?' hero-portrait-large':medium?' hero-portrait-medium':'');
 const artwork=matchup?h?.cardBack:h?.artwork;
 return artwork?`<img class="${cls}" src="${artwork}" alt="" decoding="async" ${large?'':'loading="lazy"'} width="${large?88:medium?42:28}" height="${large?144:medium?42:28}">`:large?`<span class="${cls} hero-portrait-empty" aria-hidden="true">?</span>`:'';
}
export function matchupPortraits(ids){return `<span class="matchup-portraits" aria-hidden="true">${ids.map(id=>portrait(id)).join('')}</span>`;}
