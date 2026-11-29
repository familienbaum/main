/* ---------- Ansicht pro Gerät ----------
 „Ich bin …“: Ausgangsperson nur für dieses Gerät (Baum, Nummern, Bezeichnungen wie „Onkel“).
 Die Ausgangsperson der Familie (D.meta.proband) bleibt für alle anderen gleich. */
ACT.ichBin=({id})=>{if(id&&id===D.meta.proband&&!S.ichBin){toast('Das ist schon die Ausgangsperson');return}
 S.ichBin=id&&id!==D.meta.proband?id:null;saveS();closeSheet();index();rerender();toast(S.ichBin?'Ansicht aus Sicht von '+nm(P.get(id)):'Ansicht wie für die ganze Familie')};
function ichBinFeld(){const cur=S.ichBin&&P.has(S.ichBin)?S.ichBin:'';const pr=P.get(D.meta.proband);
 return`<label>Ich bin …<select data-ich>${`<option value="">– ${pr?esc(nm(pr))+' (Ausgangsperson der Familie)':'wie für alle'}</option>`}${[...D.personen].filter(p=>!p.versteckt||p.id===cur).sort((a,b)=>nm(a).localeCompare(nm(b),'de')).map(p=>`<option value="${p.id}" ${p.id===cur?'selected':''}>${esc(nm(p))}${p.geb?` (* ${esc(String(p.geb).slice(-4))})`:''}</option>`).join('')}</select><small>Nur auf diesem Gerät: Baum, Nummern und Bezeichnungen aus deiner Sicht.</small></label>`}
document.addEventListener('change',e=>{const s=e.target.closest('[data-ich]');if(s)ACT.ichBin({id:s.value||null})});
