/* ---------- Pan & Zoom ----------
 Grenzen: Inhalt kann nicht aus dem Bild geschoben werden; kleinster Zoom = alles sichtbar. */
let PZ=null;
function panzoom(svg,g,onTap,key,opt={}){const st={x:0,y:0,s:1},pts=new Map();let last=null,start=null,downT=0,multi=false,bb=null;const MAX=opt.max||3;
 const PADT=70,PADB=16,PADL=12,PADR=70;
 const minS=()=>{if(!bb||!bb.width)return .06;const f=Math.min((svg.clientWidth-PADL-PADR)/bb.width,(svg.clientHeight-PADT-PADB)/bb.height);return Math.min(f*.95,.9)};
 const clamp=()=>{if(!bb||!bb.width)return;const vw=svg.clientWidth,vh=svg.clientHeight;
  for(const[ax,pos,size,v,p0,p1]of[['x',bb.x,bb.width,vw,PADL,PADR],['y',bb.y,bb.height,vh,PADT,PADB]]){const len=size*st.s,lo=st[ax]+pos*st.s;
   const room=v-p0-p1;const nl=len<=room?Math.min(Math.max(lo,p0),v-p1-len):Math.min(Math.max(lo,v-p1-len),p0);st[ax]+=nl-lo}};
 /* Zeichnen höchstens einmal pro Bildschirmbild (flüssiger beim Ziehen und Zoomen) */
 let raf=0;const draw=()=>{raf=0;g.setAttribute('transform',`translate(${st.x},${st.y}) scale(${st.s})`);if(opt.onApply)opt.onApply(st)};
 const apply=()=>{clamp();if(key)VSTATE[key]={...st};if(!svg.classList.contains('mv')){if(raf){cancelAnimationFrame(raf)}draw()}else if(!raf)raf=requestAnimationFrame(draw)};
 let wT;const mv=on=>svg.classList.toggle('mv',on);
 const snap=()=>{const a=[...pts.values()];if(!a.length)return null;if(a.length===1)return{n:1,x:a[0].x,y:a[0].y};return{n:2,x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
 const zoomAt=(cx,cy,f)=>{const r=svg.getBoundingClientRect(),px=cx-r.left,py=cy-r.top,ns=Math.min(MAX,Math.max(minS(),st.s*f));f=ns/st.s;st.x=px-(px-st.x)*f;st.y=py-(py-st.y)*f;st.s=ns;apply()};
 svg.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});mv(true);if(pts.size===1){start={x:e.clientX,y:e.clientY};downT=Date.now();multi=false}else multi=true;last=snap()});
 svg.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;if(pts.size===1&&start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>4){try{svg.setPointerCapture(e.pointerId)}catch(_){}}
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const now=snap();
  if(last&&now.n===last.n){st.x+=now.x-last.x;st.y+=now.y-last.y;apply();if(now.n===2&&last.d)zoomAt(now.x,now.y,now.d/last.d)}last=now});
 const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(!pts.size)mv(false);
  if(!pts.size&&e.type==='pointerup'&&!multi&&start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<12&&Date.now()-downT<900){
   const hit=document.elementFromPoint(e.clientX,e.clientY);const el=hit&&hit.closest&&hit.closest('[data-id],[data-ph],[data-story],[data-ort]');if(el)onTap(el)}
  last=snap()};
 svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
 svg.addEventListener('wheel',e=>{e.preventDefault();mv(true);clearTimeout(wT);wT=setTimeout(()=>mv(false),180);zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0018))},{passive:false});
 return{st,apply,
  bounds(){bb=g.getBBox()},
  pan(dx,dy){st.x+=dx;st.y+=dy;apply()},
  zoom(f){const r=svg.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,f)},
  fit(){if(!bb)bb=g.getBBox();if(!bb.width)return;const w=svg.clientWidth,h=svg.clientHeight;st.s=Math.min(1.1,(w-PADL-PADR)/bb.width,(h-PADT-PADB)/bb.height);st.x=PADL+((w-PADL-PADR)-bb.width*st.s)/2-bb.x*st.s;st.y=PADT+((h-PADT-PADB)-bb.height*st.s)/2-bb.y*st.s;apply()},
  place(cx,cy,s,sx,sy){st.s=Math.max(minS(),s);st.x=sx-cx*st.s;st.y=sy-cy*st.s;apply()},
  restore(){if(key&&VSTATE[key]){Object.assign(st,VSTATE[key]);apply();return true}return false}}}
function stageHTML(bar){return`<div class="stage"><div class="tbar">${bar}</div><svg class="cv" id="cv"><defs><filter id="sh" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#1c2a22" flood-opacity=".16"/></filter></defs><g id="cg"></g></svg>
 <div class="zoom"><button class="ib" data-act="zin" aria-label="Vergrößern">${ic('plus')}</button><button class="ib" data-act="zout" aria-label="Verkleinern">${ic('minus')}</button><button class="ib" data-act="zfit" aria-label="Alles zeigen">${ic('fit')}</button></div><div class="fbar" id="fbar"></div></div>`}
function sector(r1,r2,a1,a2){const p=(r,a)=>[(r*Math.cos(a*Math.PI/180)).toFixed(2),(r*Math.sin(a*Math.PI/180)).toFixed(2)];const[x1,y1]=p(r2,a1),[x2,y2]=p(r2,a2),[x3,y3]=p(r1,a2),[x4,y4]=p(r1,a1);const l=a2-a1>180?1:0;
 return`M${x1},${y1}A${r2},${r2} 0 ${l} 1 ${x2},${y2}L${x3},${y3}A${r1},${r1} 0 ${l} 0 ${x4},${y4}Z`}
function tapNode(el){if(el.dataset.id)quick(el.dataset.id);else if(el.dataset.ph&&bearbeiten()){const[r,of]=el.dataset.ph.split(':');personForm(null,{rolle:r,of})}else if(el.dataset.story)storyQuick(el.dataset.story);else if(el.dataset.ort)ortSheet(el.dataset.ort)}

/* ---------- Stammbaum-Layout ----------
 Das Layout rechnet in "Zeilen" (Generation) und "Breite" (Querachse). Stehend: Zeile = y, Breite = x.
 Seitlich: Zeile = x (oder Geburtsjahr), Breite = y. */
const CW=156,CH=60,GY=70,RH=CH+GY,SGX=78,PXY=7;
let FOCUS={mode:'all'},LAYOUT=null,PENDING=null;
function layoutFamily(root,o){const placed=new Map(),phs=[];const kk=o.kek,W=o.w,GX=o.gap;
 const blk=()=>({nodes:[],c:new Map()});
 const add=(b,n)=>{b.nodes.push(n);const r=b.c.get(n.row);b.c.set(n.row,r?[Math.min(r[0],n.x),Math.max(r[1],n.x+W)]:[n.x,n.x+W])};
 const shift=(b,dx)=>{if(!dx)return b;b.nodes.forEach(n=>n.x+=dx);for(const[r,v]of b.c)b.c.set(r,[v[0]+dx,v[1]+dx]);return b};
 const merge=(a,b)=>{b.nodes.forEach(n=>a.nodes.push(n));for(const[r,v]of b.c){const q=a.c.get(r);a.c.set(r,q?[Math.min(q[0],v[0]),Math.max(q[1],v[1])]:[...v])}return a};
 const lo=(a,b,gap)=>{let d=-Infinity;for(const[r,v]of b.c){const q=a.c.get(r);if(q)d=Math.max(d,q[1]+gap-v[0])}return d};
 const hi=(a,b,gap)=>{let d=Infinity;for(const[r,v]of b.c){const q=a.c.get(r);if(q)d=Math.min(d,q[0]-gap-v[1])}return d};
 const packR=(a,b,gap)=>{if(!a.nodes.length)return merge(a,b);const d=lo(a,b,gap);shift(b,d===-Infinity?0:d);return merge(a,b)};
 const mk=(id,row,cls)=>{const n={id,row,x:0,cls};if(id)placed.set(id,n);return n};
 const spousesOf=id=>o.spouses?(P.get(id).partner||[]).filter(s=>vis(s)&&!placed.has(s)&&!kk.has(s)):[];
 function desc(c,row){const B=blk(),n=mk(c,row,kk.has(c)?'':'coll');add(B,n);let x=W+GX;
  spousesOf(c).forEach(s=>{const sn=mk(s,row,'sp');sn.x=x;x+=W+GX;add(B,sn)});
  const spIds=B.nodes.slice(1).map(x=>x.id),oth=k=>{const q=P.get(k),o=q.vater===c?q.mutter:q.vater,i=spIds.indexOf(o);return i<0?99:i};
  const own=(KIDS.get(c)||[]).filter(k=>vis(k)&&!placed.has(k)).sort((a,b)=>oth(a)-oth(b));/* Kinder je Verbindung beieinander */
  const step=o.coll?B.nodes.slice(1).flatMap(sp=>(KIDS.get(sp.id)||[]).filter(k=>vis(k)&&!placed.has(k)&&!own.includes(k))):[];
  const kids=[...own,...step];
  if(kids.length){const K=blk();kids.forEach(k=>{if(!placed.has(k))packR(K,desc(k,row+1),GX)});const r=K.c.get(row+1);
   if(r){const sp=B.nodes[1];const cx=(sp?(n.x+sp.x)/2:n.x)+W/2;shift(K,cx-(r[0]+r[1])/2);merge(B,K)}}
  B.anchor=n;return B}
 function direct(id,side,row){if(side==='center'&&o.coll)return desc(id,row);const B=blk(),n=mk(id,row,'');
  const sps=o.coll?spousesOf(id):[],sn=[];if(side==='left'){let x=0;sps.forEach(s=>{const q=mk(s,row,'sp');q.x=x;x+=W+GX;add(B,q);sn.push(q)});n.x=x;add(B,n)}else{add(B,n);let x=W+GX;sps.forEach(s=>{const q=mk(s,row,'sp');q.x=x;x+=W+GX;add(B,q);sn.push(q)})}
  /* Kinder des Partners aus anderer Verbindung (Stiefverwandte) unter den Partner */
  for(const q of sn){const sk=(KIDS.get(q.id)||[]).filter(k=>vis(k)&&!placed.has(k)&&!(KIDS.get(id)||[]).includes(k));if(!sk.length)continue;
   const K=blk();sk.forEach(k=>packR(K,desc(k,row+1),GX));const r=K.c.get(row+1);shift(K,q.x+W/2-(r[0]+r[1])/2);
   for(const[rr,v]of K.c){const qq=B.c.get(rr);if(qq&&v[0]<qq[1]+GX&&v[1]>qq[0]-GX)shift(K,side==='left'?qq[0]-GX-v[1]:qq[1]+GX-v[0])}merge(B,K)}
  B.anchor=n;return B}
 function group(id,side,row){const me=P.get(id),rel=x=>{const q=P.get(x),v=q.vater&&q.vater===me.vater,m=q.mutter&&q.mutter===me.mutter;return v&&m?1:v?0:m?2:1};
  let mem=o.coll?groupOf(id).filter(x=>vis(x)).sort((a,b)=>rel(a)-rel(b)):[id];/* Halbgeschwister väterlicherseits links, mütterlicherseits rechts */
  if(side==='left')mem=[...mem.filter(x=>x!==id),id];else if(side==='right')mem=[id,...mem.filter(x=>x!==id)];
  const B=blk();let anchor=null;
  for(const m of mem){if(m!==id&&(placed.has(m)||kk.has(m)))continue;const b=m===id?direct(id,side,row):desc(m,row);if(m===id)anchor=b.anchor;packR(B,b,m===id?GX:GX+12)}
  B.anchor=anchor;return B}
 function ph(rolle,of,row){const B=blk(),n={id:null,row,x:0,ph:`${rolle}:${of}`,of};phs.push(n);add(B,n);B.anchor=n;return B}
 function build(id,side,row){const p=P.get(id);const Gb=group(id,side,row);
  const fa=vis(p.vater)&&!placed.has(p.vater)?p.vater:null,mo=vis(p.mutter)&&!placed.has(p.mutter)?p.mutter:null;
  if(!fa&&!mo)return Gb;
  if((o.maxGen&&(1-row)>=o.maxGen)||(o.collapsed&&o.collapsed.has(id))){if(Gb.anchor)Gb.anchor.cut=true;return Gb}
  const F=fa?build(fa,'left',row-1):(o.gaps?ph('vater',id,row-1):null);
  const M=mo?build(mo,'right',row-1):(o.gaps?ph('mutter',id,row-1):null);
  if(F&&M){const d=lo(F,M,GX+6);shift(M,d===-Infinity?F.anchor.x+W+GX-M.anchor.x:d)}
  const mid=()=>((F?F.anchor.x:M.anchor.x)+(M?M.anchor.x:F.anchor.x))/2+W/2;
  const r=Gb.c.get(row);let want=mid()-(r[0]+r[1])/2;
  let L=F?lo(F,Gb,GX+12):-Infinity,H=M?hi(M,Gb,GX+12):Infinity;
  if(L>H){shift(M,L-H);H=L;want=mid()-(r[0]+r[1])/2}
  shift(Gb,Math.min(Math.max(want,L),H));
  const B=blk();if(F)merge(B,F);merge(B,Gb);if(M)merge(B,M);B.anchor=Gb.anchor;return B}
 const B=o.mode==='desc'?desc(root,0):build(root,'center',0);
 return{nodes:B.nodes,placed,phs}}
/* Geburtsjahre für die Zeitachse: bekannte Jahre, sonst aus Kindern, Eltern, Partnern geschätzt */
function yearsFor(L){const Y=new Map(),est=new Set(),ns=L.nodes;
 for(const n of ns){if(!n.id)continue;const p=P.get(n.id);const y=yr(p.geb)||(yr(p.tod)?yr(p.tod)-65:null);if(y)Y.set(n,y);if(y&&!yr(p.geb))est.add(n)}
 const byId=L.placed;
 for(let it=0;it<6;it++)for(const n of ns){if(Y.has(n))continue;let c=[];
  if(n.id){const p=P.get(n.id);(KIDS.get(n.id)||[]).forEach(k=>{const m=byId.get(k);if(m&&Y.has(m))c.push(Y.get(m)-30)});
   [p.vater,p.mutter].forEach(x=>{const m=byId.get(x);if(m&&Y.has(m))c.push(Y.get(m)+30)});(p.partner||[]).forEach(x=>{const m=byId.get(x);if(m&&Y.has(m))c.push(Y.get(m))})}
  else{const m=byId.get(n.of);if(m&&Y.has(m))c.push(Y.get(m)-30)}
  if(c.length){Y.set(n,Math.round(c.reduce((a,b)=>a+b)/c.length));est.add(n)}}
 for(const n of ns)if(!Y.has(n)){Y.set(n,CY-25+n.row*30);est.add(n)}
 return{Y,est}}
function positions(L,o){const side=o.orient==='h';let yrs=null;
 if(side&&o.time){yrs=yearsFor(L);L.y0=Math.floor((Math.min(...yrs.Y.values())-5)/10)*10;L.y1=Math.max(CY,...yrs.Y.values())+10}
 for(const n of L.nodes){if(!side){n.X=n.x;n.Y=n.row*RH}else{n.Y=n.x;n.X=yrs?(yrs.Y.get(n)-L.y0)*PXY:n.row*(CW+SGX)}n.est=yrs&&yrs.est.has(n)}
 L.side=side;L.time=!!yrs;
 if(L.time){/* Zeitachse: Karten verschiedener Generationen können sich überlappen – nach unten ausweichen */
  const done=[];for(const n of L.nodes.slice().sort((a,b)=>a.Y-b.Y||a.X-b.X)){let moved=true;while(moved){moved=false;for(const m of done)if(Math.abs(m.X-n.X)<CW+6&&n.Y<m.Y+CH+8&&n.Y>m.Y-CH-8){n.Y=m.Y+CH+8;moved=true}}done.push(n)}}}
function cardSVG(n,focus,side){const p=P.get(n.id),f=p.fotos&&p.fotos[0]&&MEDIA.has(p.fotos[0])&&mkind(p.fotos[0])==='bild'?murl(p.fotos[0]):null,c=gc(p);
 const ini=esc(((p.vorname||'')[0]||'')+((p.nachname||'')[0]||'')),num=NUM.get(p.id)||'';
 return`<g class="card ${n.cls||''} ${focus?'focus':''} ${n.est?'est':''}" data-id="${p.id}" transform="translate(${n.X},${n.Y})"><rect class="cbg" width="${CW}" height="${CH}" rx="18"/>
 <circle class="avc ${c}" cx="29" cy="${CH/2}" r="19"/>${f?`<clipPath id="cp-${p.id}"><circle cx="29" cy="${CH/2}" r="17.5"/></clipPath><image href="${f}" x="10" y="${CH/2-19}" width="38" height="38" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp-${p.id})"/>`:`<text class="ini" x="29" y="${CH/2+4.5}" text-anchor="middle">${ini}</text>`}
 <text class="nm" x="56" y="23">${esc(cut(p.vorname||'?',13))}</text><text class="sn" x="56" y="39">${esc(cut(p.nachname||'',15))}</text><text class="yr" x="56" y="53">${esc(life(p))}${p._mod?' ✎':''}</text>${num?`<text class="nb" x="${CW-10}" y="15" text-anchor="end">${esc(num)}</text>`:''}${n.cut?`<g class="cut"><circle cx="${side?-9:CW/2}" cy="${side?CH/2:-9}" r="10"/><text x="${side?-9:CW/2}" y="${(side?CH/2:-9)+4}" text-anchor="middle">+</text></g>`:''}</g>`}
function treeSVG(L,focusId){let s='';const pos=L.placed;
 if(L.time){const top=Math.min(...L.nodes.map(n=>n.Y))-46,bot=Math.max(...L.nodes.map(n=>n.Y))+CH+20;
  for(let y=L.y0;y<=L.y1;y+=10){const x=(y-L.y0)*PXY,big=y%50===0;s+=`<line class="ax" x1="${x}" x2="${x}" y1="${top+18}" y2="${bot}" stroke-width="${big?1.2:.5}"/><text class="axt" x="${x+4}" y="${top+12}">${y}</text>`}}
 const fam=new Map();const parN=(id,r)=>{const v=P.get(id)[r];if(v&&pos.has(v))return pos.get(v);return L.phs.find(n=>n.ph===`${r}:${id}`)||null};
 for(const n of L.nodes){if(!n.id)continue;const ps=[parN(n.id,'vater'),parN(n.id,'mutter')].filter(Boolean);if(!ps.length)continue;
  const key=ps.map(x=>x.id||x.ph).join('+');if(!fam.has(key))fam.set(key,{ps,kids:[]});fam.get(key).kids.push(n)}
 /* Verbindungen (Paare) sammeln */
 const marr=new Map(),nk=n=>n.id||n.ph,pk=(a,b)=>[nk(a),nk(b)].sort().join('~');const pair=(a,b)=>{const k=pk(a,b);if(!marr.has(k))marr.set(k,{k,a,b})};
 for(const f of fam.values()){f.two=f.ps.length===2&&f.ps[0].row===f.ps[1].row;if(f.two)pair(f.ps[0],f.ps[1])}
 for(const n of L.nodes){if(!n.id)continue;for(const q of P.get(n.id).partner||[]){const m=pos.get(q);if(m&&m.row===n.row)pair(n,m)}}
 /* Patchwork: Person mit mehreren Verbindungen (oder Kindern mit unbekanntem anderen Elternteil) → jede Verbindung eigene Farbe */
 const uOf=new Map(),addU=(n,u)=>{if(!uOf.has(n))uOf.set(n,[]);uOf.get(n).push(u)};
 for(const u of marr.values()){addU(u.a,u);addU(u.b,u)}
 for(const f of fam.values())if(!f.two){f.u={k:'s:'+f.ps.map(nk).join('+'),a:f.ps[0],b:null,single:true};f.ps.forEach(x=>addU(x,f.u))}else f.u=marr.get(pk(f.ps[0],f.ps[1]));
 for(const u of[...marr.values(),...[...fam.values()].filter(f=>!f.two).map(f=>f.u)]){const mem=[u.a,u.b].filter(Boolean);if(!mem.some(n=>uOf.get(n).length>1)){u.c='';continue}
  const used=new Set(mem.flatMap(n=>uOf.get(n).map(x=>x.ci)).filter(x=>x!=null));let c=0;while(used.has(c))c++;u.ci=c;u.c=' u'+(c%4)}
 const lane=(arr,lo,hi)=>{let l=0;while(arr.some(x=>x.l===l&&x.lo<hi+6&&x.hi>lo-6))l++;arr.push({l,lo,hi});return l};
 if(!L.side){
  /* Paare: nebeneinander → Linie zwischen den Karten; steht jemand dazwischen → Bogen unter den Karten */
  const brk=new Map();
  for(const u of marr.values()){const[a,b]=u.a.X<u.b.X?[u.a,u.b]:[u.b,u.a];
   const between=L.nodes.some(n=>n.row===a.row&&n!==a&&n!==b&&n.X>a.X&&n.X<b.X);
   if(!between){u.px=(a.X+CW+b.X)/2;u.y0=a.Y+CH/2;if(b.X>a.X+CW)s+=`<path class="edge marr${u.c}" d="M${a.X+CW},${a.Y+CH/2}H${b.X}"/>`}
   else{const r=brk.get(a.row)||[];brk.set(a.row,r);const x1=a.X+CW-26,x2=b.X+26,l=lane(r,x1,x2),yb=a.Y+CH+9+l*7;
    u.px=(x1+x2)/2;u.y0=yb;s+=`<path class="edge marr${u.c}" d="M${x1},${a.Y+CH}V${yb}H${x2}V${b.Y+CH}"/>`}}
  /* Kinderlinien: je Familie eigene Höhe, wenn sie sich überschneiden */
  const fl=[...fam.values()].map(f=>{const{ps,kids,u}=f;const px=u&&u.px!=null?u.px:ps.reduce((a,n)=>a+n.X+CW/2,0)/ps.length,y0=u&&u.y0!=null?u.y0:ps[0].Y+CH;
   const xs=kids.map(k=>k.X+CW/2).concat(px);return{f,px,y0,lo:Math.min(...xs),hi:Math.max(...xs),row:kids[0].row}});
  const byRow=new Map();for(const x of fl){if(!byRow.has(x.row))byRow.set(x.row,[]);byRow.get(x.row).push(x)}
  for(const list of byRow.values()){const ar=[];list.sort((a,b)=>a.lo-b.lo).forEach(x=>x.l=lane(ar,x.lo,x.hi));const nl=Math.max(...list.map(x=>x.l))+1;
   for(const x of list){const ky=x.f.kids[0].Y,bar=Math.max(ky-GY/2+(x.l-(nl-1)/2)*8,x.y0+6);
    s+=`<path class="edge${x.f.u?x.f.u.c:''}" d="M${x.px},${x.y0}V${bar}M${x.lo},${bar}H${x.hi}${x.f.kids.map(k=>`M${k.X+CW/2},${bar}V${k.Y}`).join('')}"/>`}}}
 else{/* seitlich: Partner rechts mit Klammer verbunden; mehrere Klammern und Kinderlinien nebeneinander statt übereinander */
  const col=new Map(),uIdx=(n,u)=>{const a=uOf.get(n)||[];return a.length>1?(a.indexOf(u)-(a.length-1)/2)*7:0};
  for(const u of marr.values()){const[a,b]=u.a.Y<u.b.Y?[u.a,u.b]:[u.b,u.a];const ya=a.Y+CH/2+uIdx(a,u),yb=b.Y+CH/2+uIdx(b,u);
   const cx=Math.max(a.X,b.X),r=col.get(cx)||[];col.set(cx,r);const xr=cx+CW+10+lane(r,ya,yb)*8;u.xr=xr;u.ym=(ya+yb)/2;
   s+=`<path class="edge marr${u.c}" d="M${a.X+CW},${ya}H${xr}V${yb}H${b.X+CW}"/>`}
  const kc=new Map();
  for(const f of fam.values()){const{ps,kids,u}=f;const xr=u&&u.xr!=null?u.xr:ps[0].X+CW,y0=u&&u.ym!=null?u.ym:ps[0].Y+CH/2;
   const ys=kids.map(k=>k.Y+CH/2).concat(y0),kx=Math.min(...kids.map(k=>k.X)),r=kc.get(kx)||[];kc.set(kx,r);
   let bx=kx-(L.time?14:SGX/2-6)-lane(r,Math.min(...ys),Math.max(...ys))*8;if(bx<xr+8)bx=xr+8;
   s+=`<path class="edge${u?u.c:''}" d="M${xr},${y0}H${bx}M${bx},${Math.min(...ys)}V${Math.max(...ys)}${kids.map(k=>`M${bx},${k.Y+CH/2}H${k.X}`).join('')}"/>`}}
 for(const n of L.nodes)s+=n.id?cardSVG(n,n.id===focusId,L.side):`<g class="ph" data-ph="${n.ph}" transform="translate(${n.X},${n.Y})"><rect class="cbg" width="${CW}" height="${CH}" rx="18"/><text x="${CW/2}" y="${CH/2+5}" text-anchor="middle">+ ${n.ph.startsWith('vater')?'Vater':'Mutter'}</text></g>`;
 return s}

/* ---------- Stammbaum-Ansicht ---------- */
VIEWS.baum=id=>{hdr('Stammbaum',infoBtn);
 if(!ausgang()){$('#main').innerHTML=`<p class="empty">Noch keine Personen. <button class="btn pri" data-act="newPerson">Erste Person anlegen</button></p>`;return}
 if(FOCUS.id&&!P.has(FOCUS.id))FOCUS={mode:'all'};
 if(id&&P.has(id))PENDING=id;
 const fan=S.tview==='fan',fp=FOCUS.id&&P.get(FOCUS.id),side=S.tview==='seitlich';
 const bar=`<button class="fab" data-act="tmenu">${ic('menu','s')}Ansicht</button>${fp?`<button class="fab focus" data-act="unfocus">${FOCUS.mode==='desc'?'Nachfahren':'Vorfahren'} von ${esc(fp.vorname||nm(fp))} ${ic('close','s')}</button>`:''}`;
 $('#main').innerHTML=stageHTML(bar);
 const svg=$('#cv'),g=$('#cg'),key=`baum:${S.tview}:${FOCUS.mode}:${FOCUS.id||''}:${fan?S.fanGen:S.coll+''+S.spouses+S.gaps+bearbeiten()+(side&&S.time)+S.treeGen+S.collapsed.join()}`;
 PZ=panzoom(svg,g,tapNode,key);
 if(fan){g.innerHTML=fanSVG(fp?fp.id:ausgang(),S.fanGen);$('#fbar').textContent='';PZ.bounds();if(!PZ.restore())PZ.fit();return}
 const root=fp?fp.id:ausgang();
 LAYOUT=layoutFamily(root,{coll:fp?false:S.coll,spouses:FOCUS.mode==='desc'?true:S.spouses,gaps:S.gaps&&bearbeiten(),mode:FOCUS.mode==='desc'?'desc':'anc',kek:kekFrom(root),w:side?CH:CW,gap:side?12:14,maxGen:S.treeGen,collapsed:new Set(S.collapsed)});
 positions(LAYOUT,{orient:side?'h':'v',time:side&&S.time});
 g.innerHTML=treeSVG(LAYOUT,fp?fp.id:null);PZ.bounds();
 $('#fbar').textContent=`${LAYOUT.nodes.filter(n=>n.id).length} Personen${LAYOUT.time?', nach Geburtsjahr':''}`;
 if(PENDING){const pid=PENDING;PENDING=null;history.replaceState(null,'','#baum');CUR.id=null;if(!centerOn(pid)){FOCUS={mode:'anc',id:pid};return VIEWS.baum()}return}
 if(!PZ.restore()){PZ.fit();const r=LAYOUT.placed.get(root);const w=svg.clientWidth,h=svg.clientHeight;
  if(PZ.st.s<.32&&r)side?PZ.place(r.X+CW,r.Y+CH/2,.5,w*.8,h/2):PZ.place(r.X+CW/2,r.Y,.5,w/2,h*.62)}};
function centerOn(id){if(!LAYOUT||!LAYOUT.placed.has(id))return false;const n=LAYOUT.placed.get(id),svg=$('#cv');PZ.place(n.X+CW/2,n.Y+CH/2,Math.max(PZ.st.s,.95),svg.clientWidth/2,svg.clientHeight/2);
 $$('#cg .card.hit').forEach(e=>e.classList.remove('hit'));const el=$(`#cg .card[data-id="${id}"]`);if(el)el.classList.add('hit');return true}
function fanSVG(rootId,Gn){const K=kekFrom(rootId),byK=new Map();for(const[id,k]of K)if(vis(id)&&!byK.has(k))byK.set(k,P.get(id));
 const W=[0,58,66,66,64,58,96,96,90,90];let r=W[1],s='';const root=P.get(rootId);
 s+=`<circle class="sec focus" r="${r}" data-id="${root.id}"/><text class="ft" y="-6" text-anchor="middle" font-size="15" font-weight="800">${esc(cut(root.vorname||'',12))}</text><text class="ft" y="13" text-anchor="middle" font-size="13">${esc(cut(root.nachname||'',13))}</text><text class="ft" y="30" text-anchor="middle" font-size="11" opacity=".7">${esc(life(root))}</text>`;
 for(let gg=2;gg<=Gn;gg++){const n=2**(gg-1),r2=r+(W[gg]||88);
  for(let i=0;i<n;i++){const k=n+i,p=byK.get(k),a1=180+180*i/n,a2=180+180*(i+1)/n,am=(a1+a2)/2,rm=(r+r2)/2;
   if(p){s+=`<path class="sec ${gc(p)}" data-id="${p.id}" d="${sector(r,r2,a1,a2)}"/>`;
    const cx=rm*Math.cos(am*Math.PI/180),cy=rm*Math.sin(am*Math.PI/180);const radial=gg>=5;const rot=radial?(am<270?am-180:am-360):am+90;
    const fs=gg<=3?13:gg===4?11.5:gg===5?10.5:gg<=7?10:8.5;
    const l1=radial?cut(p.vorname||'?',gg>=6?13:9):cut(p.vorname||'?',gg<=3?13:10),l2=radial?(gg>=6?cut(p.nachname||'',13):''):cut(p.nachname||'',gg<=3?13:10);
    const yrs=gg<=4||gg>=6?fy(p.geb):'';const lines=[l1,l2,yrs].filter(Boolean);const off=-(lines.length-1)*fs*.6;
    s+=`<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${rot.toFixed(1)})">${lines.map((t,j)=>`<text class="ft" y="${(off+j*fs*1.2+fs*.35).toFixed(1)}" text-anchor="middle" font-size="${j===2?fs-1.5:fs}" ${j===0?'font-weight="800"':''} ${j===2?'opacity=".7"':''}>${esc(t)}</text>`).join('')}</g>`}
   else{const child=byK.get(k>>1);s+=`<path class="sec gap" ${child&&S.gaps&&bearbeiten()?`data-ph="${k%2?'mutter':'vater'}:${child.id}"`:''} d="${sector(r,r2,a1,a2)}"/>`}}
  r=r2}
 return s}
const fanR=Gn=>{const W=[0,58,66,66,64,58,96,96,90,90];let r=0;for(let g=1;g<=Gn;g++)r+=W[g]||88;return r};
/* Ansicht-Menü: bleibt offen, die Ansicht wechselt im Hintergrund */
function menuHTML(){const v=S.tview,fan=v==='fan';
 const sw=(k,l,sub)=>`<label class="sw"><span>${l}${sub?`<small>${sub}</small>`:''}</span><input type="checkbox" data-sw="${k}" ${S[k]?'checked':''}></label>`;
 return`<div class="shead"><h3>Ansicht</h3><button class="ib" data-act="close" aria-label="Schließen">${ic('close')}</button></div>
 <div class="search" style="margin-top:8px">${ic('search')}<input id="ts" type="search" placeholder="Person suchen und hinspringen" autocomplete="off"></div><div class="tsr" id="tsr"></div>
 <div class="opt"><h4>Darstellung</h4><div class="seg">${[['baum','tree','Baum'],['seitlich','swap','Seitlich'],['fan','fan','Fächer']].map(([k,i,l])=>`<button class="${v===k?'on':''}" data-act="tview" data-v="${k}">${ic(i,'s')}${l}</button>`).join('')}</div>
 ${v==='seitlich'?sw('time','Nach Geburtsjahr anordnen','Abstände entsprechen den Jahren, fehlende werden geschätzt'):''}</div>
 ${fan?`<div class="opt"><h4>Generationen</h4><div class="seg"><button data-act="fanGen" data-d="-1" aria-label="Weniger">${ic('minus','s')}</button><span>${S.fanGen}</span><button data-act="fanGen" data-d="1" aria-label="Mehr">${ic('plus','s')}</button></div></div>`
 :`<div class="opt"><h4>Wer wird gezeigt?</h4><div class="seg"><button class="${S.coll?'on':''}" data-act="setColl" data-v="1">Ganze Familie</button><button class="${!S.coll?'on':''}" data-act="setColl" data-v="0">Nur Vorfahren</button></div>
 ${S.coll?sw('spouses','Ehepartner zeigen','auch angeheiratete, zweite Ehen und Stiefverwandte'):''}${bearbeiten()?sw('gaps','Lücken zeigen','gestrichelte Felder für fehlende Eltern'):''}</div>
 <div class="opt"><h4>Generationen</h4><div class="seg"><button data-act="treeGen" data-d="-1" aria-label="Weniger">${ic('minus','s')}</button><span>${S.treeGen?S.treeGen:'alle'}</span><button data-act="treeGen" data-d="1" aria-label="Mehr">${ic('plus','s')}</button></div>
 ${S.collapsed.length?`<button class="btn sm ghost" data-act="unfoldAll">${S.collapsed.length} eingeklappte Stränge aufklappen</button>`:'<small>Einzelne Stränge: Person antippen → „Vorfahren einklappen“.</small>'}</div>`}
 <div class="stack">${FOCUS.id?`<button class="btn wide" data-act="unfocus">${ic('close','s')} Zurück zur ganzen Familie</button>`:''}<button class="btn wide" data-act="shareImg">${ic('share','s')} Als Bild teilen</button></div>`}
function treeMenu(){let s=$('#ov .sheet.tmenu');if(s){const q=$('#ts',s).value;s.innerHTML=menuHTML();$('#ts',s).value=q;return}
 s=sheet(menuHTML(),'tmenu');
 s.addEventListener('input',e=>{if(e.target.id!=='ts')return;const q=e.target.value.toLowerCase().trim();$('#tsr',s).innerHTML=q?D.personen.filter(p=>vis(p.id)&&[nm(p),p.geburtsname,NUM.get(p.id)].join(' ').toLowerCase().includes(q)).slice(0,8).map(p=>`<button data-act="jump" data-id="${p.id}">${avatar(p,38)}<span><b>${esc(nm(p))}</b><br><small>${esc([life(p),relLabel(p.id),NUM.get(p.id)].filter(Boolean).join(', '))}</small></span></button>`).join('')||'<small>Keine Treffer</small>':''});
 s.addEventListener('change',e=>{const k=e.target.dataset.sw;if(k){S[k]=e.target.checked;saveS();VIEWS.baum();treeMenu()}})}
const liveTree=()=>{VIEWS.baum();if($('#ov .sheet.tmenu'))treeMenu()};
/* Bild des ganzen Baums (nicht nur des sichtbaren Ausschnitts) */
async function shareTreeImage(){const svg=$('#cv'),g=$('#cg');if(!svg||!g)return;toast('Bild wird erstellt …');
 const bb=g.getBBox(),pad=40,clone=svg.cloneNode(true),cg=clone.querySelector('#cg');cg.removeAttribute('transform');
 const A=[...g.querySelectorAll('*')],B=[...cg.querySelectorAll('*')];
 A.forEach((el,i)=>{const cs=getComputedStyle(el),d=B[i];['fill','stroke','stroke-width','stroke-dasharray','opacity','font-family','font-size','font-weight','font-style'].forEach(p=>d.style.setProperty(p,cs.getPropertyValue(p)))});
 [...cg.querySelectorAll('.ph,.sec.gap')].forEach(e=>e.remove());/* Platzhalter nicht ins Bild */
 const W=bb.width+2*pad,H=bb.height+2*pad+50;clone.setAttribute('viewBox',`${bb.x-pad} ${bb.y-pad-50} ${W} ${H}`);clone.setAttribute('width',W);clone.setAttribute('height',H);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
 const fonts=[...document.styleSheets].flatMap(ss=>{try{return[...ss.cssRules]}catch(e){return[]}}).filter(r=>r.type===5).map(r=>r.cssText).join('');
 const st=document.createElementNS('http://www.w3.org/2000/svg','style');st.textContent=fonts;clone.insertBefore(st,clone.firstChild);
 const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('x',bb.x);t.setAttribute('y',bb.y-30);t.setAttribute('style',`font:900 28px Nunito,sans-serif;fill:${getComputedStyle(document.body).color}`);t.textContent=(D.meta.titel||'Stammbaum');clone.appendChild(t);
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone));
 try{await img.decode()}catch(e){return toast('Bild konnte nicht erstellt werden')}
 const sc=Math.min(2,7000/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*sc);c.height=Math.round(H*sc);const x=c.getContext('2d');
 x.fillStyle=getComputedStyle(document.body).backgroundColor;x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));const name=`${slug(D.meta.titel)}-stammbaum.png`;const file=new File([blob],name,{type:'image/png'});
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)}

/* ---------- Zeitleiste ----------
 Oben: Zeitgeschichte in schmalen Spuren. Darunter: eure Geschichten als farbige Marken mit Titel.
 Darunter: Lebenslinien der Geschwister und direkten Vorfahren. */
function lanes(items,gap=10){const ends=[];for(const it of items){let l=ends.findIndex(e=>e<=it.x0-gap);if(l<0){l=ends.length;ends.push(0)}ends[l]=it.x1;it.lane=l}return ends.length}
function zeitleiste(){hdr('Zeitleiste',infoBtn);const PX=7,RHT=32;
 const who=new Set([...KEK.keys(),...SIBS]);
 const rows=[...who].filter(vis).map(id=>{const p=P.get(id);let b=yr(p.geb),d=yr(p.tod),eb=false,ed=false;
  if(!b&&d){b=d-60;eb=true}if(!b)return null;if(!d){if(p.lebend)d=CY;else{d=Math.min(CY,b+70);ed=true}}return{p,b,d,eb,ed}}).filter(Boolean).sort((a,b)=>a.b-b.b);
 $('#main').innerHTML=stageHTML(`${zTabs()}<button class="fab evbtn ${S.ev?'on':''}" data-act="evt" aria-pressed="${S.ev}" aria-label="Zeitgeschichte ein/aus" title="Zeitgeschichte ein/aus">${ic('scroll','s')}</button>`);
 $('#fbar').textContent=`Geschwister und direkte Vorfahren`;
 if(!rows.length)return;
 const gs=D.geschichten.filter(g=>yr(g.jahr)&&visG(g));
 const allY=D.personen.filter(p=>vis(p.id)).map(p=>yr(p.geb)||yr(p.tod)).filter(Boolean);
 const y0=Math.floor((Math.min(...rows.map(r=>r.b),...gs.map(g=>yr(g.jahr)),...allY)-10)/10)*10,y1=CY+5,X=y=>(y-y0)*PX;let s='',y=30;
 const ev=S.ev?EVENTS.filter(e=>e[1]>=y0).map(e=>{const x0=X(Math.max(e[0],y0)),w=Math.max(8,(e[1]-Math.max(e[0],y0)+1)*PX),lw=e[2].length*6.6+14;return{e,x0,w,x1:x0+Math.max(w,lw+(w<lw?w+4:0))}}).sort((a,b)=>a.x0-b.x0):[];
 const nE=lanes(ev);const evTop=y;
 for(const it of ev){const yy=evTop+it.lane*22,inside=it.w>=it.e[2].length*6.6+14;s+=`<rect class="ev" x="${it.x0}" y="${yy}" width="${it.w}" height="16" rx="8"/><text class="evl" x="${inside?it.x0+8:it.x0+it.w+5}" y="${yy+12}">${esc(it.e[2])}</text>`}
 y=evTop+nE*22+(nE?16:0);
 const st=gs.map(g=>{const x=X(yr(g.jahr)),t=cut(g.titel,26),w=t.length*7.4+38;return{g,t,x,x0:x-15,x1:x-15+w}}).sort((a,b)=>a.x0-b.x0);
 const nS=lanes(st,8),stTop=y,lifeTop=stTop+nS*38+(nS?18:0),H=lifeTop+rows.length*RHT+20;
 for(let yy=y0;yy<=y1;yy+=10){const big=yy%50===0;s=`<line class="ax" x1="${X(yy)}" x2="${X(yy)}" y1="20" y2="${H}" stroke-width="${big?1:.5}"/><text class="axt" x="${X(yy)+4}" y="14">${yy}</text>`+s}
 for(const it of st){const yy=stTop+it.lane*38;s+=`<line class="sline ${it.g.typ}" x1="${it.x}" x2="${it.x}" y1="${yy+30}" y2="${H}"/><g data-story="${it.g.id}" class="spill ${it.g.typ}"><rect x="${it.x0}" y="${yy}" width="${it.x1-it.x0}" height="30" rx="15"/><circle cx="${it.x}" cy="${yy+15}" r="5"/><text x="${it.x+12}" y="${yy+20}">${esc(it.t)}</text></g>`}
 rows.forEach((r,i)=>{const yy=lifeTop+i*RHT,x=X(r.b),w=Math.max(6,(r.d-r.b)*PX),lab=`${nm(r.p)}  ${life(r.p)}`,inside=w>lab.length*7.2+14;
  s+=`<g data-id="${r.p.id}"><rect class="bar ${gc(r.p)} ${r.ed||r.eb?'est':''}" x="${x}" y="${yy}" width="${w}" height="${RHT-8}" rx="12"/><text class="bt" x="${inside?x+w-10:x+w+6}" y="${yy+17}" ${inside?'text-anchor="end"':''}>${esc(lab)}</text></g>`});
 const g=$('#cg');g.innerHTML=s;const svg=$('#cv');PZ=panzoom(svg,g,tapNode,'zeit:'+S.ev);PZ.bounds();
 if(!PZ.restore()){const sc=Math.min(1,Math.max(.5,(svg.clientHeight-90)/H));PZ.place(X(y1),0,sc,svg.clientWidth-80,70)}}
