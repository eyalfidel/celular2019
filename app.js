'use strict';
(async()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const hh=h=>String(h).padStart(2,'0')+':00',sum=a=>a.reduce((x,y)=>x+y,0),nf=n=>(n<10?Math.round(n*10)/10:Math.round(n)).toLocaleString('he-IL');
const DAY={w:'סוף שבוע',wk:'יום חול',fri:'יום שישי',sat:'יום שבת'},DN={fri:'שישי',sat:'שבת'},DI=['wk','fri','sat'];
const FR=[['fri',15,19],['fri',19,23],['sat',0,6],['sat',6,9],['sat',9,12],['sat',15,19]],UN={h:'נוסעים לשעה בממוצע',t:'נוסעים בסך הכול'};
const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
let C;try{C=await get('cities.json')}catch(e){$('nm').textContent='הנתונים לא נטענו. כדאי לרענן את הדף.';return}
const short=n=>n.replace('מועצה אזורית ','מ"א '),TA=C.findIndex(c=>c.n==='תל אביב-יפו'),Z0=Array(24).fill(0);
// side 0 = first selection, side 1 = second; an empty side means "everywhere else"
const st={s:[[],[TA]],name:['',''],act:0,day:'wk',dir:'0',unit:'h',hour:-1};
const cache={},tcache={};let M=null,inner=null,anc=1,cur=null,dl=null,seq=0;
const isW=()=>st.day==='w';
const load=async a=>{if(!cache[a]){const m={};for(const r of await get('data/'+a+'.json')){const o={};DI.forEach((d,i)=>o[d]=[r[1+i]||Z0,r[4+i]||Z0]);m[r[0]]=o}cache[a]=m}return cache[a]};
const blank=()=>({wk:[Z0.slice(),Z0.slice()],fri:[Z0.slice(),Z0.slice()],sat:[Z0.slice(),Z0.slice()]});
const addTo=(t,o)=>{for(const d of DI)for(const q of [0,1])for(let h=0;h<24;h++)t[d][q][h]+=o[d][q][h]};
const raw=(o,q)=>isW()?FR.map(([d,a,b])=>sum(o[d][q].slice(a,b))):o[st.day][q];
const fb=i=>st.unit==='h'&&isW()?1/(FR[i][2]-FR[i][1]):1,FA=()=>st.unit==='h'?1/24:1;
const ser=(o,q)=>raw(o,q).map((v,i)=>v*fb(i)),v1=(o,q)=>{if(!o)return 0;const a=raw(o,q);return st.hour<0?sum(a)*FA():a[st.hour]*fb(st.hour)};
const bn=i=>isW()?DN[FR[i][0]]+' '+hh(FR[i][1])+'–'+hh(FR[i][2]):hh(i)+'–'+hh((i+1)%24);
// chart k: 0 = side 1 to side 2, 1 = side 2 to side 1. Files hold [into the place, out of it]
const Q=k=>anc===1?k:1-k,val=i=>v1(M[i],Q(+st.dir));
const title=s=>{const a=st.s[s];if(!a.length)return 'שאר הארץ';if(st.name[s].trim()&&a.length>1)return st.name[s].trim();const n=a.map(i=>short(C[i].n));return n.length<3?n.join(' ו'):n.length+' רשויות'};
const and=s=>(/^\d/.test(title(s))?' ו־':' ו')+title(s);
const whole=()=>!st.s[0].length||!st.s[1].length;

// ---------- map
const rings=g=>g.map(p=>p.map(o=>{let a=0,b=0;const r=[];for(let i=0;i<o.length;i+=2){a+=o[i];b+=o[i+1];r.push([a/1e4,b/1e4])}return r})),GEO=C.map(c=>rings(c.g));
const map=L.map('map',{attributionControl:false,zoomSnap:.5,minZoom:7,maxZoom:14}).setView([32.0,34.87],10);
const P=C.map((c,i)=>{const p=L.polygon(GEO[i],{weight:1,color:'var(--edge)',fillOpacity:1});
 p.bindTooltip(()=>{const e=el('div');e.append(el('b','',c.n));if(M&&!st.s[anc].includes(i)){const t=title(anc);e.append(el('br'),nf(v1(M[i],0))+' אל '+t,el('br'),nf(v1(M[i],1))+' מ'+t)}return e},{sticky:true});
 p.on('click',()=>toggle(st.act,i,false));return p.addTo(map)});
const lbs=L.layerGroup().addTo(map);
function labels(){lbs.clearLayers();const bx=[],b=map.getBounds(),pr=i=>st.s[1].includes(i)?2:st.s[0].includes(i)?1:0,ord=C.map((_,i)=>i).sort((x,y)=>pr(y)-pr(x)||C[y].s-C[x].s);let n=0;
 for(const i of ord){if(n>=(map.getZoom()<9?12:40))break;if(!b.contains(C[i].p)||C[i].n.startsWith('מועצה')&&map.getZoom()<10&&!pr(i))continue;const p=map.latLngToContainerPoint(C[i].p),t=short(C[i].n),w=t.length*7+8,r=[p.x-w/2,p.y-9,p.x+w/2,p.y+9];if(bx.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))continue;bx.push(r);n++;
  L.marker(C[i].p,{interactive:false,keyboard:false,icon:L.divIcon({className:'lb',html:el('span','',t),iconSize:[w,14]})}).addTo(lbs)}}
map.on('moveend zoomend',labels);
const fit=()=>{const a=[...st.s[0],...st.s[1]];if(!a.length)return;const g=L.latLngBounds([]);a.forEach(i=>g.extend(P[i].getBounds()));whole()?map.setView(g.getCenter(),Math.min(10.5,Math.max(8,map.getBoundsZoom(g)-1)),{animate:false}):map.fitBounds(g,{padding:[40,40],maxZoom:12,animate:false})};
const brk=()=>{const a=C.map((_,i)=>i).filter(i=>!st.s[anc].includes(i)).map(val).filter(x=>x>=.05).sort((x,y)=>x-y);if(a.length<6)return [1,2,3,4];return [.5,.75,.9,.97].map(q=>{const x=a[Math.floor(q*(a.length-1))],p=10**(Math.floor(Math.log10(x))-1);return +(Math.round(x/p)*p).toPrecision(3)})};
const bin=(x,b)=>b.reduce((n,y)=>n+(x>y),1);
const dirName=d=>{const t=title(anc);return Q(d)===0?'אל '+t:'מ'+t};
function paint(){const bo=brk(),A=st.s[anc],O=st.s[1-anc];P.forEach((p,i)=>{const x=A.includes(i)?0:val(i);p.setStyle({fillColor:A.includes(i)?'var(--t5)':x<.05?'var(--land)':'var(--b'+bin(x,bo)+')',color:'var(--edge)',weight:1})});O.forEach(i=>{P[i].setStyle({color:'var(--pick)',weight:4});P[i].bringToFront()});
 const g=$('leg'),d=el('div');d.append(el('span','',UN[st.unit]+' '+dirName(+st.dir)+', '+(st.hour<0?(isW()?'כל המסגרות':'כל היממה'):bn(st.hour))+':'));for(let i=0;i<5;i++){const s=el('span'),k=el('i');k.style.background='var(--b'+(i+1)+')';s.append(k,i<4?'עד '+nf(bo[i]):'יותר');d.append(s)}g.replaceChildren(d)}

// ---------- selection
function toggle(s,i,fly=true){const a=st.s[s],k=a.indexOf(i);if(k>=0)a.splice(k,1);else{a.push(i);const o=st.s[1-s].indexOf(i);if(o>=0)st.s[1-s].splice(o,1)}update(fly)}
async function update(fly){const n=++seq;st.hour=-1;chips();if(!st.s[0].length&&!st.s[1].length){M=null;anc=1;$('res').hidden=true;$('leg').hidden=true;P.forEach(p=>p.setStyle({fillColor:'var(--land)',color:'var(--edge)',weight:1}));labels();hash();return}
 const an=st.s[1].length?1:0,A=[...st.s[an]];$('msg').textContent='';let R;try{R=await Promise.all(A.map(load))}catch(e){$('msg').textContent='חלק מהנתונים לא נטענו. אפשר לנסות שוב.';return}if(n!==seq)return;
 anc=an;M={};inner=blank();R.forEach(m=>{for(const b in m){const i=+b;if(A.includes(i)){for(const d of DI)for(let h=0;h<24;h++)inner[d][1][h]+=m[b][d][1][h]}else addTo(M[i]=M[i]||blank(),m[b])}});
 $('res').hidden=false;$('leg').hidden=false;draw();if(fly)fit();labels();hash()}
function chips(){for(const s of [0,1]){const box=$('c'+s),a=st.s[s];box.replaceChildren(...a.map(i=>{const b=el('button','chip');b.append(short(C[i].n)+' ',el('span','','×'));b.setAttribute('aria-label','הסרת '+C[i].n);b.onclick=e=>{e.stopPropagation();toggle(s,i)};return b}));if(!a.length)box.append(el('span','sub','לא נבחרה רשות: מוצגת כל שאר הארץ'));$('g'+s).hidden=a.length<2;$('card'+s).dataset.on=st.act===s;$('hint'+s).textContent=st.act===s?'לחיצה על המפה מוסיפה לכאן':''}}
const hash=()=>{try{history.replaceState(null,'','#'+st.s.map(a=>a.map(i=>encodeURIComponent(C[i].n)).join(',')).join('/'))}catch(e){}};
for(const s of [0,1]){const act=()=>{if(st.act!==s){st.act=s;chips()}};$('card'+s).onclick=act;$('card'+s).addEventListener('focusin',act);
 const q=$('q'+s),l=$('l'+s),find=()=>{const t=q.value.trim();if(!t)return [];return C.map((c,i)=>i).filter(i=>C[i].n.includes(t)||short(C[i].n).includes(t)).sort((x,y)=>short(C[y].n).startsWith(t)-short(C[x].n).startsWith(t)||C[y].s-C[x].s).slice(0,8)};
 const show=()=>{const r=find();l.hidden=!q.value.trim();l.replaceChildren(...(r.length?r.map(i=>{const b=el('button','',C[i].n+(st.s[s].includes(i)?' (נבחרה)':''));b.onpointerdown=e=>e.preventDefault();b.onclick=()=>choose(i);return b}):[el('p','sub','לא נמצאה רשות בשם הזה')]))},choose=i=>{q.value='';l.hidden=true;if(!st.s[s].includes(i))toggle(s,i);q.focus({preventScroll:true})};
 q.oninput=show;q.onfocus=show;q.onblur=()=>setTimeout(()=>{if(!l.contains(document.activeElement))l.hidden=true},150);q.onkeydown=e=>{if(e.key==='Enter'){const r=find();if(r.length)choose(r[0])}if(e.key==='Escape')l.hidden=true};
 $('g'+s).oninput=e=>{st.name[s]=e.target.value;if(M)draw()};$('x'+s).onclick=()=>{st.s[s]=[];st.name[s]=$('g'+s).value='';update(true)}}
$('sw').onclick=()=>{st.s.reverse();st.name.reverse();$('g0').value=st.name[0];$('g1').value=st.name[1];update(false)};

// ---------- results
const press=(id,v)=>{for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.v===v)};
function bars(box,rows,color,click){const m=Math.max(.01,...rows.map(r=>r[1]));box.replaceChildren(...rows.map(([n,v,i])=>{const b=el(click?'button':'div'),u=el('u');u.style.width=v/m*100+'%';u.style.background=color;b.append(el('span','',n),u,el('em','',nf(v)));if(click)b.onclick=()=>click(i);return b}))}
const flow=()=>{const o=blank(),O=st.s[1-anc];for(const i in M)if(!O.length||O.includes(+i))addTo(o,M[i]);return o};
const heads=()=>{const a=title(0),b=title(1);return ['מ'+a+' אל '+b,'מ'+b+' אל '+a]};
function draw(){for(const k of ['day','dir','unit'])press(k,st[k]);[...$('dir').children].forEach((b,i)=>b.textContent=dirName(i));paint();
 const o=flow(),A=[ser(o,Q(0)),ser(o,Q(1))],N=heads(),k=+st.dir,col=k?'var(--fr)':'var(--to)';cur=[A,N];
 $('nm').textContent=title(0)+and(1);$('sb').textContent=DAY[st.day]+' ממוצע'+(st.hour<0?(isW()?', כל שש המסגרות':''):', '+bn(st.hour))+' · '+UN[st.unit];
 for(const q of [0,1]){$('n'+q).textContent=$('t'+q).textContent=N[q];$('k'+q).textContent=nf(v1(o,Q(q)))}
 $('cht').textContent=UN[st.unit]+(isW()?', לפי מסגרת זמן':', לפי שעת יציאה');$('hx').hidden=st.hour<0;$('hx').textContent=isW()?'חזרה לכל המסגרות':'חזרה לכל היממה';chart(A,N);
 $('tb').replaceChildren(...A[0].map((x,h)=>{const r=el('tr');for(const t of [bn(h),nf(x),nf(A[1][h])])r.append(el('td','',t));return r}));
 const s=st.s[1-anc];$('rkw').hidden=s.length===1;if(s.length!==1){const ids=s.length?s:Object.keys(M).map(Number),r=ids.map(i=>[short(C[i].n),val(i),i]).filter(x=>s.length||x[1]>=.05).sort((x,y)=>y[1]-x[1]).slice(0,s.length?60:15);$('rkt').textContent=(s.length?'חלוקה לפי רשות, ':'הכי הרבה נסיעות ')+dirName(k);bars($('rk'),r,col,s.length?null:i=>{st.act=1-anc;toggle(1-anc,i)})}
 const iv=v1(inner,1);$('inn').textContent=iv>=.05?'בנוסף, '+nf(iv)+' נוסעים '+(st.unit==='h'?'לשעה ':'')+(st.s[anc].length>1?'בתוך הקבוצה ':'בתוך ')+title(anc)+'.':'';hoods()}
// Tel Aviv neighbourhoods, when one side is exactly Tel Aviv
async function hoods(){const t=st.s[1].length===1&&st.s[1][0]===TA?1:st.s[0].length===1&&st.s[0][0]===TA?0:-1,box=$('dsw');if(t<0){box.hidden=true;return}const o=st.s[1-t],need=o.length?o:['all'],n=seq;let R;try{R=await Promise.all(need.map(async i=>tcache[i]=tcache[i]||await get('tlv/'+i+'.json')))}catch(e){box.hidden=true;return}if(n!==seq)return;
 const k=+st.dir,into=(t===1)===(k===0)?0:1,pi=st.day==='wk'?[0]:st.day==='fri'?[1]:st.day==='sat'?[2]:st.hour<0?[3,4,5,6,7,8]:[3+st.hour],f=isW()&&st.hour>=0?fb(st.hour):FA(),S={};R.forEach(m=>{for(const z in m)for(const p of pi)S[z]=(S[z]||0)+(m[z][into][p]||0)});
 const NM=tcache.n=tcache.n||await get('tlv/names.json');if(n!==seq)return;const r=Object.keys(S).map(z=>[NM[z].replace(/^תל אביב -?יפו: /,''),S[z]*f]).filter(x=>x[1]>=.05).sort((x,y)=>y[1]-x[1]).slice(0,8);box.hidden=!r.length;$('dst').textContent=into?'מאילו שכונות בתל אביב יוצאים':'לאילו שכונות בתל אביב מגיעים';$('dsn').textContent=!isW()&&st.hour>=0?'הפירוט לשכונות הוא לכל היממה, לא לשעה שנבחרה.':'';bars($('ds'),r,k?'var(--fr)':'var(--to)')}
const lbl=(v,mx)=>mx>=1e4?(v<99500?(v/1e3).toFixed(1):Math.round(v/1e3).toLocaleString('he-IL')):nf(v);
function chart(A,N){const box=$('ch'),W=((box.clientWidth||400)-10)/2,n=A[0].length,f=isW(),H=262,B=f?96:26,T=18,mx=Math.max(.1,...A[0],...A[1]),l=f?4:mx>=6e5?64:mx>=6e4?56:mx>=6e3?48:40,p=10**Math.floor(Math.log10(mx)),top=[1,1.5,2,3,4,6,8,10].map(x=>x*p).find(x=>x>=mx)||mx,w=(W-l-2)/n,y=v=>T+(H-B-T)*(1-v/top);
 const one=k=>{let h='';for(const t of f?[0]:[0,.5,1])h+='<line x1="'+l+'" x2="'+W+'" y1="'+y(top*t)+'" y2="'+y(top*t)+'" stroke="var(--line)"/>'+(f?'':'<text x="'+(l-5)+'" y="'+(y(top*t)+4)+'" text-anchor="end">'+nf(top*t)+'</text>');
  for(let i=0;i<n;i++){const x=l+i*w,c=x+w/2,v=A[k][i];h+='<rect x="'+(x+(f?3:1))+'" y="'+y(v)+'" width="'+(w-(f?6:2))+'" height="'+(H-B-y(v))+'" rx="'+(f?3:1.5)+'" fill="var(--'+(k?'fr':'to')+')" opacity="'+(st.hour<0||st.hour===i?1:.3)+'"/>';
   if(f)h+='<text style="font-size:12px;fill:var(--ink)" x="'+c+'" y="'+(y(v)-5)+'" text-anchor="middle">'+lbl(v,mx)+'</text><text transform="translate('+(c+4)+','+(H-B+6)+') rotate(-90)" text-anchor="end">'+hh(FR[i][1])+'-'+hh(FR[i][2])+'</text><text x="'+c+'" y="'+(H-3)+'" text-anchor="middle">'+DN[FR[i][0]]+'</text>';
   else{if(i%(w<7.5?6:3)===0)h+='<text x="'+c+'" y="'+(H-6)+'" text-anchor="middle">'+String(i).padStart(2,'0')+'</text>';if(i===(st.hour<0?A[k].indexOf(Math.max(...A[k])):st.hour)&&v>0)h+='<text style="fill:var(--ink);font-weight:700" x="'+Math.min(W-22,Math.max(l+20,c))+'" y="'+(y(v)-5)+'" text-anchor="middle">'+nf(v)+'</text>'}}
  if(f)h+='<line x1="'+(l+2*w)+'" x2="'+(l+2*w)+'" y1="'+(H-B)+'" y2="'+H+'" stroke="var(--ink2)"/>';
  for(let i=0;i<n;i++)h+='<rect class="hit" data-h="'+i+'" x="'+(l+i*w)+'" y="0" width="'+w+'" height="'+H+'" fill="transparent"/>';return '<div><b></b><svg role="img">'+h+'</svg></div>'};
 box.innerHTML=one(1)+one(0);const u=f&&mx>=1e4?' (באלפים)':'';[1,0].forEach((k,j)=>{box.children[j].firstChild.textContent=N[k]+u;box.children[j].lastChild.setAttribute('aria-label',N[k])});
 const tip=i=>$('tip').textContent=i<0?'לחיצה על עמודה תציג את הזמן הזה גם במפה':bn(i)+': '+nf(A[0][i])+' '+N[0]+', '+nf(A[1][i])+' '+N[1];tip(st.hour);
 box.querySelectorAll('.hit').forEach(r=>{const i=+r.dataset.h;r.onpointerenter=()=>tip(i);r.onclick=()=>{st.hour=st.hour===i?-1:i;draw()}});box.onpointerleave=()=>tip(st.hour)}
$('hx').onclick=()=>{st.hour=-1;draw()};for(const id of ['day','dir','unit'])$(id).onclick=e=>{const v=e.target.dataset.v;if(!v||v===st[id])return;if(id==='day')st.hour=-1;st[id]=v;draw()};

// ---------- 16:9 slide, one SVG with fixed light colours, so the saved image equals the preview
let lay='1';const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),RP=['#cce3fd','#84b9f3','#338ced','#1b64be','#0e3d7e'];
function slide(){const [A,N]=cur,f=isW(),k=lay==='1',mx=Math.max(.1,...A[0],...A[1]),n=A[0].length,clip=(t,m)=>t.length>m?t.slice(0,m-1)+'…':t;
 const tx=(x,y,t,z,a='start',w=400,c='#14171c')=>'<text x="'+x+'" y="'+y+'" font-size="'+z+'" font-weight="'+w+'" fill="'+c+'" text-anchor="'+a+'" direction="rtl">'+esc(t)+'</text>';
 const tt=title(0)+and(1),list=st.s.map((a,s)=>a.length>2||(a.length>1&&st.name[s].trim())?title(s)+': '+a.map(i=>short(C[i].n)).join(', '):'').filter(Boolean).join(' · ');
 let h='<rect width="1600" height="900" fill="#fff"/>'+tx(1540,88,clip(tt,46),tt.length>30?46:58,'start',700)+tx(1540,136,UN[st.unit]+' · '+DAY[st.day]+' ממוצע, 2018–2019',30,'start',400,'#59606b')+(list?tx(1540,170,clip(list,130),21,'start',400,'#59606b'):'');
 const X0=60,X1=k?1050:1540,gap=60,cw=(X1-X0-gap)/2,base=f?640:740,top=275,w=(cw-(f?0:10))/n,big=mx>=1e4,u=big?' (באלפים)':'';
 [1,0].forEach((q,j)=>{const x0=X0+j*(cw+gap),col=q?'#f47230':'#257de0',nm=N[q]+u,fs=Math.min(k?30:36,Math.floor(cw/nm.length*1.85));h+=tx(x0+cw/2,215,nm,fs,'middle',700)+'<rect x="'+(x0+cw/2-40)+'" y="230" width="80" height="6" rx="3" fill="'+col+'"/><line x1="'+x0+'" x2="'+(x0+cw)+'" y1="'+base+'" y2="'+base+'" stroke="#9aa1ab" stroke-width="2"/>';
  const pk=A[q].indexOf(Math.max(...A[q]));A[q].forEach((v,i)=>{const x=x0+i*w,c=x+w/2,bh=(base-top-10)*v/mx;h+='<rect x="'+(x+w*(f?.1:.14))+'" y="'+(base-bh)+'" width="'+w*(f?.8:.72)+'" height="'+bh+'" rx="'+(f?5:2)+'" fill="'+col+'" opacity="'+(st.hour<0||st.hour===i?1:.3)+'"/>';
   if(f||i===(st.hour<0?pk:st.hour))h+=tx(Math.max(x0+30,Math.min(x0+cw-30,c)),base-bh-12,lbl(v,mx),k?24:30,'middle',700);
   if(f)h+='<text transform="translate('+(c+8)+','+(base+14)+') rotate(-90)" font-size="'+(k?23:26)+'" fill="#14171c" text-anchor="end">'+hh(FR[i][1])+'-'+hh(FR[i][2])+'</text>'+tx(c,base+186,DN[FR[i][0]],k?22:26,'middle');else if(i%3===0)h+=tx(c,base+34,hh(i),k?17:22,'middle')});
  if(f)h+='<line x1="'+(x0+2*w)+'" x2="'+(x0+2*w)+'" y1="'+base+'" y2="'+(base+196)+'" stroke="#9aa1ab" stroke-width="2"/>'});
 if(k){const mw=430,mh=590,mxx=1110,my=190,kx=Math.cos(32*Math.PI/180),B=[90,-90,180,-180];[...st.s[0],...st.s[1]].forEach(i=>{for(const p of GEO[i])for(const [a,b] of p[0]){B[0]=Math.min(B[0],a);B[1]=Math.max(B[1],a);B[2]=Math.min(B[2],b);B[3]=Math.max(B[3],b)}});if(whole()){const a=(B[0]+B[1])/2,b=(B[2]+B[3])/2;B[0]=Math.min(B[0],a-.3);B[1]=Math.max(B[1],a+.3);B[2]=Math.min(B[2],b-.2);B[3]=Math.max(B[3],b+.2)}
  const cy=(B[0]+B[1])/2,cx=(B[2]+B[3])/2,sc=Math.min(mh/((B[1]-B[0])*1.2),mw/((B[3]-B[2])*kx*1.2)),pt=([a,b])=>[mxx+mw/2+(b-cx)*kx*sc,my+mh/2-(a-cy)*sc],bo=brk();
  h+='<clipPath id="mc"><rect x="'+mxx+'" y="'+my+'" width="'+mw+'" height="'+mh+'" rx="8"/></clipPath><g clip-path="url(#mc)"><rect x="'+mxx+'" y="'+my+'" width="'+mw+'" height="'+mh+'" fill="#dfeaf3"/>';
  const path=i=>GEO[i].map(p=>p.map(r=>'M'+r.map(q=>pt(q).map(z=>z.toFixed(1)).join(' ')).join('L')+'Z').join('')).join('');
  C.forEach((_,i)=>{const a=st.s[anc].includes(i),v=a?0:val(i);h+='<path d="'+path(i)+'" fill="'+(a?'#2a2a2a':v<.05?'#eceef0':RP[bin(v,bo)-1])+'" stroke="#fff" fill-rule="evenodd"/>'});st.s[1-anc].forEach(i=>h+='<path d="'+path(i)+'" fill="none" stroke="#ffb400" stroke-width="5" stroke-linejoin="round"/>');
  const bx=[],tag=i=>{const [x,y]=pt(C[i].p),t=short(C[i].n),ww=t.length*11.5+16,r=[x-ww/2,y-17,x+ww/2,y+15];if(x<mxx||x>mxx+mw||y<my||y>my+mh||bx.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))return;bx.push(r);h+='<rect x="'+r[0]+'" y="'+r[1]+'" width="'+ww+'" height="31" rx="5" fill="#fff" opacity=".92"/>'+tx(x,y+7,t,21,'middle',700)};st.s[1].forEach(tag);st.s[0].forEach(tag);if(whole())C.map((c,i)=>i).filter(i=>!st.s[anc].includes(i)).sort((x,y)=>val(y)-val(x)).slice(0,8).forEach(tag);
  h+='</g>'+tx(mxx+mw,my+mh+30,clip('צבע המפה: '+dirName(+st.dir)+(st.hour<0?'':', '+bn(st.hour)),44),20,'start',400,'#59606b');for(let i=0;i<5;i++)h+='<rect x="'+(mxx+mw-(i+1)*86)+'" y="'+(my+mh+40)+'" width="84" height="14" fill="'+RP[i]+'"/>'+tx(mxx+mw-(i+.5)*86,my+mh+74,i<4?'עד '+nf(bo[i]):'יותר',18,'middle',400,'#59606b')}
 h+=tx(1540,888,'מקור: סקר הסלולר של משרד התחבורה, 2018–2019. נסיעות של 1.5 ק"מ ומעלה, בכל אמצעי התחבורה.',19,'start',400,'#59606b');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" font-family="Arial, sans-serif" role="img" aria-label="'+esc(tt)+'">'+h+'</svg>'}
const show=()=>{press('lay',lay);$('sl').innerHTML=slide()};
$('pp').onclick=()=>{$('sm').textContent='';show();$('dg').showModal()};$('xc').onclick=()=>$('dg').close();$('lay').onclick=e=>{if(e.target.dataset.v){lay=e.target.dataset.v;show()}};
$('fs').onclick=()=>$('sl').requestFullscreen?.().catch(()=>$('sm').textContent='מסך מלא חסום כאן. אפשר לשמור את התמונה.');
$('sp').onclick=async()=>{const m=$('sm');m.textContent='מכין תמונה…';try{const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(slide());await im.decode();const c=el('canvas');c.width=2560;c.height=1440;c.getContext('2d').drawImage(im,0,0,2560,1440);const b=await new Promise(r=>c.toBlob(r,'image/png')),a=el('a');a.href=URL.createObjectURL(b);a.download=(title(0)+' - '+title(1)).replace(/[^\p{L}\p{N} _-]/gu,'')+'.png';a.click();m.textContent='התמונה נשמרה, ברוחב 2560 פיקסלים.'}catch(e){m.textContent='התמונה לא נשמרה. אפשר לפתוח מסך מלא ולצלם.'}};
$('ln').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('ln').textContent='הקישור הועתק'}catch(e){$('ln').textContent='אפשר להעתיק את הכתובת מהדפדפן'}setTimeout(()=>$('ln').textContent='העתקת קישור',2500)};

const opt=new Map(C.map((c,i)=>[c.n,i])),fromHash=()=>{if(!location.hash)return null;try{const p=location.hash.slice(1).split('/').map(x=>[...new Set(x.split(',').map(y=>opt.get(decodeURIComponent(y))).filter(i=>i!==undefined))]);return p.length>1?[p[0].filter(i=>!p[1].includes(i)),p[1]]:null}catch(e){return null}};
addEventListener('hashchange',()=>{const h=fromHash();if(h&&JSON.stringify(h)!==JSON.stringify(st.s)){st.s=h;update(true)}});
new ResizeObserver(()=>{if(cur)chart(...cur)}).observe($('ch'));new ResizeObserver(()=>map.invalidateSize()).observe($('map'));
st.s=fromHash()||st.s;update(true);
})();
