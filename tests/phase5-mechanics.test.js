import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {sourceComparison,mechanicUtilisation,rowKey} from '../src/mechanic-statistics.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {prepareDriveRestore,syncPlan} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
import {withGames} from '../src/matches.js';
import {exportCSV} from '../src/csv.js';
import {statsController} from '../src/statistics-ui.js';
const b=globalThis.DTBridge,player=()=>({...Object.fromEntries(b.telemetryFields.map(k=>[k,0])),turnsTaken:2,lowestHp:0,abilities:[],activationAttempts:[0,0,0,0],defensiveFaces:[0,0,0,0,0,0],offensiveFaces:[0,0,0,0,0,0]});
const mechanics={v:1,names:['Evasive','Poison','Attack','Wellspring'],rows:b.packDetailRows([[0,0,0,6,2,2],[0,0,0,7,2,2],[0,0,0,8,1,1],[0,0,0,11,5,1],[0,0,1,12,4,2],[0,3,2,12,8,1],[1,0,1,13,4,2],[0,0,3,10,2,1]],6)};
const packet={v:1,type:'result',resultId:'mechanics-test',link:null,heroes:['barbarian','monk'],outcome:'barbarian',starterId:'barbarian',playedAt:'2026-12-13T06:00:00Z',health:[10,0],startingHealth:[50,50],cp:[1,2],turns:4,minutes:15,ultimates:[0,0],testUsed:false,promo:true,gameVersion:'0.53.118',telemetry:{v:1,players:[player(),player()],maxDeficit:[0,0],timeline:[[0,50,50],[4,10,0]],truncated:false},telemetryDetail:{v:1,sources:[],dice:'',damage:'',components:'',cards:'',cp:''},telemetryMechanics:mechanics};
const storage={getItem:()=>null};
test('mechanics survive bridge, standalone import, old records, backup/Drive restore, merge, exclusions and revisions',()=>{
 const data=empty();commitResult(data,storage,b.read(new URL(b.url(packet,'result')).hash,'result'));
 const old=structuredClone(packet);delete old.telemetryMechanics;old.resultId='previous-version';old.gameVersion='0.53.117';commitResult(data,storage,old);
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');
 const merged=prepareBackupMerge(empty(),restored).merged;assert.ok(sameRecords(data,merged));assert.ok(commitResult(merged,storage,packet).duplicate);
 const r=calculateStatistics(merged.matches).rows.get('barbarian');assert.equal(r.games.played,2);assert.equal(r.events.games,2);assert.equal(r.mechanics.games,1);assert.equal(r.mechanics.turns,2);assert.equal(r.mechanics.byResult.wins.games,1);assert.equal(r.mechanics.byResult.losses.games,0);
 const eva=r.mechanics.rows.get(rowKey('Status effect','Evasive'));assert.equal(mechanicUtilisation(eva),.5);assert.equal(eva.totals['Damage prevented'],5);
 const src=sourceComparison(r.mechanics);assert.equal(src.find(x=>x.category==='Status effect').totals['Damage dealt'],4);assert.equal(src.find(x=>x.category==='Offensive ability (combined)').totals['Damage dealt'],8);
 assert.match(exportCSV(merged,'mechanics'),/Evasive/);assert.match(exportCSV(merged,'games'),/Mechanic telemetry JSON/);
 const m=merged.matches[0];merged.matches[0]=withGames(m,[{...m.games[0],telemetryExcluded:true}]);assert.equal(calculateStatistics(merged.matches).rows.get('barbarian').mechanics.games,0);assert.deepEqual(validateBackup(merged).matches[0].revisions.at(-1).before.games[0].telemetryMechanics,mechanics);
});
test('wire validation refuses malformed, duplicate or non-Test-incompatible mechanic rows',()=>{
 for(const patch of [{rows:'?'},{names:['duplicate','duplicate']},{rows:b.packDetailRows([[2,0,0,0,1,1]],6)},{rows:b.packDetailRows([[0,0,0,7,1,1],[0,0,0,7,1,1]],6)}])assert.throws(()=>b.validate({...packet,telemetryMechanics:{...mechanics,...patch}},'result'),/Invalid/);
 const noDetail={...packet};delete noDetail.telemetryDetail;assert.throws(()=>b.validate(noDetail,'result'),/requires detailed/);assert.throws(()=>b.validate({...packet,testUsed:true},'result'),/Test-mode/);
});
test('global source comparisons and character profiles are navigable; result filters respect coverage',()=>{
 const data=empty();commitResult(data,storage,packet);
 const events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null};
 const ctl=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(action,id)=>events.click({target:{closest:()=>({dataset:{statsAction:action,id}})}});
 const change=(key,value)=>events.change({target:{dataset:{statsField:key},value}});
 click('status');assert.match(ctl.render(),/Choose an individual effect/);click('direction','other');assert.match(ctl.render(),/Evasive/);
 click('detail',JSON.stringify(['other','Evasive']));change('mechanicMetric','Roll success rate');assert.match(ctl.render(),/50/);
 ctl.open('barbarian');click('profile-tab','status');click('direction','other');assert.match(ctl.render(),/1 of 1 games have Phase 5 data/);click('detail',JSON.stringify(['other','Evasive']));assert.match(ctl.render(),/Recorded roll success: 50\.0%/);
 change('mechanicResult','losses');assert.doesNotMatch(ctl.render(),/<option value="losses"/);assert.match(ctl.render(),/1 covered games/);
});

test('Forgemaster material outcomes are visible in both views without double-counting, with separate historic coverage',()=>{
 const names=['Gold Helmet','Diamond Helmet','Ultimanium Helmet','Gold Shield','Diamond Shield','Ultimanium Shield'];
 const stock=names.flatMap((_,i)=>[[0,0,i,0,0,1],[0,0,i,1,[1,5].includes(i)?1:0,1]]);
 const tracked={...packet,resultId:'forge-tracked',heroes:['forgemaster','barbarian'],outcome:'forgemaster',starterId:'barbarian',gameVersion:'0.53.123',telemetryMechanics:{v:1,names,rows:b.packDetailRows([...stock,[0,0,1,21,4,1],[0,0,1,12,4,1],[1,0,1,13,4,1],[0,0,5,22,4,1],[0,0,5,11,3,1]],6)}};
 const historical={...tracked,resultId:'forge-old',gameVersion:'0.53.122',telemetryMechanics:{v:1,names:['Helmet tier','Shield tier'],rows:b.packDetailRows([[0,1,0,0,0,1],[0,1,0,1,2,1],[0,1,0,2,2,2],[0,1,1,0,0,1],[0,1,1,1,3,1],[0,1,1,2,3,3]],6)}};
 const unused={...tracked,resultId:'forge-none',outcome:'barbarian',health:[0,10],telemetry:{...tracked.telemetry,timeline:[[0,50,50],[4,0,10]]},telemetryMechanics:{v:1,names,rows:b.packDetailRows(names.flatMap((_,i)=>[[0,0,i,0,0,1],[0,0,i,1,0,1]]),6)}};
 const data=empty();for(const result of [tracked,historical,unused])commitResult(data,storage,b.validate(result,'result'));
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(restored,data));
 const all=calculateStatistics(restored.matches),forge=all.rows.get('forgemaster'),foe=all.rows.get('barbarian'),out=forge.mechanics;
 assert.equal(out.games,3);assert.equal(out.armourOwn.games,2);assert.equal(out.armourOwn.turns,4);
 const helm=out.rows.get(rowKey('Status effect','Diamond Helmet')),shield=out.rows.get(rowKey('Status effect','Ultimanium Shield'));
 assert.equal(helm.totals['Ending stock'],2);assert.equal(helm.totals['Damage dealt'],4);assert.equal(shield.totals['Damage prevented'],3);
 assert.equal(out.rows.has(rowKey('Hero mechanic','Helmet tier')),false);
 assert.equal(out.rows.has(rowKey('Status effect','Gold Helmet')),false,'zero-only stock must not clutter the profile');
 assert.equal(out.statusRows.get(JSON.stringify(['own','Diamond Helmet'])).totals['Damage dealt'],4);
 assert.equal(foe.mechanics.statusRows.get(JSON.stringify(['received','Diamond Helmet'])).totals['Damage received'],4);
 assert.equal(foe.mechanics.armourReceived.games,2);
 assert.equal(sourceComparison(out).find(x=>x.category==='Status effect').totals['Damage dealt'],4);
 assert.equal(sourceComparison(out).find(x=>x.category==='Status effect').totals['Damage prevented'],3);
 assert.equal(out.byResult.losses.armourOwn.games,1);
 const csv=exportCSV(restored,'mechanics');
 assert.match(csv,/forgemaster,Forgemaster,combined,2,4,Status effect,Diamond Helmet,1,Damage dealt,4,1,2,1/);
 assert.match(csv,/forgemaster,Forgemaster,combined,3,6,Status effect,Diamond Helmet,2,Ending stock,2,2/);
 assert.doesNotMatch(csv,/Helmet tier|Shield tier/);
 assert.match(exportCSV(restored,'statusEffects'),/Own effects,Ultimanium Shield,1,Damage prevented,3,1,1.5/);
 assert.match(exportCSV(restored,'games'),/Helmet tier/,'preserve historic raw telemetry');
 const events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null};
 const ctl=statsController({root,getData:()=>restored,refresh(){},isActive:()=>true});
 const click=(action,id)=>events.click({target:{closest:()=>({dataset:{statsAction:action,id}})}});
 ctl.open('forgemaster');click('profile-tab','mechanics');assert.match(ctl.render(),/Diamond Helmet/);assert.match(ctl.render(),/Ultimanium Shield/);assert.doesNotMatch(ctl.render(),/Gold Helmet|Helmet tier/);
 click('detail',rowKey('Status effect','Diamond Helmet'));assert.match(ctl.render(),/Return damage \(nominal\)/);assert.match(ctl.render(),/2 covered games/);
 ctl.open('forgemaster');click('profile-tab','status');assert.match(ctl.render(),/Diamond Helmet/);click('detail',JSON.stringify(['own','Ultimanium Shield']));assert.match(ctl.render(),/Damage prevented/);
 ctl.open('barbarian');click('profile-tab','mechanics');assert.doesNotMatch(ctl.render(),/Diamond Helmet/);
});

test('audit reclassifies only unambiguous historical rows; new rates use audited numerator, not all-time totals',()=>{
 const n=['Shadows','Charged Gem','Nanobot','Terrorize','Targeted','Skyward','Sun Marked','Nanite','Dreadful','Coverage: token outcome audit v1'];
 const oldRows=[[0,0,0,11,2,1],[0,0,1,10,2,1],[1,1,2,12,4,1],[0,1,2,13,4,1],[1,5,3,12,3,1],[0,5,3,13,3,1],[0,0,4,21,2,1]];
 const newRows=[[0,0,0,11,6,1],[0,0,4,21,4,1],[0,0,5,12,3,1],[1,0,5,13,3,1],[0,0,5,2,1,1],[0,0,6,10,2,1]];
 const mk=(resultId,rows,names,gameVersion)=>({...packet,resultId,heroes:['shadow-thief','artificer'],outcome:'shadow-thief',starterId:'shadow-thief',gameVersion,telemetryMechanics:{v:1,names,rows:b.packDetailRows(rows,6)}});
 const data=empty();const old=mk('audit-old',oldRows,n.slice(0,9),'0.53.124'),recent=mk('audit-new',newRows,n,'0.53.125'),unused=mk('audit-unused',[],['Coverage: token outcome audit v1'],'0.53.125');
 for(const p of [old,recent,unused])commitResult(data,storage,b.read(new URL(b.url(p,'result')).hash,'result'));
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');
 const stats=calculateStatistics(restored.matches),shadow=stats.rows.get('shadow-thief'),art=stats.rows.get('artificer'),out=shadow.mechanics;
 const shadows=out.statusRows.get(JSON.stringify(['own','Shadows']));
 assert.equal(shadows.totals['Damage prevented'],8);assert.equal(shadows.auditTotals['Damage prevented'],6);assert.equal(out.tokenAudit.games,2);assert.equal(out.tokenAudit.turns,4);assert.equal(out.games,3);
 assert.equal(out.statusRows.get(JSON.stringify(['inflicted','Sun Marked'])).totals['Health restored'],4);
 assert.ok(!out.rows.has(rowKey('Status effect','Charged Gem')));
 assert.equal(art.mechanics.rows.get(rowKey('Status effect','Nanite')).totals['Damage dealt'],4);
 assert.equal(art.mechanics.rows.get(rowKey('Status effect','Dreadful')).totals['Damage dealt'],3);
 assert.equal(sourceComparison(art.mechanics).find(x=>x.category==='Status effect').totals['Damage dealt'],7);
 assert.equal(out.statusRows.get(JSON.stringify(['received','Nanite'])).totals['Damage received'],4);
 assert.equal(out.statusRows.get(JSON.stringify(['received','Dreadful'])).totals['Damage received'],3);
 assert.equal(sourceComparison(out).find(x=>x.category==='Status effect').totals['Damage prevented'],8);
 const csv=exportCSV(restored,'statusEffects');assert.match(csv,/shadow-thief,Shadow Thief,combined,2,4,Own effects,Shadows,1,Damage prevented,8,2,3,1\.5,6/);assert.match(csv,/Total used for rate/);
 assert.match(exportCSV(restored,'games'),/Nanobot/);assert.match(exportCSV(restored,'games'),/Charged Gem/);
 const event={},root={addEventListener:(type,fn)=>event[type]=fn,querySelector:()=>null},ctl=statsController({root,getData:()=>restored,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>event.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change=(statsField,value)=>event.change({target:{dataset:{statsField},value}});
 ctl.open('shadow-thief');click('profile-tab','status');click('detail',JSON.stringify(['own','Shadows']));assert.match(ctl.render(),/Audited token outcomes: 2 covered games/);assert.match(ctl.render(),/6 recorded in audit-covered games/);assert.match(ctl.render(),/3\/game/);
 ctl.open('artificer');click('profile-tab','mechanics');assert.match(ctl.render(),/Nanite/);
 click('home');click('global-page','status');click('direction','own');click('detail',JSON.stringify(['own','Shadows']));change('mechanicMetric','Damage prevented');assert.match(ctl.render(),/2 covered games/);assert.match(ctl.render(),/Audited token outcome coverage/);change('measureUnit','total');assert.match(ctl.render(),/Historical and audited totals/);
});

test('Cloudy card outcome uses audit coverage in individual and global comparison and Alpha belongs to the affected hero',()=>{
 const data=empty(),names=['Cloudy!','Alpha','Coverage: token outcome audit v1'];
 const result={...packet,resultId:'audit-cloudy',heroes:['rogue','wolverine'],outcome:'rogue',starterId:'rogue',telemetryDetail:{...packet.telemetryDetail,sources:['Cloudy!'],cards:b.packDetailRows([[0,1,31,1,0]],5)},telemetryMechanics:{v:1,names,rows:b.packDetailRows([[0,2,0,12,3,1],[1,2,0,13,3,1],[1,0,1,16,1,1],[0,0,1,2,1,1]],6)}};
 commitResult(data,storage,b.validate(result,'result'));
 const r=calculateStatistics(data.matches).rows.get('rogue');assert.ok(r.mechanics.statusRows.has(JSON.stringify(['received','Alpha'])));assert.ok(!r.mechanics.statusRows.has(JSON.stringify(['other','Alpha'])));
 const events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null},ctl=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change=(statsField,value)=>events.change({target:{dataset:{statsField},value}});
 ctl.open('rogue');click('profile-tab','cards');click('detail',JSON.stringify(['card',31,'Cloudy!']));assert.match(ctl.render(),/Audited token outcomes: 1 covered games/);
 click('home');click('global-page','cards');click('detail',JSON.stringify(['rogue',JSON.stringify(['card',31,'Cloudy!'])]));change('cardMetric','Damage dealt');assert.match(ctl.render(),/1 covered games/);assert.match(ctl.render(),/Damage dealt/);
});

test('damage reduction packets derive two perspectives with their own coverage; old results and prevention remain unchanged',()=>{
 const data=empty(),names=['Wither','Shame','Decrep-ify','Evasive'];
 const base={...packet,heroes:['barbarian','samurai'],outcome:'barbarian',starterId:'barbarian',telemetryMechanics:{v:1,names,rows:b.packDetailRows([[0,0,0,2,2,1],[0,0,1,2,2,1],[0,0,2,2,1,1],[1,0,3,11,1,1]],6)}};
 const older={...base,resultId:'reduction-old',gameVersion:'0.53.125'};
 const newer={...base,resultId:'reduction-new',gameVersion:'0.53.126',telemetryReductions:{v:1,rows:b.packDetailRows([[0,0,2,1],[0,1,2,1],[0,2,1,1],[1,3,3,1]],4)}};
 const noReduction={...base,resultId:'reduction-none',gameVersion:'0.53.126',telemetryReductions:{v:1,rows:''}};
 for(const p of [older,newer,noReduction])commitResult(data,storage,b.read(new URL(b.url(p,'result')).hash,'result'));
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');
 const merged=prepareBackupMerge(empty(),restored).merged;assert.ok(sameRecords(data,merged));
 const stats=calculateStatistics(restored.matches),a=stats.rows.get('barbarian'),d=stats.rows.get('samurai'),out=d.mechanics;
 assert.equal(a.mechanics.games,3);assert.equal(out.reductionCoverage.games,2);assert.equal(out.reductionCoverage.turns,4);assert.equal(out.byResult.losses.reductionCoverage.games,2);
 for(const [name,n] of [['Wither',2],['Shame',2],['Decrep-ify',1]]){
  assert.equal(out.statusRows.get(JSON.stringify(['inflicted',name])).totals['Damage reduced'],n);
  assert.equal(a.mechanics.statusRows.get(JSON.stringify(['received',name])).totals['Own attack damage reduced'],n);
 }
 assert.equal(a.mechanics.statusRows.get(JSON.stringify(['inflicted','Combined reductions'])).totals['Damage reduced'],3);
 assert.equal(out.statusRows.get(JSON.stringify(['received','Combined reductions'])).totals['Own attack damage reduced'],3);
 assert.equal(sourceComparison(out).find(r=>r.category==='Status effect').totals['Damage prevented'],3);
 const csv=exportCSV(restored,'statusEffects');
 assert.match(csv,/samurai,Samurai,combined,2,4,Inflicted on opponents \/ benefits,Wither,1,Damage reduced,2,1,1,0\.5,2/);
 assert.match(csv,/barbarian,Barbarian,combined,2,4,Received effects,Shame,1,Own attack damage reduced,2,1,1,0\.5,2/);
 assert.match(exportCSV(restored,'mechanics'),/Damage reduced/);assert.match(exportCSV(restored,'games'),/Damage reduction telemetry JSON/);
 const event={},root={addEventListener:(type,fn)=>event[type]=fn,querySelector:()=>null},ctl=statsController({root,getData:()=>restored,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>event.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change=(statsField,value)=>event.change({target:{dataset:{statsField},value}});
 ctl.open('samurai');click('profile-tab','status');click('direction','inflicted');click('detail',JSON.stringify(['inflicted','Wither']));assert.match(ctl.render(),/<h3>Damage reduction<\/h3>/);assert.match(ctl.render(),/Damage reduced/);assert.match(ctl.render(),/Damage reduction telemetry: 2 covered games/);
 ctl.open('barbarian');click('profile-tab','status');click('direction','received');click('detail',JSON.stringify(['received','Shame']));assert.match(ctl.render(),/Own attack damage reduced/);
 click('home');click('global-page','status');click('direction','inflicted');click('detail',JSON.stringify(['inflicted','Decrep-ify']));change('mechanicMetric','Damage reduced');assert.match(ctl.render(),/Damage reduction coverage/);assert.match(ctl.render(),/2 covered games/);
 const m=merged.matches.find(m=>m.games[0].bridgeResultId==='reduction-new');merged.matches[merged.matches.indexOf(m)]=withGames(m,[{...m.games[0],telemetryExcluded:true}]);
 assert.equal(calculateStatistics(merged.matches).rows.get('samurai').mechanics.reductionCoverage.games,1);
 assert.deepEqual(validateBackup(merged).matches.find(m=>m.games[0].bridgeResultId==='reduction-new').revisions.at(-1).before.games[0].telemetryReductions,newer.telemetryReductions);
});
test('damage reduction bridge is optional, validates malformed rows, and needs non-Test mechanic coverage',()=>{
 for(const rows of [[[2,0,1,1]],[[0,4,1,1]],[[0,0,0,1]],[[0,0,1,2]],[[0,0,1,1],[0,0,1,1]]]){
  assert.throws(()=>b.validate({...packet,telemetryReductions:{v:1,rows:b.packDetailRows(rows,4)}},'result'),/Invalid damage reduction/);
 }
 assert.throws(()=>b.validate({...packet,telemetryReductions:{v:1,rows:'?'}},'result'),/Invalid detailed telemetry/);
 const invalid={...packet,telemetryReductions:{v:1,rows:''}};delete invalid.telemetryMechanics;assert.throws(()=>b.validate(invalid,'result'),/requires detailed/);
 assert.throws(()=>b.validate({...packet,testUsed:true,telemetryReductions:{v:1,rows:''}},'result'),/Test-mode/);
 assert.doesNotThrow(()=>b.validate(packet,'result'));
});

test('board forms compare separately from overall hero figures, with dedicated coverage, rates, named abilities and transformations',()=>{
 const k=name=>b.formMetrics.indexOf(name);
 const rowsFor=(seat,form,values)=>Object.entries(values).map(([metric,n])=>[seat,form,k(metric),n]);
 const first={v:1,names:['Mind Attack','Astral Combat','Maul'],rows:b.packDetailRows([
  ...rowsFor(0,0,{'Games started in form':1,'Game turns in form':3,'Own turns in form':2,'Own turns started in form':2,'Damage dealt':4,'CP gained':3,'Recorded status-effect gains':4,'Cards drawn':2}),
  ...rowsFor(0,1,{'Games ended in form':1,'Game turns in form':2,'Own turns in form':1,'Damage dealt':8,'Damage prevented':2,'CP spent':1}),
  ...rowsFor(1,0,{'Games started in form':1,'Game turns in form':2,'Own turns in form':1,'Own turns started in form':1,'Damage received':4}),
  ...rowsFor(1,1,{'Game turns in form':2,'Own turns in form':1,'Own turns started in form':1,'Damage received':8,'Damage prevented':3}),
  ...rowsFor(1,2,{'Games ended in form':1,'Game turns in form':1,'Own turns in form':1,'Damage dealt':6})
 ],4),abilities:b.packDetailRows([[0,0,0,1,1,0],[0,1,1,2,1,1],[1,1,2,1,1,0]],6),changes:b.packDetailRows([[0,0,1,1],[1,0,1,1],[1,1,2,1]],4)};
 const normal={v:1,names:[],rows:b.packDetailRows([0,1].flatMap(seat=>rowsFor(seat,0,{'Games started in form':1,'Games ended in form':1,'Game turns in form':4,'Own turns in form':2,'Own turns started in form':2})),4),abilities:'',changes:''};
 const data=empty(),base={...packet,heroes:['jean-grey','druid'],outcome:'jean-grey',starterId:'jean-grey',telemetryMechanics:{v:1,names:['Dark Phoenix form'],rows:b.packDetailRows([[0,1,0,2,1,1]],6)}};
 const legacy={...base,resultId:'forms-old',gameVersion:'0.53.126'},tracked={...base,resultId:'forms-new',gameVersion:'0.53.127',telemetryForms:first},unused={...base,resultId:'forms-normal',gameVersion:'0.53.127',telemetryForms:normal};
 for(const p of [legacy,tracked,unused])commitResult(data,storage,b.read(new URL(b.url(p,'result')).hash,'result'));
 const restored=validateBackup(JSON.parse(JSON.stringify(data)));assert.ok(sameRecords(data,restored));assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));assert.equal(syncPlan(data,null,[{id:'head',data:restored}]),'current');
 const merged=prepareBackupMerge(empty(),restored).merged;assert.ok(sameRecords(data,merged));
 const stats=calculateStatistics(restored.matches),jean=stats.rows.get('jean-grey'),druid=stats.rows.get('druid');
 assert.equal(jean.games.played,3);assert.equal(jean.forms.games,2);assert.equal(jean.forms.byResult.wins.games,2);assert.equal(jean.forms.byResult.losses.games,0);
 assert.equal(jean.forms.rows.get(0).games,2);assert.equal(jean.forms.rows.get(1).games,1);assert.equal(jean.forms.rows.get(0).totals['Damage dealt'],4);assert.equal(jean.forms.rows.get(1).totals['Damage dealt'],8);
 assert.equal(jean.forms.rows.get(0).totals['Own turns in form'],4);assert.equal(jean.forms.rows.get(1).totals['Own turns in form'],1);
 assert.deepEqual(jean.forms.rows.get(1).abilities.get('Astral Combat'),[2,1,1]);assert.equal(jean.forms.rows.get(1).totals['Abilities activated'],1);assert.equal(jean.forms.changes.get(JSON.stringify([0,1])),1);
 assert.equal(druid.forms.rows.size,3);assert.equal(druid.forms.rows.get(1).totals['Damage prevented'],3);assert.equal(druid.forms.rows.get(2).totals['Damage dealt'],6);
 assert.ok(!sourceComparison(jean.mechanics).some(row=>row.totals['Damage dealt']>0),'form ledger does not inflate separate combat totals');
 const csv=exportCSV(restored,'boardForms');
 assert.match(csv,/jean-grey,Jean Grey,combined,2,Dark Phoenix,1,2,1,Metric,Damage dealt,,8,8,4/);
 assert.match(csv,/jean-grey,Jean Grey,combined,2,Dark Phoenix,1,2,1,Ability · Failed,Astral Combat,,1,1,0\.5/);
 assert.match(csv,/druid,Druid,combined,2,Bear Form,,,,Transformation,Changes,Cat Form,1/);assert.match(exportCSV(restored,'games'),/Board form telemetry JSON/);
 const event={},root={addEventListener:(type,fn)=>event[type]=fn,querySelector:()=>null},ctl=statsController({root,getData:()=>restored,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>event.click({target:{closest:()=>({dataset:{statsAction,id}})}}),change=(statsField,value)=>event.change({target:{dataset:{statsField},value}});
 ctl.open('jean-grey');click('profile-tab','mechanics');assert.match(ctl.render(),/Compare board forms/);click('detail','board-forms');
 assert.match(ctl.render(),/Board form telemetry: 2 of 3 games covered/);assert.match(ctl.render(),/Per game turn in form/);assert.match(ctl.render(),/Dark Phoenix/);assert.match(ctl.render(),/Form changes/);
 change('measureUnit','turn');assert.match(ctl.render(),/Game turns in form/);
 click('detail',JSON.stringify(['board-form',1]));assert.match(ctl.render(),/Astral Combat/);assert.match(ctl.render(),/Abilities by declaration form/);assert.match(ctl.render(),/4 \/ game turn in form/);
 ctl.open('druid');click('profile-tab','mechanics');click('detail','board-forms');assert.match(ctl.render(),/Druid Form/);assert.match(ctl.render(),/Bear Form/);assert.match(ctl.render(),/Cat Form/);
 const m=merged.matches.find(m=>m.games[0].bridgeResultId==='forms-new');merged.matches[merged.matches.indexOf(m)]=withGames(m,[{...m.games[0],telemetryExcluded:true}]);
 assert.equal(calculateStatistics(merged.matches).rows.get('jean-grey').forms.games,1);assert.deepEqual(validateBackup(merged).matches.find(m=>m.games[0].bridgeResultId==='forms-new').revisions.at(-1).before.games[0].telemetryForms,first);
});
test('form bridge rejects malformed form identity, missing coverage, invalid ability counts and invalid transitions',()=>{
 const hero=['pale-lady','barbarian'],rows=[[0,0,0,1],[0,0,1,1],[0,0,2,1],[0,0,3,1],[0,0,4,1]],valid={v:1,names:['Scratch'],rows:b.packDetailRows(rows,4),abilities:b.packDetailRows([[0,0,0,1,1,0]],6),changes:''};
 const r={...packet,heroes:hero,outcome:'pale-lady',starterId:'pale-lady',telemetryForms:valid};
 assert.doesNotThrow(()=>b.validate(r,'result'));
 for(const patch of [{rows:''},{rows:b.packDetailRows([...rows,[1,0,2,1]],4)},{rows:b.packDetailRows([...rows,[0,2,2,1]],4)},{rows:b.packDetailRows([...rows,rows[0]],4)},{abilities:b.packDetailRows([[0,0,0,1,1,1]],6)},{changes:b.packDetailRows([[0,0,0,1]],4)}])assert.throws(()=>b.validate({...r,telemetryForms:{...valid,...patch}},'result'),/board form/i);
 assert.throws(()=>b.validate({...r,telemetryMechanics:undefined},'result'),/requires detailed/);
 assert.throws(()=>b.validate({...r,testUsed:true},'result'),/Test-mode/);
 assert.doesNotThrow(()=>b.validate({...r,telemetryForms:undefined},'result'));
});
