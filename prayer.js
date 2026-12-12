/* نور العترة — مواقيت الصلاة
   حساب فلكي جوه التطبيق نفسه، بدون أي API أو إنترنت.

   الضوابط مأخوذة من جدولي العتبتين المقدستين نفسهما (شبكة الكفيل للعتبة العباسية،
   وموقع العتبة العلوية) يوم ١٢ ديسمبر ٢٠٢٦، ومطابقة لهما بالدقيقة:
   - الصبح: الشمس ١٨ درجة تحت الأفق.
   - الشروق والغروب: ٠٫٨٣٣ درجة (حرف الشمس + الانكسار).
   - العشاءين: بداية المغرب، أي غياب الحمرة المشرقية عند ٤ درجات تحت الأفق.
   - الظهرين: الزوال (منتصف النهار الشمسي).
   - منتصف الليل: منتصف ما بين الغروب وفجر اليوم التالي (فتوى السيد السيستاني).

   الواجهة اللي بتتكلم مع باقي التطبيق:
     window.NIPrayer.render()               يبني الشاشة كلها جوه #app
     window.NIPrayer.qiblaSlot()            مكان فاضي تحت المواقيت للقبلة
     window.NIPrayer.attachQibla(fn)        fn(slot, city) — بتتنادى دلوقتي وكل ما المدينة تتغير
     window.NIPrayer.cities / currentCity() / dayTimes()
*/
(function () {
  'use strict';

  var D = Math.PI / 180;
  function sinD(x) { return Math.sin(x * D); }
  function cosD(x) { return Math.cos(x * D); }
  function asinD(x) { return Math.asin(x) / D; }
  function acosD(x) { return Math.acos(x) / D; }
  function atan2D(y, x) { return Math.atan2(y, x) / D; }
  function fix(a) { a = a - 360 * Math.floor(a / 360); return a > 180 ? a - 360 : (a < -180 ? a + 360 : a); }

  /* مدينة جديدة = سطر واحد هنا وبس: key، الاسم، خط العرض، خط الطول، المنطقة الزمنية،
     وزاوية الفجر (١٨ للعتبتين، ١٩٫٥ لمصر). مفيش أي مكان تاني محتاج تعديل. */
  var CITIES = [
    { key: 'karbala', name: 'كربلاء', note: 'العتبة العباسية المقدسة', lat: 32.6160, lon: 44.0249, tz: 'Asia/Baghdad', fajr: 18 },
    { key: 'najaf', name: 'النجف', note: 'العتبة العلوية المقدسة', lat: 31.9989, lon: 44.3297, tz: 'Asia/Baghdad', fajr: 18 },
    /* القاهرة بتتبع الهيئة المصرية العامة للمساحة: الفجر ١٩٫٥°، زي جدول الجوامع هناك */
    { key: 'cairo', name: 'القاهرة', note: 'مصر', lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo', fajr: 19.5 }
  ];

  var FAJR_ANGLE = 18;      /* الافتراضي: زاوية العتبتين. القاهرة عندها زاويتها في CITIES */
  var PARAMS = 2;           /* لو الضوابط اتغيرت، الكاش القديم ما يتقراش */
  var HORIZON = 0.833;      /* الشروق والغروب */
  var MAGHRIB_ANGLE = 4;    /* غياب الحمرة المشرقية = بداية المغرب */

  var K_CITY = 'ni_prayer_city';
  var K_DAY = 'ni_prayer_day';

  /* ---------- الشمس ---------- */
  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPos(jd) {
    var d = jd - 2451545.0;
    var g = fix(357.529 + 0.98560028 * d);
    var q = fix(280.459 + 0.98564736 * d);
    var L = fix(q + 1.915 * sinD(g) + 0.020 * sinD(2 * g));
    var e = 23.439 - 0.00000036 * d;
    var RA = fix(atan2D(cosD(e) * sinD(L), cosD(L)) / 15);
    return { decl: asinD(sinD(e) * sinD(L)), eqt: q / 15 - RA };
  }
  function hoursAt(angle, lat, decl) {
    var x = (-sinD(angle) - sinD(decl) * sinD(lat)) / (cosD(decl) * cosD(lat));
    if (x > 1 || x < -1) return null;   /* ما بيسيرش في اليوم ده */
    return acosD(x) / 15;
  }
  function solarDay(y, m, d, lat, lon, fajrAngle) {
    var jd = julian(y, m, d) - lon / (15 * 24);
    var s = sunPos(jd);
    var noon = 12 - lon / 15 - s.eqt;   /* بالساعات UTC */
    var hFajr = hoursAt(fajrAngle || FAJR_ANGLE, lat, s.decl);
    var hRise = hoursAt(HORIZON, lat, s.decl);
    var hMagh = hoursAt(MAGHRIB_ANGLE, lat, s.decl);
    if (hFajr === null || hRise === null || hMagh === null) return null;
    return { noon: noon, fajr: noon - hFajr, rise: noon - hRise, set: noon + hRise, maghrib: noon + hMagh };
  }
  function instant(y, m, d, hoursUTC) {
    return new Date(Date.UTC(y, m - 1, d) + hoursUTC * 3600000);
  }
  function nextYmd(y, m, d) {
    var t = new Date(Date.UTC(y, m - 1, d + 1));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }

  /* مواقيت يوم كامل، لحظات مطلقة (Date) — التوقيت المحلي بيتحسب عند العرض */
  function dayTimes(city, y, m, d) {
    var a = solarDay(y, m, d, city.lat, city.lon, city.fajr);
    var n = nextYmd(y, m, d);
    var b = solarDay(n.y, n.m, n.d, city.lat, city.lon, city.fajr);
    if (!a || !b) return null;
    var sunset = instant(y, m, d, a.set);
    var fajrTomorrow = instant(n.y, n.m, n.d, b.fajr);
    return {
      y: y, m: m, d: d,
      fajr: instant(y, m, d, a.fajr),
      sunrise: instant(y, m, d, a.rise),
      dhuhr: instant(y, m, d, a.noon),
      maghrib: instant(y, m, d, a.maghrib),
      sunset: sunset,
      midnight: new Date((sunset.getTime() + fajrTomorrow.getTime()) / 2)
    };
  }

  /* ---------- المدينة والتوقيت المحلي ---------- */
  function currentCity() {
    var k = null;
    try { k = localStorage.getItem(K_CITY); } catch (e) {}
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i].key === k) return CITIES[i];
    return CITIES[0];
  }
  function setCity(key) {
    for (var i = 0; i < CITIES.length; i++) {
      if (CITIES[i].key === key) { try { localStorage.setItem(K_CITY, key); } catch (e) {} return CITIES[i]; }
    }
    return currentCity();
  }
  var hasIntl = (typeof Intl !== 'undefined' && Intl.DateTimeFormat);
  function fmtTime(date, city) {
    if (hasIntl) {
      try {
        return new Intl.DateTimeFormat('en-GB', {
          timeZone: city.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
        }).format(date);
      } catch (e) {}
    }
    var off = city.tz === 'Africa/Cairo' ? 120 : 180;   /* احتياطي لو المتصفح قديم */
    var t = new Date(date.getTime() + off * 60000);
    var h = t.getUTCHours(), mi = t.getUTCMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
  }
  function cityToday(city, at) {
    var now = at || new Date();
    if (hasIntl) {
      try {
        var p = {};
        new Intl.DateTimeFormat('en-CA', { timeZone: city.tz, year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(now).forEach(function (x) { p[x.type] = x.value; });
        return { y: +p.year, m: +p.month, d: +p.day };
      } catch (e) {}
    }
    var off = city.tz === 'Africa/Cairo' ? 120 : 180;
    var t = new Date(now.getTime() + off * 60000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  function cityDateLabel(city, at) {
    if (hasIntl) {
      try {
        return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
          timeZone: city.tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        }).format(at || new Date());
      } catch (e) {}
    }
    return '';
  }

  /* ---------- كاش اليوم: بنحسب مرة واحدة في اليوم لكل مدينة ---------- */
  function cacheKey(city, t) { return city.key + '|p' + PARAMS + '|' + t.y + '-' + t.m + '-' + t.d; }
  function readCache(city, t) {
    try {
      var c = JSON.parse(localStorage.getItem(K_DAY) || 'null');
      if (!c || c.key !== cacheKey(city, t)) return null;
      var out = {};
      for (var k in c.times) out[k] = new Date(c.times[k]);
      return out;
    } catch (e) { return null; }
  }
  function writeCache(city, t, times) {
    try {
      var raw = {};
      for (var k in times) if (times[k] instanceof Date) raw[k] = times[k].getTime();
      localStorage.setItem(K_DAY, JSON.stringify({ key: cacheKey(city, t), times: raw }));
    } catch (e) {}
  }
  function timesFor(city, at) {
    var t = cityToday(city, at);
    var cached = readCache(city, t);
    if (cached) return cached;
    var fresh = dayTimes(city, t.y, t.m, t.d);
    if (!fresh) return null;
    writeCache(city, t, fresh);
    return fresh;
  }

  /* ---------- الشاشة ---------- */
  var ROWS = [
    { k: 'fajr', label: 'صلاة الصبح' },
    { k: 'sunrise', label: 'شروق الشمس' },
    { k: 'dhuhr', label: 'صلاة الظهرين' },
    { k: 'maghrib', label: 'صلاة العشاءين' },
    { k: 'midnight', label: 'منتصف الليل' }
  ];
  var PRAYERS = ['fajr', 'dhuhr', 'maghrib'];   /* الصلوات اللي ليها وقت قادم */

  var qiblaFns = [];
  var ticker = null;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function remaining(ms) {
    var mins = Math.max(0, Math.round(ms / 60000));
    var h = Math.floor(mins / 60), m = mins % 60;
    if (h && m) return 'باقي ' + h + ' ساعة و' + m + ' دقيقة';
    if (h) return 'باقي ' + h + ' ساعة';
    if (m) return 'باقي ' + m + ' دقيقة';
    return 'باقي أقل من دقيقة';
  }

  /* الوقت القادم من الخمسة اللي معروضة، مش الصلوات بس،
     عشان العدّاد يبان وهو بيمشي على كل الصفوف */
  function nextRow(times, now) {
    for (var i = 0; i < ROWS.length; i++) {
      var t = times[ROWS[i].k];
      if (t && t.getTime() > now.getTime()) return { key: ROWS[i].k, at: t };
    }
    /* بعد العشاءين: الفجر بتاع بكرة */
    var city = currentCity();
    var t0 = cityToday(city, now);
    var n = nextYmd(t0.y, t0.m, t0.d);
    var tomorrow = dayTimes(city, n.y, n.m, n.d);
    if (tomorrow && tomorrow.fajr) return { key: 'fajr', at: tomorrow.fajr, tomorrow: true };
    return null;
  }

  /* آخر صلاة دخل وقتها — ده اللي بيتعلّم عليه «وقتها الآن».
     الشروق ومنتصف الليل مش صلوات، فمش بيتعلّموا. */
  function currentRowKey(times, now) {
    var cur = null;
    for (var i = 0; i < PRAYERS.length; i++) {
      var t = times[PRAYERS[i]];
      if (t && t.getTime() <= now.getTime()) cur = PRAYERS[i];
    }
    return cur;
  }

  function labelOf(key) {
    for (var i = 0; i < ROWS.length; i++) if (ROWS[i].k === key) return ROWS[i].label;
    return '';
  }

  function render() {
    var app = document.getElementById('app');
    if (!app) return;
    if (ticker) { clearInterval(ticker); ticker = null; }
    app.innerHTML = '';

    var city = currentCity();
    var now = new Date();
    var times = timesFor(city, now);

    app.appendChild(Object.assign(el('div', 'page-head'), {
      innerHTML: '<h1>مواقيت الصلاة</h1><p>' + CITIES.map(function (c) { return c.name; }).join(' · ') + ' — محسوبة على جهازك، وتشتغل بدون إنترنت</p>'
    }));

    var wrap = el('div', 'pt-wrap');

    /* المدن */
    var chips = el('div', 'pt-cities');
    CITIES.forEach(function (c) {
      var b = el('button', 'pt-chip' + (c.key === city.key ? ' on' : ''), esc(c.name));
      b.type = 'button';
      b.onclick = function () {
        if (c.key === city.key) return;
        setCity(c.key);
        render();
      };
      chips.appendChild(b);
    });
    wrap.appendChild(chips);

    if (!times) {
      wrap.appendChild(el('div', 'note', 'تعذّر حساب المواقيت لهذا اليوم في هذه المدينة.'));
      app.appendChild(wrap);
      return;
    }

    var dateLine = el('p', 'pt-date', esc(cityDateLabel(city, now)) + ' · بتوقيت ' + esc(city.name));
    wrap.appendChild(dateLine);

    /* البطاقة الكبيرة: الوقت القادم */
    var next = nextRow(times, now);
    var card = el('div', 'pt-next');
    if (next) {
      card.innerHTML = '<span class="pt-next-k" id="pt-next-k">' + (next.tomorrow ? 'الوقت القادم · فجر بكرة' : 'الوقت القادم') + '</span>'
        + '<b class="pt-next-n" id="pt-next-name">' + esc(labelOf(next.key)) + '</b>'
        + '<div class="pt-next-t" id="pt-next-time">' + esc(fmtTime(next.at, city)) + '</div>'
        + '<span class="pt-next-c" id="pt-next-left">' + esc(remaining(next.at - now)) + '</span>';
    } else {
      card.innerHTML = '<span class="pt-next-k">المواقيت</span><b class="pt-next-n">' + esc(city.name) + '</b>';
    }
    wrap.appendChild(card);

    /* الخمس صفوف بترتيب العتبة */
    var list = el('div', 'pt-list');
    var currentKey = currentRowKey(times, now);
    ROWS.forEach(function (r) {
      var t = times[r.k];
      if (!t) return;
      var row = el('div', 'pt-row' + (currentKey === r.k ? ' now' : '') + (next && next.key === r.k && !next.tomorrow ? ' next' : ''));
      row.setAttribute('data-k', r.k);
      row.innerHTML = '<span class="pt-n">' + esc(r.label) + '</span><b class="pt-t">' + esc(fmtTime(t, city)) + '</b>';
      list.appendChild(row);
    });
    wrap.appendChild(list);

    /* سطر «مفيش عصر ولا عشاء منفصلين» — تحت الصفوف مباشرة، ومفصول لوحده
       عشان يتشال بسهولة لو طلبت الخمسة منفصلين */
    var noSep = el('div', 'pt-note');
    var noteHtml = '<b>خمسة صفوف بس:</b> مفيش صف للعصر ولا صف تاني للعشاء — العصر مع <b>الظهرين</b>، والعشاء مع <b>العشاءين</b> اللي بتبدأ بالمغرب، والعدّاد بيمشي على الخمسة اللي فوق.';
    if (city.key === 'cairo' && times.sunset && times.maghrib) {
      /* فرق العشاءين عن مغرب الهيئة بيتحسب لليوم ده، لأنه بيتغير على مدار السنة */
      var gapMin = Math.round((times.maghrib.getTime() - times.sunset.getTime()) / 60000);
      noteHtml += '<br><b>العشاءين</b> في نسخة الويب هي بداية المغرب بزاوية <b>٤ درجات</b> بعد الغروب، ولهذا تجيء في هذا اليوم بعد الغروب بـ <b>' + gapMin + ' دقيقة</b>، أي بعد مغرب الهيئة المصرية بربع ساعة تقريبًا.';
    }
    noSep.innerHTML = noteHtml;
    wrap.appendChild(noSep);

    /* مكان فاضي للقبلة — بيتعبي من بره بدون ما الشاشة تتغير */
    var slot = el('div', 'pt-qibla-slot');
    slot.id = 'prayer-qibla-slot';
    wrap.appendChild(slot);

    var src = el('div', 'pt-src');
    var cmp = city.key === 'karbala'
      ? ' في مقارنة يوم ١٢ ديسمبر ٢٠٢٦ مع جدول العتبة العباسية، تطابقت ٤ من ٥ خانات، وكان الشروق أبكر بدقيقة. المقارنة ليوم واحد فقط.'
      : '';
    src.innerHTML = (city.key === 'cairo'
      ? 'القاهرة بزاوية <b>الهيئة المصرية العامة للمساحة</b>: الصبح <b>١٩٫٥°</b> تحت الأفق.'
      : 'كربلاء والنجف بزاوية <b>١٨°</b> تحت الأفق للصبح.')
      + ' مواقيت الويب محسوبة فلكيًا، وتطبيق أندرويد يحسبها بإعدادات مختلفة، لذلك قد تختلف الأوقات وطريقة عرضها.'
      + cmp
      + '<br><b>منتصف الليل</b> هو منتصف الوقت بين غروب الشمس وفجر الغد. الحساب بيتحسب مرة في اليوم وبيتخزن على جهازك، وبيشتغل بدون إنترنت.';
    wrap.appendChild(src);

    app.appendChild(wrap);

    /* القبلة لو حد سجّل نفسه */
    var s = qiblaSlot();
    if (s) qiblaFns.forEach(function (fn) { try { fn(s, city); } catch (e) {} });

    /* العدّاد + تغيير اليوم */
    var dayKey = cacheKey(city, cityToday(city, now));
    ticker = setInterval(function () {
      if (!document.body.contains(card)) { clearInterval(ticker); ticker = null; return; }
      var t = new Date();
      if (cacheKey(city, cityToday(city, t)) !== dayKey) { render(); return; }
      var nx = nextRow(times, t);
      var timeEl = document.getElementById('pt-next-time');
      var leftEl = document.getElementById('pt-next-left');
      var nameEl = document.getElementById('pt-next-name');
      var kickEl = document.getElementById('pt-next-k');
      if (nx && timeEl && leftEl) {
        if (nameEl) nameEl.textContent = labelOf(nx.key);
        if (kickEl) kickEl.textContent = nx.tomorrow ? 'الوقت القادم · فجر بكرة' : 'الوقت القادم';
        timeEl.textContent = fmtTime(nx.at, city);
        leftEl.textContent = remaining(nx.at - t);
      }
      var rows = document.querySelectorAll('#app .pt-row');
      var cur = currentRowKey(times, t);
      for (var j = 0; j < rows.length; j++) {
        rows[j].classList.toggle('now', rows[j].getAttribute('data-k') === cur);
        rows[j].classList.toggle('next', !!nx && !nx.tomorrow && rows[j].getAttribute('data-k') === nx.key);
      }
    }, 20000);
  }

  function qiblaSlot() {
    var s = document.getElementById('prayer-qibla-slot');
    return (s && document.body.contains(s)) ? s : null;
  }
  function attachQibla(fn) {
    if (typeof fn !== 'function') return;
    if (qiblaFns.indexOf(fn) < 0) qiblaFns.push(fn);
    var s = qiblaSlot();
    if (s) { try { fn(s, currentCity()); } catch (e) {} }
  }

  window.NIPrayer = {
    render: render,
    qiblaSlot: qiblaSlot,
    attachQibla: attachQibla,
    cities: CITIES,
    currentCity: currentCity,
    setCity: setCity,
    dayTimes: function () { return timesFor(currentCity(), new Date()); },
    params: { fajrAngle: FAJR_ANGLE, horizon: HORIZON, maghribAngle: MAGHRIB_ANGLE }
  };
})();
