/* Beispielfamilie liegt getrennt in beispiel/beispiel.json */
async function beispielDaten(){return(await fetch('beispiel/beispiel.json')).json()}
/* ---------- Ausklappen, Generationen ---------- */
ACT.treeGen=({d})=>{const max=Math.max(2,...[...KEK.values()].map(gen));let v=(S.treeGen||max)+ +d;S.treeGen=v>=max?0:Math.max(2,v);saveS();liveTree()};
ACT.unfoldAll=()=>{S.collapsed=[];saveS();liveTree()};
ACT.fold=({id})=>{const c=new Set(S.collapsed);c.has(id)?c.delete(id):c.add(id);S.collapsed=[...c];saveS();closeSheet();VIEWS.baum()};

ACT.gsort=()=>{S.gsort=S.gsort==='jahr'?'neu':'jahr';saveS();VIEWS.geschichten()};

/* ---------- Info & Daten ---------- */
const modCount=()=>D.personen.filter(p=>p._mod).length+D.geschichten.filter(g=>g._mod).length+D.fakten.filter(f=>f._mod).length+D.orte.filter(o=>o._mod).length+D.geloescht.length;
let RSTAT=null;const REMOTE='familie.json';
const fmtStand=s=>s?new Date(s).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'}):'';
VIEWS.info=()=>{hdr('Info & Daten');const m=D.meta,mc=modCount();
 const seg=(k,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button class="${S[k]===v?'on':''}" data-act="set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
 const online=location.protocol.startsWith('http');
 const stat=!online?'Diese Kopie läuft ohne Internetadresse – Familiendaten kommen nur per Datei.':RSTAT==='keine'?'Noch keine Online-Familiendatei vorhanden.':m.stand?`Stand der Familiendaten: ${fmtStand(m.stand)}`:m.demo?'Beispieldaten – noch keine Familiendaten geladen.':'Nur auf diesem Gerät angelegt.';
 $('#main').innerHTML=`<section class="card"><h3>So geht’s</h3><ul class="use">
 <li>Person antippen öffnet die Kurzinfo, von dort das Profil.</li><li>Baum und Zeitleiste: mit einem Finger schieben, mit zwei zoomen (iPad mit Tastatur: + und −).</li>
 <li>„Ansicht“ im Baum: Person suchen, Fächer, nur Vorfahren, Ehepartner.</li><li>Gestrichelte Felder antippen, um fehlende Eltern einzutragen.</li>
 <li>${ic('edit','s mod')} eigene Änderung, ${ic('lock','s')} privat, ${ic('draft','s')} Entwurf, ${ic('eyeoff','s')} ausgeblendet.</li>
 <li>Nummern: Direkte Vorfahren haben ihre Kekulé-Zahl (2 Vater, 3 Mutter, 4–7 Großeltern …). Eine Zahl mit Buchstaben meint die Kinder des Elternpaars darüber: 1a, 1b = Geschwister, 2a = Onkel/Tante, 2aa = Cousin. Partner: + (erste), ++ (zweite Beziehung). Halbverwandte: 4++_a = Kind von 4 mit dem zweiten Partner, 4_a wenn der andere Elternteil unbekannt ist.</li></ul></section>
 <section class="card"><h3>Familiendaten</h3><p class="muted">${stat}</p>
 <div class="stats"><div><b>${D.personen.length}</b>Personen</div><div><b>${D.geschichten.length}</b>Geschichten</div><div><b>${MEDIA.size}</b>Medien</div><div><b>${mc}</b>eigene Änderungen</div></div>
 <div class="stack">${online?`<button class="btn wide" data-act="remote"><span class="bt2">${ic('cloud','s')} Nach neuen Familiendaten suchen<small>passiert auch automatisch beim Öffnen</small></span></button>`:''}
 <button class="btn wide" data-act="expMod" ${mc?'':'disabled'}><span class="bt2">${ic('share','s')} Meine Änderungen senden (${mc})<small>per WhatsApp, Mail … an die Person, die die Daten pflegt</small></span></button>
 <button class="btn wide" data-act="imp"><span class="bt2">${ic('ul','s')} Datei öffnen<small>Sicherung, Änderungen oder Familiendatei</small></span></button>
 <button class="btn wide" data-act="heft"><span class="bt2">${ic('book','s')} Heft erstellen<small>drucken oder als PDF speichern</small></span></button></div></section>
 <section class="card"><h3>Forschung</h3><div class="stack"><button class="btn wide" data-go="#fragen"><span class="bt2">${ic('q','s')} Frage Zeitzeugen<small>offene Fragen nach Familienseite und Generation – zum Teilen oder Vorlesen</small></span></button>
 <button class="btn wide" data-act="orte"><span class="bt2">${ic('pin','s')} Orte und Positionen<small>für Karte und einheitliche Schreibweise</small></span></button></div></section>
 <details class="card"><summary>Daten pflegen und veröffentlichen</summary><div class="stack">
 <p class="muted" style="margin-top:0">Nur für die Person, die die Familiendaten pflegt.</p>
 <button class="btn pri wide" data-act="publish"><span class="bt2">${ic('lock','s')} Familiendatei erstellen<small>verschlüsselt, ohne private Einträge → „familie.json“ und neue Medienpakete zu GitHub hochladen</small></span></button>
 <button class="btn wide" data-act="backup"><span class="bt2">${ic('dl','s')} Sicherung speichern<small>alles inkl. Privatem, unverschlüsselt – nur für dich</small></span></button>
 <button class="btn wide" data-act="gedcom"><span class="bt2">${ic('dl','s')} GEDCOM exportieren<small>für Gramps, MyHeritage, Ancestry, webtrees … (ohne Fotos)</small></span></button>
 <p class="muted" style="font-size:.92rem">Hochladen: GitHub → Repository → „Add file“ → „Upload files“ → alle Dateien aus der Liste nach „Familiendatei erstellen“ hineinziehen (<code>familie.json</code> und ggf. <code>medien-….bin</code>) → „Commit“. Fehlt ein Medienpaket bei GitHub, wird es beim nächsten Erstellen automatisch neu angeboten. Alle bekommen die neue Version beim nächsten Öffnen.</p></div></details>
 <section class="card"><h3>Familie</h3><div class="form"><label>Titel<input data-meta="titel" value="${esc(m.titel||'')}"></label><label>Untertitel<input data-meta="untertitel" value="${esc(m.untertitel||'')}" placeholder="z. B. Westfalen, seit 1771"></label>
 <label>Ausgangsperson für die Nummern<select data-meta="proband">${personOpts(m.proband)}</select><small>Eines der Geschwister – alle Geschwister bekommen 1a, 1b, 1c …</small></label>
 <label>Geschichte zum Wappen<select data-meta="wappenStory"><option value="">–</option>${D.geschichten.map(g=>`<option value="${g.id}" ${g.id===m.wappenStory?'selected':''}>${esc(g.titel)}</option>`).join('')}</select></label>
 <button class="btn wide" data-act="wappen">${ic('shield','s')} Wappen ${m.wappen?'ändern':'hinzufügen'}</button></div></section>
 <section class="card"><h3>Anzeige</h3><div class="stack"><div class="opt" style="margin:4px 0"><h4>Design</h4>${seg('theme',[['light','Hell'],['dark','Dunkel']])}</div><div class="opt" style="margin:4px 0"><h4>Startseite</h4>${seg('start',[['start','Übersicht'],['baum','Stammbaum']])}</div>
 <label class="sw"><span>Ausgeblendete zeigen</span><input type="checkbox" data-tg="hidden" ${S.hidden?'checked':''}></label></div></section>
 <details class="card"><summary>Wie sicher ist das?</summary><div><ul class="use">
 <li>Die App selbst (Programmcode) ist öffentlich, enthält aber keine Familiendaten.</li>
 <li>Die Familiendatei liegt zwar öffentlich herunterladbar auf GitHub, ist aber mit AES-256 verschlüsselt. Ohne Passwort ist sie unlesbar – auch für GitHub.</li>
 <li>Die Sicherheit hängt am Passwort: kein „12345678“, sondern 4–5 zufällige Wörter, z. B. <em>Tanne Kompass Rübe Laterne</em>.</li>
 <li>Auf jedem Gerät liegen die Daten nach dem Öffnen unverschlüsselt im App-Speicher. Wer das entsperrte Gerät hat, sieht sie.</li>
 <li>Private Einträge (${ic('lock','s')}) verlassen das eigene Gerät nie – außer in der Sicherung.</li>
 <li>Wird das Passwort weitergegeben: neues Passwort wählen und neu hochladen. Alte Versionen bleiben in der GitHub-Historie mit dem alten Passwort lesbar.</li></ul>
 <button class="btn wide ghost" data-act="forgetPw">Gespeichertes Passwort auf diesem Gerät löschen</button></div></details>
 <details class="card"><summary>Offline & Speicher</summary><div><p class="muted" id="mem">…</p><p class="muted">Am iPad die App über Safari → Teilen → „Zum Home-Bildschirm“ installieren, sonst kann Safari die Daten nach Wochen ohne Nutzung löschen.</p></div></details>
 <details class="card"><summary>Neu beginnen</summary><div class="stack"><button class="btn wide" data-act="reset" data-k="leer">Leere Familie anlegen</button><button class="btn wide" data-act="reset" data-k="demo">Beispieldaten laden</button><small>Beides ersetzt die Daten auf diesem Gerät.</small></div></details>
 <details class="card"><summary>Dateiformat</summary><div class="muted" style="font-size:.92rem"><p>JSON mit <code>meta</code>, <code>personen</code> (Eltern und Partner als id), <code>geschichten</code> (<code>bilder</code> = Titelbilder, <code>anhang</code> = Fotos, Videos, Audio, Links) und <code>media</code>. Die ids (n12, g4, m7) bleiben fest; die Nummern 1.2, 2.3 werden berechnet und können sich verschieben, wenn jemand nachgetragen wird.</p><p>Änderungen tragen <code>_mod</code>, gelöschte ids stehen in <code>geloescht</code>. Im Text verlinken: <code>[[n4|Heinrich]]</code>, Geschichten: <code>[[g4|Taufe]]</code>.</p><p>Kartengrundlage: Natural Earth (gemeinfrei), Bundesländergrenzen: DIVA-GIS.</p></div></details>`;
 if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(async e=>{const p=navigator.storage.persisted?await navigator.storage.persisted():false;$('#mem')&&($('#mem').textContent=`Belegt: ${(e.usage/1e6).toFixed(1)} MB. Dauerhaft gespeichert: ${p?'ja':'nicht bestätigt'}.`)});
 $$('[data-meta]').forEach(i=>i.addEventListener('change',async()=>{D.meta[i.dataset.meta]=i.value||null;D.meta._mod='geändert';await saveD();index();toast('Gespeichert')}));
 $$('[data-tg]').forEach(i=>i.addEventListener('change',()=>{S[i.dataset.tg]=i.checked;saveS()}))};
ACT.set=({k,v})=>{S[k]=v;saveS();applyTheme();VIEWS.info()};
const applyTheme=()=>{document.documentElement.dataset.theme=S.theme;$('meta[name=theme-color]').content=S.theme==='dark'?'#161F19':'#F2F5EE'};
ACT.forgetPw=async()=>{await DB.del('kv','pw');toast('Passwort gelöscht')};

/* ---------- Verschlüsselung, Dateien ---------- */
const b64=buf=>{const b=new Uint8Array(buf);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s)};
const unb64=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u};
async function keyFrom(pw,salt,iter){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function encrypt(obj,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),iter=600000,key=await keyFrom(pw,salt,iter);
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(obj)));return{format:'stammbaum-verschluesselt',v:1,iter,salt:b64(salt),iv:b64(iv),data:b64(ct)}}
/* Medienpakete: Fotos/Audio getrennt von familie.json, binär verschlüsselt (STB1 | Salt 16 | IV 12 | Daten) */
async function encryptBin(obj,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await keyFrom(pw,salt,600000);
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(obj))));const u=new Uint8Array(32+ct.length);u.set([83,84,66,49]);u.set(salt,4);u.set(iv,20);u.set(ct,32);return new Blob([u],{type:'application/octet-stream'})}
async function decryptBin(u,pw){if(String.fromCharCode(...u.subarray(0,4))!=='STB1')throw new Error('Format');const key=await keyFrom(pw,u.subarray(4,20),600000);
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(20,32)},key,u.subarray(32))))}
const PACKMAX=18e6;/* < 25 MB Browser-Upload-Grenze von GitHub */
/* lädt fehlende Medien aus den Paketen; gibt die Namen nicht erreichbarer Pakete zurück (Familie öffnet trotzdem) */
async function packMedia(data,pw){const miss=[];if(!data.pakete)return miss;const need=usedMedia(data.personen||[],data.geschichten||[],data.meta),m=data.media||{};
 for(const id of need)if(!m[id]&&MEDIA.has(id))m[id]=MEDIA.get(id);
 for(const pk of data.pakete){if(!pk.ids.some(id=>need.has(id)&&!m[id]))continue;toast('Lade Medien …');
  try{const r=await fetch(pk.name,{cache:'no-cache'});if(!r.ok)throw 0;const obj=await decryptBin(new Uint8Array(await r.arrayBuffer()),pw);
   for(const id of pk.ids)if(need.has(id)&&!m[id]&&obj[id])m[id]=obj[id]}catch(e){miss.push(pk.name)}}
 data.media=m;await DB.put('kv','pakete',data.pakete);return miss}
const missMsg=miss=>`Fotos/Audios fehlen noch – bei GitHub fehlt: ${miss.join(', ')}`;
async function decrypt(o,pw){const key=await keyFrom(pw,unb64(o.salt),o.iter);const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},key,unb64(o.data));return JSON.parse(new TextDecoder().decode(pt))}
const slug=s=>String(s||'familie').toLowerCase().replace(/[äöüß]/g,c=>({ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c])).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const today=()=>new Date().toISOString().slice(0,10);
const strip=r=>{const c={...r};delete c._mod;return c};
async function mediaOut(ids){const out={};for(const k of ids){const v=MEDIA.get(k);if(!v)continue;out[k]=v.blob?{src:await blobToURL(v.blob),mime:v.mime,name:v.name,caption:v.caption||''}:{src:v.src,caption:v.caption||'',...(v.mime?{mime:v.mime}:{})}}return out}
const usedMedia=(ps,gs,meta)=>new Set([meta&&meta.wappen,...ps.flatMap(p=>[...(p.fotos||[]),...(p.anhang||[]).map(a=>a.m)]),...gs.flatMap(g=>[...(g.bilder||[]),...(g.anhang||[]).map(a=>a.m)])].filter(Boolean));
async function buildFile(family){const ps=D.personen.filter(p=>!(family&&p.privat)),ids=new Set(ps.map(p=>p.id));
 const clean=p=>({...(family?strip(p):p),vater:ids.has(p.vater)?p.vater:null,mutter:ids.has(p.mutter)?p.mutter:null,partner:(p.partner||[]).filter(x=>ids.has(x))});
 const gs=D.geschichten.filter(g=>!(family&&g.privat)).map(g=>({...(family?strip(g):g),personen:(g.personen||[]).filter(x=>ids.has(x))}));
 const meta={...D.meta};delete meta.demo;delete meta._mod;if(!ids.has(meta.proband))meta.proband=(ps[0]||{}).id;
 return{format:'stammbaum',v:4,erstellt:today(),meta,personen:ps.map(clean),geschichten:gs,fakten:D.fakten.map(f=>family?strip(f):f),orte:D.orte.map(o=>family?strip(o):o),geloescht:family?[]:D.geloescht,media:await mediaOut(usedMedia(ps,gs,meta))}}
async function saveFile(name,text,share){const blob=text instanceof Blob?text:new Blob([text],{type:'application/json'});
 if(share&&navigator.canShare){const file=new File([blob],name,{type:blob.type});if(navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return true}catch(e){if(e.name==='AbortError')return false}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000);return true}
async function saveFiles(list,share){if(list.length===1)return saveFile(list[0][0],list[0][1],share);
 if(share&&navigator.canShare){const files=list.map(([n,b])=>new File([b],n,{type:b.type}));if(navigator.canShare({files})){try{await navigator.share({files});return true}catch(e){if(e.name==='AbortError')return false}}}
 for(const[n,b]of list){await saveFile(n,b,false);await new Promise(r=>setTimeout(r,700))}return true}
function uploadSheet(files,big){const mb=b=>(b.size/1e6).toFixed(1).replace('.',',')+' MB';
 const s=sheet(`<div class="shead"><h3>${ic('lock','s')} Dateien für GitHub</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <p class="muted" style="margin-top:0">Jede Datei einzeln speichern (antippen), dann alle zusammen bei GitHub → „Add file“ → „Upload files“ hineinziehen → „Commit“.</p>
 ${files.map(([n,b],i)=>`<button class="btn wide" data-f="${i}"><span class="bt2">${ic('dl','s')} ${esc(n)}<small>${mb(b)}${n===REMOTE?' – Familiendaten (Text)':' – Fotos/Audios'}</small></span></button>`).join('')}
 ${big.length?`<p class="muted" style="color:var(--bad)">Größer als 24 MB: ${esc(big.join(', '))} – GitHub nimmt das im Browser nicht an. Großes Video kürzen und neu erstellen.</p>`:''}
 ${files.length>1&&navigator.canShare?`<button class="btn ghost wide" data-f="all">Alle teilen (Handy)</button>`:''}`);
 s.addEventListener('click',async ev=>{const f=ev.target.closest('[data-f]');if(!f)return;
  if(f.dataset.f==='all'){await saveFiles(files,true);return}const[n,b]=files[+f.dataset.f];if(await saveFile(n,b,false)){f.classList.add('done');f.querySelector('small').textContent='✓ gespeichert'}})}
ACT.backup=async()=>{toast('Sicherung wird erstellt …');saveFile(`${slug(D.meta.titel)}-sicherung-${today()}.json`,JSON.stringify(await buildFile(false)),false)};
ACT.publish=async()=>{const stored=await DB.get('kv','pw');
 const r=await ask({title:'Familiendatei erstellen',text:'Verschlüsselt mit diesem Passwort. Die Familie braucht es einmal pro Gerät. Private Einträge bleiben draußen.',fields:stored?[{name:'a',label:'Passwort',type:'password',value:stored}]:[{name:'a',label:'Passwort (4–5 Wörter)',type:'password'},{name:'b',label:'Wiederholen',type:'password'}],ok:'Erstellen'});
 if(!r)return;if(r.a.length<10)return toast('Bitte ein längeres Passwort (mind. 10 Zeichen)');if(!stored&&r.a!==r.b)return toast('Passwörter stimmen nicht überein');
 toast('Verschlüssele …');const stand=new Date().toISOString();const f=await buildFile(true);f.meta.stand=stand;
 /* nur neue Medien kommen in ein neues Paket; vorhandene Pakete bleiben bei GitHub */
 let reg=(await DB.get('kv','pakete'))||[];
 if(reg.length&&location.protocol.startsWith('http')){toast('Prüfe Medienpakete bei GitHub …');const ok=[];/* fehlt ein Paket online, wird es neu erstellt */
  for(const pk of reg){let keep=true;try{const x=await fetch(pk.name,{method:'HEAD',cache:'no-store'});if(x.status===404)keep=false}catch(e){}if(keep)ok.push(pk)}reg=ok}
 const known=new Set(reg.flatMap(p=>p.ids)),neu=Object.keys(f.media).filter(id=>!known.has(id));
 const chunks=[];let cur=null;for(const id of neu){const sz=(f.media[id].src||'').length;if(!cur||cur.sz+sz>PACKMAX)chunks.push(cur={ids:[],sz:0});cur.ids.push(id);cur.sz+=sz}
 let nr=reg.reduce((a,p)=>Math.max(a,+(p.name.match(/\d+/)||[0])[0]),0);const out=[];
 for(const c of chunks){const name=`medien-${String(++nr).padStart(3,'0')}.bin`,obj={};c.ids.forEach(id=>obj[id]=f.media[id]);const b=await encryptBin(obj,r.a);out.push([name,b]);reg.push({name,ids:c.ids})}
 f.pakete=reg;f.media={};const enc=await encrypt(f,r.a);
 const files=[[REMOTE,new Blob([JSON.stringify({format:enc.format,stand,...enc})],{type:'application/json'})],...out];
 const big=files.filter(([,b])=>b.size>24e6).map(([n])=>n);
 await DB.put('kv','pakete',reg);uploadSheet(files,big);
 await DB.put('kv','pw',r.a);D.personen.forEach(p=>delete p._mod);D.geschichten.forEach(g=>delete g._mod);D.fakten.forEach(f=>delete f._mod);D.orte.forEach(o=>delete o._mod);delete D.meta._mod;D.geloescht=[];D.meta.stand=stand;delete D.meta.demo;await saveD();index();rerender();
 };
ACT.expMod=async()=>{const ps=D.personen.filter(p=>p._mod),gs=D.geschichten.filter(g=>g._mod),fs=D.fakten.filter(f=>f._mod),os=D.orte.filter(x=>x._mod);
 const o={format:'stammbaum-aenderungen',v:4,erstellt:today(),familie:D.meta.titel,basis:D.meta.stand||null,personen:ps,geschichten:gs,fakten:fs,orte:os,geloescht:D.geloescht};
 const txt=JSON.stringify(o,null,1);const mids=usedMedia(ps,gs,null);
 const s=sheet(`<div class="shead"><h3>Meine Änderungen</h3><button class="ib" data-act="close">${ic('close')}</button></div><p class="muted">${ps.length} Personen, ${gs.length} Geschichten, ${fs.length} Einträge, ${o.geloescht.length} gelöscht${mids.size?`, ${mids.size} Fotos/Aufnahmen`:''}.</p>
 <div class="stack"><button class="btn pri wide" data-f="file">${ic('share','s')} Als Datei senden</button><button class="btn wide" data-f="copy">Nur Text kopieren (ohne Fotos)</button></div>
 <details style="margin-top:12px"><summary class="muted">Inhalt ansehen</summary><textarea class="cx" readonly>${esc(txt)}</textarea></details>`);
 s.addEventListener('click',async e=>{const f=e.target.closest('[data-f]')?.dataset.f;if(f==='copy'){try{await navigator.clipboard.writeText(txt);toast('Kopiert')}catch(_){toast('Kopieren nicht möglich')}}
  if(f==='file'){toast('Datei wird erstellt …');saveFile(`${slug(D.meta.titel)}-aenderungen-${today()}.json`,JSON.stringify({...o,media:await mediaOut(mids)}),true)}})};
function remap(oldId,newId,recs){const re=new RegExp('\\[\\['+oldId+'(?=[|\\]])','g');for(const r of recs){if(r.vater===oldId)r.vater=newId;if(r.mutter===oldId)r.mutter=newId;if(r.partner)r.partner=r.partner.map(x=>x===oldId?newId:x);if(r.personen)r.personen=r.personen.map(x=>x===oldId?newId:x);if(r.text)r.text=r.text.replace(re,'[['+newId);if(r.notiz)r.notiz=r.notiz.replace(re,'[['+newId)}}
function upsertAll(ps,gs,fs,dels,os=[]){/* fügt Datensätze ein; neue ids, die schon anders belegt sind, bekommen eine freie id */
 const all=[...ps,...gs,...fs];
 for(const[list,pre,src]of[[D.personen,'n',ps],[D.geschichten,'g',gs],[D.fakten,'f',fs],[D.orte,'o',os]])for(const r of src){const i=list.findIndex(x=>x.id===r.id);
  if(i>=0&&r._mod==='neu'&&JSON.stringify(strip(list[i]))!==JSON.stringify(strip(r))){const nid=nextId(pre,[...list.map(x=>x.id),...src.map(x=>x.id)]);const old=r.id;r.id=nid;remap(old,nid,all);list.push(r)}
  else if(i>=0)list[i]=r;else list.push(r)}
 const del=new Set(dels||[]);D.personen=D.personen.filter(p=>!del.has(p.id));D.geschichten=D.geschichten.filter(g=>!del.has(g.id));D.fakten=D.fakten.filter(f=>!del.has(f.id));D.orte=D.orte.filter(x=>!del.has(x.id));return del}
ACT.imp=async()=>{const[f]=await pickFiles('.json,application/json');if(!f)return;let o;try{o=JSON.parse(await f.text())}catch(e){return toast('Keine gültige Datei')}
 if(o.format==='stammbaum-verschluesselt'){const stored=await DB.get('kv','pw');let data=null;if(stored)try{data=await decrypt(o,stored)}catch(e){}
  if(!data){const r=await ask({title:'Passwort',fields:[{name:'pw',label:'Passwort der Familiendatei',type:'password'}],ok:'Öffnen'});if(!r)return;try{data=await decrypt(o,r.pw);await DB.put('kv','pw',r.pw)}catch(e){return toast('Passwort falsch oder Datei beschädigt')}}
  try{const miss=await packMedia(data,await DB.get('kv','pw'));if(miss.length)toast(missMsg(miss),8000)}catch(e){}
  data.meta=data.meta||{};data.meta.stand=o.stand||data.meta.stand;o=data}
 if(o.format==='stammbaum-aenderungen')return mergeChanges(o);
 if(o.format!=='stammbaum'||!Array.isArray(o.personen))return toast('Unbekanntes Dateiformat');
 const mc=modCount();if(!await ask({title:'Datei laden?',text:`${o.personen.length} Personen und ${(o.geschichten||[]).length} Geschichten ersetzen die Daten auf diesem Gerät.${mc&&!D.meta.demo?` Deine ${mc} eigenen Änderungen bleiben erhalten.`:''}`,ok:'Laden'}))return;
 await applyFull(o);toast('Geladen');history.replaceState(null,'','#start');route()};
async function mergeChanges(o){if(!await ask({title:'Änderungen übernehmen?',text:`${(o.personen||[]).length} Personen, ${(o.geschichten||[]).length} Geschichten, ${(o.fakten||[]).length} Einträge, ${(o.geloescht||[]).length} gelöscht.`,ok:'Übernehmen'}))return;
 for(const[k,v]of Object.entries(o.media||{}))if(!MEDIA.has(k))await putMedia(k,v);else if(MEDIA.get(k).src!==v.src){const nk=nextId('m',MEDIA.keys());await putMedia(nk,v);for(const r of[...(o.personen||[]),...(o.geschichten||[])]){if(r.fotos)r.fotos=r.fotos.map(x=>x===k?nk:x);if(r.bilder)r.bilder=r.bilder.map(x=>x===k?nk:x);(r.anhang||[]).forEach(a=>{if(a.m===k)a.m=nk})}}
 for(const r of[...(o.personen||[]),...(o.geschichten||[]),...(o.fakten||[]),...(o.orte||[])])if(!r._mod)r._mod='geändert';
 const del=upsertAll(o.personen||[],o.geschichten||[],o.fakten||[],o.geloescht,o.orte||[]);D.geloescht=[...new Set([...D.geloescht,...del])];await saveD();index();toast('Übernommen');route()}
async function loadDataset(o){D={meta:{...o.meta},personen:o.personen||[],geschichten:o.geschichten||[],fakten:o.fakten||[],orte:o.orte||[],geloescht:o.geloescht||[]};
 const nmed=o.media||{};for(const k of[...MEDIA.keys()])if(!(k in nmed)){MEDIA.delete(k);if(URLC.has(k)){URL.revokeObjectURL(URLC.get(k));URLC.delete(k)}try{await DB.del('media',k)}catch(e){}}
 for(const[k,v]of Object.entries(nmed))if(MEDIA.get(k)!==v)await putMedia(k,v);
 FOCUS={mode:'all'};for(const k in VSTATE)delete VSTATE[k];await saveD();index()}
async function applyFull(o){const demo=D.meta.demo;const kp=demo?[]:D.personen.filter(p=>p._mod),kg=demo?[]:D.geschichten.filter(g=>g._mod),kf=demo?[]:D.fakten.filter(f=>f._mod),ko=demo?[]:D.orte.filter(x=>x._mod),kd=demo?[]:D.geloescht.slice();
 const km=new Map();for(const id of usedMedia(kp,kg,null))if(MEDIA.has(id))km.set(id,MEDIA.get(id));
 await loadDataset(o);
 const ps=[],gs=[],fs=[],os=[];for(const[src,list,out]of[[kp,D.personen,ps],[kg,D.geschichten,gs],[kf,D.fakten,fs],[ko,D.orte,os]])for(const r of src){const x=list.find(y=>y.id===r.id);if(!(x&&JSON.stringify(strip(x))===JSON.stringify(strip(r))))out.push(r)}
 for(const[k,v]of km)if(!MEDIA.has(k))await putMedia(k,v);
 const del=upsertAll(ps,gs,fs,kd.filter(id=>[...D.personen,...D.geschichten,...D.fakten,...D.orte].some(x=>x.id===id)),os);D.geloescht=[...del];await saveD();index()}
async function remoteCheck(manual){if(!location.protocol.startsWith('http')){if(manual)toast('Nur in der installierten Online-Version möglich');return}
 let o;try{const r=await fetch(REMOTE+'?t='+Date.now(),{cache:'no-store'});if(!r.ok){RSTAT='keine';if(manual)toast('Keine Online-Familiendatei gefunden');return}o=await r.json()}catch(e){if(manual)toast('Keine Verbindung');return}
 if(o.format!=='stammbaum-verschluesselt')return;RSTAT={stand:o.stand};
 if(D.meta.stand&&o.stand&&o.stand<=D.meta.stand){/* aktuell – fehlen nur Medien (z. B. nach Umstellung auf Medienpakete), werden sie still nachgeladen */
  const miss=[...usedMedia(D.personen,D.geschichten,D.meta)].filter(id=>!MEDIA.has(id)),pw0=await DB.get('kv','pw');
  if(miss.length&&pw0)try{const dd=await decrypt(o,pw0);if(dd.pakete){dd.media={};await packMedia(dd,pw0);let n=0;for(const id of miss)if(dd.media[id]){await putMedia(id,dd.media[id]);n++}if(n){toast('Medien nachgeladen');route()}}}catch(e){}
  if(manual)toast('Alles aktuell');return}
 let pw=await DB.get('kv','pw'),data=null;if(pw)try{data=await decrypt(o,pw)}catch(e){}
 while(!data){const r=await ask({title:D.meta.stand?'Neue Familiendaten':'Familiendaten öffnen',text:'Bitte das Familien-Passwort eingeben. Es wird auf diesem Gerät gespeichert – danach kommen neue Versionen automatisch.',fields:[{name:'pw',label:'Passwort',type:'password'}],ok:'Öffnen'});
  if(!r)return;try{data=await decrypt(o,r.pw);pw=r.pw;await DB.put('kv','pw',pw)}catch(e){toast('Passwort stimmt nicht')}}
 let miss=[];try{miss=await packMedia(data,pw)}catch(e){}
 data.meta.stand=o.stand;await applyFull(data);toast(miss.length?missMsg(miss):'Familiendaten aktualisiert',miss.length?8000:undefined);route()}
ACT.remote=()=>remoteCheck(true);
ACT.reset=async({k})=>{if(!await ask({title:k==='demo'?'Beispieldaten laden?':'Leere Familie anlegen?',text:'Die Daten auf diesem Gerät werden ersetzt.',ok:'Ersetzen',danger:true}))return;
 if(k==='demo')await loadDataset(await beispielDaten());
 else{await loadDataset({meta:{titel:'Unsere Familie',untertitel:'',proband:'n1'},personen:[{id:'n1',vorname:'Ich',nachname:'',geschlecht:'?',partner:[],anekdoten:[],fotos:[],_mod:'neu'}],geschichten:[],media:{}});history.replaceState(null,'','#start');route();personForm('n1');return}
 history.replaceState(null,'','#start');route()};

/* ---------- GEDCOM 5.5.1 ---------- */
function gedDate(s){if(!s)return'';const M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];s=String(s).trim();
 const pre=/^(ca\.?|um|~)\s*/i.test(s)?'ABT ':/^vor\s/i.test(s)?'BEF ':/^nach\s/i.test(s)?'AFT ':'';
 let m=s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);if(m)return pre+`${+m[1]} ${M[+m[2]-1]} ${m[3]}`;m=s.match(/(\d{1,2})\.(\d{4})/);if(m)return pre+`${M[+m[1]-1]} ${m[2]}`;const y=yr(s);return y?pre+y:''}
function gedText(lvl,tag,text){const out=[];String(text).split('\n').forEach((line,i)=>{const ch=line.match(/.{1,200}/g)||[''];ch.forEach((c,j)=>out.push(i===0&&j===0?`${lvl} ${tag} ${c}`.trimEnd():`${lvl+1} ${j===0?'CONT':'CONC'} ${c}`.trimEnd()))});return out}
function buildGedcom(withPriv){const ps=D.personen.filter(p=>withPriv||!p.privat),ids=new Set(ps.map(p=>p.id));const I=new Map(ps.map((p,i)=>[p.id,`@I${i+1}@`]));
 const fams=[];const findF=(a,b)=>fams.find(f=>(f.a===a&&f.b===b)||(f.a===b&&f.b===a));
 for(const p of ps){const v=ids.has(p.vater)?p.vater:null,m=ids.has(p.mutter)?p.mutter:null;if(!v&&!m)continue;let f=findF(v,m);if(!f){f={a:v,b:m,kids:[]};fams.push(f)}f.kids.push(p.id)}
 for(const p of ps)for(const q of p.partner||[])if(ids.has(q)&&!findF(p.id,q)){const w=p.geschlecht==='w';fams.push({a:w?q:p.id,b:w?p.id:q,kids:[]})}
 fams.forEach((f,i)=>f.ref=`@F${i+1}@`);
 const gs=D.geschichten.filter(g=>(withPriv||!g.privat));const N=new Map(gs.map((g,i)=>[g.id,`@N${i+1}@`]));
 const L=['0 HEAD','1 SOUR FAMILIEN_STAMMBAUM','2 NAME Familien-Stammbaum (Web-App)',`1 DATE ${gedDate(new Date().toLocaleDateString('de-DE'))}`,'1 GEDC','2 VERS 5.5.1','2 FORM LINEAGE-LINKED','1 CHAR UTF-8','1 LANG German'];
 for(const p of ps){L.push(`0 ${I.get(p.id)} INDI`,`1 NAME ${p.vorname||''} /${p.nachname||''}/`.replace(/\s+/g,' '));if(p.vorname)L.push(`2 GIVN ${p.vorname}`);if(p.nachname)L.push(`2 SURN ${p.nachname}`);
  if(p.geburtsname)L.push(`1 NAME ${p.vorname||''} /${p.geburtsname}/`,'2 TYPE birth');
  L.push(`1 SEX ${{m:'M',w:'F'}[p.geschlecht]||'U'}`);
  if(p.geb||p.gebOrt){L.push('1 BIRT');if(gedDate(p.geb))L.push(`2 DATE ${gedDate(p.geb)}`);if(p.gebOrt)L.push(`2 PLAC ${p.gebOrt}`)}
  if(p.tod||p.todOrt){L.push('1 DEAT');if(gedDate(p.tod))L.push(`2 DATE ${gedDate(p.tod)}`);if(p.todOrt)L.push(`2 PLAC ${p.todOrt}`)}else if(!p.lebend&&yr(p.geb)&&yr(p.geb)<CY-110)L.push('1 DEAT Y');
  if(p.beruf)p.beruf.split(/\s*;\s*/).filter(Boolean).forEach(b=>L.push(`1 OCCU ${b}`));
  const note=[plain(p.notiz),...(p.anekdoten||[]).map(a=>`Anekdote${a.von?` (erzählt von ${a.von})`:''}: ${a.text}`),p.quelle?`Quellen: ${p.quelle}`:''].filter(Boolean).join('\n');if(note)L.push(...gedText(1,'NOTE',note));
  if(NUM.has(p.id))L.push(`1 REFN ${NUM.get(p.id)}`);
  for(const f of fams){if(f.kids.includes(p.id))L.push(`1 FAMC ${f.ref}`);if(f.a===p.id||f.b===p.id)L.push(`1 FAMS ${f.ref}`)}
  for(const g of gs)if((g.personen||[]).includes(p.id))L.push(`1 NOTE ${N.get(g.id)}`)}
 for(const f of fams){L.push(`0 ${f.ref} FAM`);const A=P.get(f.a),B=P.get(f.b);
  const hw=[[f.a,A],[f.b,B]].filter(([id])=>id);hw.forEach(([id,x],i)=>L.push(`1 ${(x.geschlecht==='w'||(i===1&&x.geschlecht!=='m'))?'WIFE':'HUSB'} ${I.get(id)}`));
  f.kids.forEach(k=>L.push(`1 CHIL ${I.get(k)}`))}
 for(const g of gs)L.push(...gedText(0,`${N.get(g.id)} NOTE`,[g.titel,g.jahr,g.erzaehlt?`erzählt von ${g.erzaehlt}`:'',g.quelle?`Quelle: ${g.quelle}`:'','',plain(g.text).replace(/\s*\n\s*/g,'\n')].filter((x,i)=>x||i===4).join('\n')));
 L.push('0 TRLR');return L.join('\r\n')}
ACT.gedcom=async()=>{const r=await ask({title:'GEDCOM exportieren',text:'Standardformat für Genealogie-Programme. Fotos und Aufnahmen sind nicht enthalten, Geschichten als Notizen.',ok:'Ohne Privates'});if(!r)return;
 saveFile(`${slug(D.meta.titel)}-${today()}.ged`,buildGedcom(false),true)};

/* ---------- Heft ---------- */
ACT.heft=()=>{const s=sheet(`<div class="shead"><h3>Heft erstellen</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <p class="muted" style="margin:4px 0 8px">Öffnet die Druckansicht. Dort „Als PDF speichern“ wählen oder drucken.</p>
 <div class="opt">${[['fan','Fächer (Übersicht der Vorfahren)',1],['ahnen','Ahnenliste nach Generationen',1],['verw','Weitere Verwandte',1],['port','Porträts mit Anekdoten',1],['gesch','Geschichten',1],['priv','Private Einträge mitdrucken',0]].map(([k,l,on])=>`<label class="sw"><span>${l}</span><input type="checkbox" data-h="${k}" ${on?'checked':''}></label>`).join('')}
 <h4>Format</h4><div class="seg"><button class="on" data-hf="A4">A4</button><button data-hf="A5">A5 (Heftchen)</button></div></div>
 <button class="btn pri wide" data-f="go">${ic('book','s')} Druckansicht öffnen</button>`);
 let fmt='A4';s.addEventListener('click',e=>{const b=e.target.closest('[data-hf]');if(b){fmt=b.dataset.hf;$$('[data-hf]',s).forEach(x=>x.classList.toggle('on',x===b))}
  if(e.target.closest('[data-f="go"]')){const o={fmt};$$('[data-h]',s).forEach(i=>o[i.dataset.h]=i.checked);closeSheet();printHeft(o)}})};
function printHeft(o){const ok=p=>p&&vis(p.id)&&(o.priv||!p.privat);const m=D.meta;let h='';
 const row=p=>`<tr><td>${esc(NUM.get(p.id)||'')}</td><td><b>${esc(nm(p))}</b>${p.geburtsname?`<br><small>geb. ${esc(p.geburtsname)}</small>`:''}</td><td>${esc([p.geb,p.gebOrt].filter(Boolean).join(', '))}</td><td>${esc([p.tod,p.todOrt].filter(Boolean).join(', '))}</td><td>${esc(p.beruf||'')}</td></tr>`;
 const thead='<thead><tr><th>Nr.</th><th>Name</th><th>Geboren</th><th>Gestorben</th><th>Beruf</th></tr></thead>';
 h+=`<section class="pg title">${m.wappen&&MEDIA.has(m.wappen)?`<img src="${murl(m.wappen)}" alt="">`:''}<h1>${esc(m.titel||'Unsere Familie')}</h1>${m.untertitel?`<p>${esc(m.untertitel)}</p>`:''}<p class="st">Stand: ${new Date().toLocaleDateString('de-DE',{month:'long',year:'numeric'})}</p></section>`;
 if(o.fan){const G=Math.min(S.fanGen,7),R=fanR(G)+6;h+=`<section class="pg"><h2>Vorfahren im Überblick</h2><svg viewBox="${-R} ${-R} ${2*R} ${R+8}" class="pfan">${fanSVG(D.meta.proband,G)}</svg></section>`}
 if(o.ahnen){const by=new Map();for(const[id,k]of KEK){const p=P.get(id);if(!ok(p))continue;const g=gen(k);if(!by.has(g))by.set(g,[]);by.get(g).push([k,p])}
  const sib=[...SIBS].map(id=>P.get(id)).filter(ok).sort((a,b)=>numSort(a.id,b.id));
  h+=`<section class="pg"><h2>Ahnenliste</h2>`;
  if(sib.length)h+=`<h3>Geschwister</h3><table>${thead}<tbody>${sib.map(row).join('')}</tbody></table>`;
  for(const[g,list]of[...by].sort((a,b)=>a[0]-b[0])){if(g===1)continue;h+=`<h3>${g===2?'Eltern':g===3?'Großeltern':g===4?'Urgroßeltern':`${g-1}. Generation`}</h3><table>${thead}<tbody>${list.sort((a,b)=>a[0]-b[0]).map(([,p])=>row(p)).join('')}</tbody></table>`}
  h+='</section>'}
 if(o.verw){const rest=D.personen.filter(p=>ok(p)&&NUM.has(p.id)&&!KEK.has(p.id)&&!SIBS.has(p.id)).sort((a,b)=>numSort(a.id,b.id));
  if(rest.length)h+=`<section class="pg"><h2>Weitere Verwandte</h2><table><thead><tr><th>Nr.</th><th>Name</th><th>Beziehung</th><th>Lebensdaten</th></tr></thead><tbody>${rest.map(p=>`<tr><td>${esc(NUM.get(p.id))}</td><td><b>${esc(nm(p))}</b></td><td>${esc(relLabel(p.id))}</td><td>${esc(life(p))}</td></tr>`).join('')}</tbody></table></section>`}
 if(o.port){const ps=D.personen.filter(p=>ok(p)&&((p.anekdoten||[]).length||p.notiz||(p.fotos||[]).length)).sort((a,b)=>numSort(a.id,b.id));
  if(ps.length)h+=`<section class="pg"><h2>Porträts</h2>${ps.map(p=>{const f=(p.fotos||[]).find(x=>MEDIA.has(x)&&mkind(x)==='bild');return`<article class="por">${f?`<img src="${murl(f)}" alt="">`:''}<div><h3>${esc(nm(p))} <small>${esc(life(p))}</small></h3><p class="rel">${esc(relLabel(p.id))}</p>${md(p.notiz)}${(p.anekdoten||[]).map(a=>`<blockquote>„${esc(a.text)}“${a.von?` <small>– ${esc(a.von)}</small>`:''}</blockquote>`).join('')}</div></article>`}).join('')}</section>`}
 if(o.gesch){const gs=D.geschichten.filter(g=>visG(g)&&!g.entwurf&&(o.priv||!g.privat)).sort((a,b)=>(a.typ==='thema'?0:1)-(b.typ==='thema'?0:1)||(yr(a.jahr)||9999)-(yr(b.jahr)||9999));
  if(gs.length)h+=`<section class="pg"><h2>Geschichten</h2>${gs.map(g=>{const ti=titleImg(g),pics=(g.anhang||[]).filter(a=>a.typ==='bild'&&MEDIA.has(a.m));return`<article class="gs"><h3>${esc(g.titel)}</h3><p class="meta">${esc([TYP[g.typ]?TYP[g.typ][1]:'',g.jahr,g.erzaehlt&&'erzählt von '+g.erzaehlt,g.quelle&&'Quelle: '+g.quelle].filter(Boolean).join(', '))}</p>${ti?`<img class="ti ${ct(ti)}" src="${murl(ti)}" alt="">`:''}${md(g.text)}${pics.length?`<div class="pics">${pics.map(a=>`<img src="${murl(a.m)}" alt="">`).join('')}</div>`:''}</article>`}).join('')}</section>`}
 let pr=$('#print');if(!pr){pr=document.createElement('div');pr.id='print';document.body.appendChild(pr)}pr.innerHTML=h;
 let st=$('#pagesize');if(!st){st=document.createElement('style');st.id='pagesize';document.head.appendChild(st)}st.textContent=`@page{size:${o.fmt};margin:${o.fmt==='A5'?'12mm':'16mm'}}`;
 const th=document.documentElement.dataset.theme;document.documentElement.dataset.theme='light';document.body.classList.toggle('a5',o.fmt==='A5');
 const done=()=>{document.documentElement.dataset.theme=th;pr.innerHTML='';window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);
 setTimeout(()=>window.print(),300)}

/* ---------- Start ---------- */
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(a&&!a.disabled){if(a.tagName!=='IMG')e.preventDefault();const f=ACT[a.dataset.act];if(f)f({...a.dataset},a,e);return}
 const g=e.target.closest('[data-go]');if(g){e.preventDefault();if(location.hash===g.dataset.go)route();else location.hash=g.dataset.go}});
$('#back').addEventListener('click',()=>history.length>1?history.back():(location.hash='#start'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#ov').classList.contains('open'))return closeSheet();
 if(['INPUT','TEXTAREA','SELECT'].includes((e.target.tagName||''))||$('#ov').classList.contains('open')||!PZ||!['baum','zeit'].includes(CUR.r))return;
 if(e.key==='+'||e.key==='='){PZ.zoom(1.25);e.preventDefault()}else if(e.key==='-'){PZ.zoom(1/1.25);e.preventDefault()}else if(e.key==='0'){PZ.fit();e.preventDefault()}
 else{const st=e.shiftKey?240:90,d={ArrowLeft:[st,0],ArrowRight:[-st,0],ArrowUp:[0,st],ArrowDown:[0,-st]}[e.key];if(d){PZ.pan(...d);e.preventDefault()}}});
window.addEventListener('hashchange',route);
let rT,lw=innerWidth;window.addEventListener('resize',()=>{if(Math.abs(innerWidth-lw)<40)return;lw=innerWidth;clearTimeout(rT);rT=setTimeout(()=>{if(['baum','zeit'].includes(CUR.r)&&!$('#ov').classList.contains('open'))VIEWS[CUR.r]()},250)});
(async function init(){applyTheme();
 try{await DB.open();D=await DB.get('kv','dataset');for(const[k,v]of await DB.all('media'))MEDIA.set(k,v)}catch(e){DB.ok=false;toast('Kein dauerhafter Speicher verfügbar')}
 if(!D){const o=await beispielDaten();D={meta:{...o.meta},personen:o.personen,geschichten:o.geschichten,fakten:o.fakten||[],orte:o.orte||[],geloescht:[]};for(const[k,v]of Object.entries(o.media||{}))MEDIA.set(k,v);
  if(DB.ok){await saveD();for(const[k,v]of MEDIA)await DB.put('media',k,v)}}
 D.geloescht=D.geloescht||[];D.fakten=D.fakten||[];D.orte=D.orte||[];S.collapsed=S.collapsed||[];if(S.orient==='h'&&S.tview==='baum')S.tview='seitlich';delete S.orient;saveS();index();route();
 if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js',{scope:'./'}).catch(()=>{});
 remoteCheck(false)})();
