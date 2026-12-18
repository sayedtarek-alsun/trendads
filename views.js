'use strict';

const BRAND = 'TrendAds';
const MIN_WITHDRAW_PIASTRES = 50000; // 500 EGP

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function num(n) {
  return new Intl.NumberFormat('en-US').format(Number(n || 0));
}

function egp(piastres) {
  const v = Number(piastres || 0) / 100;
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' ج.م';
}

function fmtDate(v) {
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function fmtDayShort(dayStr) {
  const s = String(dayStr || '');
  if (s.length >= 10) return s.slice(8, 10) + '/' + s.slice(5, 7);
  return s;
}

function logoMark(size) {
  const s = size || 34;
  return `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="ta-g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#14C8B0"/><stop offset="1" stop-color="#0B8F7F"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="46" height="46" rx="13" fill="url(#ta-g)"/>
  <rect x="11" y="27" width="6" height="11" rx="2" fill="#ffffff" opacity="0.75"/>
  <rect x="21" y="20" width="6" height="18" rx="2" fill="#ffffff" opacity="0.9"/>
  <rect x="31" y="12" width="6" height="26" rx="2" fill="#ffffff"/>
  <circle cx="34" cy="9" r="3.4" fill="#FF7A45"/>
</svg>`;
}

function brand(size) {
  return `<a class="brand" href="/">${logoMark(size)}<span class="brand-name">Trend<span class="brand-ads">Ads</span></span></a>`;
}

function nav(user, active) {
  const a = (href, label, key) =>
    `<a class="nav-link${active === key ? ' is-active' : ''}" href="${href}">${label}</a>`;
  const right = user
    ? `<a class="nav-link" href="/dashboard">لوحة التحكم</a>
       <form class="inline" method="post" action="/logout"><button class="btn btn-ghost btn-sm" type="submit">تسجيل خروج</button></form>`
    : `<a class="nav-link" href="/login">تسجيل الدخول</a>
       <a class="btn btn-primary btn-sm" href="/register">ابدأ الآن</a>`;
  return `<header class="topbar">
  <div class="wrap topbar-inner">
    ${brand(34)}
    <nav class="nav">
      ${user ? '' : a('/#how', 'إزاي بيشتغل', 'how')}
      ${user ? '' : a('/#features', 'المميزات', 'features')}
      ${user ? '' : a('/#calc', 'احسب أرباحك', 'calc')}
      ${user ? '' : a('/#faq', 'أسئلة شائعة', 'faq')}
      ${right}
    </nav>
  </div>
</header>`;
}

function footer() {
  return `<footer class="footer">
  <div class="wrap footer-inner">
    <div class="footer-brand">
      ${brand(28)}
      <p class="muted small">منصة إعلانات للناشرين في مصر والوطن العربي. أرباحك بالجنيه المصري.</p>
    </div>
    <div class="footer-cols">
      <div>
        <h4>المنصة</h4>
        <a href="/register">تسجيل ناشر جديد</a>
        <a href="/login">تسجيل الدخول</a>
        <a href="/#how">إزاي بيشتغل</a>
      </div>
      <div>
        <h4>مساعدة</h4>
        <a href="/#faq">الأسئلة الشائعة</a>
        <a href="/#calc">حاسبة الأرباح</a>
      </div>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span class="muted small">© ${new Date().getFullYear()} ${BRAND}. كل الحقوق محفوظة.</span>
    <span class="muted small">الأسعار والأرباح بالجنيه المصري (ج.م)</span>
  </div>
</footer>`;
}

function layout({ title, user, body, active, bare }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title ? title + ' — ' + BRAND : BRAND + ' — منصة إعلانات للناشرين')}</title>
<meta name="description" content="TrendAds — منصة إعلانات للناشرين: سجّل موقعك، اعرض إعلانات مناسبة لمحتواك، واستلم أرباحك بالجنيه المصري.">
<meta name="theme-color" content="#0F1B2D">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/styles.css">
</head>
<body class="${bare ? 'bare' : ''}">
${bare ? '' : nav(user, active)}
${body}
${bare ? '' : footer()}
</body>
</html>`;
}

function flash(kind, text) {
  if (!text) return '';
  return `<div class="flash flash-${kind || 'info'}">${esc(text)}</div>`;
}

/* ---------------- landing ---------------- */

function homePage(user) {
  const features = [
    ['إعلانات بتناسب محتواك', 'الإعلانات بتظهر لزوار موقعك حسب موضوع الصفحة والجمهور، مش إعلانات عشوائية.'],
    ['تقارير بأرقام واضحة', 'ظهور، نقرات، نسبة النقر، وأرباح كل يوم وكل موقع — من غير تعقيد.'],
    ['سحب في أي وقت', 'لما رصيدك يوصل 500 ج.م تطلب سحب على فودافون كاش أو انستاباي أو تحويل بنكي.'],
    ['تحكم كامل', 'تقدر توقف الإعلانات على أي موقع أو صفحة في أي لحظة من لوحة التحكم.'],
    ['حماية من النقرات الوهمية', 'بنفلتر الزيارات غير الحقيقية قبل ما تحسب أرباحك، عشان حسابك يفضل سليم.'],
    ['دعم بالعربي', 'فريق بيتكلم لغتك ويرد على أسئلتك من غير روبوتات ولا لف ودوران.'],
  ];
  const faqs = [
    ['هل التسجيل مجاني؟', 'أيوه، التسجيل مجاني بالكامل ومحتاجش كارت بنكي ولا أي دفع. بتسجّل بإيميل وباسورد وخلاص.'],
    ['إمتى أقدر أسحب أرباحي؟', 'أول ما رصيدك المتاح يوصل 500 ج.م، تطلب السحب من صفحة «السحب» وبنراجع الطلب خلال 3 أيام عمل.'],
    ['محتاج كارت فيزا أو ماستر كارد؟', 'لأ. الدفع بيتم على فودافون كاش أو انستاباي أو تحويل بنكي، على حسب اللي تختاره.'],
    ['إيه المواقع اللي مش مسموح بيها؟', 'ممنوع المحتوى المخالف للقانون، المواقع اللي بتنشر محتوى مسروق، صفحات النقر الوهمي، وأي محتوى للكبار أو مخدرات أو أسلحة.'],
    ['بتاخدوا عمولة قد إيه؟', 'بتاخد 70% من إيراد الإعلانات، و30% بتاعة المنصة. النسبة ظاهرة في تقرير الأرباح بالتفصيل.'],
  ];

  const body = `
<main>
  <section class="hero">
    <div class="wrap hero-inner">
      <div class="hero-copy">
        <span class="pill">منصة إعلانات للناشرين</span>
        <h1>حوّل زيارات موقعك<br>لدخل شهري بالجنيه</h1>
        <p class="lead">سجّل موقعك على ${BRAND}، اعرض إعلانات مناسبة لمحتواك، وشوف أرباحك بتزيد يوم بيوم. من غير كارت، من غير تعقيد، وكل حاجة بالعربي.</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="/register">سجّل كناشر</a>
          <a class="btn btn-ghost btn-lg" href="#how">إزاي بيشتغل؟</a>
        </div>
        <ul class="hero-points">
          <li>تسجيل مجاني في دقيقة</li>
          <li>سحب من 500 ج.م</li>
          <li>تقارير يومية</li>
        </ul>
      </div>
      <div class="hero-card">
        <div class="mock-head">
          <span class="mock-dot"></span><span class="mock-dot"></span><span class="mock-dot"></span>
          <span class="mock-title">لوحة الأرباح</span>
        </div>
        <div class="mock-grid">
          <div class="mock-stat"><span class="mock-label">أرباح الشهر</span><strong>1,240.50 ج.م</strong></div>
          <div class="mock-stat"><span class="mock-label">الظهور</span><strong>84,120</strong></div>
          <div class="mock-stat"><span class="mock-label">النقرات</span><strong>2,930</strong></div>
          <div class="mock-stat"><span class="mock-label">نسبة النقر</span><strong>3.48%</strong></div>
        </div>
        <div class="mock-chart" aria-hidden="true">
          ${[38, 52, 44, 66, 58, 74, 61, 82, 70, 88, 79, 95]
            .map((h) => `<span style="height:${h}%"></span>`)
            .join('')}
        </div>
        <div class="mock-foot">أرقام تجريبية للتوضيح</div>
      </div>
    </div>
  </section>

  <section class="section" id="how">
    <div class="wrap">
      <h2 class="section-title">إزاي بيشتغل؟</h2>
      <p class="section-sub">ثلاث خطوات وبس بينك وبين أول أرباح.</p>
      <div class="steps">
        <article class="step">
          <span class="step-num">1</span>
          <h3>سجّل حسابك</h3>
          <p>الاسم والإيميل والباسورد. الحساب بيبقى جاهز على طول من غير أي تفعيل معقّد.</p>
        </article>
        <article class="step">
          <span class="step-num">2</span>
          <h3>ضيف موقعك</h3>
          <p>اكتب رابط موقعك، وحط ملف التحقق أو الميتا تاج اللي بنعطيك إياه، وأحنا نتأكد إن الموقع بتاعك.</p>
        </article>
        <article class="step">
          <span class="step-num">3</span>
          <h3>ابدأ تكسب</h3>
          <p>الإعلانات تبدأ تظهر، والأرباح تتجمّع في رصيدك. تطلب سحب وقت ما تحب.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section section-alt" id="features">
    <div class="wrap">
      <h2 class="section-title">كل اللي محتاجه ناشر محترم</h2>
      <p class="section-sub">أدوات واضحة، وأرقام تقدر تثق فيها.</p>
      <div class="cards">
        ${features
          .map(
            ([t, d]) => `<article class="card">
          <div class="card-icon">${logoMark(26)}</div>
          <h3>${t}</h3>
          <p>${d}</p>
        </article>`
          )
          .join('')}
      </div>
    </div>
  </section>

  <section class="section" id="calc">
    <div class="wrap calc-wrap">
      <div class="calc-copy">
        <h2 class="section-title">احسب أرباحك المتوقعة</h2>
        <p class="section-sub">حرّك الشريط وشوف الأرقام بتتغير. الحساب تقديري، والأرباح الفعلية بتعتمد على نوع محتواك وجمهورك.</p>
        <ul class="check-list">
          <li>السعر لكل ألف ظهور (CPM) في مصر بيبدأ من 15 ج.م</li>
          <li>نصيبك 70% من إيراد الإعلانات</li>
          <li>مفيش حد أدنى للزيارات عشان تبدأ</li>
        </ul>
      </div>
      <div class="calc-card">
        <label class="field-label" for="visits">عدد الزيارات في الشهر</label>
        <input id="visits" class="range" type="range" min="1000" max="500000" step="1000" value="50000">
        <div class="calc-readout"><span id="visits-out">50,000</span> زيارة</div>
        <label class="field-label" for="cpm">السعر لكل ألف ظهور (ج.م)</label>
        <input id="cpm" class="input" type="number" min="5" max="200" step="1" value="20">
        <div class="calc-total">
          <span>أرباحك المتوقعة شهريًا</span>
          <strong id="calc-out">700.00 ج.م</strong>
        </div>
        <a class="btn btn-primary btn-block" href="/register">ابدأ وسجّل موقعك</a>
        <p class="muted small">الحساب: (الزيارات ÷ 1000) × CPM × 70%</p>
      </div>
    </div>
  </section>

  <section class="section section-alt" id="faq">
    <div class="wrap">
      <h2 class="section-title">أسئلة شائعة</h2>
      <div class="faq">
        ${faqs
          .map(
            ([q, a]) => `<details class="faq-item">
          <summary>${q}</summary>
          <p>${a}</p>
        </details>`
          )
          .join('')}
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="wrap cta-inner">
      <h2>جاهز تبدأ؟</h2>
      <p>سجّل حسابك الناشر دلوقتي، وضيف موقعك الأول في نفس الدقيقة.</p>
      <a class="btn btn-light btn-lg" href="/register">سجّل كناشر مجانًا</a>
    </div>
  </section>
</main>
<script>
(function(){
  var visits = document.getElementById('visits');
  var cpm = document.getElementById('cpm');
  var visitsOut = document.getElementById('visits-out');
  var calcOut = document.getElementById('calc-out');
  function fmt(n){ return new Intl.NumberFormat('en-US').format(n); }
  function run(){
    var v = Number(visits.value || 0);
    var c = Number(cpm.value || 0);
    visitsOut.textContent = fmt(v);
    var total = (v / 1000) * c * 0.7;
    calcOut.textContent = new Intl.NumberFormat('en-US', {minimumFractionDigits:2, maximumFractionDigits:2}).format(total) + ' ج.م';
  }
  visits.addEventListener('input', run);
  cpm.addEventListener('input', run);
  run();
})();
</script>`;

  return layout({ title: null, user, body });
}

/* ---------------- auth ---------------- */

function authPage({ mode, user, error, values, info }) {
  const isRegister = mode === 'register';
  const v = values || {};
  const body = `
<main class="auth-main">
  <div class="auth-card">
    <div class="auth-head">
      ${logoMark(40)}
      <h1>${isRegister ? 'تسجيل ناشر جديد' : 'تسجيل الدخول'}</h1>
      <p class="muted">${isRegister ? 'دقيقة واحدة وتكون جاهز تضيف موقعك.' : 'ادخل على حسابك وكمّل شغلك.'}</p>
    </div>
    ${flash('error', error)}
    ${flash('ok', info)}
    <form method="post" action="${isRegister ? '/register' : '/login'}" class="form">
      ${
        isRegister
          ? `<label class="field">
        <span class="field-label">الاسم بالكامل</span>
        <input class="input" name="name" value="${esc(v.name || '')}" required autocomplete="name" placeholder="مثال: سيد طارق">
      </label>
      <label class="field">
        <span class="field-label">رقم الموبايل</span>
        <input class="input" name="phone" value="${esc(v.phone || '')}" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx">
      </label>`
          : ''
      }
      <label class="field">
        <span class="field-label">الإيميل</span>
        <input class="input" type="email" name="email" value="${esc(v.email || '')}" required autocomplete="email" placeholder="name@example.com" dir="ltr">
      </label>
      <label class="field">
        <span class="field-label">الباسورد</span>
        <input class="input" type="password" name="password" required minlength="8" autocomplete="${isRegister ? 'new-password' : 'current-password'}" placeholder="8 حروف على الأقل" dir="ltr">
      </label>
      ${
        isRegister
          ? `<label class="field">
        <span class="field-label">تأكيد الباسورد</span>
        <input class="input" type="password" name="password2" required minlength="8" autocomplete="new-password" dir="ltr">
      </label>
      <label class="check">
        <input type="checkbox" name="terms" required>
        <span>أوافق على شروط الاستخدام وسياسة الخصوصية، وبقر إن مفيش محتوى مخالف في موقعي.</span>
      </label>`
          : ''
      }
      <button class="btn btn-primary btn-block" type="submit">${isRegister ? 'إنشاء الحساب' : 'دخول'}</button>
    </form>
    <p class="auth-switch muted">
      ${
        isRegister
          ? 'عندك حساب بالفعل؟ <a href="/login">سجّل دخول</a>'
          : 'معندكش حساب؟ <a href="/register">سجّل كناشر جديد</a>'
      }
    </p>
  </div>
</main>`;
  return layout({ title: isRegister ? 'تسجيل ناشر جديد' : 'تسجيل الدخول', user, body, bare: false });
}

/* ---------------- dashboard ---------------- */

function badge(status) {
  const map = {
    verified: ['ok', 'متأكد'],
    pending: ['warn', 'بانتظار التحقق'],
    rejected: ['bad', 'مرفوض'],
    approved: ['ok', 'تمت الموافقة'],
    paid: ['ok', 'تم الدفع'],
    active: ['ok', 'نشط'],
    suspended: ['bad', 'موقوف'],
  };
  const [kind, label] = map[status] || ['warn', status];
  return `<span class="badge badge-${kind}">${label}</span>`;
}

function statCard(label, value, hint) {
  return `<div class="stat">
    <span class="stat-label">${label}</span>
    <strong class="stat-value">${value}</strong>
    ${hint ? `<span class="stat-hint">${hint}</span>` : ''}
  </div>`;
}

function chart(days) {
  const max = Math.max(1, ...days.map((d) => Number(d.revenue_piastres || 0)));
  const bars = days
    .map((d) => {
      const h = Math.round((Number(d.revenue_piastres || 0) / max) * 100);
      const label = fmtDayShort(d.day);
      return `<div class="bar-col" title="${label}: ${egp(d.revenue_piastres)}">
        <div class="bar-track"><div class="bar-fill" style="height:${Math.max(h, 2)}%"></div></div>
        <span class="bar-label">${label}</span>
      </div>`;
    })
    .join('');
  return `<div class="chart">${bars}</div>`;
}

function dashShell({ user, active, title, body, flashOk, flashErr }) {
  const tab = (href, label, key) =>
    `<a class="tab${active === key ? ' is-active' : ''}" href="${href}">${label}</a>`;
  return layout({
    title,
    user,
    active,
    body: `<main class="dash">
  <div class="wrap">
    <div class="dash-head">
      <div>
        <h1>${title}</h1>
        <p class="muted">أهلاً ${esc(user.name)} — حسابك الناشر على ${BRAND}</p>
      </div>
    </div>
    <nav class="tabs">
      ${tab('/dashboard', 'نظرة عامة', 'home')}
      ${tab('/dashboard/sites', 'مواقعي', 'sites')}
      ${tab('/dashboard/earnings', 'الأرباح', 'earnings')}
      ${tab('/dashboard/withdraw', 'السحب', 'withdraw')}
    </nav>
    ${flash('ok', flashOk)}
    ${flash('error', flashErr)}
    ${body}
  </div>
</main>`,
  });
}

function dashboardPage({ user, stats, sites, days, flashOk }) {
  const siteRows = sites.length
    ? sites
        .map(
          (s) => `<tr>
        <td><strong dir="ltr">${esc(s.domain)}</strong></td>
        <td>${badge(s.status)}</td>
        <td>${num(s.impressions)}</td>
        <td>${num(s.clicks)}</td>
        <td>${egp(s.revenue_piastres)}</td>
        <td><a class="link" href="/dashboard/sites/${s.id}">إدارة</a></td>
      </tr>`
        )
        .join('')
    : '';

  const body = `
    <div class="stats">
      ${statCard('الرصيد المتاح', egp(stats.balance), 'تقدر تسحبه من 500 ج.م')}
      ${statCard('أرباح الشهر', egp(stats.monthRevenue), 'الشهر الحالي')}
      ${statCard('أرباح النهاردة', egp(stats.todayRevenue), 'من آخر تحديث')}
      ${statCard('إجمالي الأرباح', egp(stats.totalRevenue), 'من أول ما سجلت')}
    </div>
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <h2>أرباح آخر 14 يوم</h2>
          <span class="muted small">بالجنيه المصري</span>
        </div>
        ${chart(days)}
      </section>
      <section class="panel">
        <div class="panel-head"><h2>ملخص آخر 30 يوم</h2></div>
        <div class="stats stats-3">
          ${statCard('الظهور', num(stats.impressions30))}
          ${statCard('النقرات', num(stats.clicks30))}
          ${statCard('نسبة النقر', (stats.ctr30 || 0).toFixed(2) + '%')}
        </div>
        <p class="muted small">الأرقام بتتحدث كل يوم الساعة 3 الفجر بتوقيت القاهرة.</p>
      </section>
    </div>
    <section class="panel">
      <div class="panel-head">
        <h2>مواقعي</h2>
        <a class="btn btn-primary btn-sm" href="/dashboard/sites">إدارة المواقع</a>
      </div>
      ${
        sites.length
          ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>الموقع</th><th>الحالة</th><th>الظهور</th><th>النقرات</th><th>الأرباح</th><th></th></tr></thead>
        <tbody>${siteRows}</tbody>
      </table></div>`
          : `<div class="empty">
        <h3>لسه مضفتش أي موقع</h3>
        <p>ضيف موقعك الأول عشان تقدر تعرض إعلانات وتبدأ تكسب.</p>
        <a class="btn btn-primary" href="/dashboard/sites">ضيف موقع</a>
      </div>`
      }
    </section>`;
  return dashShell({ user, active: 'home', title: 'نظرة عامة', body, flashOk });
}

function sitesPage({ user, sites, error, ok }) {
  const rows = sites.length
    ? sites
        .map(
          (s) => `<tr>
      <td><strong dir="ltr">${esc(s.domain)}</strong><div class="muted small">${fmtDate(s.created_at)}</div></td>
      <td>${badge(s.status)}</td>
      <td>${num(s.impressions)}</td>
      <td>${num(s.clicks)}</td>
      <td>${egp(s.revenue_piastres)}</td>
      <td><a class="link" href="/dashboard/sites/${s.id}">${s.status === 'verified' ? 'إدارة' : 'إكمال التحقق'}</a></td>
    </tr>`
        )
        .join('')
    : '';
  const body = `
    <div class="grid-2 grid-2-wide">
      <section class="panel">
        <div class="panel-head"><h2>المواقع المسجلة</h2><span class="muted small">${sites.length} موقع</span></div>
        ${
          sites.length
            ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>الموقع</th><th>الحالة</th><th>الظهور</th><th>النقرات</th><th>الأرباح</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table></div>`
            : `<div class="empty"><h3>مفيش مواقع لسه</h3><p>ضيف موقعك من الفورم اللي جنب.</p></div>`
        }
      </section>
      <section class="panel">
        <div class="panel-head"><h2>إضافة موقع جديد</h2></div>
        <form class="form" method="post" action="/dashboard/sites">
          <label class="field">
            <span class="field-label">رابط الموقع</span>
            <input class="input" name="domain" placeholder="example.com" dir="ltr" required>
          </label>
          <p class="muted small">اكتب الدومين بس من غير https:// — مثال: myblog.com</p>
          <button class="btn btn-primary btn-block" type="submit">ضيف الموقع</button>
        </form>
        <div class="note">
          <strong>قبل ما تضيف:</strong>
          <ul>
            <li>الموقع لازم يكون بتاعك وانت اللي بتنشره.</li>
            <li>ممنوع محتوى مخالف أو مسروق أو صفحات نقر وهمي.</li>
            <li>بعد الإضافة هنجهزلك كود تحقق تحطه على موقعك.</li>
          </ul>
        </div>
      </section>
    </div>`;
  return dashShell({ user, active: 'sites', title: 'مواقعي', body, flashOk: ok, flashErr: error });
}

function sitePage({ user, site, error, ok }) {
  const metaTag = `<meta name="trendads-site-verification" content="${esc(site.verify_token)}">`;
  const body = `
    <section class="panel">
      <div class="panel-head">
        <h2 dir="ltr">${esc(site.domain)}</h2>
        <div>${badge(site.status)}</div>
      </div>
      ${
        site.status === 'verified'
          ? `<p class="muted">الموقع متأكد وبيستقبل إعلانات. الأرباح بتظهر في صفحة <a class="link" href="/dashboard/earnings">الأرباح</a>.</p>
             <div class="stats stats-3">
               ${statCard('الظهور', num(site.impressions))}
               ${statCard('النقرات', num(site.clicks))}
               ${statCard('الأرباح', egp(site.revenue_piastres))}
             </div>`
          : `<p class="muted">عشان نتأكد إن الموقع بتاعك، اختار طريقة من الاتنين وحطها على موقعك، وبعدين اضغط «تحقق من الملكية».</p>
             <div class="verify-grid">
               <div class="verify-box">
                 <h3>الطريقة الأولى: ملف تحقق</h3>
                 <p>نزّل الملف وحطه في جذر الموقع، بحيث يفتح على الرابط ده:</p>
                 <code dir="ltr">https://${esc(site.domain)}/trendads-verify.txt</code>
                 <p>ومحتوى الملف يكون:</p>
                 <code dir="ltr">${esc(site.verify_token)}</code>
                 <a class="btn btn-ghost btn-sm" href="/dashboard/sites/${site.id}/verify.txt">تنزيل ملف التحقق</a>
               </div>
               <div class="verify-box">
                 <h3>الطريقة التانية: ميتا تاج</h3>
                 <p>حط السطر ده جوه <code dir="ltr">&lt;head&gt;</code> في الصفحة الرئيسية:</p>
                 <code dir="ltr">${esc(metaTag)}</code>
               </div>
             </div>
             <form method="post" action="/dashboard/sites/${site.id}/verify">
               <button class="btn btn-primary" type="submit">تحقق من الملكية</button>
             </form>`
      }
    </section>`;
  return dashShell({ user, active: 'sites', title: 'إدارة الموقع', body, flashOk: ok, flashErr: error });
}

function earningsPage({ user, sites, rows, totals, days }) {
  const siteFilter = sites.length
    ? `<form method="get" class="inline-form">
        <label class="field-inline"><span class="muted small">الموقع</span>
          <select class="input" name="site" onchange="this.form.submit()">
            <option value="">كل المواقع</option>
            ${sites.map((s) => `<option value="${s.id}"${String(s.id) === String(totals.siteFilter || '') ? ' selected' : ''}>${esc(s.domain)}</option>`).join('')}
          </select>
        </label>
      </form>`
    : '';
  const table = rows.length
    ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>اليوم</th><th>الموقع</th><th>الظهور</th><th>النقرات</th><th>نسبة النقر</th><th>الأرباح</th></tr></thead>
      <tbody>${rows
        .map(
          (r) => `<tr>
        <td>${fmtDate(r.day)}</td>
        <td dir="ltr">${esc(r.domain)}</td>
        <td>${num(r.impressions)}</td>
        <td>${num(r.clicks)}</td>
        <td>${r.impressions ? ((r.clicks / r.impressions) * 100).toFixed(2) : '0.00'}%</td>
        <td>${egp(r.revenue_piastres)}</td>
      </tr>`
        )
        .join('')}</tbody></table></div>`
    : `<div class="empty"><h3>مفيش أرباح مسجلة لسه</h3><p>لما موقعك يبدأ يعرض إعلانات، الأرقام هتظهر هنا يوم بيوم.</p></div>`;

  const body = `
    <div class="stats">
      ${statCard('إجمالي الأرباح', egp(totals.total))}
      ${statCard('المسحوب', egp(totals.withdrawn))}
      ${statCard('الرصيد المتاح', egp(totals.balance))}
    </div>
    <section class="panel">
      <div class="panel-head"><h2>أرباح آخر 14 يوم</h2>${siteFilter}</div>
      ${chart(days)}
    </section>
    <section class="panel">
      <div class="panel-head"><h2>تفاصيل الأرباح</h2><span class="muted small">آخر 60 يوم</span></div>
      ${table}
    </section>`;
  return dashShell({ user, active: 'earnings', title: 'الأرباح', body });
}

function withdrawPage({ user, balance, history, error, ok }) {
  const rows = history.length
    ? history
        .map(
          (w) => `<tr>
        <td>${fmtDate(w.created_at)}</td>
        <td>${egp(w.amount_piastres)}</td>
        <td>${esc(methodLabel(w.method))}</td>
        <td dir="ltr">${esc(w.account)}</td>
        <td>${badge(w.status)}</td>
      </tr>`
        )
        .join('')
    : '';
  const canWithdraw = balance >= MIN_WITHDRAW_PIASTRES;
  const body = `
    <div class="stats">
      ${statCard('الرصيد المتاح', egp(balance), canWithdraw ? 'تقدر تطلب سحب دلوقتي' : 'الحد الأدنى للسحب 500 ج.م')}
      ${statCard('الحد الأدنى', egp(MIN_WITHDRAW_PIASTRES), 'لكل طلب سحب')}
      ${statCard('مدة المراجعة', '3 أيام عمل', 'بعد الموافقة بيتم التحويل')}
    </div>
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head"><h2>طلب سحب جديد</h2></div>
        ${
          canWithdraw
            ? `<form class="form" method="post" action="/dashboard/withdraw">
          <label class="field">
            <span class="field-label">المبلغ (ج.م)</span>
            <input class="input" name="amount" type="number" min="${MIN_WITHDRAW_PIASTRES / 100}" max="${(balance / 100).toFixed(2)}" step="0.01" value="${(balance / 100).toFixed(2)}" required dir="ltr">
          </label>
          <label class="field">
            <span class="field-label">طريقة الاستلام</span>
            <select class="input" name="method" required>
              <option value="vodafone_cash">فودافون كاش</option>
              <option value="instapay">انستاباي</option>
              <option value="bank">تحويل بنكي</option>
            </select>
          </label>
          <label class="field">
            <span class="field-label">رقم المحفظة أو الحساب</span>
            <input class="input" name="account" placeholder="01xxxxxxxxx أو IBAN" required dir="ltr">
          </label>
          <button class="btn btn-primary btn-block" type="submit">أرسل طلب السحب</button>
          <p class="muted small">الطلب بيتراجع يدويًا قبل التحويل. لو فيه مشكلة بنبلغك على إيميل حسابك.</p>
        </form>`
            : `<div class="empty"><h3>الرصيد لسه مش كفاية</h3><p>محتاج رصيد ${egp(MIN_WITHDRAW_PIASTRES)} على الأقل عشان تطلب سحب. رصيدك الحالي ${egp(balance)}.</p></div>`
        }
      </section>
      <section class="panel">
        <div class="panel-head"><h2>طلبات السحب</h2></div>
        ${
          history.length
            ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>التاريخ</th><th>المبلغ</th><th>الطريقة</th><th>الحساب</th><th>الحالة</th></tr></thead>
          <tbody>${rows}</tbody></table></div>`
            : `<div class="empty"><h3>مفيش طلبات سحب</h3><p>أول ما تطلب سحب، الطلب هيظهر هنا بحالته.</p></div>`
        }
      </section>
    </div>`;
  return dashShell({ user, active: 'withdraw', title: 'السحب', body, flashOk: ok, flashErr: error });
}

function methodLabel(m) {
  return { vodafone_cash: 'فودافون كاش', instapay: 'انستاباي', bank: 'تحويل بنكي' }[m] || m;
}

/* ---------------- admin ---------------- */

function adminPage({ user, stats, publishers, sites, withdrawals }) {
  const wRows = withdrawals.length
    ? withdrawals
        .map(
          (w) => `<tr>
        <td>#${w.id}</td>
        <td>${esc(w.name)}<div class="muted small" dir="ltr">${esc(w.email)}</div></td>
        <td>${egp(w.amount_piastres)}</td>
        <td>${esc(methodLabel(w.method))}<div class="muted small" dir="ltr">${esc(w.account)}</div></td>
        <td>${badge(w.status)}</td>
        <td class="actions">
          ${
            w.status === 'pending'
              ? `<form class="inline" method="post" action="/admin/withdrawals/${w.id}/approve"><button class="btn btn-primary btn-xs" type="submit">موافقة</button></form>
                 <form class="inline" method="post" action="/admin/withdrawals/${w.id}/reject"><button class="btn btn-ghost btn-xs" type="submit">رفض</button></form>`
              : `<form class="inline" method="post" action="/admin/withdrawals/${w.id}/paid"><button class="btn btn-ghost btn-xs" type="submit">تم التحويل</button></form>`
          }
        </td>
      </tr>`
        )
        .join('')
    : '';

  const pRows = publishers.length
    ? publishers
        .map(
          (p) => `<tr>
        <td>${esc(p.name)}<div class="muted small" dir="ltr">${esc(p.email)}</div></td>
        <td dir="ltr">${esc(p.phone || '—')}</td>
        <td>${num(p.site_count)}</td>
        <td>${egp(p.revenue_piastres)}</td>
        <td>${badge(p.status)}</td>
        <td class="actions">
          <form class="inline" method="post" action="/admin/users/${p.id}/toggle"><button class="btn btn-ghost btn-xs" type="submit">${p.status === 'active' ? 'إيقاف' : 'تنشيط'}</button></form>
        </td>
      </tr>`
        )
        .join('')
    : '';

  const sRows = sites.length
    ? sites
        .map(
          (s) => `<tr>
        <td dir="ltr">${esc(s.domain)}</td>
        <td>${esc(s.name)}</td>
        <td>${badge(s.status)}</td>
        <td>${egp(s.revenue_piastres)}</td>
        <td class="actions">
          <form class="inline" method="post" action="/admin/sites/${s.id}/verify"><button class="btn btn-ghost btn-xs" type="submit">تأكيد يدوي</button></form>
          <form class="inline" method="post" action="/admin/sites/${s.id}/reject"><button class="btn btn-ghost btn-xs" type="submit">رفض</button></form>
        </td>
      </tr>`
        )
        .join('')
    : '';

  const body = `<main class="dash">
  <div class="wrap">
    <div class="dash-head">
      <div><h1>لوحة الإدارة</h1><p class="muted">إدارة ناشري ${BRAND}</p></div>
      <form class="inline" method="post" action="/logout"><button class="btn btn-ghost btn-sm" type="submit">تسجيل خروج</button></form>
    </div>
    <div class="stats">
      ${statCard('الناشرين', num(stats.publishers))}
      ${statCard('المواقع', num(stats.sites))}
      ${statCard('طلبات سحب معلقة', num(stats.pendingWithdrawals))}
      ${statCard('إجمالي الأرباح', egp(stats.revenue))}
    </div>
    <section class="panel">
      <div class="panel-head"><h2>طلبات السحب</h2></div>
      ${
        withdrawals.length
          ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>#</th><th>الناشر</th><th>المبلغ</th><th>الطريقة</th><th>الحالة</th><th>إجراء</th></tr></thead>
        <tbody>${wRows}</tbody></table></div>`
          : `<div class="empty"><h3>مفيش طلبات سحب</h3><p>أول ما ناشر يطلب سحب هيظهر هنا.</p></div>`
      }
    </section>
    <section class="panel">
      <div class="panel-head"><h2>الناشرون</h2></div>
      ${
        publishers.length
          ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>الناشر</th><th>الموبايل</th><th>المواقع</th><th>الأرباح</th><th>الحالة</th><th>إجراء</th></tr></thead>
        <tbody>${pRows}</tbody></table></div>`
          : `<div class="empty"><h3>مفيش ناشرين مسجلين</h3><p>لسه محدش سجل على المنصة.</p></div>`
      }
    </section>
    <section class="panel">
      <div class="panel-head"><h2>المواقع</h2></div>
      ${
        sites.length
          ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>الدومين</th><th>صاحب الموقع</th><th>الحالة</th><th>الأرباح</th><th>إجراء</th></tr></thead>
        <tbody>${sRows}</tbody></table></div>`
          : `<div class="empty"><h3>مفيش مواقع</h3><p>لسه مفيش مواقع مضافة.</p></div>`
      }
    </section>
  </div>
</main>`;
  return layout({ title: 'لوحة الإدارة', user, body });
}

function errorPage({ user, code, message }) {
  const body = `<main class="auth-main"><div class="auth-card">
    <div class="auth-head">${logoMark(40)}<h1>${code}</h1><p class="muted">${esc(message)}</p></div>
    <a class="btn btn-primary btn-block" href="/">الرجوع للصفحة الرئيسية</a>
  </div></main>`;
  return layout({ title: String(code), user, body });
}

module.exports = {
  BRAND,
  MIN_WITHDRAW_PIASTRES,
  esc,
  num,
  egp,
  homePage,
  authPage,
  dashboardPage,
  sitesPage,
  sitePage,
  earningsPage,
  withdrawPage,
  adminPage,
  errorPage,
  layout,
  flash,
};
