/* Listillos: reglas del juego, sin nada de pantalla */
(function(w){'use strict';
/* tablero: 0 = centro; 1..42 = anillo (una casilla grande cada 7); 43..72 = seis radios de 5, de dentro a fuera */
/* orden del tablero clásico: geografía, arte, ciencias, entretenimiento, historia y deportes, en redondo.
   Cada tramo y cada radio es el mismo dibujo girado, así que a la misma distancia del centro salen las seis */
const ORD=[0,3,4,1,2,5],SITIO=ORD.map((_,c)=>ORD.indexOf(c)),ARO={1:3,3:2,4:5,6:4},RADIO=[3,2,4,5,1];
const HQ=i=>1+i*7,RAD=(i,j)=>43+i*5+j,N=73;
const casillas=[],vec=Array.from({length:N},()=>[]);
casillas[0]={t:'centro'};
for(let r=0;r<42;r++){const i=Math.floor(r/7),p=r%7,id=1+r;
  if(!p)casillas[id]={t:'sede',c:ORD[i],r};
  else if(p===2||p===5)casillas[id]={t:'otra',r};
  else casillas[id]={t:'cat',c:ORD[(i+ARO[p])%6],r}}
for(let i=0;i<6;i++)for(let j=0;j<5;j++)casillas[RAD(i,j)]={t:'cat',c:ORD[(i+RADIO[j])%6],rad:i,j};
const une=(a,b)=>{vec[a].push(b);vec[b].push(a)};
for(let r=0;r<42;r++)une(1+r,1+(r+1)%42);
for(let i=0;i<6;i++){une(0,RAD(i,0));for(let j=0;j<4;j++)une(RAD(i,j),RAD(i,j+1));une(RAD(i,4),HQ(i))}
/* destinos con n pasos sin volver atrás. Devuelve {casilla: camino} */
function destinos(de,n,justo=true,meta=false){const out={};
  const anda=(x,ant,q,cam)=>{
    if(!q){if(!out[x])out[x]=cam;return}
    if(!justo&&meta&&x===0&&cam.length){if(!out[0])out[0]=cam}
    for(const y of vec[x])if(y!==ant)anda(y,x,q-1,[...cam,y])};
  anda(de,-1,n,[]);return out}

const azar=n=>{const a=new Uint32Array(1);(w.crypto||globalThis.crypto).getRandomValues(a);return a[0]%n};
const baraja=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=azar(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const pesa=(ks,ps)=>{let s=0;ps.forEach(p=>s+=p);if(s<=0)return ks[0];let x=azar(1e6)/1e6*s;for(let i=0;i<ks.length;i++){x-=ps[i];if(x<0)return ks[i]}return ks[ks.length-1]};

/* % de preguntas de cada dificultad (1 a 4). Vale para todos; cfg.porEq activa un nivel por equipo */
const NIVEL={1:[60,35,5,0],2:[30,50,20,0],3:[15,45,40,0],4:[0,25,75,0]},NIVEL4=[0,10,40,50];
const pesos=(c,t)=>c.porEq&&t?(t.lv===4?NIVEL4:NIVEL[t.lv])||NIVEL[3]:c.mix||NIVEL[3];
/* nivel de 1 a 4 para el margen de fechas y mapas */
const nivel=(c,t)=>{if(c.porEq&&t)return t.lv||3;const m=pesos(c),s=m.reduce((a,b)=>a+b,0)||1,x=m.reduce((a,b,i)=>a+b*(i+1),0)/s;return x<1.65?1:x<2.1?2:x<2.7?3:4};
const MEZCLA={voz:.85,mezcla:.62,tocar:.2};
const TIPOS=['opciones','vf','fecha','orden','mapa','parejas'];
const clase=q=>q.t==='anio'||q.t==='numero'?'fecha':q.t;
const vale=(q,c)=>(q.t==='abierta'||c.tipos.includes(clase(q)))&&(!q.img||c.medios.includes('img'))&&(!q.audio||c.medios.includes('audio'))&&(!q.video||c.medios.includes('video'));
/* elige pregunta: primero si es de viva voz o de tocar, luego el tipo y la dificultad */
function elige(banco,cfg,ps,vistas){
  const todo=banco.filter(q=>vale(q,cfg));if(!todo.length)return null;
  const v=new Set(vistas);let b=todo.filter(q=>!v.has(q.id)),gastado=false;
  if(!b.length){b=todo;gastado=true}
  const apto=b.filter(q=>ps[q.d-1]>0);if(apto.length)b=apto;
  const d=pesa([1,2,3,4],/* agotado un nivel, se completa con el más cercano */[1,2,3,4].map(x=>b.some(q=>q.d===x)?ps[x-1]||Math.max(...ps.map((y,i)=>y*1e-4**Math.abs(i+1-x))):0));b=b.filter(q=>q.d===d);
  const ab=b.filter(q=>q.t==='abierta'),to=b.filter(q=>q.t!=='abierta');
  if(ab.length&&to.length)b=azar(1e6)/1e6<MEZCLA[cfg.mezcla]?ab:to;
  const me=b.filter(q=>q.img||q.audio||q.video);if(me.length&&me.length<b.length&&azar(100)<22)b=me;
  if(b[0].t!=='abierta'){const ts=[...new Set(b.map(clase))],t=ts[azar(ts.length)];b=b.filter(q=>clase(q)===t)}
  return{q:b[azar(b.length)],gastado}}

const KM={mundo:[1000,1500,1000,600,450],europa:[250,350,250,140,100],espana:[90,130,90,50,35]};
const PCT=[.08,.12,.08,.045,.03];
const margen=(q,nv)=>{if(q.t==='mapa')return(KM[q.zona||'mundo']||KM.mundo)[nv||0];const s=q.paso||1,m=(q.max-q.min)*PCT[nv||0];return Math.max(s,Math.round(m/s)*s)};
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
/* corrige las de tocar. r es lo que han puesto */
function corrige(q,r,nv){switch(q.t){
  case'opciones':return r===q.a;case'vf':return r===q.a;
  case'anio':case'numero':return r!=null&&Math.abs(r-q.a)<=margen(q,nv)+1e-9;
  case'orden':return!!r&&r.every((x,i)=>x===q.o[i]);
  case'parejas':return!!r&&q.o.every(([a,b])=>r[a]===b);
  case'mapa':return!!r&&km(r[0],r[1],q.lat,q.lon)<=margen(q,nv)}
  return false}

const OFI=['geo','ent','his','art','cie','dep'];
const BASE={cats:[...OFI],meta:6,sede:true,justo:true,reloj:0,modo:'clasica',mezcla:'mezcla',tipos:[...TIPOS],medios:['img','audio','video'],mix:[...NIVEL[3]],porEq:false,seg:0,racha:0,com:0};
const MODOS={clasica:{meta:6,sede:true,justo:true,reloj:0,racha:0},corta:{meta:4,sede:true,justo:true,reloj:0,racha:0},expres:{meta:4,sede:false,justo:false,reloj:0,racha:3},tiempo:{meta:6,sede:false,justo:false,reloj:30,racha:3}};
const nuevoEquipo=t=>({n:t.n,e:t.e,k:t.k,lv:t.lv,pos:0,w:[0,0,0,0,0,0],ok:[0,0,0,0,0,0],ko:[0,0,0,0,0,0],r:0,mr:0,cam:0,mit:0,tu:0});
const nueva=(teams,cfg)=>({teams:teams.map(t=>{const x=nuevoEquipo(t);x.cam=x.mit=cfg.com;return x}),turn:0,ini:0,phase:'tira',die:0,rt:0,el:0,log:[],q:null});
const quesos=t=>t.w.reduce((a,b)=>a+b,0),listo=(t,cfg)=>quesos(t)>=cfg.meta;
/* al caer en una casilla */
function cae(g,cfg,id){const t=g.teams[g.turn],c=casillas[id];t.pos=id;
  if(c.t==='otra'){g.phase='tira';g.otra=1;return}
  if(c.t==='centro'){g.phase=listo(t,cfg)?'final':'elige';return}
  g.cat=c.c;g.sede=c.t==='sede';g.fin=false;g.phase='carta'}
/* ¿esta pregunta da quesito? */
const daQueso=(g,cfg)=>{const t=g.teams[g.turn];return!g.fin&&!t.w[g.cat]&&!listo(t,cfg)&&(g.sede||!cfg.sede)};
function juzga(g,cfg,ok){const t=g.teams[g.turn],pot=daQueso(g,cfg);g.res={ok,queso:ok&&pot,fin:g.fin};
  (ok?t.ok:t.ko)[g.cat]++;if(ok){t.r++;g.rt++;t.mr=Math.max(t.mr,t.r);if(g.res.queso)t.w[g.cat]=1}else t.r=0;
  g.log.push([g.turn,g.cat,g.q&&g.q.id,ok?1:0,pot?ok?2:1:0,g.fin?1:0]);g.phase='hecho';
  if(ok&&g.fin){g.win=[g.turn];g.res.gana=1}
  g.res.tope=ok&&!g.res.gana&&cfg.racha>0&&g.rt>=cfg.racha;
  g.res.sigue=ok&&!g.res.gana&&!g.res.tope}
/* corrige una pregunta ya pasada sin mover nada más. En el registro, la quinta casilla es 1 si había quesito en juego y 2 si lo dio */
function rectifica(g,i){const e=g.log[i],t=g.teams[e[0]],c=e[1],ok=e[3]=e[3]?0:1;t.ok[c]=Math.max(0,t.ok[c]+(ok?1:-1));t.ko[c]=Math.max(0,t.ko[c]+(ok?-1:1));
  if(ok&&e[4]===1&&!t.w[c]){t.w[c]=1;e[4]=2}
  else if(!ok&&e[4]===2){e[4]=1;const o=g.log.find(x=>x!==e&&x[0]===e[0]&&x[1]===c&&x[3]&&x[4]===1);if(o)o[4]=2;else t.w[c]=0}}
function avanza(g,cfg){const r=g.res;g.q=null;g.res=null;g.otra=0;g.die=0;
  if(r.gana){g.phase='fin';return}
  if(r.sigue){g.phase='tira';return}
  pasa(g,cfg)}
function pasa(g,cfg){g.teams[g.turn].tu++;g.rt=0;g.otra=0;g.die=0;g.turn=(g.turn+1)%g.teams.length;g.phase='tira';
  if(cfg.reloj&&g.el>=cfg.reloj*6e4&&g.turn===g.ini){g.win=gana(g);g.phase='fin';g.hora=1}}
const puntos=t=>quesos(t)*1000+t.ok.reduce((a,b)=>a+b,0);
const gana=g=>{const m=Math.max(...g.teams.map(puntos));return g.teams.map((t,i)=>puntos(t)===m?i:-1).filter(i=>i>=0)};
w.L={SITIO,NIVEL,NIVEL4,pesos,nivel,HQ,RAD,N,casillas,vec,destinos,azar,baraja,elige,corrige,margen,km,OFI,BASE,MODOS,TIPOS,nueva,quesos,listo,cae,daQueso,juzga,rectifica,avanza,pasa,puntos,gana,vale,clase};
})(typeof window==='undefined'?globalThis:window);
