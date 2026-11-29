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
const BEARB_ACTS=['editPerson','newPerson','addMenu','editStory','newStory','delPerson','delStory','editFact','addFotoP','recordFor','wappen','setProband','toggleHide','toggleHideG','finishStory','qUnknown','orte','imp','expMod'];
const bearbeiten=()=>S.bearbeiten!=null?!!S.bearbeiten:(typeof isAdmin==='function'&&isAdmin());
function modusKlasse(){document.body.classList.toggle('ansehen',!bearbeiten())}
for(const k of BEARB_ACTS){const f=ACT[k];if(f)ACT[k]=(...a)=>{if(!bearbeiten())return;return f(...a)}}
ACT.modus=()=>{S.bearbeiten=!bearbeiten();saveS();modusKlasse();closeSheet();rerender();toast(bearbeiten()?'Bearbeiten an':'Nur ansehen')};
function modusFeld(){return`<label class="sw"><span>Bearbeiten<small style="display:block;font-weight:400" class="muted">${isAdmin()?'Aus = so sehen es Oma & Co.':'Eigene Ergänzungen bleiben auf diesem Gerät, bis du sie sendest'}</small></span><input type="checkbox" data-modus ${bearbeiten()?'checked':''}></label>`}
document.addEventListener('change',e=>{if(e.target.closest('[data-modus]'))ACT.modus()});
modusKlasse();
