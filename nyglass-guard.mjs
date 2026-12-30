import {existsSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,dirname} from 'node:path'
import {spawnSync,spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))

const agyZhApp=join(homedir(),'Applications/Antigravity 中文.app')
const apps=[]
if(existsSync('Codex.png')){
 apps.push({name:'Codex',appName:'ChatGPT',exe:'/Applications/ChatGPT.app/Contents/MacOS/ChatGPT',bundle:'/Applications/ChatGPT.app/'})
}
if(existsSync('Antigravity.jpg')){
 apps.push(
  {name:'AntigravityZh',appName:agyZhApp,exe:join(agyZhApp,'Contents/MacOS/Antigravity'),bundle:agyZhApp+'/'},
  {name:'Antigravity',appName:'Antigravity',exe:'/Applications/Antigravity.app/Contents/MacOS/Antigravity',bundle:'/Applications/Antigravity.app/'}
 )
}

const WINDOW_MS=90_000
const MAX_ATTEMPTS_IN_WINDOW=2
const BACKOFF_MS=300_000
const COOLDOWN_MS=20_000
const STABLE_MS=30_000

const lastAttempt=new Map()
const attemptHistory=new Map()
const blockedUntil=new Map()
const stableSince=new Map()

function inspectProcs(){
 const r=spawnSync('/bin/ps',['-axo','args='],{encoding:'utf8',env:{...process.env,LC_ALL:'en_US.UTF-8',LANG:'en_US.UTF-8'}})
 if(r.status!==0||typeof r.stdout!=='string')return []
 return r.stdout.split('\n').map(s=>s.trim()).filter(Boolean)
}

function isMainProc(line,target){
 return line===target.exe||line.startsWith(target.exe+' ')
}

function isAnyBundleProc(line,target){
 return isMainProc(line,target)||line.startsWith(target.bundle+'Contents/')
}

async function ensureThemed(target){
 const lines=inspectProcs()
 const matching=lines.filter(l=>isMainProc(l,target))
 if(!matching.length){
  stableSince.delete(target.name)
  return
 }
 const now=Date.now()
 if(matching.some(l=>l.includes('--remote-debugging-pipe'))){
  const since=stableSince.get(target.name)
  if(!since){
   stableSince.set(target.name,now)
  }else if(now-since>=STABLE_MS){
   attemptHistory.delete(target.name)
   blockedUntil.delete(target.name)
  }
  return
 }
 stableSince.delete(target.name)

 // Skip if a live.mjs launcher for this target is already in progress
 if(lines.some(l=>l.includes('live.mjs '+target.name)))return

 const until=blockedUntil.get(target.name)||0
 if(now<until)return

 if(now-(lastAttempt.get(target.name)||0)<COOLDOWN_MS)return

 const recent=(attemptHistory.get(target.name)||[]).filter(t=>now-t<WINDOW_MS)
 if(recent.length>=MAX_ATTEMPTS_IN_WINDOW){
  blockedUntil.set(target.name,now+BACKOFF_MS)
  attemptHistory.set(target.name,recent)
  console.error(new Date().toISOString(),`Circuit breaker: ${target.name} relaunched ${recent.length} times within ${WINDOW_MS/1000}s, pausing for ${BACKOFF_MS/1000}s`)
  return
 }

 recent.push(now)
 attemptHistory.set(target.name,recent)
 lastAttempt.set(target.name,now)
 console.log(new Date().toISOString(),'Detected unthemed',target.name,'— upgrading to Liquid Glass...')
 spawnSync('/usr/bin/osascript',['-e',`tell application "${target.appName}" to quit`],{encoding:'utf8'})

 // Wait for main process AND bundle helper processes to exit cleanly
 for(let i=0;i<100;i++){
  await wait(100)
  const procs=inspectProcs()
  if(!procs.some(l=>isAnyBundleProc(l,target)))break
 }
 const still=inspectProcs().some(l=>isMainProc(l,target))
 if(still){
  console.log(new Date().toISOString(),target.name,'did not exit in time, skipping')
  return
 }
 // Extra settle delay for Electron SingletonLock & socket teardown
 await wait(1500)

 const child=spawn('/bin/zsh',['./launch.sh',target.name],{detached:true,stdio:'ignore'})
 child.unref()
 let themed=false
 for(let i=0;i<75;i++){
  await wait(200)
  if(inspectProcs().some(l=>isMainProc(l,target)&&l.includes('--remote-debugging-pipe'))){
   themed=true
   break
  }
 }
 if(themed){
  console.log(new Date().toISOString(),'Relaunched',target.name,'with Liquid Glass')
 }else{
  console.error(new Date().toISOString(),'Failed to relaunch',target.name,`with Liquid Glass (recent attempts: ${recent.length}/${MAX_ATTEMPTS_IN_WINDOW})`)
 }
}

console.log(new Date().toISOString(),'nyglass-guard started for:',apps.map(a=>a.name).join(', '))
for(;;){
 for(const target of apps){
  try{await ensureThemed(target)}catch(e){console.error(target.name,e.message)}
 }
 await wait(800)
}
