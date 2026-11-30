import {heroById} from './catalogue.js';
import {portrait} from './portraits.js';
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
// All changes remain in the preview. Commit is still handled by the normal engine.
export function startManual(base,format){
 fail(format==='swiss','Manual pairings are only available for Swiss rounds.');
 const cross=Array.isArray(base.groups),pairs=cross?[...base.groups.flatMap(g=>g.pairs),...base.crossPairs]:base.pairs;
 const pool=pairs.flat();
 return {pool, pairs:[],selected:[],required:pairs.length,format:cross?'cross':format};
}
export const available=editor=>editor.pool.filter(id=>!editor.pairs.flat().includes(id));
export function selectManual(editor,id){fail(available(editor).includes(id),'Choose an available character.');if(editor.selected.includes(id))editor.selected=editor.selected.filter(h=>h!==id);else if(editor.selected.length<2)editor.selected.push(id);return editor;}
export function addManualPair(editor){fail(editor.selected.length===2&&editor.selected.every(id=>available(editor).includes(id))&&editor.pairs.length<editor.required,'Select two available characters.');editor.pairs.push([...editor.selected]);editor.selected=[];return editor;}
export function removeManualPair(editor,index){fail(Number.isInteger(index)&&index>=0&&index<editor.pairs.length,'Invalid pairing.');editor.pairs.splice(index,1);editor.selected=[];return editor;}
export function manualProposal(base,editor,groups){
 fail(editor.pairs.length===editor.required,'Complete all required pairings first.');const left=available(editor),p={...base,swaps:[]};delete p.editor;
 if(editor.format==='cross'){
  fail(!left.length,'Every available character must be paired.');const owner=new Map(groups.flatMap(g=>g.entrantIds.map(id=>[id,g.id])));p.groups=base.groups.map(g=>({...g,pairs:[]}));p.crossPairs=[];
  for(const pair of editor.pairs){const a=owner.get(pair[0]),b=owner.get(pair[1]);fail(a&&b,'Invalid group membership.');if(a===b)p.groups.find(g=>g.groupId===a).pairs.push(pair);else p.crossPairs.push(pair);}
  // Exactly one external pairing per odd group without an actual bye.
  for(const g of p.groups){const members=groups.find(x=>x.id===g.groupId).entrantIds;const count=p.crossPairs.filter(pair=>pair.some(id=>owner.get(id)===g.groupId)).length;fail(count===members.length%2-Number(Boolean(g.byeId)), 'Cross-group pairings must use exactly one character from each odd group without a bye.');}
  p.manualSelection=true;return p;
 }
 p.pairs=editor.pairs.map(pair=>[...pair]);
 fail(editor.format==='swiss'&&!left.length,'Every available character must be paired.');p.manualSelection=true;
 return p;
}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=id=>esc(heroById.get(id)?.name??id);
export function manualPairingPanel(preview,groups=[]){
 if(!preview.editor)return '<button data-action="manual-start">Choose pairings manually</button>';
 const e=preview.editor,left=available(e),full=e.pairs.length===e.required,owner=id=>groups.find(g=>g.entrantIds.includes(id))?.name;
 return `<section class="group-card manual-pairing"><h3>Manual pairings (${e.pairs.length}/${e.required})</h3><p class="muted">Choose two characters from the pool, then add the pairing. Remove any pairing to return its characters to the pool. ${e.format==='cross'?'The selected actual bye is reserved. Only odd groups without a bye may send one character to another group.':'The selected bye, if any, is reserved. Existing repeat and bye rules still apply.'}</p><div class="allocation-chips">${left.map(id=>`<button data-action="manual-select" data-id="${esc(id)}" class="allocation-chip${e.selected.includes(id)?' chosen':''}" aria-pressed="${e.selected.includes(id)}" ${full||e.selected.length===2&&!e.selected.includes(id)?'disabled':''}>${portrait(id)}${name(id)}${e.format==='cross'?` <small>(${esc(owner(id))})</small>`:''}</button>`).join('')||'<small>No characters remaining.</small>'}</div><div class="row"><button data-action="manual-add" ${e.selected.length!==2||full?'disabled':''}>Add pairing</button></div>${e.pairs.map((pair,i)=>`<div class="row spread"><span>${name(pair[0])} vs ${name(pair[1])}</span><button data-action="manual-remove" data-index="${i}">Remove</button></div>`).join('')}<div class="row"><button data-action="manual-apply" class="primary" ${!full?'disabled':''}>Use these pairings</button><button data-action="manual-cancel">Cancel manual selection</button></div></section>`;
}
