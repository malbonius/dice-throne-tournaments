import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {empty,validateBackup} from '../src/domain.js';
import {commitResult} from '../src/result-import.js';
import {calculateStatistics} from '../src/statistics.js';
import {statusKey} from '../src/status-statistics.js';
import {prepareBackupMerge} from '../src/backup-merge.js';
import {prepareDriveRestore} from '../src/backup-sync.js';
import {sameRecords} from '../src/storage.js';
import {exportCSV} from '../src/csv.js';
import {statsController} from '../src/statistics-ui.js';
const b=globalThis.DTBridge;
const packet=JSON.parse(readFileSync(new URL('./fixtures/cyclops-removal-result.json',import.meta.url),'utf8'));
const storage={getItem:()=>null};
const get=(r,dir,name)=>r.removals.rows.get(statusKey(dir,name));
function actual(){const d=empty();commitResult(d,storage,packet);return d;}
function historical(){
 const r=structuredClone(packet);r.resultId='legacy-deferred-transfer';r.gameVersion='0.53.131';
 const q=b.decodeRemovals(r.telemetryRemovals),names=[...q.names],rows=q.rows.map(row=>{
  if(b.removalReasons[row[2]]!=='Transferred')return row;
  const source=names[row[4]]+' (not received)';let index=names.indexOf(source);if(index<0){index=names.length;names.push(source);}
  return [row[0],row[1],5,row[3],index,row[5],row[6]];
 });
 r.telemetryRemovals={v:1,names,rows:b.packDetailRows(rows,7)};
 return r;
}
test('actual captured Offline result imports, preserves all three named sources and survives backup/Drive round-trip',()=>{
 const data=actual(),restored=validateBackup(JSON.parse(JSON.stringify(data)));
 assert.ok(sameRecords(data,restored));
 assert.ok(sameRecords(data,prepareDriveRestore(empty(),restored)));
 assert.ok(sameRecords(data,prepareBackupMerge(empty(),restored).merged));
 const stats=calculateStatistics(restored.matches),cy=stats.rows.get('cyclops'),ba=stats.rows.get('barbarian');
 assert.equal(get(cy,'own','Support').totals['Transferred out'],1);
 assert.equal(get(ba,'other','Support').totals['Transferred in'],1);
 assert.equal(get(ba,'removed','Support').totals['Opponent tokens transferred'],1);
 assert.equal(ba.removals.sourceRows.get(statusKey('removed-source','Transference!')).totals['Opponent tokens transferred'],1);
 assert.equal(get(cy,'own','Battle Plan').totals['Removed by opponent'],1);
 assert.equal(ba.removals.sourceRows.get(statusKey('removed-source','Buh, Bye!')).totals['Opponent tokens removed'],1);
 assert.equal(get(cy,'received','Burn').totals['Removed by self'],1);
 assert.equal(cy.removals.sourceRows.get(statusKey('removed-source','Cleanse')).totals['Own tokens removed'],1);
 assert.match(exportCSV(restored,'statusRemovals'),/Transference!/);
});
test('legacy delayed transfer loss is discoverable without inventing a confirmed receive or modifying stored history',()=>{
 let data=empty();const old=historical();commitResult(data,storage,old);const original=structuredClone(data);
 let stats=calculateStatistics(data.matches),cy=stats.rows.get('cyclops'),ba=stats.rows.get('barbarian');
 assert.equal(get(cy,'own','Support').totals['Transfer receipt unconfirmed'],1);
 assert.equal(get(cy,'own','Support').totals['Transferred out'],undefined);
 assert.equal(get(ba,'other','Support'),undefined);
 assert.equal(get(ba,'removed','Support').totals['Opponent token transfers unconfirmed'],1);
 assert.equal(ba.removals.sourceRows.get(statusKey('removed-source','Transference!')).totals['Opponent token transfers unconfirmed'],1);
 assert.deepEqual(data,original);
 assert.match(exportCSV(data,'statusRemovals'),/Transfer receipt unconfirmed,Transference! \(by opponent\)/);
 assert.match(exportCSV(data,'statusRemovals'),/Opponent token transfers unconfirmed,Support/);
 const events={},root={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null},ctl=statsController({root,getData:()=>data,refresh(){},isActive:()=>true});
 const click=(statsAction,id)=>events.click({target:{closest:()=>({dataset:{statsAction,id}})}});
 const change=(statsField,value)=>events.change({target:{dataset:{statsField,value},value}});
 ctl.open('cyclops');click('profile-tab','status');assert.match(ctl.render(),/1 transfer receipt unconfirmed/);
 click('detail',statusKey('own','Support'));
 assert.match(ctl.render(),/Transfer receipt unconfirmed/);assert.match(ctl.render(),/Transference! \(by opponent\)/);
 ctl.open('barbarian');click('profile-tab','status');click('direction','removed');change('removalView','sources');
 assert.match(ctl.render(),/Transference!/);
 click('detail',statusKey('removed-source','Transference!'));assert.match(ctl.render(),/Opponent token transfers unconfirmed/);assert.match(ctl.render(),/Support/);
 ctl.open('barbarian');click('profile-tab','cards');click('detail',JSON.stringify(['card',1,'Transference!']));
 assert.match(ctl.render(),/Transfer receipt unconfirmed/);assert.match(ctl.render(),/Opponent token transfers unconfirmed/);
 // Confirmed and unconfirmed events remain distinct if both versions exist.
 commitResult(data,storage,packet);data=structuredClone(data);
 stats=calculateStatistics(data.matches);cy=stats.rows.get('cyclops');
 assert.equal(get(cy,'own','Support').totals['Transferred out'],1);
 assert.equal(get(cy,'own','Support').totals['Transfer receipt unconfirmed'],1);
 click('home');click('global-page','status');click('direction','removed');change('removalView','sources');click('detail',statusKey('removed-source','Transference!'));
 assert.match(ctl.render(),/Tokens affected by this source/);
 assert.match(ctl.render(),/Support[^]*1 opponent token transfers unconfirmed/);
 assert.match(ctl.render(),/1 opponent tokens transferred/);
});
