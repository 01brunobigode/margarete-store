/* =====================================================================
   Margarete Store — animações da vitrine
   1. Partículas do topo, diferentes em cada marca (pétalas, folhas, pólen, brilhos)
   2. Movimento do cenário com o mouse e com a rolagem
   3. Cortina em arco ao trocar de marca
   4. Pétalas que saltam do botão ao adicionar à sacola
   5. Cartões que inclinam com o mouse
   Tudo fica parado para quem pede "reduzir movimento" no aparelho.
   ===================================================================== */
(()=>{'use strict';
const calmo=matchMedia('(prefers-reduced-motion: reduce)');
const fino=matchMedia('(hover:hover) and (pointer:fine)');
const TAU=Math.PI*2,sorteio=(a,b)=>a+Math.random()*(b-a);

/* ===== 1. PARTÍCULAS ===== */
/* Cada tipo é desenhado uma vez só e depois carimbado na tela (leve no celular) */
const carimbos={};
function carimbo(chave,w,h,desenha){if(!carimbos[chave]){const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');x.scale(2,2);x.translate(w/2,h/2);desenha(x);carimbos[chave]=c}return carimbos[chave]}
const petala=(chave,a,b)=>carimbo(chave,30,30,x=>{const g=x.createLinearGradient(-10,-12,8,12);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();x.moveTo(0,13);x.bezierCurveTo(-14,4,-11,-12,-2,-12);x.quadraticCurveTo(0,-8,3,-12);x.bezierCurveTo(12,-11,13,5,0,13);x.fill()});
const folha=(chave,a,b)=>carimbo(chave,34,34,x=>{const g=x.createLinearGradient(-6,-14,8,14);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();x.moveTo(0,-15);x.bezierCurveTo(11,-6,9,8,0,15);x.bezierCurveTo(-9,8,-11,-6,0,-15);x.fill();x.strokeStyle='#ffffff40';x.lineWidth=.8;x.beginPath();x.moveTo(0,-12);x.lineTo(0,13);x.stroke()});
const luz=(chave,cor)=>carimbo(chave,30,30,x=>{const g=x.createRadialGradient(0,0,0,0,0,14);g.addColorStop(0,'#fff');g.addColorStop(.18,cor);g.addColorStop(1,cor+'00');x.fillStyle=g;x.fillRect(-15,-15,30,30)});
const estrela=chave=>carimbo(chave,34,34,x=>{x.fillStyle='#FFE3A6';x.beginPath();for(let i=0;i<8;i++){const r=i%2?2.2:15,a=i*TAU/8;x.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}x.fill()});
const bolha=chave=>carimbo(chave,34,34,x=>{const g=x.createRadialGradient(-4,-5,2,0,0,15);g.addColorStop(0,'#ffffff10');g.addColorStop(.8,'#e2c8ff26');g.addColorStop(1,'#f3e3ffb0');x.fillStyle=g;x.beginPath();x.arc(0,0,14.500,0,TAU);x.fill();x.fillStyle='#ffffffc0';x.beginPath();x.ellipse(-5,-6,3.200,1.800,-.7,0,TAU);x.fill()});
/* vy: velocidade para baixo (negativa sobe). gira: vira no ar. pisca: acende e apaga */
const EFEITOS={
 petalas:[{n:1,img:()=>petala('p1','#FFE4EA','#F48FB1'),t:[.45,1.150],vy:[24,58],vx:[-26,-6],gira:1},{n:.5,img:()=>petala('p2','#FFF4F2','#F7B7C3'),t:[.3,.7],vy:[16,36],vx:[-18,-4],gira:1}],
 folhas:[{n:.8,img:()=>folha('f1','#A8D98B','#2F7D4F'),t:[.45,1.050],vy:[22,50],vx:[-34,-10],gira:1},{n:.4,img:()=>luz('l1','#D8FFB0'),t:[.2,.45],vy:[-14,-4],vx:[-8,8],pisca:1}],
 polen:[{n:1.200,img:()=>luz('l2','#FFD27A'),t:[.2,.75],vy:[-34,-10],vx:[-6,16],pisca:1},{n:.5,img:()=>petala('p3','#FFD9A0','#F0792A'),t:[.4,.9],vy:[20,44],vx:[6,28],gira:1}],
 brilhos:[{n:.8,img:()=>estrela('e1'),t:[.2,.75],vy:[-10,8],vx:[-5,5],pisca:1},{n:.4,img:()=>bolha('b1'),t:[.35,1.300],vy:[-38,-14],vx:[-8,8]}]};
let tela,ctx,L=0,A=0,ps=[],tipo='',vento=0;
function nasce(m,emQualquerLugar){const sobe=m.vy[1]<=8;return{m,x:Math.random()*L,y:emQualquerLugar?Math.random()*A:sobe?A+20:-20,t:sorteio(...m.t),vx:sorteio(...m.vx),vy:sorteio(...m.vy),a:sorteio(0,TAU),va:sorteio(-1.200,1.200),f:sorteio(0,TAU),vf:sorteio(1,2.600)}}
function povoar(){const base=L<700?16:30;ps=[];(EFEITOS[tipo]||[]).forEach(m=>{for(let i=0;i<base*m.n;i++)ps.push(nasce(m,true))})}
function medir(){if(!tela)return;const r=tela.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.500);L=r.width;A=r.height;tela.width=L*d;tela.height=A*d;ctx.setTransform(d,0,0,d,0,0)}
function desenhar(dt){ctx.clearRect(0,0,L,A);
 for(let i=0;i<ps.length;i++){const p=ps[i],m=p.m;p.f+=p.vf*dt;p.a+=p.va*dt;p.x+=(p.vx+Math.sin(p.f)*14+vento*(.4+p.t))*dt;p.y+=p.vy*dt;
  if(p.y>A+24||p.y<-24||p.x<-30||p.x>L+30){if(p.x<-30&&p.y<A)p.x=L+20;else if(p.x>L+30&&p.y<A)p.x=-20;else ps[i]=nasce(m,false)}
  const im=m.img(),w=im.width/2*p.t,h=im.height/2*p.t;ctx.save();ctx.globalAlpha=m.pisca?.25+.75*Math.abs(Math.sin(p.f*.8)):.92;ctx.translate(p.x,p.y);
  if(m.gira){ctx.rotate(p.a);ctx.scale(1,.35+.65*Math.abs(Math.cos(p.f*.7)))}
  ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore()}}

/* ===== 2. CENÁRIO QUE ACOMPANHA O MOUSE E A ROLAGEM ===== */
let mx=0,my=0,ax=0,ay=0,visivel=false,rodando=false,antes=0;
const hero=()=>document.getElementById('hero');
function quadro(t){if(!visivel||document.hidden||calmo.matches){rodando=false;return}
 const dt=Math.min((t-antes)/1000,.05);antes=t;
 const h=hero(),on=h.querySelector('.sl.on'),nova=h.querySelector('#particulas');
 if(nova!==tela){tela=nova;if(tela){ctx=tela.getContext('2d');medir();tipo=''}}
 if(on&&on.dataset.efeito!==tipo){tipo=on.dataset.efeito;povoar()}
 ax+=(mx-ax)*Math.min(1,dt*4);ay+=(my-ay)*Math.min(1,dt*4);vento*=1-Math.min(1,dt*1.500);
 h.style.setProperty('--mx',ax.toFixed(3));h.style.setProperty('--my',ay.toFixed(3));h.style.setProperty('--sy',Math.round(scrollY)+'px');
 if(tela)desenhar(dt);requestAnimationFrame(quadro)}
function ligar(){if(rodando||!visivel||document.hidden||calmo.matches)return;rodando=true;antes=performance.now();requestAnimationFrame(quadro)}
new IntersectionObserver(es=>{visivel=es[0].isIntersecting;ligar()}).observe(hero());
document.addEventListener('visibilitychange',ligar);calmo.addEventListener('change',ligar);
addEventListener('resize',()=>{medir();if(tipo)povoar()});
hero().addEventListener('pointermove',e=>{if(!fino.matches)return;const r=hero().getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1;vento=Math.max(-160,Math.min(160,vento+(x-mx)*260));mx=x;my=(e.clientY-r.top)/r.height*2-1},{passive:true});
hero().addEventListener('pointerleave',()=>{mx=0;my=0});

/* ===== 3. CORTINA AO TROCAR DE MARCA ===== */
let ocupada=false;
async function cortina(t,logo,troca){const c=document.getElementById('cortina');
 if(calmo.matches||ocupada||!c.animate){troca();return}
 ocupada=true;let trocou=false;const ja=()=>{if(!trocou){trocou=true;troca()}};
 try{const fs=[...c.children];[t.pl,t.p,t.pe].forEach((cor,i)=>fs[i].style.background=cor);
  const s=c.querySelector('span');s.innerHTML=logo||'<b class="logo-a">Margarete</b>';s.className=logo?'com-logo':'';c.hidden=false;
  const curva='cubic-bezier(.7,0,.2,1)';
  await Promise.all(fs.map((f,i)=>f.animate([{transform:'translateY(105%)'},{transform:'none'}],{duration:520,delay:i*80,easing:curva,fill:'both'}).finished));
  ja();await new Promise(r=>setTimeout(r,260));
  await Promise.all(fs.reverse().map((f,i)=>f.animate([{transform:'none'},{transform:'translateY(-125%)'}],{duration:560,delay:i*80,easing:curva,fill:'both'}).finished));
 }finally{ja();c.hidden=true;[...c.children].forEach(f=>f.getAnimations().forEach(a=>a.cancel()));ocupada=false}}

/* ===== 4. PÉTALAS AO ADICIONAR ===== */
function estouro(b){if(calmo.matches||!b.animate)return;const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 for(let i=0;i<12;i++){const e=document.createElement('i');e.className='pet';e.style.left=x+'px';e.style.top=y+'px';document.body.appendChild(e);
  const a=sorteio(-Math.PI*.95,-Math.PI*.05),d=sorteio(50,130),dx=Math.cos(a)*d,dy=Math.sin(a)*d,g=sorteio(-300,300);
  e.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:`translate(${dx}px,${dy}px) rotate(${g}deg) scale(1)`,opacity:1,offset:.45,easing:'ease-in'},{transform:`translate(${dx*1.300}px,${dy+150}px) rotate(${g*2}deg) scale(.7)`,opacity:0}],{duration:sorteio(900,1400),easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish=()=>e.remove()}}

/* ===== 5. CARTÕES QUE INCLINAM ===== */
let ultimo=null;const solta=()=>{if(ultimo){ultimo.style.removeProperty('--rx');ultimo.style.removeProperty('--ry');ultimo=null}};
document.addEventListener('pointermove',e=>{if(!fino.matches||calmo.matches)return;const c=e.target.closest&&e.target.closest('.card,.of,.portal');if(c!==ultimo)solta();if(!c)return;ultimo=c;
 const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--ry',((x-.5)*9).toFixed(2)+'deg');c.style.setProperty('--rx',((.5-y)*7).toFixed(2)+'deg');c.style.setProperty('--gx',Math.round(x*100)+'%');c.style.setProperty('--gy',Math.round(y*100)+'%')},{passive:true});
document.addEventListener('pointerleave',solta);

/* ===== FOTOS: fundo branco some no cartão, foto com cenário preenche o cartão ===== */
const provaC=document.createElement('canvas');provaC.width=provaC.height=64;const prova=provaC.getContext('2d',{willReadFrequently:true});
function fundoBranco(im){if(/sem-foto\.svg/.test(im.src))return true;/* olha só a beirada fina: produto que chega perto da borda ainda é foto de fundo branco */prova.fillStyle='#fff';prova.fillRect(0,0,64,64);prova.drawImage(im,0,0,64,64);
 const d=prova.getImageData(0,0,64,64).data;let claros=0,n=0;for(let i=0;i<64;i++)[[i,0],[0,i],[63,i]].forEach(([x,y])=>{const k=(y*64+x)*4;n++;if(Math.min(d[k],d[k+1],d[k+2])>=247)claros++});return claros/n>.6}
const marcaFoto=(f,b)=>{f.classList.toggle('f-branco',b);f.classList.toggle('f-cena',!b)};
document.addEventListener('load',e=>{const im=e.target,f=im.tagName==='IMG'&&im.closest('.foto');if(!f)return;
 /* As fotos dos sites das marcas têm fundo branco e não deixam ler os pixels */
 if(/gbmedia\.com\.br|natura\.com/.test(im.src))return marcaFoto(f,true);
 if(new URL(im.src).origin===location.origin||/^data:/.test(im.src))return marcaFoto(f,fundoBranco(im));
 const c=new Image();c.crossOrigin='anonymous';c.onload=()=>marcaFoto(f,fundoBranco(c));c.onerror=()=>marcaFoto(f,true);c.src=im.src},true);

window.Efeitos={cortina,estouro};
})();
