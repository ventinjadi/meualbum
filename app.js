'use strict';
const $=x=>document.getElementById(x);
const sb=window.supabase?.createClient('https://xnqhbicvmjzqxzqnatqp.supabase.co','sb_publishable_mVvI7bFqNltSEXdX_qjPGw_zyK8v6Q4',{auth:{storageKey:'mural-auth-v1'}});
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID().replace(/-/g,'').slice(0,12);
const HEX=/^#[0-9a-fA-F]{6}$/,IDRE=/^[a-zA-Z0-9_-]{1,40}$/,JPG=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/,IMG=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtDate=s=>new Date(s+'T12:00:00').toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'});
const toast=(s,ms=2600)=>{const t=$('toast');t.textContent=s;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),ms)};
const WIDE=()=>innerWidth>=1000;
const PCOL=['#8b1e3f','#c0485a','#6d5a8c','#3f6b52','#b8743a','#2f4f7a','#a3576e','#5b4636'],CCOL=['#6b1a28','#1f2a4d','#2f3b33','#4b2c6b','#5b3a29','#a3576e'];

let user=null,albums=[],cur=null,figs=new Map(),view=0,editing=false,busy=false,justStuck=null;

// ---------- Modelos
const slotsOf=names=>names.map(name=>({id:uid(),name}));
function template(kind){if(kind==='branco')return{version:1,color:'#6b1a28',pages:[{id:uid(),name:'Minhas conquistas',color:'#8b1e3f',slots:slotsOf(['','','','','',''].map((_,i)=>'Conquista '+(i+1)))}]};
 return{version:1,color:'#6b1a28',pages:[
  {id:uid(),name:'Eu',color:'#8b1e3f',slots:slotsOf(['Evoluir','Conquistar','Ser minha melhor versão','Construir a vida que eu quero'])},
  {id:uid(),name:'Corpo & Saúde',color:'#c0485a',slots:slotsOf(['250 dias de movimento','Rotina saudável','Alimentação equilibrada','Hidratação em dia','Sono de qualidade','Autocuidado'])},
  {id:uid(),name:'Estudo',color:'#6d5a8c',slots:slotsOf(['156 horas de estudo','Plano de estudos em dia','Estudar com foco','Aprofundar conteúdos','Organizar a rotina','Acompanhar a evolução'])},
  {id:uid(),name:'Dinheiro',color:'#3f6b52',slots:slotsOf(['R$ 3 mil guardados','Aumentar minha renda','Construir minha reserva','Investir com constância','Organizar meus gastos','Mais liberdade financeira'])}]}}

// ---------- Validação
function valid(d){return d&&d.version===1&&HEX.test(d.color)&&Array.isArray(d.pages)&&d.pages.length<=60&&d.pages.every(p=>p&&IDRE.test(p.id)&&typeof p.name==='string'&&p.name.length<=80&&HEX.test(p.color)&&Array.isArray(p.slots)&&p.slots.length<=60&&p.slots.every(s=>s&&IDRE.test(s.id)&&typeof s.name==='string'&&s.name.length<=120))}
const validFig=f=>f&&IDRE.test(f.slot_id)&&JPG.test(f.thumb)&&/^\d{4}-\d{2}-\d{2}$/.test(f.conquered_on)&&typeof f.note==='string';

// ---------- Contas
const allSlots=d=>d.pages.flatMap(p=>p.slots);
const numOf=id=>allSlots(cur.data).findIndex(s=>s.id===id)+1;
const filled=p=>p.slots.filter(s=>figs.has(s.id)).length;

// ---------- Estante
async function loadShelf(){$('album').hidden=true;$('shelfwrap').hidden=false;cur=null;$('covers').innerHTML='<p class="muted">Carregando…</p>';
 const [a,f]=await Promise.all([sb.from('mural_albuns').select('id,title,year,data,updated_at').order('year',{ascending:false}),sb.from('mural_figurinhas').select('id,album_id,slot_id,created_at').order('created_at',{ascending:false})]);
 if(a.error||f.error){$('covers').innerHTML=`<p class="error">Erro ao carregar: ${esc((a.error||f.error).message)}</p>`;return}
 albums=(a.data||[]).filter(x=>valid(x.data));
 if(!albums.length&&!a.data.length){await createAlbum(defaultYear(),'Álbum das Conquistas','metas',true);return}
 const peekIds=[];for(const al of albums){const mine=f.data.filter(x=>x.album_id===al.id);al.count=mine.length;al.peek=mine.slice(0,3).map(x=>x.id);peekIds.push(...al.peek)}
 let thumbs={};if(peekIds.length){const {data}=await sb.from('mural_figurinhas').select('id,thumb').in('id',peekIds);for(const t of data||[])if(JPG.test(t.thumb))thumbs[t.id]=t.thumb}
 $('covers').innerHTML=albums.map(al=>{const tot=allSlots(al.data).length,pct=tot?Math.round(al.count/tot*100):0;return `<button type="button" class="cover" data-al="${esc(al.id)}" style="--cc:${al.data.color}"><small>Álbum de figurinhas</small><b>${esc(al.title)}</b><span class="yr">${al.year}</span><span class="peek">${al.peek.filter(i=>thumbs[i]).map((i,k)=>`<img src="${thumbs[i]}" alt="" style="transform:rotate(${[-8,2,9][k]}deg)">`).join('')}</span><span class="prog">${al.count} de ${tot} figurinhas</span><span class="pbar"><i style="width:${pct}%"></i></span></button>`}).join('')+`<button type="button" class="cover new" id="newal"><div><span>＋</span><br>Novo álbum</div></button>`}
$('covers').onclick=e=>{const b=e.target.closest('[data-al]');if(b)openAlbum(b.dataset.al);else if(e.target.closest('#newal'))newAlbum()};
const defaultYear=()=>{const d=new Date();return d.getMonth()>=9?d.getFullYear()+1:d.getFullYear()};
async function createAlbum(year,title,kind,open){const data=template(kind);const {data:row,error}=await sb.from('mural_albuns').insert({user_id:user.id,title,year,data,updated_at:new Date().toISOString()}).select('id').single();if(error){toast('Erro ao criar: '+error.message,5000);return}if(open)openAlbum(row.id);else loadShelf()}
async function newAlbum(){const v=await ask(`<h2>Novo álbum</h2><label>Nome</label><input id="nt" maxlength="60" value="Álbum das Conquistas"><label>Ano</label><input id="ny" type="number" min="2000" max="2100" value="${defaultYear()}"><label>Começar com</label><div class="seg" id="nk"><button type="button" data-v="metas" class="primary">Minhas áreas e metas</button><button type="button" data-v="branco">Uma página em branco</button></div>`,[['cancel','Cancelar'],['ok','Criar álbum','primary']],()=>{seg('nk',b=>{[...$('nk').children].forEach(x=>x.className=x===b?'primary':'')})});
 if(v!=='ok')return;const y=Math.min(2100,Math.max(2000,parseInt($('ny').value)||defaultYear()));await createAlbum(y,$('nt').value.trim().slice(0,60)||'Álbum das Conquistas',$('nk').querySelector('.primary')?.dataset.v||'metas',true)}

// ---------- Álbum
async function openAlbum(id){const [a,f]=await Promise.all([sb.from('mural_albuns').select('id,title,year,data,updated_at').eq('id',id).maybeSingle(),sb.from('mural_figurinhas').select('id,slot_id,thumb,px,py,conquered_on,note,shiny,created_at').eq('album_id',id)]);
 if(a.error||f.error||!a.data){toast('Erro ao abrir: '+(a.error||f.error)?.message,5000);return}if(!valid(a.data.data)){toast('Dados incompatíveis. Nada foi alterado.',5000);return}
 cur={id:a.data.id,title:a.data.title,year:a.data.year,data:a.data.data,rev:a.data.updated_at};figs=new Map((f.data||[]).filter(validFig).map(x=>[x.slot_id,x]));view=0;editing=false;
 $('shelfwrap').hidden=true;$('album').hidden=false;scrollTo(0,0);render()}
const pagesList=()=>['sum',...cur.data.pages.map(p=>p.id)];
function render(dir=0){const d=cur.data,tot=allSlots(d).length,n=allSlots(d).filter(s=>figs.has(s.id)).length,L=pagesList();
 $('atitle').textContent=cur.title+' '+cur.year;$('atot').textContent=`${n}/${tot}`;$('abar').style.width=(tot?n/tot*100:0)+'%';$('aedit').textContent=editing?'Pronto':'Editar';$('aedit').className=editing?'primary':'';
 if(view>=L.length)view=L.length-1;if(view<0)view=0;const two=WIDE();if(two&&view%2)view--;
 $('tabs').innerHTML=L.map((id,i)=>{if(id==='sum')return `<button type="button" data-v="${i}" class="${(two?Math.floor(view/2)===Math.floor(i/2):view===i)?'on':''}">Sumário</button>`;const p=d.pages.find(x=>x.id===id);return `<button type="button" data-v="${i}" class="${(two?Math.floor(view/2)===Math.floor(i/2):view===i)?'on':''}">${esc(p.name)}<span class="n">${filled(p)}/${p.slots.length}</span></button>`}).join('');
 const show=two?[L[view],L[view+1]]:[L[view]];$('book').className='book'+(two?' two':'');
 $('book').innerHTML=show.map(id=>id===undefined?`<div class="page" style="display:grid;place-items:center;color:var(--muted)">${editing?'<button type="button" data-a="addpage" class="primary">＋ Nova página</button>':'<span class="serif" style="font-size:22px;opacity:.5">fim do álbum</span>'}</div>`:id==='sum'?sumHTML():pageHTML(d.pages.find(x=>x.id===id))).join('');
 $('book').style.setProperty('--dir',dir*14+'px');$('prev').disabled=view===0;$('next').disabled=view+(two?2:1)>=L.length&&!editing;
 if(justStuck){justStuck=null}}
function sumHTML(){const d=cur.data,tot=allSlots(d).length,n=allSlots(d).filter(s=>figs.has(s.id)).length,recent=[...figs.values()].sort((a,b)=>b.conquered_on.localeCompare(a.conquered_on)||b.created_at.localeCompare(a.created_at)).slice(0,12),shiny=[...figs.values()].filter(f=>f.shiny).length;
 return `<div class="page sum" style="--pc:${d.color}"><div class="ph"><div class="num">✦</div><div><h3>${esc(cur.title)}</h3><small>${cur.year} · ${n} de ${tot} figurinhas${shiny?` · ${shiny} brilhante${shiny>1?'s':''}`:''}</small></div>${n&&n===tot?'<span class="done">Álbum completo!</span>':''}</div>
 ${recent.length?`<h4>Últimas conquistas</h4><div class="recent">${recent.map(f=>`<button type="button" data-fig="${esc(f.slot_id)}"><img src="${f.thumb}" alt="">nº ${numOf(f.slot_id)} · ${new Date(f.conquered_on+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</button>`).join('')}</div>`:`<p class="muted" style="margin:4px 0 14px">Nenhuma figurinha colada ainda. Abra uma página e toque num espaço vazio quando conquistar a meta.</p>`}
 <h4>Páginas</h4>${d.pages.map((p,i)=>{const f=filled(p),t=p.slots.length;return `<button type="button" class="it" data-go="${i+1}"><span class="dot" style="background:${p.color}"></span><span class="grow"><b>${esc(p.name)}</b> <span class="muted" style="font-size:12px">pág. ${i+1} · ${f}/${t}</span><div class="bar"><i style="width:${t?f/t*100:0}%;background:${p.color}"></i></div></span>${f===t&&t?'<span>🏅</span>':''}</button>`}).join('')}
 ${editing?`<div class="row" style="flex-wrap:wrap;margin-top:12px"><button type="button" data-a="addpage" class="primary">＋ Nova página</button><button type="button" data-a="album">Nome e capa do álbum</button><button type="button" data-a="delalbum" class="danger">Excluir álbum</button></div>`:''}</div>`}
function pageHTML(p){const i=cur.data.pages.indexOf(p),f=filled(p),t=p.slots.length;
 return `<div class="page" style="--pc:${p.color}" data-page="${esc(p.id)}"><div class="ph"><div class="num">${i+1}</div><div class="grow"><h3>${esc(p.name)}</h3><small>${f} de ${t} figurinhas</small></div>${f===t&&t&&!editing?'<span class="done">Página completa!</span>':''}</div>
 <div class="slots">${p.slots.map((s,k)=>slotHTML(s,p,k)).join('')}${editing?`<button type="button" class="addslot" data-a="addslot" data-p="${esc(p.id)}">＋ Espaço<br><small class="muted" style="font-weight:400">nova meta</small></button>`:''}</div>
 <div class="pgfoot"><span>pág. ${i+1}</span>${editing?`<span class="row" style="flex-wrap:wrap"><button type="button" data-a="pmove" data-d="-1" data-p="${esc(p.id)}">‹ mover</button><button type="button" data-a="pedit" data-p="${esc(p.id)}">Nome e cor</button><button type="button" data-a="pmove" data-d="1" data-p="${esc(p.id)}">mover ›</button><button type="button" class="danger" data-a="pdel" data-p="${esc(p.id)}">Excluir página</button></span>`:`<span>${esc(cur.title)} ${cur.year}</span>`}</div></div>`}
function rot(id){let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))|0;return((h%5)-2)*.7}
function slotHTML(s,p,k){const n=numOf(s.id),f=figs.get(s.id);
 const inner=f?`<div class="fig${f.shiny?' shiny':''}${justStuck===s.id?' new':''}" style="--r:${rot(s.id)}deg"><div class="card"><img src="${f.thumb}" alt="" loading="lazy"><div class="lb"><span class="n">${n}</span><span class="t">${esc(s.name)}</span></div></div>${f.shiny?'<span class="star">✦</span>':''}</div>`
  :`<div class="empty"><span class="no">${n}</span><span class="nm">${esc(s.name)}</span>${editing?'':'<span class="plus">＋ colar</span>'}</div>`;
 return `<div class="slotw"><button type="button" class="slot" data-slot="${esc(s.id)}" aria-label="Figurinha ${n}: ${esc(s.name)}${f?' (colada)':' (vazia)'}">${inner}</button>${editing?`<div class="etools"><button type="button" data-a="smove" data-d="-1" data-s="${esc(s.id)}" aria-label="Mover para trás">‹</button><button type="button" data-a="sedit" data-s="${esc(s.id)}">✎</button><button type="button" data-a="sdel" data-s="${esc(s.id)}" aria-label="Excluir espaço">🗑</button><button type="button" data-a="smove" data-d="1" data-s="${esc(s.id)}" aria-label="Mover para frente">›</button></div>`:''}</div>`}
const go=(v,dir)=>{view=v;render(dir);scrollTo({top:0,behavior:'smooth'})};
$('tabs').onclick=e=>{const b=e.target.closest('[data-v]');if(b)go(+b.dataset.v,0)};
$('prev').onclick=()=>go(view-(WIDE()?2:1),-1);$('next').onclick=()=>{const L=pagesList();if(view+(WIDE()?2:1)>=L.length){if(editing)addPage();return}go(view+(WIDE()?2:1),1)};
$('sumbtn').onclick=()=>go(0,-1);$('aedit').onclick=()=>{editing=!editing;render()};
$('back').onclick=loadShelf;
let sw=null;$('book').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')sw={x:e.clientX,y:e.clientY}});$('book').addEventListener('pointerup',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;sw=null;if(Math.abs(dx)>70&&Math.abs(dy)<60){dx<0?$('next').click():(view>0&&$('prev').click())}});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>cur&&!$('album').hidden&&render(),150)});
$('book').onclick=e=>{const a=e.target.closest('[data-a]');if(a){action(a.dataset.a,a.dataset);return}
 const g=e.target.closest('[data-go]');if(g){go(+g.dataset.go,1);return}const rf=e.target.closest('[data-fig]');if(rf){viewFig(slotById(rf.dataset.fig));return}
 const s=e.target.closest('[data-slot]');if(!s)return;const slot=slotById(s.dataset.slot);if(editing){editSlot(slot);return}figs.has(slot.id)?viewFig(slot):stickFig(slot)};
const slotById=id=>allSlots(cur.data).find(s=>s.id===id),pageOf=id=>cur.data.pages.find(p=>p.slots.some(s=>s.id===id));

// ---------- Salvamento do álbum
async function persist(next,title=cur.title){if(busy)throw Error('Aguarde a operação anterior.');busy=true;try{const updated_at=new Date().toISOString();const {data,error}=await sb.from('mural_albuns').update({title,data:next,updated_at}).eq('id',cur.id).eq('updated_at',cur.rev).select('updated_at').maybeSingle();if(error)throw error;if(!data)throw Error('Os dados mudaram em outro aparelho. Recarregue antes de editar.');cur.data=next;cur.title=title;cur.rev=data.updated_at}finally{busy=false}}
async function modify(fn,title){const next=structuredClone(cur.data);fn(next);try{await persist(next,title);render()}catch(e){toast(e.message,5000)}}

// ---------- Edição
async function action(a,ds){const d=cur.data;
 if(a==='addpage')return addPage();
 if(a==='addslot'){const v=await ask(`<h2>Novo espaço</h2><label>Meta</label><input id="sn" maxlength="120" placeholder="ex.: Correr 5 km">`,[['cancel','Cancelar'],['ok','Adicionar','primary']],()=>$('sn').focus());if(v!=='ok')return;const name=$('sn').value.trim().slice(0,120);if(!name)return;return modify(n=>n.pages.find(p=>p.id===ds.p).slots.push({id:uid(),name}))}
 if(a==='smove')return modify(n=>{const p=n.pages.find(p=>p.slots.some(s=>s.id===ds.s)),i=p.slots.findIndex(s=>s.id===ds.s),j=i+ +ds.d;if(j<0||j>=p.slots.length)return;[p.slots[i],p.slots[j]]=[p.slots[j],p.slots[i]]});
 if(a==='sedit')return editSlot(slotById(ds.s));
 if(a==='sdel'){const s=slotById(ds.s),f=figs.get(s.id);if(f){const v=await ask(`<h2>Excluir espaço?</h2><p style="margin-top:8px">O espaço nº ${numOf(s.id)} (“${esc(s.name)}”) tem uma figurinha colada. Ela será apagada junto.</p>`,[['cancel','Cancelar'],['ok','Excluir','danger']]);if(v!=='ok')return;const {error}=await sb.from('mural_figurinhas').delete().eq('id',f.id);if(error){toast(error.message);return}figs.delete(s.id)}return modify(n=>{const p=n.pages.find(p=>p.slots.some(x=>x.id===s.id));p.slots=p.slots.filter(x=>x.id!==s.id)})}
 if(a==='pmove')return modify(n=>{const i=n.pages.findIndex(p=>p.id===ds.p),j=i+ +ds.d;if(j<0||j>=n.pages.length)return;[n.pages[i],n.pages[j]]=[n.pages[j],n.pages[i]];view=j+1});
 if(a==='pedit'){const p=d.pages.find(p=>p.id===ds.p);let col=p.color;const v=await ask(`<h2>Página</h2><label>Nome</label><input id="pn" maxlength="80" value="${esc(p.name)}"><label>Cor</label><div class="seg" id="pc">${PCOL.map(c=>`<button type="button" class="swatch${c===col?' on':''}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`,[['cancel','Cancelar'],['ok','Salvar','primary']],()=>seg('pc',b=>{col=b.dataset.v;[...$('pc').children].forEach(x=>x.classList.toggle('on',x===b))}));if(v!=='ok')return;const name=$('pn').value.trim().slice(0,80)||p.name;return modify(n=>{const q=n.pages.find(x=>x.id===p.id);q.name=name;q.color=col})}
 if(a==='pdel'){const p=d.pages.find(p=>p.id===ds.p),fs=p.slots.map(s=>figs.get(s.id)).filter(Boolean);const v=await ask(`<h2>Excluir “${esc(p.name)}”?</h2><p style="margin-top:8px">A página tem ${p.slots.length} espaço${p.slots.length===1?'':'s'}${fs.length?` e ${fs.length} figurinha${fs.length>1?'s':''} colada${fs.length>1?'s':''}, que serão apagada${fs.length>1?'s':''}`:''}. Isso não pode ser desfeito.</p>`,[['cancel','Cancelar'],['ok','Excluir','danger']]);if(v!=='ok')return;
  if(fs.length){const {error}=await sb.from('mural_figurinhas').delete().in('id',fs.map(f=>f.id));if(error){toast(error.message);return}fs.forEach(f=>figs.delete(f.slot_id))}return modify(n=>{n.pages=n.pages.filter(x=>x.id!==p.id)})}
 if(a==='album'){let col=d.color;const v=await ask(`<h2>Álbum</h2><label>Nome</label><input id="an" maxlength="60" value="${esc(cur.title)}"><label>Cor da capa</label><div class="seg" id="ac">${CCOL.map(c=>`<button type="button" class="swatch${c===col?' on':''}" data-v="${c}" style="background:${c}"></button>`).join('')}</div>`,[['cancel','Cancelar'],['ok','Salvar','primary']],()=>seg('ac',b=>{col=b.dataset.v;[...$('ac').children].forEach(x=>x.classList.toggle('on',x===b))}));if(v!=='ok')return;return modify(n=>{n.color=col},$('an').value.trim().slice(0,60)||cur.title)}
 if(a==='delalbum'){const v=await ask(`<h2>Excluir álbum?</h2><p style="margin-top:8px">“${esc(cur.title)} ${cur.year}” e todas as ${figs.size} figurinhas dele serão apagados para sempre.</p>`,[['cancel','Cancelar'],['ok','Excluir álbum','danger']]);if(v!=='ok')return;const {error}=await sb.from('mural_albuns').delete().eq('id',cur.id);if(error){toast(error.message);return}toast('Álbum excluído');loadShelf()}}
async function addPage(){let col=PCOL[cur.data.pages.length%PCOL.length];const v=await ask(`<h2>Nova página</h2><label>Área da vida</label><input id="pn" maxlength="80" placeholder="ex.: Viagens"><label>Metas (uma por linha)</label><textarea id="pm" rows="5" placeholder="Conhecer o Chile&#10;Fazer uma trilha"></textarea><label>Cor</label><div class="seg" id="pc">${PCOL.map(c=>`<button type="button" class="swatch${c===col?' on':''}" data-v="${c}" style="background:${c}"></button>`).join('')}</div>`,[['cancel','Cancelar'],['ok','Criar página','primary']],()=>{$('pn').focus();seg('pc',b=>{col=b.dataset.v;[...$('pc').children].forEach(x=>x.classList.toggle('on',x===b))})});
 if(v!=='ok')return;const name=$('pn').value.trim().slice(0,80)||'Nova página',metas=$('pm').value.split('\n').map(x=>x.trim().slice(0,120)).filter(Boolean).slice(0,60);await modify(n=>n.pages.push({id:uid(),name,color:col,slots:slotsOf(metas.length?metas:['Conquista 1','Conquista 2','Conquista 3'])}));go(cur.data.pages.length,1)}
async function editSlot(s){const v=await ask(`<h2>Espaço nº ${numOf(s.id)}</h2><label>Meta</label><input id="sn" maxlength="120" value="${esc(s.name)}">`,[['cancel','Cancelar'],['ok','Salvar','primary']],()=>$('sn').select());if(v!=='ok')return;const name=$('sn').value.trim().slice(0,120);if(!name||name===s.name)return;modify(n=>allSlots(n).find(x=>x.id===s.id).name=name)}

// ---------- Figurinhas
function pickImage(){return new Promise(res=>{const f=$('file');f.value='';f.onchange=()=>res(f.files[0]||null);f.click()})}
async function loadImg(src){const im=new Image();im.src=src;await im.decode();return im}
async function compress(file){const url=URL.createObjectURL(file);try{const im=await loadImg(url),k=Math.min(1,1200/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*k);cv.height=Math.round(im.naturalHeight*k);const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',.86)}finally{URL.revokeObjectURL(url)}}
async function makeThumb(src,px,py){const im=await loadImg(src),W=360,H=480,cv=document.createElement('canvas');cv.width=W;cv.height=H;const s=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;cv.getContext('2d').drawImage(im,(W-w)*px/100,(H-h)*py/100,w,h);return cv.toDataURL('image/jpeg',.82)}
async function fullSrc(f){const {data,error}=await sb.from('mural_figurinhas').select('src').eq('id',f.id).maybeSingle();if(error||!data||!IMG.test(data.src))throw Error('Não consegui carregar a figurinha.');return data.src}
async function stickFig(s){const f=figs.get(s.id),n=numOf(s.id);let src=null,ar=1,px=f?.px??50,py=f?.py??50;
 const frameSet=()=>{const fr=$('fr');if(!src){fr.classList.remove('has');fr.innerHTML='Toque para escolher<br>a imagem da conquista';return}fr.classList.add('has');fr.innerHTML=`<img src="${src}" alt="" style="object-position:${px}% ${py}%">`};
 const setup=async()=>{const fr=$('fr');frameSet();if(f){try{src=await fullSrc(f);const im=await loadImg(src);ar=im.naturalWidth/im.naturalHeight;frameSet()}catch(e){$('derr').textContent=e.message}}
  let dr=null;fr.onclick=async()=>{if(dr?.moved)return;const file=await pickImage();if(!file)return;fr.innerHTML='Preparando…';try{src=await compress(file);const im=await loadImg(src);ar=im.naturalWidth/im.naturalHeight;px=py=50;frameSet()}catch{$('derr').textContent='Não consegui abrir essa imagem.';frameSet()}};
  fr.onpointerdown=e=>{if(!src)return;dr={x:e.clientX,y:e.clientY,px,py,moved:false};fr.setPointerCapture(e.pointerId)};
  fr.onpointermove=e=>{if(!dr)return;const r=fr.getBoundingClientRect(),fa=r.width/r.height,dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(Math.hypot(dx,dy)>4)dr.moved=true;if(!dr.moved)return;
   if(ar>fa){const ov=r.height*ar-r.width;if(ov>0)px=Math.max(0,Math.min(100,dr.px-dx/ov*100))}else{const ov=r.width/ar-r.height;if(ov>0)py=Math.max(0,Math.min(100,dr.py-dy/ov*100))}fr.querySelector('img').style.objectPosition=`${px}% ${py}%`};
  fr.onpointerup=()=>setTimeout(()=>dr=null,0)};
 const v=await ask(`<h2>Figurinha nº ${n}</h2><label>Meta</label><input id="sn" maxlength="120" value="${esc(s.name)}"><button type="button" class="frame" id="fr" aria-label="Escolher imagem"></button><p class="muted" style="text-align:center;font-size:12px">Toque na moldura para ${f?'trocar a':'escolher a'} imagem · arraste para ajustar o enquadramento</p><label>Data da conquista</label><input id="sd" type="date" value="${f?.conquered_on||today()}"><label>Como foi (opcional)</label><textarea id="sno" rows="2" maxlength="500" placeholder="ex.: depois de 3 meses de treino!">${esc(f?.note||'')}</textarea><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="ssh" ${f?.shiny?'checked':''} style="width:20px;height:20px"> Figurinha brilhante ✦ <span class="muted" style="font-size:12px">(conquista especial)</span></label>`,
  [['cancel','Cancelar'],['ok',f?'Salvar':'Colar figurinha ✦','primary']],setup,()=>{if(!src){$('derr').textContent='Escolha a imagem da figurinha.';return false}if(!/^\d{4}-\d{2}-\d{2}$/.test($('sd').value)){$('derr').textContent='Escolha a data da conquista.';return false}return true});
 if(v!=='ok')return;const name=$('sn').value.trim().slice(0,120)||s.name,date=$('sd').value,note=$('sno').value.slice(0,500),shiny=$('ssh').checked;toast('Colando…',8000);
 try{const thumb=await makeThumb(src,px,py),row={user_id:user.id,album_id:cur.id,slot_id:s.id,thumb,src,px,py,conquered_on:date,note,shiny};
  const q=f?sb.from('mural_figurinhas').update({thumb,src,px,py,conquered_on:date,note,shiny}).eq('id',f.id):sb.from('mural_figurinhas').insert(row);const {data,error}=await q.select('id,slot_id,thumb,px,py,conquered_on,note,shiny,created_at').single();if(error)throw error;figs.set(s.id,data);
  if(name!==s.name)await modify(n=>allSlots(n).find(x=>x.id===s.id).name=name);
  justStuck=f?null:s.id;render();const p=pageOf(s.id);if(!f){const done=p&&filled(p)===p.slots.length;confetti(done?90:36);toast(done?`Página “${p.name}” completa! 🎉`:`Figurinha nº ${n} colada! ✦`,3000)}else toast('Figurinha atualizada ✓')}
 catch(e){toast('Não consegui salvar: '+(e.message||e),5000)}}
async function viewFig(s){const f=figs.get(s.id),n=numOf(s.id),p=pageOf(s.id);
 const v=await ask(`<div class="big${f.shiny?' shiny':''}" style="--pc:${p.color}"><div class="card"><img id="bigimg" src="${f.thumb}" alt="" style="object-position:${f.px}% ${f.py}%"><div class="lb"><span class="n">${n}</span><span class="t">${esc(s.name)}</span></div></div>${f.shiny?'<span class="star">✦</span>':''}</div><p class="muted" style="text-align:center">${esc(p.name)} · conquistada em ${fmtDate(f.conquered_on)}</p>${f.note?`<p style="text-align:center;font:500 22px/1.2 Caveat,cursive;margin-top:8px">“${esc(f.note)}”</p>`:''}`,
  [['cancel','Fechar'],['del','Descolar','danger'],['edit','Editar','primary']],async()=>{try{const src=await fullSrc(f);const im=$('bigimg');if(im)im.src=src}catch{}});
 if(v==='edit')return stickFig(s);
 if(v==='del'){const c=await ask(`<h2>Descolar a figurinha nº ${n}?</h2><p style="margin-top:8px">A imagem será apagada e o espaço “${esc(s.name)}” volta a ficar vazio.</p>`,[['cancel','Cancelar'],['ok','Descolar','danger']]);if(c!=='ok')return;const {error}=await sb.from('mural_figurinhas').delete().eq('id',f.id);if(error){toast(error.message);return}figs.delete(s.id);render();toast('Figurinha descolada')}}
function confetti(n){const cs=['#8b1e3f','#d8b46a','#c0485a','#f3dfb6','#6d5a8c','#3f6b52'];for(let i=0;i<n;i++){const c=document.createElement('i');c.className='confetti';c.style.left=Math.random()*100+'vw';c.style.background=cs[i%cs.length];c.style.animationDuration=1.6+Math.random()*1.6+'s';c.style.animationDelay=Math.random()*.4+'s';c.style.borderRadius=Math.random()<.4?'50%':'2px';document.body.appendChild(c);setTimeout(()=>c.remove(),3800)}}

// ---------- Diálogos
function seg(id,fn){$(id).onclick=e=>{const b=e.target.closest('[data-v]');if(b)fn(b)}}
function ask(html,btns,onopen,check){return new Promise(res=>{const d=$('dlg');$('dbody').innerHTML=html;$('derr').textContent='';
 $('dfoot').innerHTML=btns.map(([v,l,c])=>`<button type="${v==='cancel'?'button':'submit'}" value="${v}" class="${c||''}">${l}</button>`).join('');
 $('dfoot').querySelector('[value=cancel]')?.addEventListener('click',()=>d.close('cancel'));
 $('dform').onsubmit=e=>{const v=e.submitter?.value||'ok';if(v==='ok'&&check&&check()===false){e.preventDefault();return}};
 d.onclose=()=>{res(d.returnValue);setTimeout(()=>{if(!d.open)$('dbody').innerHTML=''},0)};d.returnValue='';d.showModal();if(onopen)onopen()})}

// ---------- Login
async function enter(u){user=u;$('login').hidden=true;await loadShelf()}
$('loginform').onsubmit=async e=>{e.preventDefault();$('loginmsg').textContent='Entrando…';try{const {data,error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error)throw error;$('loginmsg').textContent='';await enter(data.user)}catch(e){$('loginmsg').textContent=e.message}};
$('signup').onclick=async()=>{try{const {data,error}=await sb.auth.signUp({email:$('email').value,password:$('password').value,options:{emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(data.session)await enter(data.user);else $('loginmsg').textContent='Confira seu e-mail para confirmar a conta.'}catch(e){$('loginmsg').textContent=e.message}};
$('google').onclick=async()=>{try{const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)throw error}catch(e){$('loginmsg').textContent=e.message}};
$('logout').onclick=async()=>{const {error}=await sb.auth.signOut();if(error){toast(error.message);return}user=null;cur=null;$('shelfwrap').hidden=true;$('login').hidden=false;$('password').value=''};
(async()=>{if(!sb){$('loginmsg').textContent='Não foi possível carregar a biblioteca de login. Verifique a conexão.';return}try{const {data,error}=await sb.auth.getSession();if(error)throw error;if(data.session)await enter(data.session.user)}catch(e){$('loginmsg').textContent=e.message}})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
