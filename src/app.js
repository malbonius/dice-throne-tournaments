import {entryPoolController} from './entry-pool-ui.js';
import {applyEntryPool,allocateEntryPool,entryPoolData,allocationSummary} from './entry-pool.js';
import {RECORD_PAGE_SIZE,DEFAULT_TOURNAMENT_FILTER,TOURNAMENT_FILTERS,tournamentRecords,recordPage} from './record-lists.js';
import {startManual,selectManual,addManualPair,removeManualPair,manualProposal} from './manual-pairing.js';
import {fixtureQueue,fixtureForShortcut,nextAction} from './sequence.js';
import {fixtureEditable} from './swiss.js';
import './integration.js';
import {inspectResult,commitResult} from './result-import.js';
import {portrait} from './portraits.js';
import {exportTournament,inspectTournamentImport,importTournament,transferSummary} from './tournament-transfer.js';
import {tournamentPicker,bindTournamentPicker,csvScope} from './tournament-picker.js';
import {CSV_TYPES,exportCSV,downloadCSV} from './csv.js';
import {statsController} from './statistics-ui.js';
import {setOpeningChoice,finaliseOpeningSeeds,restoreOpeningAllocation} from './statistics.js';
import {FORMATS,setFormat,syncFormat,fixedProposal,commitFixed,configureBracket,singleBracket,redrawOpening} from './formats.js';
import {saveTemplate,fromTemplate} from './domain.js';
import {latestStage,stageView,stageMatches,stageComplete,qualificationPlan,stageLocked,remainingEntrants} from './stages.js';
import {defaultPolicy,readPolicy,qualificationPanel,stageNavigation,qualificationHistory,stageDisplayName} from './stage-ui.js';
import {addStage,cancelStage,applyStageChange,saveAdvancePlan} from './domain.js';
import {proposeCrossRound,commitCrossRound,discardCrossRound,proposeRound,commitRound,discardRound,tournamentComplete,swapPreview,TIEBREAKERS,BYE_ADJUSTMENTS} from './swiss.js';
import {fixtureShortcuts,tournamentView} from './swiss-ui.js';
import {matchController} from './match-ui.js';
import {sets,heroes,heroById} from './catalogue.js';
import {VERSION,jsonExportFilename,empty,newTournament,bySet,randomGroups,shuffle,group,setEntrants,move,allocationLocation,moveGroupEntrants,swapGroupSelections,workload,validate,validateBackup,prepareRestore,recommend,now,tournamentDeletionPlan,deleteTournaments} from './domain.js';
import {load,save,readRaw,sameRecords} from './storage.js';
import {backupSettings} from './backup-settings.js';
import {hasNewRecordedGame} from './backup-sync.js';
import {prepareBackupMerge} from './backup-merge.js';
import {groups,scoring,review,tiebreakerSummary} from './config-ui.js';
const root=document.querySelector('#app'),status=document.querySelector('#save-status');
const defaultKnockoutSeeding=()=>({byePriority:"seedOrder",separateWinners:false});
let qualKnockoutSeeding=defaultKnockoutSeeding();
let selectedStage=null,qualPolicy=null,qualPlan=null,qualError=null,qualName="Championship",qualCarry={mode:"reset",bonus:0},qualRounds=0,qualFormat="swiss",selectRemaining=false,showAdvance=null;
function resetQualification(){qualKnockoutSeeding=defaultKnockoutSeeding();showAdvance=null;qualPolicy=null;qualPlan=null;qualError=null;qualName="Championship";qualCarry={mode:"reset",bonus:0};qualRounds=0;qualFormat="swiss";selectRemaining=false;}
function loadPlan(s){if(!qualPolicy&&s?.advancePlan&&!stageLocked(current(),s)){const p=s.advancePlan;qualPolicy=structuredClone(p.policy);qualName=p.name;qualCarry=structuredClone(p.carry);qualRounds=p.rounds;qualFormat=p.format??"swiss";qualKnockoutSeeding=p.knockoutSeeding??defaultKnockoutSeeding();}}
function readAdvance(s){
 qualName=root.querySelector('#qual-name').value;
 qualPolicy=readPolicy(root,s);
 qualFormat=root.querySelector('#qual-format').value;
 qualCarry={mode:root.querySelector('#qual-carry').value,bonus:Number(root.querySelector('#qual-bonus')?.value??0)};
 if(qualFormat==='knockout'&&!['reset','seeding'].includes(qualCarry.mode))qualCarry={mode:'reset',bonus:0};
 qualRounds=qualFormat==='swiss'?Number(root.querySelector('#qual-rounds')?.value??0):0;
 const byes=root.querySelector('#qual-knockout-byes');
 if(byes)qualKnockoutSeeding={byePriority:byes.value,separateWinners:root.querySelector('#qual-separate-winners').checked};
 return {name:qualName,policy:qualPolicy,carry:qualCarry,rounds:qualRounds,format:qualFormat,
  ...(qualFormat==='knockout'?{knockoutSeeding:qualKnockoutSeeding}:{})};
}

const blankAllocation=(stage=null,signature=null)=>({stage,signature,ids:[],swap:false,targets:[]});
let allocation=blankAllocation(),tournamentFilter=DEFAULT_TOURNAMENT_FILTER,tournamentLimit=RECORD_PAGE_SIZE;
const selectedTournamentIds=new Set();
const clearTournamentSelection=()=>{manageTournaments=false;selectedTournamentIds.clear();};
let csvMode="all",csvTournament="",csvType="matches",transferTournament="";
const toggleId=(ids,id)=>ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
let selectedGroup=null,preview=null,matchReturn=null,manageTournaments=false;
let data=empty(),view='tournaments',selected=null,step=0,busy=false,ready=false,storageFailed=false,storageError='',pending=Promise.resolve();
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(action,text,cls='',attrs='')=>`<button data-action="${action}" class="${cls}" ${attrs}>${text}</button>`;
const current=()=>data.tournaments.find(t=>t.id===selected);
const shownStage=t=>t?.stages.find(s=>s.id===selectedStage)??(t?latestStage(t):null);
const inSetup=t=>t?.status==='draft'||(t?.status==='active'&&shownStage(t)?.configurationPending);
function mutateStage(d,fn){const t=d.tournaments.find(x=>x.id===selected);applyStageChange(d,selected,shownStage(t)?.id,fn);}
const opt=(v,label,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(label)}</option>`;
const stat=(n,label)=>`<div><div class="stat">${n}</div><small>${label}</small></div>`;
const date=s=>new Date(s).toLocaleDateString('en-GB');
function download(obj,name){const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function change(fn, redraw=true, {recordedGame=false, driveCopy}={}) {
 const task = pending.then(async () => {
  if (!ready || storageFailed) return false;
  busy=true;
  const previous = data;
  const next = driveCopy?.data ?? structuredClone(previous);
  status.textContent='Saving…';
  try {
   if (driveCopy) {
    if (view!=='settings' || !sameRecords(previous, driveCopy.expected)) throw Error('Local records changed. Open Settings and sync again.');
   } else fn(next);
   await save(next,previous,{keepPrevious:Boolean(driveCopy),requireMissing:driveCopy?.expected===null});
   data=next;
   status.textContent='Saved locally';
   if (recordedGame && hasNewRecordedGame(previous,next)) backups.afterResult();
   return true;
  } catch (error) {
   status.textContent='Not saved';
   if (driveCopy) throw error;
   alert(error.message||'Unable to save.');
   return false;
  } finally {
   busy=false;
   if(redraw) render();
  }
 });
 pending=task.catch(console.error);
 return task;
}
const backups=backupSettings({
 root, esc, download,
 async latest() {
  await pending;
  const raw=await readRaw();
  return raw===undefined ? null : validateBackup(raw);
 },
 async replaceLocal(data,expected) {
  if (!await change(null,true,{driveCopy:{data,expected}})) throw Error('Local records could not be updated.');
 }
});

function backupMergeControls(){
 return `<section class="settings-section"><h3>Merge from backup</h3>
  <p>Add standalone matches from a full backup. Existing records are kept.</p>
  <label class="check"><input type="checkbox" id="merge-completed-tournaments"> Include completed tournaments</label>
  ${btn('merge-backup','Choose backup to merge')}
  <input id="merge-backup-file" type="file" accept=".json,application/json" hidden>
 </section>`;
}

async function mergeBackupFile(file, includeCompleted){
 const raw=JSON.parse(await file.text());
 await pending;
 const reviewed=data;
 const {merged,report}=prepareBackupMerge(reviewed,raw,{includeCompleted});
 const additions=[
  `Standalone matches to add: ${report.standaloneMatches}`,
  `Completed tournaments to add: ${report.tournaments}`
 ];
 if(report.tournaments)additions.push(`Tournament fixtures to add: ${report.tournamentMatches}`);
 const skipped=[
  ['Existing match or tournament IDs kept',report.existing],
  ['Records skipped due to conflicting IDs or game receipts',report.conflicts],
  ['Unfinished tournaments skipped',report.unfinished],
  ['Completed tournaments left out',report.excludedCompleted],
  ['Templates left out',report.templates]
 ].filter(([,count])=>count).map(([label,count])=>`${label}: ${count}`);
 const summary=[...additions,...skipped].join('\n');
 if (!report.standaloneMatches&&!report.tournaments) {
  alert(`No new records to add.\n\n${summary}`);
  return;
 }
 if (!confirm(`Merge this backup?\n\n${summary}`)) return;
 const saved=await change(d=>{
  if(data!==reviewed)throw Error('Local records changed since the preview. Choose the backup again to review.');
  Object.assign(d,merged);
 });
 if(saved)alert(`Backup merged.\n\nStandalone matches added: ${report.standaloneMatches}\nCompleted tournaments added: ${report.tournaments}`);
}

function returnFromMatch(){
 const origin=matchReturn;
 if(!origin)return false;
 matchReturn=null;
 if(origin.statisticsScroll!==undefined){
  view='statistics';
  render();
  window.scrollTo(0,origin.statisticsScroll);
 }else{
  view='tournaments';
  selected=origin.t;
  selectedGroup=origin.g;
  selectedStage=origin.s;
  render();
 }
 return true;
}
const matchUI=matchController({root,getData:()=>data,getLatestData:async()=>{await pending;return load();},commit:(fn,options)=>change(fn,false,options),refresh:render,isActive:()=>view==='matches',onReturn:returnFromMatch});
const statsUI=statsController({root,getData:()=>data,refresh:render,isActive:()=>view==='statistics',
 openMatch:id=>{const match=data.matches.find(m=>m.id===id);if(match)openFixture(match,{statisticsScroll:window.scrollY});}});
bindTournamentPicker(root,picker=>picker==='statistics'?statsUI.tournaments():data.tournaments,(picker,id)=>{if(view==='settings'&&picker==='csv'){csvTournament=id;render();}else if(view==='settings'&&picker==='transfer'){transferTournament=id;render();}else if(view==='statistics'&&picker==='statistics'){statsUI.chooseTournament(id);render();}});
const edit=(fn,redraw=true)=>{const id=selected;return change(d=>{const t=d.tournaments.find(x=>x.id===id);if(!t||!inSetup(t))throw Error('Only drafts can be edited.');const before=JSON.stringify([shownStage(t).format,shownStage(t).groups.map(g=>[g.id,g.entrantIds])]);if(t.status==='draft'){fn(t);syncFormat(t.stages[0]);}else{const s=shownStage(t),p=stageView(t,s);fn(p);syncFormat(p.stages[0]);t.stages[t.stages.findIndex(x=>x.id===s.id)]=p.stages[0];}const after=shownStage(t);if(before!==JSON.stringify([after.format,after.groups.map(g=>[g.id,g.entrantIds])]))delete after.advancePlan;t.updatedAt=now();},redraw);};
const poolUI=entryPoolController({root,getData:()=>data,getTournament:current,refresh:render,
 isActive:()=>view==='tournaments'&&step===0&&current()?.status==='draft',
 apply:async(id,plan)=>{
  const expected=data;
  if(view!=='tournaments'||step!==0||selected!==id)return false;
  const ok=await edit(t=>{if(data!==expected||t.id!==id)throw Error('Draft or historical data changed. Regenerate the preview.');applyEntryPool(t,plan);},false);
  if(ok&&selected===id&&view==='tournaments'){step=1;allocation=blankAllocation();window.scrollTo(0,0);}
  return ok;
 }});
function home(){const page=recordPage(tournamentRecords(data.tournaments,data.matches,tournamentFilter),tournamentLimit),visible=page.visible;return `<div class="row spread"><div><h1>Tournaments</h1><p class="muted">Create and organise your competitions.</p></div>${btn('new','+ New tournament','primary')}</div>${data.templates.length?`<details class="panel"><summary>Saved templates (${data.templates.length})</summary>${data.templates.map(p=>`<div class="group-card"><strong>${esc(p.name)}</strong><p>${esc(FORMATS[p.config.stages[0].format])} · ${p.config.entrantIds.length} characters</p><div class="row">${btn('use-template','Create from template','primary',`data-id="${esc(p.id)}"`)}${btn('delete-template','Delete','danger',`data-id="${esc(p.id)}"`)}</div></div>`).join('')}</details>`:''}${data.tournaments.length?`<label class="tournament-filter">Show tournaments<select id="tournament-filter">${TOURNAMENT_FILTERS.map(([v,n])=>opt(v,n,tournamentFilter)).join('')}</select></label><p class="muted">Showing ${visible.length} of ${page.total} matching tournaments (${data.tournaments.length} total) · most recently updated first</p><div class="row cleanup-controls">${btn('manage-tournaments',manageTournaments?'Cancel selection':'Select multiple')}${manageTournaments?btn('delete-selected-tournaments','Delete selected','danger'):''}</div>`:''}${data.tournaments.length?visible.map(t=>{const w=workload(t);return `<article class="panel">${manageTournaments?`<label class="check cleanup-check"><input type="checkbox" data-delete-tournament="${esc(t.id)}" ${selectedTournamentIds.has(t.id)?'checked':''}> Select ${esc(t.name||'Untitled tournament')}</label>`:''}<div class="row spread"><h2>${esc(t.name||'Untitled tournament')}</h2><span class="tag">${esc(t.status==='active'?(t.stages.some(s=>s.configurationPending)?'Stage setup':tournamentComplete(t,data.matches)?(t.stages.some(s=>s.advancePlan&&!stageLocked(t,s))?'Awaiting advancement':'Completed'):'Active'):t.status)}</span></div><div class="grid">${stat(t.entrantIds.length,'Characters')}${stat(t.stages.length,'Stages')}${stat(w.matches,'Planned matches')}</div><p class="muted">Updated ${esc(date(t.updatedAt))}</p><div class="row">${btn('open',t.status==='draft'||t.stages.some(s=>s.configurationPending)?'Continue setup':'View tournament','primary',`data-id="${esc(t.id)}"`)}${btn('delete-tournament','Delete','danger',`data-id="${esc(t.id)}" aria-label="Delete ${esc(t.name||'Untitled tournament')}"`)}</div></article>`;}).join('')+(page.remaining?`<div class="row record-more">${btn('show-more-tournaments','Show more ('+page.nextCount+')')}</div>`:'')||'<section class="panel">No tournaments match this filter.</section>':'<section class="panel"><h2>Your first tournament</h2><p>All 45 characters are ready to select. Start with selected catalogue sets, or build your own groups.</p><p class="muted">Standalone matches are available in Matches. Swiss tournaments can now be played.</p></section>'}`;}
function entrants(t){
 const n=t.entrantIds.length;
 return `<section class="panel setup-panel"><label>Tournament name<input id="t-name" maxlength="120" value="${esc(t.name)}" placeholder="Grand Championship I"></label></section>${poolUI.isOpen(t)?`<section class="panel">${poolUI.render(t)}</section>`:`<section class="panel setup-panel"><div class="row spread"><h2>Entry pool</h2><span class="tag">${n} / 45 selected</span></div><p class="muted">Build an entry pool automatically using statistics and other criteria, or select characters yourself.</p><div class="setup-pool-launch">${poolUI.render(t)}</div><hr><h3>Manual selection</h3><div class="setup-button-grid setup-manual-actions">${btn('all','Select all')}${btn('none','Clear selection')}</div>
 <details class="setup-disclosure" data-setup-disclosure="quick-random"><summary>Quick random selection</summary><div class="setup-inline-action"><label>Random subset size<input id="random-size" type="number" min="2" max="45" value="16"></label>${btn('random-entrants','Select random')}</div><p class="muted setup-help">Replaces the selected pool with a random subset of all 45 characters.</p></details></section>
 <section class="panel setup-panel"><h2>Characters by set</h2><p class="muted">Open a set to view or change individual selections.</p>${sets.map(set=>{const count=set.heroes.filter(h=>t.entrantIds.includes(h.id)).length;return `<details class="set setup-disclosure setup-set" data-setup-disclosure="set-${set.id}"><summary><span>${esc(set.name)}</span><span class="tag">${count}/${set.heroes.length}</span></summary><div class="setup-disclosure-body"><div class="row">${btn('set-toggle',count===set.heroes.length?'Clear set':'Select set','',`data-id="${set.id}"`)}</div><div class="hero-list">${set.heroes.map(h=>`<label class="check"><input type="checkbox" data-hero="${h.id}" ${t.entrantIds.includes(h.id)?'checked':''}>${portrait(h.id)}<span>${esc(h.name)}</span></label>`).join('')}</div></div></details>`;}).join('')}</section>`}`;
}
const setupPages=new Map();
function saveSetupView(){
 const page=root.querySelector('[data-setup-page]');if(!page)return;
 const state={open:{},choices:{}};
 for(const el of page.querySelectorAll('details[data-setup-disclosure]'))state.open[el.dataset.setupDisclosure]=el.open;
 for(const el of page.querySelectorAll('[data-setup-choice]'))state.choices[el.id]=el.value;
 setupPages.set(page.dataset.setupPage,state);
}
function updateAllocationHelp(el){
 const bracket=el.id==='bracket-allocation-method',help=root.querySelector(bracket?'#bracket-allocation-help':'#group-allocation-help');
 if(help)help.textContent=allocationSummary(bracket?'knockout':shownStage(current())?.format,el.value);
}
function restoreSetupView(){
 const page=root.querySelector('[data-setup-page]'),state=page&&setupPages.get(page.dataset.setupPage);if(!state)return;
 for(const el of page.querySelectorAll('details[data-setup-disclosure]'))if(Object.hasOwn(state.open,el.dataset.setupDisclosure))el.open=state.open[el.dataset.setupDisclosure];
 for(const el of page.querySelectorAll('[data-setup-choice]')){const choice=state.choices[el.id];if([...el.options].some(o=>o.value===choice)){el.value=choice;updateAllocationHelp(el);}}
}
function liveTournament(t,s){
 const matches=stageMatches(s,data.matches),history=stageLocked(t,s);
 const displayed={...stageView(t,s),stages:[{...s,name:stageDisplayName(t,s)}]};
 if(selectedGroup)return tournamentView(displayed,matches,selectedGroup,preview,{history});

 loadPlan(s);
 const eligible=remainingEntrants(t,s),canAdvance=t.status==='active'&&eligible.length>=2;
 const advanceOpen=canAdvance&&(showAdvance??Boolean(s.advancePlan&&!history));
 const management=[
  !history&&t.status==='active'&&!s.advancePlan&&!s.groups.some(g=>g.rounds.length)?btn('reopen','Reopen as draft'):'',
  !history?btn('archive',t.status==='archived'?'Restore':'Archive'):'',
  s===t.stages[0]?btn('save-template','Save first stage as template'):'',
  canAdvance?btn('toggle-advance',advanceOpen?'Hide next-stage options':stageComplete(s,matches)?'Advance to another stage':'Plan another stage'):'',
 ].join('');
 const tools=(t.stages.length>1?stageNavigation(t,s.id,data.matches,{compact:true}):'')+qualificationHistory(s)
  +(management?`<details class="panel tournament-options" ${advanceOpen?'open':''}><summary>Tournament options</summary><div class="row">${management}</div></details>`:'')
  +(advanceOpen?qualificationPanel(s,matches,qualPolicy??defaultPolicy(s),qualPlan,qualError,qualName,{carry:qualCarry,rounds:qualRounds,format:qualFormat,knockoutSeeding:qualKnockoutSeeding,eligible,hasChildren:history,selectRemaining}):'');
 return tournamentView(displayed,matches,null,preview,{history,shortcuts:fixtureShortcuts(s,fixtureQueue(t,s,matches)),tools});
}
function detail(t){
 const s=shownStage(t),p=stageView(t,s),pendingStage=t.status!=='draft'&&inSetup(t);
 if(!inSetup(t))return liveTournament(t,s);
 if(pendingStage&&step===0)step=1;if(step===0&&poolUI.isOpen(t))return `${btn('back','← Tournaments')}<h1 style="margin-top:16px">${esc(t.name||'New tournament')}</h1>${entrants(p)}`;const labels=['Entrants',s.format==='knockout'?'Format & bracket':'Format & groups','Match rules','Review'];
 const descriptions=['Choose who will take part.','Choose how the tournament is organised and confirm its groups or seeds.','Set match, scoring and pairing rules.','Check the entire configuration before starting.'];
 const first=pendingStage?1:0,number=step-first+1,total=4-first;
 return `${btn('back','← Tournaments')}<h1 style="margin-top:16px">${esc(t.name||'New tournament')}${pendingStage?' · '+esc(s.name):''}</h1>${pendingStage?stageNavigation(t,s.id,data.matches):''}${pendingStage?`<p class="notice">${p.entrantIds.length} qualified characters. Membership is fixed; choose the format and configure its rules.</p>`:''}
 <div data-setup-page="${esc(s.id)}-${step}"><section class="setup-progress" aria-label="Tournament setup"><p class="setup-step-counter">Step ${number} of ${total}</p><div class="stepbar setup-stepbar">${labels.map((n,i)=>i<first?'':btn('step',`${i-first+1}. ${n}`,i===step?'current':'',`data-step="${i}" ${i===step?'aria-current="step"':''}`)).join('')}</div><p class="muted">${descriptions[step]}</p></section>
 ${[entrants,groups,scoring,review][step](p,allocation)}
 <div class="setup-footer"><p class="muted">${step<3?'Next: '+labels[step+1]:'Your draft is saved until you finalise.'}</p><div class="footer-actions">${step>first?btn('previous','Previous'):btn('back','Save & close')}${step<3?btn('next','Next','primary'):btn('back','Save & close')}</div></div>
 <details class="setup-disclosure setup-draft-actions" data-setup-disclosure="draft-actions"><summary>Draft management</summary>${pendingStage?btn('cancel-stage','Cancel pending stage','danger'):btn('delete','Delete draft','danger')}</details></div>`;
}


function settings(){
 if (!data.tournaments.some(t=>t.id===transferTournament)) transferTournament='';
 if (!data.tournaments.some(t=>t.id===csvTournament)) csvTournament='';
 const expanded = new Set([...root.querySelectorAll('details[data-settings-group][open]')]
  .map(detail=>detail.dataset.settingsGroup));
 const open = group=>expanded.has(group)?'open':'';
 return `<h1>Settings</h1>
  <div class="settings">
   <details class="panel settings-group" data-settings-group="local" ${open('local')}>
    <summary><span>Local backups and storage<small>Export, restore or merge backups</small></span></summary>
    <div class="settings-content">
     <section class="settings-section">
      <h3>Full backup</h3>
      <p class="muted">Export regularly. Clearing site data can remove all tournaments and matches from this device.</p>
      <div class="row">${btn('export','Export full backup','primary')}${btn('import','Restore backup')}</div>
      <input id="backup-file" type="file" accept=".json,application/json" hidden>
     </section>
     ${backupMergeControls()}
     <div data-storage-settings>${backups.storageHTML()}</div>
    </div>
   </details>
   <details class="panel settings-group" data-settings-group="drive" ${open('drive')}>
    <summary><span>Google Drive backup<small>Sync devices and manage automatic backups</small></span></summary>
    <div class="settings-content" data-drive-settings>${backups.driveHTML()}</div>
   </details>
   <details class="panel settings-group" data-settings-group="transfer" ${open('transfer')}>
    <summary><span>Transfers and CSV exports<small>Move a tournament or export spreadsheet data</small></span></summary>
    <div class="settings-content">
     <section class="settings-section">
      <h3>Individual tournament</h3>
      <p class="muted">Transfer one tournament with all its stages, fixtures and results.</p>
      ${tournamentPicker(data.tournaments,transferTournament,{id:'transfer'})}
      <div class="row">${btn('export-tournament','Export tournament JSON','primary',transferTournament?'':'disabled')}${btn('import-tournament','Import tournament JSON')}</div>
      <input id="tournament-file" type="file" accept=".json,application/json" hidden>
     </section>
     <section class="settings-section">
      <h3>Offline game result file</h3>
      <p class="muted">Import a full result exported by Dice Throne Offline when its event history exceeds the safe link size. Linked fixtures and duplicate protection use the normal result review.</p>
      ${btn('import-offline-result','Import Offline game result')}
      <input id="offline-result-file" type="file" accept=".json,application/json" hidden>
     </section>
     <section class="settings-section">
      <h3>CSV exports</h3>
      <label>Records to export<select id="csv-scope">${opt('all','All records',csvMode)}${opt('standalone','Standalone matches only',csvMode)}${opt('tournament','Specific tournament',csvMode)}</select></label>
      ${csvMode==='tournament'?tournamentPicker(data.tournaments,csvTournament,{id:'csv'}):''}
      <label>Export type<select id="csv-type">${Object.entries(CSV_TYPES).map(([v,n])=>opt(v,n,csvType)).join('')}</select></label>
      <p class="muted">Match exports include outstanding fixtures. Game exports include recorded games in unfinished series. Statistics include completed series only. Elo and achievements are all-time.</p>
      ${btn('export-csv','Download CSV','primary',csvMode==='tournament'&&!csvTournament?'disabled':'')}
     </section>
    </div>
   </details>
   <footer class="settings-about">
    <strong>Version ${VERSION}</strong>
    <p id="offline-state">Checking offline cache…</p>
    <p>Install using your browser’s Add to Home Screen or Install app option.</p>
    <a href="${DTBridge.GAME_URL}">Open Dice Throne Offline</a>
   </footer>
  </div>`;
}
function render(){document.querySelectorAll('[data-nav]').forEach(b=>{b.classList.toggle('active',b.dataset.nav===view);if(b.dataset.nav===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});if(!ready){root.innerHTML='<section class="panel">Opening local storage…</section>';return;}if(storageFailed){root.innerHTML=`<section class="panel notice error"><p>Local storage could not be opened safely. No data has been overwritten.</p><p>${esc(storageError)}</p><p>Export the original stored record for recovery if available. This is not a validated backup. Do not clear site data.</p>${btn('recovery-export','Export raw recovery record')}${btn('recovery-reload','Reload app')}</section>`;return;}saveSetupView();const t=current();if(t&&t.status!=='draft'&&inSetup(t)&&step===0)step=1;poolUI.sync(t);const allocationStage=view==='tournaments'&&inSetup(t)&&step===1&&shownStage(t)?.format!=='knockout'?shownStage(t)?.id:null;const allocationSignature=allocationStage?JSON.stringify([shownStage(t).format,stageView(t,shownStage(t)).entrantIds,shownStage(t).groups.map(g=>[g.id,g.entrantIds])]):null;if(!allocationStage||allocation.stage!==allocationStage||allocation.signature!==allocationSignature)allocation=blankAllocation(allocationStage,allocationSignature);root.innerHTML=view==='tournaments'?(t?detail(t):home()):view==='characters'?`<h1>Characters</h1><p class="muted">45 characters · 7 catalogue sets</p>${sets.map(s=>`<section class="panel"><h2>${esc(s.name)}</h2><div class="catalogue-grid">${s.heroes.map(h=>`<button class="catalogue-entry" data-action="character-profile" data-id="${esc(h.id)}">${portrait(h.id,'medium')}<span class="hero-label">${esc(h.name)}</span></button>`).join('')}</div></section>`).join('')}`:view==='settings'?settings():view==='matches'?matchUI.render():statsUI.render();restoreSetupView();if(view==='settings'){backups.opened();const el=document.querySelector('#offline-state');if(!('serviceWorker'in navigator)){el.textContent='Offline cache unavailable in this browser.';}else navigator.serviceWorker.getRegistration().then(r=>{if(el.isConnected)el.textContent=r?.active?'Offline application cache installed.':'Offline cache not active yet; use HTTPS or localhost.';});}}
async function action(a,b){await pending;const t=current(),s=shownStage(t),gs=s?.groups;if(busy)return;if(storageFailed){if(a==='recovery-reload')location.reload();else if(a==='recovery-export'){try{const raw=await readRaw();if(raw===undefined)throw Error('No stored record was found.');download(raw,jsonExportFilename('dt-raw-recovery'));}catch(e){alert(e.message||'Unable to read stored data.');}}return;}switch(a){case'character-profile':view='statistics';statsUI.open(b.dataset.id);render();window.scrollTo(0,0);break;case'bracket-seed-up':case'bracket-seed-down':{const i=Number(b.dataset.index),j=i+(a==='bracket-seed-up'?-1:1);if(!inSetup(t)||s.format!=='knockout'||!Number.isInteger(i))break;await edit(p=>{const seed=p.stages[0].groups[0]?.entrantIds;if(seed?.[i]&&seed[j])[seed[i],seed[j]]=[seed[j],seed[i]];});root.querySelector('details[data-manual-seeds]')?.setAttribute('open','');break;}case'save-template':{const label=prompt('Template name',t.name);if(label!==null)await change(d=>saveTemplate(d,d.tournaments.find(x=>x.id===selected),label));break;}case'use-template':{let fresh;const ok=await change(d=>{fresh=fromTemplate(d,b.dataset.id);},false);if(ok){clearTournamentSelection();tournamentFilter=DEFAULT_TOURNAMENT_FILTER;tournamentLimit=RECORD_PAGE_SIZE;selected=fresh.id;selectedStage=null;selectedGroup=null;preview=null;resetQualification();step=0;render();}break;}case'delete-template':if(confirm('Delete this template? Existing tournaments are unaffected.'))await change(d=>{d.templates=d.templates.filter(p=>p.id!==b.dataset.id);});break;case'new':{selectedStage=null;resetQualification();clearTournamentSelection();const fresh=newTournament();await change(d=>d.tournaments.push(fresh));if(data.tournaments.some(x=>x.id===fresh.id)){tournamentFilter=DEFAULT_TOURNAMENT_FILTER;tournamentLimit=RECORD_PAGE_SIZE;selected=fresh.id;step=0;render();}break;}case'open':selectedStage=null;resetQualification();clearTournamentSelection();selectedGroup=null;preview=null;selected=b.dataset.id;selectedStage=current()?.stages.find(s=>s.configurationPending)?.id??null;step=0;render();break;case'back':selectedStage=null;resetQualification();selectedGroup=null;preview=null;selected=null;render();break;case'step':step=Number(b.dataset.step);render();window.scrollTo(0,0);break;case'next':step=Math.min(3,step+1);render();window.scrollTo(0,0);break;case'previous':step=Math.max(0,step-1);render();window.scrollTo(0,0);break;case'all':await edit(t=>setEntrants(t,heroes.map(h=>h.id)));break;case'none':await edit(t=>setEntrants(t,[]));break;case'set-toggle':{const ids=sets.find(s=>s.id===b.dataset.id).heroes.map(h=>h.id);await edit(t=>setEntrants(t,ids.every(id=>t.entrantIds.includes(id))?t.entrantIds.filter(id=>!ids.includes(id)):[...t.entrantIds,...ids]));break;}case'random-entrants':{const n=Number(document.querySelector('#random-size').value);if(!Number.isInteger(n)||n<2||n>45)return alert('Choose 2–45 characters.');await edit(t=>setEntrants(t,shuffle(heroes.map(h=>h.id)).slice(0,n)));break;}case'combine-bracket':await edit(t=>configureBracket(t.stages[0],t.entrantIds));break;case'shuffle-bracket':await edit(t=>{const g=configureBracket(t.stages[0],t.entrantIds);g.entrantIds=shuffle(g.entrantIds);});break;case'allocate-hero':{const id=b.dataset.id;if(!inSetup(t)||s.format==='knockout'||step!==1)break;const p=stageView(t,s);if(!p.entrantIds.includes(id))break;if(allocation.swap){const loc=allocationLocation(p,id),source=allocationLocation(p,allocation.ids[0]);if(loc===source||allocation.targets.length&&loc!==allocationLocation(p,allocation.targets[0])||!allocation.targets.includes(id)&&allocation.targets.length>=allocation.ids.length)break;allocation.targets=toggleId(allocation.targets,id);}else allocation.ids=toggleId(allocation.ids,id);render();break;}
case'allocate-clear':allocation=blankAllocation(allocation.stage,allocation.signature);render();break;
case'allocate-swap':if(allocation.ids.length&&new Set(allocation.ids.map(id=>allocationLocation(stageView(t,s),id))).size===1){allocation.swap=true;allocation.targets=[];render();}break;
case'allocate-swap-back':allocation.swap=false;allocation.targets=[];render();break;
case'allocate-confirm-swap':{const first=[...allocation.ids],second=[...allocation.targets];if(allocation.swap&&first.length&&first.length===second.length&&await edit(p=>swapGroupSelections(p,first,second),false)){allocation=blankAllocation();render();}break;}
case'allocate-target':case'allocate-move':{const ids=[...allocation.ids],dest=a==='allocate-target'?root.querySelector('#allocation-target')?.value:b.dataset.id;if(!ids.length||allocation.swap||dest===undefined||dest==='__choose__')break;if(await edit(p=>moveGroupEntrants(p,ids,dest),false)){allocation=blankAllocation();render();}break;}
case'allocate-groups':case'allocate-seeds':{
 if(!inSetup(t)||step!==1)break;
 const format=s.format,bracket=a==='allocate-seeds';
 if(bracket!==(format==='knockout'))break;
 const method=root.querySelector(bracket?'#bracket-allocation-method':'#group-allocation-method')?.value;
 const count=bracket?1:Number(root.querySelector('#group-count')?.value);
 if(!method)break;
 try{
  const entrants=stageView(t,s).entrantIds;
  const bins=allocateEntryPool(entrants,{format,groupCount:count,allocation:method},entryPoolData(data,t.id));
  await edit(p=>{const stage=p.stages[0];stage.autoGroups=false;stage.groups=bins.map((ids,i)=>group(bracket?'Bracket':bins.length===1?'Main group':`Group ${i+1}`,ids));});
 }catch(err){alert(err.message);}
 break;
}case'original':case'sets':case'single':case'random-groups':{const n=Number(document.querySelector('#group-count')?.value);await edit(t=>{t.stages[0].autoGroups=false;t.stages[0].groups=a==='single'?[group('Main group',t.entrantIds)]:a==='random-groups'?randomGroups(t.entrantIds,n):bySet(t.entrantIds,a==='original');});break;}case'add-group':await edit(t=>{t.stages[0].autoGroups=false;t.stages[0].groups.push(group(`Group ${gs.length+1}`));});break;case'remove-group':await edit(t=>{t.stages[0].autoGroups=false;t.stages[0].groups=t.stages[0].groups.filter(g=>g.id!==b.dataset.id);});break;case'recommended':await edit(t=>{const g=t.stages[0].groups.find(g=>g.id===b.dataset.id);g.roundCount=recommend(g.entrantIds.length);t.stages[0].autoGroups=false;});break;case'tie-up':case'tie-down':case'tie-remove':await edit(t=>{const arr=t.stages[0].rules.tiebreakers,i=arr.indexOf(b.dataset.key);if(i<0)return;if(a==='tie-remove')arr.splice(i,1);else{const j=i+(a==='tie-up'?-1:1);if(j>=0&&j<arr.length)[arr[i],arr[j]]=[arr[j],arr[i]];}});break;case'swiss-swap':try{if(preview?.editor)break;preview=swapPreview(preview,root.querySelector('#swap-from').value,root.querySelector('#swap-to').value);render();root.querySelector('.pairing-adjust')?.setAttribute('open','');}catch(e){alert(e.message);}break;case'activate':await change(d=>{const t=d.tournaments.find(t=>t.id===selected);const s=shownStage(t);const p=stageView(t,s);if(validate(p).errors.length||s.format==='knockout'&&!singleBracket(s,p.entrantIds))throw Error('Invalid configuration.');finaliseOpeningSeeds(s,d.matches);delete s.autoGroups;if(s.configurationPending)s.configurationPending=false;t.status='active';t.updatedAt=now();});break;case'reopen':await change(d=>{const t=d.tournaments.find(t=>t.id===selected);const s=shownStage(t);if(t.status!=='active'||stageLocked(t,s)||s.advancePlan||s.groups.some(g=>g.rounds.length))throw Error('A stage with fixtures cannot be reopened.');restoreOpeningAllocation(s);if(s.qualification)s.configurationPending=true;else t.status='draft';t.updatedAt=now();});step=t.stages.length>1?1:0;render();break;case'archive':preview=null;await change(d=>{const t=d.tournaments.find(t=>t.id===selected);t.status=t.status==='archived'?'active':'archived';t.updatedAt=now();});break;case'show-more-tournaments':if(view==='tournaments'&&!selected){tournamentLimit+=RECORD_PAGE_SIZE;render();}break;case'manage-tournaments':manageTournaments=!manageTournaments;selectedTournamentIds.clear();render();break;case'delete':case'delete-tournament':case'delete-selected-tournaments':{const ids=a==='delete-selected-tournaments'?[...root.querySelectorAll('[data-delete-tournament]:checked')].map(e=>e.dataset.deleteTournament):[a==='delete'?selected:b.dataset.id];if(!ids.length){alert('Select at least one tournament.');break;}try{const plan=tournamentDeletionPlan(data,ids),label=plan.tournaments.length===1?'“'+(plan.tournaments[0].name||'Untitled tournament')+'”':plan.tournaments.length+' tournaments';if(!confirm(`Permanently delete ${label}? This removes all associated rounds, byes and ${plan.matches.length} match record(s), including results. Standalone matches are unaffected. This cannot be undone without a backup.`))break;if(await change(d=>deleteTournaments(d,ids),false)){if(ids.includes(selected)){selected=null;selectedGroup=null;preview=null;}clearTournamentSelection();render();}}catch(e){alert(e.message);}break;}case'stage-open':selectedStage=b.dataset.id;selectedGroup=null;preview=null;resetQualification();step=0;render();break;
case'toggle-advance':showAdvance=!(showAdvance??Boolean(s.advancePlan&&!stageLocked(t,s)));render();break;case'qual-preview':try{readAdvance(s);selectRemaining=false;qualPlan=qualificationPlan(s,data.matches,qualPolicy);qualError=null;if(qualPlan.selectedIds.some(id=>!remainingEntrants(t,s).includes(id))||qualPlan.ties.some(tie=>tie.ids.some(id=>!remainingEntrants(t,s).includes(id))))throw Error('Some selected or tied characters already advanced. Use manual selection or the remaining-character option.');}catch(e){qualPlan=null;qualError=e.message;}render();break;
case'qual-save':{const plan=readAdvance(s);await change(d=>saveAdvancePlan(d.tournaments.find(x=>x.id===selected),s.id,plan));break;}
case'qual-clear':if(await change(d=>saveAdvancePlan(d.tournaments.find(x=>x.id===selected),s.id,null),false)){resetQualification();render();}break;
case'qual-remaining':{readAdvance(s);qualName='Consolation';qualPolicy={...defaultPolicy(s),mode:'manual'};qualCarry={mode:'reset',bonus:0};qualPlan=qualificationPlan(s,data.matches,qualPolicy);qualError=null;selectRemaining=true;render();break;}
case'qual-commit':{if(!qualPlan)break;const ids=[...qualPlan.selectedIds,...[...root.querySelectorAll('[data-qual-choice]:checked')].map(e=>e.dataset.qualChoice)],policy=qualPolicy;const plan=readAdvance(s);if(!confirm('Confirm qualifiers and lock this completed stage?'))break;let created;const ok=await change(d=>{created=addStage(d.tournaments.find(x=>x.id===selected),d.matches,policy,ids,plan.name,{sourceId:s.id,carry:plan.carry,rounds:plan.rounds,format:plan.format,knockoutSeeding:plan.knockoutSeeding}).id;},false);if(ok){selectedStage=created;selectedGroup=null;preview=null;step=1;resetQualification();render();}break;}
case'cancel-stage':if(confirm('Cancel this pending stage? Its source unlocks only if no other branch remains.')){const source=s.qualification.sourceStageId;if(await change(d=>cancelStage(d.tournaments.find(x=>x.id===selected),s.id),false)){selectedStage=source;step=0;resetQualification();render();}}break;
case'group-open':resetQualification();selectedGroup=b.dataset.id;preview=null;render();break;case'group-back':selectedGroup=null;preview=null;render();break;case'manual-cross-preview':case'cross-preview':try{if(s.format!=='swiss'||!s.rules.crossGroup)break;preview=proposeCrossRound(stageView(t,s),stageMatches(s,data.matches),{manualBye:root.querySelector('#cross-bye')?.value||null});if(a==='manual-cross-preview')preview.editor=startManual(preview,s.format);render();}catch(e){alert(e.message);}break;case'cross-commit':{const proposal=preview;if(!proposal||proposal.editor)break;const success=await change(d=>mutateStage(d,(p,m)=>commitCrossRound(p,proposal,m)),false);if(success)preview=null;render();break;}case'cross-discard':if(confirm('Discard the entire untouched coordinated round?')){await change(d=>mutateStage(d,(p,m)=>discardCrossRound(p,m)));preview=null;render();}break;case'manual-preview':case'swiss-preview':try{if(a==='manual-preview'&&s.format!=='swiss')break;preview=s.format==='swiss'?proposeRound(gs.find(g=>g.id===selectedGroup),s.rules,stageMatches(s,data.matches),{manualBye:root.querySelector('#manual-bye')?.value||null}):fixedProposal(gs.find(g=>g.id===selectedGroup)??(gs.length===1?gs[0]:null),s.format,stageMatches(s,data.matches));if(a==='manual-preview')preview.editor=startManual(preview,s.format);render();}catch(e){alert(e.message);}break;case'manual-start':if(s.format==='swiss'&&preview){preview.editor=startManual(preview,s.format);render();}break;case'manual-select':case'manual-add':case'manual-remove':case'manual-apply':case'manual-cancel':try{if(s.format!=='swiss'||!preview?.editor)break;if(a==='manual-select')selectManual(preview.editor,b.dataset.id);else if(a==='manual-add')addManualPair(preview.editor);else if(a==='manual-remove')removeManualPair(preview.editor,Number(b.dataset.index));else if(a==='manual-apply'){const p=manualProposal(preview,preview.editor,s.groups);const copy=structuredClone(stageView(t,s)),m=structuredClone(stageMatches(s,data.matches)),g=copy.stages[0].groups.find(g=>g.id===selectedGroup)??copy.stages[0].groups[0];if(p.groups)commitCrossRound(copy,p,m);else commitRound(copy,g,p,m);preview=p;}else delete preview.editor;render();}catch(e){alert(e.message);}break;case'swiss-cancel-preview':preview=null;render();break;case'swiss-commit':{const proposal=preview;if(!proposal||proposal.editor)break;const success=await change(d=>{mutateStage(d,(p,m)=>(s.format==='swiss'?commitRound:commitFixed)(p,p.stages[0].groups.find(g=>g.id===selectedGroup)??(p.stages[0].groups.length===1?p.stages[0].groups[0]:null),proposal,m));},false);if(success)preview=null;render();break;}case'knockout-redraw':if(confirm('Randomly redraw the first knockout round? This changes the initial seed order and automatic advances. Any existing untouched opening fixtures will be replaced, and any game already launched for those fixtures can no longer be imported.')){const ok=await change(d=>mutateStage(d,(p,m)=>redrawOpening(p,p.stages[0].groups.find(g=>g.id===selectedGroup)??(p.stages[0].groups.length===1?p.stages[0].groups[0]:null),m)),false);if(ok)preview=null;render();}break;case'swiss-discard':if(confirm('Discard this untouched round and any automatic advances or bye?')){await change(d=>{mutateStage(d,(p,m)=>discardRound(p,p.stages[0].groups.find(g=>g.id===selectedGroup)??(p.stages[0].groups.length===1?p.stages[0].groups[0]:null),m));});preview=null;render();}break;case'fixture-next':case'fixture-random':case'fixture-group':case'fixture-group-random':{
 if(view!=='tournaments'||!t||selectedGroup||inSetup(t))break;
 const groupId=root.querySelector('#fixture-shortcut-group')?.value;
 const fixture=fixtureForShortcut(fixtureQueue(t,s,data.matches),a,groupId);
 if(fixture)openFixture(fixture,{t:t.id,g:null,s:s.id});
 break;
}case'swiss-match':{
 const fixture=data.matches.find(m=>m.id===b.dataset.id);
 if(fixture)openFixture(fixture,{t:selected,g:selectedGroup,s:s.id});
 break;
}case'export-tournament':{try{const file=exportTournament(data,transferTournament);const slug=(file.tournament.name||'tournament').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,60)||'tournament';download(file,jsonExportFilename(`dt-tournament-${slug}-${file.tournament.id.slice(0,8)}`,new Date(file.exportedAt)));}catch(e){alert(e.message);}break;}case'import-offline-result':root.querySelector('#offline-result-file')?.click();break;case'import-tournament':root.querySelector('#tournament-file').click();break;case'export-csv':{const type=csvType;let scope;try{scope=csvScope(csvMode,csvTournament,data.tournaments);}catch(e){alert(e.message);break;}if(scope==='standalone'&&['standings','byes'].includes(type)){alert('Choose all records or a tournament for this export.');break;}try{downloadCSV(exportCSV(data,type,{scope}),`dt-${type}-${new Date().toISOString().slice(0,10)}.csv`);}catch(e){alert(e.message);}break;}case'export':download(data,jsonExportFilename('dt-tournaments-backup'));break;case'import':document.querySelector('#backup-file').click();break;case'merge-backup':root.querySelector('#merge-backup-file').click();break;}}
root.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)action(b.dataset.action,b);});
root.addEventListener('change',async e=>{const el=e.target;if(el.dataset.entryPoolField)return;if(el.id==='offline-result-file'&&view==='settings'){const file=el.files[0];if(!file)return;el.value='';try{if(file.size>10000000)throw Error('Result file is too large.');const packet=JSON.parse(await file.text());DTBridge.validate(packet,'result');await openBridgeReturn(packet);}catch(e){alert(e.message);}return;}if(view==='matches'||view==='statistics')return;if(view==='settings'){if(el.id==='csv-scope'){csvMode=el.value;render();return;}if(el.id==='csv-type'){csvType=el.value;return;}if(el.hasAttribute('data-picker-search'))return;}if(el.dataset.deleteTournament){if(manageTournaments){if(el.checked)selectedTournamentIds.add(el.dataset.deleteTournament);else selectedTournamentIds.delete(el.dataset.deleteTournament);}return;}if(el.id==='tournament-filter'){tournamentFilter=el.value;tournamentLimit=RECORD_PAGE_SIZE;clearTournamentSelection();render();return;}if(el.id==='allocation-target'){root.querySelector('[data-action="allocate-target"]').disabled=el.value==='__choose__';return;}if(el.id==='tournament-file'){const file=el.files[0];if(!file)return;el.value='';try{const raw=JSON.parse(await file.text());await pending;const p=inspectTournamentImport(data,raw),incoming=transferSummary(p.incoming.tournament,p.incoming.matches);if(p.identical){alert('This exact tournament is already stored on this device. Nothing changed.');return;}const message=p.conflict?`A tournament with the same ID already exists.\n\nLocal: ${transferSummary(p.local.tournament,p.local.matches)}\n\nIncoming: ${incoming}\n\nReplace the entire local tournament and all its results with the incoming copy? Local-only progress will be lost, even if it is newer. Other records are unaffected. Export a backup first if needed.`:`Import this tournament?\n\n${incoming}\n\nOther local records are unaffected.`;if(!confirm(message))return;const ok=await change(d=>importTournament(d,raw,{replace:p.conflict,expectedLocal:p.local}),false);if(ok){transferTournament=p.incoming.tournament.id;render();alert(p.conflict?'Tournament replaced.':'Tournament imported.');}}catch(err){alert(err.message||'Unable to import tournament.');}return;}if(el.id==='merge-backup-file'){
  const file=el.files[0], includeCompleted=root.querySelector('#merge-completed-tournaments').checked;
  el.value='';
  if(file)try{await mergeBackupFile(file,includeCompleted);}catch(err){alert(err.message||'Unable to merge the backup.');}
  return;
 }if(el.id==='backup-file'){const file=el.files[0];if(!file)return;el.value='';try{const imported=validateBackup(JSON.parse(await file.text()));if(!confirm(`Replace all local data (${data.tournaments.length} tournaments, ${data.matches.length} matches, ${data.templates.length} templates) with this backup (${imported.tournaments.length} tournaments, ${imported.matches.length} matches, ${imported.templates.length} templates)? Export your current data first. Previously processed game receipts are retained, so results recorded after this backup cannot be restored by simply resubmitting them.`)){el.value='';return;}await change(d=>{const restored=prepareRestore(d,imported);d.tournaments=restored.tournaments;d.matches=restored.matches;d.templates=restored.templates;if(restored.bridgeReceipts!==undefined)d.bridgeReceipts=restored.bridgeReceipts;else delete d.bridgeReceipts;});}catch(err){alert(err.message);el.value='';}return;}if(['manual-bye','cross-bye'].includes(el.id)){if(preview){preview=null;render();const e=root.querySelector('#'+el.id);if(e)e.value=el.value;}return;}if(el.id==='qual-mode'){const previous=qualPolicy??defaultPolicy(shownStage(current()));readAdvance(shownStage(current()));qualPolicy={...previous,mode:el.value,wildcards:qualPolicy.wildcards};qualPlan=null;qualError=null;selectRemaining=false;render();return;}if(['qual-format','qual-carry','qual-knockout-byes','qual-separate-winners'].includes(el.id)){const checkedIds=[...root.querySelectorAll('[data-qual-choice]:checked')].map(e=>e.dataset.qualChoice);readAdvance(shownStage(current()));render();for(const box of root.querySelectorAll('[data-qual-choice]'))box.checked=checkedIds.includes(box.dataset.qualChoice);return;}if(el.id.startsWith('qual-')||el.dataset.qualCount){readAdvance(shownStage(current()));if(!['qual-name','qual-bonus','qual-rounds'].includes(el.id)&&qualPlan){qualPlan=null;qualError=null;selectRemaining=false;render();}return;}if(['group-allocation-method','bracket-allocation-method'].includes(el.id)){
 updateAllocationHelp(el);return;
}if(['random-size','group-count'].includes(el.id)||!current()||!inSetup(current()))return;const value=el.value,checked=el.checked;
 if(el.id==='bye-adjustment'){
  const saved=await edit(t=>{t.stages[0].rules.byeAdjustment=value;},false);
  if(!el.isConnected)return;
  const rules=shownStage(current()).rules;
  if(saved)root.querySelector('#tiebreaker-summary').innerHTML=tiebreakerSummary(rules);
  else if(el.value===value)el.value=rules.byeAdjustment??'mean';
  return;
 }
 const scroll=window.scrollY;await edit(t=>{const gs=t.stages[0].groups,r=t.stages[0].rules;if(el.id==='stage-format'){t.stages[0].autoGroups=false;setFormat(t.stages[0],value);if(value==='knockout'){const stage=t.stages[0];configureBracket(stage,t.entrantIds);if(['points','bonus'].includes(stage.qualification?.carry?.mode)){stage.qualification.carry={mode:'reset',bonus:0};delete stage.rules.startingPoints;}}}else if(el.id==='t-name')t.name=value;else if(el.dataset.hero)setEntrants(t,checked?[...t.entrantIds,el.dataset.hero]:t.entrantIds.filter(id=>id!==el.dataset.hero));else if(el.dataset.groupName){t.stages[0].autoGroups=false;gs.find(g=>g.id===el.dataset.groupName).name=value;}else if(el.dataset.rounds){const n=Number(value);if(!Number.isInteger(n)||n<1||n>45)throw Error('Enter 1–45 whole rounds.');t.stages[0].autoGroups=false;gs.find(g=>g.id===el.dataset.rounds).roundCount=n;}else if(el.dataset.assign)move(t,el.dataset.assign,value);else if(el.dataset.points){if(!value.trim()||!Number.isFinite(Number(value)))throw Error('Enter valid points.');r[el.dataset.points]=Number(value);}else if(el.id==='allow-draw')r.allowDraw=checked;else if(el.id==='stage-rated')r.rated=checked;else if(el.id==='bye-allocation')r.byeAllocation=value;else if(el.id==='cross-group')r.crossGroup=checked;else if(el.id==='series-format')r.bestOf=Number(value);else if(el.id==='opening-policy')setOpeningChoice(r,value);else if(el.id==='repeat-policy')r.repeat=value;else if(el.id==='tie-add'&&value&&!r.tiebreakers.includes(value))r.tiebreakers.push(value);},Boolean(el.dataset.hero||el.dataset.assign||['tie-add','repeat-policy','stage-format','opening-policy','cross-group','bye-allocation'].includes(el.id)));window.scrollTo(0,scroll);});
document.querySelector('nav').addEventListener('click',async e=>{const b=e.target.closest('[data-nav]');if(!b)return;if(view==='matches'&&!matchUI.canLeave())return;await pending;if(view==='matches')matchUI.reset({resetList:true});view=b.dataset.nav;if(view==='statistics')statsUI.reset();selectedStage=null;resetQualification();clearTournamentSelection();tournamentLimit=RECORD_PAGE_SIZE;selected=null;selectedGroup=null;preview=null;matchReturn=null;render();window.scrollTo(0,0);});
try{data=await load();status.textContent='Saved locally';}catch(e){storageFailed=true;storageError=e.message||'Unable to read local data.';status.textContent='Storage error';console.error(e);}ready=true;
const inbox=document.querySelector('#bridge-inbox');
let incomingBusy=false;
function clearBridgeHash(){history.replaceState(history.state,'',location.pathname+location.search);}
function openFixture(m,origin=m.context?{t:m.context.tournamentId,g:m.context.groupId,s:m.context.stageId}:null){matchReturn=origin;view='matches';matchUI.open(m.id,origin?.statisticsScroll!==undefined?'← Statistics':null);render();window.scrollTo(0,0);}
function showReceipt(r,matchId,duplicate){
 const m=data.matches.find(x=>x.id===matchId);if(m)openFixture(m);
 const next=nextAction(data,m);
 const labels={game:'Play next game',fixture:'Play next fixture',round:'Continue round setup',group:'View outstanding fixtures',groups:'Choose another group',advance:'Review stage advancement',overview:'View tournament',standalone:'Start another standalone game'};
 const label=id=>heroById.get(id)?.name??id;
 inbox.hidden=false;inbox.innerHTML=`<h2>${duplicate?'Result already processed':'Result recorded'}</h2><p>${duplicate?'No additional game or points were recorded.':'The result has been saved. Standings and statistics reflect the existing match rules.'}</p>${next.match?`<p>${esc(next.match.entrantIds.map(label).join(' vs '))}</p><button class="primary" data-next>${labels[next.kind]}</button>`:next.kind==='standalone'?`<a href="${esc(DTBridge.url(DTBridge.receipt(r.resultId),'ack'))}">Return to game to start another match</a>`:m?.context?`<button class="primary" data-overview>${labels[next.kind]??'View tournament'}</button>`:''}${m?.context&&next.match?'<button data-overview>Choose another fixture</button>':''}<p><a href="${esc(DTBridge.url(DTBridge.receipt(r.resultId),'ack'))}">Return to Dice Throne Offline and acknowledge result</a></p><button type="button" data-dismiss>Stay in Tournament Manager</button>`;
 const nextButton=inbox.querySelector('[data-next]');if(nextButton)nextButton.onclick=async()=>{if(incomingBusy)return;incomingBusy=true;nextButton.disabled=true;try{await pending;const fresh=await load();const target=fresh.matches.find(x=>x.id===next.match.id);const reason=DTBridge.eligibility(target,!!target&&fixtureEditable(fresh.tournaments,target));if(reason||JSON.stringify(target)!==JSON.stringify(next.match))throw Error('The next fixture has changed. Open it again from the tournament.');const ticket=DTBridge.makeTicket(target,crypto.randomUUID());ticket.ackResultId=r.resultId;DTBridge.remember(localStorage,ticket);location.assign(DTBridge.url(ticket,'launch'));}catch(e){alert(e.message);nextButton.disabled=false;}finally{incomingBusy=false;}};
 const overview=inbox.querySelector('[data-overview]');if(overview)overview.onclick=()=>{inbox.hidden=true;view='tournaments';selected=m.context.tournamentId;selectedStage=m.context.stageId;selectedGroup=['round','group'].includes(next.kind)?m.context.groupId:null;matchReturn=null;preview=null;resetQualification();render();window.scrollTo(0,0);};
 inbox.querySelector('[data-dismiss]').onclick=()=>{inbox.hidden=true;};clearBridgeHash();
}
async function openBridgeReturn(filePacket=null){
 const fromFile=filePacket?.type==='result';
 if((!fromFile&&!location.hash.startsWith('#dt-bridge='))||storageFailed||incomingBusy)return;
 if(view==='matches'&&!matchUI.canLeave())return;
 incomingBusy=true;
 try{
  await pending;data=await load();
  if(!fromFile&&location.hash.length>8192)throw Error('Integration message is too large.');
  const packet=fromFile?filePacket:JSON.parse(decodeURIComponent(location.hash.slice('#dt-bridge='.length)));
  if(packet.type==='result'){
   const r=fromFile?DTBridge.validate(packet,'result'):DTBridge.read(location.hash,'result'),p=inspectResult(data,localStorage,r);
   if(p.duplicate){showReceipt(r,p.matchId,true);return;}
   const label=id=>heroById.get(id)?.name??'Unknown';
   inbox.hidden=false;inbox.innerHTML=`<h2>Review incoming game result</h2><p>${r.link?'Linked fixture · Game '+(r.link.gameIndex+1):'New standalone match'}</p><h3>${esc(label(r.heroes[0]))} vs ${esc(label(r.heroes[1]))}</h3><p><strong>${r.outcome==='draw'?'Draw':esc(label(r.outcome))+' wins'}</strong></p><p>Starter: ${esc(label(r.starterId))} · Turns: ${r.turns??'Unknown'}</p><p>Starting health: ${(r.startingHealth??r.link?.health??[50,50]).join(' / ')} · Final health: ${r.health.join(' / ')} · CP: ${r.cp.join(' / ')}</p><p>Duration: ${r.minutes==null?'Unknown':r.minutes+' min'} · Ultimates: ${(r.ultimates??[null,null]).map(n=>n??'Unknown').join(' / ')}</p><p>${esc(date(r.playedAt))} · Game ${esc(r.gameVersion)} · Promos ${r.promo?'on':'off'} · Test mode ${r.testUsed?'used':'not used'}</p>${r.telemetryForms?'<p>Board form telemetry included.</p>':''}${r.telemetryReductions?'<p>Damage reduction telemetry included.</p>':''}${r.telemetryRemovals?'<p>Full event, mechanic and reason-specific removal telemetry included.</p>':r.telemetryMechanics?'<p>Full event and mechanic telemetry included.</p>':r.telemetryDetail?'<p>Full event telemetry included.</p>':''}${r.link?`<p>${p.match.rated?'Rated':'Casual'} · Best of ${p.match.bestOf}</p>`:`<label class="check"><input type="checkbox" id="incoming-rated" ${r.testUsed?'disabled':''}> Record as rated (otherwise casual)</label>`}<div class="row"><button type="button" class="primary" data-accept>Confirm result</button><button type="button" data-decline>Cancel</button></div>`;
   if(p.match)openFixture(p.match);else render();
   inbox.querySelector('[data-decline]').onclick=()=>{clearBridgeHash();inbox.hidden=true;};
   const accept=inbox.querySelector('[data-accept]');accept.onclick=async()=>{
    if(incomingBusy||(view==='matches'&&!matchUI.canLeave()))return;incomingBusy=true;accept.disabled=true;
    try{const rated=!!inbox.querySelector('#incoming-rated')?.checked;await pending;data=await load();let committed;const ok=await change(d=>{committed=commitResult(d,localStorage,r,{rated});},false,{recordedGame:true});if(ok)showReceipt(r,committed.matchId,committed.duplicate);else{render();accept.disabled=false;}}catch(e){alert(e.message);accept.disabled=false;}finally{incomingBusy=false;}
   };
   return;
  }
  const ticket=DTBridge.read(location.hash,'return');const m=DTBridge.verifyReturn(localStorage,ticket,data.matches.find(x=>x.id===ticket.matchId));inbox.hidden=true;openFixture(m);clearBridgeHash();
 }catch(e){inbox.hidden=true;clearBridgeHash();render();alert(e.message);}
 finally{incomingBusy=false;}
}
render();await openBridgeReturn();window.addEventListener('hashchange',openBridgeReturn);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline cache unavailable',e));
