// ---------- Pacotes de figurinhas (abertura animada, estilo TCG)
// Um pacote fica em cur.data.packs: {id, slots:[ids de cartas], date:'AAAA-MM-DD', test?:true}
const PK_RANK={normal:0,holo:1,gold:2,special:3};
const packsOf=d=>Array.isArray(d?.packs)?d.packs.filter(p=>p&&IDRE.test(p.id)&&Array.isArray(p.slots)&&p.slots.length>=1&&p.slots.length<=4):[];

function packBanner(n,onOpen){document.getElementById('pkban')?.remove();if(!n)return;
 const b=document.createElement('div');b.id='pkban';b.className='pkban';b.setAttribute('role','status');
 b.innerHTML=`<span class="pkico">🎁</span><span class="grow"><b>${n===1?'Você tem 1 pacote de figurinhas':`Você tem ${n} pacotes de figurinhas`}</b><small>${n===1?'Ele está esperando para ser aberto!':'Eles estão esperando para serem abertos!'}</small></span><button type="button" class="primary">Abrir</button><button type="button" class="x" aria-label="Fechar aviso">×</button>`;
 b.querySelector('.primary').onclick=()=>{b.remove();onOpen()};b.querySelector('.x').onclick=()=>b.remove();
 document.body.appendChild(b);requestAnimationFrame(()=>b.classList.add('on'))}

function packChip(){const ab=document.querySelector('.abar');if(!ab)return;let c=document.getElementById('pkchip');const n=cur?packsOf(cur.data).length:0;
 if(!n){c?.remove();return}
 if(!c){c=document.createElement('button');c.type='button';c.id='pkchip';c.className='pkchip';c.onclick=()=>openNextPack();ab.insertBefore(c,document.getElementById('aedit'))}
 c.innerHTML=`🎁<b>${n}</b>`;c.setAttribute('aria-label',`${n} pacote(s) para abrir`)}

window.packsOnOpen=()=>{packChip();const n=packsOf(cur.data).length;if(n)packBanner(n,openNextPack)};
window.packsOnShelf=()=>{const tot=albums.reduce((t,a)=>t+packsOf(a.data).length,0);if(!tot)return document.getElementById('pkban')?.remove();
 const al=albums.find(a=>packsOf(a.data).length);packBanner(tot,async()=>{await openAlbum(al.id);document.getElementById('pkban')?.remove();openNextPack()})};

async function openNextPack(){if(!cur)return;const pk=packsOf(cur.data)[0];if(!pk)return toast('Nenhum pacote para abrir.');document.getElementById('pkban')?.remove();
 const slots=pk.slots.map(id=>slotById(id)).filter(s=>s&&isCarta(s));
 if(!slots.length){await modify(n=>{n.packs=(n.packs||[]).filter(x=>x.id!==pk.id)});return toast('Esse pacote estava vazio.')}
 const info=slots.map(s=>({s,ci:cardInfo(s)})).sort((a,b)=>PK_RANK[a.ci.mode]-PK_RANK[b.ci.mode]);
 const urls=await Promise.all(info.map(x=>cardURL(x.s,600).catch(()=>'')));
 runPack(pk,info,urls)}

function runPack(pk,info,urls){const ov=document.createElement('div');ov.className='pkov';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Abrindo pacote de figurinhas');
 const col=cur.data.color||'#6b1a28',n=info.length;
 ov.innerHTML=`<div class="pkglow"></div><div class="pkstage">
  <div class="pack" style="--pc:${col}"><div class="ptop"><i></i></div><div class="pbody"><span class="psh"></span><small>Álbum de figurinhas</small><b>${esc(cur.title)}</b><span class="pyr">${cur.year}</span><span class="pqt">${n} ${n===1?'figurinha':'figurinhas'}</span><span class="pstar">✦</span></div></div>
  <div class="pcards"></div></div>
  <p class="pkhint">Toque no pacote para abrir</p><button type="button" class="pkskip">Pular</button>`;
 document.body.appendChild(ov);document.body.style.overflow='hidden';requestAnimationFrame(()=>ov.classList.add('on'));
 const pack=ov.querySelector('.pack'),hint=ov.querySelector('.pkhint'),box=ov.querySelector('.pcards');let stage=0,idx=0,busyA=false;
 box.innerHTML=info.map((x,i)=>`<div class="pc ${x.ci.mode}${x.ci.neg?' neg':''}" style="--i:${i};z-index:${n-i}" data-i="${i}"><img src="${urls[i]}" alt="${esc(x.ci.g.name)}"><span class="pcs"></span></div>`).join('');
 // a carta de cima é a primeira da lista (menos rara); as mais raras ficam por último
 const cards=[...box.children];cards.forEach((c,i)=>c.style.zIndex=n-i);
 const close=()=>{ov.classList.remove('on');setTimeout(()=>{ov.remove();document.body.style.overflow=''},350)};
 const tear=()=>{if(stage)return;stage=1;pack.classList.add('torn');hint.textContent='';navigator.vibrate?.(30);
  setTimeout(()=>{pack.classList.add('gone');box.classList.add('up');hint.textContent=n>1?'Toque para ver a próxima':'Toque para continuar'},700);
  setTimeout(()=>{stage=2;flash(cards[0])},1300)};
 const flash=c=>{const m=info[+c.dataset.i].ci.mode;c.classList.add('front');if(m!=='normal'){ov.classList.add('rare-'+m);setTimeout(()=>ov.classList.remove('rare-'+m),1400);if(!info[+c.dataset.i].ci.neg)confetti(m==='special'?160:m==='gold'?90:40);navigator.vibrate?.(m==='normal'?0:[40,40,80])}};
 const next=()=>{if(stage!==2||busyA)return;busyA=true;const c=cards[idx];
  if(idx<n-1){c.classList.add('fly');idx++;setTimeout(()=>{flash(cards[idx]);busyA=false;if(idx===n-1)hint.textContent='Toque para ver todas'},420)}
  else{stage=3;summary();busyA=false}};
 const summary=()=>{hint.textContent='';ov.querySelector('.pkskip').remove();cards.forEach(c=>c.classList.remove('fly','front'));box.classList.add('grid');
  const foot=document.createElement('div');foot.className='pkfoot';
  foot.innerHTML=pk.test?`<p>Pacote de teste: estas cartas <b>não</b> foram coladas no álbum.</p><button type="button" class="primary">Fechar</button>`:`<button type="button" class="primary">Colar no álbum ✦</button>`;
  ov.appendChild(foot);foot.querySelector('button').onclick=async e=>{e.target.disabled=true;if(!pk.test){e.target.textContent='Colando…';const ok=await stickPack(pk,info);if(!ok){e.target.disabled=false;e.target.textContent='Tentar de novo';return}}else await modify(d=>{d.packs=(d.packs||[]).filter(x=>x.id!==pk.id)});
   close();packChip();const left=packsOf(cur.data).length;if(left)setTimeout(()=>packBanner(left,openNextPack),600)}};
 ov.addEventListener('click',e=>{if(e.target.closest('.pkfoot'))return;if(e.target.closest('.pkskip')){if(stage<2){tear();setTimeout(()=>{stage=3;summary()},1400)}else{stage=3;summary()}return}stage===0?tear():next()});
 // deslizar sobre o pacote também abre
 let sx=null;pack.addEventListener('pointerdown',e=>sx=e.clientX);pack.addEventListener('pointermove',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>40){sx=null;tear()}});pack.addEventListener('pointerup',()=>sx=null)}

async function stickPack(pk,info){try{for(const {s,ci} of info){if(figs.has(s.id))continue;const [thumb,src]=await Promise.all([cardURL(s,360),cardURL(s,600)]);
   const fields={thumb,src,px:50,py:50,conquered_on:pk.date||today(),note:'',shiny:ci.mode!=='normal',won:true},own=prev.get(s.id);
   const q=sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:s.id,...fields});const {data,error}=await q.select(FIGCOLS).single();if(error)throw error;
   if(own)await delRows([own.id]);prev.delete(s.id);figs.set(s.id,data)}
  const ok=await modify(d=>{d.packs=(d.packs||[]).filter(x=>x.id!==pk.id)});if(ok)toast(`${info.length} ${info.length===1?'carta colada':'cartas coladas'} no álbum! ✦`,3200);return ok}
 catch(e){toast('Não consegui colar: '+(e.message||e),5000);return false}}
