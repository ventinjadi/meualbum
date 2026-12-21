// ---------- Conquistas automáticas: lê os outros apps (mesmo Supabase) e gera pacotes
// Conta a partir de 1º de janeiro do ano do álbum. cur.data.awarded = [ids de cartas já entregues em pacote]
const AUTO_SRC={};
const ymd=x=>typeof x==='string'?x.slice(0,10):'';
const mins=(a,b)=>(new Date(b)-new Date(a))/6e4;
const tally=()=>new Map(),inc=(m,k,v=1)=>m.set(k,(m.get(k)||0)+v);
const countIf=(m,f)=>[...m.entries()].filter(([d,v])=>f(v,d)).length;
const bestStreak=dates=>{const ds=[...new Set(dates)].sort();let best=0,run=0,prevT=null;for(const d of ds){const t=Date.parse(d+'T12:00:00Z');run=prevT!==null&&Math.round((t-prevT)/864e5)===1?run+1:1;prevT=t;best=Math.max(best,run)}return best};
async function rows(table,cols){const {data,error}=await sb.from(table).select(cols);if(error){console.warn('auto',table,error.message);return[]}return data||[]}

async function loadSources(){const [pausa,gota,emo,wb,ciclo,pixel,seq,cult,ritmo,fich,mara,prosa,diva,ensaio,lume,discos,pauta,camarim]=await Promise.all([
  rows('pausa_entries','payload'),rows('gota_items','kind,payload'),rows('emotion_entries','date,family'),rows('daily_wellbeing','date,details'),rows('ciclos_diario','dia,registro'),rows('pixel_days','day,total'),
  rows('sequencia_daily','day,data'),rows('cultivo_data','data'),rows('ritmo_state','payload'),rows('fichario_state','data'),rows('maratona_items','payload'),rows('prosa_items','payload'),rows('diva_items','payload'),
  rows('ensaio_items','payload'),rows('lume_items','kind,payload'),rows('discos_albums','completed_at'),rows('pauta_state','data'),rows('camarim_entries','kind,data')]);
 return {pausa,gota,emo,wb,ciclo,pixel,seq,cult,ritmo,fich,mara,prosa,diva,ensaio,lume,discos,pauta,camarim}}

// valor de cada série (nome da série → número), só com dados de START em diante
function metrics(S,START,END){const ok=d=>d&&d>=START&&d<=END,V={};
 // sono (Pausa): duração da noite principal por data de acordar
 const night=tally();for(const r of S.pausa){const p=r.payload||{};if(p.type&&p.type!=='sleep')continue;if(p.nap||p.deleted||!p.start||!p.end)continue;const d=ymd(p.end);if(!ok(d))continue;const m=mins(p.start,p.end)-(+p.awake||0);if(m>0&&m>(night.get(d)||0))night.set(d,m)}
 V['Noites de sono ótimas']=countIf(night,m=>m>450);V['Noites com mais de 7h30']=countIf(night,m=>m>450);V['Noites com mais de 6h']=bestStreak([...night].filter(([,m])=>m>360).map(([d])=>d));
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
 // tempo de tela (Pixel, minutos por dia)
 const tela=tally();for(const r of S.pixel){if(!ok(r.day))continue;tela.set(r.day,Math.max(tela.get(r.day)||0,+r.total||0))}
 V['Dias com até 2h30 de tela']=countIf(tela,t=>t<=150);V['Dias com até 3h30 de tela']=countIf(tela,t=>t>150&&t<=210);V['Dias com até 4h30 de tela']=countIf(tela,t=>t>210&&t<=270);V['Dias com mais de 5h30 de tela']=countIf(tela,t=>t>330);
 // rotinas e casa (Sequência)
 const p90=x=>x&&x.total>0&&x.done/x.total>=.9;
 for(const [k,n] of [['manha','manhã'],['tarde','tarde'],['noite','noite']])V['Dias com 90% da rotina da '+n]=S.seq.filter(r=>ok(r.day)&&p90(r.data?.periods?.[k])).length;
 V['Dias de arrumar a casa']=S.seq.filter(r=>ok(r.day)&&p90(r.data?.house)).length;
 // fé (Cultivo)
 const log=S.cult[0]?.data?.dailyPrayerLog||{};V['Dias de oração']=Object.entries(log).filter(([d,a])=>ok(d)&&Array.isArray(a)&&a.length).length;
 // movimento (Ritmo)
 const R=S.ritmo[0]?.payload||{},acts=[...(R.activities||[]),...(R.hevyHistory||[])].filter(a=>a&&ok(a.date||ymd(a.start)));
 const dayOf=a=>a.date||ymd(a.start),typed=t=>new Set(acts.filter(a=>a.type===t).map(dayOf)).size;
 V['Dias em movimento']=new Set(acts.map(dayOf)).size;V['Dias de musculação']=typed('Musculação');V['Dias de natação']=typed('Natação');V['Dias de alongamento']=typed('Alongamento');V['Dias de caminhada']=typed('Caminhada');
 const km=a=>+a.km||(+a.distance>0?+a.distance/1000:0);
 V['Km nadados no ano']=acts.filter(a=>a.type==='Natação').reduce((s,a)=>s+km(a),0);
 const cams=acts.filter(a=>a.type==='Caminhada').map(km);V['Caminhada de uma vez']=cams.length?Math.max(...cams):0;V['Km caminhados no ano']=cams.reduce((s,x)=>s+x,0);
 const steps=Object.entries(R.daily||{}).filter(([d])=>ok(d)).map(([,x])=>+x?.steps||0);
 V['Dias com 6 mil passos']=steps.filter(s=>s>=6000).length;V['Dias com 8 mil passos']=steps.filter(s=>s>=8000).length;V['Passos somados no ano']=steps.reduce((s,x)=>s+x,0);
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
 V['Looks do dia no ano']=new Set(S.camarim.filter(r=>r.kind==='looks'&&ok(r.data?.date)).map(r=>r.data.date)).size;
 return V}

// gera os pacotes do que foi alcançado e ainda não foi entregue
async function autoRun(opts={}){if(!cur)return 0;const START=opts.start||`${cur.year}-01-01`,END=`${cur.year}-12-31`,hoje=today();if(hoje<START&&!opts.start)return 0;
 let S;try{S=await loadSources()}catch(e){console.warn('auto',e);return 0}const V=metrics(S,START,END);window.__autoV=V;
 const awarded=new Set(cur.data.awarded||[]),novos=[],marcar=[];
 for(const p of cur.data.pages)for(const g of p.groups||[]){if(!(g.name in V)||g.exp||g.special)continue;const v=V[g.name],list=p.slots.filter(s=>s.grp===g.id).sort((a,b)=>a.ms-b.ms);
  list.forEach((s,i)=>{if(s.ms>v+1e-9||awarded.has(s.id))return;marcar.push(s.id);const f=figs.get(s.id);if(f&&f.note!=='teste')return;
   novos.push({id:uid(),slots:list.slice(Math.max(0,i-3),i+1).map(x=>x.id),date:hoje,auto:true})})}
 if(!marcar.length)return 0;
 const ok=await modify(d=>{d.awarded=[...new Set([...(d.awarded||[]),...marcar])];if(novos.length)d.packs=[...(d.packs||[]),...novos]});
 return ok?novos.length:0}
window.autoRun=autoRun;
