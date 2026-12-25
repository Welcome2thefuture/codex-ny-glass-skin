export function applyTheme(app,css){
 if(document.getElementById('ny-glass-style'))return false
 const root=document.documentElement
 const protectedUI='dialog,[role="dialog"],[role="alert"],[role="menu"],[role="listbox"],pre,code,kbd,.monaco-editor,.cm-editor,.xterm,[contenteditable=true],[role="status"],[aria-live=assertive]'
 const controls='button,input,textarea,select,[role="button"],[role="status"],[contenteditable=true],pre,code,[data-testid*="permission"],[data-testid*="model"]'
 const measure=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.scrollWidth,e.scrollHeight]}
 const snapshot=()=>Array.from(document.querySelectorAll(controls)).filter(e=>e.getClientRects().length).map(e=>[e,measure(e)])
 const moved=items=>items.some(([e,b])=>e.isConnected&&measure(e).some((v,i)=>Math.abs(v-b[i])>.5))
 const original=snapshot()
 const data=css.slice(css.indexOf('data:image/'),css.indexOf(') center center'))
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data.split(',')[1]):Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))
 const source=URL.createObjectURL(new Blob([bytes],{type:app==='Codex'?'image/png':'image/jpeg'}))
 css=css.replace(data,source)
 css+='\nhtml[data-nyglass]{--ny-scene:url("'+source+'")}'
 const style=document.createElement('style');style.id='ny-glass-style';style.textContent=css
 document.head.append(style);root.dataset.nyglass=app
 function mark(){
  const panels=[
   ['sidebar','[data-testid="sidebar"],[data-testid="app-sidebar"],[data-sidebar="sidebar"],nav[aria-label="Sidebar"],.bg-sidebar'],
   ['composer','.surface-composer,.composer-surface-chrome,.bg-composer-primary,[data-testid="composer"],[data-testid="chat-input"],[data-testid="prompt-input"],form:has([contenteditable="true"])'],

   ['action','[data-testid="suggestion-card"],[data-testid="starter-prompt"]'],
   ['user','[data-message-author-role="user"],.agy-user-bubble,[data-testid="user-message"]:not(:has(.agy-user-bubble))'],
   ['chat','[data-testid="planner-response-text"],[data-testid="conversation-turn"],[data-message-author-role="assistant"],[data-testid="chat-message"],[data-testid="assistant-message"]']
  ]
  const isLightBg=bg=>{
   if(!bg||bg==='rgba(0, 0, 0, 0)'||bg==='transparent')return false
   const alpha=bg.match(/\/\s*([\d.]+)\)/)?.[1]
   if(alpha!==undefined&&+alpha<=0.2)return false
   let m=bg.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/)
   if(m)return +m[1]>170&&+m[2]>170&&+m[3]>170&&(m[4]===undefined||+m[4]>0.2)
   m=bg.match(/^okl(?:ab|ch)\(([\d.]+)/)
   if(m)return +m[1]>0.72
   m=bg.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/)
   if(m)return +m[1]>0.68&&+m[2]>0.68&&+m[3]>0.68
   return false
  }
  if(app==='Codex'){
   for(const e of document.querySelectorAll('.shell-debug-panel-margins :is(button,[role=tab],.truncate,svg)')){
    if(e.closest(protectedUI)||e.dataset.nyBar!==undefined)continue
    const r=e.getBoundingClientRect()
    if(r.top>=0&&r.bottom<=46&&r.height>0&&!e.closest('.thread-scroll-container'))e.dataset.nyBar=''
   }
   const tag=(e,k)=>{if(e&&e.clientWidth>0&&!e.closest(protectedUI+',[data-nyglass-panel]')&&!e.querySelector('iframe,.monaco-editor,.xterm'))e.dataset.nyglassPanel=k}
   for(const e of document.querySelectorAll('.sidebar-navigation,.sidebar-item,nav[aria-label="Sidebar"]')){
    for(let a=e;a&&a!==document.body;a=a.parentElement){
     let r=a.getBoundingClientRect()
     if(r.x<25&&r.width>145&&r.width<innerWidth*.53&&r.height>innerHeight*.8){tag(a,'sidebar');break}
    }
   }
   for(const e of document.querySelectorAll('[contenteditable=true],textarea')){
    if(e.closest('dialog,pre,code,[role=dialog],.monaco-editor,.xterm,[data-nyglass-panel]'))continue
    const exact=e.closest('[class*="ComposerLayoutRoot-"]')
    if(e.closest('[class~="group/settings"]'))continue
    if(exact){tag(exact,'composer');continue}
    if(e.closest('[data-settings-panel]'))continue
    let card=null
    for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){
     const r=a.getBoundingClientRect()
     if(r.height>innerHeight*.43||r.width>innerWidth*.93)break
     if(r.width>270&&r.height>=55&&r.bottom>innerHeight*.44&&(a.querySelector('button')||a.classList.contains('bg-composer-primary')))card=a
    }
    if(card)tag(card,'composer')
   }
   for(const rootPane of document.querySelectorAll('.shell-debug-panel-margins')){
    for(const el of rootPane.querySelectorAll('div,section,aside,header,footer,button,a,span,li,label')){
     if(el.closest(protectedUI+',svg,button[role="switch"]')||el.dataset.nyCodexGlass!==undefined||el.dataset.nyglassPanel!==undefined||el.querySelector('webview,iframe,.monaco-editor,.cm-editor,.xterm'))continue
     if(isLightBg(getComputedStyle(el).backgroundColor)&&el.clientHeight>6&&el.clientWidth>12){
      el.dataset.nyCodexGlass=''
     }
    }
   }
  }
  for(const [type,sel] of panels)for(const el of document.querySelectorAll(sel)){
   if(app==='Codex'&&type==='composer'&&el.closest('[class~="group/settings"]'))continue
   if(app==='Codex'&&!['sidebar','composer'].includes(type))continue
   if(el.closest(protectedUI+', [data-nyglass-panel]')||el.querySelector('.monaco-editor,.cm-editor,.xterm,iframe'))continue
   let box=el.getBoundingClientRect()
   if( (type==='sidebar'?el.clientWidth:box.width)<(type==='user'?24:120)||box.height<20||type==='sidebar'&&box.width>innerWidth*.55)continue
   el.dataset.nyglassPanel=type
  }
  if(app==='Antigravity'){
   for(const e of document.body.querySelectorAll('button,[role="button"],span,div.truncate,svg')){
    if(e.closest(protectedUI)||e.dataset.nyTop!==undefined)continue
    let rect=e.getBoundingClientRect()
    if(rect.top>=0&&rect.bottom<=48&&rect.height>0&&rect.width>0){
     e.dataset.nyTop=''
     if(e.tagName==='BUTTON'||e.getAttribute('role')==='button'){
      for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){
       if(p.matches('[data-nyglass-panel]')||p.closest(protectedUI))break
       const pr=p.getBoundingClientRect()
       if(pr.height>0&&pr.height<=64&&pr.top>=0&&pr.bottom<=68)p.dataset.nyTopWrap=''
      }
     }
    }
   }
   const shell=document.querySelector('.agy-inset-shell')
   if(shell){
    for(const e of shell.querySelectorAll('[class*="gradient"],[class*="pointer-events-none"],[style*="linear-gradient"]')){
     if(e.clientWidth>innerWidth*.4&&e.clientHeight<120&&getComputedStyle(e).backgroundImage.includes('gradient'))e.dataset.nyFade=''
    }
    for(const a of shell.querySelectorAll('[data-testid="conversation-row-sidebar"] a')){
     if(a.pathname===location.pathname)a.dataset.nyActive=''
     else delete a.dataset.nyActive
    }
    for(const el of shell.querySelectorAll('div,section,aside')){
     if(el.closest(protectedUI+',[data-nyglass-panel],.agy-dialog')||el.dataset.nyclear!==undefined||el.dataset.nyAgyGlass!==undefined||el.querySelector('.monaco-editor,.cm-editor,.xterm,iframe,webview'))continue
     if(el.clientWidth>120&&el.clientHeight>22&&el.clientHeight<innerHeight*.55&&isLightBg(getComputedStyle(el).backgroundColor)){
      el.dataset.nyAgyGlass=''
     }
    }
   }
   for(const e of document.querySelectorAll('[data-testid="agent-response"],[data-testid="planner-response-text"],.surface-composer')){
    for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){
     if(a.clientHeight>innerHeight*.42&&a.clientWidth>innerWidth*.42&&a.closest('.agy-inset-shell')&&!a.matches('[data-nyglass-panel]')){const bg=getComputedStyle(a).backgroundColor;if(bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent')a.dataset.nyclear=''}
    }
   }
  }
  if(app==='Antigravity')for(const el of document.querySelectorAll('[data-nyglass-panel],[data-testid="home-greeting"]')){
   if(el.closest(protectedUI))continue
   for(let p=el;p&&p!==document.body;p=p.parentElement){
    if(app==='Antigravity'&&p.clientWidth>innerWidth*.5&&p.clientHeight>innerHeight*.6&&p.closest('.agy-inset-shell')&&p.querySelector('.agy-home,.surface-composer')){const bg=getComputedStyle(p).backgroundColor;if(bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent')p.dataset.nyclear=''}
    if(p.matches('[data-nyglass-panel]')||!p.matches('main,#root,#app,#__next,.bg-surface-canvas,.bg-token-main-surface-primary,.bg-background'))continue
    if(!p.hasAttribute('data-nyclear')&&p.clientWidth>innerWidth*.45&&p.clientHeight>innerHeight*.45)p.dataset.nyclear=''
   }
  }
 }
 let rafId=0
 function undo(){
  delete window.__nyGlassRestore
  cancelAnimationFrame(rafId);observer?.disconnect();style.remove();delete root.dataset.nyglass
  for(const e of document.querySelectorAll('[data-ny-bar],[data-nyglass-panel],[data-nyclear],[data-ny-type],[data-ny-top],[data-ny-top-wrap],[data-ny-fade],[data-ny-active],[data-ny-codex-glass],[data-ny-agy-glass]')){
   delete e.dataset.nyBar;delete e.dataset.nyglassPanel;delete e.dataset.nyclear;delete e.dataset.nyType;delete e.dataset.nyTop;delete e.dataset.nyTopWrap;delete e.dataset.nyFade;delete e.dataset.nyActive;delete e.dataset.nyCodexGlass;delete e.dataset.nyAgyGlass
  }
  URL.revokeObjectURL(source);return false
 }
 function refresh(before){
  mark()
  const labels=document.querySelectorAll('[data-nyglass-panel="sidebar"] :is(span,label),[data-nyglass-panel="composer"] button span,[data-testid="home-greeting"]')
  for(const e of labels){
   if(e.children.length||e.closest(protectedUI)||e.hasAttribute('data-ny-type')||getComputedStyle(e).fontFamily.includes('mono'))continue
   e.dataset.nyType=''
  }
  if(moved(before)){
   document.querySelectorAll('[data-ny-type]').forEach(e=>delete e.dataset.nyType)
   if(moved(before))return undo()
  }
  return true
 }
 window.__nyGlassRestore=undo
 if(!refresh(original))return false
 observer=new MutationObserver(changes=>{
  if(!changes.some(c=>[...c.addedNodes].some(n=>n.nodeType===1)))return
  mark()
  if(!rafId)rafId=requestAnimationFrame(()=>{rafId=0;mark()})
 })
 observer.observe(document.body,{childList:true,subtree:true})
 return (async()=>{
   const img=new Image()
   img.src=source
   try{await img.decode()}catch{return undo()}
   for(let retry=0;retry<12;retry++){
    if(!root.dataset.nyglass)return false
    const visible=Array.from(document.querySelectorAll('[data-nyglass-panel]')).filter(x=>x.clientWidth>0&&getComputedStyle(x).backdropFilter.includes('blur('))
    if(img.naturalWidth===(app==='Codex'?5874:2275)&&getComputedStyle(root).backgroundImage.includes(source)&&visible.length){
 const x=app==='Codex'?([...document.querySelectorAll('.thread-scroll-container')].find(e=>e.clientWidth)?.getBoundingClientRect().x??0)+65:innerWidth*.62
 const col=e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return [e.tagName,String(e.className).slice(0,40),r.width|0,r.height|0,s.color,s.backgroundColor,s.backgroundImage==='none'?'':'bg'].join('|')}
 const sample=(x,y)=>document.elementsFromPoint(x,y).filter((e,i)=>i<3||getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'||getComputedStyle(e).backgroundImage!=='none').map(col)
 const pane=[...document.querySelectorAll('.thread-scroll-container')].find(e=>e.clientWidth)
 const relevant=app==='Codex'?[...document.querySelectorAll('.thread-scroll-container p,.thread-scroll-container .markdown,.thread-scroll-container .text-base')].filter(e=>!e.closest('[data-nyglass-panel],pre,code')&&e.getBoundingClientRect().height).slice(-3).map(col):[]
 const colors=sel=>[...new Set([...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length).map(e=>getComputedStyle(e).color))]
 const toolbar=colors('[data-nyglass-panel=composer] button svg')
 const tabs=app==='Codex'?colors('button[role=tab], [role=tab] .truncate, [role=tab] button, [role=tab] span, [class*="addressBar"] input'):[]
 const entry=colors('[data-nyglass-panel=composer] [contenteditable=true]')
 const diff=original.filter(([e,b])=>e.isConnected&&measure(e).some((v,i)=>Math.abs(v-b[i])>.5)).slice(0,3).map(([e,b])=>[e.tagName,String(e.className).slice(0,32),b,measure(e)])
 const chain=(x,y)=>document.elementsFromPoint(x,y).filter(e=>e.tagName!=='WEBVIEW').map(e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return [String(e.className).slice(0,62),r.x|0,r.y|0,r.width|0,r.height|0,s.backgroundColor,s.backgroundImage.includes(source)?'photo':s.backgroundImage.slice(0,16),s.color,e.dataset.nyglassPanel]})
 const surfaces=()=>[...new Set([[90,210],[x,innerHeight*.43],[x,innerHeight-50],[innerWidth*.55,innerHeight-40]].flatMap(([u,v])=>document.elementsFromPoint(u,v)).concat([...document.querySelectorAll('.thread-scroll-container [class*="footer-"][class*="shiftWithTranscript-"]')]))].flatMap(e=>[null,'::before','::after'].flatMap(ps=>{
 const s=getComputedStyle(e,ps)
 if(ps&&s.content==='none'||e.clientWidth<240)return []
 if(s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.backgroundImage==='none'&&s.backdropFilter==='none'&&s.boxShadow==='none')return []
 return [[String(e.className).slice(0,92),ps,s.backgroundColor,s.backgroundImage.split('url(')[0].slice(0,145),s.backdropFilter,s.boxShadow.slice(0,64)]]
 }))
 const seam=()=>{
 const card=[...document.querySelectorAll('[data-nyglass-panel=composer]')].find(e=>e.clientWidth)
 const area=card?.closest('.thread-scroll-container')
 if(!area)return []
 const r=area.getBoundingClientRect(), c=card.getBoundingClientRect()
 const rows=[]
 for(const e of [area,...area.querySelectorAll('*')]){
  if(e.clientWidth<r.width*.78)continue
  const rect=e.getBoundingClientRect()
  if(rect.bottom<c.y-3||rect.top>r.bottom)continue
  for(const ps of [null,'::before','::after']){
   const st=getComputedStyle(e,ps)
   if(ps&&st.content==='none')continue
   if(!String(e.className).includes('footer-')&&st.backgroundColor==='rgba(0, 0, 0, 0)'&&st.backgroundImage==='none'&&st.backdropFilter==='none'&&st.boxShadow==='none')continue
   rows.push([String(e.className).slice(0,52),ps,Math.round(rect.top),st.backgroundColor,st.backgroundImage.split('url(')[0].slice(0,100),st.backdropFilter,st.boxShadow.slice(0,48)])
  }
 }
 return rows
 }
 const points=app==='Codex'?{seam:seam(),surfaces:surfaces(),left:chain(90,210),heading:chain(x,19),right:chain(innerWidth*.72,70),tab:chain(innerWidth*.74,23),middle:chain(x,innerHeight*.43)}:{keys:chain(1050,285),left:chain(240,220),middle:chain(innerWidth*.56,innerHeight*.43)}
 const blocks=[...document.querySelectorAll("div,aside,section,main,nav,header,dialog,[role=dialog],[role=combobox]")].filter(e=>e.clientWidth>110&&e.clientHeight>23&&e.getBoundingClientRect().top<innerHeight&&e.getBoundingClientRect().bottom>0&&getComputedStyle(e).backgroundColor!=="rgba(0, 0, 0, 0)").slice(-24).map(col)
 const hints=[...document.querySelectorAll('.surface-composer .pointer-events-none.absolute.select-none.overflow-hidden.top-2,kbd,[class*="shortcut" i],[class*="placeholder" i],[data-placeholder],[contenteditable=true],.ProseMirror p,input[placeholder],[role=listbox],[role=option]')].filter(e=>e.clientWidth&&e.getBoundingClientRect().bottom>0&&e.getBoundingClientRect().top<innerHeight).slice(-22).map(e=>[col(e),...['::before','::after','::placeholder'].map(p=>{let s=getComputedStyle(e,p);return s.content==='none'&&p!=='::placeholder'?null:[s.color,s.opacity]}),getComputedStyle(e).opacity,e.closest('[data-nyglass-panel]')?.dataset.nyglassPanel])
 const dim=[...new Set([...document.querySelectorAll('span,div,button,kbd,p,svg')].filter(e=>{if(!e.childElementCount||e.tagName==='svg'){let r=e.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight&&!e.closest('pre,code,.monaco-editor,.cm-editor,.xterm')){const st=getComputedStyle(e);return parseFloat(st.opacity)<.7||Number(st.color.match(/^rgb[a]?\((\d+)/)?.[1])<130}}}).map(e=>String(e.className).slice(0,79)+'|'+getComputedStyle(e).color+'|'+getComputedStyle(e).opacity))].slice(-18)
 const keycaps=[...document.querySelectorAll('.agy-dialog button[aria-label*="⌘"],.agy-dialog button[aria-label*="⌘"] *, .agy-dialog kbd')].filter(e=>e.clientWidth&&e.getBoundingClientRect().top<innerHeight).slice(0,10).map(col)
 const replyGlass=app==='Codex'?[...document.querySelectorAll('.thread-scroll-container [class*="MarkdownRoot-"]')].filter(e=>e.getBoundingClientRect().width&&!e.closest('.bg-user-message,[class~="group/user-message"]')).slice(-4).map(e=>{const s=getComputedStyle(e,'::before'),r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),s.content!=='none',s.backgroundColor,s.backdropFilter,s.borderRadius,e.scrollWidth-e.clientWidth]}):[]
 return JSON.stringify({replyGlass,keycaps,hints,dim,blocks,points,boxChanged:original.some(([e,b])=>e.isConnected&&measure(e).slice(0,4).some((v,i)=>Math.abs(v-b[i])>.5)),diff,toolbar,tabs,entry,pane:pane&&col(pane),image:pane&&points.middle.some(l=>l[0].includes('shell-debug-panel')&&l[6]==='photo'),relevant,changed:moved(original),w:img.naturalWidth,x,chat:sample(x,innerHeight*.43),bottom:sample(x,innerHeight-60),side:sample(90,220),top:sample(x,22)})
}

    await new Promise(resolve=>setTimeout(resolve,250))
   }
   return undo()
 })()
}
