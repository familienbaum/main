/* ---------- Ansicht pro Gerät ----------
 „Ich bin …“: Ausgangsperson nur für dieses Gerät (Baum, Nummern, Bezeichnungen wie „Onkel“).
 Die Ausgangsperson der Familie (D.meta.proband) bleibt für alle anderen gleich. */
ACT.ichBin=({id})=>{if(id&&id===D.meta.proband&&!S.ichBin){toast('Das ist schon die Ausgangsperson');return}
 S.ichBin=id&&id!==D.meta.proband?id:null;saveS();closeSheet();index();rerender();toast(S.ichBin?'Ansicht aus Sicht von '+nm(P.get(id)):'Ansicht wie für die ganze Familie')};
function ichBinFeld(){const cur=S.ichBin&&P.has(S.ichBin)?S.ichBin:'';const pr=P.get(D.meta.proband);
 return`<label>Ich bin …<select data-ich>${`<option value="">– ${pr?esc(nm(pr))+' (Ausgangsperson der Familie)':'wie für alle'}</option>`}${[...D.personen].filter(p=>!p.versteckt||p.id===cur).sort((a,b)=>nm(a).localeCompare(nm(b),'de')).map(p=>`<option value="${p.id}" ${p.id===cur?'selected':''}>${esc(nm(p))}${p.geb?` (* ${esc(String(p.geb).slice(-4))})`:''}</option>`).join('')}</select><small>Nur auf diesem Gerät: Baum, Nummern und Bezeichnungen aus deiner Sicht.</small></label>`}
document.addEventListener('change',e=>{const s=e.target.closest('[data-ich]');if(s)ACT.ichBin({id:s.value||null})});

/* Ansehen oder Bearbeiten: Standard für Admins (Token) = Bearbeiten, für alle anderen = nur Ansehen.
 Im Ansehen-Modus verschwinden alle Knöpfe, die Daten ändern (CSS: body.ansehen), und die Aktionen sind gesperrt. */
const BEARB_ACTS=['editPerson','newPerson','addMenu','editStory','newStory','delPerson','delStory','editFact','addFotoP','recordFor','wappen','setProband','toggleHide','toggleHideG','finishStory','qUnknown','orte','imp','expMod','freigaben'];
const bearbeiten=()=>FREI?false:S.bearbeiten!=null?!!S.bearbeiten:(typeof isAdmin==='function'&&isAdmin());
function modusKlasse(){document.body.classList.toggle('ansehen',!bearbeiten())}
for(const k of BEARB_ACTS){const f=ACT[k];if(f)ACT[k]=(...a)=>{if(!bearbeiten())return;return f(...a)}}
ACT.modus=()=>{S.bearbeiten=!bearbeiten();saveS();modusKlasse();closeSheet();rerender();toast(bearbeiten()?'Bearbeiten an':'Nur ansehen')};
function modusFeld(){if(FREI)return'';return`<label class="sw"><span>Bearbeiten<small style="display:block;font-weight:400" class="muted">${isAdmin()?'Aus = so sehen es Oma & Co.':'Eigene Ergänzungen bleiben auf diesem Gerät, bis du sie sendest'}</small></span><input type="checkbox" data-modus ${bearbeiten()?'checked':''}></label>`}
document.addEventListener('change',e=>{if(e.target.closest('[data-modus]'))ACT.modus()});
modusKlasse();

/* ---------- Tastenkürzel (Laptop, iPad mit Tastatur) ----------
 Ergänzt die Kürzel im Baum/in der Zeitleiste (+ − 0, Pfeile = verschieben, Umschalt = weiter) in 9_start.js. */
const KUERZEL=[['Überall',[['1 … 5','Start · Baum · Personen · Geschichten · Zeit'],['I','Info & Einstellungen'],['/','Suchen'],['N','Neue Person (in Geschichten: neue Geschichte) – nur beim Bearbeiten'],['⌫','Zurück'],['Esc','Fenster schließen'],['?','Diese Übersicht']]],
 ['Baum und Zeitleiste',[['+ / −','Zoomen'],['0','Alles zeigen'],['Pfeile','Verschieben (mit ⇧ weiter)'],['A','Ansicht-Menü'],['/','Person suchen und hinspringen']]],
 ['Person',[['← / →','Vorige / nächste Person (nach Nummer)'],['V / M','Vater / Mutter'],['P','Partner/in'],['K','Erstes Kind'],['B','Im Stammbaum zeigen'],['E','Bearbeiten']]],
 ['Geschichte',[['← / →','Vorige / nächste Geschichte'],['E','Bearbeiten']]]];
const kuerzelHtml=()=>KUERZEL.map(([t,l])=>`<h4 style="margin:12px 0 4px">${t}</h4><dl class="keys">${l.map(([k,v])=>`<dt><kbd>${k}</kbd></dt><dd>${v}</dd>`).join('')}</dl>`).join('');
ACT.kuerzel=()=>sheet(`<div class="shead"><h3>Tastenkürzel</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>${kuerzelHtml()}`);
function folgePerson(id,d){const ps=D.personen.filter(p=>vis(p.id)).sort((a,b)=>numSort(a.id,b.id)||byName(a,b));const i=ps.findIndex(p=>p.id===id);return ps[(i+d+ps.length)%ps.length]}
function folgeGeschichte(id,d){const pos=new Map(D.geschichten.map((g,i)=>[g.id,i])),neu=g=>g.erstellt||String(pos.get(g.id)).padStart(6,'0');
 const gs=D.geschichten.filter(visG);if(S.gsort==='jahr')gs.sort((a,b)=>(yr(a.jahr)||9999)-(yr(b.jahr)||9999));else gs.sort((a,b)=>neu(b)>neu(a)?1:neu(b)<neu(a)?-1:pos.get(b.id)-pos.get(a.id));
 const i=gs.findIndex(g=>g.id===id);return gs[(i+d+gs.length)%gs.length]}
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName||'')||e.target.isContentEditable||$('#ov').classList.contains('open'))return;
 const k=e.key,r=CUR.r,id=CUR.id,go=h=>{e.preventDefault();location.hash=h};
 const tabs={'1':'#start','2':'#baum','3':'#personen','4':'#geschichten','5':'#zeit'};
 if(tabs[k])return go(tabs[k]);
 if(k==='i'||k==='I')return go('#info');
 if(k==='?'){e.preventDefault();return ACT.kuerzel()}
 if(k==='Backspace'){e.preventDefault();return history.length>1?history.back():(location.hash='#start')}
 if(k==='/'){e.preventDefault();if(r==='baum'){ACT.tmenu();setTimeout(()=>{const s=$('#ts');if(s)s.focus()},60);return}
  if(r==='geschichten'||r==='geschichte'){if(r!=='geschichten')location.hash='#geschichten';setTimeout(()=>{const s=$('#gq');if(s)s.focus()},80);return}
  if(r!=='personen')location.hash='#personen';setTimeout(()=>{const s=$('#q');if(s)s.focus()},80);return}
 if((k==='n'||k==='N')&&bearbeiten()){e.preventDefault();return r==='geschichten'||r==='geschichte'?ACT.newStory():ACT.newPerson({})}
 if(r==='baum'&&(k==='a'||k==='A')){e.preventDefault();return ACT.tmenu()}
 if(r==='person'&&P.has(id)){const p=P.get(id),zu=x=>x&&P.has(x)&&vis(x)?go('#person/'+x):toast('Nicht vorhanden');
  if(k==='ArrowLeft'||k==='ArrowRight'){const n=folgePerson(id,k==='ArrowLeft'?-1:1);return n&&go('#person/'+n.id)}
  if(k==='v'||k==='V')return zu(p.vater);if(k==='m'||k==='M')return zu(p.mutter);if(k==='p'||k==='P')return zu((p.partner||[])[0]);
  if(k==='k'||k==='K')return zu((KIDS.get(id)||[])[0]);if(k==='b'||k==='B'){e.preventDefault();return ACT.showInTree({id})}
  if((k==='e'||k==='E')&&bearbeiten()){e.preventDefault();return ACT.editPerson({id})}}
 if(r==='geschichte'&&G.has(id)){if(k==='ArrowLeft'||k==='ArrowRight'){const n=folgeGeschichte(id,k==='ArrowLeft'?-1:1);return n&&go('#geschichte/'+n.id)}
  if((k==='e'||k==='E')&&bearbeiten()){e.preventDefault();return ACT.editStory({id})}}});
