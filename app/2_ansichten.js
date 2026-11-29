/* ---------- Overlay ---------- */
let onClose=null,sheetT=0;
function sheet(html,cls=''){const ov=$('#ov');stopRec();sheetT=Date.now();ov.innerHTML=`<div class="scrim" data-act="scrim"></div><div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`;ov.classList.add('open');document.body.classList.add('noscroll');return $('.sheet',ov)}
function closeSheet(){const f=onClose;onClose=null;stopRec();$('#ov').classList.remove('open');$('#ov').innerHTML='';document.body.classList.remove('noscroll');if(f)f(null)}
function ask({title,text='',fields=[],ok='OK',danger=false}){return new Promise(res=>{
 const s=sheet(`<h3>${esc(title)}</h3>${text?`<p class="muted">${text}</p>`:''}<div class="form">${fields.map(f=>`<label class="fld"><span>${esc(f.label)}</span><input name="${f.name}" type="${f.type||'text'}" value="${esc(f.value||'')}" placeholder="${esc(f.ph||'')}" autocomplete="off"></label>`).join('')}</div><div class="btns"><button class="btn ghost" data-r="0">Abbrechen</button><button class="btn ${danger?'danger':'pri'}" data-r="1">${esc(ok)}</button></div>`);
 onClose=res;
 s.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;const v={};$$('input',s).forEach(i=>v[i.name]=i.value);onClose=null;closeSheet();res(b.dataset.r==='1'?(fields.length?v:true):null)});
 s.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();$('[data-r="1"]',s).click()}});
 const f=$('input',s);if(f)setTimeout(()=>f.focus(),60)})}
function lightbox(mid){if(!MEDIA.has(mid))return;const m=MEDIA.get(mid);const d=document.createElement('div');d.className='lb';d.innerHTML=`<img src="${murl(mid)}" alt="">${m.caption?`<p>${esc(m.caption)}</p>`:''}<small style="color:#aaa">Tippen zum Schließen</small>`;d.onclick=()=>d.remove();document.body.appendChild(d)}
function pickFiles(accept,multiple){return new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!multiple;i.onchange=()=>res([...i.files]);i.click()})}
function readImage(file,max=1600){return new Promise((res,rej)=>{
 if(file.type==='image/svg+xml'){blobToURL(file).then(res,rej);return}
 const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const sc=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL(file.type==='image/png'?'image/png':'image/jpeg',.82))};img.onerror=()=>rej(new Error('Bild nicht lesbar'));img.src=url})}
async function fileToMedia(f){if(f.type.startsWith('image/')&&f.type!=='image/gif')return{src:await readImage(f),caption:'',name:f.name};
 if(f.size>25e6)toast('Große Datei ('+Math.round(f.size/1e6)+' MB) – lädt für alle lange. Videos besser als Link');return{blob:f,mime:f.type||'application/octet-stream',name:f.name,caption:''}}

/* ---------- Routing ---------- */
const VIEWS={};let CUR={r:'start'};const VSTATE={};
function hdr(t,act=''){$('#ttl').textContent=t;$('#hact').innerHTML=act}
function route(){const def=S.start==='baum'?'baum':'start';const h=(location.hash||'#'+def).slice(1);const[r,id]=h.split('/');
 if($('#ov').classList.contains('open'))closeSheet();
 CUR={r:VIEWS[r]?r:'start',id};const navR={person:'personen',geschichte:'geschichten',fragen:'info'}[CUR.r]||CUR.r;
 $$('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.r===navR));
 document.body.dataset.view=CUR.r;$('#back').hidden=!['person','geschichte','info','fragen'].includes(CUR.r);
 $('#main').innerHTML='';VIEWS[CUR.r](id);if(!['baum','zeit'].includes(CUR.r))window.scrollTo(0,0)}
const rerender=()=>{index();const y=window.scrollY;VIEWS[CUR.r](CUR.id);window.scrollTo(0,y)};
const infoBtn=`<button class="ib" data-go="#info" aria-label="Info und Daten">${ic('info')}</button>`;
const visG=g=>S.hidden||!g.versteckt;
const titleImg=g=>(g.bilder||[]).find(b=>MEDIA.has(b));
const ct=id=>/^data:image\/(svg|png)/.test((MEDIA.get(id)||{}).src||'')?'ct':'';
const hasAudio=g=>(g.anhang||[]).some(a=>a.typ==='audio'&&MEDIA.has(a.m));

/* ---------- Start ---------- */
function facts(){const ps=D.personen.filter(p=>vis(p.id));const out=[];
 /* automatisch aus den Daten: früheste Person, längstes Leben, häufigster Geburtsort, Jahrestage, Berufe */
 const born=ps.filter(p=>yr(p.geb)).sort((a,b)=>yr(a.geb)-yr(b.geb));
 if(born[0]){const p=born[0],k=KEK.get(p.id);out.push(`Die früheste bekannte Person ist [[${p.id}]], geboren ${yr(p.geb)}${k?` – ${gen(k)-1} Generationen vor uns Geschwistern`:''}.`)}
 const lived=ps.filter(p=>yr(p.geb)&&yr(p.tod)).map(p=>[p,yr(p.tod)-yr(p.geb)]).sort((a,b)=>b[1]-a[1]);
 if(lived[0])out.push(`Am längsten gelebt hat [[${lived[0][0].id}]]: ${lived[0][1]} Jahre.`);
 const ort={};ps.forEach(p=>{if(p.gebOrt)ort[p.gebOrt]=(ort[p.gebOrt]||0)+1});const top=Object.entries(ort).sort((a,b)=>b[1]-a[1])[0];
 if(top&&top[1]>1)out.push(`${top[1]} Personen wurden in ${esc(top[0])} geboren – mehr als irgendwo sonst.`);
 const t=new Date(),dm=`${t.getDate()}.${t.getMonth()+1}.`;
 ps.forEach(p=>{for(const[f,w]of[['geb','geboren'],['tod','gestorben']]){const m=String(p[f]||'').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);if(m&&`${+m[1]}.${+m[2]}.`===dm)out.unshift(`Heute vor ${CY-+m[3]} Jahren wurde [[${p.id}]] ${w}.`)}});
 const beruf=ps.filter(p=>p.beruf);if(beruf.length>2){const p=beruf[Math.floor(Math.random()*beruf.length)];out.push(`[[${p.id}]] war ${esc(p.beruf.split(/\s*;\s*/).join(' und '))}.`)}
 const own=D.fakten.filter(f=>S.hidden||!f.versteckt).map(f=>({t:f.text,id:f.id}));const auto=out.map(t=>({t}));
 /* eigene und automatische abwechselnd */
 const mix=[];for(let i=0;i<Math.max(own.length,auto.length);i++){if(own[i])mix.push(own[i]);if(auto[i])mix.push(auto[i])}return mix}
let factI=0,storyPick=null;
function miniFan(){const kk=new Map();for(const[id,k]of KEK)if(vis(id)&&k<32)kk.set(k,P.get(id));let r=14,s=`<circle r="12" class="sec focus"/>`;
 for(let g=2;g<=5;g++){const n=2**(g-1),r2=r+17;for(let i=0;i<n;i++){const k=n+i,p=kk.get(k);s+=`<path class="sec ${p?gc(p):'gap'}" d="${sector(r+1,r2,180+180*i/n,180+180*(i+1)/n)}"/>`}r=r2}
 return`<svg viewBox="-86 -86 172 90" aria-hidden="true">${s}</svg>`}
VIEWS.start=()=>{hdr('',infoBtn);const m=D.meta,ps=D.personen.filter(p=>vis(p.id));
 const ys=ps.map(p=>yr(p.geb)).filter(Boolean),gens=Math.max(1,...[...KEK.values()].map(gen));
 const close=[];const add=id=>{const p=vis(id);if(p&&!close.includes(p))close.push(p)};
 [...SIBS].forEach(add);[...KEK].filter(([,k])=>k>1&&k<=7).sort((a,b)=>a[1]-b[1]).forEach(([id])=>add(id));
 ps.filter(p=>(p.anekdoten||[]).length||(p.fotos||[]).length).forEach(p=>add(p.id));
 const themen=D.geschichten.filter(g=>g.typ==='thema'&&visG(g)&&!g.entwurf);
 const pool=D.geschichten.filter(g=>g.typ!=='thema'&&visG(g)&&!g.entwurf);
 if(!storyPick||!G.has(storyPick))storyPick=pool.length?pool[Math.floor(Math.random()*pool.length)].id:null;
 const st=storyPick&&G.get(storyPick);const fs=facts();const wm=m.wappen&&MEDIA.has(m.wappen);
 $('#main').innerHTML=`<section class="hero">${wm?`<button class="wappen" ${m.wappenStory&&G.has(m.wappenStory)?`data-go="#geschichte/${m.wappenStory}"`:'data-act="wappen"'} aria-label="Wappen"><img src="${murl(m.wappen)}" alt="Wappen"></button>`:`<button class="wappen empty" data-act="wappen">${ic('shield')}<span>Wappen</span></button>`}
 <div><h2 class="fam">${esc(m.titel||'Unsere Familie')}</h2>${m.untertitel?`<p class="sub">${esc(m.untertitel)}</p>`:''}</div></section>
 ${m.demo?`<div class="note">Das sind erfundene Beispieldaten. <button data-go="#info">Eigene Familie beginnen oder Datei öffnen</button></div>`:''}
 <button class="treecard" data-go="#baum">${miniFan()}<div><h3>Stammbaum</h3><p>${ps.length} Personen, ${gens} Generationen${ys.length?`, ab ${Math.min(...ys)}`:''}</p></div></button>
 ${close.length?`<h3 class="sec">Engste Familie</h3><div class="strip">${close.map(p=>`<button class="pchip" data-go="#person/${p.id}">${avatar(p,66)}<span>${esc(p.vorname||nm(p))}</span><small>${esc(relLabel(p.id).replace(/ (väter|mütter)licherseits/,''))}</small></button>`).join('')}</div>`:''}
 ${themen.length?`<h3 class="sec">Familiengeschichte</h3><div class="tiles">${themen.map(g=>{const ti=titleImg(g);return`<button class="tile ${ti?'img':''}" data-go="#geschichte/${g.id}">${ti?`<img class="${ct(ti)}" src="${murl(ti)}" alt="">`:ic(g.id===m.wappenStory?'shield':'book')}<span>${esc(g.titel)}</span></button>`}).join('')}</div>`:''}
 ${st?`<h3 class="sec">Eine Geschichte</h3>${storyCard(st,true)}`:''}
 <h3 class="sec">Wusstest du?</h3>${(()=>{const f=fs.length?fs[factI%fs.length]:null;return`<div class="fact"><p>${f?md(f.t).replace(/^<p>|<\/p>$/g,''):'Hier erscheinen Fakten aus euren Daten und eigene Einträge.'}</p><div class="fbtn">${f&&f.id?`<button class="ib" data-act="editFact" data-id="${f.id}" aria-label="Eintrag bearbeiten">${ic('edit','s')}</button>`:''}<button class="ib" data-act="editFact" aria-label="Eigenen Eintrag schreiben">${ic('plus','s')}</button>${fs.length>1?`<button class="ib" data-act="nextFact" aria-label="Nächster">${ic('redo','s')}</button>`:''}</div></div>`})()}
 ${!ps.length?`<p class="empty">Noch niemand eingetragen. <button class="btn pri" data-act="newPerson">Erste Person anlegen</button></p>`:''}`};
function storyCard(g,shuffle){const ppl=(g.personen||[]).map(id=>P.get(id)).filter(Boolean).slice(0,5);const[ico,lab]=TYP[g.typ]||TYP.archiv;const tis=(g.bilder||[]).filter(b=>MEDIA.has(b));
 const pic=tis.length>1?`<div class="coll n${Math.min(tis.length,3)}">${tis.slice(0,3).map((b,i)=>`<img class="${ct(b)}" src="${murl(b)}" alt="" loading="lazy">${i===2&&tis.length>3?`<span>+${tis.length-3}</span>`:''}`).join('')}</div>`:tis.length?`<img class="simg ${ct(tis[0])}" src="${murl(tis[0])}" alt="" loading="lazy">`:'';
 return`<article class="story ${g.typ}" data-go="#geschichte/${g.id}">${pic}<div class="sbody"><div class="kind">${ic(ico,'s')}${lab}${g.jahr?`, ${esc(g.jahr)}`:''}${g.entwurf?`<span class="pill draft">${ic('draft','s')}Entwurf</span>`:''}${hasAudio(g)?ic('head','s'):''}${g._mod?ic('edit','s mod'):''}${g.privat?ic('lock','s'):''}</div><h3>${esc(g.titel)}</h3>${g.text?`<p>${esc(cut(plain(g.text),150))}</p>`:''}
 <div class="sfoot"><div class="faces">${ppl.map(p=>avatar(p,30)).join('')}</div>${shuffle?`<button class="ib" data-act="nextStory" aria-label="Andere Geschichte">${ic('redo')}</button>`:''}</div></div></article>`}

/* ---------- Personen ---------- */
let pFilter='alle';
function marks(p){return`${p._mod?ic('edit','s mod'):''}${p.privat?ic('lock','s'):''}${p.versteckt?ic('eyeoff','s'):''}`}
VIEWS.personen=()=>{hdr('Personen',`<button class="ib" data-act="newPerson" aria-label="Person hinzufügen">${ic('plus')}</button>${infoBtn}`);
 $('#main').innerHTML=`<div class="search">${ic('search')}<input id="q" type="search" placeholder="Name, Ort, Beruf oder Nummer" autocomplete="off"></div>
 <div class="chips">${[['alle','Alle'],['vor','Direkte Linie'],['weitere','Verwandte'],['mod','Geändert']].map(([k,l])=>`<button class="chip ${pFilter===k?'on':''}" data-act="pfilter" data-k="${k}">${l}</button>`).join('')}</div><ul class="plist" id="pl"></ul>`;
 $('#q').addEventListener('input',plist);plist()};
function plist(){const q=(($('#q')||{}).value||'').toLowerCase().trim();
 let ps=D.personen.filter(p=>vis(p.id));
 if(pFilter==='vor')ps=ps.filter(p=>KEK.has(p.id)||SIBS.has(p.id));if(pFilter==='weitere')ps=ps.filter(p=>!KEK.has(p.id)&&!SIBS.has(p.id));if(pFilter==='mod')ps=ps.filter(p=>p._mod);
 if(q)ps=ps.filter(p=>[nm(p),p.geburtsname,p.gebOrt,p.todOrt,p.beruf,NUM.get(p.id)].join(' ').toLowerCase().includes(q));
 ps.sort((a,b)=>numSort(a.id,b.id)||byName(a,b));
 $('#pl').innerHTML=ps.length?ps.map(p=>`<li><button class="prow" data-go="#person/${p.id}">${avatar(p,48)}<div class="pm"><b>${esc(nm(p))}</b><small>${esc([life(p),relLabel(p.id)||p.gebOrt].filter(Boolean).join(', '))}</small></div><div class="pt">${marks(p)}${NUM.has(p.id)?`<span class="num">${NUM.get(p.id)}</span>`:''}</div></button></li>`).join(''):`<li class="empty">Keine Treffer.</li>`}

/* ---------- Person ---------- */
VIEWS.person=id=>{const p=P.get(id);if(!p){location.hash='#personen';return}
 hdr(nm(p),`<button class="ib" data-act="pmenu" data-id="${id}" aria-label="Mehr">${ic('more')}</button>`);
 const rel=relLabel(id),fotos=(p.fotos||[]).filter(f=>MEDIA.has(f));
 const pl=(pid,lab)=>{const x=vis(pid);return x?`<button class="plk" data-go="#person/${x.id}">${avatar(x,36)}<span>${esc(nm(x))}${lab?` <small>${esc(lab)}</small>`:''}</span></button>`:''};
 const sibs=D.personen.filter(x=>x.id!==id&&((p.vater&&x.vater===p.vater)||(p.mutter&&x.mutter===p.mutter))&&vis(x.id)).sort((a,b)=>byBirth(a.id,b.id));
 const kids=(KIDS.get(id)||[]).filter(vis);const st=storiesOf(id);
 const addB=(r,l)=>`<button class="plk add" data-act="newPerson" data-rolle="${r}" data-of="${id}">${ic('plus','s')} ${l}</button>`;
 $('#main').innerHTML=`<section class="phero">${fotos.length?`<button class="ph-img" data-act="lb" data-m="${fotos[0]}" aria-label="Foto vergrößern">${avatar(p,136)}</button>`:avatar(p,116)}
 <h2>${esc(nm(p))}</h2>${p.geburtsname?`<div class="muted">geb. ${esc(p.geburtsname)}</div>`:''}<div style="font-weight:700">${esc(life(p))}</div>${rel?`<div class="rel">${esc(rel)}</div>`:''}<div class="pt">${NUM.has(id)?`<span class="num" title="Nummer im Stammbaum">${NUM.get(id)}</span>`:''}${LONG.has(id)?`<small>auch ${LONG.get(id)}</small>`:''}${marks(p)}</div>
 <div class="pact"><button class="btn sm" data-act="showInTree" data-id="${id}">${ic('tree','s')} Im Stammbaum</button><button class="btn sm" data-act="editPerson" data-id="${id}">${ic('edit','s')} Bearbeiten</button></div></section>
 <dl class="facts">${p.geb||p.gebOrt?`<dt>Geboren</dt><dd>${esc([p.geb,p.gebOrt&&'in '+p.gebOrt].filter(Boolean).join(' '))}</dd>`:''}${p.tod||p.todOrt?`<dt>Gestorben</dt><dd>${esc([p.tod,p.todOrt&&'in '+p.todOrt].filter(Boolean).join(' '))}</dd>`:''}${p.beruf?`<dt>Beruf${p.beruf.includes(';')?'e':''}</dt><dd>${esc(p.beruf.split(/\s*;\s*/).join(', '))}</dd>`:''}${(p.partner||[]).filter(vis).length?`<dt>Partner/in</dt><dd>${p.partner.filter(vis).map(x=>`<a class="plink" data-go="#person/${x}">${esc(nm(P.get(x)))}</a>`).join(', ')}</dd>`:''}${!p.geb&&!p.tod&&!p.beruf?`<dt>Daten</dt><dd class="muted">noch keine</dd>`:''}</dl>
 ${p.notiz?`<h3 class="sec">Leben</h3><div class="prose">${md(p.notiz)}</div>`:''}
 ${fotos.length>1||(fotos.length===1&&MEDIA.get(fotos[0]).caption)?`<h3 class="sec">Fotos</h3><div class="gal">${fotos.map(f=>`<button data-act="lb" data-m="${f}"><img src="${murl(f)}" alt="" loading="lazy"><small>${esc(MEDIA.get(f).caption||'')}</small></button>`).join('')}</div>`:''}
 ${(p.anekdoten||[]).length?`<h3 class="sec">Anekdoten</h3>${p.anekdoten.map(a=>`<div class="anek">${esc(a.text)}${a.von?`<small>erzählt von ${esc(a.von)}</small>`:''}</div>`).join('')}`:''}
 ${attHTML(p.anhang,true)?`<h3 class="sec">Dokumente & Medien</h3>${attHTML(p.anhang,true)}`:''}
 ${st.length?`<h3 class="sec">Geschichten</h3>${st.map(g=>storyCard(g)).join('')}`:''}
 <h3 class="sec">Familie</h3><div class="fam-grid">
 <div><h4>Eltern</h4><div class="links">${pl(p.vater)||addB('vater','Vater')}${pl(p.mutter)||addB('mutter','Mutter')}</div></div>
 <div><h4>Partner/in</h4><div class="links">${(p.partner||[]).map(x=>pl(x)).join('')}${addB('partner','Partner/in')}</div></div>
 ${sibs.length?`<div><h4>Geschwister</h4><div class="links">${sibs.map(x=>pl(x.id,life(x))).join('')}</div></div>`:''}
 <div><h4>Kinder</h4><div class="links">${kids.map(x=>pl(x,life(P.get(x)))).join('')}${addB('kind','Kind')}</div></div></div>
 ${p.quelle?`<h3 class="sec">Quellen</h3><div class="prose muted" style="font-size:.95rem">${md(p.quelle)}</div>`:''}`};

/* ---------- Geschichten ---------- */
let gFilter='alle';
let gQ='';
VIEWS.geschichten=()=>{hdr('Geschichten',`<button class="ib" data-act="addMenu" aria-label="Geschichte hinzufügen">${ic('plus')}</button>${infoBtn}`);
 const all=D.geschichten.filter(visG);const drafts=all.filter(g=>g.entwurf).length;
 $('#main').innerHTML=`<div class="search">${ic('search')}<input id="gq" type="search" placeholder="Titel, Text, Person oder Quelle" autocomplete="off" value="${esc(gQ)}"></div>
 <div class="chips"><button class="chip" data-act="gsort" title="Reihenfolge">${ic('swap','s')}${S.gsort==='jahr'?'Nach Jahr':'Neueste'}</button>${[['alle','Alle'],['thema','Themen'],['archiv','Archiv'],['erzaehlung','Erzählungen'],...(drafts?[['entwurf',`Entwürfe (${drafts})`]]:[])].map(([k,l])=>`<button class="chip ${gFilter===k?'on':''}" data-act="gfilter" data-k="${k}">${TYP[k]?ic(TYP[k][0],'s'):k==='entwurf'?ic('draft','s'):''}${l}</button>`).join('')}</div><div id="gl"></div>`;
 const inp=$('#gq');inp.addEventListener('input',()=>{gQ=inp.value;glist()});glist()};
function glist(){let gs=D.geschichten.filter(visG);
 if(gFilter==='entwurf')gs=gs.filter(g=>g.entwurf);else if(gFilter!=='alle')gs=gs.filter(g=>g.typ===gFilter);
 const q=gQ.toLowerCase().trim();if(q)gs=gs.filter(g=>[g.titel,plain(g.text),g.quelle,g.erzaehlt,g.jahr,...(g.personen||[]).map(id=>P.get(id)?nm(P.get(id)):'')].join(' ').toLowerCase().includes(q));
 const pos=new Map(D.geschichten.map((g,i)=>[g.id,i]));const neu=g=>g.erstellt||String(pos.get(g.id)).padStart(6,'0');
 if(S.gsort==='jahr')gs.sort((a,b)=>(yr(a.jahr)||9999)-(yr(b.jahr)||9999));else gs.sort((a,b)=>neu(b)>neu(a)?1:neu(b)<neu(a)?-1:pos.get(b.id)-pos.get(a.id));
 $('#gl').innerHTML=gs.length?gs.map(g=>storyCard(g)).join(''):q?`<p class="empty">Keine Treffer.</p>`:`<p class="empty">Noch nichts hier.<br><br><button class="btn pri" data-act="addMenu">${ic('plus','s')} Geschichte hinzufügen</button></p>`}
VIEWS.geschichte=id=>{const g=G.get(id);if(!g){location.hash='#geschichten';return}const[ico,lab]=TYP[g.typ]||TYP.archiv;
 hdr(lab,`<button class="ib" data-act="gmenu" data-id="${id}" aria-label="Mehr">${ic('more')}</button>`);
 const ppl=[...new Set([...(g.personen||[]),...[...(g.text||'').matchAll(/\[\[([\w-]+)/g)].map(m=>m[1])])].filter(vis);
 const imgs=(g.bilder||[]).filter(b=>MEDIA.has(b)),att=(g.anhang||[]).filter(a=>a.typ==='link'||MEDIA.has(a.m));
 const aud=att.filter(a=>a.typ==='audio'),rest=att.filter(a=>a.typ!=='audio');
 const cap=a=>esc(a.titel||(MEDIA.get(a.m)||{}).caption||'');
 $('#main').innerHTML=`${imgs.length?`<div class="shero"><div class="car">${imgs.map(b=>`<figure><img src="${murl(b)}" alt="" data-act="lb" data-m="${b}">${MEDIA.get(b).caption?`<figcaption>${esc(MEDIA.get(b).caption)}</figcaption>`:''}</figure>`).join('')}</div>${imgs.length>1?`<div class="dots">${imgs.map(()=>'<i></i>').join('')}</div>`:''}</div>`:''}
 <article class="sread"><div class="kind">${ic(ico,'s')}${lab}${g.entwurf?`<span class="pill draft">${ic('draft','s')}Entwurf</span>`:''}${g._mod?ic('edit','s mod'):''}${g.privat?ic('lock','s'):''}</div><h2>${esc(g.titel)}</h2>
 <div class="smeta">${esc([g.jahr,g.erzaehlt&&'erzählt von '+g.erzaehlt,g.quelle&&'Quelle: '+g.quelle].filter(Boolean).join(', '))}</div>${(g.orte||[]).length?`<div class="links" style="margin:-6px 0 14px">${g.orte.map(o=>`<button class="plk add" data-act="ort" data-n="${esc(o)}">${ic('pin','s')} ${esc(o)}</button>`).join('')}</div>`:''}
 ${aud.length?`<div class="listen"><b>${ic('head','s')} Zum Anhören</b>${aud.map(a=>`<div>${cap(a)?`<small>${cap(a)}</small>`:''}<audio controls preload="metadata" src="${murl(a.m)}"></audio></div>`).join('')}</div>`:''}
 ${g.text?`<div class="prose">${md(g.text)}</div>`:g.entwurf?`<p class="muted">Noch kein Text. Über ${ic('more','s')} → Bearbeiten lässt sich die Aufnahme abschreiben.</p>`:''}
 ${rest.length?`<h3 class="sec">Mehr dazu</h3>${attHTML(rest,false)}`:''}
 ${ppl.length?`<h3 class="sec">Personen in dieser Geschichte</h3><div class="links">${ppl.map(x=>{const p=P.get(x);return`<button class="plk" data-go="#person/${x}">${avatar(p,36)}<span>${esc(nm(p))} <small>${esc(life(p))}</small></span></button>`}).join('')}</div>`:''}</article>`};

/* Anhänge anzeigen: Fotos als Raster, Videos, Audio, Dateien, Links */
function attHTML(list,withAudio){const att=(list||[]).filter(a=>a.typ==='link'||MEDIA.has(a.m));if(!att.length)return'';
 const cap=a=>esc(a.titel||(MEDIA.get(a.m)||{}).caption||(MEDIA.get(a.m)||{}).name||'');
 const by=t=>att.filter(a=>a.typ===t);
 return`${by('video').map(a=>`<div class="vid"><video controls preload="metadata" playsinline src="${murl(a.m)}"></video>${cap(a)?`<small>${cap(a)}</small>`:''}</div>`).join('')}
 ${withAudio?by('audio').map(a=>`<div class="vid">${cap(a)?`<small>${cap(a)}</small>`:''}<audio controls preload="metadata" src="${murl(a.m)}"></audio></div>`).join(''):''}
 ${by('bild').length?`<div class="att">${by('bild').map(a=>`<button data-act="lb" data-m="${a.m}"><img src="${murl(a.m)}" alt="" loading="lazy"><small>${cap(a)}</small></button>`).join('')}</div>`:''}
 <div style="margin-top:12px">${by('datei').map(a=>`<button class="lnk" data-act="openFile" data-m="${a.m}">${ic('clip','s')}${cap(a)||'Datei'}</button>`).join('')}${by('link').map(a=>`<a class="lnk" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('link','s')}${esc(a.titel||a.url)}</a>`).join('')}</div>`}
