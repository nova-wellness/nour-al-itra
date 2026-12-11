(function(){
'use strict';
const LIB = window.LIB || {};
const CATS = {
  films:{title:'أفلام', sub:'أفلام سينمائية عن أهل البيت والأنبياء، مدبلجة ومترجمة للعربية'},
  poems:{title:'قصائد ولطميات', sub:'من القنوات الرسمية للرواديد'},
  duas:{title:'أدعية وزيارات', sub:'أدعية وزيارات بصوت القراء'},
  lectures:{title:'مجالس ومنبر', sub:'محاضرات ومجالس حسينية'}
};
const STORE = {fav:'ni_favs', hist:'ni_hist'};

/* ---------- helpers ---------- */
const $ = (s,r)=> (r||document).querySelector(s);
const el = (tag,cls,html)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e;};
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const thumb = (id,q)=> `https://i.ytimg.com/vi/${id}/${q||'hqdefault.jpg'}`;
function load(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

/* ---------- index ---------- */
const IDX = {};
function addItem(it,cat,extra){
  if(!it || !it.id) return;
  IDX[it.id] = Object.assign({id:it.id,t:it.t,ch:it.ch,d:it.d,s:it.s||0,cat:cat}, extra||{});
}
(LIB.films||[]).forEach(it=>addItem(it,'films'));
(LIB.poems||[]).forEach(it=>addItem(it,'poems'));
(LIB.duas||[]).forEach(it=>addItem(it,'duas'));
(LIB.lectures||[]).forEach(it=>addItem(it,'lectures'));
(LIB.series||[]).forEach(s=>s.eps.forEach(e=>addItem({id:e.id,t:e.t,ch:s.ch,d:e.d},'series',{seriesId:s.id,n:e.n})));
const TOTAL = Object.keys(IDX).length;
const SERIES = LIB.series||[];

/* ---------- card ---------- */
function card(id,opts){
  const it = IDX[id]; if(!it) return el('div');
  opts = opts||{};
  const a = el('article','card');
  a.dataset.id = id;
  let badge = '';
  if(it.cat==='series') badge = `<span class="badge series">مسلسل · ح ${it.n}</span>`;
  else if(opts.badge) badge = `<span class="badge">${esc(opts.badge)}</span>`;
  a.innerHTML = `<div class="thumb"><img loading="lazy" src="${thumb(id)}" alt="${esc(it.t)}">${it.d?`<span class="dur">${esc(it.d)}</span>`:''}${badge}</div>
    <h3>${esc(it.t)}</h3><p>${esc(it.ch||'')}</p>`;
  a.addEventListener('click',()=>play(id));
  return a;
}
function seriesCard(s){
  const a = el('article','card');
  a.innerHTML = `<div class="thumb"><img loading="lazy" src="${thumb(s.cover,'hqdefault.jpg')}" alt="${esc(s.name)}"><span class="badge series">مسلسل</span></div>
    <h3>${esc(s.name)}</h3><p>${s.eps.length} حلقة</p>`;
  a.addEventListener('click',()=>{location.hash='#/series/'+s.id;});
  return a;
}
function rail(items){
  const r = el('div','rail');
  items.forEach(x=> r.appendChild(x));
  return r;
}
function sectionHead(title,moreHref){
  const d = el('div','section-head');
  d.innerHTML = `<h2><span></span>${esc(title)}</h2>` + (moreHref?`<a href="${moreHref}">الكل</a>`:'');
  return d;
}

/* ---------- views ---------- */
const app = $('#app');
function clear(){ app.innerHTML=''; }

function viewHome(){
  clear();
  const feat = [];
  const byId = id => IDX[id] || {};
  ['zqZ4X_SiccU','U_FESEIBa1Q','QS0TECOFgFE','xNjUpwMgRM8','VfQU2eIHtKI','KiiuIZtylCA'].forEach(id=>{ if(IDX[id]) feat.push(id); });
  SERIES.slice(0,3).forEach(s=>{ if(s.cover) feat.push(s.cover); });

  const hero = el('section','hero');
  hero.innerHTML = `<img class="hero-img" id="hero-img" alt=""><div class="hero-body">
      <div class="hero-tags" id="hero-tags"></div>
      <h1 id="hero-title"></h1><p id="hero-sub"></p>
      <div class="hero-actions"><button class="btn gold" id="hero-play" type="button">
        <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg> شاهد الآن</button>
        <a class="btn ghost" id="hero-more" href="#/home">تفاصيل</a></div>
    </div>`;
  app.appendChild(hero);
  const dots = el('div','hero-dots'); app.appendChild(dots);
  let hi=0;
  function paintHero(){
    const id = feat[hi % feat.length]; const it = byId(id);
    const ser = SERIES.find(s=>s.cover===id);
    $('#hero-img').src = thumb(id,'maxresdefault.jpg');
    $('#hero-img').onerror = function(){ this.onerror=null; this.src = thumb(id,'hqdefault.jpg'); };
    $('#hero-title').textContent = ser? ser.name : (it.t||'');
    $('#hero-tags').innerHTML = ser? `<span class="tag hot">مسلسل</span><span class="tag">${ser.eps.length} حلقة</span><span class="tag">${esc(ser.ch||'')}</span>`
      : `<span class="tag hot">فيلم</span>${it.d?`<span class="tag">${esc(it.d)}</span>`:''}<span class="tag">${esc(it.ch||'')}</span>`;
    $('#hero-sub').textContent = ser? (ser.desc||'') : 'مشاهدة كاملة عبر القناة الرسمية على يوتيوب.';
    $('#hero-play').onclick = ()=> ser? (location.hash='#/series/'+ser.id) : play(id);
    $('#hero-more').onclick = (e)=>{ if(ser){e.preventDefault(); location.hash='#/series/'+ser.id;} };
    dots.innerHTML = feat.map((_,i)=>`<i class="${i===hi%feat.length?'on':''}"></i>`).join('');
  }
  if(feat.length){ paintHero(); setInterval(()=>{hi++; paintHero();}, 6500); }

  const hist = load(STORE.hist,[]).filter(h=>IDX[h.id]).slice(0,10);
  if(hist.length){
    const s = el('section','section');
    s.appendChild(sectionHead('أكمل المشاهدة'));
    s.appendChild(rail(hist.map(h=>card(h.id))));
    app.appendChild(s);
  }
  const blocks = [
    ['أفلام مختارة', (LIB.films||[]).slice(0,12).map(x=>x.id), '#/cat/films'],
    ['مسلسلات', SERIES.map(s=>seriesCard(s)), '#/cat/series'],
    ['قصائد ولطميات', (LIB.poems||[]).slice(0,14).map(x=>x.id), '#/cat/poems'],
    ['أدعية وزيارات', (LIB.duas||[]).slice(0,12).map(x=>x.id), '#/cat/duas'],
    ['مجالس ومنبر', (LIB.lectures||[]).slice(0,10).map(x=>x.id), '#/cat/lectures']
  ];
  blocks.forEach(([title,items,href])=>{
    if(!items.length) return;
    const s = el('section','section');
    s.appendChild(sectionHead(title,href));
    s.appendChild(rail(items.map(x=> typeof x==='string'? card(x): x)));
    app.appendChild(s);
  });
  const note = el('div','note');
  note.innerHTML = `<b>${TOTAL}</b> مادة للعرض، كلها تُشغَّل من القنوات الرسمية على يوتيوب. التطبيق لا يستضيف أي ملف فيديو ولا يخزّنه.`;
  app.appendChild(note);
}

function viewCat(key){
  clear();
  if(key==='series'){
    const head = el('div','page-head');
    head.innerHTML = `<h1>مسلسلات</h1><p>مسلسلات كاملة مدبلجة عن أهل البيت وسيرتهم</p>`;
    app.appendChild(head);
    const g = el('div','grid');
    SERIES.forEach(s=>{
      const c = seriesCard(s);
      c.addEventListener('click',()=>{location.hash='#/series/'+s.id;});
      g.appendChild(c);
    });
    app.appendChild(g);
    return;
  }
  const meta = CATS[key] || {title:key,sub:''};
  const list = (LIB[key]||[]);
  const head = el('div','page-head');
  head.innerHTML = `<h1>${esc(meta.title)}</h1><p>${esc(meta.sub)}</p>`;
  app.appendChild(head);

  const chans = [];
  list.forEach(x=>{ if(x.ch && chans.indexOf(x.ch)<0) chans.push(x.ch); });
  let active = 'الكل';
  if(chans.length>1){
    const f = el('div','filters');
    ['الكل'].concat(chans).forEach(c=>{
      const b = el('button', c===active?'on':'', esc(c));
      b.type='button';
      b.addEventListener('click',()=>{
        active=c;
        Array.from(f.children).forEach(x=>x.classList.toggle('on', x.textContent===c));
        paint();
      });
      f.appendChild(b);
    });
    app.appendChild(f);
  }
  const g = el('div','grid'); app.appendChild(g);
  function paint(){
    g.innerHTML='';
    list.filter(x=> active==='الكل' || x.ch===active).forEach(x=> g.appendChild(card(x.id)));
  }
  paint();
}

function viewSeries(id){
  const s = SERIES.find(x=>x.id===id);
  clear();
  if(!s){ location.hash='#/cat/series'; return; }
  const hero = el('section','series-hero');
  hero.innerHTML = `<img src="${thumb(s.cover,'maxresdefault.jpg')}" alt="${esc(s.name)}" onerror="this.src='${thumb(s.cover)}'">
    <div class="in"><h1>${esc(s.name)}</h1><p>${esc(s.desc||'')}</p>
    <div class="hero-actions"><button class="btn gold" type="button" id="start-series">
      <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg> ابدأ من الحلقة ${s.eps[0].n}</button>
      <span class="tag">${s.eps.length} حلقة</span><span class="tag">${esc(s.ch||'')}</span></div></div>`;
  app.appendChild(hero);
  const head = el('div','section-head'); head.style.padding='14px 16px 0';
  head.innerHTML = '<h2><span></span>الحلقات</h2>';
  app.appendChild(head);
  const eps = el('div','eps');
  s.eps.forEach(e=>{
    const b = el('button','', 'ح '+e.n); b.type='button';
    b.title = e.t;
    b.addEventListener('click',()=>play(e.id));
    eps.appendChild(b);
  });
  app.appendChild(eps);
  $('#start-series').addEventListener('click',()=>play(s.eps[0].id));
}

function viewMore(){
  clear();
  const head = el('div','page-head');
  head.innerHTML = `<h1>المزيد</h1><p>أقسام ومعلومات</p>`;
  app.appendChild(head);
  const list = el('div','more-list');
  const rows = [
    ['#/cat/duas','أدعية وزيارات','أدعية كميل، زيارة عاشوراء، الزيارة الجامعة'],
    ['#/cat/lectures','مجالس ومنبر','محاضرات ومجالس حسينية'],
    ['#/favs','المفضلة','ما حفظته للرجوع إليه'],
    ['#/about','عن التطبيق','المصادر وطريقة العمل']
  ];
  rows.forEach(([href,t,s])=>{
    const a = el('a','', `<div>${esc(t)}<div class="muted">${esc(s)}</div></div><div>‹</div>`);
    a.href = href; list.appendChild(a);
  });
  const b1 = el('button','', '<div>مشاركة التطبيق<div class="muted">أرسل الرابط لمن تحب</div></div><div>›</div>');
  b1.type='button'; b1.addEventListener('click',shareApp); list.appendChild(b1);
  const b2 = el('button','', '<div>تثبيت على الشاشة الرئيسية<div class="muted">يعمل كتطبيق مستقل</div></div><div>›</div>');
  b2.type='button'; b2.addEventListener('click',()=>{ if(deferredPrompt) deferredPrompt.prompt(); else alert('من قائمة المتصفح: إضافة إلى الشاشة الرئيسية'); });
  list.appendChild(b2);
  app.appendChild(list);
}

function viewFavs(){
  clear();
  const head = el('div','page-head');
  head.innerHTML = `<h1>المفضلة</h1><p>محفوظة على جهازك</p>`;
  app.appendChild(head);
  const favs = load(STORE.fav,[]).filter(id=>IDX[id]);
  if(!favs.length){ app.appendChild(el('div','empty','لا يوجد شيء في المفضلة بعد.<br>افتح أي مادة واضغط «أضف للمفضلة».')); return; }
  const g = el('div','grid'); favs.forEach(id=>g.appendChild(card(id))); app.appendChild(g);
}

function viewAbout(){
  clear();
  const head = el('div','page-head');
  head.innerHTML = `<h1>عن التطبيق</h1><p>نور العترة — الإصدار 1.0</p>`;
  app.appendChild(head);
  const n = el('div','note');
  n.innerHTML = `تطبيق <b>نور العترة</b> يجمع أفلاماً ومسلسلات وقصائد ولطميات وأدعية وزيارات في مكان واحد.<br><br>
  <b>المصادر:</b> كل المواد تُعرض من قنواتها الرسمية على يوتيوب (سلام ميديا، نورا دراما، إشراق، قناة كربلاء، العتبة العباسية، والقنوات الرسمية للرواديد). التطبيق لا يستضيف ملفات فيديو ولا يعيد نشرها، والمشاهدة تُحتسب للقناة صاحبة الحق.<br><br>
  <b>عدد المواد:</b> ${TOTAL} مادة، منها ${SERIES.length} مسلسلات.<br><br>
  <b>الخصوصية:</b> لا حسابات ولا تسجيل. المفضلة وسجل المشاهدة محفوظان على جهازك فقط.`;
  app.appendChild(n);
}

/* ---------- search ---------- */
const sheet = $('#search-sheet'), sInput = $('#search-input'), sRes = $('#search-results');
function norm(s){ return String(s||'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'').toLowerCase(); }
function doSearch(q){
  sRes.innerHTML='';
  const nq = norm(q).trim();
  if(!nq) return;
  const hits = Object.keys(IDX).filter(id=>{ const it=IDX[id]; return norm(it.t).includes(nq) || norm(it.ch).includes(nq); }).slice(0,60);
  if(!hits.length){ sRes.appendChild(el('div','empty','لا نتائج. جرّب كلمة أخرى.')); return; }
  hits.forEach(id=>sRes.appendChild(card(id)));
}
sInput.addEventListener('input', e=>doSearch(e.target.value));
$('#btn-search').addEventListener('click',()=>{ sheet.classList.remove('hide'); setTimeout(()=>sInput.focus(),80); });
$('#btn-search-close').addEventListener('click',()=>{ sheet.classList.add('hide'); sInput.value=''; sRes.innerHTML=''; });

/* ---------- player ---------- */
const player = $('#player'), frame = $('#player-frame');
let current = null;
function play(id){
  const it = IDX[id]; if(!it) return;
  current = id;
  sheet.classList.add('hide');
  player.classList.remove('hide');
  document.body.style.overflow='hidden';
  frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&hl=ar&cc_lang_pref=ar`;
  $('#player-title').textContent = it.ch||'';
  $('#player-name').textContent = it.t;
  $('#player-sub').textContent = (it.d? it.d+' · ':'') + (it.ch||'');
  $('#btn-yt').href = 'https://www.youtube.com/watch?v='+id;
  const favs = load(STORE.fav,[]);
  $('#btn-fav').textContent = favs.indexOf(id)>=0? '★ في المفضلة' : 'أضف للمفضلة';
  const s = it.seriesId? SERIES.find(x=>x.id===it.seriesId) : null;
  const nextBtn = $('#btn-next'), strip = $('#player-eps');
  strip.innerHTML='';
  if(s){
    const i = s.eps.findIndex(e=>e.id===id);
    const nx = s.eps[i+1];
    if(nx){ nextBtn.classList.remove('hide'); nextBtn.textContent = 'الحلقة التالية · ح '+nx.n; nextBtn.onclick=()=>play(nx.id); }
    else nextBtn.classList.add('hide');
    s.eps.forEach(e=>{
      const b = el('button', e.id===id?'on':'', 'ح '+e.n); b.type='button';
      b.addEventListener('click',()=>play(e.id)); strip.appendChild(b);
    });
    setTimeout(()=>{ const on=strip.querySelector('button.on'); if(on) on.scrollIntoView({inline:'center',block:'nearest'}); },100);
  } else nextBtn.classList.add('hide');
  const hist = load(STORE.hist,[]).filter(h=>h.id!==id);
  hist.unshift({id:id,ts:Date.now()});
  save(STORE.hist, hist.slice(0,40));
}
$('#btn-player-close').addEventListener('click',closePlayer);
function closePlayer(){
  player.classList.add('hide'); frame.src=''; document.body.style.overflow='';
  if(location.hash.indexOf('#/home')===0) viewHome();
}
$('#btn-fav').addEventListener('click',()=>{
  if(!current) return;
  let favs = load(STORE.fav,[]);
  if(favs.indexOf(current)>=0){ favs = favs.filter(x=>x!==current); $('#btn-fav').textContent='أضف للمفضلة'; }
  else { favs.unshift(current); $('#btn-fav').textContent='★ في المفضلة'; }
  save(STORE.fav,favs);
});
$('#btn-player-share').addEventListener('click',()=>{
  if(!current) return;
  const it = IDX[current];
  const data = {title:it.t, text:it.t+' — نور العترة', url:'https://www.youtube.com/watch?v='+current};
  if(navigator.share) navigator.share(data).catch(()=>{});
  else window.open(data.url,'_blank');
});
function shareApp(){
  const data={title:'نور العترة', text:'أفلام ومسلسلات وقصائد ولطميات — تطبيق نور العترة', url:location.href.split('#')[0]};
  if(navigator.share) navigator.share(data).catch(()=>{});
  else window.prompt('انسخ الرابط:', data.url);
}

/* ---------- router ---------- */
function route(){
  const h = location.hash || '#/home';
  const parts = h.replace('#/','').split('/');
  document.querySelectorAll('.tabbar a').forEach(a=>a.classList.remove('active'));
  const tabFor = {home:'home',films:'films',series:'series',poems:'poems'}[parts[0]] || (parts[0]==='cat'? parts[1] : (parts[0]==='series'?'series':'more'));
  const t = document.querySelector('.tabbar a[data-tab="'+tabFor+'"]');
  if(t) t.classList.add('active');
  window.scrollTo(0,0);
  if(parts[0]==='home'||!parts[0]) return viewHome();
  if(parts[0]==='cat') return viewCat(parts[1]||'films');
  if(parts[0]==='series') return viewSeries(parts[1]);
  if(parts[0]==='favs') return viewFavs();
  if(parts[0]==='about') return viewAbout();
  return viewMore();
}
window.addEventListener('hashchange',route);

/* ---------- pwa ---------- */
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); deferredPrompt=e; $('#btn-install').classList.remove('hide'); });
$('#btn-install').addEventListener('click',()=>{ if(deferredPrompt){ deferredPrompt.prompt(); deferredPrompt=null; $('#btn-install').classList.add('hide'); }});
if('serviceWorker' in navigator){ window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{})); }

/* ---------- boot ---------- */
const sp=$('#splash');
if(sp && /nosplash/.test(location.search)){ sp.classList.add('gone'); sp.style.display='none'; }
setTimeout(()=>{ if(sp) sp.classList.add('gone'); }, 1500);
route();
})();
