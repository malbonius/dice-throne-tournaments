// Searchable, bounded tournament selection. No persisted state or dependencies.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=t=>t.name?.trim()||'Untitled tournament';
const day=t=>Number.isFinite(Date.parse(t.updatedAt))?new Date(t.updatedAt).toLocaleDateString('en-GB'):'Unknown date';
const PAGE_SIZE=8;
export function tournamentPage(tournaments,query='',page=0){
 const terms=query.trim().toLocaleLowerCase('en-GB').split(/\s+/).filter(Boolean);
 const found=tournaments.filter(t=>{const hay=(name(t)+' '+day(t)).toLocaleLowerCase('en-GB');return terms.every(q=>hay.includes(q));}).sort((a,b)=>(Date.parse(b.updatedAt)||0)-(Date.parse(a.updatedAt)||0)||String(a.id).localeCompare(String(b.id)));
 const pages=Math.max(1,Math.ceil(found.length/PAGE_SIZE)),index=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));
 return {items:found.slice(index*PAGE_SIZE,(index+1)*PAGE_SIZE),total:found.length,page:index,pages};
}
export function pickerResults(tournaments,selected,query='',page=0){
 const p=tournamentPage(tournaments,query,page);
 return `<p class="muted picker-count" role="status">${p.total?`${p.page*PAGE_SIZE+1}–${p.page*PAGE_SIZE+p.items.length} of ${p.total} tournaments`:'No matching tournaments.'}</p>${p.items.map(t=>`<button type="button" class="picker-option ${selected===t.id?'picker-selected':''}" data-picker-choice="${esc(t.id)}" aria-pressed="${selected===t.id}"><strong>${esc(name(t))}</strong><small>Updated ${esc(day(t))} · ${esc(t.entrantIds?.length??0)} characters${tournaments.filter(x=>name(x)===name(t)).length>1?' · ID '+esc(String(t.id).slice(0,8)):''}</small></button>`).join('')}${p.pages>1?`<div class="row spread picker-pages"><button type="button" data-picker-page="${p.page-1}" ${p.page===0?'disabled':''}>Previous</button><small>Page ${p.page+1} of ${p.pages}</small><button type="button" data-picker-page="${p.page+1}" ${p.page===p.pages-1?'disabled':''}>Next</button></div>`:''}`;
}
export function tournamentPicker(tournaments,selected,{id,allowAll=false,disabled=false}={}){
 const t=tournaments.find(t=>t.id===selected),label=t?name(t):selected?'Tournament unavailable':allowAll?'All tournaments':'Choose tournament';
 if(disabled)return `<p class="muted">Tournament selection unavailable for standalone matches.</p>`;
 return `<details class="tournament-picker" data-tournament-picker="${esc(id)}" data-picker-selected="${esc(selected)}"><summary><span>${esc(label)}${t?`<small> · ${esc(day(t))}</small>`:''}</span></summary><label>Search tournaments<input type="search" data-picker-search placeholder="Search by name or updated date" autocomplete="off"></label>${allowAll?'<button type="button" class="picker-option" data-picker-choice="">All tournaments</button>':''}<div data-picker-results>${pickerResults(tournaments,selected)}</div></details>`;
}
export function bindTournamentPicker(root,getTournaments,onChoose){
 const update=(picker,page=0)=>{picker.querySelector('[data-picker-results]').innerHTML=pickerResults(getTournaments(picker.dataset.tournamentPicker),picker.dataset.pickerSelected,picker.querySelector('[data-picker-search]').value,page);};
 root.addEventListener('input',e=>{if(!e.target.matches('[data-picker-search]'))return;update(e.target.closest('[data-tournament-picker]'));});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-picker-choice],[data-picker-page]');if(!b||b.disabled)return;const picker=b.closest('[data-tournament-picker]');if(!picker)return;if(b.hasAttribute('data-picker-page')){update(picker,Number(b.dataset.pickerPage));picker.querySelector('[data-picker-results] [data-picker-choice]')?.focus({preventScroll:true});return;}const id=b.dataset.pickerChoice;if(id&&!getTournaments(picker.dataset.tournamentPicker).some(t=>t.id===id))return;onChoose(picker.dataset.tournamentPicker,id);});
}
// Do not silently fall back to all records when a particular tournament is missing.
export function csvScope(mode,id,tournaments){if(mode==='all'||mode==='standalone')return mode;if(mode==='tournament'&&id&&tournaments.some(t=>t.id===id))return id;throw Error('Choose a tournament before downloading.');}
