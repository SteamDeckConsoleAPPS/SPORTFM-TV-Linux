'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const identities={'sportfm-tv-linux':{frontend:'sportfm',appId:'gr.sportfmtv.tv'},'eon-tv-linux':{frontend:'eon',appId:'eon'},'novatv-linux':{frontend:'novatv',appId:'uc.flex.gr.smarttv'}};
function main(){
 process.umask(0o077);const root=path.resolve(__dirname,'..'),identity=identities[require('../package.json').name],arg=process.argv.slice(2);
 if(!identity||arg.length!==1||!path.isAbsolute(arg[0]))throw Error('ASSET_ARGUMENT_INVALID');
 const assetRoot=fs.realpathSync(arg[0]);if(fs.lstatSync(arg[0]).isSymbolicLink()||!fs.statSync(assetRoot).isDirectory())throw Error('ASSET_ROOT_INVALID');
 const info=JSON.parse(fs.readFileSync(path.join(assetRoot,'appinfo.json'),'utf8'));
 if(info.id!==identity.appId||info.main!=='index.html'||info.type!=='web')throw Error('ASSET_IDENTITY_INVALID');
 const files=[];let total=0;
 function walk(directory,depth){if(depth>32)throw Error('ASSET_BOUNDS_INVALID');for(const item of fs.readdirSync(directory,{withFileTypes:true})){
  const file=path.join(directory,item.name),stat=fs.lstatSync(file);if(stat.isSymbolicLink())throw Error('ASSET_LINK_REJECTED');
  if(stat.isDirectory()){walk(file,depth+1);continue;}if(!stat.isFile()||stat.size>64*1024*1024||files.length>=10000)throw Error('ASSET_BOUNDS_INVALID');
  const data=fs.readFileSync(file);total+=data.length;if(total>100*1024*1024)throw Error('ASSET_BOUNDS_INVALID');
  if(/\.(?:html|js|css)$/.test(file)&&data.subarray(0,14).toString('ascii')==='NCGFILE_HEADER')throw Error('READABLE_APPLICATION_ASSETS_REQUIRED');
  files.push({path:path.relative(assetRoot,file),bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')});
 }}walk(assetRoot,0);
 const build=path.join(root,'build');fs.mkdirSync(build,{recursive:true,mode:0o700});const st=fs.lstatSync(build);if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid())throw Error('PRIVATE_PATH_INVALID');fs.chmodSync(build,0o700);
 const target=path.join(build,'runtime-entry.json');try{const old=fs.lstatSync(target);if(!old.isFile()||old.isSymbolicLink()||old.uid!==process.getuid())throw Error('PRIVATE_PATH_INVALID');}catch(error){if(error.code!=='ENOENT')throw error;}
 const temporary=path.join(build,'.entry-'+crypto.randomBytes(8).toString('hex')+'.tmp');fs.writeFileSync(temporary,JSON.stringify({frontend:identity.frontend,assetRoot,files},null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(temporary,target);console.log('PRIVATE_APPLICATION_ASSETS_CONFIGURED');
}
try{main();}catch{process.stderr.write('PRIVATE_ASSET_CONFIGURATION_FAILED\n');process.exitCode=78;}
