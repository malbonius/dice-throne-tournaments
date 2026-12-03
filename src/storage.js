import {empty,validateBackup,VERSION} from './domain.js';
const DB='dice-throne-tournament-manager', STORE='state';
let dbPromise;
function db(){return dbPromise??=new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE);req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result);};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other app tabs and retry.'));});}
// Read-only recovery path, deliberately bypassing schema validation. Never writes.
async function readRecord(key){const d=await db();return new Promise((resolve,reject)=>{const req=d.transaction(STORE).objectStore(STORE).get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
export const readRaw = () => readRecord('main');
export const readSyncRecovery = () => readRecord('before-drive-sync');
export async function load(){const raw=await readRaw();return raw===undefined?empty():validateBackup(raw);}
// Compare the authoritative records, ignoring only the release label. The read and
// write are in one IndexedDB transaction so another tab cannot race between them.
export function sameRecords(a,b){
 const normalise=v=>{const x=validateBackup(structuredClone(v??empty()));const {appVersion,...records}=x;return JSON.stringify(records);};
 return normalise(a)===normalise(b);
}
export async function save(data,expected,{keepPrevious=false,requireMissing=false}={}){
 const snapshot=structuredClone(data);snapshot.appVersion=VERSION;validateBackup(snapshot);
 const d=await db();return new Promise((resolve,reject)=>{
  const tx=d.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);let failure;
  tx.oncomplete=()=>resolve();tx.onerror=()=>reject(failure||tx.error);tx.onabort=()=>reject(failure||tx.error||Error('Save aborted'));
  const req=store.get('main');req.onsuccess=()=>{try{
   if((requireMissing&&req.result!==undefined)||!sameRecords(req.result,expected))throw Error('Another app window changed your records. Nothing was overwritten. Reload before trying again.');
   if(keepPrevious&&req.result!==undefined)store.put(req.result,'before-drive-sync');
   store.put(snapshot,'main');
  }catch(e){failure=e;tx.abort();}};
 });
}
