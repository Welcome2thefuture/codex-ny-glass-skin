import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const app=process.argv[2],codex=app==='Codex',agyZh=app==='AntigravityZh',themeApp=codex?'Codex':'Antigravity',log='./logs/'+app
const photo=readFileSync(codex?'Codex.png':'Antigravity.jpg').toString('base64')
const agyZhExe=join(homedir(),'Applications/Antigravity 中文.app/Contents/MacOS/Antigravity')
const targetExe=codex?'/Applications/ChatGPT.app/Contents/MacOS/ChatGPT':(agyZh?agyZhExe:'/Applications/Antigravity.app/Contents/MacOS/Antigravity')
const running=()=>((spawnSync('/bin/ps',['-axo','comm='],{encoding:'utf8',env:{...process.env,LC_ALL:'en_US.UTF-8',LANG:'en_US.UTF-8'}}).stdout)||'').split('\n').some(x=>x.trim()===targetExe)
if(running()){console.log('应用仍在运行，保留原会话');process.exit(1)}
function inspect(){
 const q=s=>[...document.querySelectorAll(s)]
 const box=e=>{const r=e.getBoundingClientRect();return [e.tagName,e.dataset.testid?.replace(/[0-9a-f]{8,}/g,'…'),String(e.className).slice(0,85),...[r.x,r.y,r.width,r.height].map(Math.round),getComputedStyle(e).backgroundColor,e.dataset.nyglassPanel]}
 const edit=document.querySelector('.ProseMirror,[contenteditable=true]')?.getBoundingClientRect()
 const sample=(x,y)=>document.elementsFromPoint(innerWidth*x,innerHeight*y).slice(0,13).map(box)
 return {size:[innerWidth,innerHeight],root:getComputedStyle(document.documentElement).backgroundImage.includes('blob:'),panel:q('[data-nyglass-panel]').map(box).slice(0,10),inputs:q('[contenteditable=true],textarea').map(box).slice(0,6),side:sample(.08,.44),main:sample(edit?.width?(edit.left+edit.width*.45)/innerWidth:.53,.37),bottom:sample(.52,.9),buttons:q('button').length,zh:/[一-龥]/.test(document.body.innerText)}
}
export async function watch(send,id,origin){
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},id);if(r?.exceptionDetails)throw Error(r.exceptionDetails.exception?.description?.slice(0,140)||'evaluation failed');return r?.result?.value}
 let last=0,stamp=0,first=true
 for(;;){
  try{
   if(!first)await wait(1800)
   first=false
   if(!await evaluate((codex?'(location.protocol==="app:"||location.protocol==="codex:"||location.protocol==="chatgpt:"||location.protocol==="app-shell:"||location.protocol==="codex-app:") && ':'')+'location.origin==='+JSON.stringify(origin)+' && !!document.body && document.body.clientWidth>100'))continue
   const rev=Math.max(...['glass.css','panels.mjs'].map(f=>statSync(f).mtimeMs))
   if(last!==rev||!await evaluate('!!document.documentElement.dataset.nyglass')){
    if(last===rev&&Date.now()-stamp<25000)continue
    const before=await evaluate('('+inspect+')()')
    writeFileSync(log+'-before.json',JSON.stringify(before))
    if(!before.buttons&&!before.inputs.length)continue
    if(last!==rev)await evaluate('window.__nyGlassRestore?.()')
    last=rev;stamp=Date.now()
    const {applyTheme}=await import('./panels.mjs?rev='+rev)
    const css=readFileSync('glass.css','utf8').replace('var(--ny-photo)','url(data:image/'+(codex?'png':'jpeg')+';base64,'+photo+')')
    const ok=await evaluate('('+applyTheme+')('+JSON.stringify(themeApp)+','+JSON.stringify(css)+')')
    await wait(1100)
    const info=await evaluate('('+inspect+')()')
    if(codex){
     const report=typeof ok==='string'?JSON.parse(ok):{}
     const paneIndex=info.main.findIndex(x=>x[2].includes('thread-scroll-container'))
     const layers=info.main.slice(0,paneIndex<0?info.main.length:paneIndex).filter(x=>x[7].startsWith('rgb(')&&x[5]>info.size[0]*.45&&x[6]>info.size[1]*.45)
     const result=['Codex 实机验收',new Date().toLocaleString('zh-CN'),report.image&&report.boxChanged===false&&info.root&&!layers.length&&info.main[0]?.[0]!=='WEBVIEW'&&info.inputs.length&&before.buttons===info.buttons&&JSON.stringify(before.inputs.map(x=>x.slice(3,7)))===JSON.stringify(info.inputs.map(x=>x.slice(3,7)))?'对话区已加载壁纸，控件几何检查通过。':'未通过全部检查，请在当前会话继续核对。','玻璃面板 '+info.panel.map(x=>x.at(-1)).join('、'),'按钮数量 '+before.buttons+' → '+info.buttons,'输入区几何一致 '+(JSON.stringify(before.inputs.map(x=>x.slice(3,7)))===JSON.stringify(info.inputs.map(x=>x.slice(3,7))))].join('\n')
     writeFileSync('Codex实机验收.txt',result)
    }
    writeFileSync(log+'.json',JSON.stringify(info))
    console.log(new Date(),themeApp,ok,info.root,info.panel.map(r=>r.at(-1)),info.buttons,info.zh)
   }
  }catch(e){console.error(e.message);if(/closed|disconnect|session with given/i.test(e.message))return;await wait(3000)}
 }
}
if(!codex&&!agyZh){
 globalThis.nyGlassReady=watch
 const {launchMacLocalization}=await import('./localized.cjs')
 await launchMacLocalization('/Applications/Antigravity.app',{isRunning:running,args:['--lang=zh-CN']})
}
if(codex||agyZh){
 const {spawn}=await import('node:child_process')
 const {default:connect}=await import('./pipe.cjs')
 const child=spawn(targetExe,codex?['--remote-debugging-pipe']:['--remote-debugging-pipe','--lang=zh-CN'],{stdio:['ignore','ignore','ignore','pipe','pipe']})
 child.on('exit',code=>{console.log('客户端已退出',code);process.exit()})
 const {send,events}=connect(child.stdio[3],child.stdio[4])
 const active=new Set()
 events.on('event',()=>{})
 for(let i=0;;i++){
  try{
   const {targetInfos}=await send('Target.getTargets')
   for(const t of targetInfos){
    if(t.type!=='page'||active.has(t.targetId))continue
    if(i<5)console.log('Page scheme',t.url.split(':')[0])
    if(codex&&!/^(app|codex|chatgpt|app-shell|codex-app):\/\//.test(t.url))continue
    if(agyZh&&!/^https?:\/\/127\.0\.0\.1:\d+\//.test(t.url))continue
    const {sessionId:sid}=await send('Target.attachToTarget',{targetId:t.targetId,flatten:true})
    const probeExpr=codex?'!!document.querySelector(".sidebar-navigation,.sidebar-item,.ProseMirror,.composer-surface-chrome,[data-codex-composer-request],[data-chatgpt-conversation-turn],[data-message-author-role]") && innerWidth>360':'typeof window.electronNative?.minimize==="function" && typeof window.extensions?.sendAuthorities==="function" && innerWidth>360'
    const ok=await send('Runtime.evaluate',{expression:probeExpr,returnByValue:true},sid)
    if(ok.result.value){
     const loc=await send('Runtime.evaluate',{expression:'location.origin',returnByValue:true},sid)
     active.add(t.targetId);void watch(send,sid,loc.result.value)
    }
    else await send('Target.detachFromTarget',{sessionId:sid})
   }
  }catch(e){if(i<4)console.error(e.message)}
  await wait(i<30?400:4000)
 }
}
