'use strict';
// Cartas colecionáveis: séries com style 'carta' viram cartas desenhadas no aparelho (canvas).
const CARD_ATK=['Sono Profundo','Cobertor Quentinho','Sonho Bom','Lua Cheia','Descanso Pleno','Ritmo Perfeito','Noite Estrelada','Sono dos Justos','Corpo Renovado','Mente Serena','Aurora Furta-cor','Lenda do Descanso'];
const FIT_ATK=['Primeiro Passo','Ritmo Firme','Fôlego Novo','Passada Leve','Força Total','Energia Pura','Corpo em Movimento','Resistência de Aço','Supera Limites','Imparável','Aurora Furta-cor','Lenda do Movimento'];
const EMOJI_FONT='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const CARD_PV={7:100,15:110,30:120,45:130,60:140,90:160,120:180,150:200,180:220,240:250,300:280,365:365};
const CARD_DESC='Concede {n} {u} de sono de ótima qualidade.';
const CARD_MULTI=['#c8333b','#e0645a','#d9772e','#3f8a5b','#2a8a8a','#2f5f9f','#3f4aa0','#6b4fa8','#c0487a','#8b1e3f'];
const cardCache=new Map(),artCache=new Map();
const isCarta=s=>groupOf(s)?.style==='carta';
function cardInfo(s){const g=groupOf(s),p=pageOf(s.id),list=p.slots.filter(x=>x.grp===g.id).sort((a,b)=>a.ms-b.ms),i=list.indexOf(s),last=i===list.length-1&&list.length>1,prevLast=i===list.length-2&&list.length>2;
 const mode=last?'gold':prevLast?'holo':'normal',tier=i/(Math.max(1,list.length-1)),sono=/noite|sono|dorm/i.test(g.unit+' '+g.name),L=sono?CARD_ATK:FIT_ATK;
 const atk=last?L[L.length-1]:prevLast?L[L.length-2]:L[Math.min(i,L.length-3)],U=g.unit==='km'?'km':g.unit.charAt(0).toUpperCase()+g.unit.slice(1);
 return{g,sono,emoji:g.emoji||'',ms:s.ms,unit:g.unit,title:`${fmtLong(s.ms)} ${U}`,pv:sono&&CARD_PV[s.ms]||100+Math.round(tier*26)*10,atk,dmg:sono?Math.round(s.ms*10):40+(i+1)*30,
  desc:(g.desc||CARD_DESC).replaceAll('{n}',fmtLong(s.ms)).replaceAll('{u}',g.unit),stage:last?'LENDÁRIA':tier>=.6?'ESTÁGIO 2':tier>=.3?'ESTÁGIO 1':'BÁSICO',rar:last?'★★':prevLast?'★':tier>=.6?'★':tier>=.3?'◆':'●',mode,color:g.multi?CARD_MULTI[i%CARD_MULTI.length]:(g.cc||'#c8333b'),num:numOf(s.id),energy:Math.min(4,1+Math.floor(tier*3.2))}}
async function cardArt(g){const a=prev.get(g.id);if(!a)return null;const k=a.id+'|'+a.px+'|'+a.py;if(artCache.has(k))return artCache.get(k);const pr=(async()=>{try{const src=await fullSrc(a);return{im:await loadImg(src),px:a.px,py:a.py}}catch{return null}})();artCache.set(k,pr);return pr}
function rr(x,_,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
function moon(x,cx,cy,r,fill){x.save();x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.arc(cx+r*.45,cy-r*.3,r*.85,0,Math.PI*2,true);x.fillStyle=fill;x.fill('evenodd');x.restore()}
function star4(x,cx,cy,r,fill){x.beginPath();x.moveTo(cx,cy-r);x.quadraticCurveTo(cx+r*.15,cy-r*.15,cx+r,cy);x.quadraticCurveTo(cx+r*.15,cy+r*.15,cx,cy+r);x.quadraticCurveTo(cx-r*.15,cy+r*.15,cx-r,cy);x.quadraticCurveTo(cx-r*.15,cy-r*.15,cx,cy-r);x.fillStyle=fill;x.fill()}
const mix=(h,t,k)=>{const a=parseInt(h.slice(1),16),b=parseInt(t.slice(1),16),f=(s)=>Math.round(((a>>s)&255)*(1-k)+((b>>s)&255)*k);return`rgb(${f(16)},${f(8)},${f(0)})`};
function wrapT(x,t,w){const out=[];let l='';for(const word of t.split(/\s+/)){const n=l?l+' '+word:word;if(x.measureText(n).width>w&&l){out.push(l);l=word}else l=n}out.push(l);return out}
async function drawCard(s,W=600){const o=cardInfo(s),H=W*4/3,u=W/600,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.scale(u,u);
 await Promise.all(['italic 800 46px "DM Sans"','700 20px "DM Sans"','400 22px "DM Sans"'].map(f=>document.fonts.load(f).catch(()=>{})));
 const gold=o.mode==='gold',holo=o.mode==='holo',F='"DM Sans", system-ui, sans-serif',ink=gold?'#4a3410':'#1d1a1a';
 // moldura externa
 let g=x.createLinearGradient(0,0,600,800);if(gold){[['#fff1b8',0],['#d9a93a',.25],['#fff3c4',.5],['#b8862a',.75],['#f7e08a',1]].forEach(([c,k])=>g.addColorStop(k,c))}else if(holo){[['#ffd6e8',0],['#d6f0ff',.2],['#fff6c8',.4],['#d8ffe4',.6],['#e8d8ff',.8],['#ffd6e8',1]].forEach(([c,k])=>g.addColorStop(k,c))}else{[['#f4f4f7',0],['#babdc7',.35],['#f7f7fa',.55],['#c4c7d0',1]].forEach(([c,k])=>g.addColorStop(k,c))}
 rr(x,0,0,0,600,800,30);x.fillStyle=g;x.fill();
 // corpo da carta
 const base=gold?'#e9bf55':o.color;g=x.createLinearGradient(0,0,600,800);g.addColorStop(0,gold?'#f6dc86':mix(base,'#ffffff',.18));g.addColorStop(.5,base);g.addColorStop(1,gold?'#c99632':mix(base,'#000000',.15));rr(x,0,18,18,564,764,18);x.fillStyle=g;x.fill();
 if(holo){x.save();rr(x,0,18,18,564,764,18);x.clip();x.globalCompositeOperation='overlay';x.globalAlpha=.7;const bg2=x.createLinearGradient(0,0,600,800);['#ff5fa2','#ffd45f','#6dffb0','#5fd0ff','#b05fff','#ff5fa2','#ffd45f'].forEach((c,i)=>bg2.addColorStop(i/6,c));x.fillStyle=bg2;x.fillRect(0,0,600,800);x.restore()}
 x.save();rr(x,0,18,18,564,764,18);x.clip();x.globalAlpha=.12;x.fillStyle='#fff';for(let i=-2;i<8;i++){x.beginPath();x.moveTo(i*110,0);x.lineTo(i*110+60,0);x.lineTo(i*110-140,800);x.lineTo(i*110-200,800);x.fill()}x.restore();
 // topo: estágio, nome, PV, tipo
 x.font=`italic 700 19px ${F}`;const st=o.stage,sw=x.measureText(st).width+30;rr(x,0,34,34,sw,38,19);x.fillStyle=gold?'#fff6d8':'#fffaf0';x.fill();x.lineWidth=2;x.strokeStyle='#0003';x.stroke();x.fillStyle=ink;x.textBaseline='middle';x.fillText(st,49,54);
 x.font=`700 40px ${F}`;const pvW=x.measureText(String(o.pv)).width+34;x.font=`italic 800 46px ${F}`;let tw=x.measureText(o.title).width,maxT=505-pvW-12-(34+sw+14);const ts=tw>maxT?46*maxT/tw:46;x.font=`italic 800 ${ts}px ${F}`;x.fillStyle=ink;x.fillText(o.title,34+sw+14,56);
 x.textAlign='right';x.font=`700 40px ${F}`;x.fillText(String(o.pv),505,58);const pvw=x.measureText(String(o.pv)).width;x.font=`italic 700 18px ${F}`;x.fillText('PV',505-pvw-6,62);x.textAlign='left';
 x.beginPath();x.arc(546,56,25,0,Math.PI*2);x.fillStyle=gold?'#b8862a':'#7a1426';x.fill();x.lineWidth=3;x.strokeStyle=gold?'#fff1b8':'#f6d9a8';x.stroke();if(o.emoji){x.font=`26px ${EMOJI_FONT}`;x.textAlign='center';x.fillText(o.emoji,546,58);x.textAlign='left'}else moon(x,544,57,15,gold?'#fff6d0':'#f6d27f');
 // ilustração
 const AX=40,AY=96,AW=520,AH=378;rr(x,0,AX-6,AY-6,AW+12,AH+12,18);x.fillStyle=gold?'#fff3c4':'#f6e7b8';x.fill();
 x.save();rr(x,0,AX,AY,AW,AH,14);x.clip();const art=await cardArt(o.g);
 if(art){const im=art.im,k=Math.max(AW/im.naturalWidth,AH/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;x.drawImage(im,AX+(AW-w)*art.px/100,AY+(AH-h)*art.py/100,w,h)}
 else if(!o.sono){const ng=x.createLinearGradient(AX,AY,AX+AW,AY+AH);ng.addColorStop(0,mix(o.color,'#ffffff',.55));ng.addColorStop(1,mix(o.color,'#ffffff',.12));x.fillStyle=ng;x.fillRect(AX,AY,AW,AH);x.globalAlpha=.18;for(let i=0;i<9;i++){x.beginPath();x.arc(AX+60+i*58,AY+AH-30-((i*37)%90),24+((i*13)%30),0,Math.PI*2);x.fillStyle='#fff';x.fill()}x.globalAlpha=1;for(const [sx,sy,r] of[[AX+50,AY+50,12],[AX+AW-60,AY+70,16],[AX+AW-40,AY+AH-90,10]])star4(x,sx,sy,r,'#ffffffcc');x.textAlign='center';x.textBaseline='middle';x.font=`150px ${EMOJI_FONT}`;x.fillText(o.emoji||'⭐',AX+AW/2,AY+AH*.38);x.font=`italic 800 ${fmtShort(o.ms).length>5?74:96}px ${F}`;x.fillStyle='#fff';x.shadowColor='#0004';x.shadowBlur=8;x.fillText(fmtShort(o.ms),AX+AW/2,AY+AH*.74);x.shadowBlur=0;x.font=`700 24px ${F}`;x.fillText(o.unit.toUpperCase(),AX+AW/2,AY+AH*.9);x.textAlign='left'}
 else{const ng=x.createLinearGradient(0,AY,0,AY+AH);ng.addColorStop(0,mix(o.color,'#0b1030',.55));ng.addColorStop(1,mix(o.color,'#1a1240',.25));x.fillStyle=ng;x.fillRect(AX,AY,AW,AH);let h0=o.ms*9973;const R=()=>((h0=(h0*16807)%2147483647)/2147483647);for(let i=0;i<40;i++){x.globalAlpha=.4+R()*.6;x.fillStyle='#fff';x.beginPath();x.arc(AX+R()*AW,AY+R()*AH,1+R()*2,0,Math.PI*2);x.fill()}x.globalAlpha=1;moon(x,AX+AW*.76,AY+AH*.28,62,'#f6e3a8');x.font=`italic 800 170px ${F}`;x.fillStyle='#fff';x.globalAlpha=.92;x.textAlign='center';x.textBaseline='alphabetic';x.fillText(fmtShort(o.ms),AX+AW*.42,AY+AH*.78);x.font=`700 26px ${F}`;x.fillText(o.unit.toUpperCase(),AX+AW*.42,AY+AH*.9);x.textBaseline='middle';x.textAlign='left';x.globalAlpha=1}
 if(gold){x.globalCompositeOperation='color';x.fillStyle='#d9a93a';x.fillRect(AX,AY,AW,AH);x.globalCompositeOperation='soft-light';const gg=x.createLinearGradient(AX,AY,AX+AW,AY+AH);gg.addColorStop(0,'#fff6c8');gg.addColorStop(.5,'#b8862a');gg.addColorStop(1,'#fff1b8');x.fillStyle=gg;x.fillRect(AX,AY,AW,AH);x.globalCompositeOperation='source-over';x.globalAlpha=.18;x.fillStyle='#fff8dc';x.fillRect(AX,AY,AW,AH);x.globalAlpha=1}
 if(holo){x.globalCompositeOperation='soft-light';x.globalAlpha=.85;const hg=x.createLinearGradient(AX,AY,AX+AW,AY+AH);['#ff5fa2','#ffd45f','#6dffb0','#5fd0ff','#b05fff','#ff5fa2','#ffd45f','#6dffb0'].forEach((c,i)=>hg.addColorStop(i/7,c));x.fillStyle=hg;x.fillRect(AX,AY,AW,AH);x.globalCompositeOperation='screen';x.globalAlpha=.35;for(let i=-3;i<6;i++){const sg=x.createLinearGradient(AX+i*120,AY,AX+i*120+90,AY+AH);sg.addColorStop(0,'#ffffff00');sg.addColorStop(.5,['#ffb3e0','#b3f0ff','#fff3b3','#c8b3ff'][(i+8)%4]);sg.addColorStop(1,'#ffffff00');x.fillStyle=sg;x.beginPath();x.moveTo(AX+i*120,AY);x.lineTo(AX+i*120+90,AY);x.lineTo(AX+i*120-30,AY+AH);x.lineTo(AX+i*120-120,AY+AH);x.fill()}x.globalCompositeOperation='source-over';x.globalAlpha=1}
 x.restore();if(holo||gold){for(const [sx,sy,r] of[[AX+30,AY+30,10],[AX+AW-40,AY+50,14],[AX+60,AY+AH-40,8],[AX+AW-70,AY+AH-60,11]])star4(x,sx,sy,r,'#ffffffdd')}
 // painel do golpe
 const PY=490;rr(x,0,30,PY,540,206,16);x.fillStyle=gold?'#fff4cf':'#fdf3e0';x.fill();x.save();x.globalAlpha=.09;if(o.sono)moon(x,486,PY+118,64,gold?'#b8862a':o.color);else star4(x,486,PY+118,64,gold?'#b8862a':o.color);x.restore();
 for(let i=0;i<o.energy;i++){const cx=66+i*40,cy=PY+42;x.beginPath();x.arc(cx,cy,17,0,Math.PI*2);x.fillStyle='#f2d27a';x.fill();x.beginPath();x.arc(cx,cy,12,0,Math.PI*2);x.fillStyle='#fffaf0';x.fill();star4(x,cx,cy,9,'#1d1a1a')}
 const ax=56+o.energy*40+8;x.fillStyle=ink;x.font=`700 40px ${F}`;const dW=x.measureText(String(o.dmg)).width;x.font=`italic 800 32px ${F}`;let aw=x.measureText(o.atk).width,amax=548-dW-16-ax;if(aw>amax)x.font=`italic 800 ${32*amax/aw}px ${F}`;x.fillText(o.atk,ax,PY+44);
 x.textAlign='right';x.font=`700 40px ${F}`;x.fillText(String(o.dmg),548,PY+44);x.textAlign='left';
 x.font=`italic 400 24px ${F}`;x.fillStyle=gold?'#5a4416':'#2b2324';wrapT(x,o.desc,488).slice(0,3).forEach((l,i)=>x.fillText(l,52,PY+92+i*32));
 // linha de status
 const SY=708;rr(x,0,34,SY,330,34,17);x.fillStyle='#fffaf0';x.fill();x.lineWidth=1.5;x.strokeStyle='#0002';x.stroke();rr(x,0,372,SY,194,34,17);x.fill();x.stroke();
 x.fillStyle=ink;x.font=`italic 700 15px ${F}`;x.fillText('Fraqueza',48,SY+18);x.font=`400 15px ${F}`;x.fillText('telas ×2',123,SY+18);x.font=`italic 700 15px ${F}`;x.fillText('Resistência',200,SY+18);x.font=`400 15px ${F}`;x.fillText('café −20',291,SY+18);
 x.font=`italic 700 15px ${F}`;x.fillText('Recuo',388,SY+18);for(let i=0;i<2;i++){const cx=460+i*28;x.beginPath();x.arc(cx,SY+17,11,0,Math.PI*2);x.fillStyle='#f2d27a';x.fill();star4(x,cx,SY+17,7,'#1d1a1a')}
 x.font=`600 13px ${F}`;x.fillStyle=gold?'#5a4416':'#ffffffd0';x.fillText(`nº ${o.num} · ${cur?.title||''} ${cur?.year||''}`,40,766);x.textAlign='right';x.fillText(o.rar,560,766);x.textAlign='left';
 return cv}
async function cardURL(s,W=360){const o=cardInfo(s),a=prev.get(o.g.id),k=[s.id,W,o.color,o.title,o.desc,o.mode,o.num,a?.id,a?.px,a?.py,o.g.name].join('|');if(cardCache.has(k))return cardCache.get(k);
 const pr=drawCard(s,W).then(cv=>cv.toDataURL('image/jpeg',W>400?.9:.86));cardCache.set(k,pr);pr.catch(()=>cardCache.delete(k));return pr}
async function fillCards(root=document){for(const im of root.querySelectorAll('img[data-card]')){const s=slotById(im.dataset.card);if(!s||!isCarta(s))continue;try{const u=await cardURL(s);if(im.isConnected)im.src=u}catch{}}}
