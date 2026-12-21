// ---------- Pacotes de figurinhas (abertura animada, estilo TCG) + duplicatas
// cur.data.packs: [{id, slots:[ids de cartas], date:'AAAA-MM-DD', test?:true}]
// cur.data.dups: duplicatas acumuladas (cada 4 viram uma carta de Experiências)
const PK_RANK={normal:0,holo:1,gold:2,special:3},DUP_TROCA=4;
const packsOf=d=>Array.isArray(d?.packs)?d.packs.filter(p=>p&&IDRE.test(p.id)&&Array.isArray(p.slots)&&p.slots.length>=1&&p.slots.length<=4):[];
const dupsOf=d=>Number.isInteger(d?.dups)&&d.dups>0?d.dups:0;
const expSlots=()=>allSlots(cur.data).filter(s=>s.grp&&groupOf(s)?.months);

function packBanner(n,onOpen){document.getElementById('pkban')?.remove();if(!n)return;
 const b=document.createElement('div');b.id='pkban';b.className='pkban';b.setAttribute('role','status');
 b.innerHTML=`<span class="pkico">🎁</span><span class="grow"><b>${n===1?'Você tem 1 pacote de figurinhas':`Você tem ${n} pacotes de figurinhas`}</b><small>${n===1?'Ele está esperando para ser aberto!':'Eles estão esperando para serem abertos!'}</small></span><button type="button" class="primary">Abrir</button><button type="button" class="x" aria-label="Fechar aviso">×</button>`;
 b.querySelector('.primary').onclick=()=>{b.remove();onOpen()};b.querySelector('.x').onclick=()=>b.remove();
 document.body.appendChild(b);requestAnimationFrame(()=>b.classList.add('on'))}

function packChip(){const ab=document.querySelector('.abar');if(!ab)return;let c=document.getElementById('pkchip');const n=cur?packsOf(cur.data).length:0;
 if(!n){c?.remove();return}
 if(!c){c=document.createElement('button');c.type='button';c.id='pkchip';c.className='pkchip';c.onclick=()=>openNextPack();ab.insertBefore(c,document.getElementById('aedit'))}
 c.innerHTML=`🎁<b>${n}</b>`;c.setAttribute('aria-label',`${n} pacote(s) para abrir`)}

// quadro de duplicatas no sumário
function dupBox(){const sum=document.querySelector('#book .page.sum');if(!sum||!cur)return;sum.querySelector('.dupbox')?.remove();
 const n=dupsOf(cur.data),livres=expSlots().filter(s=>!figs.has(s.id)).length;if(!n&&!expSlots().length&&!testes().length)return;
 const k=n%DUP_TROCA,trocas=Math.floor(n/DUP_TROCA),box=document.createElement('div');box.className='dupbox';
 box.innerHTML=`<div class="duphd"><span class="dupico">🔁</span><span class="grow"><b>${n} ${n===1?'duplicata':'duplicatas'}</b><small>${trocas?`Dá para trocar por ${trocas} ${trocas===1?'Experiência':'Experiências'}!`:`Faltam ${DUP_TROCA-k} para trocar por uma Experiência`}</small></span></div>
  <div class="dupdots">${Array.from({length:DUP_TROCA},(_,i)=>`<i class="${i<(trocas?DUP_TROCA:k)?'on':''}"></i>`).join('')}</div>
  ${trocas&&livres?'<button type="button" class="primary" data-dup="troca">Trocar 4 por uma Experiência 🎟️</button>':''}${testes().length||cur.data.testDups?`<button type="button" class="ghost" data-dup="limpa" style="font-size:12px">🧪 Apagar tudo do teste (${testes().length} cartas)</button>`:''}`;
 const hd=sum.querySelector('.ph')||sum.firstElementChild;hd.after(box);
 box.querySelector('[data-dup=troca]')?.addEventListener('click',trocaExperiencia);box.querySelector('[data-dup=limpa]')?.addEventListener('click',limpaTeste)}

window.packsAfterRender=()=>{packChip();dupBox()};
window.packsOnOpen=()=>{packChip();const n=packsOf(cur.data).length;if(n)packBanner(n,openNextPack)};
window.packsOnShelf=()=>{const tot=albums.reduce((t,a)=>t+packsOf(a.data).length,0);if(!tot)return document.getElementById('pkban')?.remove();
 const al=albums.find(a=>packsOf(a.data).length);packBanner(tot,async()=>{await openAlbum(al.id);document.getElementById('pkban')?.remove();openNextPack()})};

// conquistar uma carta: o pacote traz ela e as anteriores da mesma série (até 4 no total)
window.packFromSlot=async(s,date)=>{const g=groupOf(s);if(!g)return;const list=pageOf(s.id).slots.filter(x=>x.grp===g.id).sort((a,b)=>a.ms-b.ms),i=list.indexOf(s);
 const slots=list.slice(Math.max(0,i-3),i+1).map(x=>x.id),pk={id:uid(),slots,date:/^\d{4}-\d{2}-\d{2}$/.test(date)?date:today()};
 if(await modify(d=>{d.packs=[...(d.packs||[]),pk]}))openNextPack(pk.id)};

async function openNextPack(id){if(!cur)return;const all=packsOf(cur.data),pk=id?all.find(p=>p.id===id):all[0];if(!pk)return toast('Nenhum pacote para abrir.');document.getElementById('pkban')?.remove();
 const slots=pk.slots.map(id=>slotById(id)).filter(s=>s&&isCarta(s));
 if(!slots.length){await modify(n=>{n.packs=(n.packs||[]).filter(x=>x.id!==pk.id)});return toast('Esse pacote estava vazio.')}
 const info=slots.map(s=>({s,ci:cardInfo(s),dup:figs.has(s.id)})).sort((a,b)=>(b.dup-a.dup)||PK_RANK[a.ci.mode]-PK_RANK[b.ci.mode]||a.s.ms-b.s.ms);
 const urls=await Promise.all(info.map(x=>cardURL(x.s,600).catch(()=>'')));
 runPack(pk,info,urls)}

function runPack(pk,info,urls){const ov=document.createElement('div');ov.className='pkov';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Abrindo pacote de figurinhas');
 const col=cur.data.color||'#6b1a28',n=info.length,nd=info.filter(x=>x.dup).length;
 ov.innerHTML=`<div class="pkglow"></div><div class="pkstage">
  <div class="pack" style="--pc:${col}"><div class="ptop"><i></i></div><div class="pbody"><span class="psh"></span><small>Álbum de figurinhas</small><b>${esc(cur.title)}</b><span class="pyr">${cur.year}</span><span class="pqt">${n} ${n===1?'figurinha':'figurinhas'}</span><span class="pstar">✦</span></div></div>
  <div class="pcards"></div></div>
  <p class="pkhint">Toque no pacote para abrir</p><button type="button" class="pkskip">Pular</button>`;
 document.body.appendChild(ov);document.body.style.overflow='hidden';requestAnimationFrame(()=>ov.classList.add('on'));
 const pack=ov.querySelector('.pack'),hint=ov.querySelector('.pkhint'),box=ov.querySelector('.pcards');let stage=0,idx=0,busyA=false;
 box.innerHTML=info.map((x,i)=>`<div class="pc ${x.ci.mode}${x.ci.neg?' neg':''}${x.dup?' dup':''}" style="--i:${i};z-index:${n-i}" data-i="${i}"><img src="${urls[i]}" alt="${esc(x.ci.g.name)}"><span class="pcs"></span>${x.dup?'<span class="pctag dupt">Repetida · +1 duplicata</span>':'<span class="pctag novat">Nova!</span>'}</div>`).join('');
 const cards=[...box.children];
 const close=()=>{ov.classList.remove('on');setTimeout(()=>{ov.remove();document.body.style.overflow=''},350)};
 const tear=()=>{if(stage)return;stage=1;pack.classList.add('torn');hint.textContent='';navigator.vibrate?.(30);
  setTimeout(()=>{pack.classList.add('gone');box.classList.add('up');hint.textContent=n>1?'Toque para ver a próxima':'Toque para continuar'},700);
  setTimeout(()=>{stage=2;flash(cards[0])},1300)};
 const flash=c=>{const x=info[+c.dataset.i],m=x.ci.mode;c.classList.add('front');if(x.dup)return;if(m!=='normal'){ov.classList.add('rare-'+m);setTimeout(()=>ov.classList.remove('rare-'+m),1400);if(!x.ci.neg)confetti(m==='special'?160:m==='gold'?90:40);navigator.vibrate?.([40,40,80])}};
 const next=()=>{if(stage!==2||busyA)return;busyA=true;const c=cards[idx];
  if(idx<n-1){c.classList.add('fly');idx++;setTimeout(()=>{flash(cards[idx]);busyA=false;if(idx===n-1)hint.textContent='Toque para ver todas'},420)}
  else{stage=3;summary();busyA=false}};
 const summary=()=>{hint.textContent='';ov.querySelector('.pkskip')?.remove();cards.forEach(c=>c.classList.remove('fly','front'));box.classList.add('grid');
  const foot=document.createElement('div'),nn=n-nd;foot.className='pkfoot';
  foot.innerHTML=`<p>${pk.test?'🧪 Teste · ':''}${nn?`${nn} ${nn===1?'nova':'novas'}`:''}${nn&&nd?' · ':''}${nd?`${nd} ${nd===1?'repetida vira duplicata':'repetidas viram duplicatas'} 🔁`:''}</p><button type="button" class="primary">${nn?'Colar no álbum ✦':'Guardar duplicatas 🔁'}</button>`;
  ov.appendChild(foot);foot.querySelector('button').onclick=async e=>{e.target.disabled=true;e.target.textContent='Guardando…';const ok=await stickPack(pk,info);if(!ok){e.target.disabled=false;e.target.textContent='Tentar de novo';return}
   close();packChip();const left=packsOf(cur.data).length;if(left)setTimeout(()=>packBanner(left,openNextPack),600)}};
 ov.addEventListener('click',e=>{if(e.target.closest('.pkfoot'))return;if(e.target.closest('.pkskip')){if(stage<2){tear();setTimeout(()=>{stage=3;summary()},1400)}else{stage=3;summary()}return}stage===0?tear():next()});
 let sx=null;pack.addEventListener('pointerdown',e=>sx=e.clientX);pack.addEventListener('pointermove',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>40){sx=null;tear()}});pack.addEventListener('pointerup',()=>sx=null)}

async function stickPack(pk,info){let nd=0,nn=0;try{for(const {s,ci} of info){if(figs.has(s.id)){nd++;continue}const [thumb,src]=await Promise.all([cardURL(s,360),cardURL(s,600)]);
   const fields={thumb,src,px:50,py:50,conquered_on:pk.date||today(),note:pk.test?'teste':'',shiny:ci.mode!=='normal',won:true},own=prev.get(s.id);
   const {data,error}=await sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:s.id,...fields}).select(FIGCOLS).single();if(error)throw error;
   if(own)await delRows([own.id]);prev.delete(s.id);figs.set(s.id,data);nn++}
  const ok=await modify(d=>{d.packs=(d.packs||[]).filter(x=>x.id!==pk.id);if(nd){d.dups=dupsOf(d)+nd;if(pk.test)d.testDups=(d.testDups||0)+nd}});
  if(ok)toast([nn?`${nn} ${nn===1?'carta colada':'cartas coladas'} ✦`:'',nd?`+${nd} ${nd===1?'duplicata':'duplicatas'} 🔁`:''].filter(Boolean).join(' · '),3400);return ok}
 catch(e){toast('Não consegui colar: '+(e.message||e),5000);return false}}

// trocar 4 duplicatas por uma carta de Experiências (escolhendo o mês)
async function trocaExperiencia(){const livres=expSlots().filter(s=>!figs.has(s.id));if(dupsOf(cur.data)<DUP_TROCA||!livres.length)return;
 const mesAtual=new Date().getMonth()+1,pre=(livres.find(s=>s.ms===mesAtual)||livres[0]).id;
 const v=await ask(`<h2>Trocar duplicatas 🔁</h2><p style="margin-top:6px">Use ${DUP_TROCA} duplicatas para colar uma carta de <b>Experiências</b>.</p><label>Mês da experiência</label><select id="xm">${livres.map(s=>`<option value="${esc(s.id)}"${s.id===pre?' selected':''}>${esc(s.name)}</option>`).join('')}</select><div class="cardprev"><img id="xprev" alt="Carta"></div><label>Data</label><input id="xd" type="date" value="${today()}"><label>Qual foi a experiência? (opcional)</label><textarea id="xno" rows="2" maxlength="500" placeholder="ex.: primeira vez num show ao ar livre!"></textarea>`,
  [['cancel','Cancelar'],['ok','Trocar e colar ✦','primary']],()=>{const up=async()=>{try{$('xprev').src=await cardURL(slotById($('xm').value),600)}catch{}};$('xm').onchange=up;up()},()=>/^\d{4}-\d{2}-\d{2}$/.test($('xd').value)||($('derr').textContent='Escolha a data.',false));
 if(v!=='ok')return;const s=slotById($('xm').value),date=$('xd').value,note=$('xno').value.slice(0,500),ci=cardInfo(s);toast('Colando…',8000);
 try{const [thumb,src]=await Promise.all([cardURL(s,360),cardURL(s,600)]);
  const {data,error}=await sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:s.id,thumb,src,px:50,py:50,conquered_on:date,note:cur.data.testDups>0?'teste':note,shiny:ci.mode!=='normal',won:true}).select(FIGCOLS).single();if(error)throw error;
  figs.set(s.id,data);prev.delete(s.id);
  if(!await modify(d=>{d.dups=Math.max(0,dupsOf(d)-DUP_TROCA);if(d.testDups)d.testDups=Math.max(0,d.testDups-DUP_TROCA)}))return;
  confetti(ci.mode==='gold'?140:60);toast(`Experiência de ${s.name} colada! 🎟️`,3200)}
 catch(e){toast('Não consegui trocar: '+(e.message||e),5000)}}

// cartas coladas por pacotes de teste (ou trocadas usando duplicatas de teste) levam a nota 'teste'
const testes=()=>[...figs.values()].filter(f=>f&&f.note==='teste');
async function limpaTeste(){const t=testes();const v=await ask(`<h2>Apagar o teste?</h2><p style="margin-top:8px">Vou tirar do álbum as ${t.length} cartas coladas pelos pacotes de teste e as duplicatas que vieram deles. Suas conquistas de verdade não são tocadas.</p>`,[['cancel','Cancelar'],['ok','Apagar teste','danger']]);if(v!=='ok')return;
 if(!await delRows(t.map(f=>f.id)))return;for(const [k,f] of [...figs])if(f?.note==='teste')figs.delete(k);
 if(await modify(d=>{d.dups=Math.max(0,dupsOf(d)-(d.testDups||0));delete d.testDups;d.packs=(d.packs||[]).filter(x=>!x.test)}))toast('Teste apagado ✓')}
