/* ---------- Online-Speicher (Version 9) ----------
 Dateien im Repository (öffentlich, aber verschlüsselt):
  data/zugang.json    Schlüssel-Hülle: zufälliger Datenschlüssel (DEK), verpackt mit dem Familien-Passwort (PBKDF2-SHA256)
  data/familie.enc    Familiendaten ohne Privates, AES-256-GCM mit dem DEK   (STB2 | IV 12 | Daten)
  data/stand.json     nur Zeitstempel – Geräte prüfen damit, ob es Neues gibt
  medien/ID-xxxx.enc  jede Mediendatei einzeln mit eigenem Schlüssel (Schlüssel steht verschlüsselt in familie.enc)
 Bearbeiten (Admin) nur mit GitHub-Token: speichert automatisch, ein Commit pro Speichern.
 Familie liest über GitHub Pages: beim Start und wenn die App wieder geöffnet wird. */
const ZITER=250000,GKEY='stammbaum.github',WARTEN=8000;
let GH=null;try{GH=JSON.parse(localStorage.getItem(GKEY)||'null')}catch(e){}
const SY={dek:null,busy:false,plan:null,laden:false,last:0,rev:0};
const isAdmin=()=>!!(GH&&GH.token&&GH.owner&&GH.repo);
function ghDefaults(){const h=location.hostname,m=h.match(/^([^.]+)\.github\.io$/i),seg=location.pathname.split('/').filter(Boolean)[0];
 return{owner:m?m[1]:'',repo:m?(seg&&!seg.includes('.')?seg:h):''}}

/* Verschlüsselung */
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const aesKey=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
const enc8=o=>new TextEncoder().encode(JSON.stringify(o)),dec8=u=>JSON.parse(new TextDecoder().decode(u));
async function encBytes(raw,bytes){const iv=rnd(12),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKey(raw),bytes));
 const u=new Uint8Array(16+ct.length);u.set([83,84,66,50]);u.set(iv,4);u.set(ct,16);return u}
async function decBytes(raw,u){if(String.fromCharCode(...u.subarray(0,4))!=='STB2')throw new Error('Format');
 return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(4,16)},await aesKey(raw),u.subarray(16)))}
async function wrapDek(dek,pw){const salt=rnd(16),k=await keyFrom(pw,salt,ZITER),iv=rnd(12),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,dek));
 const u=new Uint8Array(12+ct.length);u.set(iv);u.set(ct,12);return{salt:b64(salt),dek:b64(u),iter:ZITER}}
async function unwrapDek(h,pw){const k=await keyFrom(pw,unb64(h.salt),h.iter||ZITER),u=unb64(h.dek);
 return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},k,u.subarray(12)))}

/* GitHub-API (nur Admin) */
const API='https://api.github.com';
const ghFehler=s=>s===401?'Token ungültig oder abgelaufen':s===403?'Token ohne Schreibrecht':s===404?'Repository nicht gefunden':s===409?'Repository ist leer':s===422?'Konflikt – bitte erneut':'GitHub antwortet nicht ('+s+')';
function gh(path,opt={}){return fetch(`${API}/repos/${GH.owner}/${GH.repo}${path?'/'+path:''}`,{cache:'no-store',...opt,
 headers:{Authorization:'Bearer '+GH.token.trim(),Accept:'application/vnd.github+json',...(opt.body?{'Content-Type':'application/json'}:{}),...(opt.headers||{})}})}
async function ghJ(path,opt={}){const r=await gh(path,opt.body?{...opt,body:JSON.stringify(opt.body)}:opt);if(!r.ok)throw new Error(ghFehler(r.status));return r.json()}
async function ghRaw(path){const r=await gh('contents/'+path,{headers:{Accept:'application/vnd.github.raw'}});
 if(r.status===404)return null;if(!r.ok)throw new Error(ghFehler(r.status));return new Uint8Array(await r.arrayBuffer())}
/* mehrere Dateien in EINEM Commit (Git-Data-API) */
async function ghCommit(files,msg,nochmal=true){const repo=await ghJ('');const br=repo.default_branch;
 const head=(await ghJ(`git/ref/heads/${br}`)).object.sha,base=(await ghJ(`git/commits/${head}`)).tree.sha,tree=[];
 for(const[path,u]of files){if(u===null){tree.push({path,mode:'100644',type:'blob',sha:null});continue}/* null = Datei löschen */
  const b=await ghJ('git/blobs',{method:'POST',body:{content:b64(u),encoding:'base64'}});tree.push({path,mode:'100644',type:'blob',sha:b.sha})}
 const t=await ghJ('git/trees',{method:'POST',body:{base_tree:base,tree}});
 const c=await ghJ('git/commits',{method:'POST',body:{message:msg,tree:t.sha,parents:[head]}});
 try{await ghJ(`git/refs/heads/${br}`,{method:'PATCH',body:{sha:c.sha}})}catch(e){if(nochmal)return ghCommit(files,msg,false);throw e}}

/* Lesen: Admin über die API (aktuell), Familie über GitHub Pages */
async function lesen(path){if(isAdmin())return ghRaw(path);
 const r=await fetch(path+'?t='+Date.now(),{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw new Error('HTTP '+r.status);return new Uint8Array(await r.arrayBuffer())}
const lesenJson=async p=>{const u=await lesen(p);return u?dec8(u):null};

async function dekHolen(titel){if(SY.dek)return SY.dek;const d=await DB.get('kv','dek');if(d)return SY.dek=d;
 const z=await lesenJson('data/zugang.json');if(!z)return null;const h=FREI?(z.freigaben||{})[FREI]:z.familie;if(!h){await linkUngueltig();return null}
 for(;;){const r=await ask({title:FREI?'Stammbaum öffnen':(titel||'Familiendaten öffnen'),text:FREI?'Bitte das Passwort eingeben, das du zu diesem Link bekommen hast. Es wird auf diesem Gerät gemerkt.':'Bitte das Familien-Passwort eingeben. Es wird auf diesem Gerät gemerkt – danach kommen neue Stände automatisch.',fields:[{name:'pw',label:'Passwort',type:'password'}],ok:'Öffnen'});
  if(!r)return null;try{SY.dek=await unwrapDek(h,r.pw);await DB.put('kv','dek',SY.dek);return SY.dek}catch(e){toast('Passwort stimmt nicht')}}}

/* Medien */
async function mediaBytes(v){if(!v)return null;if(v.blob)return{bytes:new Uint8Array(await v.blob.arrayBuffer()),mime:v.mime||v.blob.type||'application/octet-stream'};
 const m=(v.src||'').match(/^data:([^;,]*)(;base64)?,([\s\S]*)$/);if(!m)return null;
 return{bytes:m[2]?unb64(m[3]):new TextEncoder().encode(decodeURIComponent(m[3])),mime:m[1]||v.mime||'application/octet-stream'}}
function bytesToMedia(bytes,e){const mime=e.mime||'application/octet-stream';
 return mime.startsWith('image/')?{src:`data:${mime};base64,${b64(bytes)}`,caption:e.caption||'',name:e.name||''}:{blob:new Blob([bytes],{type:mime}),mime,name:e.name||'',caption:e.caption||''}}
async function medienLaden(medien,ids){const fehl=ids.filter(id=>!MEDIA.has(id)&&medien[id]);let n=0,err=0;
 const one=async id=>{const e=medien[id];try{const u=await lesen(e.pfad);if(!u)throw 0;await putMedia(id,bytesToMedia(await decBytes(unb64(e.k),u),e));n++}catch(x){err++}};
 for(let i=0;i<fehl.length;i+=4)await Promise.all(fehl.slice(i,i+4).map(one));return{n,err}}

/* Basis = zuletzt online abgeglichener Stand. Lokale Abweichungen werden vor dem Übernehmen als Änderung markiert,
   damit ein neuerer Stand von einem anderen Gerät sie nicht überschreibt. */
const recs=()=>[...D.personen,...D.geschichten,...D.fakten,...D.orte];
async function basisSetzen(){const b={};for(const r of recs())b[r.id]=JSON.stringify(strip(r));await DB.put('kv','basis',b)}
async function lokalMarkieren(){const b=await DB.get('kv','basis');if(!b)return;for(const r of recs())if(!r._mod&&b[r.id]!==JSON.stringify(strip(r)))r._mod=b[r.id]?'geändert':'neu'}

/* Status-Pille (nur Admin) */
function status(t,art=''){const e=$('#sync');if(!e)return;e.textContent=t;e.className='syncpill on '+art;clearTimeout(e._t);if(art==='ok')e._t=setTimeout(()=>e.classList.remove('on'),2500)}

/* Herunterladen: neuer Stand → Daten und fehlende Medien laden */
async function syncDown(manual){if(!location.protocol.startsWith('http')){if(manual)toast('Nur in der Online-Version möglich');return}
 if(SY.busy){if(manual)toast('Moment, es wird gerade gespeichert …');return}
 let st;try{st=await lesenJson('data/stand.json')}catch(e){if(manual)toast('Keine Verbindung');return}
 SY.last=Date.now();if(!st){RSTAT='keine';if(manual)toast('Noch keine Online-Familiendaten');return}
 const modus=FREI||'familie',war=await DB.get('kv','modus');if(war==null)await DB.put('kv','modus',modus);else if(war!==modus){/* Gerät wechselt zwischen Familie und Link */SY.dek=null;await DB.del('kv','dek');await DB.del('kv','medienIdx');D.meta.stand=null;await DB.put('kv','modus',modus)}
 RSTAT={stand:st.stand};const idx=(await DB.get('kv','medienIdx'))||{};
 if(D.meta.stand&&!D.meta.demo&&st.stand<=D.meta.stand){
  const miss=[...usedMedia(D.personen,D.geschichten,D.meta)].filter(id=>!MEDIA.has(id)&&idx[id]);
  if(miss.length){const{n}=await medienLaden(idx,miss);if(n){toast('Fotos nachgeladen');rerender()}}
  if(manual)toast('Alles aktuell');return}
 const dek=await dekHolen(D.meta.stand&&!D.meta.demo?'Neue Familiendaten':'Familiendaten öffnen');if(!dek)return;
 SY.busy=true;let nochmal=false;
 try{const u=await lesen(FREI?`data/freigaben/${FREI}.enc`:'data/familie.enc');if(!u){if(FREI){SY.busy=false;await linkUngueltig()}return}let data;
  try{data=dec8(await decBytes(dek,u))}catch(e){SY.dek=null;await DB.del('kv','dek');toast('Das Passwort wurde geändert – bitte neu eingeben');nochmal=true;return}
  const medien=data.medien||{};delete data.medien;
  const need=[...usedMedia(data.personen||[],data.geschichten||[],data.meta)];
  if(need.some(id=>!MEDIA.has(id)&&medien[id]))toast('Lade Fotos und Aufnahmen …',8000);
  const{err}=await medienLaden(medien,need);
  data.media={};for(const id of need)if(MEDIA.has(id)){const v=MEDIA.get(id),c=(medien[id]||{}).caption;data.media[id]=c!=null&&c!==v.caption?{...v,caption:c}:v}
  await DB.put('kv','medienIdx',medien);
  /* Private Einträge dieses Geräts sind nie online – beim Übernehmen behalten */
  if(isAdmin()&&!D.meta.demo)await lokalMarkieren();
  const priv=[...D.personen,...D.geschichten].filter(x=>x.privat&&!x._mod&&!D.meta.demo);priv.forEach(x=>x._mod='geändert');const pid=new Set(priv.map(x=>x.id));
  data.meta.stand=st.stand;SY.laden=true;
  try{await applyFull(data);[...D.personen,...D.geschichten].forEach(x=>{if(pid.has(x.id)&&x._mod==='geändert')delete x._mod});await saveD();index();await basisSetzen()}finally{SY.laden=false}
  toast(err?`Familiendaten aktualisiert – ${err} Datei(en) fehlen noch`:'Familiendaten aktualisiert');route()}
 finally{SY.busy=false;if(nochmal)setTimeout(()=>syncDown(manual),50)}}
ACT.remote=()=>syncDown(true);

/* Hochladen (Admin): baut die Familiendatei, lädt neue Medien, ein Commit */
async function syncUp(){SY.plan=null;if(!isAdmin()||D.meta.demo)return;if(SY.busy){planSync();return}
 const dek=SY.dek||await DB.get('kv','dek');if(!dek){status('Passwort fehlt – Online-Speicher öffnen','err');return}SY.dek=dek;
 if(!navigator.onLine){status('Offline – wird später gespeichert','warn');return}
 SY.busy=true;const rev=SY.rev;status('Speichert …');
 try{const rst=await lesenJson('data/stand.json');
  if(rst&&D.meta.stand&&rst.stand>D.meta.stand){SY.busy=false;await syncDown(false);SY.busy=true}/* anderes Gerät war schneller: erst übernehmen */
  const f=await buildFile(true),idx=(await DB.get('kv','medienIdx'))||{},medien={},files=[];let i=0;const neu=Object.keys(f.media).filter(id=>!idx[id]).length;
  for(const[id,v]of Object.entries(f.media)){let e=idx[id];
   if(!e){const mb=await mediaBytes(MEDIA.get(id)||v);if(!mb)continue;status(`Speichert Medien ${++i}/${neu} …`);
    const k=rnd(32),pfad=`medien/${id}-${[...rnd(3)].map(x=>x.toString(16).padStart(2,'0')).join('')}.enc`;files.push([pfad,await encBytes(k,mb.bytes)]);e={pfad,k:b64(k),mime:mb.mime,name:v.name||''}}
   medien[id]={...e,caption:v.caption||''}}
  const stand=new Date().toISOString();f.media={};f.medien=medien;f.meta.stand=stand;
  files.push(['data/familie.enc',await encBytes(dek,enc8(f))]);
  for(const fg of D.meta.freigaben||[])files.push([`data/freigaben/${fg.id}.enc`,await encBytes(unb64(fg.k),enc8(auszug(f,fg)))]);/* Links für Verwandte */
  files.push(['data/stand.json',enc8({stand})]);
  await ghCommit(files,'Familiendaten '+stand.slice(0,16).replace('T',' ')+(neu?` (+${neu} Medien)`:''));
  await DB.put('kv','medienIdx',medien);
  if(SY.rev===rev){D.personen.forEach(p=>delete p._mod);D.geschichten.forEach(g=>delete g._mod);D.fakten.forEach(x=>delete x._mod);D.orte.forEach(o=>delete o._mod);delete D.meta._mod;D.geloescht=[]}
  D.meta.stand=stand;RSTAT={stand};SY.laden=true;try{await saveD()}finally{SY.laden=false}
  await basisSetzen();
  if(SY.rev===rev)await DB.del('kv','syncOffen');else planSync();
  index();if(!$('#ov').classList.contains('open'))rerender();status('Gespeichert ✓','ok')}
 catch(e){status('Nicht gespeichert: '+e.message+' – neuer Versuch in 1 Min.','err');await DB.put('kv','syncOffen',1);clearTimeout(SY.plan);SY.plan=setTimeout(syncUp,60000)}
 finally{SY.busy=false}}
function planSync(){SY.rev++;DB.put('kv','syncOffen',1).catch(()=>{});status('Änderung wird gleich gespeichert','warn');clearTimeout(SY.plan);SY.plan=setTimeout(syncUp,WARTEN)}
{const lokal=saveD;saveD=async function(){await lokal();if(!SY.laden&&isAdmin()&&!D.meta.demo)planSync()}}

/* Link gelöscht oder ungültig: Ausschnitt vom Gerät entfernen */
async function linkUngueltig(){if(!FREI)return;const war=!D.meta.demo;await DB.del('kv','dek');SY.dek=null;await DB.del('kv','medienIdx');
 if(war){await loadDataset(await beispielDaten());route()}await ask({title:'Dieser Link gilt nicht mehr',text:'Bitte frag nach einem neuen Link.',ok:'OK'})}

/* Einrichten / Verwalten */
ACT.online=()=>{const d=ghDefaults(),g=GH||{};
 const s=sheet(`<div class="shead"><h3>${ic('cloud','s')} Online-Speicher</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 ${isAdmin()?`<p class="muted" style="margin-top:0">Verbunden mit <b>${esc(GH.owner)}/${esc(GH.repo)}</b>. Änderungen werden automatisch verschlüsselt gespeichert; die Familie bekommt sie beim nächsten Öffnen.${D.meta.stand?` Stand: ${fmtStand(D.meta.stand)}.`:''}</p>
 <div class="stack"><button class="btn pri wide" data-o="jetzt">Jetzt speichern</button><button class="btn wide" data-o="pw">Familien-Passwort ändern</button><button class="btn ghost wide" data-o="aus">Token von diesem Gerät entfernen</button></div>`
 :`<p class="muted" style="margin-top:0">Nur für dich als Admin. <b>Schritt 1:</b> Token eintragen und „Verbinden“. <b>Schritt 2:</b> Danach fragt die App nach dem Familien-Passwort (beim ersten Mal neu festlegen) und lädt alles verschlüsselt hoch.</p>
 <div class="form"><label class="fld"><span>Organisation / Besitzer</span><input name="owner" value="${esc(g.owner||d.owner)}" autocomplete="off"></label>
 <label class="fld"><span>Repository</span><input name="repo" value="${esc(g.repo||d.repo)}" autocomplete="off"></label>
 <label class="fld"><span>GitHub-Token</span><input name="token" type="password" placeholder="github_pat_…" autocomplete="off"></label></div>
 <p class="muted" style="font-size:.9rem">Token: GitHub → Settings → Developer settings → Fine-grained tokens. Resource owner = Organisation, nur dieses Repository, Contents: Read and write.</p>
 <div class="btns"><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn pri" data-o="verbinden">Verbinden</button></div>`}`);
 s.addEventListener('click',async e=>{const o=e.target.closest('[data-o]')?.dataset.o;if(!o)return;
  if(o==='jetzt'){closeSheet();syncUp()}
  if(o==='aus'){if(!await ask({title:'Token entfernen?',text:'Die Daten bleiben auf diesem Gerät. Bearbeitungen werden dann nicht mehr online gespeichert.',ok:'Entfernen',danger:true}))return;GH=null;localStorage.removeItem(GKEY);modusKlasse();toast('Token entfernt');rerender()}
  if(o==='pw'){closeSheet();const r=await neuesPasswort('Neues Familien-Passwort','Geräte, die schon entsperrt sind, behalten den Zugang. Neue Geräte brauchen das neue Passwort.');if(!r)return;
   try{status('Speichert …');const dek=SY.dek||await DB.get('kv','dek');await ghCommit([['data/zugang.json',enc8({format:'stammbaum-zugang',v:1,familie:await wrapDek(dek,r)})]],'Passwort geändert');status('Passwort geändert ✓','ok')}catch(x){status('Nicht geändert: '+x.message,'err')}}
  if(o==='verbinden'){const v={};$$('input',s).forEach(i=>v[i.name]=i.value.replace(/[\s​-‍﻿]/g,''));if(!v.owner||!v.repo||!v.token)return toast('Bitte alle Felder ausfüllen');
   const alt=GH;GH={owner:v.owner,repo:v.repo,token:v.token};
   try{const rp=await ghJ('');if(rp.permissions&&!rp.permissions.push)throw new Error('Token ohne Schreibrecht')}catch(x){GH=alt;return toast(x.message==='Failed to fetch'?'Keine Verbindung zu GitHub':x.message,6000)}
   toast('Token passt ✓');closeSheet();await einrichten()}})};
async function neuesPasswort(title,text){const r=await ask({title,text,fields:[{name:'a',label:'Passwort (4–5 Wörter)',type:'password'},{name:'b',label:'Wiederholen',type:'password'}],ok:'Speichern'});
 if(!r)return null;if(r.a.length<10){toast('Bitte ein längeres Passwort (mind. 10 Zeichen)');return null}if(r.a!==r.b){toast('Passwörter stimmen nicht überein');return null}return r.a}
async function einrichten(){let z;try{z=await lesenJson('data/zugang.json')}catch(e){toast(e.message,6000);GH=null;return}
 if(z){SY.dek=null;await DB.del('kv','dek');if(!await dekHolen('Familien-Passwort')){GH=null;return}
  localStorage.setItem(GKEY,JSON.stringify(GH));modusKlasse();toast('Verbunden');SY.busy=false;
  const st=await lesenJson('data/stand.json');if(st&&!(D.meta.stand&&!D.meta.demo&&st.stand<=D.meta.stand)){await syncDown(false)}else if(!D.meta.demo)planSync();rerender();return}
 if(D.meta.demo){await ask({title:'Erst die eigenen Daten öffnen',text:'Im Moment ist die Beispielfamilie geladen. Bitte zuerst unter Info → Daten pflegen → „Datei öffnen“ deine Sicherung aus der alten App öffnen, dann erneut verbinden.',ok:'OK'});GH=null;return}
 const pw=await neuesPasswort('Familien-Passwort festlegen','Damit öffnet die Familie die Daten – einmal pro Gerät.');if(!pw){GH=null;return}
 const dek=rnd(32);status('Richtet ein …');
 try{await ghCommit([['data/zugang.json',enc8({format:'stammbaum-zugang',v:1,familie:await wrapDek(dek,pw)})]],'Zugang eingerichtet')}catch(e){status('Nicht eingerichtet: '+e.message,'err');GH=null;return}
 SY.dek=dek;await DB.put('kv','dek',dek);await DB.del('kv','medienIdx');localStorage.setItem(GKEY,JSON.stringify(GH));modusKlasse();await syncUp();rerender()}

/* Automatisch aktuell */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-SY.last>30000)syncDown(false);
 if(document.visibilityState==='hidden'&&SY.plan&&isAdmin()){clearTimeout(SY.plan);syncUp()}});
addEventListener('online',()=>{if(isAdmin())DB.get('kv','syncOffen').then(x=>x&&syncUp())});
addEventListener('beforeunload',e=>{if(isAdmin()&&(SY.plan||SY.busy)){e.preventDefault();e.returnValue=''}});
