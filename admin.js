const API='https://br-small-haze-bgb3phgf-stats.compute.c-9.eu-central-1.aws.neon.tech';
const $=id=>document.getElementById(id);
const NAMES={home:'Home screen',viewer:'3D Reality',studio:'Sound Studio',stage:'Live Stage',drums:'Air Drums'};
let token=null; try{ token=sessionStorage.getItem('owner'); }catch{}
let period='day';
// everything is put on the page as plain text, because visitors could send anything
const el=(tag,text,cls)=>{ const e=document.createElement(tag); if(text!==undefined&&text!==null) e.textContent=text; if(cls) e.className=cls; return e; };
const dur=s=>{ s=Math.round(+s||0); return s<60?s+' s':s<3600?Math.floor(s/60)+' min '+(s%60)+' s':Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min'; };
const when=t=>t?new Date(t).toLocaleString():'never';
const ago=t=>{ if(!t) return 'never'; const s=(Date.now()-new Date(t))/1000; return s<60?'just now':s<3600?Math.floor(s/60)+' min ago':s<86400?Math.floor(s/3600)+' hours ago':Math.floor(s/86400)+' days ago'; };
const what={camera_fail:'Camera did not start',error:'Error in the page',load_fail:'Something did not load',message:'Message shown to visitor'};

async function call(path,body){
  const r=await fetch(API+path,{method:'POST',headers:token?{authorization:'Bearer '+token}:{},body:JSON.stringify(body||{})});
  const j=await r.json().catch(()=>null);
  if(!r.ok) throw Object.assign(new Error(j?.error||'The server did not answer ('+r.status+').'),{status:r.status});
  return j;
}
function show(signedIn){ $('login').hidden=signedIn; $('portal').hidden=!signedIn; }
function table(id,heads,rows,empty){
  if(!rows.length) return $(id).replaceChildren(el('p',empty||'Nothing yet.','dim'));
  const t=el('table'), h=el('tr'); heads.forEach(x=>h.append(el('th',x))); t.append(h);
  for(const r of rows){ const tr=el('tr'); r.forEach(c=>tr.append(el('td',c))); t.append(tr); }
  $(id).replaceChildren(t);
}
async function load(){
  let d;
  try{ d=await call('/report',{period,zone:Intl.DateTimeFormat().resolvedOptions().timeZone}); }
  catch(err){ if(err.status===401){ token=null; try{ sessionStorage.removeItem('owner'); }catch{} } show(false); $('msg').textContent=err.message; return; }
  show(true);
  document.querySelectorAll('[data-period]').forEach(b=>b.classList.toggle('on',b.dataset.period===period));
  $('range').textContent='Showing the last '+{hour:'48 hours',day:'30 days',month:'12 months',year:'10 years'}[period]+'. Updated '+new Date().toLocaleTimeString()+'.';
  const t=d.totals;
  $('tiles').replaceChildren(...[[t.people,'people'],[t.visits,'visits'],[t.here_now,'here right now'],[dur(t.avg_seconds),'average visit'],[dur(t.total_seconds),'time altogether'],[t.reloaded,'refreshed once or more'],[t.reloaded_twice,'refreshed more than once'],[t.with_problems,'visits with problems'],[ago(t.last_activity),'last activity · '+when(t.last_activity)]].map(([v,l])=>{ const x=el('div',null,'tile'); x.append(el('b',v),el('span',l)); return x; }));
  $('health').replaceChildren(...Object.keys(NAMES).map(k=>{
    const h=d.health.find(x=>x.tool===k), bad=h?h.camera_fail+h.errors:0;
    const [cls,word]=!h?['','No visits']:!bad?['good','Working']:h.last_ok&&new Date(h.last_ok)>new Date(h.last_problem)?['warn','Working, had problems']:['bad','Check this one'];
    const x=el('div',null,'tile '+cls), head=el('div'); head.append(el('span',null,'dot'),el('span',NAMES[k]));
    x.append(head,el('b',word),el('small',h?bad+' problems · '+h.camera_fail+' camera · last good '+ago(h.last_ok):'Nobody opened it'));
    x.querySelector('b').style.fontSize='17px'; return x; }));
  const most=Math.max(1,...d.timeline.map(x=>x.visits));
  const label=a=>period==='hour'?a.slice(5,16):period==='day'?a.slice(0,10):period==='month'?a.slice(0,7):a.slice(0,4);
  $('chart').replaceChildren(...d.timeline.map(x=>{ const b=el('div'); b.style.height=Math.max(4,x.visits/most*100)+'%'; b.title=label(x.at)+': '+x.visits+' visits, '+x.people+' people'; b.onclick=()=>$('chartnote').textContent=b.title; return b; }));
  $('chartnote').textContent=d.timeline.length?label(d.timeline[0].at)+' to '+label(d.timeline.at(-1).at)+'. Tap a bar for numbers. Most: '+most+' visits.':'No visits yet.';
  const top=Math.max(1,...d.tools.map(x=>x.total_seconds));
  $('tools').replaceChildren(...d.tools.map(x=>{ const r=el('div',null,'row'), bar=el('i'); bar.style.width=x.total_seconds/top*100+'%';
    r.append(el('div',(NAMES[x.tool]||x.tool)+' · '+dur(x.total_seconds)),el('small','opens '+x.opens+' · people '+x.people+' · average '+dur(x.avg_seconds)+' · refreshes '+x.reloads+' · last '+ago(x.last_used)),bar); return r; }));
  table('sources',['Link name','Views','People','Average time','Last view'],d.sources.map(x=>[[x.name,x.medium,x.campaign].filter(Boolean).join(' / '),x.visits,x.people,dur(x.avg_seconds),ago(x.last_visit)]));
  for(const k of ['devices','systems','browsers']) table(k,['Name','Visits','People','With problems'],d[k].map(x=>[x.name,x.visits,x.people,x.with_problems]));
  table('problems',['When','Tool','What happened','Details','Device'],d.problems.map(x=>[when(x.at),NAMES[x.tool]||x.tool,what[x.kind]||x.kind,x.detail,[x.device,x.os,x.os_version,x.browser,x.browser_version].filter(Boolean).join(' ')]),'No problems recorded.');
  table('visits',['Last seen','Visitor','Came from','Tools','Time','Refreshes','Problems','Device and browser'],d.visits.map(x=>[when(x.last_seen),x.person,x.came_from||'direct',(x.tools||'').split(', ').map(k=>NAMES[k]||k).join(', '),dur(x.seconds),x.reloads,x.problems,[x.device,x.os,x.os_version,x.browser,x.browser_version,x.screen].filter(Boolean).join(' ')]));
}
$('login').onsubmit=async e=>{
  e.preventDefault(); $('msg').textContent='';
  try{ token=null; token=(await call('/login',{password:$('password').value})).token; $('password').value=''; try{ sessionStorage.setItem('owner',token); }catch{} await load(); }
  catch(err){ $('msg').textContent=err.message; }
};
document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{ period=b.dataset.period; load(); });
$('refresh').onclick=load;
$('logout').onclick=async()=>{ await call('/logout').catch(()=>{}); token=null; try{ sessionStorage.removeItem('owner'); }catch{} show(false); };
$('make').onclick=()=>{
  const name=$('who').value.trim().toLowerCase().replace(/[^a-z0-9\u0590-\u05ff]+/g,'-').replace(/^-|-$/g,'');
  if(!name) return $('link').textContent='Type a name first.';
  const url=new URL('./?utm_source='+encodeURIComponent(name),location.href).href;
  $('link').textContent=url; navigator.clipboard?.writeText(url).then(()=>$('link').textContent='Copied: '+url,()=>{});
};
try{ $('mine').checked=!!localStorage.getItem('nostats'); }catch{}
$('mine').onchange=()=>{ try{ $('mine').checked?localStorage.setItem('nostats','1'):localStorage.removeItem('nostats'); }catch{} };
if(token) load();
