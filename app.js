'use strict';
const $=x=>document.getElementById(x);
const sb=window.supabase?.createClient('https://xnqhbicvmjzqxzqnatqp.supabase.co','sb_publishable_mVvI7bFqNltSEXdX_qjPGw_zyK8v6Q4',{auth:{storageKey:'mural-auth-v1'}});
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID().replace(/-/g,'').slice(0,12);
const HEX=/^#[0-9a-fA-F]{6}$/, IDRE=/^[a-zA-Z0-9_-]{1,40}$/, IMGRE=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const MOBILE=()=>innerWidth<900;

// ---------- Fontes, paletas, formatos
const FONTS={display:['DM Serif Display',400,'Destaque'],serif:['Fraunces',500,'Serifa'],hand:['Caveat',500,'Manuscrita'],sans:['DM Sans',400,'Simples'],mono:['Special Elite',400,'Máquina'],script:['Pinyon Script',400,'Cursiva']};
const fam=f=>`'${FONTS[f][0]}', Georgia, serif`;
const PALS=[
 ['Vinho',['#4a1220','#6b1a28','#8b1e3f','#b8394f','#d8576b','#e3a3ad','#f3d9d6','#f6ece1']],
 ['Inverno profundo',['#8b1e3f','#5b1a2e','#b0306a','#4b2c6b','#1f2a4d','#2a4bb5','#0f6b54','#4a4b52','#1d1a1f','#fbfbfb']],
 ['Terrosos',['#c9714d','#b88c5a','#d9c79a','#e6b98a','#7a8f6a','#6b4a35','#8a6a4a','#f3e9dc']],
 ['Pastéis',['#e8a0aa','#f2c6b4','#f0d88a','#cfe0d3','#9db4d8','#c9b6dd','#b9d7e0','#fbf6ee']],
 ['Vivos',['#d9584d','#c4515c','#e07a5f','#f0b94b','#7a9a6a','#4f8a8b','#6fa8c8','#9b7fb8']],
 ['Neutros',['#ffffff','#fffaf2','#f4eee4','#d8cbb8','#a89b8e','#6a5f58','#3a3330','#000000']]];
const BGS=['#6b1a28','#8b1e3f','#ffffff','#fffaf2','#f6efe6','#f4eee4','#efe7dc','#d9bf98','#c79b6d','#f6d9d6','#e6ecd8','#dde6ef','#efdcea','#f3e6c4','#1f2a4d','#5b1a2e','#1d1a1f','#2f3b33'];
const PATTERNS=[['liso','Liso'],['pontos','Pontinhos'],['grade','Quadriculado'],['linhas','Pautado'],['textura','Papel']];
const RATIOS={'4:5':[1080,1350,'Retrato'],'9:16':[1080,1920,'Celular'],'1:1':[1080,1080,'Quadrado'],'16:9':[1920,1080,'Paisagem'],'a4':[1240,1754,'A4']};
const FRAMES=[['borda','Borda branca'],['polaroid','Polaroid'],['fita','Com fita'],['redonda','Redonda'],['arco','Arco'],['nenhuma','Sem moldura']];
const SHAPES=[['rect','Papel'],['circ','Círculo'],['arco','Arco'],['mancha','Mancha'],['rasgado','Papel rasgado'],['etiqueta','Etiqueta'],['moldura','Moldura']];

// ---------- Estado
let user=null,boards=[],cur=null,sel=null,hist=[],fut=[],changeN=0,savedN=0,saving=false,saveT=null,conflict=false,fileTarget=null,sheetKind=null,artCat='Todas',artQ='';
const els=new Map();
const toast=(s,ms=2600)=>{const t=$('toast');t.textContent=s;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),ms)};
const st=s=>$('st').textContent=s;
const D=()=>cur.data, items=()=>cur.data.items, find=id=>items().find(i=>i.id===id), selItem=()=>sel?find(sel):null;

// ---------- Validação
const TYPES=['art','text','img','shape','swatch','note','list'];const MARKS=[['caixa','Caixinha'],['bolinha','Bolinha'],['nenhum','Sem marcador']],CARDS=[['rasgado','Papel rasgado'],['papel','Papel'],['postit','Post-it'],['nenhum','Sem fundo']];
function validItem(i){if(!i||!IDRE.test(i.id)||!TYPES.includes(i.t))return false;if(!['x','y'].every(k=>num(i[k],-20000,20000))||!num(i.w,1,20000)||!num(i.h,1,20000)||!num(i.r,-360,360)||!num(i.o,0,1)||typeof i.f!=='boolean')return false;
 if('c'in i&&!HEX.test(i.c))return false;
 if(i.t==='art')return typeof i.k==='string'&&i.k.length<40;
 if(i.t==='text')return typeof i.s==='string'&&i.s.length<2000&&i.font in FONTS&&num(i.size,4,4000)&&['start','middle','end'].includes(i.al)&&(i.tbg===''||HEX.test(i.tbg))&&(i.tsh===undefined||['reto','rasgado'].includes(i.tsh));
 if(i.t==='list')return Array.isArray(i.li)&&i.li.length<=40&&i.li.every(x=>x&&typeof x.s==='string'&&x.s.length<=300&&typeof x.ok==='boolean')&&typeof i.ti==='string'&&i.ti.length<=120&&i.font in FONTS&&num(i.size,4,4000)&&num(i.ww,3,40)&&MARKS.some(m=>m[0]===i.mk)&&CARDS.some(m=>m[0]===i.bgk)&&HEX.test(i.bc);
 if(i.t==='note')return typeof i.s==='string'&&i.s.length<2000;
 if(i.t==='img')return (i.src===''||IMGRE.test(i.src))&&num(i.ar,.05,20)&&FRAMES.some(f=>f[0]===i.fr)&&typeof(i.cap??'')==='string';
 if(i.t==='shape')return SHAPES.some(s=>s[0]===i.sh);
 return true}
function valid(d){return d&&d.version===1&&num(d.w,200,4000)&&num(d.h,200,4000)&&d.bg&&HEX.test(d.bg.c)&&PATTERNS.some(p=>p[0]===d.bg.p)&&Array.isArray(d.items)&&d.items.length<=400&&d.items.every(validItem)&&(d.thumb===undefined||d.thumb===''||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.thumb))}

// ---------- Medidas de texto
const mctx=document.createElement('canvas').getContext('2d');
const tpad=i=>i.tbg?i.size*.42:(i.font==='script'||i.font==='hand'?i.size*.22:i.size*.1);
function measure(i){const cx=i.x+i.w/2,cy=i.y+i.h/2,[f,wt]=FONTS[i.font];mctx.font=`${wt} ${i.size}px "${f}"`;const lines=(i.s||' ').split('\n');const mw=Math.max(...lines.map(l=>mctx.measureText(l||' ').width));i.w=Math.max(10,mw+tpad(i)*2);i.h=lines.length*i.size*1.2+(i.tbg?i.size*.5:i.size*.15);i.x=cx-i.w/2;i.y=cy-i.h/2;return i}
function wrap(s,font,maxW){mctx.font=font;const out=[];for(const para of String(s).split('\n')){let line='';for(const w of para.split(/\s+/)){const t=line?line+' '+w:w;if(mctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t}out.push(line)}return out}

// ---------- Papel rasgado
function rng(str){let h=1779033703^str.length;for(let k=0;k<str.length;k++){h=Math.imul(h^str.charCodeAt(k),3432918353);h=h<<13|h>>>19}return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}
function torn(w,h,seed,amp,grow=0){const R=rng(seed),x0=-w/2-grow,y0=-h/2-grow,x1=w/2+grow,y1=h/2+grow,st=Math.max(6,Math.min(w,h)/9),j=()=>(R()-.5)*2*amp,p=[];
 for(let x=x0;x<x1;x+=st*(.6+R()*.8))p.push([x,y0+j()]);for(let y=y0;y<y1;y+=st*(.6+R()*.8))p.push([x1+j(),y]);for(let x=x1;x>x0;x-=st*(.6+R()*.8))p.push([x,y1+j()]);for(let y=y1;y>y0;y-=st*(.6+R()*.8))p.push([x0+j(),y]);
 return 'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' L')+'Z'}
function tornSVG(i,w,h,fill,shadow=true){const a=Math.max(2,Math.min(14,Math.min(w,h)*.022));return `<g${shadow?' filter="url(#sh)"':''}><path d="${torn(w,h,i.id+'f',a*1.4,a*.9)}" fill="${lum(fill)<.45?artShade(fill,.35):'#fffdf8'}"/></g><path d="${torn(w,h,i.id,a)}" fill="${fill}"/>`}
// ---------- Listas
function listLayout(i){const S=i.size,[f,wt]=FONTS[i.font],font=`${wt} ${S}px "${f}"`,pad=S*.8,bx=i.mk==='nenhum'?0:S*.72,gap=i.mk==='nenhum'?0:S*.45,maxW=i.ww*S,lh=S*1.1,ts=S*1.3,tfont=`${wt} ${ts}px "${f}"`;
 let y=pad,tw=0,title=[];if(i.ti){title=wrap(i.ti,tfont,maxW+bx+gap);mctx.font=tfont;for(const l of title)tw=Math.max(tw,mctx.measureText(l).width);y+=title.length*ts*1.05+S*.35}
 const rows=[];for(const it of i.li){const lines=wrap(it.s||' ',font,maxW);mctx.font=font;for(const l of lines)tw=Math.max(tw,mctx.measureText(l).width+bx+gap);rows.push({it,lines,y});y+=lines.length*lh+S*.34}
 return{S,pad,bx,gap,lh,ts,title,rows,w:pad*2+Math.max(tw,S*3),h:Math.max(y+pad-S*.34,S*2.4)}}
function measureList(i){const cx=i.x+i.w/2,cy=i.y+i.h/2,L=listLayout(i);i.w=L.w;i.h=L.h;i.x=cx-i.w/2;i.y=cy-i.h/2;return i}
function listBody(i){const L=listLayout(i),x=-i.w/2,y=-i.h/2,F=fam(i.font),W8=FONTS[i.font][1];let s='';
 if(i.bgk==='rasgado')s+=tornSVG(i,i.w,i.h,i.bc);else if(i.bgk==='papel')s+=`<rect x="${x}" y="${y}" width="${i.w}" height="${i.h}" fill="${i.bc}" filter="url(#sh)"/>`;else if(i.bgk==='postit')s+=`<rect x="${x}" y="${y}" width="${i.w}" height="${i.h}" fill="${i.bc}" filter="url(#sh)"/><rect x="${-i.w*.18}" y="${y-L.S*.35}" width="${i.w*.36}" height="${L.S*.8}" fill="#f1e6c2" opacity=".85" transform="rotate(-3)"/>`;
 s+=`<g transform="translate(${x} ${y}) scale(${i.w/L.w} ${i.h/L.h})">`;L.title.forEach((l,n)=>s+=`<text x="${L.w/2}" y="${L.pad+L.ts*1.05*(n+.5)}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="${W8}" font-size="${L.ts}" fill="${i.c}">${esc(l)}</text>`);
 for(const r of L.rows){const cy=r.y+L.lh/2,bx=L.bx,X=L.pad;
  if(i.mk==='caixa')s+=`<rect x="${X}" y="${cy-bx/2}" width="${bx}" height="${bx}" rx="${bx*.1}" fill="none" stroke="${i.c}" stroke-width="${L.S*.075}"/>`+(r.it.ok?`<path d="M${X+bx*.18} ${cy} L${X+bx*.45} ${cy+bx*.32} L${X+bx*1.08} ${cy-bx*.75}" fill="none" stroke="${i.c}" stroke-width="${L.S*.1}" stroke-linecap="round" stroke-linejoin="round"/>`:'');
  else if(i.mk==='bolinha')s+=`<circle cx="${X+bx/2}" cy="${cy}" r="${bx*.2}" fill="${i.c}"/>`;
  r.lines.forEach((l,n)=>s+=`<text x="${X+bx+L.gap}" y="${r.y+L.lh*(n+.5)}" dominant-baseline="central" font-family="${F}" font-weight="${W8}" font-size="${L.S}" fill="${i.c}"${r.it.ok&&i.mk==='nenhum'?' text-decoration="line-through"':''}>${esc(l)}</text>`)}
 return s+'</g>'}
// ---------- Desenho dos itens
const ink='#3a3330';
function fitImg(i){const cy=i.y+i.h/2,{pad,bot}=framePad(i),ar=i.fr==='redonda'?1:i.ar;i.h=(i.w-pad*2)/ar+pad+bot;i.y=cy-i.h/2}
function framePad(i){const w=i.w;return i.fr==='polaroid'?{pad:w*.06,bot:w*.24}:i.fr==='borda'?{pad:w*.045,bot:w*.045}:{pad:0,bot:0}}
function body(i,exp){const w=i.w,h=i.h,x=-w/2,y=-h/2;let s='';
 const hit=exp?'':`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
 switch(i.t){
 case 'art':s=`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 100 100" overflow="visible" preserveAspectRatio="none">${artInner(i.k,i.c)}</svg>`;break;
 case 'shape':{const c=i.c;const sh=['rect','etiqueta'].includes(i.sh)?' filter="url(#sh)"':'';if(i.sh==='rasgado'){s=tornSVG(i,w,h,c);break}
  if(i.sh==='rect')s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w,h)*.025}" fill="${c}"${sh}/>`;
  else if(i.sh==='circ')s=`<ellipse cx="0" cy="0" rx="${w/2}" ry="${h/2}" fill="${c}"/>`;
  else if(i.sh==='arco'){const r=w/2;s=`<path d="M${x} ${y+h} V${y+Math.min(r,h)} A${r} ${Math.min(r,h)} 0 0 1 ${x+w} ${y+Math.min(r,h)} V${y+h}Z" fill="${c}"/>`}
  else if(i.sh==='moldura'){const t=Math.min(w,h)*.06;s=`<rect x="${x+t/2}" y="${y+t/2}" width="${w-t}" height="${h-t}" fill="none" stroke="${c}" stroke-width="${t}"/>`}
  else{const p={mancha:'M52 4 C76 2 98 20 96 46 C94 70 82 96 54 96 C26 98 4 82 4 54 C4 28 26 6 52 4Z',etiqueta:'M0 8 Q0 0 8 0 H76 L100 50 L76 100 H8 Q0 100 0 92Z'}[i.sh];
   s=`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible"><path d="${p}" fill="${c}"${sh}/>${i.sh==='etiqueta'?`<circle cx="80" cy="50" r="5" fill="#fff" stroke="${ink}" stroke-width="1" vector-effect="non-scaling-stroke"/>`:''}</svg>`}
  break}
 case 'swatch':{const pad=w*.07,fs=w*.1;s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w*.03}" fill="#fff" filter="url(#sh)"/><rect x="${x+pad}" y="${y+pad}" width="${w-pad*2}" height="${h-pad-fs*2.6}" fill="${i.c}"/><text x="${x+pad}" y="${y+h-fs*1.1}" font-family="${fam('sans')}" font-weight="600" font-size="${fs}" fill="${ink}" dominant-baseline="central">${i.c.toUpperCase()}</text>`;break}
 case 'note':{let fs=Math.max(12,w*.12),lines;const maxW=w*.8;for(;;){lines=wrap(i.s,`500 ${fs}px "Caveat"`,maxW);if(lines.length*fs*1.15<=h*.8||fs<=12)break;fs*=.9}
  const top=-lines.length*fs*1.15/2;const dark=lum(i.c)<.45;
  s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${i.c}" filter="url(#sh)"/><rect x="${x+w*.3}" y="${y-h*.04}" width="${w*.4}" height="${h*.09}" fill="#e8d9a8" opacity=".85" transform="rotate(-3)"/>`+lines.map((l,k)=>`<text x="0" y="${top+fs*1.15*(k+.5)}" text-anchor="middle" dominant-baseline="central" font-family="${fam('hand')}" font-weight="500" font-size="${fs}" fill="${dark?'#fffaf2':ink}">${esc(l)}</text>`).join('');break}
 case 'text':{const lines=(i.s||' ').split('\n'),S=i.size,lh=S*1.2,pad=tpad(i),top=-h/2+(i.tbg?S*.25:S*.075),ax=i.al==='start'?x+pad:i.al==='end'?-x-pad:0;
  if(i.tbg)s+=i.tsh==='rasgado'?tornSVG(i,w,h,i.tbg):`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${S*.12}" fill="${i.tbg}"/>`;
  s+=lines.map((l,k)=>`<text x="${ax}" y="${top+lh*(k+.5)}" text-anchor="${i.al}" dominant-baseline="central" font-family="${fam(i.font)}" font-weight="${FONTS[i.font][1]}" font-size="${S}" fill="${i.c}" xml:space="preserve">${esc(l)}</text>`).join('');break}
 case 'list':s=listBody(i);break;
 case 'img':{const {pad,bot}=framePad(i),px=x+pad,py=y+pad,pw=w-pad*2,ph=h-pad-bot,cid='c'+i.id+(exp?'x':'');
  let clip=i.fr==='redonda'?`<ellipse cx="${px+pw/2}" cy="${py+ph/2}" rx="${pw/2}" ry="${ph/2}"/>`:i.fr==='arco'?`<path d="M${px} ${py+ph} V${py+pw/2} A${pw/2} ${pw/2} 0 0 1 ${px+pw} ${py+pw/2} V${py+ph}Z"/>`:`<rect x="${px}" y="${py}" width="${pw}" height="${ph}"/>`;
  if(pad)s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fffdf8" filter="url(#sh)"/>`;
  else if(i.fr!=='nenhuma'&&i.src)s+=`<g filter="url(#sh)">${clip.replace('/>',' fill="#fff"/>')}</g>`;
  s+=`<clipPath id="${cid}">${clip}</clipPath>`;
  if(i.src)s+=`<image href="${esc(i.src)}" x="${px}" y="${py}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"/>`;
  else s+=`<g clip-path="url(#${cid})"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="#ece3d6"/>${clip.replace('/>',` fill="none" stroke="#b9ab98" stroke-width="${w*.012}" stroke-dasharray="${w*.03} ${w*.02}"/>`)}</g>${exp?'':`<svg x="${-pw*.16}" y="${py+ph/2-pw*.24}" width="${pw*.32}" height="${pw*.32}" viewBox="0 0 100 100">${artInner('camera','#b9ab98')}</svg><text x="0" y="${py+ph/2+pw*.17}" text-anchor="middle" font-family="${fam('sans')}" font-size="${pw*.065}" fill="#8a7d70">toque 2× para pôr foto</text>`}`;
  if(i.fr==='fita')s+=`<svg x="${-w*.22}" y="${y-w*.09}" width="${w*.44}" height="${w*.18}" viewBox="0 25 100 50" preserveAspectRatio="none" transform="rotate(-4)">${artInner('fita','#e8d9a8')}</svg>`;
  if(i.fr==='polaroid'&&i.cap)s+=`<text x="0" y="${y+h-bot/2}" text-anchor="middle" dominant-baseline="central" font-family="${fam('hand')}" font-weight="500" font-size="${bot*.42}" fill="${ink}">${esc(i.cap)}</text>`;
  break}}
 return hit+s}
function lum(h){const n=parseInt(h.slice(1),16);return((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)/255}
const tf=(i,flip=true)=>`translate(${i.x+i.w/2} ${i.y+i.h/2}) rotate(${i.r})${flip&&i.f?' scale(-1 1)':''}`;
function defs(d){const k=d.w/1080,c=d.bg.c,l=artShade(c,lum(c)<.45?.18:-.1);
 return `<filter id="sh" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="${4*k}" stdDeviation="${6*k}" flood-color="#3a3330" flood-opacity=".22"/></filter>`+
 `<filter id="nz"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .23  0 0 0 0 .2  0 0 0 0 .18  0 0 0 -1.1 .9"/></filter>`+
 `<pattern id="pt-pontos" width="${28*k}" height="${28*k}" patternUnits="userSpaceOnUse"><circle cx="${14*k}" cy="${14*k}" r="${2*k}" fill="${l}"/></pattern>`+
 `<pattern id="pt-grade" width="${40*k}" height="${40*k}" patternUnits="userSpaceOnUse"><path d="M${40*k} 0 V${40*k} H0" fill="none" stroke="${l}" stroke-width="${1.4*k}"/></pattern>`+
 `<pattern id="pt-linhas" width="${10*k}" height="${46*k}" patternUnits="userSpaceOnUse"><path d="M0 ${45*k} H${10*k}" stroke="${l}" stroke-width="${1.6*k}"/></pattern>`}
function bgSVG(d){const p=d.bg.p;return `<rect width="${d.w}" height="${d.h}" fill="${d.bg.c}"/>`+(p==='textura'?`<rect width="${d.w}" height="${d.h}" filter="url(#nz)" opacity=".16"/>`:p!=='liso'?`<rect width="${d.w}" height="${d.h}" fill="url(#pt-${p})"/>`:'')}
// SVG completo (exportação, miniatura, prévias)
function boardSVG(d,fontCss=''){return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.w}" height="${d.h}" viewBox="0 0 ${d.w} ${d.h}"><defs>${fontCss?`<style>${fontCss}</style>`:''}${defs(d)}</defs>${bgSVG(d)}`+d.items.map(i=>`<g transform="${tf(i)}" opacity="${i.o}">${body(i,true)}</g>`).join('')+'</svg>'}

// ---------- Fontes embutidas para exportar
let fontCache=null;
function getFontCss(){if(fontCache)return fontCache;const href=document.querySelector('link[href*="fonts.googleapis"]').href;
 fontCache=(async()=>{const css=await (await fetch(href)).text();const blocks=css.split('/*').slice(1).map(b=>{const n=b.indexOf('*/');return[b.slice(0,n).trim(),b.slice(n+2)]}).filter(([s])=>s==='latin'||s==='latin-ext');
  const out={};for(const[,b]of blocks){const f=(b.match(/font-family:\s*'([^']+)'/)||[])[1],u=(b.match(/url\(([^)]+)\)/)||[])[1];if(!f||!u)continue;const blob=await (await fetch(u)).blob();const data=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(blob)});(out[f]=out[f]||[]).push(b.replace(u,data))}return out})().catch(()=>{fontCache=null;return {}});return fontCache}
async function fontCssFor(d){const used=new Set();for(const i of d.items){if(i.t==='text'||i.t==='list')used.add(FONTS[i.font][0]);if(i.t==='note'||(i.t==='img'&&i.cap))used.add('Caveat');if(i.t==='swatch')used.add('DM Sans')}if(!used.size)return '';const all=await getFontCss();return [...used].flatMap(f=>(all[f]||[]).map(b=>'@font-face'+b.slice(b.indexOf('{')))).join('')}
async function rasterize(d,scale,type='image/png',q){const svg=boardSVG(d,await fontCssFor(d));const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();const cv=document.createElement('canvas');cv.width=Math.round(d.w*scale);cv.height=Math.round(d.h*scale);const g=cv.getContext('2d');g.drawImage(img,0,0,cv.width,cv.height);await new Promise(r=>setTimeout(r,60));g.clearRect(0,0,cv.width,cv.height);g.drawImage(img,0,0,cv.width,cv.height);return cv}
async function makeThumb(d){try{const cv=await rasterize(d,300/Math.max(d.w,d.h),'image/jpeg');return cv.toDataURL('image/jpeg',.72)}catch{return d.thumb||''}}

// ---------- Editor: desenho na tela
const svg=$('board');
function setupBoard(){const d=D();svg.setAttribute('viewBox',`0 0 ${d.w} ${d.h}`);svg.innerHTML=`<defs id="defs"></defs><g id="bg"></g><g id="items"></g><g id="ov"></g>`;els.clear();drawBg();fit();render()}
function drawBg(){const d=D();$('defs').innerHTML=defs(d);$('bg').innerHTML=bgSVG(d)}
function fit(){if(!cur)return;const s=$('stage'),d=D(),k=Math.min((s.clientWidth-24)/d.w,(s.clientHeight-24)/d.h);svg.style.width=d.w*k+'px';svg.style.height=d.h*k+'px';drawOv()}
const sig=i=>JSON.stringify({...i,x:0,y:0,r:0,f:0,o:0,src:i.src?i.src.length+i.src.slice(-32):''});
function render(){const g=$('items'),seen=new Set();for(const i of items()){seen.add(i.id);let e=els.get(i.id);const s=sig(i);if(!e){const n=document.createElementNS('http://www.w3.org/2000/svg','g');n.dataset.id=i.id;e={g:n,s:''};els.set(i.id,e)}if(e.s!==s){e.g.innerHTML=body(i);e.s=s}place(i,e.g);g.appendChild(e.g)}for(const[id,e]of els)if(!seen.has(id)){e.g.remove();els.delete(id)}if(sel&&!seen.has(sel))sel=null;drawOv();ctxBar();$('undo').disabled=!hist.length;$('redo').disabled=!fut.length}
function place(i,g){g.setAttribute('transform',tf(i));g.setAttribute('opacity',i.o)}
const upx=()=>D().w/svg.getBoundingClientRect().width;
function drawOv(){const ov=$('ov');if(!ov)return;const i=selItem();if(!i){ov.innerHTML='';return}const u=upx(),p=6*u,hr=13*u,w=i.w/2+p,h=i.h/2+p,ry=-h-30*u;
 ov.setAttribute('transform',tf(i,false));
 ov.innerHTML=`<rect x="${-w}" y="${-h}" width="${w*2}" height="${h*2}" fill="none" stroke="#8b2f3c" stroke-width="${1.6*u}" stroke-dasharray="${5*u} ${4*u}"/><path d="M0 ${-h} V${ry}" stroke="#8b2f3c" stroke-width="${1.6*u}"/>`+
 `<g data-h="rt" style="cursor:grab"><circle cx="0" cy="${ry}" r="${hr}" fill="#fff" stroke="#8b2f3c" stroke-width="${2*u}"/><path d="M${-5*u} ${ry-1*u} A${5*u} ${5*u} 0 1 1 ${-1*u} ${ry+5*u}" fill="none" stroke="#8b2f3c" stroke-width="${1.8*u}" stroke-linecap="round"/></g>`+
 `<g data-h="rs" style="cursor:nwse-resize"><circle cx="${w}" cy="${h}" r="${hr}" fill="#8b2f3c" stroke="#fff" stroke-width="${2*u}"/><path d="M${w-4*u} ${h+4*u} L${w+4*u} ${h-4*u} M${w+4*u} ${h-4*u} h${-4*u} M${w+4*u} ${h-4*u} v${4*u} M${w-4*u} ${h+4*u} h${4*u} M${w-4*u} ${h+4*u} v${-4*u}" stroke="#fff" stroke-width="${1.6*u}" stroke-linecap="round"/></g>`+
 `<g data-h="del" style="cursor:pointer"><circle cx="${-w}" cy="${-h}" r="${hr}" fill="#fff" stroke="#a33540" stroke-width="${2*u}"/><path d="M${-w-4*u} ${-h-4*u} l${8*u} ${8*u} M${-w+4*u} ${-h-4*u} l${-8*u} ${8*u}" stroke="#a33540" stroke-width="${2*u}" stroke-linecap="round"/></g>`}
function select(id){sel=id;drawOv();ctxBar()}

// ---------- Histórico e salvamento
const snap=()=>({w:D().w,h:D().h,bg:{...D().bg},items:items().map(o=>({...o}))});
function restore(s){const d=D();const resized=d.w!==s.w||d.h!==s.h;d.w=s.w;d.h=s.h;d.bg={...s.bg};d.items=s.items.map(o=>({...o}));if(resized)setupBoard();else{drawBg();render()}}
function commit(pre){hist.push(pre);if(hist.length>40)hist.shift();fut=[];render();touch()}
function change(fn){const pre=snap();fn();commit(pre)}
function undo(){if(!hist.length)return;fut.push(snap());restore(hist.pop());touch()}
function redo(){if(!fut.length)return;hist.push(snap());restore(fut.pop());touch()}
function touch(){changeN++;if(conflict)return;st('…');clearTimeout(saveT);saveT=setTimeout(save,1400)}
async function save(){if(!cur||conflict)return true;if(saving){clearTimeout(saveT);saveT=setTimeout(save,800);return false}if(changeN===savedN)return true;
 saving=true;const n=changeN;st('Salvando…');try{const d=D();d.thumb=await makeThumb(d);const size=JSON.stringify(d).length;if(size>9e6)throw Error('Este mural ficou grande demais para salvar. Remova algumas fotos.');
  const updated_at=new Date().toISOString();const {data,error}=await sb.from('mural_boards').update({title:cur.title,data:d,updated_at}).eq('id',cur.id).eq('updated_at',cur.rev).select('updated_at').maybeSingle();if(error)throw error;
  if(!data){conflict=true;st('⚠ Não salvo');toast('Os dados mudaram em outro aparelho. Recarregue antes de editar.',6000);return false}
  cur.rev=data.updated_at;savedN=n;st(changeN===n?'✓ Salvo':'…');if(changeN!==n){clearTimeout(saveT);saveT=setTimeout(save,600)}return true}
 catch(e){st('⚠ Não salvo');toast(e.message||'Erro ao salvar',5000);return false}finally{saving=false}}
addEventListener('beforeunload',e=>{if(cur&&changeN!==savedN){save();e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cur&&changeN!==savedN){clearTimeout(saveT);save()}});

// ---------- Criar itens
const mk=(t,p)=>({id:uid(),t,x:0,y:0,w:100,h:100,r:0,f:false,o:1,...p});
const center=(i,cx,cy)=>(i.x=cx-i.w/2,i.y=cy-i.h/2,i);
const mkArt=(k,cx,cy,s,r=0,c)=>center(mk('art',{k,c:c||ARTMAP[k][3],w:s,h:s,r}),cx,cy);
const mkText=(s,font,size,c,cx,cy,o={})=>center(measure(mk('text',{s,font,size,c,al:'middle',tbg:'',...o,w:10,h:10})),cx,cy);
const mkTextL=(s,font,size,c,left,top,o={})=>{const i=mkText(s,font,size,c,0,0,{al:'start',...o});i.x=left;i.y=top;return i};
const mkShape=(sh,c,x,y,w,h,r=0)=>mk('shape',{sh,c,x,y,w,h,r});
const mkList=(ti,li,font,size,c,bc,ww=8,o={})=>measureList(mk('list',{ti,li:li.map(s=>({s,ok:true})),font,size,c,bc,ww,mk:'caixa',bgk:'rasgado',...o,w:10,h:10}));
const mkListAt=(x,y,...a)=>{const i=mkList(...a);i.x=x;i.y=y;return i};
const mkNote=(s,c,x,y,w,h,r=0)=>mk('note',{s,c,x,y,w,h,r});
const mkSw=(c,x,y,w,r=0)=>mk('swatch',{c,x,y,w,h:w*1.3,r});
const mkPh=(fr,x,y,w,ar,r=0,cap='')=>{const i=mk('img',{src:'',ar,fr,cap,x,y,w,h:w,r});i.y=y;fitImg(i);i.y=y;return i};
function addCenter(i){const d=D(),j=items().length%5;center(i,d.w/2+(j-2)*d.w*.03,d.h/2+(j-2)*d.w*.03);change(()=>items().push(i));select(i.id);return i}

// ---------- Modelos
const TEMPLATES=[
 ['branco','Em branco','Comece do zero',null],
 ['sonhos','Mural dos sonhos','Oito áreas da vida para o próximo ano','4:5'],
 ['mood','Moodboard','Fotos, cores e texturas','4:5'],
 ['look','Look','Monte um look com peças ilustradas','1:1'],
 ['painel','Painel de inspiração','Palavra do ano, metas, cores e fotos','16:9'],
 ['fundo','Papel de parede','Para a tela do celular','9:16'],
 ['colagem','Colagem dos sonhos','Corpo, estudo e dinheiro, com listas em papel rasgado','a4']];
function buildTemplate(key,ratio){const [W,H]=RATIOS[ratio];const d={version:1,w:W,h:H,bg:{c:'#fffaf2',p:'liso'},items:[]},I=d.items,y=new Date().getMonth()>=9?new Date().getFullYear()+1:new Date().getFullYear();
 if(key==='sonhos'){d.bg={c:'#f6efe6',p:'pontos'};I.push(mkText(String(y),'serif',150,'#8b2f3c',W/2,118),mkText('meu mural dos sonhos','script',64,ink,W/2,232));
  const A=[['Carreira','notebook'],['Dinheiro','cofrinho'],['Saúde','corrida'],['Amor','aliancas'],['Casa','casa'],['Viagens','aviao'],['Estudos','capelo'],['Eu','eu']],C=['#f6d9d6','#e6ecd8','#f3e6c4','#dde6ef','#efdcea','#e8e0d4','#d9ebe4','#f4dfcf'];
  const bw=(W-150)/2,bh=(H-300-60-90)/4;A.forEach(([t,k],n)=>{const x=60+(n%2)*(bw+30),yy=300+Math.floor(n/2)*(bh+30),r=(n%3-1)*.8;I.push(mkShape('rect',C[n],x,yy,bw,bh,r),mkTextL(t,'hand',60,ink,x+28,yy+18),mkArt(k,x+bw-bh*.5-10,yy+bh*.52,bh*.78,(n%2?6:-6)))})}
 else if(key==='mood'){d.bg={c:'#efe7dc',p:'textura'};I.push(mkTextL('moodboard','serif',92,ink,64,44),mkTextL('o que eu quero sentir','hand',48,'#8b2f3c',70,160));
  I.push(mkPh('borda',60,250,560,.8,-2),mkPh('polaroid',650,230,360,.9,4),mkPh('fita',640,700,380,1.1,-3),mkPh('borda',90,960,300,1,3));
  const cs=['#8b1e3f','#d9c79a','#7a8f6a','#f2c6b4','#1f2a4d'];cs.forEach((c,n)=>I.push(mkSw(c,420+n*118,1080,104,(n%2?3:-3))));
  I.push(mkArt('brilho',980,170,120,0),mkArt('ramo',90,880,140,-20),mkArt('laco',560,940,120,8))}
 else if(key==='look'){d.bg={c:'#ffffff',p:'liso'};I.push(mkText('look do dia','hand',72,ink,W/2,70));
  I.push(mkArt('blazer',330,380,420,-4),mkArt('camiseta',650,330,300,3),mkArt('calca',560,690,380,0),mkArt('salto',230,870,260,-8),mkArt('bolsa',840,700,280,6),mkArt('brincos',880,190,170,0),mkArt('oculos',230,140,210,-6),mkArt('colar',870,940,180,0),mkArt('batom',90,560,130,-15))}
 else if(key==='painel'){d.bg={c:'#f4eee4',p:'grade'};I.push(mkTextL('painel de inspiração','serif',78,ink,70,40),mkTextL(String(y),'script',90,'#8b2f3c',820,30));
  I.push(mkShape('rect','#fffdf8',70,180,520,330,-1),mkTextL('palavra do ano','sans',30,'#7d716a',100,205),mkText('florescer','script',110,'#8b2f3c',330,380));
  I.push(mkNote('metas: ler 50 livros','#f3e6c4',640,190,280,280,3),mkNote('viajar para um lugar novo','#e6ecd8',950,200,280,280,-2),mkNote('cuidar de mim todo dia','#f6d9d6',800,500,280,280,2));
  I.push(mkPh('borda',1290,170,300,.8,3),mkPh('polaroid',1600,220,260,.9,-4),mkPh('arco',1320,600,260,.75,0));
  ['#8b1e3f','#1f2a4d','#0f6b54','#d9c79a','#f2c6b4'].forEach((c,n)=>I.push(mkSw(c,70+n*110,590,96,(n%2?2:-2))));
  I.push(mkText('a vida que eu quero\nestá sendo construída','hand',62,ink,330,900),mkArt('estrelinhas',1700,900,170),mkArt('flor',1150,880,200,-8),mkArt('livros',720,930,170,0))}
 else if(key==='colagem'){const V='#8b1e3f',R='#7a1426',CR='#f6ece1',PK='#f3d9d6',L=(x,y,ti,li,sz,ww,r=0,bc=CR)=>{const i=mkListAt(x,y,ti,li,'hand',sz,R,bc,ww);i.r=r;return i};
  d.bg={c:'#6b1a28',p:'textura'};
  const head=(x,y,w,h,t,ic,dark,size=60,r=0)=>{const sh=mkShape('rasgado',dark?V:CR,x,y,w,h,r);const icon=mkArt(ic,x+h*.6,y+h/2,h*.62,0,dark?CR:V);const tx=mkTextL(t,'display',size,dark?CR:R,0,0);tx.x=x+h*1.1;tx.y=y+h/2-tx.h/2;return[sh,icon,tx]};
  I.push(mkArt('lirio',120,130,280,-20,'#d8576b'),mkArt('lirio',1160,1690,240,150,'#d8576b'),mkArt('laco',80,1715,150,-10,'#b8394f'));
  I.push(mkShape('rasgado',CR,340,28,580,322,-1),mkArt('fita',630,38,160,2,'#e3a3ad'),mkText('Mural dos','display',84,R,630,100),mkText('Sonhos','display',136,R,630,195),mkText(String(y),'display',112,'#b8394f',630,290),mkArt('coracao-rabisco',850,280,64,10,R),mkArt('raios',870,78,56,20,R));
  I.push(mkText('coragem, foco e prosperidade','hand',50,CR,630,388,{tbg:V,tsh:'rasgado'}));
  I.push(L(960,40,'',['Evoluir','Conquistar','Ser minha melhor versão','Construir a vida que eu quero'],34,6.4,2),mkArt('alfinete',1190,40,56,15,'#d8576b'));
  // Corpo & Saúde
  I.push(...head(20,440,450,104,'Corpo & Saúde','icone-halter',false,50,-1));
  I.push(L(30,566,'',['força','constância','saúde','energia','disciplina','movimento'],30,5.5,-2),mkArt('batimento',300,560,80,0,CR));
  I.push(mkArt('eu-fone',380,720,270,0,'#b8394f'),mkArt('halter',470,880,110,-8,'#8f8aa3'));
  I.push(mkPh('borda',520,450,230,1.2,2),mkPh('borda',762,440,186,.85,-2),mkArt('garrafa',640,790,130,0,'#b8394f'),mkArt('bowl',790,830,150,0),mkArt('toalha',1080,880,120,0,'#e3a3ad'));
  I.push(L(960,450,'',['Rotina saudável','Alimentação equilibrada','Hidratação','Sono de qualidade','Autocuidado'],30,6.2,1));
  // Estudo
  I.push(...head(20,930,380,104,'Estudo','icone-livro',true,58));
  I.push(L(30,1056,'',['foco','aprendizado','organização','aprofundar','evolução','planejamento'],27,5.5,-1));
  I.push(mkArt('livros',340,1170,200,0),mkArt('planta',470,1070,120,0),mkArt('notebook',620,1120,220,0),mkArt('luminaria-mesa',840,1100,180,0,'#b8394f'),mkArt('caneca',850,1250,110,0),mkArt('planner',470,1280,150,-6),mkArt('postits',690,1290,100,0));
  I.push(mkNote('Mais conhecimento + mais oportunidades + mais conquistas',PK,990,1060,220,230,3),mkArt('alfinete',1100,1052,48,0,'#d8576b'));
  I.push(...head(20,1345,410,104,'Dinheiro','icone-grafico',true,58));
  I.push(L(30,1468,'',['prosperidade','reserva','estabilidade','investir','ganhar mais','liberdade'],24,5.5,1));
  I.push(mkArt('pote-moedas',330,1545,160,0),mkArt('cofrinho',490,1555,150,0),mkArt('grafico',680,1510,190,0),mkArt('calculadora',800,1585,110,-12,'#d8576b'),mkArt('moedas',590,1600,80,0));
  I.push(L(880,1325,'Metas Financeiras '+y,['Aumentar minha renda','Construir e manter uma reserva','Investir com constância','Organizar meus gastos','Alcançar mais liberdade financeira'],26,8,1,'#fffdf8'));
  I.push(mkText('Em '+y+', eu sou uma mulher mais\nsaudável, preparada, próspera e realizada.','hand',34,R,555,1700,{tbg:CR,tsh:'rasgado'}),mkArt('estrela-linha',250,1660,44,0,R),mkArt('coracao-rabisco',860,1705,52,8,R))}
 else if(key==='fundo'){d.bg={c:'#f6efe6',p:'liso'};I.push(mkText('a vida\nque eu quero','script',130,'#8b2f3c',W/2,330));
  I.push(mkPh('arco',W/2-260,560,520,.72,0),mkArt('brilho',190,560,140),mkArt('ramo',900,1220,180,20),mkArt('coracao',170,1330,120,-10),mkArt('estrelinhas',880,500,150),mkText('um dia de cada vez','hand',64,ink,W/2,1700))}
 return d}

// ---------- Interação com o mural
const ptrs=new Map();let drag=null,lastTap={};
function pt(e){const r=svg.getBoundingClientRect(),d=D();return{x:(e.clientX-r.left)*d.w/r.width,y:(e.clientY-r.top)*d.h/r.height}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
const base=i=>({w0:i.w,h0:i.h,s0:i.size,r0:i.r,cx:i.x+i.w/2,cy:i.y+i.h/2});
function scaleTo(i,b,s){s=Math.max(s,28/b.w0,28/b.h0);i.w=b.w0*s;i.h=b.h0*s;if(i.t==='text'||i.t==='list')i.size=b.s0*s;i.x=b.cx-i.w/2;i.y=b.cy-i.h/2}
const snapA=a=>{a=((a+540)%360)-180;for(const t of[-180,-90,0,90,180])if(Math.abs(a-t)<4)return t;return Math.round(a*10)/10};
svg.addEventListener('pointerdown',e=>{if(!cur)return;svg.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,pt(e));
 if(ptrs.size===2){const i=selItem();if(i){const[a,b]=[...ptrs.values()];drag={mode:'pinch',i,pre:drag?.pre||snap(),d0:dist(a,b),a0:ang(a,b),...base(i),moved:true}}return}
 const h=e.target.closest('[data-h]'),i=selItem();
 if(h&&i){if(h.dataset.h==='del'){delSel();return}drag={mode:h.dataset.h,i,pre:snap(),p0:pt(e),...base(i)};return}
 const g=e.target.closest('[data-id]');if(g){const id=g.dataset.id,it=find(id),was=sel===id,now=Date.now();select(id);
  if(was&&lastTap.id===id&&now-lastTap.t<380){lastTap={};drag=null;dbl(it);return}lastTap={id,t:now};drag={mode:'move',i:it,pre:snap(),p0:pt(e),x0:it.x,y0:it.y};return}
 drag=null;select(null);if(sheetKind==='color'||sheetKind==='frame')closeSheet()});
svg.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const p=pt(e);ptrs.set(e.pointerId,p);if(!drag)return;const i=drag.i;
 if(drag.mode==='move'){const dx=p.x-drag.p0.x,dy=p.y-drag.p0.y;if(!drag.moved&&Math.hypot(dx,dy)<3*upx())return;drag.moved=true;i.x=drag.x0+dx;i.y=drag.y0+dy}
 else if(drag.mode==='rs'){drag.moved=true;const c={x:drag.cx,y:drag.cy};scaleTo(i,drag,dist(p,c)/Math.max(1,dist(drag.p0,c)))}
 else if(drag.mode==='rt'){drag.moved=true;const c={x:drag.cx,y:drag.cy};i.r=snapA(drag.r0+ang(c,p)-ang(c,drag.p0))}
 else if(drag.mode==='pinch'&&ptrs.size>=2){const[a,b]=[...ptrs.values()];scaleTo(i,drag,dist(a,b)/Math.max(1,drag.d0));i.r=snapA(drag.r0+ang(a,b)-drag.a0)}
 const g=els.get(i.id).g;if(drag.mode==='rs'||drag.mode==='pinch'){const k=i.w/drag.w0;g.setAttribute('transform',`translate(${i.x+i.w/2} ${i.y+i.h/2}) rotate(${i.r}) scale(${k*(i.f?-1:1)} ${k})`)}else place(i,g);drawOv()});
function endPtr(e){ptrs.delete(e.pointerId);if(!drag)return;if(drag.mode==='pinch'&&ptrs.size===1){return}if(ptrs.size===0||drag.mode==='pinch'){const d=drag;drag=null;if(d.moved)commit(d.pre)}}
svg.addEventListener('pointerup',endPtr);svg.addEventListener('pointercancel',endPtr);
function dbl(i){if(i.t==='list')editList(i);else if(i.t==='text'||i.t==='note')editText(i);else if(i.t==='img')pickPhoto(i.id);else if(['art','shape','swatch'].includes(i.t))openSheet('color')}
function delSel(){const i=selItem();if(!i)return;change(()=>D().items=items().filter(x=>x!==i));select(null)}
function dupSel(){const i=selItem();if(!i)return;const n={...i,id:uid(),x:i.x+D().w*.03,y:i.y+D().w*.03};change(()=>items().splice(items().indexOf(i)+1,0,n));select(n.id)}
function zSel(dir){const i=selItem();if(!i)return;change(()=>{const a=items().filter(x=>x!==i);dir>0?a.push(i):a.unshift(i);D().items=a})}
document.addEventListener('keydown',e=>{if(!cur||$('editor').hidden||e.target.closest('input,textarea,select')||$('dlg').open)return;const m=e.ctrlKey||e.metaKey;
 if(m&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return}if(m&&e.key.toLowerCase()==='y'){e.preventDefault();redo();return}
 const i=selItem();if(!i)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();delSel()}else if(m&&e.key.toLowerCase()==='d'){e.preventDefault();dupSel()}else if(e.key==='Escape')select(null);
 else if(e.key.startsWith('Arrow')){e.preventDefault();const s=(e.shiftKey?20:4)*upx();change(()=>{if(e.key==='ArrowLeft')i.x-=s;if(e.key==='ArrowRight')i.x+=s;if(e.key==='ArrowUp')i.y-=s;if(e.key==='ArrowDown')i.y+=s})}});
document.addEventListener('paste',async e=>{if(!cur||$('editor').hidden||$('dlg').open)return;const f=[...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));if(f.length){e.preventDefault();fileTarget=null;await addFiles(f)}});

// ---------- Barra de contexto
function ctxBar(){const c=$('ctx'),i=selItem();if(!i){c.hidden=true;return}c.hidden=false;const b=[];const sw=x=>`<span class="sw" style="background:${x}"></span>`;
 if(i.t==='text'||i.t==='note')b.push(['edit','✎ Editar texto']);if(i.t==='list')b.push(['edit','✎ Editar lista']);
 if(i.t!=='img')b.push(['color',sw(i.c)+'Cor']);
 if(i.t==='img'){b.push(['photo',i.src?'Trocar foto':'Escolher foto'],['frame','Moldura']);if(i.fr==='polaroid')b.push(['cap','Legenda'])}
 b.push(['front','Para frente'],['back','Para trás'],['dup','Duplicar']);if(i.t!=='text')b.push(['flip','Espelhar']);b.push(['op','Transparência '+Math.round(i.o*100)+'%'],['del','Excluir']);
 c.innerHTML=b.map(([k,l])=>`<button type="button" data-c="${k}"${k==='del'?' class="danger"':''}>${l}</button>`).join('')}
$('ctx').onclick=e=>{const k=e.target.closest('[data-c]')?.dataset.c,i=selItem();if(!k||!i)return;
 ({edit:()=>i.t==='list'?editList(i):editText(i),color:()=>openSheet('color'),photo:()=>pickPhoto(i.id),frame:()=>openSheet('frame'),cap:()=>editCap(i),front:()=>zSel(1),back:()=>zSel(-1),dup:dupSel,flip:()=>change(()=>i.f=!i.f),op:()=>change(()=>i.o=i.o>.3?Math.round((i.o-.2)*10)/10:1),del:delSel})[k]()};

// ---------- Ferramentas e painéis
const TOOLS=[['art','Ilustrações','vestido'],['text','Texto',null],['photo','Foto','camera'],['shapes','Formas','etiqueta'],['palette','Cores','pincel'],['bg','Fundo','quadro']];
$('tools').innerHTML=TOOLS.map(([k,l,a])=>`<button type="button" data-t="${k}">${a?artSvg(a):`<svg viewBox="0 0 100 100"><text x="50" y="70" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-size="62" fill="${ink}">Aa</text></svg>`}${l}</button>`).join('');
$('tools').onclick=e=>{const k=e.target.closest('[data-t]')?.dataset.t;if(!k)return;if(k==='photo'){pickPhoto(null);return}sheetKind===k?closeSheet():openSheet(k)};
function openSheet(k){sheetKind=k;$('sheet').classList.add('open');[...$('tools').children].forEach(b=>b.classList.toggle('on',b.dataset.t===k));drawSheet()}
function closeSheet(){sheetKind=null;$('sheet').classList.remove('open');[...$('tools').children].forEach(b=>b.classList.remove('on'))}
$('sheetclose').onclick=closeSheet;
const afterAdd=()=>{if(MOBILE())closeSheet()};
function palHTML(on,extra=''){return '<div class="pal">'+PALS.map(([n,cs])=>`<h4>${n}</h4><div class="dots">${cs.map(c=>`<button type="button" data-col="${c}" class="${c===on?'on':''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`).join('')+`<h4>Outra cor</h4><input type="color" id="custom" value="${on&&HEX.test(on)?on:'#8b2f3c'}" style="height:44px;padding:4px">${extra}</div>`}
function drawSheet(){const b=$('sheetbody'),T=$('sheettitle'),i=selItem();
 if(sheetKind==='art'){T.textContent='Ilustrações';const list=ART.filter(a=>(artCat==='Todas'||a[2]===artCat)&&(!artQ||a[1].toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').includes(artQ)));
  b.innerHTML=`<input id="aq" type="search" placeholder="Buscar ilustração (ex.: bolsa, flor)" value="${esc(artQ)}" style="margin-bottom:8px"><div class="chips">${['Minhas','Todas',...ART_CATS].map(c=>`<button type="button" data-cat="${c}" class="${c===artCat?'on':''}">${c==='Minhas'?'★ Minhas figurinhas':c}</button>`).join('')}</div>${artCat==='Minhas'?'<div id="stk"></div>':`<div class="agrid">${list.map(a=>`<button type="button" data-art="${a[0]}">${artSvg(a[0])}${a[1]}</button>`).join('')||'<p class="muted">Nada encontrado.</p>'}</div>`}`;if(artCat==='Minhas'){$('aq').hidden=true;stickersPane($('stk'))}
  $('aq').oninput=e=>{artQ=e.target.value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');const p=e.target.selectionStart;drawSheet();$('aq').focus();$('aq').setSelectionRange(p,p)}}
 else if(sheetKind==='text'){T.textContent='Texto';const P=[['Destaque','display',110,'Meu título'],['Título','serif',96,'Meu título'],['Cursiva','script',110,'sonhos'],['Manuscrita','hand',70,'escreva aqui'],['Simples','sans',44,'Legenda'],['Máquina','mono',44,'anotação'],['Etiqueta','sans',40,'ETIQUETA','#3a3330'],['Faixa rasgada','hand',56,'coragem e foco','#8b1e3f','rasgado'],['Papel rasgado','hand',48,'uma frase sua','#f6ece1','rasgado']];
  b.innerHTML='<div class="list">'+P.map((p,n)=>`<button type="button" data-tp="${n}"><span style="font-family:${fam(p[1])};font-size:${Math.min(34,p[2]*.4)}px">${p[0]}</span></button>`).join('')+`<button type="button" data-tp="list">${artSvg('check','#8b1e3f')}<span>Lista com ✓<small>Metas e palavras com caixinhas, em papel rasgado</small></span></button><button type="button" data-tp="note">${artSvg('balao','#f3e6c4')}<span>Post-it<small>Bilhete colorido com texto</small></span></button></div>`;b.dataset.p=JSON.stringify(P)}
 else if(sheetKind==='shapes'){T.textContent='Formas e cores';b.innerHTML='<div class="list">'+SHAPES.map(([k,l])=>`<button type="button" data-sh="${k}"><svg viewBox="-60 -60 120 120">${body(mk('shape',{sh:k,c:'#d9c79a',w:k==='etiqueta'?100:84,h:k==='etiqueta'?56:84}),true)}</svg>${l}</button>`).join('')+FRAMES.slice(0,5).map(([k,l])=>`<button type="button" data-ph="${k}">${artSvg('camera','#b9ab98')}<span>Espaço para foto · ${l}<small>Toque 2× nele depois para escolher a foto</small></span></button>`).join('')+'</div>'}
 else if(sheetKind==='palette'){T.textContent='Amostras de cor';b.innerHTML='<p class="muted" style="font-size:13px">Toque numa cor para pôr uma amostra no mural, ou adicione a paleta inteira.</p>'+palHTML(null)+'<h4 style="margin:14px 0 6px;font-size:12px;color:#7d716a">Paleta inteira</h4><div class="seg">'+PALS.map(([n],k)=>`<button type="button" data-pall="${k}">${n}</button>`).join('')+'</div>'}
 else if(sheetKind==='bg'){T.textContent='Fundo';const d=D();b.innerHTML=`<div class="pal"><h4>Cor</h4><div class="dots">${BGS.map(c=>`<button type="button" data-bgc="${c}" class="${c===d.bg.c?'on':''}" style="background:${c}"></button>`).join('')}</div><h4>Outra cor</h4><input type="color" id="bgcustom" value="${d.bg.c}" style="height:44px;padding:4px"><h4>Textura</h4><div class="seg">${PATTERNS.map(([k,l])=>`<button type="button" data-pat="${k}" class="${k===d.bg.p?'on':''}">${l}</button>`).join('')}</div><h4>Formato</h4><div class="seg">${Object.entries(RATIOS).map(([k,v])=>`<button type="button" data-ratio="${k}" class="${v[0]===d.w&&v[1]===d.h?'on':''}">${v[2]}</button>`).join('')}</div></div>`;$('bgcustom').onchange=e=>change(()=>{D().bg.c=e.target.value;drawBg()})}
 else if(sheetKind==='color'){if(!i){closeSheet();return}T.textContent='Cor';b.innerHTML=palHTML(i.c);$('custom').onchange=e=>setColor(e.target.value)}
 else if(sheetKind==='frame'){if(!i||i.t!=='img'){closeSheet();return}T.textContent='Moldura';b.innerHTML='<div class="seg">'+FRAMES.map(([k,l])=>`<button type="button" data-fr="${k}" class="${k===i.fr?'on':''}">${l}</button>`).join('')+'</div>'}
 else if(sheetKind==='more'){T.textContent='Mural';b.innerHTML=`<div class="list"><button type="button" data-m="png">${artSvg('quadro')}<span>Salvar como imagem<small>PNG em alta resolução para baixar ou compartilhar</small></span></button><button type="button" data-m="dup">${artSvg('cartao-postal')}<span>Duplicar mural</span></button><button type="button" data-m="del">${artSvg('alfinete','#a33540')}<span>Excluir mural</span></button></div>`}}
function setColor(c){const i=selItem();if(!i||!HEX.test(c))return;change(()=>i.c=c);drawSheet()}
$('sheetbody').onclick=async e=>{const t=e.target.closest('button');if(!t)return;const s=t.dataset;
 if(s.cat){artCat=s.cat;drawSheet();return}
 if(s.art){addCenter(mkArt(s.art,0,0,D().w*.26));afterAdd();return}
 if(s.tp){if(s.tp==='list'){const i=addCenter(mkList('',['meta 1','meta 2','meta 3'],'hand',40*D().w/1080,'#8b1e3f','#f6ece1',7));afterAdd();editList(i);return}if(s.tp==='note'){addCenter(mkNote('escreva aqui','#f3e6c4',0,0,D().w*.26,D().w*.26,-2));afterAdd();editText(selItem());return}
  const p=JSON.parse($('sheetbody').dataset.p)[+s.tp],k=D().w/1080;const i=addCenter(mkText(p[3],p[1],p[2]*k,p[4]?(lum(p[4])<.45?'#fffaf2':'#8b1e3f'):ink,0,0,p[4]?{tbg:p[4],tsh:p[5]||'reto'}:{}));afterAdd();editText(i);return}
 if(s.sh){const w=D().w*.34;addCenter(mkShape(s.sh,s.sh==='moldura'?'#c49a6c':'#f3e6c4',0,0,w,s.sh==='etiqueta'?w*.45:s.sh==='arco'?w*1.3:w));afterAdd();return}
 if(s.ph){addCenter(mkPh(s.ph,0,0,D().w*.36,s.ph==='arco'?.75:.8,0));afterAdd();return}
 if(s.col){if(sheetKind==='color')setColor(s.col);else{addCenter(mkSw(s.col,0,0,D().w*.12));afterAdd()}return}
 if(s.pall){const cs=PALS[+s.pall][1].slice(0,6),w=D().w*.11,g=w*.12,tot=cs.length*w+(cs.length-1)*g,x0=(D().w-tot)/2,y0=D().h*.7;const add=cs.map((c,n)=>mkSw(c,x0+n*(w+g),y0,w,n%2?2:-2));change(()=>items().push(...add));afterAdd();return}
 if(s.bgc){change(()=>{D().bg.c=s.bgc;drawBg()});drawSheet();return}
 if(s.pat){change(()=>{D().bg.p=s.pat;drawBg()});drawSheet();return}
 if(s.ratio){setRatio(s.ratio);drawSheet();return}
 if(s.fr){const i=selItem();change(()=>{i.fr=s.fr;fitImg(i)});drawSheet();return}
 if(s.m==='png'){closeSheet();exportPNG()}else if(s.m==='dup'){closeSheet();dupBoard()}else if(s.m==='del'){closeSheet();delBoard()}};
$('sheetbody').addEventListener('change',e=>{if(e.target.id==='custom'&&sheetKind==='palette'){addCenter(mkSw(e.target.value,0,0,D().w*.12));afterAdd()}});
function setRatio(k){const[W,H]=RATIOS[k],d=D();if(d.w===W&&d.h===H)return;const pre=snap(),s=Math.min(W/d.w,H/d.h),ox=(W-d.w*s)/2,oy=(H-d.h*s)/2;for(const i of d.items){i.x=i.x*s+ox;i.y=i.y*s+oy;i.w*=s;i.h*=s;if(i.size)i.size*=s}d.w=W;d.h=H;hist.push(pre);fut=[];setupBoard();touch()}

// ---------- Diálogos
function ask(html,btns){return new Promise(res=>{$('dbody').innerHTML=html;$('derr').textContent='';const d=$('dlg');$('dfoot').innerHTML=btns.map(([v,l,c])=>v==='cancel'?`<button type="button" data-x="1">${l}</button>`:`<button value="${v}" class="${c||''}">${l}</button>`).join('');$('dfoot').querySelector('[data-x]')?.addEventListener('click',()=>d.close('cancel'));d.onclose=()=>{res(d.returnValue);setTimeout(()=>{$('dbody').innerHTML=''},0)};d.returnValue='';d.showModal()})}
async function editText(i){if(!i)return;const isT=i.t==='text';
 let html=`<h2>${isT?'Texto':'Post-it'}</h2><label>Texto</label><textarea id="tx" rows="3">${esc(i.s)}</textarea>`;
 if(isT)html+=`<label>Letra</label><div class="seg" id="tfont">${Object.entries(FONTS).map(([k,f])=>`<button type="button" data-v="${k}" class="fontb ${k===i.font?'on':''}" style="font-family:${fam(k)}">${f[2]}</button>`).join('')}</div><label>Alinhamento</label><div class="seg" id="tal">${[['start','Esquerda'],['middle','Centro'],['end','Direita']].map(([k,l])=>`<button type="button" data-v="${k}" class="${k===i.al?'on':''}">${l}</button>`).join('')}</div><label>Fundo</label><div class="seg" id="tbg">${[['','Sem fundo'],['#fffaf2','Papel'],['#f6ece1','Creme'],['#f3d9d6','Rosa'],['#f3e6c4','Amarelo'],['#3a3330','Escuro'],['#8b2f3c','Cereja'],['#8b1e3f','Vinho']].map(([k,l])=>`<button type="button" data-v="${k}" class="${k===i.tbg?'on':''}">${l}</button>`).join('')}</div><label>Borda do fundo</label><div class="seg" id="tsh">${[['reto','Reta'],['rasgado','Rasgada']].map(([k,l])=>`<button type="button" data-v="${k}" class="${k===(i.tsh||'reto')?'on':''}">${l}</button>`).join('')}</div>`;
 setTimeout(()=>{for(const id of['tfont','tal','tbg','tsh']){const g=$(id);if(g)g.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;[...g.children].forEach(x=>x.classList.toggle('on',x===b))}}const t=$('tx');t.focus();t.select()});
 const v=await ask(html,[['cancel','Cancelar'],['ok','Aplicar','primary']]);if(v!=='ok')return;const s=$('tx').value.slice(0,1500);const on=id=>$(id)?.querySelector('.on')?.dataset.v;
 change(()=>{i.s=s||' ';if(isT){i.font=on('tfont')||i.font;i.al=on('tal')||i.al;const bg=on('tbg');i.tbg=bg??i.tbg;if(isT)i.tsh=on('tsh')||'reto';if(i.tbg&&lum(i.tbg)<.45&&lum(i.c)<.45)i.c='#fffaf2';if(i.tbg&&lum(i.tbg)>.6&&lum(i.c)>.6)i.c=ink;measure(i)}})}
async function editList(i){let rows=i.li.map(x=>({...x}));const fontSeg=`<div class="seg" id="lfont">${Object.entries(FONTS).map(([k,f])=>`<button type="button" data-v="${k}" class="fontb ${k===i.font?'on':''}" style="font-family:${fam(k)}">${f[2]}</button>`).join('')}</div>`;
 const seg=(id,opts,cur)=>`<div class="seg" id="${id}">${opts.map(([k,l])=>`<button type="button" data-v="${k}" class="${String(k)===String(cur)?'on':''}">${l}</button>`).join('')}</div>`;
 const draw=()=>{$('lrows').innerHTML=rows.map((x,n)=>`<div class="row" style="margin-bottom:6px"><input type="checkbox" data-ok="${n}" ${x.ok?'checked':''} style="width:22px;height:22px;flex:none" aria-label="Marcado"><input data-s="${n}" value="${esc(x.s)}" maxlength="200" placeholder="item"><button type="button" data-rm="${n}" class="ghost" aria-label="Remover">✕</button></div>`).join('')};
 setTimeout(()=>{draw();const R=$('lrows');R.oninput=e=>{const n=e.target.dataset.s;if(n!==undefined)rows[n].s=e.target.value};R.onchange=e=>{const n=e.target.dataset.ok;if(n!==undefined)rows[n].ok=e.target.checked};R.onclick=e=>{const n=e.target.closest('[data-rm]')?.dataset.rm;if(n!==undefined){rows.splice(n,1);draw()}};
  $('ladd').onclick=()=>{if(rows.length<40){rows.push({s:'',ok:false});draw();R.querySelector(`[data-s="${rows.length-1}"]`).focus()}};
  for(const id of['lfont','lmk','lbg','lww','lbc'])$(id).onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;[...$(id).children].forEach(x=>x.classList.toggle('on',x===b))}});
 const v=await ask(`<h2>Lista</h2><label>Título (opcional)</label><input id="lti" maxlength="120" value="${esc(i.ti)}" placeholder="ex.: Metas financeiras 2027"><label>Itens · marque a caixinha do que já conquistou</label><div id="lrows"></div><button type="button" id="ladd">＋ Item</button><label>Letra</label>${fontSeg}<label>Marcador</label>${seg('lmk',MARKS,i.mk)}<label>Fundo</label>${seg('lbg',CARDS,i.bgk)}<label>Cor do papel</label>${seg('lbc',[['#f6ece1','Creme'],['#fffdf8','Branco'],['#f3d9d6','Rosa'],['#f3e6c4','Amarelo'],['#e6ecd8','Verde'],['#8b1e3f','Vinho']],i.bc)}<label>Largura</label>${seg('lww',[[6,'Estreita'],[8,'Média'],[11,'Larga'],[15,'Bem larga']],i.ww)}`,[['cancel','Cancelar'],['ok','Aplicar','primary']]);
 if(v!=='ok')return;const on=id=>$(id)?.querySelector('.on')?.dataset.v;const ti=$('lti').value.slice(0,120);const li=rows.filter(x=>x.s.trim()).map(x=>({s:x.s.slice(0,200),ok:!!x.ok}));
 change(()=>{i.ti=ti;i.li=li.length?li:[{s:'item',ok:false}];i.font=on('lfont')||i.font;i.mk=on('lmk')||i.mk;i.bgk=on('lbg')||i.bgk;i.bc=on('lbc')||i.bc;i.ww=+(on('lww')||i.ww);if(lum(i.bc)<.45&&lum(i.c)<.45)i.c='#fffaf2';if(lum(i.bc)>.6&&lum(i.c)>.75)i.c='#8b1e3f';measureList(i)})}

async function editCap(i){const v=await ask(`<h2>Legenda da polaroid</h2><label>Legenda</label><input id="cap" maxlength="60" value="${esc(i.cap||'')}">`,[['cancel','Cancelar'],['ok','Aplicar','primary']]);if(v==='ok')change(()=>i.cap=$('cap').value.slice(0,60))}

// ---------- Fotos
function pickPhoto(target){fileTarget=target;$('file').value='';$('file').click()}
$('file').onchange=e=>addFiles([...e.target.files]);
async function compress(file){const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const alpha=/png|webp|gif/.test(file.type),max=alpha?1000:1200,k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.round(img.naturalWidth*k);cv.height=Math.round(img.naturalHeight*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
 let src=alpha?cv.toDataURL('image/webp',.85):cv.toDataURL('image/jpeg',.82);if(alpha&&!src.startsWith('data:image/webp')){if(src.length>1.6e6){const c2=document.createElement('canvas');c2.width=cv.width*.7|0;c2.height=cv.height*.7|0;c2.getContext('2d').drawImage(cv,0,0,c2.width,c2.height);src=c2.toDataURL('image/png')}}
 return{src,ar:cv.width/cv.height,alpha}}finally{URL.revokeObjectURL(url)}}
async function addFiles(files){if(!files.length)return;toast('Preparando foto…');try{const t=fileTarget&&find(fileTarget);fileTarget=null;
 if(t&&t.t==='img'){const r=await compress(files[0]);change(()=>{t.src=r.src;t.ar=r.ar;fitImg(t)});files=files.slice(1)}
 for(const f of files.slice(0,8)){const r=await compress(f);const i=mk('img',{src:r.src,ar:r.ar,fr:r.alpha?'nenhuma':'borda',cap:'',w:D().w*.42,h:10});fitImg(i);addCenter(i)}toast('Foto adicionada ✓',1400)}catch(e){toast('Não consegui abrir essa imagem.')}}

// ---------- Exportar
async function exportPNG(){if(!cur)return;select(null);toast('Gerando imagem…',8000);try{const d=D(),cv=await rasterize(d,Math.min(2,3200/Math.max(d.w,d.h)));const blob=await new Promise(r=>cv.toBlob(r,'image/png'));const name=(cur.title||'mural').replace(/[^\p{L}\p{N} _-]/gu,'').trim()+'.png';const file=new File([blob],name,{type:'image/png'});
 if(MOBILE()&&navigator.canShare?.({files:[file]})){toast('Pronto!',1200);try{await navigator.share({files:[file],title:cur.title})}catch{}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Imagem salva ✓',1800)}catch(e){toast('Não consegui gerar a imagem: '+(e.message||e),5000)}}

// ---------- Lista de murais
const fmtD=s=>new Date(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
async function loadHome(){$('editor').hidden=true;$('homewrap').hidden=false;cur=null;closeSheet();$('boards').innerHTML='<p class="muted">Carregando…</p>';
 const {data,error}=await sb.from('mural_boards').select('id,title,kind,updated_at,thumb:data->>thumb').order('updated_at',{ascending:false});if(error){$('boards').innerHTML=`<p class="error">Erro ao carregar: ${esc(error.message)}</p>`;return}boards=data||[];drawHome()}
function drawHome(){$('boards').innerHTML=`<button type="button" class="bcard new" id="newb"><div><span>＋</span><br>Novo mural</div></button>`+boards.map(b=>`<button type="button" class="bcard" data-b="${esc(b.id)}"><div class="th">${b.thumb&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.thumb)?`<img src="${b.thumb}" alt="" style="width:100%;height:100%;object-fit:contain">`:'sem prévia'}</div><b>${esc(b.title)}</b><small>Editado em ${fmtD(b.updated_at)}</small></button>`).join('')+(boards.length?'':'')}
$('boards').onclick=e=>{const b=e.target.closest('[data-b]');if(b)openBoard(b.dataset.b);else if(e.target.closest('#newb'))newBoard()};
async function newBoard(){await document.fonts.ready;let tpl='sonhos',ratio='4:5';
 const pv=TEMPLATES.map(([k,l,s,r],n)=>{const d=k==='branco'?{version:1,w:1080,h:1350,bg:{c:'#fffaf2',p:'liso'},items:[]}:buildTemplate(k,r);return`<button type="button" data-tpl="${k}" class="${k===tpl?'on':''}"><div class="pv">${boardSVG(d).replace('<svg ','<svg preserveAspectRatio="xMidYMid meet" ').replace(/ width="\d+" height="\d+"/,'').replace(/id="([^"]+)"/g,`id="p${n}$1"`).replace(/url\(#([^)]+)\)/g,`url(#p${n}$1)`)}</div>${l}<small>${s}</small></button>`}).join('');
 setTimeout(()=>{$('tg').onclick=e=>{const b=e.target.closest('[data-tpl]');if(!b)return;tpl=b.dataset.tpl;[...$('tg').children].forEach(x=>x.classList.toggle('on',x===b));$('rt').hidden=tpl!=='branco';$('nt').value=TEMPLATES.find(t=>t[0]===tpl)[1]};$('rt').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;ratio=b.dataset.r;[...$('rt').querySelectorAll('[data-r]')].forEach(x=>x.classList.toggle('on',x===b))}});
 const v=await ask(`<h2>Novo mural</h2><label>Nome</label><input id="nt" maxlength="80" value="Mural dos sonhos"><label>Comece com</label><div class="tgrid" id="tg">${pv}</div><div id="rt" hidden><label>Formato</label><div class="seg">${Object.entries(RATIOS).map(([k,v])=>`<button type="button" data-r="${k}" class="${k===ratio?'on':''}">${v[2]}</button>`).join('')}</div></div>`,[['cancel','Cancelar'],['ok','Criar','primary']]);
 if(v!=='ok')return;const title=$('nt').value.trim()||'Mural',t=TEMPLATES.find(x=>x[0]===tpl);const d=tpl==='branco'?{version:1,w:RATIOS[ratio][0],h:RATIOS[ratio][1],bg:{c:'#fffaf2',p:'liso'},items:[]}:buildTemplate(tpl,t[3]);d.thumb=await makeThumb(d);
 const {data,error}=await sb.from('mural_boards').insert({user_id:user.id,title,kind:tpl,data:d,updated_at:new Date().toISOString()}).select('id').single();if(error){toast('Erro ao criar: '+error.message,5000);return}openBoard(data.id)}
async function openBoard(id){const {data,error}=await sb.from('mural_boards').select('id,title,kind,data,updated_at').eq('id',id).maybeSingle();if(error||!data){toast('Erro ao abrir: '+(error?.message||'mural não encontrado'),5000);return}
 if(!valid(data.data)){toast('Dados incompatíveis. Nada foi alterado.',5000);return}
 cur={id:data.id,title:data.title,kind:data.kind,data:data.data,rev:data.updated_at};sel=null;hist=[];fut=[];changeN=savedN=0;conflict=false;$('title').value=cur.title;$('homewrap').hidden=true;$('editor').hidden=false;st('✓ Salvo');requestAnimationFrame(()=>{setupBoard();document.fonts.ready.then(()=>{if(cur?.id===id){for(const i of items()){if(i.t==='text')measure(i);if(i.t==='list')measureList(i)}els.forEach(e=>e.s='');render()}})})}
$('title').oninput=()=>{cur.title=$('title').value.slice(0,80)||'Mural';touch()};
$('back').onclick=async()=>{if(changeN!==savedN&&!conflict){clearTimeout(saveT);st('Salvando…');while(saving)await new Promise(r=>setTimeout(r,150));if(!await save()&&!conflict)return}loadHome()};
$('undo').onclick=undo;$('redo').onclick=redo;$('more').onclick=()=>sheetKind==='more'?closeSheet():openSheet('more');
async function dupBoard(){if(!await save()&&changeN!==savedN)return;const d=structuredClone(D());const {data,error}=await sb.from('mural_boards').insert({user_id:user.id,title:(cur.title+' (cópia)').slice(0,80),kind:cur.kind,data:d,updated_at:new Date().toISOString()}).select('id').single();if(error){toast('Erro: '+error.message,5000);return}toast('Mural duplicado ✓');openBoard(data.id)}
async function delBoard(){const v=await ask(`<h2>Excluir mural?</h2><p style="margin-top:8px">“${esc(cur.title)}” será apagado para sempre, com as fotos dele. Isso não pode ser desfeito.</p>`,[['cancel','Cancelar'],['del','Excluir','danger']]);if(v!=='del')return;clearTimeout(saveT);const {error}=await sb.from('mural_boards').delete().eq('id',cur.id);if(error){toast('Erro: '+error.message,5000);return}changeN=savedN;toast('Mural excluído');loadHome()}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(fit,100)});

// ---------- Login
async function enter(u){user=u;$('login').hidden=true;await loadHome()}
$('loginform').onsubmit=async e=>{e.preventDefault();$('loginmsg').textContent='Entrando…';try{const {data,error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error)throw error;$('loginmsg').textContent='';await enter(data.user)}catch(e){$('loginmsg').textContent=e.message}};
$('signup').onclick=async()=>{try{const {data,error}=await sb.auth.signUp({email:$('email').value,password:$('password').value,options:{emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(data.session)await enter(data.user);else $('loginmsg').textContent='Confira seu e-mail para confirmar a conta.'}catch(e){$('loginmsg').textContent=e.message}};
$('google').onclick=async()=>{try{const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)throw error}catch(e){$('loginmsg').textContent=e.message}};
$('logout').onclick=async()=>{const {error}=await sb.auth.signOut();if(error){toast(error.message);return}user=null;stk=null;$('homewrap').hidden=true;$('login').hidden=false;$('password').value=''};
(async()=>{if(!sb){$('loginmsg').textContent='Não foi possível carregar a biblioteca de login. Verifique a conexão.';return}try{const {data,error}=await sb.auth.getSession();if(error)throw error;if(data.session)await enter(data.session.user)}catch(e){$('loginmsg').textContent=e.message}})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
