/* نور العترة — اتجاه القبلة
   ملف مستقل: window.NourQibla.bearing(lat,lon) للزاوية، و window.NourQibla.mount(el,{lat,lon,place})
   بتحط البوصلة جوه أي عنصر. بتربط نفسها بشاشة مواقيت الصلاة لو موجودة
   عن طريق NIPrayer.attachQibla. كل الحساب على الجهاز، مفيش أي طلب شبكة. */
(function(){
  'use strict';
  var KAABA={lat:21.422487,lon:39.826206};
  var CITIES=[
    {n:'القاهرة',lat:30.0444,lon:31.2357},
    {n:'المنصورة',lat:31.0409,lon:31.3785},
    {n:'الإسكندرية',lat:31.2001,lon:29.9187},
    {n:'النجف الأشرف',lat:32.0000,lon:44.3333},
    {n:'كربلاء المقدسة',lat:32.6167,lon:44.0333},
    {n:'بغداد',lat:33.3152,lon:44.3661},
    {n:'بيروت',lat:33.8938,lon:35.5018},
    {n:'لندن',lat:51.5072,lon:-0.1276}
  ];
  function toRad(d){return d*Math.PI/180;}
  function toDeg(r){return r*180/Math.PI;}

  function bearing(lat,lon){
    var p1=toRad(lat),p2=toRad(KAABA.lat),dl=toRad(KAABA.lon-lon);
    var y=Math.sin(dl);
    var x=Math.cos(p1)*Math.tan(p2)-Math.sin(p1)*Math.cos(dl);
    return (toDeg(Math.atan2(y,x))+360)%360;
  }
  function distance(lat,lon){
    var R=6371,p1=toRad(lat),p2=toRad(KAABA.lat),dp=p2-p1,dl=toRad(KAABA.lon-lon);
    var a=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)*Math.sin(dl/2);
    return Math.round(2*R*Math.asin(Math.sqrt(a)));
  }
  function compassWord(deg){
    var names=['الشمال','شمال شرق','الشرق','جنوب شرق','الجنوب','جنوب غرب','الغرب','شمال غرب'];
    return names[Math.round(deg/45)%8];
  }

  /* بوصلة واحدة لكل الصفحة: مستمع واحد على window، وكل نسخة معروضة بتتسجل عليه */
  var compass={on:false,heading:null,got:false,absolute:false,subs:[]};
  function notify(){
    for(var i=0;i<compass.subs.length;i++){ try{ compass.subs[i](compass.heading); }catch(e){} }
  }
  function onOrient(e){
    var hd=null;
    if(typeof e.webkitCompassHeading==='number' && !isNaN(e.webkitCompassHeading)) hd=e.webkitCompassHeading;
    else if(typeof e.alpha==='number' && (e.absolute===true || compass.absolute)) hd=(360-e.alpha)%360;
    if(hd==null || isNaN(hd)) return;
    if(e.absolute===true) compass.absolute=true;
    compass.got=true;
    if(compass.heading==null) compass.heading=hd;
    else {
      var d=((hd-compass.heading+540)%360)-180;
      compass.heading=(compass.heading+d*0.28+360)%360;
    }
    notify();
  }
  function listen(){
    if(compass.on) return;
    compass.on=true;
    window.addEventListener('deviceorientationabsolute',onOrient,true);
    window.addEventListener('deviceorientation',onOrient,true);
  }
  /* الإذن لازم ييجي من ضغطة، مش من تحميل الصفحة (سفاري على iOS) */
  function askCompass(){
    if(typeof DeviceOrientationEvent==='undefined') return Promise.resolve('unsupported');
    if(typeof DeviceOrientationEvent.requestPermission==='function'){
      return DeviceOrientationEvent.requestPermission().then(function(r){
        if(r!=='granted') return 'denied';
        listen(); return 'ok';
      }).catch(function(){ return 'denied'; });
    }
    listen(); return Promise.resolve('ok');
  }

  function pickCity(o){
    if(!o) return null;
    var lat=(o.lat!=null?o.lat:(o.latitude!=null?o.latitude:o.la));
    var lon=(o.lon!=null?o.lon:(o.lng!=null?o.lng:(o.longitude!=null?o.longitude:o.lo)));
    if(typeof lat!=='number' || typeof lon!=='number') return null;
    var name=o.name||o.n||o.place||o.label||o.city||o.title||'مدينتك';
    return {lat:lat,lon:lon,n:name};
  }

  function mount(box,opts){
    if(!box) return null;
    opts=opts||{};
    var city=pickCity(opts.city)||pickCity(opts);
    var st={lat:null,lon:null,place:'',bear:null,dist:null,heading:null,sub:null};

    var wrap=document.createElement('div');
    wrap.className='qib';
    wrap.innerHTML=
      '<div class="qib-top">'+
        '<div class="qib-num"><b class="qib-deg">—</b><span>درجة من الشمال</span></div>'+
        '<div class="qib-where">جارٍ الحساب…</div>'+
      '</div>'+
      '<div class="qib-dial">'+
        '<div class="qib-rose">'+
          '<span class="qib-c qn">ش</span><span class="qib-c qe">ق</span><span class="qib-c qs">ج</span><span class="qib-c qw">غ</span>'+
          '<div class="qib-arrow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l5 18-5-4-5 4z" fill="currentColor"/></svg></div>'+
        '</div>'+
        '<div class="qib-hub"></div>'+
      '</div>'+
      '<p class="qib-hint">لف بالموبايل لحد ما السهم يطلع لفوق.</p>'+
      '<div class="qib-actions">'+
        '<button class="btn gold qib-start" type="button">تشغيل البوصلة</button>'+
        '<button class="btn ghost qib-loc" type="button">موقعي الحالي</button>'+
      '</div>'+
      '<p class="qib-note">الزاوية الرقمية فوق صح حتى لو البوصلة مش متاحة: خُد الشمال من أي بوصلة عادية ولف بمقدار الزاوية. الحساب كله على جهازك.</p>';
    box.appendChild(wrap);

    var degEl=wrap.querySelector('.qib-deg');
    var whereEl=wrap.querySelector('.qib-where');
    var rose=wrap.querySelector('.qib-rose');
    var arrow=wrap.querySelector('.qib-arrow');
    var hint=wrap.querySelector('.qib-hint');
    var startBtn=wrap.querySelector('.qib-start');
    var locBtn=wrap.querySelector('.qib-loc');

    function alive(){ return wrap.isConnected!==false && document.body.contains(wrap); }
    function paint(){
      if(st.bear==null || !alive()) return;
      degEl.textContent=String(Math.round(st.bear));
      arrow.style.transform='rotate('+st.bear+'deg)';
      var hd=(st.heading==null?0:st.heading);
      rose.style.transform='rotate('+(-hd)+'deg)';
    }
    function setPos(lat,lon,place){
      st.lat=lat; st.lon=lon; st.place=place;
      st.bear=bearing(lat,lon); st.dist=distance(lat,lon);
      whereEl.innerHTML=place+' · القبلة '+compassWord(st.bear)+' · '+st.dist+' كم للكعبة';
      paint();
    }
    function onHeading(hd){
      if(hd==null) return;
      st.heading=hd;
      paint();
      if(st.bear!=null) hint.textContent='البوصلة شغالة. لف بالموبايل لحد ما السهم يطلع لفوق.';
    }

    startBtn.addEventListener('click',function(){
      askCompass().then(function(r){
        if(r==='ok'){
          startBtn.classList.add('hide');
          st.sub=onHeading; compass.subs.push(onHeading);
          if(compass.heading!=null) onHeading(compass.heading);
          setTimeout(function(){
            if(!compass.got) hint.textContent='الجهاز مش بيبعت قراءة بوصلة. استخدم الزاوية الرقمية '+(st.bear==null?'':Math.round(st.bear)+'°')+' من الشمال.';
          },2600);
        } else if(r==='denied'){
          hint.textContent='الإذن مرفوض. البديل هو الزاوية الرقمية '+(st.bear==null?'':Math.round(st.bear)+'°')+' من الشمال.';
        } else {
          hint.textContent='المتصفح ده مفيهوش بوصلة. استخدم الزاوية الرقمية '+(st.bear==null?'':Math.round(st.bear)+'°')+' من الشمال.';
        }
      });
    });
    locBtn.addEventListener('click',function(){
      if(!navigator.geolocation){ hint.textContent='المتصفح مش بيدعم تحديد الموقع.'; return; }
      locBtn.disabled=true;
      navigator.geolocation.getCurrentPosition(function(p){
        locBtn.disabled=false;
        setPos(p.coords.latitude,p.coords.longitude,'موقعك الحالي');
      },function(err){
        locBtn.disabled=false;
        hint.textContent=(err&&err.code===1?'إذن الموقع مرفوض':'مقدرناش ناخد موقعك')+' — بنحسب من '+st.place+'.';
      },{enableHighAccuracy:true,timeout:12000,maximumAge:600000});
    });

    if(city) setPos(city.lat,city.lon,city.n);
    else if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition(function(p){
        setPos(p.coords.latitude,p.coords.longitude,'موقعك الحالي');
      },function(){
        setPos(CITIES[0].lat,CITIES[0].lon,CITIES[0].n);
        hint.textContent='مقدرناش ناخد موقعك — بنحسب من '+CITIES[0].n+'.';
      },{enableHighAccuracy:true,timeout:12000,maximumAge:600000});
    } else {
      setPos(CITIES[0].lat,CITIES[0].lon,CITIES[0].n);
    }
    return {wrap:wrap};
  }

  /* الربط بشاشة مواقيت الصلاة: الشاشة بتحط المكان، إحنا بنحط البوصلة جواه */
  function hookPrayer(){
    var P=window.NIPrayer;
    if(!P || typeof P.attachQibla!=='function') return false;
    P.attachQibla(function(slot,city){
      if(!slot) return;
      try{ slot.innerHTML=''; }catch(e){}
      mount(slot,{city:city});
    });
    return true;
  }
  function bootHook(){
    if(hookPrayer()) return;
    var n=0;
    var t=setInterval(function(){
      if(hookPrayer() || ++n>12) clearInterval(t);
    },500);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bootHook);
  else bootHook();

  window.NourQibla={mount:mount,bearing:bearing,distance:distance,KAABA:KAABA,cities:CITIES};
})();
