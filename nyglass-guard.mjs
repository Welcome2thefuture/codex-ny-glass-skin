import {existsSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {spawnSync,spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))

const agyZhApp=join(homedir(),'Applications/Antigravity 中文.app')
const apps=[]
if(existsSync('Codex.png')){
 apps.push({name:'Codex',appName:'ChatGPT',exe:'/Applications/ChatGPT.app/Contents/MacOS/ChatGPT'})
}
if(existsSync('Antigravity.jpg')){
 apps.push(
  {name:'AntigravityZh',appName:agyZhApp,exe:join(agyZhApp,'Contents/MacOS/Antigravity')},
  {name:'Antigravity',appName:'Antigravity',exe:'/Applications/Antigravity.app/Contents/MacOS/Antigravity'}
 )
}
const lastAttempt=new Map()

function inspectProcs(){
 const r=spawnSync('/bin/ps',['-axo','args='],{encoding:'utf8',env:{...process.env,LC_ALL:'en_US.UTF-8',LANG:'en_US.UTF-8'}})
 if(r.status!==0)return []
 return r.stdout.split('\n').map(s=>s.trim()).filter(Boolean)
}

async function ensureThemed(target){
 const lines=inspectProcs()
 const matching=lines.filter(l=>l===target.exe||l.startsWith(target.exe+' '))
 if(!matching.length)return
 if(matching.some(l=>l.includes('--remote-debugging-pipe')))return
 const now=Date.now()
 if(now-(lastAttempt.get(target.name)||0)<20000)return
 lastAttempt.set(target.name,now)
 console.log(new Date().toISOString(),'Detected unthemed',target.name,'— upgrading to Liquid Glass...')
 spawnSync('/usr/bin/osascript',['-e',`tell application "${target.appName}" to quit`],{encoding:'utf8'})
 for(let i=0;i<60;i++){
  await wait(100)
  const still=inspectProcs().some(l=>l===target.exe||l.startsWith(target.exe+' '))
  if(!still)break
 }
 const still=inspectProcs().some(l=>l===target.exe||l.startsWith(target.exe+' '))
 if(still){
  console.log(new Date().toISOString(),target.name,'did not exit in time, skipping')
  return
 }
 const child=spawn('/bin/zsh',['./launch.sh',target.name],{detached:true,stdio:'ignore'})
 child.unref()
 console.log(new Date().toISOString(),'Relaunched',target.name,'with Liquid Glass')
}

console.log(new Date().toISOString(),'nyglass-guard started for:',apps.map(a=>a.name).join(', '))
for(;;){
 for(const target of apps){
  try{await ensureThemed(target)}catch(e){console.error(target.name,e.message)}
 }
 await wait(800)
}
