// ---------- Pacotes, Mesa e duplicatas
// cur.data.packs: [{id, slots:[ids de cartas], date:'AAAA-MM-DD', test?:true}]   pacotes fechados
// cur.data.mesa:  [{id, slot, date, test?:true}]   cartas tiradas dos pacotes, esperando na mesa
// Na mesa, uma carta cujo espaço já está colado no álbum é uma duplicata. Cada 4 duplicatas viram uma Experiência.
const PK_RANK={normal:0,holo:1,gold:2,special:3},DUP_TROCA=4;
const packsOf=d=>Array.isArray(d?.packs)?d.packs.filter(p=>p&&IDRE.test(p.id)&&Array.isArray(p.slots)&&p.slots.length>=1&&p.slots.length<=4):[];
const mesaOf=d=>Array.isArray(d?.mesa)?d.mesa.filter(m=>m&&IDRE.test(m.id)&&IDRE.test(m.slot)&&slotById(m.slot)):[];
const dupItems=()=>{const seen=new Set();return mesaOf(cur.data).filter(m=>{if(figs.has(m.slot))return true;if(seen.has(m.slot))return true;seen.add(m.slot);return false})};
const expSlots=()=>allSlots(cur.data).filter(s=>s.grp&&groupOf(s)?.months);

function packBanner(n,onOpen){document.getElementById('pkban')?.remove();if(!n)return;
 const b=document.createElement('div');b.id='pkban';b.className='pkban';b.setAttribute('role','status');
 b.innerHTML=`<span class="pkico">🎁</span><span class="grow"><b>${n===1?'Você tem 1 pacote de figurinhas':`Você tem ${n} pacotes de figurinhas`}</b><small>${n===1?'Ele está esperando para ser aberto!':'Eles estão esperando para serem abertos!'}</small></span><button type="button" class="primary">Abrir</button><button type="button" class="x" aria-label="Fechar aviso">×</button>`;
 b.querySelector('.primary').onclick=()=>{b.remove();onOpen()};b.querySelector('.x').onclick=()=>b.remove();
 document.body.appendChild(b);requestAnimationFrame(()=>b.classList.add('on'))}

function chips(){const ab=document.querySelector('.abar');if(!ab||!cur)return;const before=document.getElementById('aedit');
 const np=packsOf(cur.data).length;let c=document.getElementById('pkchip');
 if(!np)c?.remove();else{if(!c){c=document.createElement('button');c.type='button';c.id='pkchip';c.className='pkchip';c.onclick=()=>openNextPack();ab.insertBefore(c,before)}c.innerHTML=`🎁<b>${np}</b>`;c.setAttribute('aria-label',`${np} pacote(s) para abrir`)}
 const nm=mesaOf(cur.data).length;let m=document.getElementById('mschip');
 if(!m){m=document.createElement('button');m.type='button';m.id='mschip';m.className='mschip';m.onclick=()=>openMesa();ab.insertBefore(m,before)}
 m.innerHTML=`🃏<b>${nm||''}</b>`;m.setAttribute('aria-label',`Mesa: ${nm} carta(s)`);m.title='Mesa de figurinhas'}

// atalho para a mesa no sumário
function mesaBox(){const sum=document.querySelector('#book .page.sum');if(!sum||!cur)return;sum.querySelector('.dupbox')?.remove();
 const mesa=mesaOf(cur.data),nd=dupItems().length,nn=new Set(mesa.filter(m=>!figs.has(m.slot)).map(m=>m.slot)).size,k=nd%DUP_TROCA,trocas=Math.floor(nd/DUP_TROCA);
 const box=document.createElement('button');box.type='button';box.className='dupbox';
 box.innerHTML=`<div class="duphd"><span class="dupico">🃏</span><span class="grow"><b>Mesa de figurinhas</b><small>${mesa.length?`${nn} ${nn===1?'nova para colar':'novas para colar'} · ${nd} ${nd===1?'duplicata':'duplicatas'}`:'Vazia — as cartas dos pacotes aparecem aqui'}</small></span><span class="dupgo">›</span></div>
  <div class="dupdots">${Array.from({length:DUP_TROCA},(_,i)=>`<i class="${i<(trocas?DUP_TROCA:k)?'on':''}"></i>`).join('')}</div><small class="muted" style="text-align:left">${trocas?`Dá para trocar ${trocas*DUP_TROCA} duplicatas por ${trocas} ${trocas===1?'Experiência':'Experiências'}!`:`Faltam ${DUP_TROCA-k} duplicatas para trocar por uma Experiência`}</small>`;
 box.onclick=openMesa;(sum.querySelector('.ph')||sum.firstElementChild).after(box)}

window.packsAfterRender=()=>{chips();mesaBox()};
window.packsOnOpen=()=>{chips();const n=packsOf(cur.data).length;if(n)packBanner(n,openNextPack)};
window.packsOnShelf=()=>{const tot=albums.reduce((t,a)=>t+packsOf(a.data).length,0);if(!tot)return document.getElementById('pkban')?.remove();
 const al=albums.find(a=>packsOf(a.data).length);packBanner(tot,async()=>{await openAlbum(al.id);document.getElementById('pkban')?.remove();openNextPack()})};

// conquistar uma carta: o pacote traz ela e as anteriores da mesma série (até 4 no total)
window.packFromSlot=async(s,date)=>{const g=groupOf(s);if(!g)return;const list=pageOf(s.id).slots.filter(x=>x.grp===g.id).sort((a,b)=>a.ms-b.ms),i=list.indexOf(s);
 const slots=list.slice(Math.max(0,i-3),i+1).map(x=>x.id),pk={id:uid(),slots,date:/^\d{4}-\d{2}-\d{2}$/.test(date)?date:today()};
 if(await modify(d=>{d.packs=[...(d.packs||[]),pk]}))openNextPack(pk.id)};

async function openNextPack(id){if(!cur)return;const all=packsOf(cur.data),pk=id?all.find(p=>p.id===id):all[0];if(!pk)return toast('Nenhum pacote para abrir.');document.getElementById('pkban')?.remove();
 const slots=pk.slots.map(id=>slotById(id)).filter(s=>s&&isCarta(s));
 if(!slots.length){await modify(n=>{n.packs=(n.packs||[]).filter(x=>x.id!==pk.id)});return toast('Esse pacote estava vazio.')}
 const naMesa=new Set(mesaOf(cur.data).map(m=>m.slot));
 const info=slots.map(s=>({s,ci:cardInfo(s),dup:figs.has(s.id)||naMesa.has(s.id)})).sort((a,b)=>(b.dup-a.dup)||PK_RANK[a.ci.mode]-PK_RANK[b.ci.mode]||a.s.ms-b.s.ms);
 const urls=await Promise.all(info.map(x=>cardURL(x.s,600).catch(()=>'')));
 runPack(pk,info,urls)}

function runPack(pk,info,urls){const ov=document.createElement('div');ov.className='pkov';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Abrindo pacote de figurinhas');
 const col=cur.data.color||'#6b1a28',n=info.length,nd=info.filter(x=>x.dup).length,nn=n-nd;
 ov.innerHTML=`<div class="pkglow"></div><div class="pkstage">
  <div class="pack" style="--pc:${col}"><div class="ptop"><i></i></div><div class="pbody"><span class="psh"></span><small>Álbum de figurinhas</small><b>${esc(cur.title)}</b><span class="pyr">${cur.year}</span><span class="pqt">${n} ${n===1?'figurinha':'figurinhas'}</span><span class="pstar">✦</span></div></div>
  <div class="pcards"></div></div>
  <p class="pkhint">Toque no pacote para abrir</p><button type="button" class="pkclose" aria-label="Fechar">×</button><button type="button" class="pkskip">Pular</button>`;
 document.body.appendChild(ov);document.body.style.overflow='hidden';requestAnimationFrame(()=>ov.classList.add('on'));
 const pack=ov.querySelector('.pack'),hint=ov.querySelector('.pkhint'),box=ov.querySelector('.pcards');let stage=0,idx=0,busyA=false;
 box.innerHTML=info.map((x,i)=>`<div class="pc ${x.ci.mode}${x.ci.neg?' neg':''}${x.dup?' dup':''}" style="--i:${i};z-index:${n-i}" data-i="${i}"><img src="${urls[i]}" alt="${esc(x.ci.g.name)}"><span class="pcs"></span>${x.dup?'<span class="pctag dupt">Repetida</span>':'<span class="pctag novat">Nova!</span>'}</div>`).join('');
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
  const foot=document.createElement('div');foot.className='pkfoot';
  foot.innerHTML=`<p>${pk.test?'🧪 Teste · ':''}${nn?`${nn} ${nn===1?'nova':'novas'}`:''}${nn&&nd?' · ':''}${nd?`${nd} ${nd===1?'repetida':'repetidas'}`:''}</p><button type="button" class="primary">Levar para a mesa 🃏</button>`;
  ov.appendChild(foot);foot.querySelector('button').onclick=async e=>{e.target.disabled=true;e.target.textContent='Guardando…';if(!await toMesa()){e.target.disabled=false;e.target.textContent='Tentar de novo';return}
   close();chips();const left=packsOf(cur.data).length;if(left)setTimeout(()=>packBanner(left,openNextPack),600);else setTimeout(openMesa,400)}};
 let saved=false;const toMesa=async()=>{if(saved)return true;const ok=await modify(d=>{d.packs=(d.packs||[]).filter(x=>x.id!==pk.id);d.mesa=[...(d.mesa||[]),...info.map(x=>({id:uid(),slot:x.s.id,date:pk.date||today(),...(pk.test?{test:true}:{})}))]});if(ok)saved=true;return ok};
 // fechar: antes de abrir o pacote ele continua fechado; depois de aberto, as cartas vão para a mesa
 ov.querySelector('.pkclose').onclick=async e=>{e.stopPropagation();if(stage===0){close();return}e.target.disabled=true;if(await toMesa()){close();chips();toast('As cartas foram para a mesa 🃏',2800);const left=packsOf(cur.data).length;if(left)setTimeout(()=>packBanner(left,openNextPack),900)}else e.target.disabled=false};
 ov.addEventListener('click',e=>{if(e.target.closest('.pkfoot,.pkclose'))return;if(e.target.closest('.pkskip')){if(stage<2){tear();setTimeout(()=>{stage=3;summary()},1400)}else{stage=3;summary()}return}stage===0?tear():next()});
 let sx=null;pack.addEventListener('pointerdown',e=>sx=e.clientX);pack.addEventListener('pointermove',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>40){sx=null;tear()}});pack.addEventListener('pointerup',()=>sx=null)}

// ---------- Mesa
const rnd=(id,a,b)=>{let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))|0;return a+Math.abs(h%1000)/1000*(b-a)};
async function openMesa(){if(!cur)return;document.getElementById('msov')?.remove();
 const ov=document.createElement('div');ov.id='msov';ov.className='msov';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Mesa de figurinhas');
 document.body.appendChild(ov);document.body.style.overflow='hidden';requestAnimationFrame(()=>ov.classList.add('on'));await drawMesa(ov)}
function closeMesa(){const ov=document.getElementById('msov');if(!ov)return;ov.classList.remove('on');setTimeout(()=>{ov.remove();document.body.style.overflow='';render()},300)}

async function drawMesa(ov){const mesa=mesaOf(cur.data),piles=new Map();
 for(const m of mesa){if(!piles.has(m.slot))piles.set(m.slot,[]);piles.get(m.slot).push(m)}
 const list=[...piles.entries()].map(([sid,items])=>{const s=slotById(sid),stuck=figs.has(sid);return{s,items,stuck,nd:stuck?items.length:items.length-1,ci:cardInfo(s)}})
  .sort((a,b)=>(a.stuck-b.stuck)||PK_RANK[b.ci.mode]-PK_RANK[a.ci.mode]||numOf(a.s.id)-numOf(b.s.id));
 const nd=dupItems().length,novas=list.filter(p=>!p.stuck).length,trocas=Math.floor(nd/DUP_TROCA),livres=expSlots().filter(s=>!figs.has(s.id)).length,temTeste=mesa.some(m=>m.test)||testes().length;
 ov.innerHTML=`<div class="mshd"><button type="button" class="msx" data-m="fechar" aria-label="Voltar ao álbum">‹</button><div class="grow"><h2 class="serif">Mesa de figurinhas</h2><small>${mesa.length} ${mesa.length===1?'carta':'cartas'} · ${novas} ${novas===1?'nova':'novas'} · ${nd} ${nd===1?'duplicata':'duplicatas'}</small></div></div>
  <div class="msbar"><div class="dupdots">${Array.from({length:DUP_TROCA},(_,i)=>`<i class="${i<(trocas?DUP_TROCA:nd%DUP_TROCA)?'on':''}"></i>`).join('')}</div>
   ${trocas&&livres?`<button type="button" class="primary" data-m="troca">Trocar 4 duplicatas por uma Experiência 🎟️</button>`:`<small>${nd%DUP_TROCA}/${DUP_TROCA} duplicatas para a próxima Experiência</small>`}
   ${novas>1?`<button type="button" data-m="todas">Colar todas as novas ✦</button>`:''}</div>
  <div class="mstable">${list.length?list.map((p,i)=>`<button type="button" class="pile${p.stuck?' isdup':''} ${p.ci.mode}" data-pile="${esc(p.s.id)}" style="--r:${rnd(p.s.id,-7,7).toFixed(1)}deg;--d:${i*.04}s">
     ${p.items.length>1?`<span class="under" style="--r2:${rnd(p.s.id+'b',-9,9).toFixed(1)}deg"></span>`:''}${p.items.length>2?`<span class="under" style="--r2:${rnd(p.s.id+'c',-12,12).toFixed(1)}deg"></span>`:''}
     <img data-card="${esc(p.s.id)}" alt="${esc(p.ci.g.name)}">
     ${p.stuck?`<span class="ptg dup">🔁 ${p.nd} ${p.nd===1?'duplicata':'duplicatas'}</span>`:`<span class="ptg new">Nova${p.nd?` · +${p.nd} repetida${p.nd>1?'s':''}`:''}</span>`}
     ${p.items.length>1?`<span class="cnt">×${p.items.length}</span>`:''}${p.items.some(m=>m.test)?'<span class="tst">🧪</span>':''}</button>`).join('')
   :`<div class="msempty"><span>🃏</span><p>A mesa está vazia.</p><small>Quando você abrir um pacote, as cartas ficam aqui para você escolher o que colar.</small></div>`}</div>
  ${temTeste?`<div class="msfoot"><button type="button" class="ghost" data-m="limpa">🧪 Apagar tudo do teste</button></div>`:''}`;
 for(const im of ov.querySelectorAll('img[data-card]'))cardURL(slotById(im.dataset.card),360).then(u=>im.src=u).catch(()=>{});
 ov.onclick=async e=>{const b=e.target.closest('[data-m],[data-pile]');if(!b)return;
  if(b.dataset.m==='fechar')return closeMesa();if(b.dataset.m==='troca')return trocaExperiencia();if(b.dataset.m==='limpa')return limpaTeste();
  if(b.dataset.m==='todas'){b.disabled=true;b.textContent='Colando…';const ids=list.filter(p=>!p.stuck).map(p=>p.s.id);let ok=0;for(const id of ids)if(await colaDaMesa(id,true))ok++;if(ok){confetti(60);toast(`${ok} ${ok===1?'carta colada':'cartas coladas'} no álbum ✦`)}return drawMesa(ov)}
  if(b.dataset.pile)return pileSheet(list.find(p=>p.s.id===b.dataset.pile),ov)}}

async function pileSheet(p,ov){const s=p.s,n=numOf(s.id);
 const v=await ask(`<h2>Carta nº ${n}</h2><p style="margin-top:4px"><b>${esc(p.ci.g.name)} · ${esc(msName(s.ms,p.ci.g.unit))}</b></p><div class="cardprev ${p.ci.mode}"><img id="mprev" alt="Carta"></div>
  <p class="muted" style="text-align:center">${p.stuck?`Já está colada no álbum. Na mesa: <b>${p.items.length}</b> ${p.items.length===1?'cópia':'cópias'} = <b>${p.nd} ${p.nd===1?'duplicata':'duplicatas'}</b> 🔁`:`Ainda não está no álbum.${p.items.length>1?` Você tem <b>${p.items.length}</b> cópias: uma vai pro álbum e ${p.nd===1?'a outra vira duplicata':`as outras ${p.nd} viram duplicatas`}.`:''}`}</p>`,
  p.stuck?[['cancel','Voltar']]:[['cancel','Deixar na mesa'],['ok','Colar no álbum ✦','primary']],async()=>{try{$('mprev').src=await cardURL(s,600)}catch{}});
 if(v!=='ok')return;if(await colaDaMesa(s.id)){const m=p.ci.mode;if(!p.ci.neg)confetti(m==='special'?200:m==='gold'?120:m==='holo'?70:36);toast(m==='gold'?'Carta LENDÁRIA dourada colada! 🏆':m==='holo'?'Carta furta-cor colada! ✨':m==='special'?'Carta ESPECIAL colada! 💛✨':`Carta nº ${n} colada! ✦`,3000)}drawMesa(ov)}

// cola uma cópia da mesa no álbum (as outras cópias continuam na mesa e passam a contar como duplicatas)
async function colaDaMesa(sid,quiet){const mesa=mesaOf(cur.data),it=mesa.find(m=>m.slot===sid);if(!it||figs.has(sid))return false;const s=slotById(sid),ci=cardInfo(s);
 try{const [thumb,src]=await Promise.all([cardURL(s,360),cardURL(s,600)]),own=prev.get(sid);
  const {data,error}=await sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:sid,thumb,src,px:50,py:50,conquered_on:it.date||today(),note:it.test?'teste':'',shiny:ci.mode!=='normal',won:true}).select(FIGCOLS).single();if(error)throw error;
  if(own)await delRows([own.id]);prev.delete(sid);figs.set(sid,data);
  return await modify(d=>{d.mesa=(d.mesa||[]).filter(m=>m.id!==it.id)})}
 catch(e){if(!quiet)toast('Não consegui colar: '+(e.message||e),5000);return false}}

// trocar 4 duplicatas da mesa por uma carta de Experiências (escolhendo o mês)
async function trocaExperiencia(){const dups=dupItems(),livres=expSlots().filter(s=>!figs.has(s.id));if(dups.length<DUP_TROCA||!livres.length)return;
 const mesAtual=new Date().getMonth()+1,pre=(livres.find(s=>s.ms===mesAtual)||livres[0]).id;
 const v=await ask(`<h2>Trocar duplicatas 🔁</h2><p style="margin-top:6px">Use ${DUP_TROCA} duplicatas da mesa para colar uma carta de <b>Experiências</b>.</p><label>Mês da experiência</label><select id="xm">${livres.map(s=>`<option value="${esc(s.id)}"${s.id===pre?' selected':''}>${esc(s.name)}</option>`).join('')}</select><div class="cardprev"><img id="xprev" alt="Carta"></div><label>Data</label><input id="xd" type="date" value="${today()}"><label>Qual foi a experiência? (opcional)</label><textarea id="xno" rows="2" maxlength="500" placeholder="ex.: primeira vez num show ao ar livre!"></textarea>`,
  [['cancel','Cancelar'],['ok','Trocar e colar ✦','primary']],()=>{const up=async()=>{try{$('xprev').src=await cardURL(slotById($('xm').value),600)}catch{}};$('xm').onchange=up;up()},()=>/^\d{4}-\d{2}-\d{2}$/.test($('xd').value)||($('derr').textContent='Escolha a data.',false));
 if(v!=='ok')return;const s=slotById($('xm').value),date=$('xd').value,note=$('xno').value.slice(0,500),ci=cardInfo(s);
 // gasta primeiro as duplicatas de teste
 const gastar=[...dups].sort((a,b)=>(b.test?1:0)-(a.test?1:0)).slice(0,DUP_TROCA),ids=new Set(gastar.map(m=>m.id)),teste=gastar.some(m=>m.test);toast('Colando…',8000);
 try{const [thumb,src]=await Promise.all([cardURL(s,360),cardURL(s,600)]);
  const {data,error}=await sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:s.id,thumb,src,px:50,py:50,conquered_on:date,note:teste?'teste':note,shiny:ci.mode!=='normal',won:true}).select(FIGCOLS).single();if(error)throw error;
  figs.set(s.id,data);prev.delete(s.id);
  if(!await modify(d=>{d.mesa=(d.mesa||[]).filter(m=>!ids.has(m.id))}))return;
  confetti(ci.mode==='gold'?140:60);toast(`Experiência de ${s.name} colada! 🎟️`,3200);const ov=document.getElementById('msov');if(ov)drawMesa(ov)}
 catch(e){toast('Não consegui trocar: '+(e.message||e),5000)}}

// tudo o que veio de pacotes de teste leva a marca 'teste' e pode ser apagado de uma vez
const testes=()=>[...figs.values()].filter(f=>f&&f.note==='teste');
async function limpaTeste(){const t=testes(),nm=mesaOf(cur.data).filter(m=>m.test).length;
 const v=await ask(`<h2>Apagar o teste?</h2><p style="margin-top:8px">Vou tirar ${t.length} ${t.length===1?'carta colada':'cartas coladas'} pelo teste e ${nm} ${nm===1?'carta':'cartas'} de teste da mesa. Suas conquistas de verdade não são tocadas.</p>`,[['cancel','Cancelar'],['ok','Apagar teste','danger']]);if(v!=='ok')return;
 if(!await delRows(t.map(f=>f.id)))return;for(const [k,f] of [...figs])if(f?.note==='teste')figs.delete(k);
 if(await modify(d=>{d.mesa=(d.mesa||[]).filter(m=>!m.test);d.packs=(d.packs||[]).filter(x=>!x.test);delete d.dups;delete d.testDups})){toast('Teste apagado ✓');const ov=document.getElementById('msov');if(ov)drawMesa(ov)}}
