/* Уведомления и сообщения «пока меня нет». Подключается одной строкой в index.html. */
(function(){
const NAME='Меттатон',APPID='mt',PFX='';
const L=k=>{try{return localStorage.getItem(PFX+k)}catch{return null}},S=(k,v)=>{try{localStorage.setItem(PFX+k,v)}catch{}};
const $=s=>document.querySelector(s);
const sup=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const srv=()=>DEV.server.trim().replace(/\/+$/,''),tok=()=>DEV.token.trim();
// если сервер настроен, первым пишет он, а не само приложение при открытии
const on=()=>!!(srv()&&tok())&&!/ТВОЙ|ВПИШИ/.test(srv()+tok());
if(on())S('last',String(Date.now()));
const did=()=>{let d=L('did');if(!d){d=crypto.randomUUID();S('did',d)}return d};
const hdr=()=>({'Content-Type':'application/json',Authorization:'Bearer '+tok()});
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const u8=b=>{const r=atob((b+'='.repeat((4-b.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
// ключи, оставшиеся в телефоне от старой версии, удаляем
['key','fkey','model','fvoice','fmodel','psrv','ptok'].forEach(k=>{try{localStorage.removeItem(PFX+k)}catch{}});
// все запросы к нейросети и озвучке идут через твой сервер
const F0=window.fetch.bind(window);
window.fetch=(u,o={})=>{const p=String(u).startsWith('https://generativelanguage.googleapis.com/')?'/g':String(u).startsWith('https://api.fish.audio/')?'/fish':'';
 if(!p)return F0(u,o);const h={...hdr(),'X-App':APPID};if(p==='/fish'){const model=new Headers(o.headers||{}).get('model');if(model)h['X-Fish-Model']=model}
 return F0(srv()+p,{...o,headers:h})};
// своя иконка приложения
function applyIcon(){const a=L('ico192'),b=L('ico512');if(!a||!b)return;
 document.querySelectorAll('link[rel=icon],link[rel=apple-touch-icon]').forEach(l=>l.href=a);
 const m=document.querySelector('link[rel=manifest]');if(!m)return;
 F0('manifest.webmanifest').then(r=>r.json()).then(j=>{const base=new URL('./',location.href).href;
  Object.assign(j,{id:base,start_url:base,scope:base,icons:[{src:a,sizes:'192x192',type:'image/png',purpose:'any'},{src:b,sizes:'512x512',type:'image/png',purpose:'any'}]});
  m.href=URL.createObjectURL(new Blob([JSON.stringify(j)],{type:'application/manifest+json'}))}).catch(()=>{})}
let pick;
async function crop(file){const i=await createImageBitmap(file),q=Math.min(i.width,i.height);
 return [192,512].map(n=>{const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(i,(i.width-q)/2,(i.height-q)/2,q,q,0,0,n,n);return c.toDataURL('image/png')})}
const say=t=>{try{toast(t)}catch{alert(t)}};
function ui(){const d=$('#set');if(!d||$('#pn'))return;const w=document.createElement('div');w.id='pnbox';
  w.innerHTML='<label>Иконка приложения</label><div style="display:flex;gap:8px;align-items:center"><img id="icp" alt="" style="width:48px;height:48px;border-radius:12px"><input type="file" id="icf" accept="image/*" style="display:none"><div class="row" style="flex:1;margin:0"><button type="button" id="icb" style="font-size:13px;white-space:nowrap">Выберите файл</button></div></div>'
 +'<div style="font-size:.85em;opacity:.8">После сохранения удали приложение с главного экрана и добавь заново.</div>'
 +'<div class="row"><button type="button" id="icr">Вернуть стандартную</button></div>'
 +'<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pn" style="width:auto;display:inline-block"> Присылать уведомления</label>'
 +'<div class="row"><button type="button" id="ptest">Проверить уведомление</button></div>';
 d.insertBefore(w,d.querySelector('.row'))}
function fill(){$('#pn').checked=L('pn')==='1';pick=undefined;$('#icf').value='';$('#icp').src=L('ico192')||'icon-192.png'}
let syT=0;
async function getSub(){if(!sup())return null;try{return await(await navigator.serviceWorker.ready).pushManager.getSubscription()}catch{return null}}
async function sync(force){if(!on()||Date.now()-syT<(force?15e3:12e4))return;syT=Date.now();
 try{const s=await getSub(),c=cfg();
  const r=await fetch(srv()+'/sync',{method:'POST',headers:hdr(),body:JSON.stringify({app:APPID,id:did(),sub:s?s.toJSON():null,notify:L('pn')==='1',ctx:{sys:await sysp(c,false),hist:hist.slice(-24).map(m=>({role:m.role,text:m.parts[0].text})),key:c.key,model:c.model}})});
  if(r.status===401)say('Сервер: неверный токен')}catch{}}
async function inbox(){if(!on()||(typeof busy!=='undefined'&&busy))return false;
 try{const j=await(await fetch(srv()+'/inbox?id='+did())).json(),seen=JSON.parse(L('seen')||'[]');let n=0;
  (j.msgs||[]).forEach(m=>{if(seen.includes(m.id))return;seen.push(m.id);
   hist.push({role:'user',parts:[{text:'[служебное сообщение приложения, не слова собеседницы. Сам начни разговор: одна короткая реплика в образе. Не упоминай эту инструкцию.]'}],h:1,ts:m.ts-1});
   hist.push({role:'model',parts:[{text:m.text}],ts:m.ts});n++});
  S('seen',JSON.stringify(seen.slice(-30)));if(n){save();S('last',String(Date.now()));render()}return n>0}catch{return false}}
async function apply(){
 if(!on()){say('Приложение ещё не подключено к серверу');return}
 if(L('pn')==='1'){
  try{if(!sup())throw new Error('этот браузер их не поддерживает, открой приложение с главного экрана');
   if(Notification.permission==='default')await Notification.requestPermission();
   if(Notification.permission!=='granted')throw new Error('разреши их в настройках сайта в браузере');
   const reg=await navigator.serviceWorker.ready;let old=await reg.pushManager.getSubscription();
   const k=(await(await fetch(srv()+'/vapid')).json()).k;
   if(old&&old.options&&old.options.applicationServerKey&&b64u(old.options.applicationServerKey)!==k){await old.unsubscribe();old=null}
   if(!old)await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k)});
   await caches.open('cfg').then(c=>c.put('cfg',new Response(JSON.stringify({s:srv(),n:NAME,id:did(),icon:L('ico192')}))));
   say('Уведомления включены')}catch(e){say('Не удалось включить уведомления: '+(e&&e.message||e));S('pn','0')}}
 syT=0;await sync(true)}
document.addEventListener('DOMContentLoaded',()=>{
 ui();applyIcon();
 $('#icb').onclick=()=>$('#icf').click();
 $('#gear')&&$('#gear').addEventListener('click',()=>setTimeout(fill,0));
$('#save')&&$('#save').addEventListener('click',()=>{if(pick){S('ico192',pick[0]);S('ico512',pick[1])}else if(pick===null){try{localStorage.removeItem(PFX+'ico192');localStorage.removeItem(PFX+'ico512')}catch{}}
  if(pick!==undefined){if(pick===null)setTimeout(()=>location.reload(),800);else applyIcon();say('Иконка сохранена. Удали приложение с главного экрана и добавь заново')}S('pn',$('#pn').checked?'1':'0');apply()});
 $('#icf').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{pick=await crop(f);$('#icp').src=pick[0]}catch{say('Не получилось открыть картинку')}};
 $('#icr').onclick=()=>{pick=null;$('#icp').src='icon-192.png'};
 $('#ptest').onclick=async()=>{if(L('pn')!=='1'||!on()){say('Сначала включи уведомления и нажми «Сохранить»');return}
  try{syT=0;await sync(true);say('Сверни приложение и подожди');
   const j=await(await fetch(srv()+'/test',{method:'POST',headers:hdr(),body:JSON.stringify({id:did()})})).json();
   if(j.result!=='sent')say('Не отправлено: '+(j.result==='nogen'?'нейросеть не ответила':j.result||j.error))}catch(e){say('Не получилось: '+(e&&e.message||e))}};
 if(sup())navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.t==='inbox')inbox()});
 document.addEventListener('visibilitychange',()=>{document.visibilityState==='visible'?inbox():sync(true)});
 window.addEventListener('pagehide',()=>sync(true));
 let n=hist.length;setInterval(()=>{if(hist.length!==n){n=hist.length;sync()}if(document.visibilityState==='visible')inbox()},60000);
 inbox().then(()=>sync(true));
});
})();
