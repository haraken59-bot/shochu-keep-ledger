// Real app in an isolated browser, synthetic local records, no Supabase requests allowed.
const fs=require('fs'),http=require('http'),path=require('path'),a=require('assert/strict'),{chromium}=require('playwright');
const server=http.createServer((req,res)=>{try{let p=new URL(req.url,'http://localhost').pathname;if(p==='/')p='/index.html';res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(path.join(process.cwd(),p)));}catch{res.writeHead(404);res.end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({channel:'msedge',headless:true});try{
const c=await b.newContext({serviceWorkers:'block'}),p=await c.newPage(),errors=[],db=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(u.hostname.endsWith('supabase.co'))db.push(u.pathname);return r.fulfill({status:200,contentType:'text/javascript',body:''});});
await p.goto(origin);await p.evaluate(()=>{
 bottles=[{id:'old',store:'テスト店',name:'黒霧島',volume:900,remaining:10,startedAt:'2025-01-01',lastVisitedAt:'2099-01-01',notes:'引き継がない'}];
 storeVisits=[{id:'prior',store:'テスト店',visitedAt:'2026-01-01'}];remainingHistory=[];labelImages={};saveBottles();saveStoreVisits();saveRemainingHistory();render();
 localStorage.setItem('shochu-keep-ledger-cloud-migration-v1:test','unchanged');
});
const view=()=>p.evaluate(()=>({bottles,storeVisits,remainingHistory,prompt:document.querySelector('#next-bottle-dialog').open}));
// One-shot localStorage failure after some writes: rollback and no choice; retry succeeds.
await p.evaluate(()=>{openDetail('old');const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===STORAGE_KEY){Storage.prototype.setItem=original;throw Error('synthetic quota');}return original.call(this,k,v);};updateDetailRemaining(0);});
let s=await view();a.equal(s.bottles[0].remaining,10);a.equal(s.remainingHistory.length,0);a.equal(s.storeVisits.length,1);a.equal(s.prompt,false);
await p.evaluate(()=>{els.range.value='0';els.range.dispatchEvent(new Event('input',{bubbles:true}));});
s=await view();a.equal(s.prompt,true);a.equal(s.bottles[0].remaining,0);a.equal(s.remainingHistory.length,1);
await p.locator('[data-next-bottle="same"]').click();
const defaults=await p.evaluate(()=>({store:els.storeSelect.value,name:els.nameSelect.value,remaining:els.form.elements.remaining.value,started:els.form.elements.startedAt.value,visit:els.form.elements.lastVisitedAt.value,notes:els.form.elements.notes.value,today:dateToInput(),photo:pendingLabelFile}));
a.equal(defaults.store,'テスト店');a.equal(defaults.name,'黒霧島');a.equal(defaults.remaining,'100');a.equal(defaults.started,defaults.today);a.equal(defaults.visit,defaults.today);a.equal(defaults.notes,'');a.equal(defaults.photo,null);
// Same-brand second bottle at zero; submit twice in one turn.
await p.evaluate(()=>{els.form.elements.remaining.value=0;submitCurrentBottle();submitCurrentBottle();});await p.waitForFunction(()=>document.querySelector('#next-bottle-dialog').open);
s=await view();a.equal(s.bottles.length,2);a.equal(s.bottles[1].name,'黒霧島');a(!('lastVisitedAt' in s.bottles[1]));a.equal(s.bottles[1].remaining,0);
await p.locator('[data-next-bottle="different"]').click();a.equal(await p.locator('#store-select').inputValue(),'テスト店');a(['','__new__'].includes(await p.locator('#name-select').inputValue()));
await p.selectOption('#name-select','__new__');await p.fill('#name-new','二階堂');await p.fill('#remaining','75');await p.locator('#bottle-form button[type=submit]').click();await p.waitForFunction(()=>!document.querySelector('#bottle-dialog').open);
s=await view();a.equal(s.bottles.length,3);a.equal(new Set(s.bottles.map(x=>x.id)).size,3);a.equal(s.bottles[2].remaining,75);a.equal(s.storeVisits.length,2);a(s.bottles.slice(0,2).every(x=>x.remaining===0));
// Existing finish button shares the choice; end creates nothing.
await p.evaluate(()=>openDetail(bottles[2].id));await p.locator('#finish-renew-button').click();await p.locator('[data-next-bottle="end"]').click();s=await view();a.equal(s.bottles.length,3);a.equal(s.bottles[2].remaining,0);
// New registration failure and retry, no duplicate, then quick +/- save zero.
await p.evaluate(()=>{prepareCurrentForm('テスト店');els.nameSelect.value='黒霧島';els.nameSelect.dispatchEvent(new Event('change'));els.formDialog.showModal();const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===STORAGE_KEY){Storage.prototype.setItem=original;throw Error('synthetic quota');}return original.call(this,k,v);};submitCurrentBottle();});await p.waitForFunction(()=>!bottleCommitInProgress);a.equal((await view()).bottles.length,3);
await p.locator('#bottle-form button[type=submit]').click();await p.waitForFunction(()=>!bottleCommitInProgress);a.equal((await view()).bottles.length,4);
await p.evaluate(()=>{openQuickVisit('テスト店');});await p.locator('#quick-bottle-list input[type=range]').fill('10');await p.locator('#quick-bottle-list button').filter({hasText:'−10%'}).click();await p.locator('.quick-save-button').click();a.equal((await view()).prompt,true);await p.locator('[data-next-bottle="end"]').click();
// Conflict/sync-in-progress block before any mutation.
const before=JSON.stringify((await view()).bottles);await p.evaluate(()=>{cloudUpdateAvailable=true;saveBottleRemaining(bottles[0].id,50);prepareCurrentForm('テスト店');els.nameSelect.value='黒霧島';els.nameSelect.dispatchEvent(new Event('change'));els.formDialog.showModal();submitCurrentBottle();});a.equal(JSON.stringify((await view()).bottles),before);await p.evaluate(()=>{cloudUpdateAvailable=false;cloudSyncPromise=Promise.resolve();saveBottleRemaining(bottles[0].id,50);cloudSyncPromise=null;els.formDialog.close();});a.equal(JSON.stringify((await view()).bottles),before);
// Offline local saving and deferred cloud scheduling; no stale-date visits.
await p.evaluate(()=>{Object.defineProperty(navigator,'onLine',{configurable:true,value:false});prepareCurrentForm('テスト店');els.nameSelect.value='黒霧島';els.nameSelect.dispatchEvent(new Event('change'));els.formDialog.showModal();submitCurrentBottle();});await p.waitForFunction(()=>!bottleCommitInProgress);a.equal((await view()).bottles.length,5);
// Ordinary nonzero update and existing undo stay on their original path.
await p.evaluate(async()=>{const bottle=bottles.at(-1);openDetail(bottle.id);saveBottleRemaining(bottle.id,90);await undoLatestRemainingChange(bottle.id,remainingHistoryForBottle(bottle.id)[0].id);});a.equal((await view()).bottles.at(-1).remaining,100);a.equal((await view()).prompt,false);
const persisted=await p.evaluate(()=>localStorage.getItem(STORAGE_KEY));await p.reload();a.equal(await p.evaluate(()=>localStorage.getItem(STORAGE_KEY)),persisted);a.equal((await view()).prompt,false);a.equal(await p.evaluate(()=>localStorage.getItem('shochu-keep-ledger-cloud-migration-v1:test')),'unchanged');a(!(await view()).storeVisits.some(v=>v.visitedAt==='2099-01-01'));
a.deepEqual(errors,[]);a.deepEqual(db,[]);console.log('PASS next-bottle: slider/quick +/-/existing button, same/different/end, 3 IDs, defaults/date separation, failed save rollback/retry, repeated submit, conflict/inflight refusal, offline/reload, baseline unchanged, JS errors0, DB requests0');
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
