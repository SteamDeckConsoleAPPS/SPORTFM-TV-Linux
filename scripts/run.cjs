'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const spec=require('./runtime.json');
function hash(file){return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
async function main(){
 const executable=process.env.TV_ELECTRON_PATH,args=process.argv.slice(2);
 if(!executable||!path.isAbsolute(executable)||process.platform!==spec.platform||process.arch!==spec.arch||hash(executable)!==spec.executableSha256||hash(path.join(path.dirname(executable),'libffmpeg.so'))!==spec.ffmpegSha256)throw Error('RUNTIME_IDENTITY_INVALID');
 if(args.some(arg=>arg!=='--fullscreen'&&!/^--capture-after-ms=\d+$/.test(arg)))throw Error('ARGUMENT_INVALID');
 const env={};for(const key of ['PATH','HOME','LANG','LC_ALL','TZ','DISPLAY','XAUTHORITY','WAYLAND_DISPLAY','XDG_RUNTIME_DIR','DBUS_SESSION_BUS_ADDRESS','PULSE_SERVER','PIPEWIRE_REMOTE','XDG_SESSION_TYPE','XDG_CURRENT_DESKTOP','XDG_CONFIG_HOME'])if(typeof process.env[key]==='string')env[key]=process.env[key];
 const helper='/opt/google/chrome/chrome-sandbox',st=fs.lstatSync(helper);if(!st.isFile()||st.isSymbolicLink()||st.uid!==0||(st.mode&0o7777)!==0o4755)throw Error('SANDBOX_HELPER_INVALID');env.CHROME_DEVEL_SANDBOX=helper;
 const backend=env.DISPLAY?'x11':env.WAYLAND_DISPLAY?'wayland':null;if(!backend)throw Error('DISPLAY_UNAVAILABLE');
 for(let attempt=0;attempt<2;attempt++){const code=await new Promise(resolve=>{const child=spawn(executable,[path.resolve(__dirname,'..'),'--ozone-platform='+backend,...args],{env,stdio:'inherit'});child.on('error',()=>resolve(78));child.on('exit',code=>resolve(Number.isInteger(code)?code:1));});if(code!==75||attempt===1)return code;}
}
main().then(code=>{process.exitCode=code;}).catch(()=>{process.stderr.write('TV_START_FAILED\n');process.exitCode=78;});
