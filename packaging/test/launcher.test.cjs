'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { APP_FILES, SOURCE_FILES, stageApp } = require('../stage-app.cjs');
const ROOT = path.resolve(__dirname, '../..');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spotify-package-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const appdir = path.join(root, 'App With Spaces'), electron = path.join(appdir, 'opt/electron/electron');
  fs.mkdirSync(path.dirname(electron), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'packaging/AppRun'), path.join(appdir, 'AppRun'));
  fs.chmodSync(path.join(appdir, 'AppRun'), 0o755);
  fs.writeFileSync(electron, '#!/bin/sh\nprintf "node=%s\\n" "${ELECTRON_RUN_AS_NODE:-0}"\nprintf "arg=%s\\n" "$@"\nif [ "${FAKE_ERROR:-0}" = 1 ]; then echo "No usable sandbox!" >&2; exit 42; fi\n', { mode: 0o755 });
  fs.appendFileSync(electron, 'if [ -n "${FAKE_RESTART:-}" ]; then\n count=0\n if [ -f "$HOME/restart-count" ]; then read -r count < "$HOME/restart-count"; fi\n count=$((count + 1))\n printf "%s\\n" "$count" > "$HOME/restart-count"\n if [ "$FAKE_RESTART" = always ] || [ "$count" -eq 1 ]; then exit 75; fi\nfi\n');
  const state = path.join(root, 'state');
  function run(args = [], extra = {}) {
    const env = { PATH: process.env.PATH, HOME: root, XDG_STATE_HOME: state, ...extra };
    return cp.spawnSync(path.join(appdir, 'AppRun'), args, { env, encoding: 'utf8' });
  }
  return { root, appdir, state, run };
}
test('check starts bundled runtime without display, user state or sandbox override', t => {
  const f = fixture(t), out = f.run(['--check']);
  assert.equal(out.status, 0); assert.match(out.stdout, /^node=1/m);
  assert.match(out.stdout, /arg=--check/); assert.doesNotMatch(out.stdout, /--no-sandbox/);
  assert.equal(fs.existsSync(f.state), false);
});
test('desktop selects X11 and retains sandbox', t => {
  const f = fixture(t), out = f.run([], { DISPLAY: ':1', ELECTRON_RUN_AS_NODE: '1' });
  assert.equal(out.status, 0); assert.match(out.stdout, /^node=0/m);
  assert.match(out.stdout, /arg=--ozone-platform=x11/);
  assert.doesNotMatch(out.stdout, /arg=--fullscreen|arg=--no-sandbox/);
  assert.equal(fs.statSync(path.join(f.state, 'sportfm-tv-linux')).mode & 0o777, 0o700);
  assert.equal(fs.statSync(path.join(f.state, 'sportfm-tv-linux/startup.log')).mode & 0o777, 0o600);
});
test('Wayland-only selects Wayland and Gaming Mode alone enables fullscreen', t => {
  const f = fixture(t), out = f.run([], { WAYLAND_DISPLAY: 'wayland-0', XDG_RUNTIME_DIR: f.root, SteamGamepadUI: '1' });
  assert.equal(out.status, 0); assert.match(out.stdout, /arg=--ozone-platform=wayland/);
  assert.match(out.stdout, /arg=--fullscreen/);
});
test('missing display reports an actionable private failure and does not launch', t => {
  const f = fixture(t), out = f.run();
  assert.equal(out.status, 78); assert.match(out.stderr, /TV_APP_NO_DISPLAY/);
  assert.equal(out.stdout, '');
});
test('sandbox failure is logged and propagated without a fallback launch', t => {
  const f = fixture(t), out = f.run([], { DISPLAY: ':1', FAKE_ERROR: '1' });
  assert.equal(out.status, 42); assert.match(out.stderr, /TV_APP_SANDBOX_UNAVAILABLE/);
  assert.doesNotMatch(out.stdout, /--no-sandbox/);
  assert.equal((out.stdout.match(/^node=/gm) || []).length, 1);
});
test('help works without a display and explains FUSE-free extraction', t => {
  const f = fixture(t), out = f.run(['--help']);
  assert.equal(out.status, 0); assert.match(out.stdout, /--appimage-extract-and-run/);
  assert.equal(fs.existsSync(f.state), false);
});
test('AppRun keeps the parent alive for exactly one component-triggered process restart', t => {
  const f=fixture(t),out=f.run(['--fullscreen'],{DISPLAY:':1',FAKE_RESTART:'once'});
  assert.equal(out.status,0);assert.equal((out.stdout.match(/^node=/gm)||[]).length,2);
  assert.equal(fs.readFileSync(path.join(f.root,'restart-count'),'utf8').trim(),'2');
  assert.equal((out.stdout.match(/^arg=--fullscreen$/gm)||[]).length,2);
  assert.doesNotMatch(out.stdout,/--no-sandbox/);
});
test('AppRun never loops indefinitely when two consecutive children request restart', t => {
  const f=fixture(t),out=f.run([],{DISPLAY:':1',FAKE_RESTART:'always'});
  assert.equal(out.status,75);assert.equal((out.stdout.match(/^node=/gm)||[]).length,2);
  assert.match(out.stderr,/TV_APP_COMPONENT_RESTART_LIMIT/);
});
test('Steam-style SIGTERM is forwarded to the owned runtime and AppRun waits for it', async t => {
  const f=fixture(t),runtime=path.join(f.appdir,'opt/electron/electron');
  fs.writeFileSync(runtime,'#!/usr/bin/env node\nconst fs=require("node:fs"),path=require("node:path");\nfs.writeFileSync(path.join(process.env.HOME,"child-pid"),String(process.pid));\nprocess.on("SIGTERM",()=>{fs.writeFileSync(path.join(process.env.HOME,"child-stopped"),"yes");process.exit(0);});\nsetInterval(()=>{},1000);\n',{mode:0o755});
  const child=cp.spawn(path.join(f.appdir,'AppRun'),[],{env:{PATH:process.env.PATH,HOME:f.root,XDG_STATE_HOME:f.state,DISPLAY:':1'},stdio:'ignore'});
  let runtimePid;
  t.after(()=>{try{child.kill('SIGKILL');}catch{}if(runtimePid){try{process.kill(runtimePid,'SIGKILL');}catch{}}});
  const closed=new Promise(resolve=>child.once('exit',(code,signal)=>resolve({code,signal})));
  const started=Date.now();while(!fs.existsSync(path.join(f.root,'child-pid'))){assert.ok(Date.now()-started<3000,'owned runtime must start');await new Promise(r=>setTimeout(r,10));}
  runtimePid=Number(fs.readFileSync(path.join(f.root,'child-pid'),'utf8'));
  child.kill('SIGTERM');let timer;const result=await Promise.race([closed,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('owned shutdown timed out')),3000);})]);clearTimeout(timer);
  assert.equal(result.code,143);assert.equal(fs.readFileSync(path.join(f.root,'child-stopped'),'utf8'),'yes');
  assert.throws(()=>process.kill(runtimePid,0),error=>error.code==='ESRCH');runtimePid=null;
});

test('caller sandbox switches are rejected without launching',t=>{const f=fixture(t),out=f.run(['--no-sandbox'],{DISPLAY:':1'});assert.equal(out.status,64);assert.equal(out.stdout,'');assert.equal(fs.existsSync(f.state),false);});
