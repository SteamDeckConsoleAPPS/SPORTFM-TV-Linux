'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {stageApp,PROVIDER_FILES}=require('../stage-app.cjs');
function temp(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sportfm-stage-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('preview package is self contained with only pinned static provider files',t=>{
 const dir=temp(t),dest=path.join(dir,'App With Spaces'),manifest=stageApp({destination:dest});
 assert.equal(manifest.releaseDistribution,'experimental-public-preview');assert.equal(manifest.containsAccountSession,false);assert.equal(manifest.containsProviderClientCredential,false);assert.equal(manifest.originalWebAssetsIncluded,true);assert.equal(manifest.providerFiles.length,PROVIDER_FILES.length);
 const entry=require(path.join(dest,'src/host/entry.cjs')).readEntry(path.join(dest,'build/runtime-entry.json'));
 assert.equal(entry.frontend,'sportfm');assert.equal(entry.url,require('node:url').pathToFileURL(path.join(dest,'provider-frontend/index.html')).href);
 assert.equal(fs.existsSync(path.join(dest,'provider-frontend/appinfo.json')),false);
 assert.doesNotMatch(fs.readFileSync(path.join(dest,'build/runtime-entry.json'),'utf8'),/\/home\/|clientSecret|access_token/);
});
test('bundled manifest cannot redirect outside its fixed asset directory',t=>{
 const dir=temp(t),dest=path.join(dir,'dest');stageApp({destination:dest});const file=path.join(dest,'build/runtime-entry.json'),value=JSON.parse(fs.readFileSync(file,'utf8')),read=require(path.join(dest,'src/host/entry.cjs')).readEntry;
 value.assetRootRelative='../../outside';fs.writeFileSync(file,JSON.stringify(value));assert.throws(()=>read(file),/ENTRY_CONFIG_INVALID/);
 value.assetRootRelative='../provider-frontend';fs.writeFileSync(file,JSON.stringify(value));fs.chmodSync(file,0o666);assert.throws(()=>read(file),/ENTRY_CONFIG_INVALID/);
});
test('bundled provider file tampering or symlinks are rejected',t=>{
 const dir=temp(t),dest=path.join(dir,'dest');stageApp({destination:dest});const file=path.join(dest,'build/runtime-entry.json'),target=path.join(dest,'provider-frontend/app.js'),read=require(path.join(dest,'src/host/entry.cjs')).readEntry,original=fs.readFileSync(target);
 fs.appendFileSync(target,'changed');assert.throws(()=>read(file),/ENTRY_ASSET_INVALID/);
 fs.unlinkSync(target);const outside=path.join(dir,'app.js');fs.writeFileSync(outside,original);fs.symlinkSync(outside,target);assert.throws(()=>read(file),/ENTRY_ASSET_INVALID/);
});
test('staging refuses existing output rather than mixing a previous profile',t=>{const dest=temp(t);assert.throws(()=>stageApp({destination:dest}),/PACKAGE_DESTINATION_INVALID/);});
