'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {readEntry,viewport,navigationAllowed}=require('../src/host/entry.cjs');
test('pinned original assets reject tampering and escaping paths',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tv-entry-'));fs.chmodSync(dir,0o700);
 try{const source=Buffer.from('<html></html>');fs.writeFileSync(path.join(dir,'index.html'),source,{mode:0o600});const config={frontend:'sportfm',assetRoot:dir,files:[{path:'index.html',bytes:source.length,sha256:crypto.createHash('sha256').update(source).digest('hex')}]};const file=path.join(dir,'entry.json');fs.writeFileSync(file,JSON.stringify(config),{mode:0o600});const entry=readEntry(file);assert.equal(entry.frontend,'sportfm');assert.equal(navigationAllowed('https://example.com/',entry),false);assert.equal(navigationAllowed(entry.url,entry),true);fs.writeFileSync(path.join(dir,'index.html'),'tampered');assert.throws(()=>readEntry(file),/ENTRY_ASSET_INVALID/);config.files[0].path='../index.html';fs.writeFileSync(file,JSON.stringify(config));assert.throws(()=>readEntry(file),/ENTRY_ASSET_INVALID/);}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('TV viewport stays 1920x1080 logical pixels at desktop and handheld sizes',()=>{
 for(const [w,h] of [[1280,720],[1280,800],[1920,1080],[800,600]]){const v=viewport(w,h);assert.ok(v.bounds.width<=w&&v.bounds.height<=h);assert.ok(Math.abs(v.bounds.width/v.zoomFactor-1920)<2);assert.ok(Math.abs(v.bounds.height/v.zoomFactor-1080)<2);}
});
