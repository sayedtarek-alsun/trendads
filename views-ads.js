'use strict';
const V = require('./views');

const GOAL_OPTIONS = [
  ['video_views', 'مشاهدات فيديو', 'حملة تهدف لمشاهدات على فيديو يوتيوب أو لينك فيديو.'],
  ['channel_subs', 'مشتركين للقناة', 'حملة تهدف لزيادة مشتركين قناة يوتيوب.'],
  ['site_visits', 'زيارات موقع', 'حملة تهدف لزيارات على صفحة أو موقع.'],
];
const COUNTRIES = ['مصر', 'السعودية', 'الإمارات', 'الأردن', 'المغرب', 'الجزائر', 'تونس', 'الكويت', 'قطر', 'أخرى'];
const LANGUAGES = ['العربية', 'الإنجليزية', 'الفرنسية'];
const AGES = ['18-24', '25-34', '35-44', '45-54', '55+', 'كل الأعمار'];
function fmtDmy(v) {
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return p(d.getUTCDate()) + '/' + p(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
}
function ageLabel(a) {
  const s = String(a || '');
  const m = s.match(/^(\d+)-(\d+)$/);
  if (m) return 'من ' + m[1] + ' لـ ' + m[2] + ' سنة';
  const p = s.match(/^(\d+)\+$/);
  if (p) return p[1] + ' سنة أو أكثر';
  return s;
}
const INTERESTS = ['تقنية', 'تعليم', 'رياضة', 'ترفيه', 'أعمال', 'سفر', 'أكل وطبخ', 'سيارات', 'صحة', 'ألعاب'];

const STATUS_LABELS = {
  pending_review: ['warn', 'قيد المراجعة'],
  active: ['ok', 'نشطة'],
  paused: ['warn', 'متوقفة'],
  rejected: ['bad', 'مرفوضة'],
};

function goalLabel(goal) {
  const found = GOAL_OPTIONS.find((g) => g[0] === goal);
  return found ? found[1] : goal;
}

function statusBadge(status) {
  const [kind, label] = STATUS_LABELS[status] || ['warn', status];
  return `<span class="badge badge-${kind}">${label}</span>`;
}

function shell({ user, body, title }) {
  return V.layout({ title, user, body, bare: true });
}

function adTop(user) {
  const right = user
    ? `<a class="nav-link" href="/advertise/dashboard">حملاتي</a>`
    : `<a class="nav-link" href="/advertise/register">حساب معلن</a>`;
  return `<div class="wiz-top">${V.layout === null ? '' : ''}<a class="brand" href="/"><span class="brand-name">Trend<span class="brand-ads">Ads</span></span></a><div class="ad-nav">${right}<a class="nav-link" href="/">الرئيسية</a></div></div>`;
}

function adStartPage({ user }) {
  const body = `<main class="wiz-main">
  ${adTop(user)}
  <div class="wiz-card wiz-card-narrow">
    <div class="wiz-start">
      <div class="ad-badge">إعلانات</div>
      <h1>أنشئ حملتك على TrendAds</h1>
      <p class="muted">اختار هدف الحملة، حدّد الميزانية والاستهداف، واكتب إعلانك. الحملة بتتحفظ في حسابك وبتتراجع من فريق TrendAds.</p>
      <ul class="start-points">
        <li>5 خطوات: الهدف، الإعدادات، الاستهداف، الإعلان، المراجعة</li>
        <li>الميزانية والتكلفة بالجنيه المصري</li>
        <li>تقدر تعدّل أو توقف الحملة في أي وقت</li>
      </ul>
      <a class="btn btn-primary btn-lg btn-block" href="${user ? '/advertise/new' : '/advertise/register'}">${user ? 'أنشئ حملة جديدة' : 'ابدأ بحساب معلن'}</a>
      ${user ? `<a class="btn btn-ghost btn-block" href="/advertise/dashboard">حملاتي</a>` : `<p class="auth-switch muted">عندك حساب؟ <a href="/login">تسجيل الدخول</a></p>`}
      <p class="ad-note">الحملات بتتحفظ وبتتدار من هنا. الظهور الفعلي للإعلانات بيبدأ لما يبقى فيه مخزون مواقع كفاية أو ربط بحساب إعلانات — ومفيش أي ظهور أو تكلفة بتتحسب قبل كده.</p>
    </div>
  </div>
  <p class="wiz-foot">TrendAds — منصة إعلانات مستقلة.</p>
</main>`;
  return shell({ user, body, title: 'أنشئ حملتك' });
}

function advertiserRegisterPage({ error, values }) {
  const v = values || {};
  const body = `<main class="wiz-main">
  ${adTop(null)}
  <div class="wiz-card wiz-card-narrow">
    <div class="wiz-start">
      <div class="ad-badge">حساب معلن</div>
      <h1>افتح حساب معلن</h1>
      <p class="muted">اسم وإيميل وباسورد، وبعدها تبدأ حملتك على طول.</p>
    </div>
    ${V.flash('error', error)}
    <form method="post" action="/advertise/register" class="form">
      <label class="field"><span class="field-label">الاسم بالكامل</span>
        <input class="input" name="name" value="${V.esc(v.name || '')}" required autocomplete="name" placeholder="مثال: محمد أحمد"></label>
      <label class="field"><span class="field-label">الإيميل</span>
        <input class="input" type="email" name="email" value="${V.esc(v.email || '')}" required autocomplete="email" placeholder="name@example.com" dir="ltr"></label>
      <label class="field"><span class="field-label">الباسورد</span>
        <input class="input" type="password" name="password" required minlength="8" autocomplete="new-password" placeholder="8 حروف على الأقل" dir="ltr"></label>
      <label class="field"><span class="field-label">تأكيد الباسورد</span>
        <input class="input" type="password" name="password2" required minlength="8" autocomplete="new-password" dir="ltr"></label>
      <button class="btn btn-primary btn-block" type="submit">إنشاء حساب المعلن</button>
    </form>
    <p class="auth-switch muted">عندك حساب بالفعل؟ <a href="/login">تسجيل الدخول</a></p>
  </div>
  <p class="wiz-foot">TrendAds — منصة إعلانات مستقلة.</p>
</main>`;
  return shell({ user: null, body, title: 'حساب معلن' });
}

function campaignWizardPage({ user, error, values, startStep }) {
  const v = values || {};
  const sel = (name, options, current, placeholder, required) =>
    `<select class="input" name="${name}"${required ? ' data-required="1"' : ''}>
      <option value="">${placeholder}</option>
      ${options
        .map((o) => {
          const value = Array.isArray(o) ? o[0] : o;
          const label = Array.isArray(o) ? o[1] : o;
          return `<option value="${V.esc(value)}"${String(current || '') === String(value) ? ' selected' : ''}>${V.esc(label)}</option>`;
        })
        .join('')}
    </select>`;

  const body = `<main class="wiz-main">
  ${adTop(user)}
  <div class="wiz-card">
    <div class="wiz-progress">
      <div class="progress-track"><div class="progress-fill" id="pfill"></div></div>
      <div class="progress-meta"><span id="pstep">خطوة 1 من 5</span><span class="muted small" id="ptitle"></span></div>
    </div>
    ${error ? `<div class="flash flash-error">${V.esc(error)}</div>` : ''}
    <form id="wizForm" method="post" action="/advertise/new" novalidate>
      <section class="wiz-step" data-step="0" data-title="هدف الحملة">
        <h1>هدف الحملة</h1>
        <p class="wiz-sub">اختار إيه اللي عايز تحققه من الإعلان.</p>
        <div class="choice-grid choice-grid-3">
          ${GOAL_OPTIONS.map(
            ([val, label, desc]) => `<label class="choice">
            <input type="radio" name="goal" value="${val}"${v.goal === val ? ' checked' : ''}>
            <span class="choice-body"><strong>${label}</strong><small>${desc}</small></span>
          </label>`
          ).join('')}
        </div>
      </section>

      <section class="wiz-step" data-step="1" data-title="إعدادات الحملة">
        <h1>إعدادات الحملة</h1>
        <p class="wiz-sub">اسم الحملة والميزانية ومدة التشغيل.</p>
        <label class="field"><span class="field-label">اسم الحملة</span>
          <input class="input" name="campaign_name" value="${V.esc(v.campaign_name || '')}" data-required="1" placeholder="مثال: حملة قناتي — ديسمبر"></label>
        <label class="field"><span class="field-label">الميزانية اليومية (ج.م)</span>
          <input class="input" name="daily_budget" type="number" min="50" step="1" value="${V.esc(v.daily_budget || '')}" data-required="1" dir="ltr" placeholder="150"></label>
        <div class="field-row">
          <label class="field"><span class="field-label">تاريخ البداية</span>
            <input class="input" name="start_date" type="date" value="${V.esc(v.start_date || '')}" data-required="1" dir="ltr"></label>
          <label class="field"><span class="field-label">تاريخ النهاية</span>
            <input class="input" name="end_date" type="date" value="${V.esc(v.end_date || '')}" dir="ltr"></label>
        </div>
        <label class="field"><span class="field-label">الحد الأقصى للتكلفة لكل نتيجة (ج.م)</span>
          <input class="input" name="max_cpa" type="number" min="1" step="1" value="${V.esc(v.max_cpa || '')}" dir="ltr" placeholder="10">
          <span class="hint">ده سقف تقديري بيتحفظ مع الحملة، والمراجعة بتتأكد إنه مناسب قبل التشغيل.</span></label>
      </section>

      <section class="wiz-step" data-step="2" data-title="الاستهداف">
        <h1>الاستهداف</h1>
        <p class="wiz-sub">مين تشوف إعلانك وفين.</p>
        <label class="field"><span class="field-label">البلد</span>
          ${sel('country', COUNTRIES, v.country || 'مصر', 'اختار البلد', true)}</label>
        <div class="field-row">
          <label class="field"><span class="field-label">اللغة</span>
            ${sel('language', LANGUAGES, v.language || 'العربية', 'اختار اللغة', true)}</label>
          <label class="field"><span class="field-label">الفئة العمرية</span>
            ${sel('age_range', AGES, v.age_range || 'كل الأعمار', 'اختار الفئة العمرية', true)}</label>
        </div>
        <div class="field">
          <span class="field-label">الاهتمامات (اختياري)</span>
          <div class="chips">
            ${INTERESTS.map(
              (i) => `<label class="chip"><input type="checkbox" name="interests" value="${i}"${
                (v.interests || []).includes(i) ? ' checked' : ''
              }><span>${i}</span></label>`
            ).join('')}
          </div>
        </div>
      </section>

      <section class="wiz-step" data-step="3" data-title="الإعلان">
        <h1>الإعلان</h1>
        <p class="wiz-sub">النص واللينك اللي هيظهر للناس.</p>
        <label class="field"><span class="field-label">عنوان الإعلان</span>
          <input class="input" name="ad_title" value="${V.esc(v.ad_title || '')}" data-required="1" maxlength="40" placeholder="مثال: تعلّم البرمجة من الصفر"></label>
        <label class="field"><span class="field-label">وصف الإعلان</span>
          <input class="input" name="ad_desc" value="${V.esc(v.ad_desc || '')}" data-required="1" maxlength="90" placeholder="سطر قصير يشرح اللي عندك"></label>
        <label class="field"><span class="field-label">اللينك (يوتيوب أو موقع)</span>
          <input class="input" name="ad_url" value="${V.esc(v.ad_url || '')}" data-required="1" dir="ltr" placeholder="https://example.com"></label>
        <div class="field">
          <span class="field-label">معاينة</span>
          <div class="ad-preview" id="adPreview">
            <div class="ad-preview-tag">إعلان</div>
            <div class="ad-preview-title" id="pvTitle">عنوان الإعلان</div>
            <div class="ad-preview-desc" id="pvDesc">وصف الإعلان هيظهر هنا.</div>
            <div class="ad-preview-url" id="pvUrl">example.com</div>
          </div>
          <span class="hint">المعاينة تقريبية لشكل الإعلان، والشكل النهائي بيتحدد وقت التشغيل.</span>
        </div>
      </section>

      <section class="wiz-step" data-step="4" data-title="المراجعة">
        <h1>راجع حملتك</h1>
        <p class="wiz-sub">اتأكد من البيانات قبل ما ترسلها للمراجعة.</p>
        <div class="review" id="review"></div>
        <label class="check">
          <input type="checkbox" name="terms" id="termsBox">
          <span>أقر إن الحملة هتتراجع من فريق TrendAds، وإن الظهور مش مضمون لحد ما يبقى فيه مخزون مواقع أو ربط بحساب إعلانات.</span>
        </label>
      </section>

      <div class="wiz-actions">
        <button type="button" class="btn btn-ghost" id="btnBack">رجوع</button>
        <button type="button" class="btn btn-primary" id="btnNext">متابعة</button>
        <button type="submit" class="btn btn-primary" id="btnSubmit" hidden>إرسال للمراجعة</button>
      </div>
      <p class="wiz-error" id="wizError" hidden></p>
    </form>
  </div>
  <p class="wiz-foot">TrendAds — منصة إعلانات مستقلة.</p>
</main>
<script>
(function(){
  var START = ${Number(startStep || 0)};
  var form = document.getElementById('wizForm');
  var steps = Array.prototype.slice.call(document.querySelectorAll('.wiz-step'));
  var idx = Math.min(Math.max(START, 0), steps.length - 1);
  var pfill = document.getElementById('pfill');
  var pstep = document.getElementById('pstep');
  var ptitle = document.getElementById('ptitle');
  var btnBack = document.getElementById('btnBack');
  var btnNext = document.getElementById('btnNext');
  var btnSubmit = document.getElementById('btnSubmit');
  var errBox = document.getElementById('wizError');
  var GOALS = {video_views:'مشاهدات فيديو', channel_subs:'مشتركين للقناة', site_visits:'زيارات موقع'};

  function showError(m){ if(!m){ errBox.hidden=true; errBox.textContent=''; return; } errBox.hidden=false; errBox.textContent=m; }
  function val(n){ var el=form.querySelector('[name="'+n+'"]'); return el?String(el.value||'').trim():''; }
  function radio(n){ var el=form.querySelector('[name="'+n+'"]:checked'); return el?el.value:''; }
  function selText(n){ var el=form.querySelector('[name="'+n+'"]'); if(!el) return ''; var o=el.options[el.selectedIndex]; return o&&o.value?o.textContent:''; }
  function interests(){ return Array.prototype.slice.call(form.querySelectorAll('[name="interests"]:checked')).map(function(c){return c.value;}); }

  function fillPreview(){
    var t=document.getElementById('pvTitle'), d=document.getElementById('pvDesc'), u=document.getElementById('pvUrl');
    if(!t) return;
    t.textContent = val('ad_title') || 'عنوان الإعلان';
    d.textContent = val('ad_desc') || 'وصف الإعلان هيظهر هنا.';
    var link = val('ad_url');
    u.textContent = link ? link.replace(/^https?:\\/\\//,'').slice(0,40) : 'example.com';
  }

  function fillReview(){
    var rows = [
      ['الهدف', GOALS[radio('goal')] || '', 0],
      ['اسم الحملة', val('campaign_name'), 1],
      ['الميزانية اليومية', val('daily_budget') ? val('daily_budget') + ' ج.م' : '', 1],
      ['البداية', val('start_date'), 1],
      ['النهاية', val('end_date') || 'مفتوحة', 1],
      ['الحد الأقصى للتكلفة', val('max_cpa') ? val('max_cpa') + ' ج.م' : '—', 1],
      ['البلد', selText('country'), 2],
      ['اللغة', selText('language'), 2],
      ['الفئة العمرية', selText('age_range'), 2],
      ['الاهتمامات', interests().join('، ') || '—', 2],
      ['عنوان الإعلان', val('ad_title'), 3],
      ['الوصف', val('ad_desc'), 3],
      ['اللينك', val('ad_url'), 3]
    ];
    var html='';
    rows.forEach(function(r){
      html += '<div class="review-row"><span class="review-label">'+r[0]+'</span><span class="review-value">'+(r[1]||'—')+'</span>'+
        '<button type="button" class="link review-edit" data-goto="'+r[2]+'">تعديل</button></div>';
    });
    var box=document.getElementById('review');
    box.innerHTML=html;
    Array.prototype.forEach.call(box.querySelectorAll('.review-edit'), function(b){
      b.addEventListener('click', function(){ idx=Number(b.getAttribute('data-goto')); render(); });
    });
  }

  function render(){
    steps.forEach(function(s,i){ s.hidden = i!==idx; });
    pfill.style.width = Math.round(((idx+1)/steps.length)*100)+'%';
    pstep.textContent = 'خطوة '+(idx+1)+' من '+steps.length;
    ptitle.textContent = steps[idx].getAttribute('data-title')||'';
    btnBack.style.visibility = idx===0?'hidden':'visible';
    btnNext.hidden = idx===steps.length-1;
    btnSubmit.hidden = idx!==steps.length-1;
    if(idx===steps.length-1) fillReview();
    showError('');
  }

  function invalid(el){ el.classList.add('is-invalid'); }
  function clearInvalid(){ Array.prototype.forEach.call(form.querySelectorAll('.is-invalid'), function(e){ e.classList.remove('is-invalid'); }); }

  function validate(i){
    clearInvalid();
    var s=steps[i];
    var req=Array.prototype.slice.call(s.querySelectorAll('[data-required]'));
    for(var k=0;k<req.length;k++){ if(!String(req[k].value||'').trim()){ invalid(req[k]); return 'لازم تكمل الحقل ده.'; } }
    if(i===0 && !radio('goal')) return 'اختار هدف الحملة.';
    if(i===1){
      if(Number(val('daily_budget'))<50) return 'أقل ميزانية يومية 50 ج.م.';
      if(val('end_date') && val('start_date') && val('end_date') < val('start_date')) return 'تاريخ النهاية لازم يكون بعد البداية.';
    }
    if(i===3){
      var u=val('ad_url');
      if(!/^https?:\\/\\/[^\\s.]+\\.[^\\s]+/.test(u)) return 'اللينك لازم يبدأ بـ http:// أو https://';
    }
    if(i===4 && !document.getElementById('termsBox').checked) return 'لازم توافق على إرسال الحملة للمراجعة.';
    return '';
  }

  btnNext.addEventListener('click', function(){
    var m=validate(idx); if(m){ showError(m); return; }
    if(idx===3) fillPreview();
    idx=Math.min(idx+1, steps.length-1); render();
  });
  btnBack.addEventListener('click', function(){ idx=Math.max(idx-1,0); render(); });
  ['ad_title','ad_desc','ad_url'].forEach(function(n){
    var el=form.querySelector('[name="'+n+'"]');
    if(el) el.addEventListener('input', fillPreview);
  });
  form.addEventListener('submit', function(e){
    for(var i=0;i<steps.length;i++){
      var m=validate(i);
      if(m){ e.preventDefault(); idx=i; render(); showError(m); return; }
    }
  });
  render(); fillPreview();
})();
</script>`;
  return shell({ user, body, title: 'حملة جديدة' });
}

function advertiserDashboardPage({ user, campaigns, totals, days }) {
  const max = Math.max(1, ...days.map((d) => Number(d.cost_piastres || 0)));
  const chart = `<div class="chart">${days
    .map((d) => {
      const h = Math.round((Number(d.cost_piastres || 0) / max) * 100);
      const label = String(d.day || '').slice(8, 10) + '/' + String(d.day || '').slice(5, 7);
      return `<div class="bar-col" title="${label}: ${V.egp(d.cost_piastres)}"><div class="bar-track"><div class="bar-fill" style="height:${Math.max(h, 2)}%"></div></div><span class="bar-label">${label}</span></div>`;
    })
    .join('')}</div>`;

  const rows = campaigns.length
    ? campaigns
        .map(
          (c) => `<tr>
        <td><a class="link" href="/advertise/campaigns/${c.id}"><strong>${V.esc(c.name)}</strong></a><div class="muted small">${goalLabel(c.goal)} · ${V.esc(c.country || '')}</div></td>
        <td>${statusBadge(c.status)}</td>
        <td>${V.egp(c.daily_budget_piastres)}</td>
        <td>${V.num(c.impressions)}</td>
        <td>${V.num(c.clicks)}</td>
        <td>${V.egp(c.cost_piastres)}</td>
      </tr>`
        )
        .join('')
    : '';

  const body = `<main class="dash">
  <div class="wrap">
    <div class="dash-head">
      <div><h1>حملاتي</h1><p class="muted">حساب المعلن: ${V.esc(user.name)}</p></div>
      <a class="btn btn-primary btn-sm" href="/advertise/new">حملة جديدة</a>
    </div>
    <div class="ad-note">الأرقام هنا بتتحسب لما الإعلانات تبدأ تظهر فعلًا. لحد ما يبقى فيه مخزون مواقع كفاية أو ربط بحساب إعلانات، الحملات بتفضل محفوظة ومراجَعة من غير ظهور أو تكلفة.</div>
    <div class="stats">
      <div class="stat"><span class="stat-label">عدد الحملات</span><strong class="stat-value">${V.num(campaigns.length)}</strong></div>
      <div class="stat"><span class="stat-label">الظهور</span><strong class="stat-value">${V.num(totals.impressions)}</strong></div>
      <div class="stat"><span class="stat-label">النقرات</span><strong class="stat-value">${V.num(totals.clicks)}</strong></div>
      <div class="stat"><span class="stat-label">التكلفة</span><strong class="stat-value">${V.egp(totals.cost)}</strong></div>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>التكلفة آخر 14 يوم</h2><span class="muted small">بالجنيه المصري</span></div>
      ${chart}
    </section>
    <section class="panel">
      <div class="panel-head"><h2>كل الحملات</h2><a class="btn btn-ghost btn-sm" href="/advertise/export.csv">تصدير CSV (كل الحملات)</a></div>
      ${
        campaigns.length
          ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>الحملة</th><th>الحالة</th><th>الميزانية اليومية</th><th>الظهور</th><th>النقرات</th><th>التكلفة</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`
          : `<div class="empty"><h3>مفيش حملات لسه</h3><p>ابدأ حملتك الأولى واختار هدفها وميزانيتها.</p><a class="btn btn-primary" href="/advertise/new">أنشئ حملة</a></div>`
      }
    </section>
  </div>
</main>`;
  return V.layout({ title: 'حملاتي', user, body });
}


function campaignDetailPage({ user, campaign, rows, totals, days }) {
  const max = Math.max(1, ...days.map((d) => Number(d.cost_piastres || 0)));
  const chart = `<div class="chart">${days
    .map((d) => {
      const h = Math.round((Number(d.cost_piastres || 0) / max) * 100);
      const label = String(d.day || '').slice(8, 10) + '/' + String(d.day || '').slice(5, 7);
      return `<div class="bar-col" title="${label}: ${V.egp(d.cost_piastres)}"><div class="bar-track"><div class="bar-fill" style="height:${Math.max(h, 2)}%"></div></div><span class="bar-label">${label}</span></div>`;
    })
    .join('')}</div>`;

  const dailyRows = rows.length
    ? rows
        .map((r) => {
          const cpc = r.clicks ? Math.round(Number(r.cost_piastres) / Number(r.clicks)) : 0;
          const ctr = r.impressions ? (Number(r.clicks) / Number(r.impressions)) * 100 : 0;
          return `<tr>
        <td>${V.esc(String(r.day).slice(8, 10) + '/' + String(r.day).slice(5, 7) + '/' + String(r.day).slice(0, 4))}</td>
        <td>${V.num(r.impressions)}</td>
        <td>${V.num(r.clicks)}</td>
        <td>${V.egp(r.cost_piastres)}</td>
        <td>${cpc ? V.egp(cpc) : '—'}</td>
        <td>${ctr.toFixed(2)}%</td>
      </tr>`;
        })
        .join('')
    : '';

  const cpcTotal = totals.clicks ? Math.round(totals.cost / totals.clicks) : 0;
  const ctrTotal = totals.impressions ? (totals.clicks / totals.impressions) * 100 : 0;

  const body = `<main class="dash">
  <div class="wrap">
    <div class="dash-head">
      <div>
        <p class="muted small"><a class="link" href="/advertise/dashboard">حملاتي</a> / تفاصيل الحملة</p>
        <h1>${V.esc(campaign.name)}</h1>
        <p class="muted">${goalLabel(campaign.goal)} · ${statusBadge(campaign.status)}</p>
      </div>
      <a class="btn btn-ghost btn-sm" href="/advertise/campaigns/${campaign.id}/export.csv">تصدير CSV</a>
    </div>
    <div class="ad-note">الأرقام دي بتتحسب من التشغيل الفعلي بس. الحملة محفوظة ومتراجعة، والظهور بيبدأ لما يبقى فيه مخزون مواقع كفاية أو ربط بحساب إعلانات.</div>
    <div class="stats">
      <div class="stat"><span class="stat-label">الظهور</span><strong class="stat-value">${V.num(totals.impressions)}</strong></div>
      <div class="stat"><span class="stat-label">النقرات</span><strong class="stat-value">${V.num(totals.clicks)}</strong></div>
      <div class="stat"><span class="stat-label">التكلفة</span><strong class="stat-value">${V.egp(totals.cost)}</strong></div>
      <div class="stat"><span class="stat-label">تكلفة النقرة (CPC)</span><strong class="stat-value">${cpcTotal ? V.egp(cpcTotal) : '—'}</strong></div>
    </div>
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head"><h2>إعدادات الحملة</h2></div>
        <div class="review review-plain">
          <div class="review-row"><span class="review-label">الميزانية اليومية</span><span class="review-value">${V.egp(campaign.daily_budget_piastres)}</span></div>
          <div class="review-row"><span class="review-label">المدة</span><span class="review-value">${V.esc(fmtDmy(campaign.start_date))} ← ${campaign.end_date ? V.esc(fmtDmy(campaign.end_date)) : 'مفتوحة'}</span></div>
          <div class="review-row"><span class="review-label">الحد الأقصى للتكلفة</span><span class="review-value">${campaign.max_cpa_piastres ? V.egp(campaign.max_cpa_piastres) : '—'}</span></div>
          <div class="review-row"><span class="review-label">الاستهداف</span><span class="review-value">${V.esc([campaign.country, campaign.language, ageLabel(campaign.age_range)].filter(Boolean).join(' · ') || '—')}</span></div>
          <div class="review-row"><span class="review-label">الاهتمامات</span><span class="review-value">${V.esc(campaign.interests || '—')}</span></div>
          <div class="review-row"><span class="review-label">الإعلان</span><span class="review-value">${V.esc(campaign.ad_title || '')}<div class="muted small" dir="ltr">${V.esc(campaign.ad_url || '')}</div></span></div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>التكلفة آخر 14 يوم</h2><span class="muted small">نسبة النقر ${ctrTotal.toFixed(2)}%</span></div>
        ${chart}
      </section>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>التفصيل اليومي</h2><span class="muted small">${rows.length} يوم فيه بيانات</span></div>
      ${
        rows.length
          ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>اليوم</th><th>الظهور</th><th>النقرات</th><th>التكلفة</th><th>CPC</th><th>نسبة النقر</th></tr></thead>
        <tbody>${dailyRows}</tbody></table></div>`
          : `<div class="empty"><h3>مفيش أرقام لسه</h3><p>أول ما الحملة تبدأ تظهر فعلًا، التفصيل اليومي هيتسجل هنا يوم بيوم.</p></div>`
      }
    </section>
  </div>
</main>`;
  return V.layout({ title: 'تفاصيل الحملة', user, body });
}

function campaignsPanel(campaigns) {
  const rows = campaigns.length
    ? campaigns
        .map(
          (c) => `<tr>
      <td>#${c.id}<div class="muted small">${V.esc(c.name)}</div></td>
      <td>${V.esc(c.owner_name || '')}<div class="muted small" dir="ltr">${V.esc(c.owner_email || '')}</div></td>
      <td>${goalLabel(c.goal)}</td>
      <td>${V.egp(c.daily_budget_piastres)}</td>
      <td>${statusBadge(c.status)}</td>
      <td class="actions">
        <form class="inline" method="post" action="/admin/campaigns/${c.id}/approve"><button class="btn btn-primary btn-xs" type="submit">موافقة</button></form>
        <form class="inline" method="post" action="/admin/campaigns/${c.id}/pause"><button class="btn btn-ghost btn-xs" type="submit">إيقاف</button></form>
        <form class="inline" method="post" action="/admin/campaigns/${c.id}/reject"><button class="btn btn-ghost btn-xs" type="submit">رفض</button></form>
      </td>
    </tr>`
        )
        .join('')
    : '';
  return `<section class="panel">
      <div class="panel-head"><h2>حملات المعلنين</h2><span class="muted small">${campaigns.length} حملة</span></div>
      ${
        campaigns.length
          ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>الحملة</th><th>المعلن</th><th>الهدف</th><th>الميزانية اليومية</th><th>الحالة</th><th>إجراء</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`
          : `<div class="empty"><h3>مفيش حملات</h3><p>أول ما معلن يرسل حملة هتظهر هنا للمراجعة.</p></div>`
      }
    </section>`;
}

module.exports = { adStartPage, advertiserRegisterPage, campaignWizardPage, advertiserDashboardPage, campaignDetailPage, campaignsPanel, goalLabel };
