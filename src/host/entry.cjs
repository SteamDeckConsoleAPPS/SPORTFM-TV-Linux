'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
function digest(file){return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
function readEntry(file){
 const st=fs.lstatSync(file);
 if(!st.isFile()||st.isSymbolicLink()||st.size>65536)throw Error('ENTRY_CONFIG_INVALID');
 const value=JSON.parse(fs.readFileSync(file,'utf8'));
 if(value.layout==='bundled-v1'){
  if(value.frontend!=='sportfm'||value.assetRootRelative!=='../provider-frontend'||value.assetRoot!==undefined||(st.mode&0o777)!==0o644)throw Error('ENTRY_CONFIG_INVALID');
  value.assetRoot=path.resolve(path.dirname(file),value.assetRootRelative);
 }else if(st.mode&0o077)throw Error('ENTRY_CONFIG_INVALID');
 if(!['sportfm','eon'].includes(value.frontend)||!path.isAbsolute(value.assetRoot)||!Array.isArray(value.files)||!value.files.length)throw Error('ENTRY_CONFIG_INVALID');
 const root=fs.realpathSync(value.assetRoot);
 if(fs.lstatSync(value.assetRoot).isSymbolicLink())throw Error('ENTRY_CONFIG_INVALID');
 for(const item of value.files){
  if(typeof item.path!=='string'||path.isAbsolute(item.path)||item.path.split(/[\\/]/).some(p=>!p||p==='..'||p==='.')||!/^\w[\w./-]*$/.test(item.path)||!Number.isInteger(item.bytes)||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('ENTRY_ASSET_INVALID');
  const asset=path.join(root,item.path),s=fs.lstatSync(asset);
  if(!s.isFile()||s.isSymbolicLink()||fs.realpathSync(asset)!==asset||s.size!==item.bytes||digest(asset)!==item.sha256)throw Error('ENTRY_ASSET_INVALID');
 }
 let url=pathToFileURL(path.join(root,'index.html')).href;
 if(value.frontend==='eon'){
  const source=fs.readFileSync(path.join(root,'redirect.js'),'utf8'),params=new URLSearchParams();
  for(const key of ['clientId','clientSecret','productId']){
   const match=source.match(new RegExp('var '+key+' = "([^"\\r\\n]+)"'));
   if(!match||match[1].length>256)throw Error('ENTRY_BOOTSTRAP_INVALID');
   params.set(key,match[1]);
  }
  url='https://lg.global.united.cloud/?'+params.toString();
 }
 return{frontend:value.frontend,root,url,releaseDistribution:value.layout==='bundled-v1'?'experimental-public-preview':'local-research'};
}
function viewport(width,height){const scale=Math.min(width/1920,height/1080);return{bounds:{x:Math.floor((width-1920*scale)/2),y:Math.floor((height-1080*scale)/2),width:Math.floor(1920*scale),height:Math.floor(1080*scale)},zoomFactor:scale};}
function navigationAllowed(url,entry){try{const u=new URL(url);if(u.username||u.password||u.port)return false;if(u.protocol==='file:')return entry.frontend==='sportfm'&&u.href===entry.url;return u.protocol==='https:'&&(u.hostname==='lg.global.united.cloud'||u.hostname.endsWith('.united.cloud'));}catch{return false;}}
module.exports={readEntry,viewport,navigationAllowed};
