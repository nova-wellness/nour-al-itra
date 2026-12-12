(function(){
'use strict';
const LIB = window.LIB || {};
const SCHOLARS = LIB.scholars || [];
const RECITERS = LIB.reciters || [];
const SHRINE = LIB.shrine || [];
let PCOUNT=0;
const dsec=d=>{const p=String(d||'').split(':').map(Number);return p.length===3?p[0]*3600+p[1]*60+p[2]:(p.length===2?p[0]*60+p[1]:0);};
const CONTACT_WA = '201008615980';
const CATS = {
  films:{title:'أفلام', sub:'أفلام سينمائية عن أهل البيت والأنبياء، مدبلجة للعربية'},
  series:{title:'مسلسلات', sub:'مسلسلات كاملة عن أهل البيت وسيرتهم'},
  kids:{title:'أطفال وقصص', sub:'قصص أهل البيت بالكرتون — من قنوات شيعية'},
  programs:{title:'برامج', sub:'برامج وحوارات من قناة فدك للإعلام'},
  mervat:{title:'د. ميرفت عمد', sub:'محاضرات في العقيدة والفلسفة — من منصة عليون'},
  researchers:{title:'باحثين ومحاضرين', sub:'باحثون ومحاضرون وليسوا مراجع دينية — المصدر باسم كل واحد'},
  scholars:{title:'علماء ومحاضرين', sub:'لكل عالم صفحته — محاضرات ومناظرات من قنواتهم الرسمية'},
  reciters:{title:'رواديد', sub:'لكل رادود صفحته — لطميات وقصائد من قناته'},
  najaf:{title:'محرم في النجف', sub:'مواكب وتغطيات ومجالس من النجف الأشرف'},
  marja:{title:'المرجعية', sub:'الموقع الرسمي لمكتب سماحة السيد السيستاني'},
  poems:{title:'قصائد ولطميات', sub:'من القنوات الرسمية للرواديد'},
  duas:{title:'أدعية وزيارات', sub:'أدعية وزيارات بصوت القراء'},
  quran:{title:'قرآن وتلاوات', sub:'تلاوات من المحافل القرآنية في العتبات المقدسة'},
  lectures:{title:'مجالس ومنبر', sub:'محاضرات ومجالس حسينية'},
  adhan:{title:'أذان المراقد', sub:'الأذان من العتبات المقدسة'},
  archive:{title:'بث سابق', sub:'أرشيف البث المباشر للقنوات الرسمية'},
  iran:{title:'رواديد إيران', sub:'لطميات ومدائح من أشهر مداحي إيران — من قنواتهم الرسمية'},
  docs:{title:'وثائقيات', sub:'أفلام وثائقية من العتبة العباسية المقدسة'}
};
const ORDER=['films','series','kids','programs','mervat','researchers','scholars','reciters','najaf','poems','iran','docs','duas','lectures','quran','adhan','archive','marja'];
const STORE={fav:'ni_favs',hist:'ni_hist',theme:'ni_theme',font:'ni_font',radius:'ni_rad'};

const $=(s,r)=>(r||document).querySelector(s);
const el=(tag,cls,html)=>{const e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e;};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const thumb=(id,q)=>`https://i.ytimg.com/vi/${id}/${q||'hqdefault.jpg'}`;
function load(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

/* ---------- index ---------- */
const IDX={}; const BYCAT={};
function addItem(it,cat,extra){
  if(!it||(!it.id&&!it.url)) return;
  if(!it.id) it.id='ext-'+cat+'-'+(Object.keys(IDX).length);
  IDX[it.id]=Object.assign({id:it.id,t:cleanTxt(it.t),ch:it.ch,d:it.d||'',url:it.url||'',cat:cat},extra||{});
  (BYCAT[cat]=BYCAT[cat]||[]).push(it.id);
}
const BIDI=/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
function cleanTxt(t){return String(t==null?'':t).replace(BIDI,'').replace(/\s+/g,' ').trim();}
const CATKEYS=['films','kids','programs','mervat','researchers','poems','iran','docs','duas','lectures','quran','archive','adhan','new','marja'];
CATKEYS.forEach(c=>{
  if(!Array.isArray(LIB[c])) return;
  LIB[c]=LIB[c].filter(it=>it&&(it.url||cleanTxt(it.t)));
  LIB[c].forEach(it=>{ it.t=cleanTxt(it.t); });
});
(LIB.series||[]).forEach(s=>{ (s.eps||[]).forEach(e=>{e.t=cleanTxt(e.t);}); s.eps=(s.eps||[]).filter(e=>e.t); });
['films','series','kids','programs','mervat','researchers','poems','iran','docs','duas','lectures','quran','archive','adhan','new','marja'].forEach(c=>(LIB[c]||[]).forEach(it=>addItem(it,c)));
(LIB.shrine||[]).forEach(it=>addItem(it,'shrine'));
(LIB.alawi||[]).forEach(it=>addItem(it,'alawi'));
(LIB.abbas||[]).forEach(it=>addItem(it,'abbas'));

/* ---------- promo filter ----------
   Some channels mix fundraising and campaign uploads into their catalogue.
   A charity ad in the middle of the latmiyas reads as clutter, so those
   items are dropped from the poetry rails. The list is deliberately narrow:
   campaign and donation language only, never a subject. Anything ambiguous
   stays in. */
const PROMO_WORDS=[
 'ramadan relief','zahra trust','fundrais','fund-rais','donat','donation','gofundme','patreon','paypal',
 'تبرع','تبرّع','تبرعات','تبرعكم','صدقاتكم','حملة تبرع','حملة خيرية','كفالة يتيم','كفالة الأيتام','sadaqah','charity','your donations','donations arrived',
 'اشترك في القناة','اشتركوا في القناة','تابعونا','تابعونا على','للتواصل','واتساب','whatsapp','تلجرام','تيليجرام','telegram',
 'رابط التبرع','رابط الحملة','حملة إغاثة','اغاثة','إغاثة'
];
function isPromo(t){
  const x=String(t||'').toLowerCase();
  return PROMO_WORDS.some(function(w){ return x.indexOf(w.toLowerCase())>=0; });
}
let PROMO_DROPPED=0;
['poems','iran'].forEach(function(k){
  if(!Array.isArray(LIB[k])) return;
  const before=LIB[k].length;
  LIB[k]=LIB[k].filter(function(it){ return !isPromo(it&&it.t); });
  PROMO_DROPPED+=before-LIB[k].length;
});

/* ---------- ordering: newest first, everywhere ----------
   YouTube ids are assigned in upload order, so the id is a monotonic
   recency key for every item we carry. Items without a usable id
   (external links) sort last, in their original order. */
function idRank(id){
  if(!id||id.length<11) return -1;
  let n=0;
  for(let i=0;i<11;i++){
    const c=id.charCodeAt(i);
    let v;
    if(c>=65&&c<=90) v=c-65;
    else if(c>=97&&c<=122) v=c-97+26;
    else if(c>=48&&c<=57) v=c-48+52;
    else if(c===45) v=62;
    else if(c===95) v=63;
    else return -1;
    n=n*64+v;
  }
  return n;
}
function byNewest(a,b){
  const va=idRank(a&&a.id), vb=idRank(b&&b.id);
  if(va<0&&vb<0) return 0;
  if(va<0) return 1;
  if(vb<0) return -1;
  return vb-va;
}
['films','kids','programs','mervat','researchers','poems','iran','docs','duas','lectures','quran','archive','adhan','new','najaf','salman','maghribi','laami','shrine'].forEach(k=>{
  if(Array.isArray(LIB[k])) LIB[k].sort(byNewest);
});
(LIB.series||[]).forEach(s=>{ s._r=Math.max(0,...(s.eps||[]).map(e=>idRank(e.id))); });
(LIB.series||[]).sort((a,b)=>(b._r||0)-(a._r||0));
SCHOLARS.forEach(sch=>(LIB[sch.key]||[]).forEach(it=>addItem(it,'scholar-'+sch.key,{scholar:sch.key})));
(LIB.series||[]).forEach(s=>(s.eps||[]).forEach(e=>addItem({id:e.id,t:e.t,ch:s.ch,d:e.d},'series',{seriesId:s.id,n:e.n})));
const TOTAL=Object.keys(IDX).length;
const SERIES=LIB.series||[];
const LIVE=LIB.live||[];
const countOf=c=>c==='series'?SERIES.length:((LIB[c]||[]).length);

/* ---------- card ---------- */
function card(id,opts){
  const it=IDX[id]; if(!it) return el('div');
  opts=opts||{};
  const a=el('article','card'); a.dataset.id=id;
  let badge='';
  if(it.cat==='series') badge=`<span class="badge series">مسلسل · ح ${it.n}</span>`;
  else if(it.cat==='archive') badge=`<span class="badge">بث سابق</span>`;
  else if(opts.badge) badge=`<span class="badge">${esc(opts.badge)}</span>`;
  if(it.url){
    a.innerHTML=`<div class="thumb" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(140deg,#1b2030,#0c0f16);color:#e8c37a;font-size:13px;text-align:center;padding:12px;line-height:1.5">${esc(it.ch||'')}</div>
      <h3>${esc(it.t)}</h3><p>${esc(it.ch||'')}</p>`;
    a.addEventListener('click',()=>window.open(it.url,'_blank','noopener'));
    return a;
  }
  a.innerHTML=`<div class="thumb"><img loading="lazy" src="${thumb(id)}" alt="${esc(it.t)}">${it.d?`<span class="dur">${esc(it.d)}</span>`:''}${badge}</div>
    <h3>${esc(it.t)}</h3><p>${esc(it.ch||'')}</p>`;
  const im=a.querySelector('.thumb img');
  if(im){
    im.onerror=function(){
      this.style.display='none';
      const th=this.parentNode;
      if(th && !th.querySelector('.pfall')){
        const f=document.createElement('div'); f.className='pfall';
        f.textContent=(it.t||' ').trim().charAt(0);
        th.appendChild(f);
      }
    };
  }
  a.addEventListener('click',()=>play(id));
  return a;
}
function seriesCard(s){
  const a=el('article','card');
  a.innerHTML=`<div class="thumb"><img loading="lazy" src="${thumb(s.cover)}" alt="${esc(s.name)}"><span class="badge series">مسلسل</span></div>
    <h3>${esc(s.name)}</h3><p>${s.eps.length} حلقة · ${esc(s.ch||'')}</p>`;
  a.addEventListener('click',()=>{location.hash='#/series/'+s.id;});
  return a;
}
function sinceText(ts){
  if(!ts) return '';
  const diff=Math.max(0,Date.now()/1000-ts);
  const d=Math.floor(diff/86400);
  if(d<1) return 'اليوم';
  if(d===1) return 'منذ يوم';
  if(d<11) return 'منذ '+d+' أيام';
  if(d<30) return 'منذ '+Math.round(d/7)+' أسابيع';
  if(d<365) return 'منذ '+Math.round(d/30)+' شهر';
  return 'منذ '+Math.round(d/365)+' سنة';
}
function posterEl(id,title,badge,dur,onClick){
  const a=el('div','poster');
  const eager=PCOUNT<8; PCOUNT++;
  a.innerHTML=`<img loading="${eager?'eager':'lazy'}" alt="" src="${thumb(id,'mqdefault.jpg')}"><div class="pv"></div>
    <span class="pb${badge==='مسلسل'?' ser':''}">${esc(badge)}</span>${dur?`<span class="pm">${esc(dur)}</span>`:''}
    <div class="pl"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></div>
    <div class="pt">${esc(title)}</div>`;
  (function(){
    const it=IDX[id]||{};
    const bits=[];
    const st=sinceText(it.ts); if(st) bits.push('<b>'+esc(st)+'</b>');
    if(it.ch) bits.push(esc(it.ch.length>26?it.ch.slice(0,26)+'…':it.ch));
    if(bits.length){ const m=document.createElement('div'); m.className='pmt'; m.innerHTML=bits.join(' · '); a.appendChild(m); }
  })();
  const img=a.querySelector('img');
  const chain=['maxresdefault','hqdefault','mqdefault']; let ci=0;
  img.onerror=function(){
    ci++;
    if(ci<chain.length){ this.src=thumb(id,chain[ci]); return; }
    this.style.display='none';
    if(!a.querySelector('.pfall')){
      const f=document.createElement('div'); f.className='pfall';
      f.textContent=(title||' ').trim().charAt(0);
      a.insertBefore(f,a.firstChild);
    }
  };
  const hi=new Image();
  hi.onload=function(){ if(hi.naturalWidth>=640 && img.src!==hi.src){ img.src=hi.src; } };
  hi.src=thumb(id,'maxresdefault.jpg');
  a.onclick=onClick;
  return a;
}
function posterFilm(it){ return posterEl(it.id, it.t, 'فيلم', it.d||'', ()=>play(it.id)); }
function posterTalk(it){ return posterEl(it.id, it.t, 'محاضرة', it.d||'', ()=>play(it.id)); }
function posterPoem(it){ return posterEl(it.id, it.t, 'قصيدة', it.d||'', ()=>play(it.id)); }
function pickHero(list,prefer){
  const dsec2=x=>{const p=(x.d||'0:00').split(':').map(Number);return p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+(p[1]||0);};
  const pool=prefer?list.filter(x=>prefer.test(x.t||'')):[];
  const src=pool.length?pool:list;
  return src.slice().sort((a,b)=>dsec2(b)-dsec2(a))[0];
}
function spotlightEl(item,opts){
  opts=opts||{};
  const sp=el('section','spot');
  const id=item.id||'';
  const title=item.t||item.name||'';
  const tags=(opts.tags||[]).filter(Boolean).map(t=>typeof t==='string'
    ? `<span class="tag">${esc(t)}</span>`
    : `<span class="tag${t.cls?' '+t.cls:''}">${esc(t.t)}</span>`).join('');
  sp.innerHTML=`<div class="pfall">${esc(title.trim().charAt(0))}</div>
    <img alt="" src="${thumb(id,'mqdefault.jpg')}"><div class="sv"></div>
    <div class="sb"><div class="sk">${esc(opts.kick||'')}</div><h2>${esc(title)}</h2>
    <div class="tags">${tags}</div><button class="play" type="button">شاهد الآن</button></div>`;
  const img=sp.querySelector('img');
  const chain=['hqdefault','mqdefault']; let ci=0;
  img.onerror=function(){
    ci++;
    if(ci<chain.length){ this.src=thumb(id,chain[ci]); return; }
    this.style.display='none';
  };
  const hi=new Image();
  hi.onload=function(){ if(hi.naturalWidth>=480 && img.style.display!=='none'){ img.src=hi.src; } };
  hi.src=thumb(id,'maxresdefault.jpg');
  sp.querySelector('.play').onclick=()=>play(id);
  return sp;
}
function posterSeries(s){ return posterEl(s.cover||(s.eps[0]&&s.eps[0].id), s.name, 'مسلسل', s.eps.length+' حلقة', ()=>{location.hash='#/series/'+s.id;}); }
function scholarCard(sch){
  const list=LIB[sch.key]||[];
  const cover=list[0]?list[0].id:'';
  return posterEl(cover, sch.name, 'عالم', list.length+' مادة', ()=>{location.hash='#/scholar/'+sch.key;});
}
function pagedGrid(list,make){
  const g=el('div','pgrid'); app.appendChild(g);
  const more=el('button','btn ghost morebtn','تحميل المزيد'); more.type='button';
  app.appendChild(more);
  let shown=0;
  function chunk(){
    const next=list.slice(shown,shown+30);
    next.forEach(x=>g.appendChild(make(x)));
    shown+=next.length;
    more.style.display=shown<list.length?'block':'none';
  }
  more.onclick=chunk; chunk();
  return g;
}
function othersRail(title,href,cards){
  if(!cards.length) return;
  const s=el('section','section'); s.appendChild(sectionHead(title,href)); s.appendChild(rail(cards)); app.appendChild(s);
}
function viewScholar(key){
  const sch=SCHOLARS.find(x=>x.key===key); clear();
  if(!sch){ location.hash='#/cat/scholars'; return; }
  const list=LIB[key]||[];
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>${esc(sch.name)}</h1><p>${esc(sch.sub||'')} · ${list.length} مادة · الأحدث أولاً</p>`}));
  if(list[0]){
    const s0=list[0];
    app.appendChild(spotlightEl(s0,{kick:'أحدث مادة',tags:[s0.d,s0.ch||sch.ch]}));
  }
  pagedGrid(list,posterTalk);
  othersRail('بقية العلماء','#/cat/scholars',SCHOLARS.filter(x=>x.key!==key).map(scholarCard));
}

function rail(items){const r=el('div','rail'); items.forEach(x=>r.appendChild(x)); return r;}
function sectionHead(title,moreHref){const d=el('div','section-head'); d.innerHTML=`<h2><span></span>${esc(title)}</h2>`+(moreHref?`<a href="${moreHref}">الكل</a>`:''); return d;}

/* ---------- views ---------- */
const app=$('#app');
function clear(){app.innerHTML='';PCOUNT=0;}

function installCard(){
  const wrap=el('div','ib-wrap');
  const d=el('div','installbar'); d.id='installbar';
  d.innerHTML=`<img class="ib-icon" src="icon-192.png" alt="">
    <div class="ib-txt"><b>ثبّت «نور العترة» على موبايلك</b><span>يفتح في ثانية، بدون متصفح ولا إعلانات</span></div>
    <button class="btn gold ib-btn" id="ib-install" type="button">تثبيت</button>`;
  const apk=el('div','ib-apk');
  apk.innerHTML=`<a href="apk/NourAlItra-2.0.apk" download>تحميل ملف APK للأندرويد</a><span>·</span><a href="#/about">طريقة التثبيت</a>`;
  wrap.appendChild(d); wrap.appendChild(apk);
  setTimeout(()=>{const b=$('#ib-install'); if(b) b.onclick=doInstall;},0);
  return wrap;
}

function viewHome(){
  clear();
  const welcome=el('div','welcome');
  welcome.textContent='دكتور نون ترحب بكم';
  app.appendChild(welcome);
  if(!isStandalone()) app.appendChild(installCard());
  if(LIVE.length){
    const s=el('section','section');
    s.appendChild(sectionHead('بث مباشر','#/live'));
    const r=el('div','liverail');
    LIVE.slice(0,6).forEach(c=>{
      const b=el('button','livecard'); b.type='button';
      b.innerHTML=`<span class="dot ${c.live?'on':''}"></span><b>${esc(c.name)}</b><span>${c.live?'مباشر الآن':'بث القناة'}</span>`;
      b.onclick=()=>openLive(c);
      r.appendChild(b);
    });
    s.appendChild(r); app.appendChild(s);
  }
  const fresh=(LIB.new||[]).filter(x=>IDX[x.id]).slice(0,14);
  if(fresh.length){
    const s=el('section','section');
    s.appendChild(sectionHead('جديد على نور العترة','#/cat/poems'));
    s.appendChild(rail(fresh.map(x=>card(x.id,{badge:'جديد'}))));
    app.appendChild(s);
  }
  const feat=[];
  ['zqZ4X_SiccU','U_FESEIBa1Q','QS0TECOFgFE','xNjUpwMgRM8','VfQU2eIHtKI','KiiuIZtylCA'].forEach(id=>{if(IDX[id])feat.push(id);});
  SERIES.slice(0,4).forEach(s=>{if(s.cover)feat.push(s.cover);});
  const hero=el('section','hero');
  hero.innerHTML=`<img class="hero-img" id="hero-img" alt=""><div class="hero-body">
      <div class="hero-tags" id="hero-tags"></div>
      <h1 id="hero-title"></h1><p id="hero-sub"></p>
      <div class="hero-actions"><button class="btn gold" id="hero-play" type="button">
        <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg> شاهد الآن</button>
        <a class="btn ghost" id="hero-more" href="#/home">تفاصيل</a></div></div>`;
  app.appendChild(hero);
  const dots=el('div','hero-dots'); app.appendChild(dots);
  let hi=0;
  function paintHero(){
    const id=feat[hi%feat.length], it=IDX[id]||{}, ser=SERIES.find(s=>s.cover===id);
    $('#hero-img').src=thumb(id,'maxresdefault.jpg');
    $('#hero-img').onerror=function(){this.onerror=null;this.src=thumb(id);};
    $('#hero-title').textContent=ser?ser.name:(it.t||'');
    $('#hero-tags').innerHTML=ser?`<span class="tag hot">مسلسل</span><span class="tag">${ser.eps.length} حلقة</span><span class="tag">${esc(ser.ch||'')}</span>`
      :`<span class="tag hot">فيلم</span>${it.d?`<span class="tag">${esc(it.d)}</span>`:''}<span class="tag">${esc(it.ch||'')}</span>`;
    $('#hero-sub').textContent=ser?(ser.desc||''):'مشاهدة كاملة عبر القناة الرسمية على يوتيوب.';
    $('#hero-play').onclick=()=>ser?(location.hash='#/series/'+ser.id):play(id);
    $('#hero-more').onclick=(e)=>{if(ser){e.preventDefault();location.hash='#/series/'+ser.id;}};
    dots.innerHTML=feat.map((_,i)=>`<i class="${i===hi%feat.length?'on':''}"></i>`).join('');
  }
  if(feat.length){paintHero(); setInterval(()=>{hi++;paintHero();},6500);}
  const hist=load(STORE.hist,[]).filter(h=>IDX[h.id]).slice(0,10);
  if(hist.length){const s=el('section','section'); s.appendChild(sectionHead('أكمل المشاهدة')); s.appendChild(rail(hist.map(h=>card(h.id)))); app.appendChild(s);}
  const reciters=topReciters(12);
  const blocks=[
    ['أفلام',(LIB.films||[]).slice(0,16).map(x=>posterFilm(x)),'#/cat/films','cinema'],
    ['مسلسلات',SERIES.map(s=>posterSeries(s)),'#/cat/series','cinema'],
    ['أطفال وقصص',(LIB.kids||[]).slice(0,14).map(x=>posterEl(x.id,x.t,'كرتون',x.d||'',()=>play(x.id))),'#/cat/kids','cinema'],
    ['معرض الصور',(window.GALLERY||[]).map(g=>galleryCard(g)),'#/gallery'],
    ['علماء ومحاضرين',SCHOLARS.map(sch=>scholarCard(sch)),'#/cat/scholars','cinema'],
    ['أحدث المحاضرات',SCHOLARS.flatMap(sch=>(LIB[sch.key]||[]).slice(0,5).map(x=>posterTalk(x))).slice(0,14),'#/cat/scholars','cinema'],
    ['رواديد',RECITERS.slice(0,14).map(r=>reciterCard(r)),'#/cat/reciters','cinema'],
    ['العتبة الحسينية المقدسة',SHRINE.slice(0,14).map(x=>posterShrine(x)),'#/shrine','cinema'],
    ['محرم في النجف',(LIB.najaf||[]).slice(0,14).map(x=>posterTalk(x)),'#/cat/najaf','cinema'],
    ['قصائد ولطميات',(LIB.poems||[]).slice(0,14).map(x=>x.id),'#/cat/poems'],
    ['أدعية وزيارات',(LIB.duas||[]).slice(0,12).map(x=>x.id),'#/cat/duas'],
    ['قرآن وتلاوات',(LIB.quran||[]).slice(0,10).map(x=>x.id),'#/cat/quran'],
    ['أذان المراقد',(LIB.adhan||[]).slice(0,10).map(x=>x.id),'#/cat/adhan'],
    ['مجالس ومنبر',(LIB.lectures||[]).slice(0,10).map(x=>x.id),'#/cat/lectures'],
    ['بث سابق',(LIB.archive||[]).slice(0,12).map(x=>x.id),'#/cat/archive']
  ];
  blocks.forEach(([title,items,href,cls])=>{
    if(!items.length) return;
    const s=el('section','section'); s.appendChild(sectionHead(title,href));
    const nodes=items.map(x=>typeof x==='string'?card(x):x);
    if(cls==='cinema'){ const r=el('div','cinema'); nodes.forEach(n=>r.appendChild(n)); s.appendChild(r); }
    else s.appendChild(rail(nodes));
    app.appendChild(s);
  });
  if(reciters.length){
    const s=el('section','section'); s.appendChild(sectionHead('رواديد وقنوات','#/index'));
    const f=el('div','filters');
    reciters.forEach(r=>{const b=el('button','',esc(r.name)+' · '+r.n); b.type='button'; b.onclick=()=>{location.hash='#/cat/poems?r='+encodeURIComponent(r.name);}; f.appendChild(b);});
    s.appendChild(f); app.appendChild(s);
  }
  app.appendChild(contactBlock());
  const note=el('div','note');
  note.innerHTML=`<b>${TOTAL}</b> مادة للعرض، كلها تُشغَّل من القنوات الرسمية على يوتيوب. التطبيق لا يستضيف أي ملف فيديو ولا يخزّنه.`;
  app.appendChild(note);
}

function topReciters(n){
  const c={}; (LIB.poems||[]).forEach(x=>{if(x.ch) c[x.ch]=(c[x.ch]||0)+1;});
  return Object.keys(c).map(k=>({name:k,n:c[k]})).sort((a,b)=>b.n-a.n).slice(0,n);
}

function contactBlock(){
  const d=el('section','contact');
  d.innerHTML=`<h3>للإعلان والرعاية</h3>
    <p>مساحة للرعاية والإعلان داخل التطبيق. ابعت طلبك ونراجعه، ولا يُنشر أي شيء قبل الموافقة.</p>
    <button class="btn gold" id="btn-inquiry" type="button">أرسل طلب إعلان</button>`;
  setTimeout(()=>{const b=$('#btn-inquiry'); if(b) b.onclick=inquirySheet;},0);
  return d;
}

function viewCat(key,params){
  clear();
  if(key==='series'){
    app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>مسلسلات</h1><p>${SERIES.length} مسلسل — حلقات كاملة</p>`}));
    const g=el('div','pgrid'); SERIES.forEach(s=>g.appendChild(posterSeries(s))); app.appendChild(g); return;
  }
  if(key==='kids'){
    const kl=(LIB.kids||[]);
    app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>أطفال وقصص</h1><p>${kl.length} مادة — قصص أهل البيت بالكرتون</p>`}));
    if(kl.length){
      const h0=pickHero(kl,/فلم|فيلم|كارتون/);
      app.appendChild(spotlightEl(h0,{kick:'كرتون أهل البيت',tags:[h0.d,h0.ch]}));
    }
    const g=el('div','pgrid'); app.appendChild(g);
    const more=el('button','btn ghost morebtn','عرض المزيد'); more.type='button'; app.appendChild(more);
    let shown=0;
    function chunk(){ const next=kl.slice(shown,shown+24); next.forEach(x=>g.appendChild(posterEl(x.id,x.t,'كرتون',x.d||'',()=>play(x.id)))); shown+=next.length; more.style.display=shown<kl.length?'block':'none'; }
    more.onclick=chunk; chunk();
    return;
  }
  if(key==='najaf'){
    const nl=(LIB.najaf||[]);
    app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>محرم في النجف</h1><p>${nl.length} مادة — مواكب وتغطيات ومجالس من النجف الأشرف</p>`}));
    if(nl.length){
      const h0=pickHero(nl);
      app.appendChild(spotlightEl(h0,{kick:'من النجف الأشرف',tags:[h0.d,h0.ch]}));
    }
    const groups=['عاشوراء','الأربعين','مواكب وتعازي','شهر محرم','مجالس وتغطيات'];
    groups.forEach(g=>{
      const list=nl.filter(x=>x.o===g);
      if(!list.length) return;
      const sec=el('section','section');
      sec.appendChild(Object.assign(el('div','section-head'),{innerHTML:`<h2><span></span>${g}</h2>`}));
      const r=el('div','cinema'); list.slice(0,20).forEach(x=>r.appendChild(posterTalk(x)));
      sec.appendChild(r); app.appendChild(sec);
    });
    return;
  }
  if(key==='reciters'){
    app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>رواديد</h1><p>${RECITERS.length} رادود — لكل واحد صفحته</p>`}));
    const g=el('div','pgrid'); RECITERS.forEach(r=>g.appendChild(reciterCard(r))); app.appendChild(g); return;
  }
  if(key==='scholars'){
    app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>علماء ومحاضرين</h1><p>${SCHOLARS.length} — لكل واحد صفحته ومحاضراته</p>`}));
    const g=el('div','pgrid'); SCHOLARS.forEach(sch=>g.appendChild(scholarCard(sch))); app.appendChild(g); return;
  }
  if(key==='films'){
    const fl=(LIB.films||[]);
    app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>أفلام</h1><p>${fl.length} فيلم — مشاهدة كاملة من القنوات الرسمية</p>`}));
    if(fl.length){
      const f0=fl[0];
      app.appendChild(spotlightEl(f0,{kick:'الفيلم المختار',tags:[{t:'فيلم',cls:'hot'},f0.d,f0.ch]}));
    }
    const g=el('div','pgrid'); fl.forEach(x=>g.appendChild(posterFilm(x))); app.appendChild(g); return;
  }
  const meta=CATS[key]||{title:key,sub:''};
  const list=(LIB[key]||[]);
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>${esc(meta.title)}</h1><p>${esc(meta.sub)} · ${list.length} مادة</p>`}));
  let active='الكل';
  if(params&&params.r) active=params.r;
  if(key==='poems'||key==='iran'){
    const counts={}; list.forEach(x=>{if(x.ch)counts[x.ch]=(counts[x.ch]||0)+1;});
    const names=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
    const FEAT=key==='iran'?['ميثم مطيعي (میثم مطیعی)','محمود کريمي (محمود کریمی)','مهدي رسولي (مهدی رسولی)','عبدالرضا هلالي (عبدالرضا هلالی)','حسين سيب سرخي (حسین سیب سرخی)','علي فاني (علی فانی)','محمدحسين پويانفر (محمدحسین پویانفر)','محمدرضا طاهري (محمدرضا طاهری)']:['زيد بقر الشام','وطن النجفي','محمد باقر الخاقاني','باسم الكربلائي','سيد سلام الحسيني','حيدر البياتي','نزار القطري','مرتضى الحميداوي'];
    const fr=el('div','featrow');
    FEAT.forEach(n=>{
      if(!counts[n]) return;
      const b=el('button','featcard'); b.type='button';
      b.innerHTML=`<span class="dot"></span><b>${esc(n)}</b><span>${counts[n]} ${key==='iran'?'مادة':'قصيدة'}</span>`;
      b.onclick=()=>{active=n; location.hash='#/cat/'+key+'?r='+encodeURIComponent(n);};
      fr.appendChild(b);
    });
    if(fr.children.length){ app.appendChild(Object.assign(el('div','section-head'),{style:'padding:10px 16px 0',innerHTML:'<h2><span></span>'+(key==='iran'?'أشهر مداحي إيران':'رواديد مميزون')+'</h2>'})); app.appendChild(fr); }
    const f=el('div','filters');
    ['الكل'].concat(names).forEach(c=>{
      const b=el('button',c===active?'on':'',esc(c)+(c==='الكل'?` (${list.length})`:` (${counts[c]})`));
      b.type='button';
      b.onclick=()=>{active=c; Array.from(f.children).forEach(x=>x.classList.toggle('on',x===b)); paint();};
      f.appendChild(b);
    });
    app.appendChild(f);
    setTimeout(()=>{const on=f.querySelector('button.on'); if(on) on.scrollIntoView({inline:'center',block:'nearest'});},50);
  }
  const g=el('div','grid'); app.appendChild(g);
  const more=el('button','btn ghost morebtn','تحميل المزيد'); more.type='button'; more.style.display='none';
  app.appendChild(more);
  let shown=0, filtered=[];
  function paint(){
    filtered=list.filter(x=>active==='الكل'||x.ch===active);
    g.innerHTML=''; shown=0; chunk();
  }
  function chunk(){
    const next=filtered.slice(shown,shown+36);
    next.forEach(x=>g.appendChild(card(x.id)));
    shown+=next.length;
    more.style.display=shown<filtered.length?'block':'none';
  }
  more.onclick=chunk;
  paint();
}

function reciterCard(r){
  const list=(LIB.poems||[]).filter(x=>x.ch===r.name);
  const cover=list[0]?list[0].id:'';
  return posterEl(cover, r.name, 'رادود', r.n+' مادة', ()=>{location.hash='#/reciter/'+r.k;});
}
function viewReciter(k){
  const r=RECITERS.find(x=>x.k===k); clear();
  if(!r){ location.hash='#/cat/reciters'; return; }
  const list=(LIB.poems||[]).filter(x=>x.ch===r.name);
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>${esc(r.name)}</h1><p>${list.length} قصيدة ولطمية · الأحدث أولاً</p>`}));
  if(list[0]){
    const s0=list[0];
    app.appendChild(spotlightEl(s0,{kick:'الأحدث',tags:[s0.d,r.name]}));
  }
  const g=pagedGrid(list,posterPoem);
  [...g.querySelectorAll('img')].slice(0,12).forEach(i=>{i.loading='eager';});
  othersRail('بقية الرواديد','#/cat/reciters',RECITERS.filter(x=>x.k!==k).slice(0,14).map(reciterCard));
}

function posterShrine(it){ return posterEl(it.id, it.t, 'العتبة الحسينية', it.d||'', ()=>play(it.id)); }
function viewShrine(){
  clear();
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>العتبة الحسينية المقدسة</h1><p>${SHRINE.length} مادة — القناة الرسمية للعتبة الحسينية المقدسة</p>`}));
  if(SHRINE.length){
    const s0=SHRINE[0];
    app.appendChild(spotlightEl(s0,{kick:'الأحدث من العتبة',tags:[s0.d,'العتبة الحسينية المقدسة']}));
  }
  if(!SHRINE.length){ app.appendChild(el('div','empty','القسم قيد التحديث.')); return; }
  const g=pagedGrid(SHRINE,posterShrine);
  [...g.querySelectorAll('img')].slice(0,12).forEach(i=>{i.loading='eager';});
}

function posterAlawi(it){ return posterEl(it.id, it.t, 'العتبة العلوية', it.d||'', ()=>play(it.id)); }
function viewAlawi(){
  clear();
  const list=(LIB.alawi||[]);
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>العتبة العلوية المقدسة</h1><p>${list.length} مادة — القناة الرسمية للعتبة العلوية المقدسة</p>`}));
  if(list.length) app.appendChild(spotlightEl(list[0],{kick:'الأحدث من العتبة',tags:[list[0].d,'العتبة العلوية المقدسة']}));
  if(!list.length){ app.appendChild(el('div','empty','القسم قيد التحديث.')); return; }
  const g=pagedGrid(list,posterAlawi);
  [...g.querySelectorAll('img')].slice(0,12).forEach(i=>{i.loading='eager';});
}

function viewSeries(id){
  const s=SERIES.find(x=>x.id===id); clear();
  if(!s){location.hash='#/cat/series'; return;}
  const hero=el('section','series-hero');
  hero.innerHTML=`<img src="${thumb(s.cover,'maxresdefault.jpg')}" alt="${esc(s.name)}" onerror="this.src='${thumb(s.cover)}'">
    <div class="in"><h1>${esc(s.name)}</h1><p>${esc(s.desc||'')}</p>
    <div class="hero-actions"><button class="btn gold" type="button" id="start-series">
      <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg> ابدأ من الحلقة ${s.eps[0].n}</button>
      <span class="tag">${s.eps.length} حلقة</span><span class="tag">${esc(s.ch||'')}</span></div></div>`;
  app.appendChild(hero);
  const head=el('div','section-head'); head.style.padding='14px 16px 0'; head.innerHTML='<h2><span></span>الحلقات</h2>';
  app.appendChild(head);
  const eps=el('div','eps');
  s.eps.forEach(e=>{const b=el('button','','ح '+e.n); b.type='button'; b.title=e.t; b.onclick=()=>play(e.id); eps.appendChild(b);});
  app.appendChild(eps);
  $('#start-series').onclick=()=>play(s.eps[0].id);
}

function viewLive(){
  clear();
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>بث مباشر</h1><p>القنوات الرسمية فقط — البث يظهر كما هو من القناة</p>`}));
  const g=el('div','livegrid');
  LIVE.forEach(c=>{
    const d=el('button','livecard big'); d.type='button';
    d.innerHTML=`<span class="dot ${c.live?'on':''}"></span><b>${esc(c.name)}</b><span>${c.live?'مباشر الآن':'اضغط للبث'}</span>`;
    d.onclick=()=>openLive(c);
    g.appendChild(d);
  });
  app.appendChild(g);
  app.appendChild(el('div','note','لو ظهر «لا يوجد بث» فالقناة غير مباشرة في هذه اللحظة. البث يعمل تلقائياً وقت بثّها.'));
}

function openLive(c){
  const player=$('#player');
  player.classList.remove('hide'); document.body.style.overflow='hidden';
  const fr=$('#player-frame');
  const cid=c.handle.replace('@','');
  const ytId=c.live||'';
  if(ytId){fr.style.display='';fr.src=`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&hl=ar`;}
  else{fr.style.display='none';fr.removeAttribute('src');}
  $('#player-title').textContent='بث مباشر';
  $('#player-name').textContent=c.name;
  $('#player-sub').textContent=ytId?'بث القناة الرسمية على يوتيوب — لو ظهر «الفيديو غير متوفر» افتحه من الزر بالأسفل':'القناة غير مباشرة الآن — افتح صفحة القناة على يوتيوب';
  $('#btn-fav').style.display='none'; $('#btn-next').classList.add('hide');
  $('#player-eps').innerHTML='';
  current=null;
}

function viewIndex(){
  clear();
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>الفهرس</h1><p>${TOTAL} مادة في ${ORDER.length+1} قسم</p>`}));
  const list=el('div','more-list');
  ORDER.forEach(k=>{
    const a=el('a','',`<div>${esc(CATS[k].title)}<div class="muted">${esc(CATS[k].sub)}</div></div><div class="cnt">${countOf(k)}</div>`);
    a.href='#/cat/'+k; list.appendChild(a);
  });
  const lv=el('a','',`<div>بث مباشر<div class="muted">القنوات الرسمية</div></div><div class="cnt">${LIVE.length}</div>`);
  lv.href='#/live'; list.appendChild(lv);
  const sh=el('a','',`<div>العتبة الحسينية المقدسة<div class="muted">القناة الرسمية للعتبة</div></div><div class="cnt">${SHRINE.length}</div>`);
  sh.href='#/shrine'; list.appendChild(sh);
  app.appendChild(list);
  const rec=topReciters(60);
  if(rec.length){
    const s=el('section','section'); s.appendChild(sectionHead('الرواديد','#/cat/poems'));
    const f=el('div','filters');
    rec.forEach(r=>{const b=el('button','',esc(r.name)+' · '+r.n); b.type='button'; b.onclick=()=>{location.hash='#/cat/poems?r='+encodeURIComponent(r.name);}; f.appendChild(b);});
    s.appendChild(f); app.appendChild(s);
  }
}


/* ---------- gallery ---------- */
function galleryCard(g){
  const a=el('div','gal-card');
  a.innerHTML=`<img loading="lazy" alt="" src="gallery/${g.f}.jpg"><div class="gal-t">${esc(g.t)}</div>`;
  a.onclick=()=>openLightbox(g);
  return a;
}
function openLightbox(g){
  const ov=el('div','lightbox');
  ov.innerHTML=`<img alt="" src="gallery/${g.f}.jpg"><div class="lb-bar"><div>${esc(g.t)}</div><button class="lb-x" type="button">إغلاق</button></div>`;
  document.body.appendChild(ov);
  const close=()=>{ov.remove(); document.body.style.overflow='';};
  ov.querySelector('.lb-x').onclick=close;
  ov.onclick=(e)=>{ if(e.target===ov) close(); };
  document.body.style.overflow='hidden';
}
function viewGallery(){
  clear();
  const G=window.GALLERY||[];
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>معرض الصور</h1><p>${G.length} صورة — مشاهد وزخارف وخط</p>`}));
  const albums=[]; G.forEach(g=>{ if(albums.indexOf(g.a)<0) albums.push(g.a); });
  const f=el('div','filters');
  const mk=(name)=>{ const b=el('button','',esc(name)); b.type='button'; b.onclick=()=>{ [...f.querySelectorAll('button')].forEach(x=>x.classList.remove('on')); b.classList.add('on'); paint(name); }; f.appendChild(b); return b; };
  const all=mk('الكل'); all.classList.add('on');
  albums.forEach(a=>mk(a));
  app.appendChild(f);
  const g=el('div','gal-grid'); app.appendChild(g);
  function paint(name){
    g.innerHTML='';
    G.filter(x=>name==='الكل'||x.a===name).forEach(x=>g.appendChild(galleryCard(x)));
  }
  paint('الكل');
}

function nativeVersion(){
  try{ return (window.NourNative && window.NourNative.version) ? String(window.NourNative.version()) : ''; }catch(e){ return ''; }
}
function versionLine(){
  const v=nativeVersion();
  return v ? ('نسخة الأندرويد '+v) : 'نسخة المتصفح — تتحدث تلقائيًا';
}
function checkUpdate(){
  fetch('version.json?t='+Date.now(),{cache:'no-store'})
    .then(r=>r.json())
    .then(j=>{
      const cur=nativeVersion();
      if(cur && j && j.apk && String(j.apk)!==cur){ location.href='install.html'; return; }
      alert('التطبيق محدّث · '+versionLine());
    })
    .catch(()=>{ alert('تعذّر التحقق من التحديث، جرّب بعدين'); });
}
function viewMore(){
  clear();
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:'<h1>المزيد</h1><p>أقسام وإعدادات</p>'}));
  const list=el('div','more-list');
  const rows=[
    ['#/index','الفهرس','كل الأقسام وأعدادها'],
    ['#/live','بث مباشر','القنوات الرسمية'],
    ['#/cat/adhan','أذان المراقد','الأذان من العتبات'],
    ['#/cat/kids','أطفال وقصص','قصص أهل البيت بالكرتون'],
    ['#/cat/programs','برامج','برامج وحوارات من فدك'],
    ['#/cat/mervat','د. ميرفت عمد','محاضرات من عليون'],
    ['#/cat/researchers','باحثين ومحاضرين','باحثون لا مراجع دينية'],
    ['#/talks','محاضرات ومناظرات','محاضرات ومناقشات ومناظرات'],
    ['#/shrine','العتبة الحسينية المقدسة','القناة الرسمية للعتبة'],
    ['#/alawi','العتبة العلوية المقدسة','القناة الرسمية للعتبة'],
    ['#/cat/scholars','علماء ومحاضرين','محاضرات ومناظرات لكل عالم'],
    ['#/cat/reciters','رواديد','لطميات وقصائد لكل رادود'],
    ['#/cat/najaf','محرم في النجف','مواكب وتغطيات ومجالس'],
    ['#/cat/marja','المرجعية','الموقع الرسمي للمكتب'],
    ['#/cat/archive','بث سابق','أرشيف القنوات'],
    ['#/gallery','معرض الصور','مشاهد وزخارف وخط'],
    ['install.html','تثبيت التطبيق','نسخة الأندرويد مع الأذان'],
    ['#/favs','المفضلة','ما حفظته للرجوع إليه'],
    ['#/about','عن التطبيق','المصادر وطريقة العمل']
  ];
  rows.forEach(([href,t,s])=>{const a=el('a','',`<div>${esc(t)}<div class="muted">${esc(s)}</div></div><div>‹</div>`); a.href=href; list.appendChild(a);});
  const theme=el('button','',`<div>المظهر<div class="muted">اختر ثيم التطبيق</div></div><div>‹</div>`);
  theme.type='button'; theme.onclick=themeSheet; list.appendChild(theme);
  const upd=el('button','',`<div>تحديث التطبيق<div class="muted">${esc(versionLine())}</div></div><div>›</div>`);
  upd.type='button'; upd.onclick=checkUpdate; list.appendChild(upd);
  const b1=el('button','','<div>مشاركة التطبيق<div class="muted">أرسل الرابط لمن تحب</div></div><div>›</div>');
  b1.type='button'; b1.onclick=shareApp; list.appendChild(b1);
  app.appendChild(list);
  app.appendChild(contactBlock());
}

function viewFavs(){
  clear();
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:'<h1>المفضلة</h1><p>محفوظة على جهازك</p>'}));
  const favs=load(STORE.fav,[]).filter(id=>IDX[id]);
  if(!favs.length){app.appendChild(el('div','empty','لا يوجد شيء في المفضلة بعد.<br>افتح أي مادة واضغط «أضف للمفضلة».')); return;}
  const g=el('div','grid'); favs.forEach(id=>g.appendChild(card(id))); app.appendChild(g);
}

function viewAbout(){
  clear();
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:'<h1>عن التطبيق</h1><p>نور العترة — الإصدار 1.1</p>'}));
  const n=el('div','note');
  n.innerHTML=`تطبيق <b>نور العترة</b> يجمع أفلاماً ومسلسلات وقصائد ولطميات وأدعية وزيارات وبثاً مباشراً في مكان واحد.<br><br>
  <b>المصادر:</b> كل المواد تُعرض من قنواتها الرسمية على يوتيوب. التطبيق لا يستضيف ملفات فيديو ولا يعيد نشرها.<br><br>
  <b>عدد المواد:</b> ${TOTAL} مادة، منها ${SERIES.length} مسلسل و${LIVE.length} قناة بث.<br><br>
  <b>الخصوصية:</b> لا حسابات ولا تسجيل. المفضلة وسجل المشاهدة محفوظان على جهازك فقط.<br><br>
  <b>دكتور نون ترحب بكم.</b>`;
  app.appendChild(n);
  app.appendChild(contactBlock());
}

/* ---------- search ---------- */
const sheet=$('#search-sheet'), sInput=$('#search-input'), sRes=$('#search-results');
function norm(s){return String(s||'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'').toLowerCase();}
function doSearch(q){
  sRes.innerHTML='';
  const nq=norm(q).trim(); if(!nq) return;
  const hits=Object.keys(IDX).filter(id=>{const it=IDX[id]; return norm(it.t).includes(nq)||norm(it.ch).includes(nq);}).slice(0,60);
  if(!hits.length){sRes.appendChild(el('div','empty','لا نتائج. جرّب كلمة أخرى.')); return;}
  hits.forEach(id=>sRes.appendChild(card(id)));
}
sInput.addEventListener('input',e=>doSearch(e.target.value));
$('#btn-search').addEventListener('click',()=>{sheet.classList.remove('hide'); setTimeout(()=>sInput.focus(),80);});
$('#btn-search-close').addEventListener('click',()=>{sheet.classList.add('hide'); sInput.value=''; sRes.innerHTML='';});

/* ---------- player ---------- */
const player=$('#player'), frame=$('#player-frame');
let current=null;
function play(id){
  const it=IDX[id]; if(!it) return;
  current=id; sheet.classList.add('hide');
  try{ if(!(history.state&&history.state.player)) history.pushState({player:id},'','#'+ (location.hash.replace(/^#/,'')||'/home')); }catch(e){}
  player.classList.remove('hide'); document.body.style.overflow='hidden';
  $('#btn-fav').style.display='';
  frame.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&hl=ar&cc_lang_pref=ar`;
  $('#player-title').textContent=it.ch||'';
  $('#player-name').textContent=it.t;
  $('#player-sub').textContent=(it.d?it.d+' · ':'')+(it.ch||'');
  const favs=load(STORE.fav,[]);
  $('#btn-fav').textContent=favs.indexOf(id)>=0?'★ في المفضلة':'أضف للمفضلة';
  const s=it.seriesId?SERIES.find(x=>x.id===it.seriesId):null;
  const nextBtn=$('#btn-next'), strip=$('#player-eps');
  strip.innerHTML='';
  if(s){
    const i=s.eps.findIndex(e=>e.id===id), nx=s.eps[i+1];
    if(nx){nextBtn.classList.remove('hide'); nextBtn.textContent='الحلقة التالية · ح '+nx.n; nextBtn.onclick=()=>play(nx.id);}
    else nextBtn.classList.add('hide');
    s.eps.forEach(e=>{const b=el('button',e.id===id?'on':'','ح '+e.n); b.type='button'; b.onclick=()=>play(e.id); strip.appendChild(b);});
    setTimeout(()=>{const on=strip.querySelector('button.on'); if(on) on.scrollIntoView({inline:'center',block:'nearest'});},100);
  } else nextBtn.classList.add('hide');
  const rel=$('#player-related');
  if(rel){
    rel.innerHTML='';
    let pool=(LIB[it.cat]||[]).slice();
    if(!pool.length){
      Object.keys(LIB).forEach(k=>{ if(Array.isArray(LIB[k])) pool=pool.concat(LIB[k]); });
    }
    pool=pool.filter(x=>x&&x.id&&x.id!==id);
    const same=pool.filter(x=>it.ch&&x.ch===it.ch);
    const rest=pool.filter(x=>!it.ch||x.ch!==it.ch);
    const seen={}; const pick=[];
    same.concat(rest).forEach(x=>{ if(!seen[x.id]&&pick.length<14){seen[x.id]=1;pick.push(x);} });
    pick.forEach(x=>rel.appendChild(posterEl(x.id,x.t,it.ch===x.ch?'نفس القناة':'مقترح',x.d||'',()=>play(x.id))));
  }
  const hist=load(STORE.hist,[]).filter(h=>h.id!==id);
  hist.unshift({id:id,ts:Date.now()}); save(STORE.hist,hist.slice(0,40));
}
$('#btn-player-close').addEventListener('click',closePlayer);
let closingFromHistory=false;
function closePlayer(){
  player.classList.add('hide'); frame.src=''; document.body.style.overflow=''; current=null;
  if(location.hash.indexOf('#/home')===0) viewHome();
  if(!closingFromHistory && history.state && history.state.player){ closingFromHistory=true; try{history.back();}catch(e){} }
}
window.addEventListener('popstate',function(){
  if(!player.classList.contains('hide')){ closingFromHistory=true; closePlayer(); closingFromHistory=false; return; }
  route();
});
$('#btn-fav').addEventListener('click',()=>{
  if(!current) return;
  let favs=load(STORE.fav,[]);
  if(favs.indexOf(current)>=0){favs=favs.filter(x=>x!==current); $('#btn-fav').textContent='أضف للمفضلة';}
  else {favs.unshift(current); $('#btn-fav').textContent='★ في المفضلة';}
  save(STORE.fav,favs);
});
$('#btn-player-share').addEventListener('click',()=>{
  if(!current) return;
  const it=IDX[current];
  const data={title:it.t,text:it.t+' — نور العترة',url:'https://www.youtube.com/watch?v='+current};
  if(navigator.share) navigator.share(data).catch(()=>{}); else window.open(data.url,'_blank');
});
function shareApp(){
  const data={title:'نور العترة',text:'أفلام ومسلسلات وقصائد ولطميات — تطبيق نور العترة',url:location.href.split('#')[0]};
  if(navigator.share) navigator.share(data).catch(()=>{}); else window.prompt('انسخ الرابط:',data.url);
}

/* ---------- inquiry form ---------- */
function inquirySheet(){
  const old=$('#inq-sheet'); if(old) old.remove();
  const s=el('div','sheet install-sheet'); s.id='inq-sheet';
  s.innerHTML=`<div class="sheet-head"><b>طلب إعلان أو رعاية</b>
      <button class="icon-btn" id="inq-close" type="button" aria-label="إغلاق">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      </button></div>
    <div class="install-body">
      <label class="fld"><span>الاسم أو اسم الجهة</span><input id="inq-name" type="text" placeholder="مثال: مؤسسة ..."></label>
      <label class="fld"><span>رقم للتواصل (اختياري)</span><input id="inq-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx"></label>
      <label class="fld"><span>نوع الطلب</span>
        <select id="inq-type"><option>إعلان داخل التطبيق</option><option>رعاية قسم</option><option>إعلان صوتي/مرئي</option><option>اقتراح أو ملاحظة</option></select>
      </label>
      <label class="fld"><span>تفاصيل الطلب</span><textarea id="inq-msg" rows="3" placeholder="اكتب التفاصيل باختصار"></textarea></label>
      <button class="btn gold wide" id="inq-send" type="button">إرسال الطلب</button>
      <p class="muted small">الطلب بيتبعت على واتساب إدارة التطبيق فقط. مفيش حاجة بتتنشر على الموقع، والبيانات مش بتتخزن على التطبيق. متبعتش بيانات حساسة.</p>
    </div>`;
  document.body.appendChild(s);
  s.querySelector('#inq-close').onclick=()=>s.remove();
  s.addEventListener('click',e=>{if(e.target===s) s.remove();});
  s.querySelector('#inq-send').onclick=()=>{
    const name=(s.querySelector('#inq-name').value||'').trim();
    const phone=(s.querySelector('#inq-phone').value||'').trim();
    const type=s.querySelector('#inq-type').value;
    const msg=(s.querySelector('#inq-msg').value||'').trim();
    if(!name||!msg){ alert('اكتب الاسم وتفاصيل الطلب.'); return; }
    const text=`طلب من تطبيق نور العترة\nالاسم/الجهة: ${name}\nرقم التواصل: ${phone||'-'}\nنوع الطلب: ${type}\nالتفاصيل: ${msg}`;
    window.open('https://wa.me/'+CONTACT_WA+'?text='+encodeURIComponent(text),'_blank');
    s.remove();
  };
}

/* ---------- themes ---------- */
const THEMES=[['gold','ذهبي'],['yellow','أصفر'],['green','أخضر'],['red','أحمر'],['teal','فيروزي'],['blue','أزرق'],['violet','بنفسجي'],['maroon','كربلائي'],['night','ليلي'],['light','نهاري']];
const FONTS=[['tajawal','تجوال','عصري'],['amiri','أميري','نسخ'],['aref','عارف رقعة','عريض']];
const RADII=[['sharp','حاد'],['soft','ناعم'],['round','دائري']];
function applyFont(f){
  if(!FONTS.some(x=>x[0]===f)) f='tajawal';
  document.documentElement.setAttribute('data-font',f);
  save(STORE.font,f);
}
function applyRadius(r){
  if(!RADII.some(x=>x[0]===r)) r='soft';
  document.documentElement.setAttribute('data-radius',r);
  save(STORE.radius,r);
}
function applyTheme(t){
  if(!THEMES.some(x=>x[0]===t)) t='gold';
  document.documentElement.setAttribute('data-theme',t);
  save(STORE.theme,t);
  const bg=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  const m=document.querySelector('meta[name="theme-color"]');
  if(m && bg) m.setAttribute('content',bg);
}
function themeSheet(){
  const old=$('#th-sheet'); if(old) old.remove();
  const curT=document.documentElement.getAttribute('data-theme')||'gold';
  const curF=document.documentElement.getAttribute('data-font')||'tajawal';
  const curR=document.documentElement.getAttribute('data-radius')||'soft';
  const s=el('div','sheet install-sheet'); s.id='th-sheet';
  s.innerHTML=`<div class="sheet-head"><b>المظهر</b>
    <button class="icon-btn" id="th-close" type="button" aria-label="إغلاق"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
    <div class="install-body">
      <div class="pick-h">الألوان</div>
      <div class="theme-grid">${THEMES.map(([k,n])=>`<button class="theme-pick ${curT===k?'on':''}" data-t="${k}" type="button"><span class="sw sw-${k}"></span>${n}</button>`).join('')}</div>
      <div class="pick-h">الخط</div>
      <div class="font-grid">${FONTS.map(([k,n,d])=>`<button class="font-pick ${curF===k?'on':''}" data-f="${k}" type="button" style="font-family:${k==='amiri'?"'Amiri'":k==='aref'?"'Aref Ruqaa'":"'Tajawal'"},sans-serif">${n}<small>${d}</small></button>`).join('')}</div>
      <div class="pick-h">الشكل</div>
      <div class="shape-grid">${RADII.map(([k,n])=>`<button class="shape-pick ${curR===k?'on':''}" data-r="${k}" type="button"><i></i>${n}</button>`).join('')}</div>
    </div>`;
  document.body.appendChild(s);
  s.querySelector('#th-close').onclick=()=>s.remove();
  s.addEventListener('click',e=>{if(e.target===s)s.remove();});
  s.querySelectorAll('.theme-pick').forEach(b=>b.onclick=()=>{
    applyTheme(b.dataset.t);
    s.querySelectorAll('.theme-pick').forEach(x=>x.classList.toggle('on',x===b));
  });
  s.querySelectorAll('.font-pick').forEach(b=>b.onclick=()=>{
    applyFont(b.dataset.f);
    s.querySelectorAll('.font-pick').forEach(x=>x.classList.toggle('on',x===b));
  });
  s.querySelectorAll('.shape-pick').forEach(b=>b.onclick=()=>{
    applyRadius(b.dataset.r);
    s.querySelectorAll('.shape-pick').forEach(x=>x.classList.toggle('on',x===b));
  });
}

/* ---------- محاضرات ومناقشات ومناظرات ---------- */
function viewTalks(){
  clear();
  const talks=(LIB.lectures||[]);
  const debates=(LIB.programs||[]).concat(LIB.researchers||[]).concat(LIB.mervat||[]).concat(LIB.abbas||[]).concat(LIB.alawi||[]);
  app.appendChild(Object.assign(el('div','page-head'),{innerHTML:`<h1>محاضرات ومناظرات</h1><p>${talks.length} محاضرة و${debates.length} مناقشة ومناظرة — الأحدث أولاً</p>`}));
  const all=talks.concat(debates);
  const f=el('div','filters');
  let active='الكل';
  ['الكل','محاضرات','مناقشات ومناظرات'].forEach(function(name){
    const b=el('button',name===active?'on':'',name); b.type='button';
    b.onclick=function(){ active=name; Array.from(f.children).forEach(function(x){x.classList.toggle('on',x===b);}); paint(); };
    f.appendChild(b);
  });
  app.appendChild(f);
  const g=el('div','pgrid'); app.appendChild(g);
  const more=el('button','btn ghost morebtn','تحميل المزيد'); more.type='button'; app.appendChild(more);
  let shown=0, filtered=[];
  function paint(){ filtered = active==='محاضرات'?talks : active==='مناقشات ومناظرات'?debates : all; g.innerHTML=''; shown=0; chunk(); }
  function chunk(){ const next=filtered.slice(shown,shown+30); next.forEach(function(x){g.appendChild(posterTalk(x));}); shown+=next.length; more.style.display=shown<filtered.length?'block':'none'; }
  more.onclick=chunk; paint();
}

/* ---------- proposed home (preview only, not wired to #/home yet) ---------- */
function viewHome2(){
  clear();
  const welcome=el('div','welcome'); welcome.textContent='دكتور نون ترحب بكم'; app.appendChild(welcome);
  if(!isStandalone()) app.appendChild(installCard());
  const hist=load(STORE.hist,[]).filter(function(h){return IDX[h.id];}).slice(0,10);
  if(hist.length){const s=el('section','section'); s.appendChild(sectionHead('أكمل المشاهدة')); s.appendChild(rail(hist.map(function(h){return card(h.id);}))); app.appendChild(s);}
  /* أفلام ومسلسلات first: the app should read as a screen, not a poem shelf.
     Series lead because that is where the depth is; films follow. */
  (function(){
    const cards=[];
    const khatem=(LIB.alawi||[]).find(function(x){return /خاتم الأوصياء/.test(x.t||'');});
    if(khatem){
      const a=el('article','card leadcard');
      a.innerHTML='<div class="thumb"><img loading="eager" alt="" src="'+thumb(khatem.id,'maxresdefault.jpg')+'"><span class="badge series">مسلسل · يعرض الآن</span></div><h3>'+esc(khatem.t)+'</h3><p>العتبة العلوية المقدسة</p>';
      a.addEventListener('click',function(){play(khatem.id);});
      cards.push(a);
    }
    SERIES.slice(0,3).forEach(function(se){cards.push(posterSeries(se));});
    (LIB.films||[]).slice(0,2).forEach(function(f){cards.push(posterFilm(f));});
    if(!cards.length) return;
    const s=el('section','section'); s.appendChild(sectionHead('مسلسلات وأفلام','#/cat/series'));
    const r=el('div','rail'); cards.forEach(function(c){r.appendChild(c);}); s.appendChild(r); app.appendChild(s);
  })();
  const newest=(LIB.poems||[]).slice(0,14);
  if(newest.length){
    const s=el('section','section'); s.appendChild(sectionHead('الأحدث على نور العترة','#/cat/poems'));
    s.appendChild(rail(newest.map(function(x){return posterPoem(x);}))); app.appendChild(s);
  }
  const tiles=el('div','tiles');
  [['#/talks','محاضرات ومناظرات','محاضرات، مناقشات ومناظرات'],['#/shrine','العتبة الحسينية المقدسة',SHRINE.length+' مادة رسمية'],['#/alawi','العتبة العلوية المقدسة',((LIB.alawi||[]).length)+' مادة رسمية'],
   ['#/cat/reciters','رواديد',RECITERS.length+' رادود'],['#/cat/films','أفلام ومسلسلات',((LIB.films||[]).length+SERIES.length)+' عمل']].forEach(function(t){
    const a=el('a','tile',`<b>${esc(t[1])}</b><span>${esc(t[2])}</span>`); a.href=t[0]; tiles.appendChild(a);
  });
  const st=el('section','section'); st.appendChild(sectionHead('تصفح بسرعة')); st.appendChild(tiles); app.appendChild(st);
  if(SHRINE.length){ const s=el('section','section'); s.appendChild(sectionHead('العتبة الحسينية المقدسة','#/shrine')); const r=el('div','cinema'); SHRINE.slice(0,12).forEach(function(x){r.appendChild(posterShrine(x));}); s.appendChild(r); app.appendChild(s); }
  const ALAWI=LIB.alawi||[];
  if(ALAWI.length){ const s=el('section','section'); s.appendChild(sectionHead('العتبة العلوية المقدسة','#/alawi')); const r=el('div','cinema'); ALAWI.slice(0,12).forEach(function(x){r.appendChild(posterAlawi(x));}); s.appendChild(r); app.appendChild(s); }
  const rec=topReciters(12);
  if(rec.length){
    const s=el('section','section'); s.appendChild(sectionHead('رواديد','#/cat/reciters'));
    const f=el('div','recrow');
    rec.forEach(function(r){
      const first=(LIB.poems||[]).find(function(p){return p.ch===r.name;});
      const b=el('button','recchip'); b.type='button';
      b.innerHTML=(first?'<img class="av" loading="lazy" alt="" src="'+thumb(first.id,'mqdefault.jpg')+'">':'<span class="av av-empty"></span>')
        +'<span class="recname">'+esc(r.name)+'</span>';
      b.onclick=function(){location.hash='#/cat/poems?r='+encodeURIComponent(r.name);};
      f.appendChild(b);
    });
    s.appendChild(f); app.appendChild(s);
  }
  [['قصائد ولطميات','poems','#/cat/poems'],['محرم في النجف','najaf','#/cat/najaf'],['أدعية وزيارات','duas','#/cat/duas'],['قرآن وتلاوات','quran','#/cat/quran']].forEach(function(b){
    const list=(LIB[b[1]]||[]).slice(0,14); if(!list.length) return;
    const s=el('section','section'); s.appendChild(sectionHead(b[0],b[2]));
    const r=el('div','rail');
    list.forEach(function(x){
      if(IDX[x.id]) r.appendChild(card(x.id));
      else r.appendChild(posterTalk(x));
    });
    s.appendChild(r); app.appendChild(s);
  });
}

/* ---------- router ---------- */
function route(){
  const h=location.hash||'#/home';
  const raw=h.replace('#/','');
  const [path,qs]=raw.split('?');
  const parts=path.split('/');
  const params={}; (qs||'').split('&').forEach(p=>{const [k,v]=p.split('='); if(k)params[k]=decodeURIComponent(v||'');});
  document.querySelectorAll('.tabbar a').forEach(a=>a.classList.remove('active'));
  const tabFor={home:'home',films:'films',series:'series',poems:'poems',live:'live'}[parts[0]]||(parts[0]==='cat'?parts[1]:'more');
  const t=document.querySelector('.tabbar a[data-tab="'+tabFor+'"]');
  if(t) t.classList.add('active');
  window.scrollTo(0,0);
  const backBtn=document.getElementById('btn-back');
  if(backBtn) backBtn.hidden = (parts[0]==='home'||!parts[0]);
  if(parts[0]==='home'||!parts[0]) return viewHome2();
  if(parts[0]==='cat') return viewCat(parts[1]||'films',params);
  if(parts[0]==='series') return viewSeries(parts[1]);
  if(parts[0]==='scholar') return viewScholar(parts[1]);
  if(parts[0]==='reciter') return viewReciter(parts[1]);
  if(parts[0]==='shrine') return viewShrine();
  if(parts[0]==='talks') return viewTalks();
  if(parts[0]==='alawi') return viewAlawi();
  if(parts[0]==='home2') return viewHome2();
  if(parts[0]==='live') return viewLive();
  if(parts[0]==='index') return viewIndex();
  if(parts[0]==='favs') return viewFavs();
  if(parts[0]==='about') return viewAbout();
  if(parts[0]==='gallery') return viewGallery();
  return viewMore();
}
const _bb=document.getElementById('btn-back');
if(_bb) _bb.addEventListener('click',function(){
  if(!player.classList.contains('hide')){ closePlayer(); return; }
  if(history.length>1 && location.hash && location.hash!=='#/home'){ history.back(); }
  else { location.hash='#/home'; }
});
window.addEventListener('hashchange',route);

/* ---------- pwa / install ---------- */
const APK_URL='NourAlItra-1.0.apk';
const isStandalone=()=>(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=()=>/Android/i.test(navigator.userAgent);
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault(); deferredPrompt=e;});
window.addEventListener('appinstalled',()=>{const ib=$('#installbar'); if(ib) ib.remove();});
function installSheet(){
  const old=$('#install-sheet'); if(old) old.remove();
  const s=el('div','sheet install-sheet'); s.id='install-sheet';
  let body='';
  if(isIOS()){
    body=`<ol class="steps"><li>افتح التطبيق في متصفح <b>سفاري</b>.</li><li>اضغط زر المشاركة <b>⤴</b>.</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> ثم <b>«إضافة»</b>.</li></ol>`;
  } else if(isAndroid()){
    body=`<ol class="steps"><li>من كروم: قائمة <b>⋮</b> ثم <b>«تثبيت التطبيق»</b>.</li><li>أو نزّل ملف التثبيت مباشرة.</li></ol>
      <a class="btn gold wide" href="${APK_URL}" download>تحميل ملف APK (أندرويد)</a>
      <p class="muted small">أندرويد هيسأل: «تسمح بتثبيت التطبيقات من المتصفح؟» — اختار سماح.</p>`;
  } else {
    body=`<ol class="steps"><li>من كروم أو إيدج: أيقونة <b>التثبيت</b> في شريط العنوان.</li><li>أو نزّل ملف APK للأندرويد.</li></ol>
      <a class="btn gold wide" href="${APK_URL}" download>تحميل ملف APK (أندرويد)</a>`;
  }
  s.innerHTML=`<div class="sheet-head"><b>تثبيت نور العترة</b>
      <button class="icon-btn" id="install-close" type="button" aria-label="إغلاق"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
    <div class="install-body">${body}</div>`;
  document.body.appendChild(s);
  s.querySelector('#install-close').onclick=()=>s.remove();
  s.addEventListener('click',e=>{if(e.target===s)s.remove();});
}
function doInstall(){
  if(deferredPrompt){const p=deferredPrompt; deferredPrompt=null; p.prompt(); if(p.userChoice)p.userChoice.catch(()=>{}); return;}
  installSheet();
}
const topInstall=$('#btn-install');
if(topInstall){topInstall.classList.remove('hide'); topInstall.addEventListener('click',doInstall);}
if(isStandalone()&&topInstall) topInstall.classList.add('hide');
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}

const _setBtn=document.getElementById('btn-settings');
if(_setBtn) _setBtn.addEventListener('click',themeSheet);

/* ---------- boot ---------- */
applyTheme(load(STORE.theme,'gold'));
applyFont(load(STORE.font,'tajawal'));
applyRadius(load(STORE.radius,'soft'));
const sp=$('#splash');
if(sp&&/nosplash/.test(location.search)){sp.classList.add('gone'); sp.style.display='none';}
setTimeout(()=>{if(sp) sp.classList.add('gone');},1500);
route();
if(window.__booted) window.__booted();
})();

/* ---------- ad slot: WhatsApp lead form ---------- */
const AD_WA='201008615980';
function adLead(){
  const msg='أهلاً، عايز أعلن في تطبيق نور العترة.\n'
    +'الإعلان عن: \n'
    +'المدة: \n'
    +'الاسم: ';
  return 'https://wa.me/'+AD_WA+'?text='+encodeURIComponent(msg);
}
(function(){
  const b=document.getElementById('btn-adslot');
  if(b) b.addEventListener('click',function(){ window.open(adLead(),'_blank','noopener'); });
})();

/* Live paid ads: pick one per session, weighted by the ad's own weight. */
const SB_URL='https://vnverkhhlafpcwhrdmgz.supabase.co';
const SB_KEY='sb_publishable_ftpxafqY8hJyiBDuL0ycog_VI8otmmW';
function adPick(ads){
  const pool=[];
  ads.forEach(function(a){ const w=Math.max(1,Math.min(10,parseInt(a.weight||1,10))); for(let i=0;i<w;i++) pool.push(a); });
  if(!pool.length) return null;
  return pool[Math.floor(Math.random()*pool.length)];
}
async function loadAdSlot(){
  const slot=document.getElementById('adslot');
  if(!slot) return;
  try{
    let cached=null;
    try{ cached=JSON.parse(sessionStorage.getItem('adpick')||'null'); }catch(e){}
    if(cached && cached.ends_at && new Date(cached.ends_at)>new Date()){ renderAd(cached); return; }
    const now=new Date().toISOString();
    const r=await fetch(SB_URL+'/rest/v1/ads?select=id,title,advertiser,image_url,link_url,ends_at,weight&active=eq.true&starts_at=lte.'+now+'&ends_at=gt.'+now,{headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}});
    if(!r.ok) return;
    const ads=await r.json();
    const pick=adPick(Array.isArray(ads)?ads:[]);
    if(pick){ try{ sessionStorage.setItem('adpick',JSON.stringify(pick)); }catch(e){} renderAd(pick); }
  }catch(e){}
}
function renderAd(a){
  const slot=document.getElementById('adslot');
  if(!slot||!a) return;
  const inner=slot.querySelector('.adslot-in');
  if(!inner) return;
  const media=a.image_url?'<img src="'+a.image_url+'" alt="" style="width:100%;border-radius:12px;margin-bottom:10px">':'';
  const head=a.title?'<div class="adslot-t">'+a.title+'</div>':'';
  const sub=a.advertiser?'<div class="adslot-s">'+a.advertiser+'</div>':'';
  const act=a.link_url?'<button class="adslot-b" type="button">اعرف أكثر</button>':'';
  inner.innerHTML='<div class="adslot-k">إعلان</div>'+media+head+sub+act;
  const btn=inner.querySelector('.adslot-b');
  if(btn&&a.link_url) btn.addEventListener('click',function(){ window.open(a.link_url,'_blank','noopener'); });
}
document.addEventListener('DOMContentLoaded',loadAdSlot);
if(document.readyState!=='loading') loadAdSlot();
