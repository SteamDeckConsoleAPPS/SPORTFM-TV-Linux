'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {readEntry,viewport,navigationAllowed}=require('./entry.cjs');
const {installGamepadInput}=require('./gamepad-input.cjs');
const {preparePlaybackRuntime}=require('./playback-runtime.cjs');
const project=require('../../package.json'),spec=require('../../scripts/runtime.json');
function privateDirectory(dir){fs.mkdirSync(dir,{recursive:true,mode:0o700});const st=fs.lstatSync(dir);if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid())throw Error('PRIVATE_PATH_INVALID');fs.chmodSync(dir,0o700);return dir;}
function writePrivate(file,data){fs.writeFileSync(file,data,{mode:0o600});fs.chmodSync(file,0o600);}
function check(){const entry=readEntry(path.resolve(__dirname,'../../build/runtime-entry.json'));return{frontend:entry.frontend,assetIntegrity:'verified',containsAccountSession:false,releaseDistribution:entry.releaseDistribution||'local-research',runtimeRequired:spec.version,scope:'original-tv-ui-prototype',playbackVerified:false};}
async function launch(){
 process.umask(0o077);
 const {app,BrowserWindow,WebContentsView,session,components}=require('electron');app.enableSandbox();
 const entry=readEntry(path.resolve(__dirname,'../../build/runtime-entry.json'));
 const state=privateDirectory(path.join(process.env.XDG_CONFIG_HOME||path.join(os.homedir(),'.config'),project.name));
 app.setName('SPORTFM TV for Linux');app.commandLine.appendSwitch('class',project.name);app.setPath('userData',privateDirectory(path.join(state,'chromium')));app.setPath('crashDumps',privateDirectory(path.join(state,'crash-dumps')));
 app.commandLine.appendSwitch('disable-logging');app.commandLine.appendSwitch('log-level','3');app.commandLine.appendSwitch('disable-crash-reporter');
 if(!app.requestSingleInstanceLock()){app.quit();return;}
 let window,view;app.on('second-instance',()=>{if(window&&!window.isDestroyed()){window.show();window.focus();}});app.on('window-all-closed',()=>app.quit());
 await app.whenReady();
 if(process.versions.electron!==spec.electronVersion||!components)throw Error('CONTENT_RUNTIME_REQUIRED');
 const drm=await preparePlaybackRuntime({components,configDir:app.getPath('userData'),runtimeVersion:process.versions.electron});
 if(drm.status==='restart-required'){app.exit(75);return;}if(drm.status!=='ready')throw Error('PLAYBACK_RUNTIME_UNAVAILABLE');
 const preload=path.join(state,'controller-preload.cjs');writePrivate(preload,"const{contextBridge}=require('electron');contextBridge.executeInMainWorld({func:"+installGamepadInput.toString()+"});\n");
 const profile=session.fromPartition('persist:'+project.name);profile.setPermissionRequestHandler((_wc,name,callback)=>callback(['fullscreen','mediaKeySystem'].includes(name)));profile.setPermissionCheckHandler((_wc,name)=>['fullscreen','mediaKeySystem'].includes(name));profile.on('will-download',event=>event.preventDefault());
 window=new BrowserWindow({width:1280,height:752,minWidth:640,minHeight:360,title:app.getName(),icon:path.join(__dirname,'../../assets/'+project.name+'.png'),backgroundColor:'#000',autoHideMenuBar:true,fullscreen:process.argv.includes('--fullscreen'),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false,devTools:false}});window.setMenu(null);
 view=new WebContentsView({webPreferences:{preload,session:profile,sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false,webSecurity:true,allowRunningInsecureContent:false,devTools:false,autoplayPolicy:'user-gesture-required'}});window.contentView.addChildView(view);
 const wc=view.webContents;wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-attach-webview',event=>event.preventDefault());wc.on('console-message',event=>event.preventDefault());
 for(const name of ['will-navigate','will-redirect'])wc.on(name,(event,url)=>{if(!navigationAllowed(typeof url==='string'?url:event.url,entry))event.preventDefault();});
 function layout(){if(window.isDestroyed()||wc.isDestroyed())return;const[w,h]=window.getContentSize(),v=viewport(w,h);view.setBounds(v.bounds);wc.setZoomFactor(v.zoomFactor);}
 function keyboard(event,input){if(input.type==='keyDown'&&input.key==='F11'){event.preventDefault();window.setFullScreen(!window.isFullScreen());}}
 wc.on('before-input-event',keyboard);window.webContents.on('before-input-event',keyboard);for(const name of ['resize','enter-full-screen','leave-full-screen'])window.on(name,layout);wc.on('did-finish-load',layout);
 window.on('closed',()=>{if(!wc.isDestroyed())wc.close();});layout();await wc.loadURL(entry.url);layout();wc.focus();
 const delayArg=process.argv.find(arg=>arg.startsWith('--capture-after-ms='));
 if(delayArg){const delay=Number(delayArg.split('=')[1]);if(!Number.isInteger(delay)||delay<1000||delay>120000)throw Error('CAPTURE_ARGUMENT_INVALID');setTimeout(async()=>{if(wc.isDestroyed())return;try{writePrivate(path.join(state,'visual-proof.png'),(await wc.capturePage()).toPNG());const status=await wc.executeJavaScript("({body:!!document.body,elements:document.querySelectorAll('*').length,video:[...document.querySelectorAll('video')].map(v=>({ready:v.readyState,width:v.videoWidth,height:v.videoHeight,error:v.error?.code??null})),viewport:[innerWidth,innerHeight],buttons:document.querySelectorAll('[role=button],button').length})");writePrivate(path.join(state,'ui-status.json'),JSON.stringify(status,null,2));}catch{writePrivate(path.join(state,'capture-failed.txt'),'CAPTURE_FAILED\n');}},delay).unref();}
}
module.exports={check};
if(process.argv.includes('--check')){try{console.log(JSON.stringify(check()));}catch{console.error('ENTRY_CHECK_FAILED');process.exitCode=78;}}else if(process.type==='browser')launch().catch(()=>{process.stderr.write('TV_HOST_START_FAILED\n');require('electron').app.exit(78);});
