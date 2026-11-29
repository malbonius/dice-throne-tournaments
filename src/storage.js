import {empty,validateBackup,VERSION} from './domain.js';
const DB='dice-throne-tournament-manager', STORE='state';
let dbPromise;
function db(){return dbPromise??=new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE);req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result);};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other app tabs and retry.'));});}
export async function load(){const d=await db();return new Promise((resolve,reject)=>{const req=d.transaction(STORE).objectStore(STORE).get('main');req.onsuccess=()=>{try{resolve(req.result?validateBackup(req.result):empty());}catch(e){reject(e);}};req.onerror=()=>reject(req.error);});}
export async function save(data){const snapshot=structuredClone(data);snapshot.appVersion=VERSION;validateBackup(snapshot);const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction(STORE,'readwrite');tx.objectStore(STORE).put(snapshot,'main');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Save aborted'));});}
