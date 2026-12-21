// Anonymous visit counting for the owner's portal (admin.html). No names, no camera pictures or video ever leave the device.
(()=>{
  const API='https://br-small-haze-bgb3phgf-stats.compute.c-9.eu-central-1.aws.neon.tech';
  const get=k=>{ try{ return localStorage.getItem(k); }catch{ return null; } }, set=(k,v)=>{ try{ localStorage.setItem(k,v); }catch{} };
  if(get('nostats')) return;
  const uid=()=>crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  let vid=get('visitor'); if(!vid){ vid=uid(); set('visitor',vid); }

  // one visit = activity with no gap longer than 30 minutes; a tagged link starts a new one
  const p=new URLSearchParams(location.search), tag={source:p.get('utm_source'),medium:p.get('utm_medium'),campaign:p.get('utm_campaign')};
  let s=null; try{ s=JSON.parse(get('visit')); }catch{}
  if(!s || Date.now()-s.last>18e5 || (tag.source && tag.source!==s.utm.source)){
    let ref=null; try{ const h=new URL(document.referrer).hostname; if(h!==location.hostname) ref=h; }catch{}
    s={sid:uid(),utm:tag,referrer:ref};
  }
  const keep=()=>{ s.last=Date.now(); set('visit',JSON.stringify(s)); }; keep();

  const ua=navigator.userAgent, touch=navigator.maxTouchPoints>1;
  const info={lang:navigator.language,screen:screen.width+'x'+screen.height};
  info.os=/Android/.test(ua)?'Android':/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&touch)?'Apple iOS':/Macintosh/.test(ua)?'Apple Mac':/Windows/.test(ua)?'Windows':/CrOS/.test(ua)?'ChromeOS':/Linux/.test(ua)?(touch?'Android':'Linux'):'Other';
  info.device=/iPad/.test(ua)||(/Macintosh/.test(ua)&&touch)||(info.os==='Android'&&!/Mobile/.test(ua))?'Tablet':/Mobi|iPhone/.test(ua)?'Phone':'Computer';
  const b=[['Samsung Internet',/SamsungBrowser\/(\d+)/],['Edge',/Edg[A-Za-z]*\/(\d+)/],['Opera',/OPR\/(\d+)/],['Firefox',/(?:Firefox|FxiOS)\/(\d+)/],['Chrome',/(?:Chrome|CriOS)\/(\d+)/],['Safari',/Version\/(\d+).*Safari/]].find(x=>x[1].test(ua));
  info.browser=b?b[0]:'Other'; info.browserVersion=b?ua.match(b[1])[1]:null;
  info.osVersion=(ua.match(/(?:OS |Mac OS X )(\d+[_.]\d+)/)||[])[1]?.replace('_','.')||null;
  navigator.userAgentData?.getHighEntropyValues(['platformVersion']).then(d=>{ info.osVersion=d.platformVersion; }).catch(()=>{});

  const file=location.pathname.split('/').pop();
  const page={'studio.html':'studio','stage.html':'stage','drums.html':'drums'}[file]||'home';
  let tool=page, view=uid(), seconds=0, since=document.hidden?null:performance.now(), events=[], sent=0;
  let reload=performance.getEntriesByType('navigation')[0]?.type==='reload';
  const tick=()=>{ if(since!==null){ const n=performance.now(); seconds+=(n-since)/1000; since=n; } };
  function send(){
    tick(); keep();
    const body=JSON.stringify({sid:s.sid,vid,view,tool,seconds:Math.round(seconds),reload,utm:s.utm,referrer:s.referrer,info,events:events.splice(0,5)});
    try{ navigator.sendBeacon(API+'/hit',body); }catch{}
  }
  const note=(kind,detail)=>{ const key=kind+detail; if(sent>40 || events.some(e=>e.key===key)) return; sent++; events.push({kind,detail:String(detail||'').slice(0,300),key}); setTimeout(send,400); };

  addEventListener('error',e=>{
    const t=e.target;
    if(t && t!==window){ if((t.src||t.href) && !/fonts\.(googleapis|gstatic)/.test(t.src||t.href)) note('load_fail',(t.src||t.href).split('?')[0]); }
    else note('error',e.message+' @ '+(e.filename||'').split('/').pop()+':'+e.lineno);
  },true);
  addEventListener('unhandledrejection',e=>note('error',e.reason?.message||e.reason));
  const log=console.error.bind(console);
  console.error=(...a)=>{ note('error',a.map(x=>x?.message||x).join(' ')); log(...a); };

  const media=navigator.mediaDevices;
  if(media?.getUserMedia){
    const open=media.getUserMedia.bind(media); let failed;
    media.getUserMedia=c=>open(c).then(stream=>{ clearTimeout(failed); note('camera_ok',''); return stream; },
      err=>{ clearTimeout(failed); failed=setTimeout(()=>note('camera_fail',err.name+': '+err.message),2500); throw err; });
  }
  // problems the page itself tells the visitor about
  new MutationObserver(list=>{ for(const m of list){ const text=(m.target.textContent||'').trim(); if(text.length<200 && /could not|cannot|stopped\.|was blocked|does not allow/i.test(text) && !/^Camera could not/.test(text)) note('message',text); } })
    .observe(document.documentElement,{childList:true,subtree:true,characterData:true});

  function switchTo(next){ if(next===tool) return; send(); tool=next; view=uid(); seconds=0; reload=false; send(); note('ready',''); }
  addEventListener('DOMContentLoaded',()=>{
    const choose=document.getElementById('choose');
    if(choose) new MutationObserver(()=>switchTo(choose.style.display==='none'?'viewer':'home')).observe(choose,{attributes:true,attributeFilter:['style']});
  });
  addEventListener('load',()=>setTimeout(()=>note('ready',''),3000));
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ send(); since=null; } else since=performance.now(); });
  addEventListener('pagehide',send);
  setInterval(()=>{ if(!document.hidden) send(); },20000);
  send();
})();
