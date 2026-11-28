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
 syncDown(false).then(async()=>{if(isAdmin()&&await DB.get('kv','syncOffen'))planSync()})})();
