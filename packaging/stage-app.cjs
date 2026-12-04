'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'..');
const APP_FILES=Object.freeze(['src/host/main.cjs','src/host/entry.cjs','src/host/gamepad-input.cjs','src/host/playback-runtime.cjs','scripts/runtime.json','LICENSE','README.md','packaging/NOTICE.md','packaging/licenses/core-js-MIT.txt','packaging/licenses/Shaka-Apache-2.0.txt','vendor/sportfm-tv/NOTICE.md']);
const PROVIDER_FILES=Object.freeze(['index.html','app.js','app.css','icon.png','largeIcon.png','lib/shaka-player.dash.js','fonts/OFL.txt','fonts/SofiaSans-Black.ttf','fonts/SofiaSans-BlackItalic.ttf','fonts/SofiaSans-Bold.ttf','fonts/SofiaSans-Medium.ttf','fonts/SofiaSans-Regular.ttf','fonts/SofiaSans-SemiBold.ttf','img/channel-1.svg','img/channel-2.svg','img/channel-3.svg','img/channel-4.svg','img/channel-5.svg','img/icon-512.png','img/logo-mark.png','img/splash.jpg']);
function digest(data){return crypto.createHash('sha256').update(data).digest('hex');}
function regular(file,max=2*1024*1024){const st=fs.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||fs.realpathSync(file)!==file||st.size>max)throw Error('PACKAGE_SOURCE_INVALID');return fs.readFileSync(file);}
function stageApp({root=ROOT,destination,revision='local'}={}){
 root=fs.realpathSync(root);
 if(!path.isAbsolute(destination||'')||fs.existsSync(destination)||!/^(?:local|[0-9a-f]{40})$/.test(revision))throw Error('PACKAGE_DESTINATION_INVALID');
 const metadata=JSON.parse(regular(path.join(root,'package.json')));
 if(metadata.name!=='sportfm-tv-linux')throw Error('PACKAGE_IDENTITY_INVALID');
 const configFile=fs.existsSync(path.join(root,'build/provider-release-entry.json'))?path.join(root,'build/provider-release-entry.json'):path.join(root,'build/runtime-entry.json'),config=JSON.parse(regular(configFile,65536));
 const {readEntry}=require(path.join(root,'src/host/entry.cjs'));readEntry(configFile);
 if(config.frontend!=='sportfm'||!path.isAbsolute(config.assetRoot||''))throw Error('PACKAGE_BOOTSTRAP_INVALID');
 fs.mkdirSync(destination,{recursive:true,mode:0o755});const files=[];
 for(const relative of [...APP_FILES,'assets/'+metadata.name+'.png']){
  const data=regular(path.join(root,relative)),target=path.join(destination,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data,{mode:0o644});files.push({path:relative,sha256:digest(data)});
 }
 fs.writeFileSync(path.join(destination,'package.json'),JSON.stringify({name:metadata.name,version:metadata.version,description:metadata.description,main:'src/host/main.cjs',private:true},null,2)+'\n');
 const assets=path.join(destination,'provider-frontend');fs.mkdirSync(assets,{mode:0o755});const providerFiles=[];
 for(const relative of PROVIDER_FILES){
  const expected=config.files.find(item=>item.path===relative),data=regular(path.join(config.assetRoot,relative));
  if(!expected||expected.bytes!==data.length||expected.sha256!==digest(data))throw Error('PACKAGE_BOOTSTRAP_INVALID');
  if(/\.(?:js|html|css)$/.test(relative)&&/access_token|refresh_token|Bearer\s|Authorization\s*:/i.test(data.toString('utf8')))throw Error('PACKAGE_ACCOUNT_STATE_REJECTED');
  const target=path.join(assets,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data,{mode:0o644});
  providerFiles.push({path:relative,bytes:data.length,sha256:digest(data)});
 }
 const build=path.join(destination,'build');fs.mkdirSync(build,{mode:0o755});
 fs.writeFileSync(path.join(build,'runtime-entry.json'),JSON.stringify({layout:'bundled-v1',frontend:'sportfm',assetRootRelative:'../provider-frontend',files:providerFiles},null,2)+'\n',{mode:0o644});
 const manifest={version:metadata.version,sourceRevision:revision,architecture:'x86_64',credentialFree:true,bootstrapIncluded:true,containsAccountSession:false,containsProviderClientCredential:false,originalWebAssetsIncluded:true,providerAssetsInPublicSource:true,releaseDistribution:'experimental-public-preview',files,providerFiles};
 fs.writeFileSync(path.join(destination,'package-manifest.json'),JSON.stringify(manifest,null,2)+'\n');return manifest;
}
if(require.main===module){try{const d=stageApp({destination:process.argv[2],revision:process.argv[3]||'local'});console.log(JSON.stringify({staged:d.files.length,providerFiles:d.providerFiles.length,version:d.version,releaseDistribution:d.releaseDistribution}));}catch{console.error('PACKAGE_STAGING_FAILED');process.exitCode=78;}}
module.exports={stageApp,APP_FILES,PROVIDER_FILES};
