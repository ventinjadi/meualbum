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
const PCOL=['#8b1e3f','#c0485a','#6d5a8c','#3f6b52','#b8743a','#2f4f7a','#a3576e','#5b4636','#4f6d8a'],CCOL=['#6b1a28','#1f2a4d','#2f3b33','#4b2c6b','#5b3a29','#a3576e'];
const MS_DEF=[7,15,30,45,60,90,120,150,180,240,300,365],UNITS=['dias','noites','vezes','semanas','meses'];
const FIGCOLS='id,slot_id,thumb,px,py,conquered_on,note,shiny,won,created_at';

let user=null,albums=[],cur=null,figs=new Map(),prev=new Map(),view=0,editing=false,busy=false,justStuck=null;

// ---------- Modelos
const slotsOf=names=>names.map(name=>({id:uid(),name}));
const series=(name,unit,ms=MS_DEF)=>{const g={id:uid(),name,unit};return{g,slots:ms.map(m=>({id:uid(),name:`${m} ${unit}`,grp:g.id,ms:m}))}};
function template(kind){if(kind==='branco')return{version:1,color:'#6b1a28',chapters:[],pages:[{id:uid(),name:'Minhas conquistas',color:'#8b1e3f',groups:[],slots:slotsOf(['Conquista 1','Conquista 2','Conquista 3','Conquista 4','Conquista 5','Conquista 6'])}]};
 const cu={id:uid(),name:'Cuidados',color:'#4f6d8a'},a=series('Noites de sono ótimas','noites'),b=series('Noites com mais de 6h','noites'),c=series('Noites com mais de 7h30','noites');
 return{version:1,color:'#6b1a28',chapters:[cu],pages:[
  {id:uid(),name:'Eu',color:'#8b1e3f',groups:[],slots:slotsOf(['Evoluir','Conquistar','Ser minha melhor versão','Construir a vida que eu quero'])},
  {id:uid(),name:'Corpo & Saúde',color:'#c0485a',groups:[],slots:slotsOf(['250 dias de movimento','Rotina saudável','Alimentação equilibrada','Hidratação em dia','Sono de qualidade','Autocuidado'])},
  {id:uid(),name:'Estudo',color:'#6d5a8c',groups:[],slots:slotsOf(['156 horas de estudo','Plano de estudos em dia','Estudar com foco','Aprofundar conteúdos','Organizar a rotina','Acompanhar a evolução'])},
  {id:uid(),name:'Dinheiro',color:'#3f6b52',groups:[],slots:slotsOf(['R$ 3 mil guardados','Aumentar minha renda','Construir minha reserva','Investir com constância','Organizar meus gastos','Mais liberdade financeira'])},
  {id:uid(),name:'Sono',color:'#4f6d8a',ch:cu.id,groups:[a.g,b.g,c.g],slots:[...a.slots,...b.slots,...c.slots]}]}}

// ---------- Validação (aceita álbuns antigos sem capítulos/séries)
const str=(v,n)=>typeof v==='string'&&v.length<=n;
function valid(d){if(!(d&&d.version===1&&HEX.test(d.color)&&Array.isArray(d.pages)&&d.pages.length<=80))return false;const ch=d.chapters??[];if(!Array.isArray(ch)||!ch.every(c=>c&&IDRE.test(c.id)&&str(c.name,80)&&HEX.test(c.color)))return false;
 return d.pages.every(p=>{const gs=p.groups??[];return p&&IDRE.test(p.id)&&str(p.name,80)&&HEX.test(p.color)&&(p.ch===undefined||ch.some(c=>c.id===p.ch))&&Array.isArray(gs)&&gs.every(g=>g&&IDRE.test(g.id)&&str(g.name,80)&&str(g.unit,20)&&(g.style===undefined||g.style==='carta')&&(g.cc===undefined||HEX.test(g.cc))&&(g.desc===undefined||str(g.desc,160)))&&Array.isArray(p.slots)&&p.slots.length<=120&&p.slots.every(s=>s&&IDRE.test(s.id)&&str(s.name,120)&&(s.grp===undefined||gs.some(g=>g.id===s.grp))&&(s.ms===undefined||Number.isInteger(s.ms)&&s.ms>0&&s.ms<=100000))})}
function norm(d){d.chapters=d.chapters||[];for(const p of d.pages)p.groups=p.groups||[];return d}
const validFig=f=>f&&IDRE.test(f.slot_id)&&JPG.test(f.thumb)&&/^\d{4}-\d{2}-\d{2}$/.test(f.conquered_on)&&typeof f.note==='string';

// ---------- Contas
const allSlots=d=>d.pages.flatMap(p=>p.slots);
const numOf=id=>allSlots(cur.data).findIndex(s=>s.id===id)+1;
const filled=p=>p.slots.filter(s=>figs.has(s.id)).length;
const slotById=id=>allSlots(cur.data).find(s=>s.id===id),pageOf=id=>cur.data.pages.find(p=>p.slots.some(s=>s.id===id));
const groupOf=s=>s.grp?pageOf(s.id).groups.find(g=>g.id===s.grp):null;
const artOf=s=>figs.get(s.id)||prev.get(s.id)||(s.grp&&prev.get(s.grp))||null;
const chOf=id=>cur.data.chapters.find(c=>c.id===id);

// ---------- Estante
async function loadShelf(){$('album').hidden=true;$('shelfwrap').hidden=false;cur=null;$('covers').innerHTML='<p class="muted">Carregando…</p>';
 const [a,f]=await Promise.all([sb.from('mural_albuns').select('id,title,year,data,updated_at').order('year',{ascending:false}),sb.from('mural_figurinhas').select('id,album_id,slot_id,won,created_at').order('created_at',{ascending:false})]);
 if(a.error||f.error){$('covers').innerHTML=`<p class="error">Erro ao carregar: ${esc((a.error||f.error).message)}</p>`;return}
 albums=(a.data||[]).filter(x=>valid(x.data)).map(x=>(norm(x.data),x));
 if(!a.data.length){await createAlbum(defaultYear(),'Álbum das Conquistas','metas',true);return}
 const peekIds=[];for(const al of albums){const ids=new Set(allSlots(al.data).map(s=>s.id)),mine=f.data.filter(x=>x.album_id===al.id&&x.won!==false&&ids.has(x.slot_id));al.count=mine.length;al.peek=mine.slice(0,3).map(x=>x.id);peekIds.push(...al.peek)}
 let thumbs={};if(peekIds.length){const {data}=await sb.from('mural_figurinhas').select('id,thumb').in('id',peekIds);for(const t of data||[])if(JPG.test(t.thumb))thumbs[t.id]=t.thumb}
 $('covers').innerHTML=albums.map(al=>{const tot=allSlots(al.data).length,pct=tot?Math.round(al.count/tot*100):0;return `<button type="button" class="cover" data-al="${esc(al.id)}" style="--cc:${al.data.color}"><small>Álbum de figurinhas</small><b>${esc(al.title)}</b><span class="yr">${al.year}</span><span class="peek">${al.peek.filter(i=>thumbs[i]).map((i,k)=>`<img src="${thumbs[i]}" alt="" style="transform:rotate(${[-8,2,9][k]}deg)">`).join('')}</span><span class="prog">${al.count} de ${tot} figurinhas</span><span class="pbar"><i style="width:${pct}%"></i></span></button>`}).join('')+`<button type="button" class="cover new" id="newal"><div><span>＋</span><br>Novo álbum</div></button>`}
$('covers').onclick=e=>{const b=e.target.closest('[data-al]');if(b)openAlbum(b.dataset.al);else if(e.target.closest('#newal'))newAlbum()};
const defaultYear=()=>{const d=new Date();return d.getMonth()>=9?d.getFullYear()+1:d.getFullYear()};
async function createAlbum(year,title,kind,open){const data=template(kind);const {data:row,error}=await sb.from('mural_albuns').insert({user_id:user.id,title,year,data,updated_at:new Date().toISOString()}).select('id').single();if(error){toast('Erro ao criar: '+error.message,5000);return}if(open)openAlbum(row.id);else loadShelf()}
async function newAlbum(){const v=await ask(`<h2>Novo álbum</h2><label>Nome</label><input id="nt" maxlength="60" value="Álbum das Conquistas"><label>Ano</label><input id="ny" type="number" min="2000" max="2100" value="${defaultYear()}"><label>Começar com</label><div class="seg" id="nk"><button type="button" data-v="metas" class="primary">Minhas áreas e metas</button><button type="button" data-v="branco">Uma página em branco</button></div>`,[['cancel','Cancelar'],['ok','Criar álbum','primary']],()=>{seg('nk',b=>{[...$('nk').children].forEach(x=>x.className=x===b?'primary':'')})});
 if(v!=='ok')return;const y=Math.min(2100,Math.max(2000,parseInt($('ny').value)||defaultYear()));await createAlbum(y,$('nt').value.trim().slice(0,60)||'Álbum das Conquistas',$('nk').querySelector('.primary')?.dataset.v||'metas',true)}

// ---------- Álbum
async function openAlbum(id){const [a,f]=await Promise.all([sb.from('mural_albuns').select('id,title,year,data,updated_at').eq('id',id).maybeSingle(),sb.from('mural_figurinhas').select(FIGCOLS).eq('album_id',id)]);
 if(a.error||f.error||!a.data){toast('Erro ao abrir: '+((a.error||f.error)?.message||'álbum não encontrado'),5000);return}if(!valid(a.data.data)){toast('Dados incompatíveis. Nada foi alterado.',5000);return}
 cur={id:a.data.id,title:a.data.title,year:a.data.year,data:norm(a.data.data),rev:a.data.updated_at};figs=new Map();prev=new Map();for(const x of(f.data||[]).filter(validFig))(x.won===false?prev:figs).set(x.slot_id,x);view=0;editing=false;
 $('shelfwrap').hidden=true;$('album').hidden=false;scrollTo(0,0);render()}
function entries(){const L=[{t:'sum'}];let last;for(const p of cur.data.pages){if(p.ch&&p.ch!==last)L.push({t:'ch',id:p.ch});last=p.ch;L.push({t:'pg',id:p.id})}return L}
function render(dir=0){const d=cur.data,tot=allSlots(d).length,n=allSlots(d).filter(s=>figs.has(s.id)).length,L=entries();
 $('atitle').textContent=cur.title+' '+cur.year;$('atot').textContent=`${n}/${tot}`;$('abar').style.width=(tot?n/tot*100:0)+'%';$('aedit').textContent=editing?'Pronto':'Editar';$('aedit').className=editing?'primary':'';
 if(view>=L.length)view=L.length-1;if(view<0)view=0;const two=WIDE();if(two&&view%2)view--;const on=i=>two?Math.floor(view/2)===Math.floor(i/2):view===i;
 $('tabs').innerHTML=L.map((e,i)=>{if(e.t==='sum')return `<button type="button" data-v="${i}" class="${on(i)?'on':''}">Sumário</button>`;if(e.t==='ch'){const c=chOf(e.id);return `<button type="button" data-v="${i}" class="${on(i)?'on':''} chap" style="--cc:${c.color}">📖 ${esc(c.name)}</button>`}const p=d.pages.find(x=>x.id===e.id);return `<button type="button" data-v="${i}" class="${on(i)?'on':''}">${esc(p.name)}<span class="n">${filled(p)}/${p.slots.length}</span></button>`}).join('');
 const show=two?[L[view],L[view+1]]:[L[view]];$('book').className='book'+(two?' two':'');
 $('book').innerHTML=show.map(e=>!e?`<div class="page" style="display:grid;place-items:center;color:var(--muted)">${editing?'<button type="button" data-a="addpage" class="primary">＋ Nova página</button>':'<span class="serif" style="font-size:22px;opacity:.5">fim do álbum</span>'}</div>`:e.t==='sum'?sumHTML():e.t==='ch'?chapHTML(chOf(e.id)):pageHTML(d.pages.find(x=>x.id===e.id))).join('');
 $('book').style.setProperty('--dir',dir*14+'px');$('prev').disabled=view===0;$('next').disabled=view+(two?2:1)>=L.length&&!editing;justStuck=null;
 $('tabs').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'center'});fillCards($('book'))}
const goPage=id=>entries().findIndex(e=>e.t==='pg'&&e.id===id);
function pageItem(p){const f=filled(p),t=p.slots.length;return `<button type="button" class="it" data-gop="${esc(p.id)}"><span class="dot" style="background:${p.color}"></span><span class="grow"><b>${esc(p.name)}</b> <span class="muted" style="font-size:12px">pág. ${cur.data.pages.indexOf(p)+1} · ${f}/${t}</span><div class="bar"><i style="width:${t?f/t*100:0}%;background:${p.color}"></i></div></span>${f===t&&t?'<span>🏅</span>':''}</button>`}
function sumHTML(){const d=cur.data,tot=allSlots(d).length,n=allSlots(d).filter(s=>figs.has(s.id)).length,recent=[...figs.values()].sort((a,b)=>b.conquered_on.localeCompare(a.conquered_on)||b.created_at.localeCompare(a.created_at)).slice(0,12),shiny=[...figs.values()].filter(f=>f.shiny).length;
 let list='',last;for(const p of d.pages){if(p.ch!==last&&p.ch){const c=chOf(p.ch);list+=`<p class="chh" style="color:${c.color}">📖 Capítulo ${esc(c.name)}</p>`}else if(p.ch!==last&&!p.ch&&last)list+='<p class="chh">Outras páginas</p>';last=p.ch;list+=pageItem(p)}
 return `<div class="page sum" style="--pc:${d.color}"><div class="ph"><div class="num">✦</div><div><h3>${esc(cur.title)}</h3><small>${cur.year} · ${n} de ${tot} figurinhas${shiny?` · ${shiny} brilhante${shiny>1?'s':''}`:''}</small></div>${n&&n===tot?'<span class="done">Álbum completo!</span>':''}</div>
 ${recent.length?`<h4>Últimas conquistas</h4><div class="recent">${recent.map(f=>`<button type="button" data-fig="${esc(f.slot_id)}"><img src="${f.thumb}" alt="">nº ${numOf(f.slot_id)} · ${new Date(f.conquered_on+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</button>`).join('')}</div>`:`<p class="muted" style="margin:4px 0 14px">Nenhuma figurinha colada ainda. Abra uma página e toque num espaço quando conquistar a meta.</p>`}
 <h4>Páginas</h4>${list}
 ${editing?`<div class="row" style="flex-wrap:wrap;margin-top:12px"><button type="button" data-a="addpage" class="primary">＋ Nova página</button><button type="button" data-a="album">Nome e capa do álbum</button><button type="button" data-a="delalbum" class="danger">Excluir álbum</button></div>`:''}</div>`}
function chapHTML(c){const ps=cur.data.pages.filter(p=>p.ch===c.id),t=ps.reduce((s,p)=>s+p.slots.length,0),f=ps.reduce((s,p)=>s+filled(p),0);
 return `<div class="page chap" style="--pc:${c.color}"><div class="chcover"><small>Capítulo</small><h3>${esc(c.name)}</h3><span>${f} de ${t} figurinhas</span><div class="cbar"><i style="width:${t?f/t*100:0}%"></i></div></div>${ps.map(pageItem).join('')}
 ${editing?`<div class="row" style="flex-wrap:wrap;margin-top:12px"><button type="button" data-a="addpage" data-ch="${esc(c.id)}" class="primary">＋ Página neste capítulo</button><button type="button" data-a="chedit" data-ch="${esc(c.id)}">Nome e cor</button><button type="button" data-a="chdel" data-ch="${esc(c.id)}" class="danger">Excluir capítulo</button></div>`:''}</div>`}
function pageHTML(p){const i=cur.data.pages.indexOf(p),f=filled(p),t=p.slots.length,c=p.ch&&chOf(p.ch);let body='',lastG=null;
 p.slots.forEach(s=>{if((s.grp||null)!==lastG){lastG=s.grp||null;if(s.grp){const g=p.groups.find(x=>x.id===s.grp),gs=p.slots.filter(x=>x.grp===g.id),gf=gs.filter(x=>figs.has(x.id)).length;body+=`<div class="grph"><div class="grow"><b>${esc(g.name)}</b><small>${gf} de ${gs.length} · ${esc(g.unit)}</small></div>${editing?`<button type="button" data-a="gedit" data-g="${esc(g.id)}" data-p="${esc(p.id)}">✎ Série e prévia</button>`:''}</div>`}else if(p.groups.length)body+='<div class="grph"><b>Outras metas</b></div>'}body+=slotHTML(s)});
 return `<div class="page" style="--pc:${p.color}" data-page="${esc(p.id)}"><div class="ph"><div class="num">${i+1}</div><div class="grow">${c?`<span class="phch">📖 ${esc(c.name)}</span>`:''}<h3>${esc(p.name)}</h3><small>${f} de ${t} figurinhas</small></div>${f===t&&t&&!editing?'<span class="done">Página completa!</span>':''}</div>
 <div class="slots">${body}${editing?`<button type="button" class="addslot" data-a="addslot" data-p="${esc(p.id)}">＋ Espaço<br><small class="muted" style="font-weight:400">meta ou série</small></button>`:''}</div>
 <div class="pgfoot"><span>pág. ${i+1}</span>${editing?`<span class="row" style="flex-wrap:wrap"><button type="button" data-a="pmove" data-d="-1" data-p="${esc(p.id)}">‹ mover</button><button type="button" data-a="pedit" data-p="${esc(p.id)}">Nome, cor e capítulo</button><button type="button" data-a="pmove" data-d="1" data-p="${esc(p.id)}">mover ›</button><button type="button" class="danger" data-a="pdel" data-p="${esc(p.id)}">Excluir página</button></span>`:`<span>${esc(cur.title)} ${cur.year}</span>`}</div></div>`}
const darker=(h,k=.35)=>{const n=parseInt(h.slice(1),16),f=x=>Math.round(x*(1-k));return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
function iconKind(s){const t=((groupOf(s)?.name||'')+' '+s.name+' '+(pageOf(s.id)?.name||'')).toLowerCase();return /sono|noite|dorm/.test(t)?'lua':/água|agua|hidrat/.test(t)?'gota':/estud|livro|ler|leitura|curso/.test(t)?'livro':/dinheiro|r\$|guard|invest|renda|reserva|gasto/.test(t)?'moeda':/movimento|treino|corr|força|academia|corpo|saúde|saude/.test(t)?'coracao':'brilho'}
const ICONS={lua:'<path d="M62 14 Q30 18 28 50 Q30 84 66 88 Q46 76 44 50 Q44 26 62 14Z" fill="#f6e3a8"/>',gota:'<path d="M50 12 Q74 44 74 60 Q74 84 50 84 Q26 84 26 60 Q26 44 50 12Z" fill="#bfe0f0"/>',livro:'<path d="M50 30 Q32 20 12 26 V78 Q32 72 50 82 Q68 72 88 78 V26 Q68 20 50 30Z" fill="#fbf3e2"/><path d="M50 30 V82" stroke="#0003" stroke-width="3"/>',moeda:'<circle cx="50" cy="50" r="32" fill="#f3d58e"/><circle cx="50" cy="50" r="24" fill="none" stroke="#c9a14f" stroke-width="3"/>',coracao:'<path d="M50 84 Q14 60 14 36 Q16 16 34 16 Q46 16 50 30 Q54 16 66 16 Q84 16 86 36 Q86 60 50 84Z" fill="#f6c4cb"/>',brilho:'<path d="M50 8 Q55 45 92 50 Q55 55 50 92 Q45 55 8 50 Q45 45 50 8Z" fill="#f6e3a8"/>'};
function starsSVG(seed){let h=0;for(const c of seed)h=(h*31+c.charCodeAt(0))|0;const R=()=>((h=Math.imul(h^h>>>15,2246822507)^Math.imul(h^h>>>13,3266489909))>>>0)/4294967296;let o='';for(let i=0;i<14;i++)o+=`<circle cx="${(R()*100).toFixed(1)}" cy="${(R()*100).toFixed(1)}" r="${(.4+R()*.9).toFixed(2)}" fill="#fff" opacity="${(.35+R()*.5).toFixed(2)}"/>`;return o}
function defArt(s){const p=pageOf(s.id),g=groupOf(s),k=iconKind(s);return `<div class="dart" style="--a:${p.color};--b:${darker(p.color)}"><svg class="st" viewBox="0 0 100 100" preserveAspectRatio="none">${starsSVG(s.id)}</svg><svg class="ic" viewBox="0 0 100 100">${ICONS[k]}</svg>${s.ms?`<b>${s.ms}</b><span>${esc(g.unit)}</span>`:`<em>${esc(s.name)}</em>`}</div>`}
async function defThumb(s){await document.fonts.load('400 120px "DM Serif Display"').catch(()=>{});await document.fonts.load('700 28px "DM Sans"').catch(()=>{});const p=pageOf(s.id),g=groupOf(s),W=360,H=480,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),gr=x.createLinearGradient(0,0,W*.6,H);gr.addColorStop(0,p.color);gr.addColorStop(1,darker(p.color));x.fillStyle=gr;x.fillRect(0,0,W,H);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" width="${W}" height="${H}">${starsSVG(s.id)}</svg><svg x="${W*.3}" y="${s.ms?H*.1:H*.16}" width="${W*.4}" height="${W*.4}" viewBox="0 0 100 100">${ICONS[iconKind(s)]}</svg></svg>`;const im=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));x.drawImage(im,0,0);
 x.fillStyle='#fff';x.textAlign='center';if(s.ms){x.font='400 150px "DM Serif Display", Georgia, serif';x.fillText(String(s.ms),W/2,H*.7);x.font='700 26px "DM Sans", sans-serif';x.fillText(g.unit.toUpperCase().split('').join(String.fromCharCode(8202)),W/2,H*.8)}
 else{x.font='400 40px "DM Serif Display", Georgia, serif';const words=s.name.split(/\s+/),lines=[];let l='';for(const w of words){const t=l?l+' '+w:w;if(x.measureText(t).width>W*.8&&l){lines.push(l);l=w}else l=t}lines.push(l);lines.slice(0,4).forEach((t,i)=>x.fillText(t,W/2,H*.66+i*46-(Math.min(lines.length,4)-1)*20))}
 return cv.toDataURL('image/jpeg',.85)}
function rot(id){let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))|0;return((h%5)-2)*.7}
function msBadge(s){if(!s.ms||isCarta(s))return '';const g=groupOf(s);return `<span class="msb"><b>${s.ms}</b>${esc(g?.unit||'')}</span>`}
function slotHTML(s){const n=numOf(s.id),f=figs.get(s.id),pv=!f&&artOf(s),label=s.grp?groupOf(s).name:s.name;let inner;
 if(isCarta(s)){const ci=cardInfo(s);inner=f?`<div class="fig carta ${ci.mode}${justStuck===s.id?' new':''}" style="--r:${rot(s.id)}deg"><div class="card"><img src="${f.thumb}" alt=""></div>${ci.mode==='normal'?'':'<span class="sheen"></span>'}</div>`:`<div class="fig carta lock ${ci.mode}"><div class="card"><img data-card="${esc(s.id)}" alt=""></div><span class="lk">🔒</span></div>`}
 else if(f)inner=`<div class="fig${f.shiny?' shiny':''}${justStuck===s.id?' new':''}" style="--r:${rot(s.id)}deg"><div class="card"><img src="${f.thumb}" alt="" loading="lazy">${msBadge(s)}<div class="lb"><span class="n">${n}</span><span class="t">${esc(label)}</span></div></div>${f.shiny?'<span class="star">✦</span>':''}</div>`;
 else if(pv)inner=`<div class="fig lock"><div class="card"><img src="${pv.thumb}" alt="" loading="lazy">${msBadge(s)}<span class="lk">🔒</span><div class="lb"><span class="n">${n}</span><span class="t">${esc(label)}</span></div></div></div>`;
 else inner=`<div class="fig lock"><div class="card">${defArt(s)}<span class="lk">🔒</span><div class="lb"><span class="n">${n}</span><span class="t">${esc(label)}</span></div></div></div>`;
 return `<div class="slotw"><button type="button" class="slot" data-slot="${esc(s.id)}" aria-label="Figurinha ${n}: ${esc(label)}${s.ms?' '+s.ms+' '+esc(groupOf(s).unit):''}${f?' (colada)':pv?' (prévia, a conquistar)':' (vazia)'}">${inner}</button>${editing?`<div class="etools"><button type="button" data-a="smove" data-d="-1" data-s="${esc(s.id)}" aria-label="Mover para trás">‹</button><button type="button" data-a="sedit" data-s="${esc(s.id)}" aria-label="Editar">✎</button><button type="button" data-a="sdel" data-s="${esc(s.id)}" aria-label="Excluir espaço">🗑</button><button type="button" data-a="smove" data-d="1" data-s="${esc(s.id)}" aria-label="Mover para frente">›</button></div>`:''}</div>`}
const go=(v,dir)=>{view=v;render(dir);scrollTo({top:0,behavior:'smooth'})};
$('tabs').onclick=e=>{const b=e.target.closest('[data-v]');if(b)go(+b.dataset.v,0)};
$('prev').onclick=()=>go(view-(WIDE()?2:1),-1);$('next').onclick=()=>{const L=entries();if(view+(WIDE()?2:1)>=L.length){if(editing)addPage();return}go(view+(WIDE()?2:1),1)};
$('sumbtn').onclick=()=>go(0,-1);$('aedit').onclick=()=>{editing=!editing;render()};
$('back').onclick=loadShelf;
let sw=null;$('book').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')sw={x:e.clientX,y:e.clientY}});$('book').addEventListener('pointerup',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;sw=null;if(Math.abs(dx)>70&&Math.abs(dy)<60){dx<0?$('next').click():(view>0&&$('prev').click())}});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>cur&&!$('album').hidden&&render(),150)});
$('book').onclick=e=>{const a=e.target.closest('[data-a]');if(a){action(a.dataset.a,a.dataset);return}
 const g=e.target.closest('[data-gop]');if(g){go(goPage(g.dataset.gop),1);return}const rf=e.target.closest('[data-fig]');if(rf){viewFig(slotById(rf.dataset.fig));return}
 const s=e.target.closest('[data-slot]');if(!s)return;const slot=slotById(s.dataset.slot);if(editing){editSlot(slot);return}figs.has(slot.id)?viewFig(slot):stickFig(slot)};

// ---------- Salvamento do álbum
async function persist(next,title=cur.title){if(busy)throw Error('Aguarde a operação anterior.');busy=true;try{const updated_at=new Date().toISOString();const {data,error}=await sb.from('mural_albuns').update({title,data:next,updated_at}).eq('id',cur.id).eq('updated_at',cur.rev).select('updated_at').maybeSingle();if(error)throw error;if(!data)throw Error('Os dados mudaram em outro aparelho. Recarregue antes de editar.');cur.data=next;cur.title=title;cur.rev=data.updated_at}finally{busy=false}}
async function modify(fn,title){const next=structuredClone(cur.data);fn(next);try{await persist(next,title);render();return true}catch(e){toast(e.message,5000);return false}}
async function delRows(ids){ids=ids.filter(Boolean);if(!ids.length)return true;const {error}=await sb.from('mural_figurinhas').delete().in('id',ids);if(error){toast(error.message,5000);return false}return true}

// ---------- Edição
const swatches=(id,list,col)=>`<div class="seg" id="${id}">${list.map(c=>`<button type="button" class="swatch${c===col?' on':''}" data-v="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`;
const pickSw=(id,set)=>seg(id,b=>{set(b.dataset.v);[...$(id).children].forEach(x=>x.classList.toggle('on',x===b))});
async function action(a,ds){const d=cur.data;
 if(a==='addpage')return addPage(ds.ch);
 if(a==='addslot')return addSlot(ds.p);
 if(a==='smove')return modify(n=>{const p=n.pages.find(p=>p.slots.some(s=>s.id===ds.s)),i=p.slots.findIndex(s=>s.id===ds.s),j=i+ +ds.d;if(j<0||j>=p.slots.length)return;[p.slots[i],p.slots[j]]=[p.slots[j],p.slots[i]]});
 if(a==='sedit')return editSlot(slotById(ds.s));
 if(a==='sdel'){const s=slotById(ds.s),f=figs.get(s.id)||prev.get(s.id);if(f){const v=await ask(`<h2>Excluir espaço?</h2><p style="margin-top:8px">O espaço nº ${numOf(s.id)} tem ${figs.has(s.id)?'uma figurinha colada':'uma prévia'}, que será apagada junto.</p>`,[['cancel','Cancelar'],['ok','Excluir','danger']]);if(v!=='ok')return;if(!await delRows([f.id]))return;figs.delete(s.id);prev.delete(s.id)}
  return modify(n=>{const p=n.pages.find(p=>p.slots.some(x=>x.id===s.id));p.slots=p.slots.filter(x=>x.id!==s.id);if(s.grp&&!p.slots.some(x=>x.grp===s.grp))p.groups=p.groups.filter(g=>g.id!==s.grp)})}
 if(a==='pmove')return modify(n=>{const i=n.pages.findIndex(p=>p.id===ds.p),j=i+ +ds.d;if(j<0||j>=n.pages.length)return;[n.pages[i],n.pages[j]]=[n.pages[j],n.pages[i]]}).then(()=>go(goPage(ds.p),0));
 if(a==='pedit')return editPage(d.pages.find(p=>p.id===ds.p));
 if(a==='pdel'){const p=d.pages.find(p=>p.id===ds.p),rows=[...p.slots.map(s=>figs.get(s.id)||prev.get(s.id)),...p.groups.map(g=>prev.get(g.id))].filter(Boolean),won=p.slots.filter(s=>figs.has(s.id)).length;
  const v=await ask(`<h2>Excluir “${esc(p.name)}”?</h2><p style="margin-top:8px">A página tem ${p.slots.length} espaço${p.slots.length===1?'':'s'}${won?` e ${won} figurinha${won>1?'s':''} colada${won>1?'s':''}`:''}. Tudo será apagado e isso não pode ser desfeito.</p>`,[['cancel','Cancelar'],['ok','Excluir','danger']]);if(v!=='ok')return;
  if(!await delRows(rows.map(r=>r.id)))return;for(const s of p.slots){figs.delete(s.id);prev.delete(s.id)}for(const g of p.groups)prev.delete(g.id);return modify(n=>{n.pages=n.pages.filter(x=>x.id!==p.id);n.chapters=n.chapters.filter(c=>n.pages.some(q=>q.ch===c.id))})}
 if(a==='gedit')return editGroup(d.pages.find(p=>p.id===ds.p),ds.g);
 if(a==='chedit'){const c=chOf(ds.ch);let col=c.color;const v=await ask(`<h2>Capítulo</h2><label>Nome</label><input id="cn" maxlength="80" value="${esc(c.name)}"><label>Cor</label>${swatches('cc',PCOL,col)}`,[['cancel','Cancelar'],['ok','Salvar','primary']],()=>pickSw('cc',x=>col=x));if(v!=='ok')return;const name=$('cn').value.trim().slice(0,80)||c.name;return modify(n=>{const q=n.chapters.find(x=>x.id===c.id);q.name=name;q.color=col})}
 if(a==='chdel'){const c=chOf(ds.ch);const v=await ask(`<h2>Excluir o capítulo “${esc(c.name)}”?</h2><p style="margin-top:8px">As páginas dele continuam no álbum, só deixam de estar agrupadas no capítulo.</p>`,[['cancel','Cancelar'],['ok','Excluir capítulo','danger']]);if(v!=='ok')return;return modify(n=>{for(const p of n.pages)if(p.ch===c.id)delete p.ch;n.chapters=n.chapters.filter(x=>x.id!==c.id)})}
 if(a==='album'){let col=d.color;const v=await ask(`<h2>Álbum</h2><label>Nome</label><input id="an" maxlength="60" value="${esc(cur.title)}"><label>Cor da capa</label>${swatches('ac',CCOL,col)}`,[['cancel','Cancelar'],['ok','Salvar','primary']],()=>pickSw('ac',x=>col=x));if(v!=='ok')return;return modify(n=>{n.color=col},$('an').value.trim().slice(0,60)||cur.title)}
 if(a==='delalbum'){const v=await ask(`<h2>Excluir álbum?</h2><p style="margin-top:8px">“${esc(cur.title)} ${cur.year}” e todas as ${figs.size} figurinhas dele serão apagados para sempre.</p>`,[['cancel','Cancelar'],['ok','Excluir álbum','danger']]);if(v!=='ok')return;const {error}=await sb.from('mural_albuns').delete().eq('id',cur.id);if(error){toast(error.message);return}toast('Álbum excluído');loadShelf()}}
const chSelect=(cur_)=>`<select id="pch"><option value="">Sem capítulo</option>${cur.data.chapters.map(c=>`<option value="${esc(c.id)}"${c.id===cur_?' selected':''}>${esc(c.name)}</option>`).join('')}<option value="__new">＋ Novo capítulo…</option></select><input id="pchn" maxlength="80" placeholder="Nome do novo capítulo (ex.: Cuidados)" hidden style="margin-top:6px">`;
const chSetup=()=>{$('pch').onchange=()=>{$('pchn').hidden=$('pch').value!=='__new';if(!$('pchn').hidden)$('pchn').focus()}};
function chApply(n,p){const v=$('pch').value;if(v==='__new'){const name=$('pchn').value.trim().slice(0,80);if(name){const c={id:uid(),name,color:p.color};n.chapters.push(c);p.ch=c.id}else delete p.ch}else if(v)p.ch=v;else delete p.ch;n.chapters=n.chapters.filter(c=>n.pages.some(q=>q.ch===c.id))}
async function addPage(ch){let col=PCOL[cur.data.pages.length%PCOL.length];const v=await ask(`<h2>Nova página</h2><label>Nome</label><input id="pn" maxlength="80" placeholder="ex.: Sono, Viagens"><label>Capítulo</label>${chSelect(ch)}<label>Metas únicas (uma por linha, opcional)</label><textarea id="pm" rows="4" placeholder="Conhecer o Chile&#10;Fazer uma trilha"></textarea><p class="muted" style="font-size:12px">Metas por frequência (com 7, 15, 30… dias) você cria depois, em “＋ Espaço”.</p><label>Cor</label>${swatches('pc',PCOL,col)}`,[['cancel','Cancelar'],['ok','Criar página','primary']],()=>{$('pn').focus();chSetup();pickSw('pc',x=>col=x)});
 if(v!=='ok')return;const id=uid(),name=$('pn').value.trim().slice(0,80)||'Nova página',metas=$('pm').value.split('\n').map(x=>x.trim().slice(0,120)).filter(Boolean).slice(0,60);
 if(await modify(n=>{const p={id,name,color:col,groups:[],slots:slotsOf(metas)};n.pages.push(p);chApply(n,p);if(p.ch){const all=n.pages.filter(x=>x.ch===p.ch&&x!==p);if(all.length){n.pages.pop();n.pages.splice(n.pages.indexOf(all[all.length-1])+1,0,p)}}}))go(goPage(id),1)}
async function editPage(p){let col=p.color;const v=await ask(`<h2>Página</h2><label>Nome</label><input id="pn" maxlength="80" value="${esc(p.name)}"><label>Capítulo</label>${chSelect(p.ch)}<label>Cor</label>${swatches('pc',PCOL,col)}`,[['cancel','Cancelar'],['ok','Salvar','primary']],()=>{chSetup();pickSw('pc',x=>col=x)});if(v!=='ok')return;const name=$('pn').value.trim().slice(0,80)||p.name;
 await modify(n=>{const q=n.pages.find(x=>x.id===p.id);q.name=name;q.color=col;chApply(n,q)});const i=goPage(p.id);if(i>=0)go(i,0)}
async function addSlot(pid){let mode='uma';const v=await ask(`<h2>Novo espaço</h2><div class="seg" id="sm"><button type="button" data-v="uma" class="primary">Meta única</button><button type="button" data-v="freq">Meta por frequência</button></div>
 <div id="m1"><label>Meta</label><input id="sn" maxlength="120" placeholder="ex.: Correr 5 km"></div>
 <div id="m2" hidden><label>Nome da série</label><input id="gn" maxlength="80" placeholder="ex.: Noites com mais de 6h"><label>Contar em</label><select id="gu">${UNITS.map(u=>`<option>${u}</option>`).join('')}</select><label>Figurinhas ao completar (separadas por vírgula)</label><input id="gm" value="${MS_DEF.join(', ')}"><p class="muted" style="font-size:12px">Cria uma figurinha para cada marco. Depois, em “✎ Série e prévia”, você coloca a imagem de todas de uma vez.</p></div>`,
  [['cancel','Cancelar'],['ok','Adicionar','primary']],()=>{$('sn').focus();seg('sm',b=>{mode=b.dataset.v;[...$('sm').children].forEach(x=>x.className=x===b?'primary':'');$('m1').hidden=mode!=='uma';$('m2').hidden=mode==='uma'})},
  ()=>{if(mode==='freq'){const ms=parseMs();if(!$('gn').value.trim()){$('derr').textContent='Dê um nome para a série.';return false}if(!ms.length){$('derr').textContent='Coloque pelo menos um número.';return false}}else if(!$('sn').value.trim()){$('derr').textContent='Escreva a meta.';return false}return true});
 if(v!=='ok')return;if(mode==='uma'){const name=$('sn').value.trim().slice(0,120);return modify(n=>n.pages.find(p=>p.id===pid).slots.push({id:uid(),name}))}
 const sr=series($('gn').value.trim().slice(0,80),$('gu').value,parseMs());return modify(n=>{const p=n.pages.find(p=>p.id===pid);p.groups.push(sr.g);p.slots.push(...sr.slots)})}
function parseMs(){return[...new Set(($('gm').value.match(/\d+/g)||[]).map(Number).filter(x=>x>0&&x<=100000))].sort((a,b)=>a-b).slice(0,60)}

// ---------- Imagens
function pickImage(){return new Promise(res=>{const f=$('file');f.value='';f.onchange=()=>res(f.files[0]||null);f.click()})}
async function loadImg(src){const im=new Image();im.src=src;await im.decode();return im}
async function compress(file){const url=URL.createObjectURL(file);try{const im=await loadImg(url),k=Math.min(1,1200/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*k);cv.height=Math.round(im.naturalHeight*k);const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',.86)}finally{URL.revokeObjectURL(url)}}
async function makeThumb(src,px,py){const im=await loadImg(src),W=360,H=480,cv=document.createElement('canvas');cv.width=W;cv.height=H;const s=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;cv.getContext('2d').drawImage(im,(W-w)*px/100,(H-h)*py/100,w,h);return cv.toDataURL('image/jpeg',.82)}
async function fullSrc(f){const {data,error}=await sb.from('mural_figurinhas').select('src').eq('id',f.id).maybeSingle();if(error||!data||!IMG.test(data.src))throw Error('Não consegui carregar a imagem.');return data.src}
// moldura para escolher e enquadrar imagem: st={src,ar,px,py,picked,moved}
function frameHTML(hint){return `<button type="button" class="frame" id="fr" aria-label="Escolher imagem"></button><p class="muted" style="text-align:center;font-size:12px">${hint}</p>`}
async function mountFrame(st,from,slot){const fr=$('fr'),draw=()=>{if(!fr.isConnected)return;if(!st.src){fr.classList.remove('has');fr.innerHTML=slot?defArt(slot)+'<span class="frhint">toque para usar uma imagem sua</span>':'Toque para escolher<br>a imagem';return}fr.classList.add('has');fr.innerHTML=`<img src="${st.src}" alt="" style="object-position:${st.px}% ${st.py}%">`};draw();
 if(from){fr.innerHTML='Carregando…';try{st.src=await fullSrc(from);st.px=from.px;st.py=from.py;const im=await loadImg(st.src);st.ar=im.naturalWidth/im.naturalHeight}catch(e){$('derr').textContent=e.message}draw()}
 let dr=null;fr.onclick=async()=>{if(dr?.moved)return;const file=await pickImage();if(!file)return;fr.innerHTML='Preparando…';try{st.src=await compress(file);const im=await loadImg(st.src);st.ar=im.naturalWidth/im.naturalHeight;st.px=st.py=50;st.picked=true}catch{$('derr').textContent='Não consegui abrir essa imagem.'}draw()};
 fr.onpointerdown=e=>{if(!st.src)return;dr={x:e.clientX,y:e.clientY,px:st.px,py:st.py,moved:false};fr.setPointerCapture(e.pointerId)};
 fr.onpointermove=e=>{if(!dr)return;const r=fr.getBoundingClientRect(),fa=r.width/r.height,dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(Math.hypot(dx,dy)>4)dr.moved=true;if(!dr.moved)return;st.moved=true;
  if(st.ar>fa){const ov=r.height*st.ar-r.width;if(ov>0)st.px=Math.max(0,Math.min(100,dr.px-dx/ov*100))}else{const ov=r.width/st.ar-r.height;if(ov>0)st.py=Math.max(0,Math.min(100,dr.py-dy/ov*100))}fr.querySelector('img').style.objectPosition=`${st.px}% ${st.py}%`};
 fr.onpointerup=()=>setTimeout(()=>dr=null,0)}
// grava/atualiza uma prévia (won=false) de um espaço ou de uma série
async function savePreview(key,st){const thumb=await makeThumb(st.src,st.px,st.py),old=prev.get(key),fields={thumb,px:st.px,py:st.py};if(st.picked||!old)fields.src=st.src;
 const q=old?sb.from('mural_figurinhas').update(fields).eq('id',old.id):sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:key,won:false,conquered_on:today(),note:'',shiny:false,...fields});
 const {data,error}=await q.select(FIGCOLS).single();if(error)throw error;prev.set(key,data)}

// ---------- Prévias e séries (modo edição)
async function editSlot(s){const won=figs.has(s.id),own=prev.get(s.id),st={src:null,ar:1,px:50,py:50};let rm=false;
 const v=await ask(`<h2>Espaço nº ${numOf(s.id)}</h2>${s.grp?`<p class="muted">Série “${esc(groupOf(s).name)}”</p><label>Marco</label><input id="sms" type="number" min="1" max="100000" value="${s.ms||''}">`:`<label>Meta</label><input id="sn" maxlength="120" value="${esc(s.name)}">`}
  ${won?'<p class="muted" style="margin-top:12px">Esta figurinha já foi conquistada. Para trocar a imagem, saia da edição e toque nela.</p>':`<label>Prévia da figurinha ${s.grp?'<span class="muted" style="font-weight:400">(só desta; sem ela, vale a da série)</span>':''}</label>${frameHTML('Aparece desbotada até você conquistar · arraste para enquadrar')}${own?'<button type="button" id="rmp" class="danger" style="display:block;margin:6px auto 0">Remover prévia</button>':''}`}`,
  [['cancel','Cancelar'],['ok','Salvar','primary']],()=>{if(!won){mountFrame(st,own,s);if($('rmp'))$('rmp').onclick=()=>{rm=true;st.src=null;$('fr').innerHTML='A prévia será removida';$('rmp').remove()}}});
 if(v!=='ok')return;const msv=s.grp?parseInt($('sms').value):0,nm=s.grp?'':$('sn').value.trim().slice(0,120);
 try{if(!won&&rm&&own){if(await delRows([own.id]))prev.delete(s.id)}else if(!won&&st.src&&(st.picked||st.moved||!own))await savePreview(s.id,st)}catch(e){toast('Não salvou a prévia: '+e.message,5000)}
 if(s.grp&&msv>0&&msv!==s.ms){await modify(n=>{const x=allSlots(n).find(x=>x.id===s.id);x.ms=msv;x.name=`${msv} ${groupOf(s).unit}`});return}
 if(!s.grp&&nm&&nm!==s.name){await modify(n=>allSlots(n).find(x=>x.id===s.id).name=nm);return}render()}
async function editGroup(p,gid){let gstyle=p.groups.find(x=>x.id===gid).style||'',gcc=p.groups.find(x=>x.id===gid).cc||'#c8333b';const g=p.groups.find(x=>x.id===gid),art=prev.get(gid),st={src:null,ar:1,px:50,py:50},gs=p.slots.filter(s=>s.grp===gid);
 const v=await ask(`<h2>Série</h2><p class="muted" style="font-size:13px">Sem imagem, a série usa a arte do álbum. Escolha uma imagem sua para todas as ${gs.length} figurinhas.</p><label>Nome</label><input id="gn" maxlength="80" value="${esc(g.name)}"><label>Contar em</label><select id="gu">${UNITS.map(u=>`<option${u===g.unit?' selected':''}>${u}</option>`).join('')}</select>
  <label>Estilo</label><div class="seg" id="gst"><button type="button" data-v="" class="${g.style?'':'primary'}">Figurinha</button><button type="button" data-v="carta" class="${g.style==='carta'?'primary':''}">Carta colecionável</button></div>
  <div id="gcarta" ${g.style==='carta'?'':'hidden'}><label>Cor da carta</label>${swatches('gcc',['#c8333b','#6b4fa8','#2f4f8f','#2f7a5b','#c0485a','#b8743a','#4b2c6b','#1f2a4d'],g.cc||'#c8333b')}<label>Texto da carta <span class="muted" style="font-weight:400">({n} vira o número)</span></label><input id="gdesc" maxlength="160" value="${esc(g.desc||CARD_DESC.replace('{u}',g.unit))}"><p class="muted" style="font-size:12px">A penúltima carta sai furta-cor e a última, toda dourada.</p></div>
  <label>Ilustração da série</label>${frameHTML('Vale para as '+gs.length+' figurinhas da série · arraste para enquadrar')}
  <label>Marcos</label><input id="gm" value="${gs.map(s=>s.ms).join(', ')}"><p class="muted" style="font-size:12px">Tire ou acrescente números para mudar as figurinhas da série.</p>
  <button type="button" id="gdel" class="danger" style="margin-top:14px">Excluir série inteira</button>`,
  [['cancel','Cancelar'],['ok','Salvar','primary']],()=>{mountFrame(st,art,gs[gs.length-1]);$('gdel').onclick=()=>$('dlg').close('del');seg('gst',b=>{gstyle=b.dataset.v;[...$('gst').children].forEach(x=>x.className=x===b?'primary':'');$('gcarta').hidden=gstyle!=='carta'});pickSw('gcc',x=>gcc=x)});
 if(v==='del'){const rows=[...gs.map(s=>figs.get(s.id)||prev.get(s.id)),art].filter(Boolean),won=gs.filter(s=>figs.has(s.id)).length;const c=await ask(`<h2>Excluir a série “${esc(g.name)}”?</h2><p style="margin-top:8px">${gs.length} espaços${won?` e ${won} figurinha${won>1?'s':''} colada${won>1?'s':''}`:''} serão apagados.</p>`,[['cancel','Cancelar'],['ok','Excluir','danger']]);if(c!=='ok')return;
  if(!await delRows(rows.map(r=>r.id)))return;for(const s of gs){figs.delete(s.id);prev.delete(s.id)}prev.delete(gid);return modify(n=>{const q=n.pages.find(x=>x.id===p.id);q.slots=q.slots.filter(s=>s.grp!==gid);q.groups=q.groups.filter(x=>x.id!==gid)})}
 if(v!=='ok')return;const name=$('gn').value.trim().slice(0,80)||g.name,unit=$('gu').value,want=parseMs(),gdesc=$('gdesc').value.trim().slice(0,160);
 try{if(st.src&&(st.picked||st.moved||!art))await savePreview(gid,st)}catch(e){toast('Não salvou a imagem: '+e.message,5000)}
 const have=gs.map(s=>s.ms),gone=gs.filter(s=>!want.includes(s.ms));if(gone.some(s=>figs.has(s.id)))toast('Não removi marcos que já têm figurinha colada.',4000);
 const drop=gone.filter(s=>!figs.has(s.id));if(drop.length){const r=drop.map(s=>prev.get(s.id)).filter(Boolean);if(!await delRows(r.map(x=>x.id)))return;drop.forEach(s=>prev.delete(s.id))}
 await modify(n=>{const q=n.pages.find(x=>x.id===p.id),G=q.groups.find(x=>x.id===gid);G.name=name;G.unit=unit;if(gstyle==='carta'){G.style='carta';G.cc=gcc;G.desc=gdesc||undefined;if(!G.desc)delete G.desc}else{delete G.style;delete G.cc;delete G.desc}const dropIds=new Set(drop.map(s=>s.id));q.slots=q.slots.filter(s=>!dropIds.has(s.id));
  for(const s of q.slots)if(s.grp===gid)s.name=`${s.ms} ${unit}`;const add=want.filter(m=>!have.includes(m)).map(m=>({id:uid(),name:`${m} ${unit}`,grp:gid,ms:m}));
  if(add.length){const at=q.slots.findIndex(s=>s.grp===gid),merged=[...q.slots.filter(s=>s.grp===gid),...add].sort((a,b)=>a.ms-b.ms),rest=q.slots.filter(s=>s.grp!==gid);q.slots=at<0?[...rest,...merged]:[...rest.slice(0,at),...merged,...rest.slice(at)]}})}

// ---------- Colar e ver figurinhas
async function stickFig(s){if(isCarta(s))return stickCard(s);const f=figs.get(s.id),own=prev.get(s.id),ga=s.grp&&prev.get(s.grp),src0=f||own||ga,n=numOf(s.id),g=groupOf(s),st={src:null,ar:1,px:50,py:50};
 const v=await ask(`<h2>Figurinha nº ${n}</h2>${g?`<p style="margin-top:4px"><b>${esc(g.name)} · ${s.ms} ${esc(g.unit)}</b></p>`:`<label>Meta</label><input id="sn" maxlength="120" value="${esc(s.name)}">`}${frameHTML(src0?'Esta é a sua figurinha · toque para trocar a imagem ou arraste para enquadrar':'Esta é a arte do álbum · se quiser, toque para usar uma imagem sua')}<label>Data da conquista</label><input id="sd" type="date" value="${f?.conquered_on||today()}"><label>Como foi (opcional)</label><textarea id="sno" rows="2" maxlength="500" placeholder="ex.: depois de 3 meses de treino!">${esc(f?.note||'')}</textarea><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="ssh" ${(f?f.shiny:s.ms>=180)?'checked':''} style="width:20px;height:20px"> Figurinha brilhante ✦ <span class="muted" style="font-size:12px">(conquista especial)</span></label>`,
  [['cancel','Cancelar'],['ok',f?'Salvar':'Colar figurinha ✦','primary']],()=>mountFrame(st,src0,s),()=>{if(!/^\d{4}-\d{2}-\d{2}$/.test($('sd').value)){$('derr').textContent='Escolha a data da conquista.';return false}return true});
 if(v!=='ok')return;const name=g?s.name:($('sn').value.trim().slice(0,120)||s.name),date=$('sd').value,note=$('sno').value.slice(0,500),shiny=$('ssh').checked;toast('Colando…',8000);
 try{const dflt=!st.src,thumb=dflt?await defThumb(s):(st.picked||st.moved||!src0)?await makeThumb(st.src,st.px,st.py):src0.thumb,fromGroup=!f&&!own&&ga&&!st.picked;
  const fields={thumb,px:st.px,py:st.py,conquered_on:date,note,shiny,won:true};if(dflt)fields.src=thumb;else if(st.picked||!src0)fields.src=st.src;else if(fromGroup)fields.src=thumb;
  const q=f?sb.from('mural_figurinhas').update(fields).eq('id',f.id):own?sb.from('mural_figurinhas').update(fields).eq('id',own.id):sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:s.id,...fields});
  const {data,error}=await q.select(FIGCOLS).single();if(error)throw error;figs.set(s.id,data);prev.delete(s.id);
  if(!g&&name!==s.name)await modify(n=>allSlots(n).find(x=>x.id===s.id).name=name);
  justStuck=f?null:s.id;render();const p=pageOf(s.id);if(!f){const done=p&&filled(p)===p.slots.length;confetti(done?90:36);toast(done?`Página “${p.name}” completa! 🎉`:`Figurinha nº ${n} colada! ✦`,3000)}else toast('Figurinha atualizada ✓')}
 catch(e){toast('Não consegui salvar: '+(e.message||e),5000)}}
async function stickCard(s){const f=figs.get(s.id),n=numOf(s.id),ci=cardInfo(s);
 const v=await ask(`<h2>Carta nº ${n}</h2><p style="margin-top:4px"><b>${esc(ci.g.name)} · ${s.ms} ${esc(ci.g.unit)}</b></p><div class="cardprev ${ci.mode}"><img id="cprev" alt="Carta"></div><label>Data da conquista</label><input id="sd" type="date" value="${f?.conquered_on||today()}"><label>Como foi (opcional)</label><textarea id="sno" rows="2" maxlength="500" placeholder="ex.: dormi cedo a semana toda!">${esc(f?.note||'')}</textarea>`,
  [['cancel','Cancelar'],['ok',f?'Salvar':'Colar carta ✦','primary']],async()=>{try{$('cprev').src=await cardURL(s,600)}catch{}},()=>/^\d{4}-\d{2}-\d{2}$/.test($('sd').value)||($('derr').textContent='Escolha a data da conquista.',false));
 if(v!=='ok')return;toast('Colando…',8000);
 try{const [thumb,src]=await Promise.all([cardURL(s,360),cardURL(s,600)]),fields={thumb,src,px:50,py:50,conquered_on:$('sd').value,note:$('sno').value.slice(0,500),shiny:ci.mode!=='normal',won:true};
  const q=f?sb.from('mural_figurinhas').update(fields).eq('id',f.id):sb.from('mural_figurinhas').insert({user_id:user.id,album_id:cur.id,slot_id:s.id,...fields});const {data,error}=await q.select(FIGCOLS).single();if(error)throw error;
  if(!f&&prev.get(s.id)){await delRows([prev.get(s.id).id])}prev.delete(s.id);figs.set(s.id,data);justStuck=f?null:s.id;render();if(!f){const p=pageOf(s.id),done=filled(p)===p.slots.length;confetti(ci.mode==='gold'?140:ci.mode==='holo'||done?90:40);toast(ci.mode==='gold'?'Carta LENDÁRIA dourada! 🏆':ci.mode==='holo'?'Carta furta-cor! ✨':`Carta nº ${n} colada! ✦`,3200)}else toast('Carta atualizada ✓')}
 catch(e){toast('Não consegui salvar: '+(e.message||e),5000)}}
async function viewFig(s){const f=figs.get(s.id),n=numOf(s.id),p=pageOf(s.id),g=groupOf(s);
 const v=await ask(`<div class="big${f.shiny?' shiny':''}" style="--pc:${p.color}"><div class="card"><img id="bigimg" src="${f.thumb}" alt="">${msBadge(s)}<div class="lb"><span class="n">${n}</span><span class="t">${esc(g?g.name:s.name)}</span></div></div>${f.shiny?'<span class="star">✦</span>':''}</div><p class="muted" style="text-align:center">${esc(p.name)}${g?` · ${s.ms} ${esc(g.unit)}`:''} · conquistada em ${fmtDate(f.conquered_on)}</p>${f.note?`<p style="text-align:center;font:500 22px/1.2 Caveat,cursive;margin-top:8px">“${esc(f.note)}”</p>`:''}`,
  [['cancel','Fechar'],['del','Descolar','danger'],['edit','Editar','primary']]);
 if(v==='edit')return stickFig(s);
 if(v==='del'){const keep=!(s.grp&&prev.has(s.grp));const c=await ask(`<h2>Descolar a figurinha nº ${n}?</h2><p style="margin-top:8px">O espaço volta a ficar ${keep?'com a imagem como prévia, desbotada,':'com a prévia da série'} até você conquistar de novo.</p>`,[['cancel','Cancelar'],['ok','Descolar','danger']]);if(c!=='ok')return;
  if(keep){const {data,error}=await sb.from('mural_figurinhas').update({won:false}).eq('id',f.id).select(FIGCOLS).single();if(error){toast(error.message);return}prev.set(s.id,data)}else if(!await delRows([f.id]))return;figs.delete(s.id);render();toast('Figurinha descolada')}}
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
