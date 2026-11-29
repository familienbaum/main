/* ---------- Kurzinfos ---------- */
function quick(id){const p=P.get(id);if(!p)return;const num=NUM.get(id);
 sheet(`<div class="quick">${avatar(p,68)}<div><h3>${esc(nm(p))}</h3><div style="font-weight:700">${esc(life(p))}</div><small>${esc(relLabel(id))}</small> ${num?`<span class="num">${num}</span>`:''}</div></div>
 ${p.notiz?`<p style="margin:0 0 12px">${esc(cut(plain(p.notiz),170))}</p>`:''}
 <div class="menu"><button class="btn pri wide" data-go="#person/${id}">${ic('people','s')} Profil öffnen</button>
 ${CUR.r==='baum'&&S.tview!=='fan'?`<div class="btnrow"><button class="btn" style="flex:1" data-act="focus" data-m="anc" data-id="${id}">${ic('up','s')} Vorfahren</button><button class="btn" style="flex:1" data-act="focus" data-m="desc" data-id="${id}">${ic('tree','s')} Nachfahren</button></div>`:''}
 ${CUR.r==='baum'&&S.tview==='fan'&&FOCUS.id!==id?`<button class="btn wide" data-act="focus" data-m="anc" data-id="${id}">${ic('fan','s')} Fächer von ${esc(p.vorname||nm(p))}</button>`:''}
 ${CUR.r==='baum'&&S.tview!=='fan'&&(vis(p.vater)||vis(p.mutter))?`<button class="btn wide" data-act="fold" data-id="${id}">${ic('fold','s')} Vorfahren ${S.collapsed.includes(id)?'aufklappen':'einklappen'}</button>`:''}
 <button class="btn wide ghost" data-act="editPerson" data-id="${id}">${ic('edit','s')} Bearbeiten</button></div>`)}
function storyQuick(id){const g=G.get(id);if(!g)return;const[ico,lab]=TYP[g.typ]||TYP.archiv;const ti=titleImg(g);
 sheet(`${ti?`<img src="${murl(ti)}" alt="" style="width:100%;max-height:220px;object-fit:cover;border-radius:18px;margin-top:4px">`:''}<div class="kind" style="margin-top:10px">${ic(ico,'s')}${lab}${g.jahr?`, ${esc(g.jahr)}`:''}</div><h3 style="font-size:1.4rem;margin:6px 0">${esc(g.titel)}</h3>
 ${g.text?`<p style="margin:0 0 14px">${esc(cut(plain(g.text),220))}</p>`:''}<div class="menu"><button class="btn pri wide" data-go="#geschichte/${id}">${ic('book','s')} Geschichte lesen</button></div>`)}

/* ---------- Aktionen ---------- */
const ACT={};
ACT.close=()=>closeSheet();
ACT.scrim=()=>{if(Date.now()-sheetT>450)closeSheet()};/* Touch erzeugt nach dem Tippen noch einen Klick – der darf das gerade geöffnete Blatt nicht schließen */
ACT.pmenu=({id})=>{const p=P.get(id);sheet(`<h3>${esc(nm(p))}</h3><div class="menu">
 <button class="btn wide" data-act="editPerson" data-id="${id}">${ic('edit','s')} Bearbeiten</button>
 <button class="btn wide" data-act="addFotoP" data-id="${id}">${ic('camera','s')} Foto hinzufügen</button>
 <button class="btn wide" data-act="recordFor" data-id="${id}">${ic('mic','s')} Erzählung aufnehmen</button>
 <button class="btn wide" data-act="ichBin" data-id="${S.ichBin===id?'':id}">${ic('target','s')} ${S.ichBin===id?'Nicht mehr aus meiner Sicht':'Das bin ich (nur dieses Gerät)'}</button>
 <button class="btn wide" data-act="setProband" data-id="${id}">${ic('target','s')} Ausgangsperson für alle</button>
 <button class="btn wide" data-act="toggleHide" data-id="${id}">${ic('eyeoff','s')} ${p.versteckt?'Wieder einblenden':'Ausblenden'}</button>
 <button class="btn wide ghost" data-act="delPerson" data-id="${id}" style="color:var(--bad)">${ic('close','s')} Löschen</button></div>`)};
ACT.gmenu=({id})=>{const g=G.get(id);sheet(`<h3>${esc(g.titel)}</h3><div class="menu">
 <button class="btn wide" data-act="editStory" data-id="${id}">${ic('edit','s')} Bearbeiten</button>
 ${g.entwurf?`<button class="btn wide" data-act="finishStory" data-id="${id}">${ic('book','s')} Als fertig markieren</button>`:''}
 <button class="btn wide" data-act="toggleHideG" data-id="${id}">${ic('eyeoff','s')} ${g.versteckt?'Wieder einblenden':'Ausblenden'}</button>
 <button class="btn wide ghost" data-act="delStory" data-id="${id}" style="color:var(--bad)">${ic('close','s')} Löschen</button></div>`)};
ACT.addMenu=()=>sheet(`<h3>Neue Geschichte</h3><div class="menu"><button class="btn wide" data-act="newStory"><span class="bt2">${ic('edit','s')} Schreiben<small>Text, Fotos, Anhänge</small></span></button>
 <button class="btn wide" data-act="recordFor"><span class="bt2">${ic('mic','s')} Sprachaufnahme<small>Erzählung aufnehmen, später abschreiben</small></span></button></div>`);
ACT.focus=({id,m})=>{FOCUS={mode:m||'anc',id};closeSheet();if(CUR.r==='baum')VIEWS.baum();else location.hash='#baum'};
ACT.unfocus=()=>{FOCUS={mode:'all'};liveTree()};
ACT.shareImg=()=>{closeSheet();shareTreeImage()};
ACT.showInTree=({id})=>{FOCUS={mode:'all'};S.tview='baum';saveS();location.hash='#baum/'+id};
ACT.jump=({id})=>{closeSheet();if(S.tview==='fan'){FOCUS={mode:'anc',id};return VIEWS.baum()}if(FOCUS.mode!=='all'){FOCUS={mode:'all'};VIEWS.baum()}if(!centerOn(id)){FOCUS={mode:'anc',id};VIEWS.baum()}};
ACT.tmenu=()=>treeMenu();
ACT.setColl=({v})=>{S.coll=v==='1';saveS();liveTree()};
ACT.setProband=async({id})=>{D.meta.proband=id;D.meta._mod='geändert';await commit();toast('Nummern ab '+nm(P.get(id)))};
ACT.toggleHide=async({id})=>{const p=P.get(id);p.versteckt=!p.versteckt;markMod(p);await commit();toast(p.versteckt?'Ausgeblendet':'Eingeblendet')};
ACT.toggleHideG=async({id})=>{const g=G.get(id);g.versteckt=!g.versteckt;markMod(g);await commit()};
ACT.finishStory=async({id})=>{const g=G.get(id);g.entwurf=false;markMod(g);await commit();toast('Fertig')};
ACT.delPerson=async({id})=>{const p=P.get(id);if(!await ask({title:'Person löschen?',text:`${esc(nm(p))} wird entfernt, Verknüpfungen werden gelöst.`,ok:'Löschen',danger:true}))return;
 D.personen=D.personen.filter(x=>x.id!==id);if(p._mod!=='neu')D.geloescht.push(id);
 for(const x of D.personen){let ch=false;if(x.vater===id){x.vater=null;ch=true}if(x.mutter===id){x.mutter=null;ch=true}if((x.partner||[]).includes(id)){x.partner=x.partner.filter(y=>y!==id);ch=true}if(ch)markMod(x)}
 for(const g of D.geschichten)if((g.personen||[]).includes(id)){g.personen=g.personen.filter(y=>y!==id);markMod(g)}
 if(FOCUS.id===id)FOCUS={mode:'all'};await commit();location.hash='#personen'};
ACT.delStory=async({id})=>{const g=G.get(id);if(!await ask({title:'Geschichte löschen?',text:esc(g.titel),ok:'Löschen',danger:true}))return;
 D.geschichten=D.geschichten.filter(x=>x.id!==id);if(g._mod!=='neu')D.geloescht.push(id);if(D.meta.wappenStory===id)D.meta.wappenStory=null;await commit();location.hash='#geschichten'};
ACT.lb=({m})=>lightbox(m);
ACT.openFile=async({m})=>{const o=MEDIA.get(m);if(!o)return;const blob=o.blob||await (await fetch(o.src)).blob();const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=o.name||'datei';a.target='_blank';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},4000)};
ACT.editFact=({id})=>factForm(id);
ACT.nextFact=()=>{factI++;rerender()};ACT.nextStory=()=>{const pool=D.geschichten.filter(g=>g.typ!=='thema'&&g.id!==storyPick&&visG(g)&&!g.entwurf);if(pool.length)storyPick=pool[Math.floor(Math.random()*pool.length)].id;rerender()};
ACT.pfilter=({k})=>{pFilter=k;VIEWS.personen()};ACT.gfilter=({k})=>{gFilter=k;VIEWS.geschichten()};
ACT.tview=({v})=>{S.tview=v;saveS();liveTree()};
ACT.fanGen=({d})=>{S.fanGen=Math.min(9,Math.max(3,S.fanGen+ +d));saveS();liveTree()};
ACT.evt=()=>{S.ev=!S.ev;saveS();VIEWS.zeit()};
ACT.zin=()=>PZ&&PZ.zoom(1.3);ACT.zout=()=>PZ&&PZ.zoom(1/1.3);ACT.zfit=()=>PZ&&PZ.fit();
ACT.newPerson=({rolle,of}={})=>personForm(null,rolle?{rolle,of}:null);
ACT.editPerson=({id})=>personForm(id);ACT.newStory=()=>storyForm(null);ACT.editStory=({id})=>storyForm(id);
ACT.recordFor=({id}={})=>recordSheet(id);
ACT.addFotoP=async({id})=>{closeSheet();const fs=await pickFiles('image/*',true);if(!fs.length)return;const p=P.get(id);p.fotos=p.fotos||[];
 for(const f of fs){const mid=nextId('m',MEDIA.keys());await putMedia(mid,{src:await readImage(f),caption:''});p.fotos.push(mid)}markMod(p);await commit();toast('Foto hinzugefügt')};
ACT.wappen=async()=>{const[f]=await pickFiles('image/*');if(!f)return;const mid=nextId('m',MEDIA.keys());await putMedia(mid,{src:await readImage(f,800),caption:'Wappen'});D.meta.wappen=mid;D.meta._mod='geändert';await commit();toast('Wappen gespeichert')};
async function commit(){await saveD();index();closeSheet();rerender()}

/* ---------- Aufnahme ---------- */
let REC=null;
function stopRec(){if(REC&&REC.mr&&REC.mr.state==='recording'){REC.cancel=true;REC.mr.stop()}if(REC&&REC.stream)REC.stream.getTracks().forEach(t=>t.stop());if(REC)clearInterval(REC.tim);REC=null}
function recorder(host,onDone){host.innerHTML=`<div class="rec"><button type="button" class="recbtn" data-rec="1" aria-label="Aufnahme starten">${ic('mic')}</button><span class="rect">0:00</span><small class="rech">Tippen zum Starten</small></div>`;
 const btn=$('[data-rec]',host),t=$('.rect',host),h=$('.rech',host);
 btn.addEventListener('click',async e=>{e.preventDefault();e.stopPropagation();
  if(REC&&REC.mr&&REC.mr.state==='recording'){REC.mr.stop();return}
  if(!navigator.mediaDevices||!window.MediaRecorder){toast('Aufnehmen wird hier nicht unterstützt – Audiodatei hochladen');return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(err){toast('Kein Zugriff aufs Mikrofon');return}
  const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(m=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m));
  const mr=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:48000}:{});const chunks=[];REC={mr,stream,cancel:false};
  mr.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)};
  mr.onstop=()=>{stream.getTracks().forEach(x=>x.stop());const r=REC;if(r)clearInterval(r.tim);btn.classList.remove('on');btn.innerHTML=ic('mic');
   if(r&&r.cancel){REC=null;return}REC=null;const type=(mr.mimeType||'audio/webm').split(';')[0];onDone(new Blob(chunks,{type}),type);h.textContent='Aufnahme gespeichert – tippen für eine weitere'};
  mr.start(1000);const t0=Date.now();REC.tim=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);t.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`},500);
  btn.classList.add('on');btn.innerHTML=ic('stop');h.textContent='Läuft … zum Beenden tippen'})}
function recordSheet(pid){const ppl=pid?[pid]:[];let blob=null,type='';
 const s=sheet(`<div class="shead"><h3>Sprachaufnahme</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <p class="muted" style="margin:4px 0 12px">Wird als Entwurf gespeichert. Abschreiben oder ergänzen geht später.</p><div id="rh"></div><div id="rp" style="margin-top:10px"></div>
 <form class="form" id="rf"><label>Titel<input name="titel" value="Erzählung vom ${new Date().toLocaleDateString('de-DE')}"></label><label>Erzählt von<input name="erzaehlt" placeholder="z. B. Oma Maria"></label>
 <label>Worum geht es? (Personen)<select id="rpa"><option value="">Person hinzufügen …</option>${D.personen.slice().sort(byName).map(x=>`<option value="${x.id}">${esc(nm(x))}</option>`).join('')}</select></label><div class="links" id="rpl"></div>
 <div class="btns"><button type="button" class="btn ghost" data-f="upAudio">${ic('ul','s')} Datei statt Aufnahme</button><button class="btn pri" type="submit">Als Entwurf speichern</button></div></form>`,'full');
 const drawP=()=>{$('#rpl',s).innerHTML=ppl.map(x=>`<span class="plk">${avatar(P.get(x),30)}${esc(nm(P.get(x)))}</span>`).join('')};drawP();
 $('#rpa',s).addEventListener('change',e=>{if(e.target.value&&!ppl.includes(e.target.value))ppl.push(e.target.value);e.target.value='';drawP()});
 const got=(b,t)=>{blob=b;type=t;$('#rp',s).innerHTML=`<audio controls src="${URL.createObjectURL(b)}"></audio>`};
 recorder($('#rh',s),got);
 s.addEventListener('click',async e=>{if(e.target.closest('[data-f="upAudio"]')){const[f]=await pickFiles('audio/*');if(f)got(f,f.type)}});
 $('#rf',s).addEventListener('submit',async e=>{e.preventDefault();if(!blob)return toast('Erst aufnehmen oder Datei wählen');const fd=new FormData(e.target);
  const mid=nextId('m',MEDIA.keys());await putMedia(mid,{blob,mime:type||'audio/webm',caption:'',name:'aufnahme'});
  const rec={id:nextId('g',G.keys()),_mod:'neu',erstellt:new Date().toISOString(),titel:(fd.get('titel')||'Aufnahme').trim(),typ:'erzaehlung',jahr:'',quelle:'',erzaehlt:(fd.get('erzaehlt')||'').trim(),text:'',personen:ppl.slice(),bilder:[],anhang:[{typ:'audio',m:mid,titel:''}],entwurf:true,privat:false};
  D.geschichten.push(rec);await saveD();index();closeSheet();location.hash='#geschichte/'+rec.id;toast('Entwurf gespeichert')})}

/* ---------- Formulare ---------- */
function personOpts(sel,excl){return`<option value="">–</option>`+D.personen.filter(x=>x.id!==excl).sort(byName).map(x=>`<option value="${x.id}" ${x.id===sel?'selected':''}>${esc(nm(x))}${life(x)?` (${esc(life(x))})`:''}</option>`).join('')}
const linkSel=t=>`<select class="lsel" data-t="${t}" aria-label="Verlinken"><option value="">Person oder Geschichte verlinken …</option><optgroup label="Personen">${D.personen.slice().sort(byName).map(x=>`<option value="${x.id}">${esc(nm(x))}</option>`).join('')}</optgroup><optgroup label="Geschichten">${D.geschichten.map(g=>`<option value="${g.id}">${esc(g.titel)}</option>`).join('')}</optgroup></select>`;
function bindLinkSel(s){$$('.lsel',s).forEach(sel=>sel.addEventListener('change',()=>{const ta=$(`[name="${sel.dataset.t}"]`,s),p=P.get(sel.value),g=G.get(sel.value);if(!p&&!g)return;const ins=p?`[[${p.id}|${nm(p)}]]`:`[[${g.id}|${g.titel}]]`,a=ta.selectionStart??ta.value.length;ta.value=ta.value.slice(0,a)+ins+ta.value.slice(ta.selectionEnd??a);sel.value='';ta.focus()}))}
const PEND=new Map();const newMid=()=>nextId('m',[...MEDIA.keys(),...PEND.keys()]);
const thumbOf=(id,typ)=>{const o=PEND.get(id)||MEDIA.get(id);if(!o)return'';const k=typ||mkind(id);const src=o.src||(o.blob?(o._u||(o._u=URL.createObjectURL(o.blob))):'');
 return k==='bild'?`<img src="${src}" alt="">`:`<span class="tph">${ic(k==='audio'?'head':k==='video'?'film':'clip')}</span>`};
const typOfFile=f=>f.type.startsWith('image/')?'bild':f.type.startsWith('video/')?'video':f.type.startsWith('audio/')?'audio':'datei';
function reopenSheet(s){const ov=$('#ov');ov.innerHTML='<div class="scrim" data-act="scrim"></div>';ov.appendChild(s);ov.classList.add('open');document.body.classList.add('noscroll')}
const attButtons=host=>`<div class="thumbs" id="${host}"></div><div class="btnrow"><button type="button" class="btn ghost sm" data-x="add">${ic('clip','s')} Foto/Video</button><button type="button" class="btn ghost sm" data-x="aud">${ic('head','s')} Audio</button><button type="button" class="btn ghost sm" data-x="file">${ic('clip','s')} Datei</button><button type="button" class="btn ghost sm" data-x="rec">${ic('mic','s')} Aufnehmen</button><button type="button" class="btn ghost sm" data-x="link">${ic('link','s')} Link</button></div><div class="xrec"></div>`;
function attEditor(s,anh,host){const draw=()=>{$('#'+host,s).innerHTML=anh.map((a,i)=>`<div class="th">${a.typ==='link'?`<span class="tph">${ic('link')}</span>`:thumbOf(a.m,a.typ)}<input data-xi="${i}" value="${esc(a.titel||(a.typ==='link'?a.url:((PEND.get(a.m)||MEDIA.get(a.m)||{}).name||'')))}" placeholder="Beschriftung"><button type="button" class="x" data-x="del" data-i="${i}" aria-label="Entfernen">✕</button></div>`).join('')};draw();
 s.addEventListener('input',e=>{if(e.target.dataset.xi)anh[+e.target.dataset.xi].titel=e.target.value});
 s.addEventListener('click',async e=>{const b=e.target.closest('[data-x]');if(!b)return;const f=b.dataset.x;
  if(f==='del'){anh.splice(+b.dataset.i,1);draw()}
  if(f==='add'||f==='aud'||f==='file'){for(const x of await pickFiles(f==='add'?'image/*,video/*':f==='aud'?'audio/*':'*/*',true)){const mid=newMid();PEND.set(mid,await fileToMedia(x));anh.push({typ:typOfFile(x),m:mid,titel:''})}draw()}
  if(f==='link'){const r=await ask({title:'Link hinzufügen',fields:[{name:'url',label:'Adresse',ph:'https://…'},{name:'titel',label:'Beschriftung'}],ok:'Hinzufügen'});reopenSheet(s);if(r&&r.url){anh.push({typ:'link',url:/^https?:\/\//.test(r.url)?r.url:'https://'+r.url,titel:r.titel});draw()}}
  if(f==='rec')recorder($('.xrec',s),(blob,type)=>{const mid=newMid();PEND.set(mid,{blob,mime:type,caption:'',name:'aufnahme'});anh.push({typ:'audio',m:mid,titel:''});draw()})})}
async function savePending(used){for(const[mid,m]of PEND)if(used.has(mid)){delete m._u;await putMedia(mid,m)}PEND.clear()}
/* Vorlage für neue Personen: leere Zeilen werden beim Speichern entfernt */
const TPL='Auch geschrieben: …\nGetauft am … in ….\nHeiratete am … in ….\n• Wohnorte: …\n• Kirchengemeinde: …\n• Offene Fragen: …';
const TPLL=TPL.split('\n');
/* nicht ausgefüllte Teile der Vorlage entfernen: ganze Zeilen und Reste wie „in …“ */
const stripTpl=t=>String(t||'').split('\n').filter(l=>!TPLL.includes(l)).map(l=>l.replace(/\s*\b(am|in|mit)\s+…/g,'').replace(/\s*…\s*/g,' ').replace(/\s+([.,;])/g,'$1').trimEnd())
 .filter(l=>!/^(Auch geschrieben:|Getauft\.?|Heiratete\.?|• (Wohnorte|Kirchengemeinde|Offene Fragen):)\s*\.?$/.test(l.trim())).join('\n').replace(/\n{3,}/g,'\n\n').trim();
const placeList=()=>`<datalist id="dlorte">${[...new Set([...D.personen.flatMap(p=>[p.gebOrt,p.todOrt]),...D.geschichten.flatMap(g=>g.orte||[]),...(D.orte||[]).map(o=>o.name)].filter(Boolean))].sort().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
function personForm(id,link){const o=id?P.get(id):null;const p=o?JSON.parse(JSON.stringify(o)):{vorname:'',nachname:'',geburtsname:'',geschlecht:'?',geb:'',gebOrt:'',tod:'',todOrt:'',lebend:false,beruf:'',vater:null,mutter:null,partner:[],notiz:TPL,quelle:'',anekdoten:[],fotos:[],anhang:[],privat:false};
 const of=link&&P.get(link.of);
 if(of){const fam=of.geburtsname||of.nachname||'';/* Nachname der Herkunftsfamilie: bei Frauen der Geburtsname */
  if(link.rolle==='vater'){p.geschlecht='m';p.nachname=fam}
  if(link.rolle==='mutter'){p.geschlecht='w';const fa=P.get(of.vater);p.nachname=(fa&&fa.nachname)||fam}
  if(link.rolle==='partner'){p.partner=[of.id];p.geschlecht=of.geschlecht==='m'?'w':of.geschlecht==='w'?'m':'?';if(p.geschlecht==='w')p.nachname=of.nachname||''}
  if(link.rolle==='kind'){const pa=(of.partner||[])[0];if(of.geschlecht==='w'){p.mutter=of.id;p.vater=pa||null}else{p.vater=of.id;p.mutter=pa||null}p.nachname=(P.get(p.vater)||of).nachname||''}}
 const anek=p.anekdoten||[],fotos=p.fotos||[],anh=p.anhang||[],prt=(p.partner||[]).filter(x=>P.has(x)),ber=(p.beruf||'').split(/\s*;\s*/).filter(Boolean);if(!ber.length)ber.push('');PEND.clear();
 const title=id?'Person bearbeiten':of?`${{vater:'Vater',mutter:'Mutter',partner:'Partner/in',kind:'Kind'}[link.rolle]} von ${nm(of)}`:'Neue Person';
 const s=sheet(`<div class="shead"><h3>${esc(title)}</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <form class="form" id="pf" autocomplete="off">
 <div class="row2"><label>Vorname<input name="vorname" value="${esc(p.vorname)}"></label><label>Nachname<input name="nachname" value="${esc(p.nachname)}"></label></div>
 <div class="row2"><label>Geburtsname<input name="geburtsname" value="${esc(p.geburtsname)}"></label><label>Geschlecht<select name="geschlecht">${[['m','männlich'],['w','weiblich'],['d','divers'],['?','unbekannt']].map(([v,l])=>`<option value="${v}" ${p.geschlecht===v?'selected':''}>${l}</option>`).join('')}</select></label></div>
 <div class="row2"><label>Geboren<input name="geb" value="${esc(p.geb)}" placeholder="12.03.1890, ca. 1830"></label><label>in<input name="gebOrt" value="${esc(p.gebOrt)}" list="dlorte"></label>${placeList()}</div>
 <div class="row2"><label>Gestorben<input name="tod" value="${esc(p.tod)}"></label><label>in<input name="todOrt" value="${esc(p.todOrt)}" list="dlorte"></label></div>
 <label class="chk"><input type="checkbox" name="lebend" ${p.lebend?'checked':''}> lebt</label>
 <fieldset><legend>Berufe</legend><div id="bfs" class="stack"></div><button type="button" class="btn ghost sm" data-f="addB">${ic('plus','s')} weiterer Beruf</button></fieldset>
 <div class="row2"><label>Vater<select name="vater">${personOpts(p.vater,id)}</select></label><label>Mutter<select name="mutter">${personOpts(p.mutter,id)}</select></label></div>
 <fieldset><legend>Partner/innen <small>– Reihenfolge der Beziehungen (+, ++), mit ↑ ändern</small></legend><div class="links" id="ppl"></div><select id="ppadd"><option value="">Partner/in hinzufügen …</option>${personOpts(null,id).replace('<option value="">–</option>','')}</select></fieldset>
 <label>Leben (Kurzbiografie)<textarea name="notiz" rows="${o?5:8}">${esc(p.notiz)}</textarea></label>${linkSel('notiz')}<small>Verlinken: An die Stelle im Text tippen, dann oben eine Person oder Geschichte wählen. Eingefügt wird z. B. <code>[[n4|Heinrich]]</code> – im Profil wird daraus ein antippbarer Name. Den Teil nach dem | kannst du ändern, z. B. in „Opa“.</small>
 <fieldset><legend>Porträtfotos <small>– das erste erscheint im Baum</small></legend><div class="thumbs" id="fth"></div><button type="button" class="btn ghost sm" data-f="addFoto">${ic('camera','s')} Foto wählen</button></fieldset>
 <fieldset><legend>Weitere Anhänge <small>– Dokumente, Urkunden, Videos, Aufnahmen, Links</small></legend>${attButtons('pat')}</fieldset>
 <fieldset><legend>Anekdoten</legend><div id="anek"></div><button type="button" class="btn ghost sm" data-f="addAnek">${ic('plus','s')} Anekdote</button></fieldset>
 <label>Quellen<textarea name="quelle" rows="2" placeholder="Kirchenbuch, Urkunde, Erzählung …">${esc(p.quelle)}</textarea></label>
 <label class="chk"><input type="checkbox" name="privat" ${p.privat?'checked':''}> ${ic('lock','s')} privat – wird nicht mit der Familie geteilt</label>
 <div class="btns sticky"><button type="button" class="btn ghost" data-act="close">Abbrechen</button><button class="btn pri" type="submit">Speichern</button></div></form>`,'full');
 const drawA=()=>{$('#anek',s).innerHTML=anek.map((a,i)=>`<div class="arow"><textarea data-ai="${i}" data-k="text" rows="2" placeholder="Was wird erzählt?">${esc(a.text)}</textarea><div class="rr"><input data-ai="${i}" data-k="von" value="${esc(a.von||'')}" placeholder="erzählt von"><button type="button" class="ib" data-f="delAnek" data-i="${i}" aria-label="Entfernen">${ic('close','s')}</button></div></div>`).join('')};
 const drawF=()=>{$('#fth',s).innerHTML=fotos.map((m,i)=>`<div class="th">${thumbOf(m,'bild')}<input data-fi="${i}" value="${esc((PEND.get(m)||MEDIA.get(m)||{}).caption||'')}" placeholder="Bildunterschrift"><button type="button" class="x" data-f="delFoto" data-i="${i}" aria-label="Entfernen">✕</button></div>`).join('')};
 const drawP=()=>{$('#ppl',s).innerHTML=prt.map((x,i)=>`<span class="plk">${avatar(P.get(x),30)}<span>${esc(nm(P.get(x)))} <small>${'+'.repeat(i+1)}</small></span>${i?`<button type="button" class="ib" data-f="pup" data-i="${i}" aria-label="Nach oben">↑</button>`:''}<button type="button" class="ib" data-f="pdel" data-i="${i}" aria-label="Entfernen">${ic('close','s')}</button></span>`).join('')||'<small>noch keine</small>'};
 const drawB=()=>{$('#bfs',s).innerHTML=ber.map((b,i)=>`<div class="rr"><input data-bi="${i}" value="${esc(b)}" placeholder="z. B. Landwirt (bis 1950)">${ber.length>1?`<button type="button" class="ib" data-f="bdel" data-i="${i}" aria-label="Entfernen">${ic('close','s')}</button>`:''}</div>`).join('')};
 $('#ppadd',s).addEventListener('change',e=>{if(e.target.value&&!prt.includes(e.target.value))prt.push(e.target.value);e.target.value='';drawP()});
 drawA();drawF();drawP();drawB();bindLinkSel(s);attEditor(s,anh,'pat');
 s.addEventListener('input',e=>{const t=e.target;if(t.dataset.bi)ber[+t.dataset.bi]=t.value;if(t.dataset.ai)anek[t.dataset.ai][t.dataset.k]=t.value;if(t.dataset.fi){const m=fotos[+t.dataset.fi];const ob=PEND.get(m)||{...MEDIA.get(m)};ob.caption=t.value;PEND.set(m,ob)}});
 s.addEventListener('click',async e=>{const b=e.target.closest('[data-f]');if(!b)return;const f=b.dataset.f;
  if(f==='addAnek'){anek.push({text:'',von:''});drawA();$$('#anek textarea',s).pop().focus()}if(f==='delAnek'){anek.splice(+b.dataset.i,1);drawA()}
  if(f==='addB'){ber.push('');drawB();$$('#bfs input',s).pop().focus()}if(f==='bdel'){ber.splice(+b.dataset.i,1);drawB()}
  if(f==='pup'){const i=+b.dataset.i;[prt[i-1],prt[i]]=[prt[i],prt[i-1]];drawP()}if(f==='pdel'){prt.splice(+b.dataset.i,1);drawP()}
  if(f==='addFoto'){for(const x of await pickFiles('image/*',true)){const mid=newMid();PEND.set(mid,{src:await readImage(x),caption:''});fotos.push(mid)}drawF()}if(f==='delFoto'){fotos.splice(+b.dataset.i,1);drawF()}});
 $('#pf',s).addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),v=k=>(fd.get(k)||'').trim();
  if(!v('vorname')&&!v('nachname')){toast('Bitte mindestens einen Namen eintragen');return}
  const rec=o||{id:nextId('n',P.keys()),_mod:'neu'};
  Object.assign(rec,{vorname:v('vorname'),nachname:v('nachname'),geburtsname:v('geburtsname'),geschlecht:v('geschlecht'),geb:v('geb'),gebOrt:v('gebOrt'),tod:v('tod'),todOrt:v('todOrt'),lebend:fd.get('lebend')==='on',beruf:ber.map(x=>x.trim()).filter(Boolean).join('; '),vater:v('vater')||null,mutter:v('mutter')||null,notiz:stripTpl(v('notiz')),quelle:v('quelle'),privat:fd.get('privat')==='on',
   anekdoten:anek.filter(a=>a.text.trim()).map(a=>({text:a.text.trim(),von:(a.von||'').trim()})),fotos:fotos.slice(),anhang:anh.slice()});
  const old=(o&&o.partner)||[];rec.partner=prt.slice();
  await savePending(new Set([...fotos,...anh.map(a=>a.m)]));
  if(o)markMod(rec);else D.personen.push(rec);P.set(rec.id,rec);
  for(const x of D.personen){if(x.id===rec.id)continue;const has=(x.partner||[]).includes(rec.id),should=rec.partner.includes(x.id);
   if(should&&!has){x.partner=[...(x.partner||[]),rec.id];markMod(x)}if(!should&&has&&old.includes(x.id)){x.partner=x.partner.filter(y=>y!==rec.id);markMod(x)}}
  if(of&&!o){if(link.rolle==='vater'){of.vater=rec.id;markMod(of)}if(link.rolle==='mutter'){of.mutter=rec.id;markMod(of)}}
  if(!D.meta.proband)D.meta.proband=rec.id;
  await saveD();index();closeSheet();if(!o&&!link&&CUR.r!=='baum')location.hash='#person/'+rec.id;else rerender();toast('Gespeichert')})}
function storyForm(id){const o=id?G.get(id):null;const g=o?JSON.parse(JSON.stringify(o)):{titel:'',typ:'erzaehlung',jahr:'',quelle:'',erzaehlt:'',text:'',personen:[],bilder:[],anhang:[],privat:false,entwurf:false};
 const ppl=g.personen||[],bilder=g.bilder||[],anh=g.anhang||[],orte=g.orte||[];PEND.clear();
 const s=sheet(`<div class="shead"><h3>${id?'Geschichte bearbeiten':'Neue Geschichte'}</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <form class="form" id="sf" autocomplete="off"><label>Titel<input name="titel" value="${esc(g.titel)}"></label>
 <div class="row2"><label>Art<select name="typ">${Object.entries(TYP).map(([k,[,l]])=>`<option value="${k}" ${g.typ===k?'selected':''}>${l}</option>`).join('')}</select></label><label>Jahr<input name="jahr" value="${esc(g.jahr)}" placeholder="1946"></label></div>
 <div class="row2"><label>Erzählt von<input name="erzaehlt" value="${esc(g.erzaehlt)}"></label><label>Quelle<input name="quelle" value="${esc(g.quelle)}" placeholder="Archiv, Signatur"></label></div>
 <fieldset><legend>Titelbilder <small>– oben über dem Text und als Vorschau, am besten 1–3</small></legend><div class="thumbs" id="sth"></div><button type="button" class="btn ghost sm" data-f="addTitle">${ic('camera','s')} Bild wählen</button></fieldset>
 <label>Text<textarea name="text" rows="10" placeholder="Leerzeile = neuer Absatz, > am Zeilenanfang = Zitat">${esc(g.text)}</textarea></label>${linkSel('text')}
 <fieldset><legend>Anhang <small>– unter dem Text: weitere Fotos, Videos, Aufnahmen, Dokumente, Links</small></legend>${attButtons('sat')}</fieldset>
 <fieldset><legend>Orte <small>– erscheinen auf der Karte</small></legend><div class="links" id="sorte"></div><div class="rr"><input id="soin" list="dlorte" placeholder="Ort eingeben, z. B. Rhynern"><button type="button" class="btn sm" data-f="oadd">Hinzufügen</button></div>${placeList()}</fieldset>
 <fieldset><legend>Personen</legend><div class="links" id="sp"></div><select id="spadd"><option value="">Person hinzufügen …</option>${D.personen.slice().sort(byName).map(x=>`<option value="${x.id}">${esc(nm(x))}</option>`).join('')}</select></fieldset>
 <label class="chk"><input type="checkbox" name="entwurf" ${g.entwurf?'checked':''}> ${ic('draft','s')} Entwurf – noch nicht fertig</label>
 <label class="chk"><input type="checkbox" name="privat" ${g.privat?'checked':''}> ${ic('lock','s')} privat – wird nicht mit der Familie geteilt</label>
 <div class="btns sticky"><button type="button" class="btn ghost" data-act="close">Abbrechen</button><button class="btn pri" type="submit">Speichern</button></div></form>`,'full');
 const drawP=()=>{$('#sp',s).innerHTML=ppl.map((x,i)=>P.get(x)?`<button type="button" class="plk" data-f="delP" data-i="${i}">${avatar(P.get(x),30)}<span>${esc(nm(P.get(x)))} ✕</span></button>`:'').join('')};
 const cap=m=>esc((PEND.get(m)||MEDIA.get(m)||{}).caption||'');
 const drawT=()=>{$('#sth',s).innerHTML=bilder.map((m,i)=>`<div class="th">${thumbOf(m,'bild')}<input data-ti="${i}" value="${cap(m)}" placeholder="Bildunterschrift"><button type="button" class="x" data-f="delT" data-i="${i}" aria-label="Entfernen">✕</button></div>`).join('')};
 const drawO=()=>{$('#sorte',s).innerHTML=orte.map((x,i)=>`<button type="button" class="plk add" data-f="odel" data-i="${i}">${ic('pin','s')} ${esc(x)} ✕</button>`).join('')};
 const addO=()=>{const v=$('#soin',s).value.trim();if(v&&!orte.some(o=>normOrt(o)===normOrt(v)))orte.push(v);$('#soin',s).value='';drawO()};
 $('#soin',s).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addO()}});
 drawP();drawT();drawO();bindLinkSel(s);attEditor(s,anh,'sat');
 $('#spadd',s).addEventListener('change',e=>{if(e.target.value&&!ppl.includes(e.target.value))ppl.push(e.target.value);e.target.value='';drawP()});
 s.addEventListener('input',e=>{const t=e.target;if(t.dataset.ti){const m=bilder[+t.dataset.ti];const ob=PEND.get(m)||{...MEDIA.get(m)};ob.caption=t.value;PEND.set(m,ob)}});
 s.addEventListener('click',async e=>{const b=e.target.closest('[data-f]');if(!b)return;const f=b.dataset.f;
  if(f==='delP'){ppl.splice(+b.dataset.i,1);drawP()}if(f==='delT'){bilder.splice(+b.dataset.i,1);drawT()}if(f==='oadd')addO();if(f==='odel'){orte.splice(+b.dataset.i,1);drawO()}
  if(f==='addTitle'){for(const x of await pickFiles('image/*',true)){const mid=newMid();PEND.set(mid,{src:await readImage(x),caption:''});bilder.push(mid)}drawT()}});
 $('#sf',s).addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),v=k=>(fd.get(k)||'').trim();if(!v('titel')){toast('Bitte einen Titel eintragen');return}
  if($('#soin',s).value.trim())addO();const rec=o||{id:nextId('g',G.keys()),_mod:'neu',erstellt:new Date().toISOString()};Object.assign(rec,{orte:orte.slice(),titel:v('titel'),typ:v('typ'),jahr:v('jahr'),erzaehlt:v('erzaehlt'),quelle:v('quelle'),text:fd.get('text')||'',personen:ppl.slice(),bilder:bilder.slice(),anhang:anh.slice(),privat:fd.get('privat')==='on',entwurf:fd.get('entwurf')==='on'});
  await savePending(new Set([...bilder,...anh.map(a=>a.m)]));
  if(o)markMod(rec);else D.geschichten.push(rec);await saveD();index();closeSheet();if(!o)location.hash='#geschichte/'+rec.id;else rerender();toast('Gespeichert')})}
/* Eigene "Wusstest du?"-Einträge */
function factForm(id){const o=id?D.fakten.find(f=>f.id===id):null;
 const s=sheet(`<div class="shead"><h3>${o?'Eintrag bearbeiten':'Wusstest du?'}</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <form class="form" id="ff"><label>Text<textarea name="text" rows="4" placeholder="z. B. Opa Heinrich hat nie einen Führerschein gemacht.">${esc(o?o.text:'')}</textarea></label>${linkSel('text')}
 <div class="btns">${o?`<button type="button" class="btn ghost" data-f="del" style="color:var(--bad);margin-right:auto">Löschen</button>`:''}<button type="button" class="btn ghost" data-act="close">Abbrechen</button><button class="btn pri" type="submit">Speichern</button></div></form>`);
 bindLinkSel(s);setTimeout(()=>$('textarea',s).focus(),60);
 s.addEventListener('click',async e=>{if(e.target.closest('[data-f="del"]')){D.fakten=D.fakten.filter(f=>f!==o);if(o._mod!=='neu')D.geloescht.push(o.id);await commit();toast('Gelöscht')}});
 $('#ff',s).addEventListener('submit',async e=>{e.preventDefault();const t=(new FormData(e.target).get('text')||'').trim();if(!t)return toast('Bitte einen Text eintragen');
  if(o){o.text=t;markMod(o)}else{D.fakten.push({id:nextId('f',D.fakten.map(f=>f.id)),text:t,_mod:'neu'});factI=D.fakten.length*2-2}await commit();toast('Gespeichert')})}
