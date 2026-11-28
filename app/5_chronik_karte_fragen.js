/* ---------- Zeit-Tab: Zeitleiste | Jahrestage | Karte ---------- */
const zTabs=()=>`<div class="seg ztabs">${[['zeit','time','Zeitleiste'],['tage','cal','Jahrestage'],['karte','pin','Karte']].map(([k,i,l])=>`<button class="${S.zview===k?'on':''}" data-act="zview" data-v="${k}">${ic(i,'s')}${l}</button>`).join('')}</div>`;
VIEWS.zeit=()=>({zeit:zeitleiste,tage:jahrestage,karte:karte}[S.zview]||zeitleiste)();
ACT.zview=({v})=>{S.zview=v;saveS();VIEWS.zeit();window.scrollTo(0,0)};

/* Jahrestage: nächste Geburts- und Todestage ab heute */
const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
function anniversaries(){const t=new Date(),t0=new Date(t.getFullYear(),t.getMonth(),t.getDate()),out=[];
 for(const p of D.personen){if(!vis(p.id))continue;for(const f of['geb','tod']){const m=String(p[f]||'').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);if(!m)continue;
  const d=+m[1],mo=+m[2],y=+m[3];let nx=new Date(t0.getFullYear(),mo-1,d);if(nx<t0)nx=new Date(t0.getFullYear()+1,mo-1,d);
  out.push({p,f,d,mo,y,nx,n:nx.getFullYear()-y,days:Math.round((nx-t0)/864e5)})}}
 return out.sort((a,b)=>a.days-b.days||a.y-b.y)}
const annText=a=>a.f==='geb'?(a.p.lebend?`wird ${a.n}`:`${a.n}. Geburtstag`):`${a.n}. Todestag`;
const round=n=>n%25===0||(n>=50&&n%10===0);
function jahrestage(){hdr('Jahrestage',infoBtn);const list=anniversaries();
 const today=list.filter(a=>a.days===0),rest=list.filter(a=>a.days>0);let cur=-1,h='';
 const row=a=>`<li><button class="prow" data-go="#person/${a.p.id}">${avatar(a.p,46)}<div class="pm"><b>${esc(nm(a.p))}</b><small>${a.d}. ${MON[a.mo-1]} · ${a.f==='geb'?'geboren':'gestorben'} ${a.y}</small></div><div class="pt"><span class="pill ${round(a.n)?'draft':''}">${a.f==='geb'?ic('cal','s'):ic('draft','s')}${annText(a)}</span></div></button></li>`;
 for(const a of rest){const k=a.nx.getFullYear()*12+a.mo;if(k!==cur){cur=k;h+=`</ul><h3 class="sec">${MON[a.mo-1]} ${a.nx.getFullYear()}</h3><ul class="plist">`}h+=row(a)}
 const missing=D.personen.filter(p=>vis(p.id)&&(p.geb||p.tod)&&!/^\d{1,2}\.\d{1,2}\.\d{4}/.test(p.geb||'')&&!/^\d{1,2}\.\d{1,2}\.\d{4}/.test(p.tod||'')).length;
 $('#main').innerHTML=`<div class="ztop">${zTabs()}</div>
 ${today.length?`<div class="today"><h3>${ic('cal','s')} Heute</h3><ul class="plist">${today.map(row).join('')}</ul></div>`:''}
 ${rest.length?`<ul class="plist">${h}</ul>`:`<p class="empty">Noch keine vollständigen Daten (Tag.Monat.Jahr) eingetragen.</p>`}
 ${missing?`<p class="muted" style="font-size:.9rem">${missing} Personen haben nur ein Jahr – sie erscheinen hier, sobald Tag und Monat bekannt sind.</p>`:''}
 <div class="stack" style="margin-top:16px"><button class="btn wide" data-act="ics" data-k="leb"><span class="bt2">${ic('dl','s')} Geburtstage in den Kalender<small>nur lebende Personen, jährlich wiederkehrend (.ics)</small></span></button><button class="btn wide ghost" data-act="ics" data-k="alle">Alle Jahrestage in den Kalender</button></div>`};
ACT.ics=({k})=>{const list=anniversaries().filter(a=>k==='alle'||(a.f==='geb'&&a.p.lebend&&!a.p.privat));if(!list.length)return toast('Keine passenden Daten');
 const z=n=>String(n).padStart(2,'0'),now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Familien-Stammbaum//DE','CALSCALE:GREGORIAN'];
 for(const a of list)L.push('BEGIN:VEVENT',`UID:${a.p.id}-${a.f}@familien-stammbaum`,`DTSTAMP:${now}`,`DTSTART;VALUE=DATE:${CY}${z(a.mo)}${z(a.d)}`,'RRULE:FREQ=YEARLY',`SUMMARY:${a.f==='geb'?'Geburtstag':'Todestag'} ${nm(a.p)} (${a.y})`,'TRANSP:TRANSPARENT','END:VEVENT');
 L.push('END:VCALENDAR');const blob=new Blob([L.join('\r\n')],{type:'text/calendar'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${slug(D.meta.titel)}-jahrestage.ics`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000);toast('Datei öffnen, um sie in den Kalender zu übernehmen')};

/* ---------- Orte & Karte ---------- */
const KM=600,projLL=(lat,lon)=>[(lon-10.4)*Math.cos(51.2*Math.PI/180)*KM,-(lat-51.2)*KM];
const normOrt=s=>String(s||'').trim().replace(/^(in|bei|nahe)\s+/i,'').toLowerCase();
const ortOf=name=>(D.orte||[]).find(o=>normOrt(o.name)===normOrt(name));
function placeIndex(){const m=new Map(),get=n=>{const k=normOrt(n);if(!m.has(k))m.set(k,{name:n.trim().replace(/^(in|bei|nahe)\s+/i,''),items:[],stories:[]});return m.get(k)};
 for(const p of D.personen){if(!vis(p.id))continue;for(const[f,w]of[['gebOrt','geboren'],['todOrt','gestorben']]){const n=(p[f]||'').trim();if(n)get(n).items.push({p,w})}}
 for(const g of D.geschichten){if(!visG(g))continue;for(const n of g.orte||[])if(n.trim())get(n).stories.push(g)}
 for(const o of D.orte||[])get(o.name);return m}
/* Karte: Weltumriss (Natural Earth, vereinfacht), Deutschland mit Bundesländern; Standardansicht Deutschland */
const DE=[[47.27,5.87],[55.06,15.04]];
function karte(){hdr('Karte',infoBtn);const idx=placeIndex(),on=[],off=[];
 for(const[k,e]of idx){const n=e.items.length+e.stories.length;if(!n)continue;const o=ortOf(e.name);if(o&&o.lat!=null){const[x,y]=projLL(o.lat,o.lon);on.push({e,x,y,n})}else off.push(e)}
 $('#main').innerHTML=stageHTML(`${zTabs()}<button class="fab" data-act="orte">${ic('pin','s')}Orte${off.length?` (${off.length} ohne Position)`:''}</button>`).replace('<div class="stage">','<div class="stage map">');
 $('#fbar').innerHTML=`<span class="lg p"></span>Personen <span class="lg s"></span>Geschichten`;
 const g=$('#cg'),svg=$('#cv');
 g.innerHTML=`<g transform="scale(${KM/100})"><path class="world" d="${MAPD.w}"/><path class="deland" d="${MAPD.d}"/><path class="st" d="${MAPD.i}"/><path class="deo" d="${MAPD.d}"/></g>`+
  on.sort((a,b)=>b.n-a.n).map(({e,x,y,n})=>{const t=e.items.length&&e.stories.length?'b':e.stories.length?'s':'p',r=(6+Math.sqrt(n)*3).toFixed(1);
   return`<g class="mk ${t}" data-ort="${esc(e.name)}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><g class="mki"><circle r="${r}"/><text x="${(+r+4).toFixed(1)}" y="5">${esc(e.name)}${n>1?` (${n})`:''}</text></g></g>`}).join('');
 PZ=panzoom(svg,g,tapNode,'karte',{max:14,onApply:st=>{if(st.s!==g._s){g._s=st.s;g.style.setProperty('--inv',(1/st.s).toFixed(4))}}});PZ.bounds();
 if(!PZ.restore()){const[a1,b1]=projLL(DE[0][0],DE[0][1]),[a2,b2]=projLL(DE[1][0],DE[1][1]),w=svg.clientWidth,h=svg.clientHeight;
  const sc=Math.min((w-60)/Math.abs(a2-a1),(h-150)/Math.abs(b2-b1));PZ.place((a1+a2)/2,(b1+b2)/2,sc,w/2,h/2+30)}}
function ortSheet(name){const e=placeIndex().get(normOrt(name))||{name,items:[],stories:[]},o=ortOf(name);
 const s=sheet(`<div class="shead"><h3>${ic('pin','s')} ${esc(e.name)}</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 ${e.items.length?`<div class="links" style="margin:8px 0 10px">${e.items.map(it=>`<button class="plk" data-go="#person/${it.p.id}">${avatar(it.p,32)}<span>${esc(nm(it.p))} <small>${it.w}</small></span></button>`).join('')}</div>`:''}
 ${e.stories.length?`<div class="links" style="margin:0 0 14px">${e.stories.map(g=>`<button class="plk add sto" data-go="#geschichte/${g.id}">${ic((TYP[g.typ]||TYP.archiv)[0],'s')}<span>${esc(g.titel)}${g.jahr?` <small>${esc(g.jahr)}</small>`:''}</span></button>`).join('')}</div>`:''}
 <div class="form"><label>Position (Breite, Länge)<input id="ll" value="${o&&o.lat!=null?`${o.lat}, ${o.lon}`:''}" placeholder="51.632, 7.857" inputmode="decimal"></label>
 <small>Tipp: In Google Maps den Ort lange antippen und die Zahlen kopieren. Einmal festgelegt, gilt die Position für alle Personen mit diesem Ort.</small>
 <div id="osm"></div>
 <div class="btns"><button class="btn ghost" data-f="osm">${ic('search','s')} Online suchen</button><button class="btn pri" data-f="save">Speichern</button></div></div>`);
 const save=async(lat,lon)=>{let r=ortOf(e.name);if(!r){r={id:nextId('o',(D.orte||[]).map(x=>x.id)),name:e.name,_mod:'neu'};D.orte.push(r)}else markMod(r);r.lat=+(+lat).toFixed(5);r.lon=+(+lon).toFixed(5);await saveD();closeSheet();toast('Position gespeichert');if(CUR.r==='zeit')VIEWS.zeit()};
 s.addEventListener('click',async ev=>{const f=ev.target.closest('[data-f]')?.dataset.f;
  if(f==='save'){const m=$('#ll',s).value.match(/(-?\d+(?:[.,]\d+)?)\s*[,; ]\s*(-?\d+(?:[.,]\d+)?)/);if(!m)return toast('Bitte zwei Zahlen eingeben, z. B. 51.63, 7.86');save(m[1].replace(',','.'),m[2].replace(',','.'))}
  if(f==='osm'){$('#osm',s).innerHTML='<small>Suche bei OpenStreetMap … (übertragen wird nur der Ortsname)</small>';
   try{const r=await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=de&q=${encodeURIComponent(e.name)}`);const a=await r.json();
    $('#osm',s).innerHTML=a.length?`<div class="tsr">${a.map(x=>`<button data-f="pick" data-lat="${x.lat}" data-lon="${x.lon}">${ic('pin','s')}<span>${esc(x.display_name)}</span></button>`).join('')}</div>`:'<small>Nichts gefunden – Ortsnamen genauer schreiben oder Zahlen eintragen.</small>'}catch(err){$('#osm',s).innerHTML='<small>Keine Verbindung.</small>'}}
  if(f==='pick'){const b=ev.target.closest('[data-f]');save(b.dataset.lat,b.dataset.lon)}})}
ACT.orte=()=>{const idx=[...placeIndex().values()].sort((a,b)=>(!!ortOf(a.name)&&ortOf(a.name).lat!=null)-(!!ortOf(b.name)&&ortOf(b.name).lat!=null)||(b.items.length+b.stories.length)-(a.items.length+a.stories.length));
 sheet(`<div class="shead"><h3>Orte</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div><p class="muted" style="margin:4px 0 8px">Aus Geburts- und Sterbeorten und den Orten der Geschichten. Gleich geschriebene Orte werden zusammengefasst.</p>
 <div class="tsr">${idx.map(e=>{const o=ortOf(e.name),ok=o&&o.lat!=null;return`<button data-act="ort" data-n="${esc(e.name)}">${ic('pin','s'+(ok?' mod':''))}<span><b>${esc(e.name)}</b><br><small>${e.items.length} Personen, ${e.stories.length} Geschichten · ${ok?'Position gesetzt':'ohne Position'}</small></span></button>`}).join('')||'<small>Noch keine Orte eingetragen.</small>'}</div>`)};
ACT.ort=({n})=>ortSheet(n);

/* ---------- Frage Zeitzeugen ---------- */
const DATUM=/\d{1,2}\.\d{1,2}\.\d{4}/;
function gapsOf(p){const u=new Set(p.unbekannt||[]),n=p.vorname||nm(p),out=[],add=(f,q)=>{if(!u.has(f))out.push([f,q])};
 if(!p.geb)add('geb',`Wann wurde ${n} geboren?`);else if(!DATUM.test(p.geb))add('gebtag',`An welchem Tag wurde ${n} geboren (bisher: ${p.geb})?`);
 if(!p.gebOrt)add('gebOrt',`Wo wurde ${n} geboren?`);
 if(!p.lebend){const by=yr(p.geb);if(!p.tod&&by&&by>CY-100)add('tod',`Lebt ${n} noch? Falls nicht: wann und wo gestorben?`);else{if(!p.tod)add('tod',`Wann ist ${n} gestorben?`);else if(!DATUM.test(p.tod))add('todtag',`An welchem Tag ist ${n} gestorben (bisher: ${p.tod})?`);if(!p.todOrt)add('todOrt',`Wo ist ${n} gestorben?`)}}
 if(KEK.has(p.id)||SIBS.has(p.id)){if(!p.vater)add('vater',`Wer war der Vater von ${n}?`);if(!p.mutter)add('mutter',`Wer war die Mutter von ${n}?`)}
 if(!p.beruf&&!p.lebend)add('beruf',`Was war ${n} von Beruf?`);
 if(p.geschlecht==='w'&&(p.partner||[]).length&&!p.geburtsname)add('geburtsname',`Wie hieß ${n} vor der Ehe?`);
 const m=(p.notiz||'').match(/^(?:[•\-]\s*)?Offene Fragen:\s*(.+)$/m);if(m)m[1].split(/;\s*/).filter(Boolean).forEach((q,i)=>add('q'+i,q));
 if(!(p.fotos||[]).length&&!p.lebend&&(KEK.get(p.id)||99)<=15)add('foto',`Gibt es ein Foto von ${n}?`);
 return out}
function qSection(p){if(SIBS.has(p.id))return 0;const k=numKey(p.id);if(!k)return 3;if(k[0]===1)return 0;return sideOf(k[0])==='väterlicherseits'?1:2}
function qGen(p){const k=KEK.get(p.id);if(k)return gen(k);const key=numKey(p.id);if(!key)return 99;return gen(key[0])-Math.max(0,(key[2].match(/[a-z]/g)||[]).length-1)}
let qFilter=-1;const QSEL=new Set();
VIEWS.fragen=()=>{hdr('Frage Zeitzeugen');const names=['Geschwister','Väterlicherseits','Mütterlicherseits','Weitere'];
 const ps=D.personen.filter(p=>vis(p.id)&&!p.privat).map(p=>({p,q:gapsOf(p),s:qSection(p),g:qGen(p)})).filter(x=>x.q.length&&(qFilter<0||x.s===qFilter));
 ps.sort((a,b)=>a.s-b.s||a.g-b.g||numSort(a.p.id,b.p.id));const total=ps.reduce((a,x)=>a+x.q.length,0);let h='',cur=-1,cg=-1;
 for(const x of ps){if(x.s!==cur){cur=x.s;cg=-1;h+=`<h3 class="sec">${names[x.s]}</h3>`}
  if(x.g!==cg&&x.s!==3){cg=x.g;h+=`<div class="genh">${x.g===1?'Unsere Generation':x.g===2?'Eltern':x.g===3?'Großeltern':x.g===4?'Urgroßeltern':`${x.g}. Generation`}</div>`}
  h+=`<div class="qcard"><div class="qhead">${avatar(x.p,40)}<div class="pm"><b>${esc(nm(x.p))}</b><small>${esc([life(x.p),relLabel(x.p.id)].filter(Boolean).join(', '))}</small></div><button class="btn sm ghost" data-act="editPerson" data-id="${x.p.id}">${ic('edit','s')} Antwort</button></div>
  ${x.q.map(([f,q])=>{const id=x.p.id+'|'+f;return`<div class="qrow"><label><input type="checkbox" data-q="${esc(id)}" ${QSEL.has(id)?'checked':''}> <span>${esc(q)}</span></label><button class="ib" data-act="qUnknown" data-id="${x.p.id}" data-f="${f}" aria-label="Nicht herauszufinden" title="Nicht herauszufinden">${ic('close','s')}</button></div>`}).join('')}</div>`}
 $('#main').innerHTML=`<p class="muted" style="margin-top:0">${total} offene Fragen. Antippen zum Auswählen, dann als Nachricht teilen oder beim Besuch vorlesen. ✕ = lässt sich nicht herausfinden (ausblenden).</p>
 <div class="chips">${[[-1,'Alle'],[0,'Geschwister'],[1,'Väterlicherseits'],[2,'Mütterlicherseits']].map(([k,l])=>`<button class="chip ${qFilter===k?'on':''}" data-act="qfilter" data-k="${k}">${l}</button>`).join('')}</div>
 ${h||'<p class="empty">Keine offenen Fragen – alles bekannt.</p>'}
 <div class="qbar"><button class="btn pri" data-act="qShare">${ic('share','s')} <span id="qn">${QSEL.size}</span> Fragen teilen</button><button class="btn" data-act="recordFor">${ic('mic','s')} Aufnehmen</button></div>`;
 $('#main').addEventListener('change',e=>{const q=e.target.dataset.q;if(!q)return;e.target.checked?QSEL.add(q):QSEL.delete(q);$('#qn').textContent=QSEL.size})};
ACT.qfilter=({k})=>{qFilter=+k;VIEWS.fragen()};
ACT.qUnknown=async({id,f})=>{const p=P.get(id);p.unbekannt=[...new Set([...(p.unbekannt||[]),f])];markMod(p);QSEL.delete(id+'|'+f);await saveD();index();VIEWS.fragen();toast('Ausgeblendet')};
ACT.qShare=async()=>{if(!QSEL.size)return toast('Erst Fragen auswählen');const by=new Map();
 for(const k of QSEL){const[id,f]=k.split('|');const p=P.get(id);if(!p)continue;const q=(gapsOf(p).find(x=>x[0]===f)||[])[1];if(!q)continue;if(!by.has(id))by.set(id,[]);by.get(id).push(q)}
 const txt='Fragen für unsere Familienchronik\n'+[...by].map(([id,qs])=>`\n${nm(P.get(id))}${relLabel(id)?` (${relLabel(id)})`:''}\n${qs.map(q=>'• '+q).join('\n')}`).join('\n');
 if(navigator.share){try{await navigator.share({text:txt});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(txt);toast('Fragen kopiert')}catch(e){sheet(`<textarea class="cx" readonly>${esc(txt)}</textarea>`)}};
