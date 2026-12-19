const $=s=>document.querySelector(s), frame=$('#frame'), modal=$('#modal')
const icon=n=>n?`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`:''
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,i='',cl='',tip='')=>`<button type="button" class="${cl}" data-a="${a}" ${tip?'title="'+tip+'" aria-label="'+tip+'"':''}>${icon(i)}${t}</button>`
const ico=(a,i,t)=>btn(a,'',i,'ico',t),tag=(t,c='')=>`<span class="pill ${c}">${t}</span>`
const logo=`<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M2 9 16 1l14 8-7 4-7-4-7 4zm0 7 6-3.5 8 4.5 8-4.5 6 3.5-14 8zM2 23l6-3.5 8 4.5 8-4.5 6 3.5-14 8z"/></svg>`
const chip=(i,c='accent')=>`<span class="chip" style="--c:var(--${c})">${icon(i)}</span>`
const head=(t,i,action='')=>`<div class="head"><div class="row">${icon(i)}<h2>${t}</h2></div>${action}</div>`
const empty=(i,t,p)=>`<div class="empty">${icon(i)}<h3>${t}</h3><p>${p}</p></div>`
const pair=(n,v)=>`<div class="pair"><span>${n}</span><b>${v}</b></div>`
function show(name,content){
 modal.setAttribute("aria-label",name)
 modal.innerHTML=head(name,'',ico('close','x','Close dialog'))+'<div class="pad">'+content+'</div>'
 if(!modal.open)modal.showModal();modal.scrollTop=0
 modal.scrollTop=0
}
function toast(t){clearTimeout(tt);$('#notice').innerHTML='<div class="toast">'+t+'</div>';tt=setTimeout(()=>$('#notice').innerHTML='',2700)}
const choices=arr=>'<div class="options">'+arr.map(([k,t,i])=>btn(k,t,i)).join('')+'</div>'

let tt, room, state, recent=[], route='', tab='Health', draft='', sending=false, offline=false
let chat={messages:[]}, generation=0, away=null, handText='', pendingForm=false
let compact=frame.clientWidth<=930
const root='/api/v2/rooms', roomPath=()=>root+'/'+room.id
const store=(k,v)=>{try { if(v===undefined)return localStorage.getItem('shiftlog.'+k);localStorage.setItem('shiftlog.'+k,v) } catch {}}
const remembered=()=>{try{return JSON.parse(store('seen'))||{}}catch{return {}}}
const remember=(r,revision=r.revision)=>{
  const list=remembered()
  delete list[r.id]
  if(revision!==null)list[r.id]=revision
  store('seen',JSON.stringify(Object.fromEntries(Object.entries(list).slice(-10))))
}
const isId=id=>/^[a-f0-9-]{36}$/.test(id)
const stamp=t=>new Date(t).toISOString().slice(11,19)
const full=t=>new Date(t).toISOString().slice(0,19).replace('T',' ')+' UTC'
const local=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,19)
const code=id=>'INC-'+id.slice(0,5).toUpperCase()
const sim=()=>room?.mode==='simulation'
const resolved=()=>room?.status==='Resolved'
const expired=()=>room && room.expiresAt<=Date.now()
const stale=o=>!o || (o.type==='baseline'?o.validUntil<=Date.now():Date.now()-o.observedAt>=(sim()?45000:1800000))
const all=()=>state.observations
const byId=id=>all().find(o=>o.id===id)
const active=()=>{const gone=new Set(all().map(o=>o.supersedes));return all().filter(o=>!gone.has(o.id))}
const cite=id=>{const i=all().findIndex(o=>o.id===id);return i<0?'':btn('e:'+id,'['+(i+1)+']','','cite','Inspect evidence '+(i+1))}
const value=o=>o?String(o.value)+(o.unit==='%'?'':' ')+o.unit:'—'
const describe=o=>[o.region,o.metric,o.type==='event'?'':value(o)].filter(Boolean).join(' · ')
const regions=['Frankfurt','London','Amsterdam']
const colors=['danger','blue','ok']
const metrics=()=>active().filter(o=>o.type==='metric').sort((a,b)=>a.observedAt-b.observedAt||a.revision-b.revision)
const latest=r=>metrics().filter(o=>o.region===r).at(-1)
const focusRow=()=>sim()?latest('Frankfurt'):state.latest
const baseline=r=>active().find(o=>o.type==='baseline'&&o.region===r)
const headingStatus=r=>tag(esc(r.severity),'red')+' '+tag(esc(r.status),r.status==='Resolved'?'good':'orange')
const idHeader=revision=>({'If-Match':'"'+revision+'"'})
async function api(url, method='GET', body, headers={}){
  const res=await fetch(url,{method,headers:{'Content-Type':'application/json',...headers},cache:'no-store',
    body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(35000)})
  if(res.status===204)return
  const data=await res.json().catch(()=>({}))
  if(!res.ok){
    let message=data.error||'Unable to complete that action.'
    if([409,412].includes(res.status))message+=' Refresh the room and check for changes.'
    if(res.status===429)message+=' Try again in '+(res.headers.get('Retry-After')||60)+' seconds.'
    throw Object.assign(new Error(message),{status:res.status})
  }
  return data
}
function error(err){
  const detail=esc(err.status?err.message:'Could not reach Shiftlog. Check your connection and retry.')
  if(!modal.open)return toast(detail)
  modal.querySelector('[role=alert]')?.remove()
  modal.querySelector('.pad').insertAdjacentHTML('beforeend','<p role="alert" class="red">'+detail+'</p>')
  modal.querySelector('[role=alert]').scrollIntoView({block:'nearest'})
}
function home(){
 return `<div class="workspace"><span class="label orange">On-call workspace</span>
 <h1>Take over the next shift.</h1><p>Trace an incident back to its evidence. See what changed, verify recovery and leave the next engineer a clear handover.</p>
 <div class="choices"><div class="panel"><div class="workmark">${chip('flask-conical')}${tag('2 MIN DEMO','orange')}</div>
 <h2>Try a simulation</h2><p>Checkout errors are spiking in Frankfurt. Follow the agent’s investigation as a synthetic rollout is reversed.</p>
 ${btn('start','Start simulation','play','pri')}</div>
 <div class="panel">${chip('notebook-pen','blue')}<h2>Create an incident</h2>
 <p>Start a blank room, record your own measurements and ask questions about the evidence you collect.</p>${btn('create','Create incident','plus')}</div></div>
 <h2>Recent incidents</h2>
 ${recent.map(r=>btn('resume:'+r.id,`<span class="grow">${esc(r.title)}<small>${code(r.id)} · ${r.mode==='simulation'?'Simulation':'Manual'} · ${full(r.createdAt)}</small></span><span>${headingStatus(r)}</span>${icon('chevron-right')}`,'activity','recent')).join('')||'<p class="subline">Rooms you can access from this browser will appear here.</p>'}
 <p class="subline">Use synthetic or sanitized data only. Access is tied to this browser and cannot be recovered if you clear cookies. Simulations expire in 24 hours, manual rooms in 7 days. Questions and evidence may be processed by Workers AI.</p></div>`
}
function header(){
 return `<header><div class="row">${btn('home',logo+'Shiftlog','','brand','Shiftlog workspace')}${room?`<div class="row crumb desktop"><span class="divider"></span>${btn('home','Incidents','','plain')}${icon('chevron-right')}<span class="id">${code(room.id)}</span></div>`:''}</div>
 <div class="row">${room?btn('about',sim()?'Simulation':'Manual',sim()?'flask-conical':'file-text','sim'):''}
 ${ico('theme',document.documentElement.classList.contains('light')?'moon':'sun','Switch theme')}${room?ico('more','ellipsis','More actions'):''}</div></header>`
}
function stat(label,i,v,sub,c='',timer=false){
 return `<div class="stat"><div class="statrow">${icon(i)}${label}</div><div class="statval"><strong class="${c}" ${timer?'data-time':''}>${esc(v)}</strong><small>${esc(sub)}</small></div></div>`
}
function countdown(){
 const t=room.simulation?.nextAt
 return t && !resolved()?'00:'+String(Math.max(0,Math.ceil((t-Date.now())/1000))).padStart(2,'0'):'—'
}
function heading(){
 const f=focusRow(),b=baseline('Frankfurt'), impacted=regions.filter(r=>latest(r)?.value>0.5)
 const stats=sim()?`<div class="stats">
 ${stat('Frankfurt errors','activity',value(f),stale(f)?'Last known':b?.value?+(f.value/b.value).toFixed(1)+'× baseline':'Measured',stale(f)?'':f.value>0.5?'red':'good')}
 ${stat('Baseline','chart-no-axes-column',value(b),'Before rollout')}
 ${stat('Affected regions','globe',regions.some(r=>stale(latest(r)))?'—':impacted.length+' / 3',regions.some(r=>stale(latest(r)))?'Unknown':impacted.join(', ')||'Healthy')}
 ${stat('Next check','timer',countdown(),resolved()?'Resolved':room.simulation?.nextAt?'Scheduled':'Complete','',true)}</div>`:'<br>'
 return `<div class="title"><div class="grow"><div class="row wrap">${headingStatus(room)}<h1>${esc(room.title)}</h1></div>
 <div class="meta">${icon('box')}${esc(room.service)} · ${sim()?'Synthetic telemetry':'Engineer reports'} · ${icon('clock-3')}Started ${stamp(room.createdAt)} UTC</div></div>
 <div class="actions">${sim()?btn('about','Guide','flag'):btn('note','Add observation','plus')}${btn('handover','Handover','arrow-right-left','pri')}${btn('leave','Leave room','log-out','plain desktop hideMid')}</div></div>${stats}`
}


function graph(){
 const rows=metrics()
 if(!rows.length)return empty('chart-line','Waiting for telemetry','The agent will record measurements here.')
 const base=baseline('Frankfurt')
 const end=rows.at(-1).observedAt,start=Math.min(rows[0].observedAt-1000,Math.max(end-180000,base?.observedAt||end-15000))
 const x=t=>42+476*(t-start)/(end-start),y=v=>172-v*14
 const series=regions.map((r,i)=>{
   const pts=rows.filter(o=>o.region===r)
   const b=baseline(r)
   const points=b?[{...b,observedAt:start},...pts]:pts
   const color='var(--'+colors[i]+')'
   if(!points.length)return ''
   const path=points.map((o,j)=>(j?'L':'M')+x(o.observedAt)+' '+y(o.value)).join('')
   return `${i?'':`<path d="${path} L518 172H42Z" fill="url(#shade)"/>`}
   <path d="${path}" fill="none" stroke="${color}" stroke-width="${i?1.8:2.6}" stroke-linejoin="round" ${i===2?'stroke-dasharray="6 4"':''}/>
   ${points.map(o=>`<g role="button" tabindex="0" aria-label="Inspect ${r} ${value(o)} at ${stamp(o.observedAt)}" data-a="e:${o.id}"><circle cx="${x(o.observedAt)}" cy="${y(o.value)}" r="9" fill="${color}" opacity=".13"/><circle cx="${x(o.observedAt)}" cy="${y(o.value)}" r="${i?2.8:4.5}" stroke="var(--panel)" stroke-width="1.5" fill="${color}"/></g>`).join('')}`
 }).join('')
 const markers=all().filter(o=>o.type==='event').map(o=>{
   const pos=Math.max(42,Math.min(518,x(o.observedAt)))
   const name=/rollback/i.test(o.metric)?'Rollback':/deploy/i.test(o.metric)?'Deploy':'Event'
   return `<g role="button" tabindex="0" data-a="e:${o.id}" aria-label="Inspect ${name}"><path stroke="var(--muted)" stroke-dasharray="3 4" d="M${pos} 25V172"/><rect x="${pos-37}" y="2" width="74" height="21" rx="4" fill="var(--sub)"/><text x="${pos}" y="16" text-anchor="middle" style="fill:var(--mid)">${name}</text></g>`
 }).join('')
 return `<div class="plot"><div class="legend">${regions.map((r,i)=>`<span><i style="--c:var(--${colors[i]})"></i>${r}</span>`).join('')}</div>
 <svg class="chart" viewBox="0 0 560 205" aria-label="Checkout error rate by region in UTC" role="group">
 <defs><linearGradient id="shade" x2="0%" y2="100%"><stop stop-color="var(--danger)" stop-opacity=".29"/><stop offset="1" stop-color="var(--danger)" stop-opacity=".015"/></linearGradient></defs>
 ${[0,2,4,6,8,10].map(v=>`<path stroke="var(--line)" stroke-dasharray="3 3" d="M42 ${y(v)}H518"/><text x="32" y="${y(v)+4}" text-anchor="end">${v}%</text>`).join('')}
 ${[0,1,2,3,4].map(i=>`<text x="${42+119*i}" text-anchor="middle" y="196">${stamp(start+(end-start)*i/4)}</text>`).join('')}
 <path d="M42 165H518" stroke="var(--warn)" stroke-dasharray="4 5"/><text x="50" y="153" style="fill:var(--warn)">0.5% threshold</text>
 ${series}${markers}</svg></div>
 <div class="regions"><div class="region labels"><span>Region</span><span>Errors</span><span>Baseline</span><span>Status</span></div>
 ${regions.map((r,i)=>{
  const o=latest(r)
  return `<button class="region" data-a="e:${o?.id}" ${o?'':'disabled'}><span><i class="dot" style="color:var(--${colors[i]})"></i>${r}</span><span class="mono">${esc(value(o))}</span><span class="mono muted">${esc(value(baseline(r)))}</span><span class="${stale(o)?'muted':o.value>.5?'red':'good'}">${stale(o)?'Unknown':o.value>.5?'Degraded':'Healthy'}</span></button>`
 }).join('')}</div>`
}
function summary(){
 const f=focusRow()
 if(!f)return metrics().length?'No uncontested latest reading. Inspect the conflicting evidence.':'No health measurement yet.'
 const previous=metrics().filter(x=>x.metric===f.metric&&x.region===f.region&&x.unit===f.unit&&x.observedAt<f.observedAt).at(-1)
 return (stale(f)?'Last known reading · ':'')+describe(f)+(previous?' (previously '+value(previous)+')':'')+'. '+(stale(f)?'Current impact is unknown.':'')
}
// Compare with the last reading of the same series the engineer saw before leaving.
function awaySummary(){
 const f=focusRow()
 if(!f||away==null)return summary()
 const before=metrics().filter(x=>x.metric===f.metric&&x.region===f.region&&x.unit===f.unit&&x.revision<=away).sort((a,b)=>a.observedAt-b.observedAt).at(-1)
 if(!before||before.id===f.id)return summary()
 return (stale(f)?'Last known reading · ':'')+describe(f)+' (was '+value(before)+' when you left)'+'. '+(stale(f)?'Current impact is unknown.':'')
}
function nextAction(){
 if(resolved())return 'Share the handover and investigate the cause separately.'
 if(!sim())return stale(focusRow())?'Record a fresh, sanitized measurement before confirming recovery.':'Inspect the latest evidence and verify mitigation before confirming recovery.'
 if(stale(focusRow()))return 'Latest telemetry is stale. Start a new simulation to collect fresh samples.'
 if(eligible())return 'Review both healthy readings and confirm recovery if the impact has cleared.'
 if(!room.simulation?.nextAt)return 'Recovery cannot be confirmed on these readings. Start a new simulation for fresh evidence.'
 return 'Watch for two consecutive Frankfurt readings at or below 0.5%, at least 15 seconds apart.'
}
function eligible(){
 return !resolved()&&!stale(focusRow())&&(!sim()||(room.status==='Recovery pending'&&room.simulation?.eligibleUntil>Date.now()))
}
function assessment(){
 const o=focusRow()
 return `<section class="panel assessment">${head('Current assessment','scan-line',tag('R'+room.revision,'muted'))}<div class="pad">
 <p>${esc(summary())}${o?cite(o.id):''}</p><div class="hint"><div class="label">${resolved()?'Resolved':'Next action'}</div><p>${esc(nextAction())}</p></div>
 <div class="row between wrap" style="margin-top:14px"><small>${sim()?'Healthy checks · '+Math.min(room.simulation?.healthy||0,2)+'/2':'Human assessment'}</small>
 ${resolved()?tag('Confirmed','good'):btn('recover',eligible()?'Confirm recovery':'Recovery criteria','circle-check',eligible()?'tiny pri':'tiny')}</div></div></section>`
}
function health(){
 const f=focusRow()
 return `<section class="panel">${head('Service health','activity',sim()?btn('table','Error rate · UTC','chart-line','tiny'):btn('lookup','Find baseline','history','tiny'))}
 ${sim()?graph():f?`<div class="pad"><div class="label">Latest report · ${stamp(f.observedAt)} UTC</div><h1 style="margin:10px 0">${esc(value(f))}${cite(f.id)}</h1><p>${esc([f.metric,f.region,stale(f)?'Stale':'Fresh'].filter(Boolean).join(' · '))}</p></div>`:empty('chart-line','Awaiting an uncontested reading','Manual rooms rely on engineer reports. Use Add observation to record evidence.')}
 </section>`
}
function event(o){
 const type=o.supersedes?'Correction':o.type==='baseline'?'Baseline':o.type==='event'?'Event':o.source==='owner'?'Report':'Telemetry'
 return `<button class="event" data-a="e:${o.id}">${chip(o.type==='event'?'git-branch':o.supersedes?'undo-2':'activity',o.type==='event'?'violet':o.region==='Frankfurt'&&o.value>.5?'danger':'blue')}<span class="grow">
 <b>${esc(o.type==='event'?o.metric:[o.region||o.metric,value(o)].join(' · '))}</b>
 <span class="txt">${type}${o.region&&o.type!=='event'?' · '+esc(o.metric):''}</span>
 <time>${stamp(o.observedAt)} UTC · [${all().indexOf(o)+1}]</time></span><span class="chev">${icon('chevron-right')}</span></button>`
}
function timeline(){
 const rows=all().slice().reverse()
 return `<section class="panel feed">${head('Investigation','list-filter',ico('checks','history','Inspect scheduled checks'))}
 <div class="events">${rows.map(event).join('')||empty('file-text','No observations yet','New evidence will appear here.')}</div>
 <div class="foot row between"><span>${rows.length} records · Newest first</span>${sim()?btn('checks','Checks','timer','link'):btn('note','Add','plus','link')}</div></section>`
}
const prompts=['What changed?','Was it the rollout?','Can we confirm recovery?']
function assistant(){
 const messages=chat.messages||[]
 const bot=(name,at)=>`<div class="bot">${chip('sparkles')}Shiftlog <small>· ${name}${at?' · '+stamp(at):''}</small></div>`
 const outage=messages.at(-1)?.mode==='fallback'
 return `<section class="panel assistant">${head('Incident assistant','bot',tag(chat.remaining!=null?chat.remaining+' left':'Chat','muted'))}
 <div class="messages">${bot('Room summary')}<p>${esc(summary())}${focusRow()?cite(focusRow().id):''}</p>
 <span class="label">Uncertainty</span><p>The cause is unconfirmed. Timing alone cannot establish causation.${all().filter(o=>o.type==='event').map(o=>cite(o.id)).join('')}</p>
 ${messages.map(m=>`<div class="question">${esc(m.question)}</div>${bot(m.mode==='ai'?'Workers AI':'Evidence only',m.at)}
 <p>${esc(m.answer)}${(m.citations||[]).map(cite).join('')}</p>${m.revision<room.revision?'<small>Based on earlier evidence · R'+m.revision+'</small>':''}`).join('')}
 ${sending?'<p role="status">Reviewing evidence…</p>':''}
 ${outage?'<div class="hint">AI unavailable or budget reached. Evidence, checks and handover remain available.</div>':''}</div>
 <div class="suggest">${prompts.map((q,i)=>btn('ask:'+i,q+icon('arrow-up-right'))).join('')}</div>
 <form class="composer" data-form="chat"><div class="tabs">${btn('focus','Ask assistant','message-square','tab active')}${sim()?'':btn('note','Add observation','plus','tab')}</div>
 <div class="compose"><textarea aria-label="Message" maxlength="400" name="question" required placeholder="Ask about this incident…">${esc(draft)}</textarea><button type="submit" class="pri" aria-label="Send" ${sending?'disabled':''}>${icon('arrow-up')}</button></div></form></section>`
}


function render(){
 const focus=document.activeElement, key=focus?.dataset.a, editing=focus?.tagName==='TEXTAREA'&&frame.contains(focus)
 const scroll=$('.events')?.scrollTop||0
 compact=frame.clientWidth<=930
 const views={Health:()=>health()+assessment(), Timeline:timeline, Assistant:assistant}
 const banner=offline?`<div class="banner" role="alert">Connection interrupted. Showing last saved data. ${btn('refresh','Retry','refresh-cw')}</div>`:''
 const awayBox=away!=null?`<div class="banner"><span><strong>While you were away</strong> · ${all().filter(o=>o.revision>away).length} new records · ${esc(awaySummary())}</span><div class="row">${btn('away','Review changes','history','tiny')}${ico('seen','x','Dismiss return summary')}</div></div>`:''
 frame.innerHTML=header()+'<main>'+banner+(room?`
 ${awayBox}${heading()}
 ${compact?`<nav class="mnav">${Object.keys(views).map(t=>btn('tab:'+t,t,'','tab '+(t===tab?'active':''))).join('')}</nav><div class="mobile"><div class="stack">${views[tab]()}</div></div>`:
 `<div class="grid desktop">${timeline()}<div class="stack">${views.Health()}</div>${assistant()}</div>`}
 <div class="row subline between"><span class="row"><i class="dot ${offline?'red':'good'}"></i>${offline?'Disconnected':'Owner'} · Expires ${full(room.expiresAt)}</span>${btn('leave','Leave room','log-out','link')}</div>`:
 route?empty('refresh-cw','Opening room','Loading saved evidence…'):home())+'</main>'
 if($('.events'))$('.events').scrollTop=scroll
 if($('.messages')&&chat.messages?.length)$('.messages').scrollTop=$('.messages').scrollHeight
 if(!modal.open&&editing){
  const ta=$('textarea')
  ta?.focus({preventScroll:true})
  ta?.setSelectionRange(focus.selectionStart,focus.selectionEnd)
 } else if(!modal.open&&key)Array.from(frame.querySelectorAll('button')).find(b=>b.dataset.a===key)?.focus({preventScroll:true})
}
function forget(){
 if(room)remember(room,null)
 go('')
}
function go(id){
 if(location.hash.slice(1)===id)return load()
 location.hash=id
}
async function load(){
 const seq=++generation
 modal.close()
 route=location.hash.slice(1)
 if(!isId(route))route=''
 room=state=null
 tab='Health';draft='';away=null;offline=false;sending=false;recent=[];chat={messages:[]}
 render();frame.scrollTop=0
 if(route){
  try{
   const [r,h,c]=await Promise.all([api(root+'/'+route),api(root+'/'+route+'/observations'),api(root+'/'+route+'/chat').catch(()=>({messages:[]}))])
   if(seq!==generation)return
   state=h;room=h.room||r;chat=c
   const last=remembered()[room.id]
   if(last&&last<room.revision)away=last
   else remember(room)
   render()
  }catch(err){
   if(seq!==generation)return
   if(err.status===404){remember({id:route},null);toast('Room expired, deleted or unavailable to this browser.');return go('')}
   offline=true;render();error(err)
  }
 }else{
  const list=Object.keys(remembered()).reverse().filter(isId)
  const rooms=await Promise.all(list.map(async id=>{
   try{return await api(root+'/'+id)}catch(err){if(err.status===404)remember({id},null)}
  }))
  if(seq!==generation)return
  recent=rooms.filter(Boolean)
  render()
 }
}
let reading=0
async function refresh(force=false){
 if(!room)return load()
 const seq=generation
 if(!force&&reading===seq)return
 reading=seq
 try{
  const h=await api(roomPath()+'/observations')
  if(seq!==generation||h.revision<state.revision)return
  const r=h.room||await api(roomPath())
  if(seq!==generation||r.revision<room.revision)return
  const changed=force||offline||room.revision!==r.revision||room.status!==r.status||room.simulation?.healthy!==r.simulation?.healthy
  state=h;room=r;offline=false
  if(changed){
    if(away===null&&!document.hidden)remember(room)
    render()
  }
 }catch(err){
  if(seq!==generation)return
  if(err.status===404){forget();return toast('Room expired, deleted or unavailable.')}
  if(!offline){offline=true;render()}
 }finally{if(reading===seq)reading=0}
}
function startForm(){
 show('Create an incident',`<p>Use sanitized data only. Access is tied to this browser and expires in 7 days.</p>
 <form class="stack" data-form="create">${field('title','Incident title','','Checkout latency')}${field('service','Service','','Checkout API')}${severityField('SEV-2')}
 <button class="pri">Create room</button></form>`)
}
function field(name,title,v='',placeholder='',type='text',required=true){
 return `<label>${title}<input class="field" name="${name}" placeholder="${placeholder}" type="${type}" value="${esc(v)}" ${type==='number'?'step="any"':type==='datetime-local'?'step="1"':'maxlength="120"'} ${required?'required':''}></label>`
}
function severityField(s){
 return '<label>Severity<select class="field" name="severity">'+['SEV-1','SEV-2','SEV-3','SEV-4'].map(x=>`<option ${s===x?'selected':''}>${x}</option>`).join('')+'</select></label>'
}
function note(o){
 const base=o?.type==='baseline'
 show(o?'Correct observation':'Add observation',`<p>Enter synthetic or sanitized data. Times use your local time zone.</p>
 <form class="stack" data-form="record" data-id="${o?.id||''}" data-key="${crypto.randomUUID()}">
 <label>Evidence type<select class="field" name="type" ${o?'disabled':''}><option value="metric">Measurement</option><option value="baseline" ${base?'selected':''}>Baseline</option></select></label>
 ${field('metric','Metric',o?.metric,'Checkout errors')}${field('region','Region (optional)',o?.region,'Frankfurt','text',false)}
 <div class="cols">${field('value','Value',o?.value,'8','number')}${field('unit','Unit',o?.unit,'%')}</div>
 ${field('at','Observed at',local(o?.observedAt??Date.now()),'','datetime-local')}
 <div id="end" ${base?'':'hidden'}>${field('until','Valid until · up to 7 days',local(o?.validUntil??Date.now()+3600000),'','datetime-local',false)}</div>
 ${o?field('reason','Reason for correction','','Corrected chart interval'):''}
 <button class="pri">${o?'Save correction':'Save observation'}</button></form>`)
}
async function inspect(id){
 const seq=generation
 show('Evidence','Loading…')
 const detail=await api(roomPath()+'/observations/'+id)
 if(seq!==generation||!modal.open)return
 const o=detail.observation
 show('Evidence · ['+(all().findIndex(r=>r.id===id)+1)+']',`
 <h2>${esc(describe(o))}</h2><div class="row wrap">${tag(esc(detail.status),detail.status==='current'?'good':'orange')}${tag(esc(o.type),'muted')}</div>
 <div>${pair('Source',esc(o.source))}${pair('Service',esc(o.service))}${pair('Observed',full(o.observedAt))}${pair('Received',full(o.receivedAt))}
 ${o.validUntil?pair('Valid until',full(o.validUntil)):''}${pair('Revision','R'+o.revision)}${pair('Evidence ID',esc(o.id))}</div>
 ${o.reason?'<p>Correction · '+esc(o.reason)+cite(o.supersedes)+'</p>':''}
 ${detail.supersededBy?'<p>Superseded by '+cite(detail.supersededBy)+'</p>':''}
 ${detail.conflicts?.length?'<p>Conflicts with '+detail.conflicts.map(cite).join('')+'</p>':''}
 ${detail.checks?.map(c=>pair('Check · '+stamp(c.checkedAt),esc(c.error||c.freshness))).join('')||''}
 ${!sim()&&!resolved()&&!detail.supersededBy?btn('correct:'+id,'Correct report','notebook-pen'):''}`)
}
function lookup(){
 show('Find historical baseline',`<p>${esc(room.service)} · Enter the exact region or leave blank for reports without a region. Use local time.</p>
 <form class="stack" data-form="lookup">${field('region','Region (optional)','','Frankfurt','text',false)}
 ${field('at','Lookup time',local(Date.now()),'','datetime-local')}<button class="pri">Find baseline</button></form>`)
}
function handover(){
 const now=Date.now(), rev=room.revision
 const cited=[focusRow(),...active().filter(o=>o.type==='event'||o.type==='baseline'),...metrics().slice(-6)].filter(Boolean)
 const refs=[...new Set(cited)]
 handText=[code(room.id)+' · '+room.title,room.service+' · '+room.severity+' · '+room.status,
  'Revision '+rev+' · '+full(now),sim()?'Synthetic simulation':'Manual reports','',summary(),
  'Cause unconfirmed. Verify any relationship to a rollout independently.',nextAction(),'',
  'Evidence · selected records',...refs.map(o=>'['+(all().indexOf(o)+1)+'] '+describe(o)+' · '+full(o.observedAt)+' · '+o.id)].join('\n')
 show('Incident handover',`<p>Generated from stored evidence at R${rev}. Check for sensitive data before sharing.</p>
 <pre>${esc(handText)}</pre><div class="row wrap">${refs.map(o=>cite(o.id)).join('')}</div>
 <div class="actions">${btn('download','Download','download')}${btn('copy','Copy handover','copy','pri')}</div>`)
}
function recovery(){
 const ready=eligible()
 show(ready?'Confirm recovery':'Recovery criteria',`<p>${esc(summary())}${focusRow()?cite(focusRow().id):''}</p>
 <p>${sim()?'Two fresh, consecutive healthy Frankfurt readings at least 15 seconds apart are required after rollback. Only you can resolve the incident.':'Confirm a fresh report without any unresolved conflicts and explain the decision. This marks recovery as human-assessed.'}</p>
 ${ready?`<form class="stack" data-form="resolve" data-rev="${room.revision}">
 ${sim()?metrics().filter(o=>o.region==='Frankfurt').slice(-2).map(o=>pair(stamp(o.observedAt)+' UTC',esc(value(o))+cite(o.id))).join(''):field('reason','Reason for recovery')}
 <button class="pri">Resolve incident</button></form>`:'<div class="hint">'+esc(nextAction())+'</div>'}`)
}


async function ask(question){
 question=question.trim()
 if(!question||sending)return
 const seq=generation
 sending=true;draft='';tab='Assistant';render()
 try{
  const c=await api(roomPath()+'/chat','POST',{question})
  if(seq===generation){chat=c;await refresh(true)}
 }catch(err){
  if(seq===generation){draft=draft||question;error(err)}
 }finally{
  if(seq===generation){sending=false;render()}
 }
}
async function create(body){
 if(pendingForm)return
 pendingForm=true
 const seq=generation
 const button=$('[data-a="start"]')
 if(button){button.disabled=true;button.textContent='Opening room…'}
 try{
  const next=await api(root,'POST',body)
  if(seq===generation)go(next.id)
 }finally{
  pendingForm=false
  if(button){button.disabled=false;button.textContent='Start simulation'}
 }
}
async function action(key){
 const [a,id]=key.split(':')
 switch(a){
  case 'close': return modal.close()
  case 'theme':{
   const light=document.documentElement.classList.toggle('light')
   store('theme',light?'light':'dark');return render()
  }
  case 'leave': case 'home':return go('')
  case 'resume':return go(id)
  case 'refresh':return refresh(true)
  case 'start':return create({mode:'simulation',title:'Checkout service degradation',service:'Checkout API',severity:'SEV-2'})
  case 'create':return startForm()
  case 'tab':tab=id;render();return
  case 'e':return inspect(id)
  case 'focus':return $('textarea')?.focus()
  case 'ask':return ask(prompts[+id])
  case 'note':return note()
  case 'correct':return note(byId(id))
  case 'lookup':return lookup()
  case 'recover':return recovery()
  case 'handover':return handover()
  case 'copy':await navigator.clipboard.writeText(handText);modal.close();return toast('Handover copied')
  case 'download':{
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([handText],{type:'text/plain'}))
   link.download=code(room.id)+'-handover.txt'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return
  }
  case 'more':return show('Room actions',`<p>Owner · Expires ${full(room.expiresAt)}</p>`+choices([
   ['leave','Leave room','log-out'],['checks','Scheduled checks','timer'],
   ...(sim()?[]:[['severity','Change severity','flag'],['lookup','Find baseline','history']]),
   ['delete','Delete incident','x']]))
  case 'severity':return show('Change severity',`<form class="stack" data-form="severity">${severityField(room.severity)}<button class="pri">Save severity</button></form>`)
  case 'delete':return show('Delete incident?',`<p>Delete ${esc(room.title)} and all of its evidence. This cannot be undone.</p>
   <form class="stack" data-form="delete" data-rev="${room.revision}"><button class="red">Permanently delete room</button></form>`)
  case 'about':return show(sim()?'Two-minute simulation':'Manual incident',sim()?`
   <p>Synthetic checkout telemetry · Real scheduled checks</p>
   <p>1. Inspect the Frankfurt error rate by selecting the chart or an evidence number.</p>
   <p>2. Ask the assistant about the rollout. Look for evidence and uncertainty.</p>
   <p>3. Leave the room for 30 seconds. The agent checks three regions every 15 seconds for 90 seconds, even with no tabs open. Return through Recent incidents.</p>
   <p>4. Inspect the rollback, confirm recovery after two fresh healthy samples and open Handover.</p>
   ${btn('close','Back to investigation','arrow-right','pri')}`:'<p>Only your reports supply measurements. Inspect evidence to correct it or find a baseline by time. Only this browser session can resolve or delete the incident.</p>')
  case 'checks':return show('Scheduled checks',`<p>${sim()?'Synthetic telemetry · 15-second intervals':'Freshness review of manual evidence'} · UTC</p>
   ${state.pending?'<p>Pending since '+stamp(state.pending.since)+(state.pending.delayed?' · Delayed':'')+'</p>':''}
   ${state.checks.slice().reverse().map(c=>pair(stamp(c.checkedAt)+' · R'+c.revision,esc(c.error||c.freshness)+(c.observationId?cite(c.observationId):'')+(c.delayed?' · Delayed':'')+(c.challengedBy?.length?' · Challenged '+c.challengedBy.map(cite).join(''):''))).join('')||'<p>No completed checks yet.</p>'}`)
  case 'table':return show('Error rate · UTC',metrics().reverse().map(o=>pair(stamp(o.observedAt)+' · '+esc(o.region),esc(value(o))+cite(o.id))).join(''))
  case 'away':return show('While you were away',`<p>R${away} → R${room.revision} · ${esc(room.status)}</p><p>${esc(awaySummary())}</p>
   ${btn('seen','Mark as reviewed','check','pri')}<div>${all().filter(o=>o.revision>away).reverse().map(event).join('')}</div>`)
  case 'seen':away=null;remember(room);modal.close();return render()
 }
}
async function submit(form){
 const data=Object.fromEntries(new FormData(form)),kind=form.dataset.form
 if(kind==='chat')return ask(data.question)
 const seq=generation
 if(kind==='create')return create(data)
 const rev=+form.dataset.rev
 const region=data.region?.trim()||undefined
 const at=Date.parse(data.at)
 if(kind==='lookup'){
  const result=await api(roomPath()+'/baselines/query','POST',{service:room.service,region,at})
  if(seq===generation)show('Historical baselines',`<p>${esc(room.service)} · ${full(at)}</p><div>${result.baselines.map(o=>event(byId(o.id)||o)+tag(esc(o.status),'orange')).join('')||'<p>No baseline matched that time and region.</p>'}</div>${btn('lookup','Search again','history')}`)
  return
 }
 if(kind==='record'){
  const type=form.elements.type.value
  const body={type,metric:data.metric,region,observedAt:at,value:Number(data.value),unit:data.unit}
  if(type==='baseline')body.validUntil=Date.parse(data.until)
  if(form.dataset.id){body.supersedes=form.dataset.id;body.reason=data.reason}
  await api(roomPath()+'/observations','POST',body,{'Idempotency-Key':form.dataset.key})
 }
 if(kind==='severity')await api(roomPath()+'/severity','PATCH',data)
 if(kind==='resolve')await api(roomPath()+'/resolve','POST',data,idHeader(rev))
 if(kind==='delete'){
  await api(roomPath(),'DELETE',undefined,idHeader(rev))
  if(seq===generation){forget();toast('Room deleted')}
  return
 }
 if(seq!==generation)return
 modal.close();await refresh(true)
 toast(({resolve:'Recovery confirmed',record:'Evidence saved',severity:'Severity updated'})[kind])
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-a]')
 if(target)action(target.dataset.a).catch(error)
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target
 if(form.dataset.busy)return
 form.dataset.busy='1'
 const button=form.querySelector('button:not([type=button])')
 if(button)button.disabled=true
 submit(form).catch(error).finally(()=>{delete form.dataset.busy;if(button)button.disabled=false})
})
document.addEventListener('input',e=>{
 if(e.target.name==='question')draft=e.target.value
 if(e.target.name==='type')$('#end').hidden=e.target.value!=='baseline'
})
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.name==='question'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit()}
 if(['Enter',' '].includes(e.key)&&e.target.getAttribute('role')==='button'){
  e.preventDefault();action(e.target.dataset.a).catch(error)
 }
})
window.addEventListener('hashchange',load)
window.addEventListener('resize',()=>{if(compact!==(frame.clientWidth<=930))render()})
document.addEventListener('visibilitychange',()=>{
 if(!room)return
 if(document.hidden){if(away===null)remember(room)}
 else{
  const last=remembered()[room.id]
  refresh(true).then(()=>{if(room&&last&&last<room.revision){away=last;render()}})
 }
})
setInterval(()=>{
 if(!room||document.hidden)return
 if(expired()){forget();return toast('This room has expired.')}
 const t=$('[data-time]')
 if(t)t.textContent=countdown()
},1000)
setInterval(()=>{if(room&&!document.hidden)refresh()},3500)
if(store('theme')==='light')document.documentElement.classList.add('light')
load()

