/* ---------- Links für Verwandte (Freigaben) ----------
 Jeder Link hat einen eigenen Schlüssel und ein eigenes Passwort und zeigt nur einen Ausschnitt.
 Regel (wird bei jedem Speichern neu angewendet, gilt also auch für später ergänzte Personen):
  1. Ankerperson (für wen der Link ist) und alle ihre Vorfahren
  2. alle Nachkommen dieser Personen (Geschwister, Cousins, … bis heute)
  3. Partner/innen davon – nur als Endpunkt: ohne deren Vorfahren und andere Kinder; Profil (Fotos, Notizen) nur auf Wunsch
  Ausgeblendete Personen („Linie ausblenden“) und alles, was nur über sie erreichbar ist, fehlen.
  Geschichten nur, wenn alle verlinkten Personen sichtbar sind. Privates ist ohnehin nie online.
 Dateien: data/freigaben/ID.enc (Auszug, AES-GCM mit Link-Schlüssel), Hülle in data/zugang.json → freigaben[ID].
 Der Link-Schlüssel steht in D.meta.freigaben (nur in der verschlüsselten Familiendatei, nie im Auszug). */
const FKEY='stammbaum.freigabe';
const FREI=(()=>{try{const u=new URL(location.href),f=u.searchParams.get('f');
 if(f&&/^[a-z0-9]{6,24}$/.test(f)){u.searchParams.delete('f');history.replaceState(null,'',u.pathname+u.search+u.hash);
  if(GH&&GH.token){setTimeout(()=>toast('Das ist ein Link für Verwandte – Vorschau unter „Links für Verwandte“',7000),800);return null}
  localStorage.setItem(FKEY,f)}
 return localStorage.getItem(FKEY)}catch(e){return null}})();

function freigabeSicht(personen,fg){const P2=new Map(personen.map(p=>[p.id,p])),aus=new Set(fg.aus||[]),kids=new Map();
 for(const p of personen)for(const x of[p.vater,p.mutter])if(x){if(!kids.has(x))kids.set(x,[]);kids.get(x).push(p.id)}
 const ok=id=>!!id&&P2.has(id)&&!aus.has(id),A=new Set(),B=new Set();
 const up=id=>{if(!ok(id)||A.has(id))return;A.add(id);const p=P2.get(id);up(p.vater);up(p.mutter)};(fg.anker||[]).forEach(up);
 const down=id=>{for(const c of kids.get(id)||[])if(ok(c)&&!A.has(c)&&!B.has(c)){B.add(c);down(c)}};[...A].forEach(down);
 const blut=new Set([...A,...B]),sicht=new Set(blut),nurPartner=new Set();
 if(fg.partner!==false)for(const id of blut)for(const s of P2.get(id).partner||[])if(ok(s)&&!blut.has(s)){sicht.add(s);nurPartner.add(s)}
 return{sicht,nurPartner,vorfahren:A}}
const ohneLinks=(t,ps,gs)=>typeof t!=='string'?t:t.replace(/\[\[([ng]\w+)(?:\|([^\]]*))?\]\]/g,(m,id,lab)=>(id[0]==='n'?ps:gs).has(id)?m:(lab||''));
/* Auszug aus der (schon ohne Privates gebauten) Familiendatei f */
function auszug(f,fg){const{sicht,nurPartner}=freigabeSicht(f.personen,fg);
 const gsicht=new Set(f.geschichten.filter(g=>(g.personen||[]).length?g.personen.every(x=>sicht.has(x)):!!fg.themen).map(g=>g.id));
 const L=t=>ohneLinks(t,sicht,gsicht);
 const personen=f.personen.filter(p=>sicht.has(p.id)).map(p=>{const q={...p,vater:sicht.has(p.vater)?p.vater:null,mutter:sicht.has(p.mutter)?p.mutter:null,partner:(p.partner||[]).filter(x=>sicht.has(x)),notiz:L(p.notiz),anekdoten:(p.anekdoten||[]).map(a=>({...a,text:L(a.text)}))};
  if(nurPartner.has(p.id)&&!fg.partnerProfil){q.fotos=[];q.anekdoten=[];q.anhang=[];q.notiz='';q.quelle=''}return q});
 const geschichten=f.geschichten.filter(g=>gsicht.has(g.id)).map(g=>({...g,text:L(g.text)}));
 const ws=f.meta.wappenStory,meta={titel:f.meta.titel,untertitel:f.meta.untertitel||'',proband:(fg.anker||[])[0],stand:f.meta.stand,freigabe:fg.name,
  ...(fg.wappen&&f.meta.wappen?{wappen:f.meta.wappen,wappenStory:gsicht.has(ws)?ws:null}:{})};
 const namen=new Set([...personen.flatMap(p=>[p.gebOrt,p.todOrt]),...geschichten.flatMap(g=>g.orte||[])].filter(Boolean).map(x=>String(x).trim().toLowerCase()));
 const orte=(f.orte||[]).filter(o=>namen.has(String(o.name||'').trim().toLowerCase()));
 const medien={};for(const id of usedMedia(personen,geschichten,meta))if(f.medien&&f.medien[id])medien[id]=f.medien[id];
 return{format:'stammbaum',v:4,erstellt:f.erstellt,meta,personen,geschichten,fakten:fg.fakten?(f.fakten||[]):[],orte,geloescht:[],media:{},medien}}

/* Verwaltung (Admin) */
const WORTE='Tanne Kompass Rübe Laterne Wolke Birne Anker Brücke Kessel Mühle Feder Garten Hafen Kerze Leiter Mantel Nebel Ofen Pflaume Quelle Rabe Sattel Spindel Taube Uhr Vogel Wiese Zirkel Eiche Fähre Glocke Hammer Igel Kiesel Linde Meise Nuss Orgel Pilz Rose Sonne Teich Ulme Wagen Ziege Apfel Bach Dachs Erle Fuchs Geige'.split(' ');
const passwortVorschlag=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>WORTE[n%WORTE.length]).join('-');
const fid=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>'abcdefghijkmnpqrstuvwxyz23456789'[n%32]).join('');
const freiUrl=fg=>location.origin+location.pathname.replace(/index\.html$/,'')+'?f='+fg.id;
const ohnePrivat=()=>D.personen.filter(p=>!p.privat);
const genWort=(d,g)=>d===1?word(g,'Vater','Mutter','Elternteil'):(d===2?'Groß':d===3?'Urgroß':`${d-2}× Urgroß`)+word(g,'vater','mutter','elternteil');
async function zugangAendern(fn,extra=[]){const z=dec8(await ghRaw('data/zugang.json'));await fn(z);await ghCommit([['data/zugang.json',enc8(z)],...extra],'Links für Verwandte geändert')}

ACT.freigaben=()=>{if(!isAdmin())return toast('Erst den Online-Speicher verbinden');const L=D.meta.freigaben||[];
 const s=sheet(`<div class="shead"><h3>${ic('share','s')} Links für Verwandte</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <p class="muted" style="margin-top:0">Jeder Link hat ein eigenes Passwort und zeigt nur einen Teil des Stammbaums. Was du später ergänzt, wird nach denselben Regeln automatisch mit angezeigt oder verborgen.</p>
 <div class="stack">${L.map((fg,i)=>{const a=P.get((fg.anker||[])[0]),n=freigabeSicht(ohnePrivat(),fg).sicht.size;
  return`<div class="frow"><div class="fm"><b>${esc(fg.name)}</b><small>für ${a?esc(nm(a)):'?'} · ${n} Personen</small></div><button class="btn" data-fa="teilen" data-i="${i}">${ic('share','s')} Link</button><button class="btn" data-fa="edit" data-i="${i}">${ic('edit','s')}</button></div>`}).join('')||'<p class="muted">Noch keine Links.</p>'}
 <button class="btn pri wide" data-fa="neu">${ic('plus','s')} Neuer Link</button></div>`);
 s.addEventListener('click',e=>{const b=e.target.closest('[data-fa]');if(!b)return;const fg=L[+b.dataset.i];
  if(b.dataset.fa==='neu')freigabeForm(null);if(b.dataset.fa==='edit')freigabeForm(fg);if(b.dataset.fa==='teilen')teilenSheet(fg,null)})};

function freigabeForm(alt){const fg=alt?JSON.parse(JSON.stringify(alt)):{name:'',anker:[],aus:[],partner:true,partnerProfil:false,wappen:false,themen:false,fakten:false};
 const s=sheet(`<div class="shead"><h3>${alt?'Link bearbeiten':'Neuer Link für Verwandte'}</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div><div class="form" id="ff"></div>
 <div class="btns">${alt?`<button class="btn ghost" data-fx="del" style="color:var(--bad);margin-right:auto">Löschen</button><button class="btn ghost" data-fx="pw">Neues Passwort</button>`:''}<button class="btn ghost" data-act="close">Abbrechen</button><button class="btn pri" data-fx="ok">${alt?'Speichern':'Link erstellen'}</button></div>`);
 const ff=$('#ff',s),ps=ohnePrivat();
 const draw=()=>{const a=(fg.anker||[])[0],{sicht,nurPartner}=a?freigabeSicht(ps,fg):{sicht:new Set(),nurPartner:new Set()};
  /* Vorfahren der Ankerperson (ohne Ausblendungen) für „Linie ausblenden“ */
  const vf=[];if(a){const seen=new Set(),walk=(id,d)=>{const p=P.get(id);if(!p||seen.has(id))return;seen.add(id);if(d)vf.push([id,d]);[p.vater,p.mutter].forEach(x=>x&&walk(x,d+1))};walk(a,0)}
  vf.sort((x,y)=>x[1]-y[1]);const aus=new Set(fg.aus||[]),weitere=[...aus].filter(id=>!vf.some(([v])=>v===id)&&P.has(id));
  const gs=a?auszug({personen:ps,geschichten:D.geschichten.filter(g=>!g.privat),meta:D.meta,orte:[],medien:null},fg).geschichten.length:0;
  ff.innerHTML=`<label>Name des Links<input name="name" value="${esc(fg.name)}" placeholder="z. B. Onkel Heinz"></label>
  <label>Für wen? (seine/ihre Sicht)<select name="anker">${personOpts(a)}</select><small>Sichtbar werden diese Person, ihre Vorfahren, alle deren Nachkommen und die Partner/innen.</small></label>
  ${vf.length?`<div class="fld"><span>Linien ausblenden</span><div class="lin">${vf.map(([id,d])=>{const p=P.get(id),weg=!sicht.has(id)&&!aus.has(id);
   return`<label class="chk${weg?' weg':''}"><input type="checkbox" data-aus="${id}" ${aus.has(id)?'checked':''} ${weg?'disabled':''}> <span>${esc(nm(p))}${p.geb?` (* ${esc(String(p.geb).slice(-4))})`:''} <small class="muted">· ${esc(genWort(d,p.geschlecht))} von ${esc(P.get(a).vorname||nm(P.get(a)))}</small></span></label>`}).join('')}</div><small>Ausgeblendet wird die Person mit allen ihren Vorfahren – auch später ergänzten.</small></div>`:''}
  <div class="fld"><span>Weitere Person samt Nachkommen ausblenden</span>${weitere.map(id=>`<button class="chip on" data-weg="${id}">${esc(nm(P.get(id)))} ×</button>`).join(' ')}
   <select name="plus"><option value="">+ Person wählen …</option>${[...sicht].filter(id=>id!==a&&!vf.some(([v])=>v===id)).map(id=>P.get(id)).sort(byName).map(p=>`<option value="${p.id}">${esc(nm(p))}</option>`).join('')}</select></div>
  <label class="sw"><span>Partner/innen zeigen<small class="muted" style="display:block;font-weight:400">ohne deren Eltern und Vorfahren</small></span><input type="checkbox" name="partner" ${fg.partner!==false?'checked':''}></label>
  ${fg.partner!==false?`<label class="sw"><span>… mit Fotos und Anekdoten</span><input type="checkbox" name="partnerProfil" ${fg.partnerProfil?'checked':''}></label>`:''}
  <label class="sw"><span>Wappen zeigen</span><input type="checkbox" name="wappen" ${fg.wappen?'checked':''}></label>
  <label class="sw"><span>Themen-Geschichten ohne Personen</span><input type="checkbox" name="themen" ${fg.themen?'checked':''}></label>
  <label class="sw"><span>„Wusstest du?“-Einträge</span><input type="checkbox" name="fakten" ${fg.fakten?'checked':''}></label>
  ${a?`<div class="vorschau"><b>Vorschau:</b> ${sicht.size} Personen${nurPartner.size?` (davon ${nurPartner.size} nur als Partner/in)`:''} · ${gs} Geschichten
  <details><summary class="muted">Namen ansehen</summary><p class="muted" style="font-size:.9rem">${[...sicht].map(id=>P.get(id)).sort(byName).map(p=>esc(nm(p))+(nurPartner.has(p.id)?' (Partner/in)':'')).join(', ')}</p></details></div>`:''}`};
 const lesen=()=>{const v=n=>$(`[name="${n}"]`,ff);fg.name=v('name').value.trim();const a=v('anker').value;if(a!==(fg.anker||[])[0]){fg.anker=a?[a]:[];fg.aus=[]}
  for(const k of['partner','partnerProfil','wappen','themen','fakten'])if(v(k))fg[k]=v(k).checked;
  const aus=new Set(fg.aus||[]);$$('[data-aus]',ff).forEach(c=>{if(c.checked)aus.add(c.dataset.aus);else aus.delete(c.dataset.aus)});
  if(v('plus')&&v('plus').value)aus.add(v('plus').value);fg.aus=[...aus]};
 draw();ff.addEventListener('change',()=>{lesen();draw()});
 s.addEventListener('click',async e=>{const w=e.target.closest('[data-weg]');if(w){e.preventDefault();lesen();fg.aus=fg.aus.filter(x=>x!==w.dataset.weg);draw();return}
  const x=e.target.closest('[data-fx]')?.dataset.fx;if(!x)return;lesen();
  if(x==='ok'){if(!fg.name)return toast('Bitte einen Namen eingeben');if(!(fg.anker||[]).length)return toast('Bitte wählen, für wen der Link ist');
   if(alt){Object.assign(alt,fg);D.meta._mod='geändert';closeSheet();await saveD();toast('Gespeichert – der Ausschnitt wird gleich aktualisiert');return}
   const pw=await neuesFreigabePasswort(fg.name);if(!pw)return;
   const id=fid(),k=rnd(32);try{status('Erstellt Link …');await zugangAendern(async z=>{z.freigaben={...(z.freigaben||{}),[id]:await wrapDek(k,pw)}})}catch(er){status('Nicht erstellt: '+er.message,'err');return}
   const neu={id,...fg,k:b64(k),erstellt:today()};D.meta.freigaben=[...(D.meta.freigaben||[]),neu];D.meta._mod='geändert';await saveD();clearTimeout(SY.plan);syncUp();teilenSheet(neu,pw)}
  if(x==='pw'){const pw=await neuesFreigabePasswort(alt.name);if(!pw)return;
   try{status('Speichert …');await zugangAendern(async z=>{z.freigaben={...(z.freigaben||{}),[alt.id]:await wrapDek(unb64(alt.k),pw)}});status('Passwort geändert ✓','ok');teilenSheet(alt,pw)}catch(er){status('Nicht geändert: '+er.message,'err')}}
  if(x==='del'){if(!await ask({title:`Link „${alt.name}“ löschen?`,text:'Der Link funktioniert danach nicht mehr; auf den Geräten wird der Ausschnitt beim nächsten Öffnen entfernt. Was schon angesehen wurde, lässt sich nicht zurückholen.',ok:'Löschen',danger:true}))return;
   try{status('Löscht …');await zugangAendern(async z=>{if(z.freigaben)delete z.freigaben[alt.id]},[[`data/freigaben/${alt.id}.enc`,null]])}catch(er){status('Nicht gelöscht: '+er.message,'err');return}
   D.meta.freigaben=(D.meta.freigaben||[]).filter(f=>f.id!==alt.id);D.meta._mod='geändert';await saveD();status('Link gelöscht ✓','ok')}})}
async function neuesFreigabePasswort(name){const v=passwortVorschlag();
 const r=await ask({title:'Passwort für „'+name+'“',text:'Nur für diesen Link. Vorschlag aus vier Wörtern – du kannst es ändern. Es wird nicht gespeichert; notiere es im Passwort-Manager.',fields:[{name:'pw',label:'Passwort',value:v}],ok:'Weiter'});
 if(!r)return null;if((r.pw||'').length<10){toast('Bitte mindestens 10 Zeichen');return null}return r.pw}
function teilenSheet(fg,pw){const url=freiUrl(fg);
 const s=sheet(`<div class="shead"><h3>${ic('share','s')} ${esc(fg.name)}</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <label class="fld"><span>Link</span><input readonly value="${esc(url)}"></label>
 ${pw?`<label class="fld"><span>Passwort</span><input readonly value="${esc(pw)}"></label><p class="muted">Passwort am besten getrennt weitergeben, z. B. am Telefon. Es wird hier nicht noch einmal angezeigt.</p>`:'<p class="muted">Das Passwort steht nicht in der App. Vergessen? Unter „Bearbeiten“ → „Neues Passwort“.</p>'}
 <div class="stack">${navigator.share?`<button class="btn pri wide" data-t="share">${ic('share','s')} Link teilen</button>`:''}<button class="btn wide" data-t="link">Link kopieren</button>${pw?'<button class="btn wide" data-t="pw">Passwort kopieren</button>':''}</div>`);
 s.addEventListener('click',async e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;
  if(t==='share'){try{await navigator.share({title:D.meta.titel||'Stammbaum',text:`Unser Stammbaum (${fg.name}) – das Passwort bekommst du von mir.`,url})}catch(_){}}
  const cp=async x=>{try{await navigator.clipboard.writeText(x);toast('Kopiert')}catch(_){toast('Kopieren nicht möglich')}};if(t==='link')cp(url);if(t==='pw')cp(pw)})}

/* Gerät mit Link: Ausschnitt verlassen */
ACT.freiVerlassen=async()=>{if(!await ask({title:'Zugang entfernen?',text:'Der Ausschnitt wird von diesem Gerät gelöscht. Mit Link und Passwort kannst du ihn jederzeit wieder öffnen.',ok:'Entfernen',danger:true}))return;
 localStorage.removeItem(FKEY);await DB.del('kv','dek');await DB.del('kv','medienIdx');await loadDataset(await beispielDaten());location.replace(location.pathname)};
function freiInfo(){return FREI?`<section class="card"><h3>${ic('share','s')} Ausschnitt${D.meta.freigabe?' „'+esc(D.meta.freigabe)+'“':''}</h3><p class="muted" style="margin-top:0">Du siehst einen Teil des Stammbaums, der für dich freigegeben wurde. Neues kommt automatisch beim Öffnen.</p><button class="btn wide ghost" data-act="freiVerlassen">Zugang auf diesem Gerät entfernen</button></section>`:''}
