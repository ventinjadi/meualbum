// ---------- Conquistas automáticas: lê os outros apps (mesmo Supabase) e gera pacotes
// Conta a partir de 1º de janeiro do ano do álbum. cur.data.awarded = [ids de cartas já entregues em pacote]
const AUTO_SRC={};
const ymd=x=>typeof x==='string'?x.slice(0,10):'';
const mins=(a,b)=>(new Date(b)-new Date(a))/6e4;
const tally=()=>new Map(),inc=(m,k,v=1)=>m.set(k,(m.get(k)||0)+v);
const countIf=(m,f)=>[...m.entries()].filter(([d,v])=>f(v,d)).length;
const bestStreak=dates=>{const ds=[...new Set(dates)].sort();let best=0,run=0,prevT=null;for(const d of ds){const t=Date.parse(d+'T12:00:00Z');run=prevT!==null&&Math.round((t-prevT)/864e5)===1?run+1:1;prevT=t;best=Math.max(best,run)}return best};
async function rows(table,cols){const {data,error}=await sb.from(table).select(cols);if(error){console.warn('auto',table,error.message);return[]}return data||[]}

async function loadSources(){const [pausa,gota,emo,wb,ciclo,pixel,seq,cult,ritmo,fich,mara,prosa,diva,ensaio,lume,discos,pauta,camarim,pipoca,menu,pulso,bolso]=await Promise.all([
  rows('pausa_entries','payload'),rows('gota_items','kind,payload'),rows('emotion_entries','date,family'),rows('daily_wellbeing','date,details'),rows('ciclos_diario','dia,registro'),rows('pixel_days','day,total'),
  rows('sequencia_daily','day,data'),rows('cultivo_data','data'),rows('ritmo_state','payload'),rows('fichario_state','data'),rows('maratona_items','payload'),rows('prosa_items','payload'),rows('diva_items','payload'),
  rows('ensaio_items','payload'),rows('lume_items','kind,payload'),rows('discos_albums','completed_at'),rows('pauta_state','data'),rows('camarim_entries','kind,data'),rows('pipoca_items','payload'),rows('menu_state','items:data->items,goals:data->goals,kcalRange:data->kcalRange,freeMeals:data->freeMeals'),rows('pulso_records','kind,data'),rows('bolso_state','boxes:data->boxes,tx:data->tx')]);
 return {pausa,gota,emo,wb,ciclo,pixel,seq,cult,ritmo,fich,mara,prosa,diva,ensaio,lume,discos,pauta,camarim,pipoca,menu,pulso,bolso}}

// valor de cada série (nome da série → número), só com dados de START em diante
function metrics(S,START,END){const ok=d=>d&&d>=START&&d<=END,V={};
 // sono (Pausa): duração da noite principal por data de acordar
 const night=tally();for(const r of S.pausa){const p=r.payload||{};if(p.type&&p.type!=='sleep')continue;if(p.nap||p.deleted||!p.start||!p.end)continue;const d=ymd(p.end);if(!ok(d))continue;const m=mins(p.start,p.end)-(+p.awake||0);if(m>0&&m>(night.get(d)||0))night.set(d,m)}
 V['Noites de sono ótimas']=countIf(night,m=>m>450);V['Noites com mais de 7h30']=countIf(night,m=>m>450);V['Noites com mais de 6h']=countIf(night,m=>m>360); // nada no álbum precisa ser seguido: conta as noites do ano
 // água (Gota)
 const agua=tally();for(const r of S.gota){if(r.kind!=='entry')continue;const p=r.payload||{};if(p.deleted||!ok(p.date))continue;inc(agua,p.date,+p.ml||0)}
 V['Dias com 2,5 L de água']=countIf(agua,v=>v>=2500);V['Dias com 3 L de água']=countIf(agua,v=>v>=3000);V['Dias com 4 L de água']=countIf(agua,v=>v>=4000);
 // emoções
 for(const f of ['alegria','medo','surpresa','tristeza','amor','raiva'])V['Dias de '+f]=new Set(S.emo.filter(r=>r.family===f&&ok(r.date)).map(r=>r.date)).size;
 // níveis (bem-estar diário)
 const lv=(key,n)=>S.wb.filter(r=>ok(r.date)&&+(r.details?.[key]?.daily)===n).length;
 for(let n=1;n<=5;n++){V['Dias com energia nível '+n]=lv('energyValues',n);V['Dias com disciplina nível '+n]=lv('disciplineValues',n);V['Dias com foco nível '+n]=lv('focusValues',n);V['Dias com estresse nível '+n]=lv('stressValues',n)}
 V['Dias com crise de ansiedade']=S.wb.filter(r=>ok(r.date)&&r.details?.anxiety?.occurred).length;V['Dias de brigas e conflitos']=S.wb.filter(r=>ok(r.date)&&r.details?.conflict?.occurred).length;
 // ciclo
 V['Menstruações do ano']=S.ciclo.filter(r=>ok(r.dia)&&r.registro?.start).length;
 V['Gravidez']=S.ciclo.filter(r=>ok(r.dia)&&r.registro?.gravidez).length; // registrada no Ciclos (dia da confirmação)
 // tempo de tela (Pixel, minutos por dia)
 const tela=tally();for(const r of S.pixel){if(!ok(r.day))continue;tela.set(r.day,Math.max(tela.get(r.day)||0,+r.total||0))}
 V['Dias com até 2h30 de tela']=countIf(tela,t=>t<=150);V['Dias com até 3h30 de tela']=countIf(tela,t=>t>150&&t<=210);V['Dias com até 4h30 de tela']=countIf(tela,t=>t>210&&t<=270);V['Dias com até 5h30 de tela']=countIf(tela,t=>t>270&&t<=330);V['Dias com mais de 5h30 de tela']=countIf(tela,t=>t>330); // mesmas faixas do Pixel
 // rotinas e casa (Sequência)
 const p90=x=>x&&x.total>0&&x.done/x.total>=.9;
 for(const [k,n] of [['manha','manhã'],['tarde','tarde'],['noite','noite']])V['Dias com 90% da rotina da '+n]=S.seq.filter(r=>ok(r.day)&&p90(r.data?.periods?.[k])).length;
 V['Dias de arrumar a casa']=S.seq.filter(r=>ok(r.day)&&p90(r.data?.house)).length;
 // fé (Cultivo)
 const log=S.cult[0]?.data?.dailyPrayerLog||{};V['Dias de oração']=Object.entries(log).filter(([d,a])=>ok(d)&&Array.isArray(a)&&a.length).length;
 // promessa cumprida (Cultivo): dias creditados + dias registrados depois chegam ao total da promessa
 V['Promessa cumprida']=(S.cult[0]?.data?.promises||[]).filter(p=>{const need=+p.days||0;if(!need)return false;const from=p.creditedAsOf||'';let n=+p.creditedDays||0,doneOn=null;const req=(p.prayerIds||[]).length;
  for(const d of Object.keys(p.log||{}).sort()){if(from&&d<=from)continue;const a=p.log[d];if(Array.isArray(a)&&a.length){n++;if(n>=need){doneOn=d;break}}}
  if(!doneOn&&n>=need)doneOn=from;return ok(doneOn)}).length;
 // movimento (Ritmo)
 const R=S.ritmo[0]?.payload||{},acts=[...(R.activities||[]),...(R.hevyHistory||[])].filter(a=>a&&ok(a.date||ymd(a.start)));
 const dayOf=a=>a.date||ymd(a.start),typed=t=>new Set(acts.filter(a=>a.type===t).map(dayOf)).size;
 V['Dias de musculação']=typed('Musculação');V['Dias de natação']=typed('Natação');V['Dias de alongamento']=typed('Alongamento');V['Dias de caminhada']=typed('Caminhada');
 const km=a=>+a.km||(+a.distance>0?+a.distance/1000:0);
 V['Km nadados no ano']=acts.filter(a=>a.type==='Natação').reduce((s,a)=>s+km(a),0);
 const cams=acts.filter(a=>a.type==='Caminhada').map(km);V['Caminhada de uma vez']=cams.length?Math.max(...cams):0;V['Km caminhados no ano']=cams.reduce((s,x)=>s+x,0);
 const steps=Object.entries(R.daily||{}).filter(([d])=>ok(d)).map(([,x])=>+x?.steps||0);
 // dia em movimento: bateu 6 mil passos, nadou ou malhou
 V['Dias em movimento']=new Set([...Object.entries(R.daily||{}).filter(([d,x])=>ok(d)&&(+x?.steps||0)>=6000).map(([d])=>d),...acts.filter(a=>a.type==='Natação'||a.type==='Musculação').map(dayOf)]).size;
 V['Dias com 6 mil passos']=steps.filter(s=>s>=6000).length;V['Dias com 8 mil passos']=steps.filter(s=>s>=8000).length;V['Passos somados no ano']=steps.reduce((s,x)=>s+x,0);
 // cargas (Ritmo/Hevy): maior carga numa série normal
 const CARGA={'Puxada alta':'Puxada Alta (Cabo)','Tríceps com corda':'Tríceps na Polia com Corda','Leg press 45º':'Leg Press 45º (Máquina)','Cadeira extensora':'Cadeira Extensora (Máquina)','Cadeira flexora':'Cadeira Flexora (Máquina)','Cadeira adutora':'Cadeira Adutora (Máquina)','Elevação lateral':'Elevação Lateral (Halter)','Rosca direta':'Rosca Direta (Halter)','Rosca martelo':'Rosca Martelo (Halter)','Elevação pélvica':'Elevação Pélvica (Máquina)','Leg press unilateral reto':'Leg Press Unilateral (Máquina)','Cadeira abdutora':'Cadeira Abdutora (Máquina)'};
 const maxKg={};for(const h of (R.hevyHistory||[]))if(ok(h.date||ymd(h.start)))for(const e of h.exercises||[])for(const st of e.sets||[])if(st.type!=='warmup'&&+st.kg>0)maxKg[e.name]=Math.max(maxKg[e.name]||0,+st.kg);
 for(const [alb,hv] of Object.entries(CARGA))V[alb]=maxKg[hv]||0;
 // déficit calórico (mesma conta do Pulso): TMB + atividade + efeito térmico − consumido no Menu; na meta definida no Pulso para cada dia (350 kcal se não houver meta)
 {const items=(S.menu?.[0]?.items)||[],bodies=(S.pulso||[]).filter(r=>r.kind==='body'&&r.data?.date).map(r=>r.data).sort((x,y)=>x.date.localeCompare(y.date)),days=new Map((S.pulso||[]).filter(r=>r.kind==='day'&&r.data?.date).map(r=>[r.data.date,r.data]));
  const num=v=>v===null||v===undefined||v===''||!isFinite(+v)?null:+v,ate=new Map(),goals=(S.pulso||[]).filter(r=>r.kind==='goal'&&r.data?.start&&+r.data.daily>0).map(r=>r.data).sort((x,y)=>y.start.localeCompare(x.start));
  for(const i of items){if(!ok(i.day)||!['done','extra'].includes(i.status)||!i.actual)continue;const f=i.actual;if(!(+f.qty>0&&+f.base>0)||num(f.n?.kcal)===null)continue;inc(ate,i.day,+f.n.kcal*+f.qty/+f.base)}
  let n=0;for(const [d,intake] of ate){const b=[...bodies].reverse().find(x=>x.date<=d),tmb=num(b?.tmb),c=days.get(d)||{};let active=c.mode==='manual'?num(c.active):num(R.daily?.[d]?.active);
   if(active===null&&num(c.other)!==null){const w=(R.activities||[]).filter(x=>x.date===d&&num(x.kcal)!==null);if(w.length)active=w.reduce((t,x)=>t+ +x.kcal,0)+ +c.other}
   const thermal=num(c.thermic)??Math.round(intake*.1);if(tmb===null||active===null)continue;const g=goals.find(x=>x.start<=d);if(tmb+active+thermal-intake>=(g?+g.daily:350))n++}
  V['Dias na meta de déficit calórico']=n}
 // dieta (Menu): dias já encerrados em que as calorias ficaram dentro da faixa da meta (com a margem da refeição livre)
 {const M=S.menu?.[0]||{},g=+(M.goals?.kcal),R0={below:150,above:150,freeBelow:150,freeAbove:600,...(M.kcalRange&&typeof M.kcalRange==='object'?M.kcalRange:{})},fm=M.freeMeals||{},kc=new Map(),hoje=today();
  if(g>0){for(const i of M.items||[]){if(!ok(i.day)||i.day>=hoje||!['done','extra'].includes(i.status))continue;const f=i.actual;if(!f||!f.qty||f.n?.kcal==null)continue;inc(kc,i.day,+f.n.kcal*+f.qty/+f.base)}
   V['Dias seguindo a dieta']=countIf(kc,(v,d)=>{const free=!!fm[d],lo=Math.max(0,g-(free?+R0.freeBelow:+R0.below)),hi=g+(free?+R0.freeAbove:+R0.above);return v>=lo&&v<=hi})}}
 // dinheiro guardado (Bolso): o que entrou a mais nas suas caixinhas no ano (depósitos − retiradas)
 {const B=S.bolso?.[0]||{},mine=new Set((B.boxes||[]).filter(b=>b.owner!=='third').map(b=>b.id));
  V['Dinheiro guardado']=(B.tx||[]).filter(t=>mine.has(t.box)&&ok(t.date)).reduce((s,t)=>s+(t.kind==='deposit'?+t.amount:t.kind==='withdraw'?-t.amount:0),0)/100}
 // estudo (Fichário, minutos)
 V['Horas de estudo no ano']=(S.fich[0]?.data?.sessions||[]).filter(s=>ok(s.date)).reduce((t,s)=>t+(+s.min||0),0)/60;
 // lazer
 V['Episódios de séries no ano']=S.mara.map(r=>r.payload||{}).filter(p=>p.kind==='plan'&&p.done===true&&!p.deleted&&ok(p.date)).reduce((t,p)=>t+(p.episodeKeys?.length||+p.count||0),0);
 V['Podcasts no ano']=S.prosa.filter(r=>r.payload?.kind==='episode'&&ok(ymd(r.payload?.watched))).length;
 V['Vídeos do YouTube no ano']=S.diva.filter(r=>ok(ymd(r.payload?.watched))).length;
 V['Textos longos no ano']=S.ensaio.filter(r=>ok(ymd(r.payload?.completed))).length;
 V['Páginas de livros no ano']=S.lume.filter(r=>r.kind==='reading'&&ok(r.payload?.date)).reduce((t,r)=>t+(+r.payload.pages||0),0);
 V['Álbuns novos no ano']=S.discos.filter(r=>ok(r.completed_at)).length;
 const posts=(S.pauta[0]?.data?.posts||[]).filter(p=>p.status==='publicado'&&ok(p.date)),ch=re=>posts.filter(p=>(p.channels||[]).some(c=>re.test(c))).length;
 V['Stories no ano']=ch(/stor/i);V['Posts no feed no ano']=ch(/feed|ig_post|^ig$/i);V['Postagens no X no ano']=ch(/^x$|twitter|^x_/i);V['Posts no LinkedIn no ano']=ch(/linkedin|^li$/i);
 V['Filmes no ano']=(S.pipoca||[]).filter(r=>ok(ymd(r.payload?.watchedDate))).length;
 V['Looks do dia no ano']=new Set(S.camarim.filter(r=>r.kind==='looks'&&ok(r.data?.date)).map(r=>r.data.date)).size;
 return V}

// gera os pacotes do que foi alcançado e ainda não foi entregue
async function autoRun(opts={}){if(!cur)return 0;const START=opts.start||`${cur.year}-01-01`,END=`${cur.year}-12-31`,hoje=today();if(hoje<START&&!opts.start)return 0;
 let S;try{S=await loadSources()}catch(e){console.warn('auto',e);return 0}const V=metrics(S,START,END);window.__autoV=V;
 const awarded=new Set(cur.data.awarded||[]),novos=[],marcar=[];
 for(const p of cur.data.pages)for(const g of p.groups||[]){if(!(g.name in V)||g.exp)continue;const v=V[g.name],list=p.slots.filter(s=>s.grp===g.id).sort((a,b)=>a.ms-b.ms);
  list.forEach((s,i)=>{if(s.ms>v+1e-9||awarded.has(s.id))return;marcar.push(s.id);const f=figs.get(s.id);if(f&&f.note!=='teste')return;
   novos.push({id:uid(),slots:list.slice(Math.max(0,i-3),i+1).map(x=>x.id),date:hoje,auto:true})})}
 if(!marcar.length)return 0;
 const ok=await modify(d=>{d.awarded=[...new Set([...(d.awarded||[]),...marcar])];if(novos.length)d.packs=[...(d.packs||[]),...novos]});
 return ok?novos.length:0}
window.autoRun=autoRun;
