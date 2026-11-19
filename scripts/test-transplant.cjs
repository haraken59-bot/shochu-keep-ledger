const fs=require('fs'),cp=require('child_process'),a=require('assert/strict');
const src=fs.readFileSync('app.js','utf8').replace(/\r\n/g,'\n'),base=cp.execFileSync('git',['show','HEAD:app.js'],{encoding:'utf8'}).replace(/\r\n/g,'\n');
function functions(s){return new Map([...s.matchAll(/^(?:async )?function (\w+)\([^]*?^}/gm)].map(m=>[m[1],m[0]]));}
const before=functions(base),after=functions(src),allowed=new Set(['saveBottleRemaining','finishAndOpenNextBottleForm','prepareCurrentForm','commitBottleDraftOnce','commitBottleDraft','submitCurrentBottle']);let unchanged=0;
for(const [name,text] of before){if(!allowed.has(name)){a.equal(after.get(name),text,name+' must remain current');unchanged++;}}
a.equal(src.slice(src.indexOf('// Separate cloud-only metadata')),base.slice(base.indexOf('// Separate cloud-only metadata')));
function changes(cwd){return cp.execFileSync('git',['diff','--','app.js','index.html'],{cwd,encoding:'utf8'}).replace(/\r\n/g,'\n').split('\n').filter(x=>/^[+-]/.test(x)&&!/^---|^\+\+\+/.test(x)).join('\n');}
a.equal(changes(process.cwd()),changes('../..'),'only candidate feature additions/removals ported');
for(const f of ['service-worker.js','styles.css','manifest.webmanifest','supabase-config.js'])a.equal(fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),cp.execFileSync('git',['show','HEAD:'+f],{encoding:'utf8'}).replace(/\r\n/g,'\n'),f);
console.log('PASS transplant: '+unchanged+' existing functions byte-equal; shared-store metadata/events unchanged; exact feature delta only; current config/SW/styles/manifest unchanged');
