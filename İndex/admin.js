/* ============================================================
   NEXQUAL ADMIN PANEL v2.0 — GOD MODE
   7 Kategori · 20 Modül · Otomatik Modül Tespiti
   ─────────────────────────────────────────────────────────
   ENTEGRASYON (3 adım):
   1) index.html </body> öncesi: <script src="admin.js"></script>
   2) nav() fonksiyonu: else if(page==='admin'){ NQAdmin.open(); }
   3) page-admin div'ini boşalt: <div id="page-admin" class="page"></div>
   ─────────────────────────────────────────────────────────
   Admin email: ertugrulkaymaz@gmail.com
   Supabase is_admin=true olmalı.
============================================================ */

const NQAdmin = (() => {

/* ════════════════════════════════════════════════════════════
   CONFIG
════════════════════════════════════════════════════════════ */
const ADMIN_EMAIL  = 'ertugrulkaymaz@gmail.com';
const SB_URL       = 'https://ewpgbfwlkvtoxzrxooao.supabase.co';
const SB_KEY       = 'sb_publishable_1dPDu5UVgPNCvIprZuHNkA_Wtu-M-9O';
const RESEND_KEY   = 're_NHwzRnKE_2tWXiPHtCgXsXSijZXZwjFcP';
const GROQ_KEY     = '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';
const FINNHUB_KEY  = 'd72laapr01qlfd9nlhugd72laapr01qlfd9nlhv0';

/* ════════════════════════════════════════════════════════════
   UTILS
════════════════════════════════════════════════════════════ */
const db = () => typeof sb !== 'undefined' ? sb : null;
const safeQ = async (promise, fallback={data:[]}) => { try { return await promise; } catch(e) { return fallback; } };
const cu = () => typeof S !== 'undefined' ? S?.user : null;
const toast = (m,t='info') => typeof window.toast==='function' && window.toast(m,t);
const esc = s => (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const ago = d => { const s=Math.floor((Date.now()-new Date(d))/1e3); return s<60?'just now':s<3600?Math.floor(s/60)+'m ago':s<86400?Math.floor(s/3600)+'h ago':Math.floor(s/86400)+'d ago'; };
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';
const fmtNum = n => { if(!n&&n!==0)return'—'; if(n>=1e9)return(n/1e9).toFixed(1)+'B'; if(n>=1e6)return(n/1e6).toFixed(1)+'M'; if(n>=1e3)return(n/1e3).toFixed(1)+'K'; return String(n); };
const sleep = ms => new Promise(r=>setTimeout(r,ms));

/* ════════════════════════════════════════════════════════════
   STATE
════════════════════════════════════════════════════════════ */
let _sec = 'dashboard';
let _cache = {};
let _realtimeChannel = null;
let _liveMetricsInterval = null;
let _editorBlocks = [];
let _adminWhaleTab = 'insider';
let _searchTimers = {};
let _auditBuffer = [];

/* ════════════════════════════════════════════════════════════
   AUTO MODULE DETECTION
   index.html içindeki sayfaları otomatik tespit eder.
   Yeni bir sayfa eklendiğinde admin otomatik modül açar.
════════════════════════════════════════════════════════════ */
function _detectModules() {
  const modules = [];
  // Supabase tablolarını tara
  const knownTables = [
    'profiles','posts','signals','alarms','portfolio',
    'messages','notifications','comments','predictions',
    'insider_trades','congress_trades','fund_holdings',
    'whale_alerts','company_profiles','site_settings',
    'reports','blocks','poll_votes','chat_messages',
    'subscriptions','transactions','audit_logs',
  ];
  // DOM'daki page-* div'lerini tara
  document.querySelectorAll('[id^="page-"]').forEach(el => {
    const name = el.id.replace('page-','');
    if(!['admin','home','markets','news','analysis','earnings',
         'forum','watchlist','portfolio','alarms','trading',
         'whales','aichat','ai','notifications','profile',
         'messages','leaderboard','polls','signal','alpha'].includes(name)){
      modules.push({id:'custom_'+name, icon:'📄', label:name, custom:true});
    }
  });
  return modules;
}

/* ════════════════════════════════════════════════════════════
   AUDIT LOGGER — Her admin aksiyonunu kaydeder
════════════════════════════════════════════════════════════ */
async function _audit(action, detail='', target='') {
  const entry = {
    admin_email: ADMIN_EMAIL,
    action,
    detail: String(detail).slice(0,500),
    target: String(target).slice(0,100),
    ip: 'client',
    ts: new Date().toISOString(),
  };
  _auditBuffer.push(entry);
  // Supabase'e yaz
  try {
    await db()?.from('audit_logs').insert(entry);
  } catch(e) {
    // audit_logs tablosu yoksa localStorage'a yaz
    const logs = JSON.parse(localStorage.getItem('nq_audit')||'[]');
    logs.unshift(entry);
    localStorage.setItem('nq_audit', JSON.stringify(logs.slice(0,500)));
  }
}

/* ════════════════════════════════════════════════════════════
   AUTH GUARD
════════════════════════════════════════════════════════════ */
function _isAdmin() {
  const u = cu();
  return u && (u.isAdmin === true || u.email === ADMIN_EMAIL);
}

/* ════════════════════════════════════════════════════════════
   CSS INJECTION
════════════════════════════════════════════════════════════ */
function _injectStyles() {
  if(document.getElementById('nqa-styles')) return;
  const s = document.createElement('style');
  s.id = 'nqa-styles';
  s.textContent = `
    #nqa { --c0:#060910; --c1:#0d1117; --c2:#131920; --c3:#1a2230;
           --b1:rgba(255,255,255,0.06); --b2:rgba(255,255,255,0.10);
           --ac:#00d4aa; --ab:#0088ff; --ar:#ff4d6d; --ay:#ffd166; --ap:#a78bfa;
           --tx:#e8edf2; --t2:#8b96a3; --t3:#4a5568;
           font-family:'Sora',sans-serif; box-sizing:border-box; }
    #nqa *, #nqa *::before, #nqa *::after { box-sizing:inherit; }
    #nqa ::-webkit-scrollbar { width:3px; height:3px; }
    #nqa ::-webkit-scrollbar-thumb { background:var(--b2); border-radius:99px; }
    #nqa input,#nqa textarea,#nqa select {
      background:var(--c2); border:1px solid var(--b1); border-radius:7px;
      padding:8px 11px; font-size:13px; color:var(--tx);
      font-family:'Sora',sans-serif; outline:none; width:100%;
      transition:border-color .15s; }
    #nqa input:focus,#nqa textarea:focus,#nqa select:focus { border-color:var(--ac); }
    #nqa textarea { resize:vertical; }
    @keyframes nqaSpin { to { transform:rotate(360deg) } }
    @keyframes nqaFade { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
    @keyframes nqaPulse { 0%,100%{opacity:1} 50%{opacity:.4} }
    @keyframes nqaBar { from{width:0} to{width:var(--w)} }
    .nqa-fade { animation:nqaFade .2s ease; }
    .nqa-spin { animation:nqaSpin .7s linear infinite; }
    .nqa-pulse { animation:nqaPulse 2s infinite; }
    .nqa-nav-item { display:flex;align-items:center;gap:9px;padding:8px 11px;
      border-radius:8px;cursor:pointer;font-size:12.5px;color:var(--t2);
      margin-bottom:2px;transition:all .12s;user-select:none; }
    .nqa-nav-item:hover { background:var(--b1); color:var(--tx); }
    .nqa-nav-item.active { background:rgba(0,212,170,.12); color:var(--ac); }
    .nqa-nav-group { font-size:9.5px;font-weight:700;color:var(--t3);
      text-transform:uppercase;letter-spacing:.8px;padding:10px 11px 4px; }
    .nqa-card { background:var(--c1);border:1px solid var(--b1);border-radius:11px; }
    .nqa-card:hover { border-color:var(--b2); }
    .nqa-stat { padding:16px 18px; }
    .nqa-stat .lbl { font-size:10.5px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px; }
    .nqa-stat .val { font-size:26px;font-weight:700;font-family:'JetBrains Mono',monospace;line-height:1; }
    .nqa-stat .sub { font-size:11px;color:var(--t3);margin-top:4px; }
    .nqa-btn { display:inline-flex;align-items:center;gap:5px;padding:5px 11px;
      border-radius:6px;border:1px solid var(--b2);font-size:12px;font-weight:600;
      cursor:pointer;font-family:'Sora',sans-serif;transition:all .12s;background:var(--c2);color:var(--t2); }
    .nqa-btn:hover { color:var(--tx);border-color:var(--b2);filter:brightness(1.15); }
    .nqa-btn.primary { background:rgba(0,212,170,.12);border-color:rgba(0,212,170,.3);color:var(--ac); }
    .nqa-btn.danger  { background:rgba(255,77,109,.08);border-color:rgba(255,77,109,.25);color:var(--ar); }
    .nqa-btn.yellow  { background:rgba(255,209,102,.08);border-color:rgba(255,209,102,.25);color:var(--ay); }
    .nqa-btn.purple  { background:rgba(167,139,250,.08);border-color:rgba(167,139,250,.25);color:var(--ap); }
    .nqa-btn.blue    { background:rgba(0,136,255,.08);border-color:rgba(0,136,255,.25);color:var(--ab); }
    .nqa-btn.lg { padding:9px 18px;font-size:13px; }
    .nqa-table-row { display:grid;padding:9px 14px;border-bottom:1px solid var(--b1);
      align-items:center;gap:8px;font-size:12.5px;transition:background .1s; }
    .nqa-table-row:hover { background:rgba(255,255,255,.02); }
    .nqa-table-head { display:grid;padding:8px 14px;background:rgba(255,255,255,.03);
      font-size:10px;font-weight:700;color:var(--t3);letter-spacing:.5px;
      text-transform:uppercase;border-bottom:1px solid var(--b1);border-radius:11px 11px 0 0; }
    .nqa-badge { display:inline-flex;align-items:center;padding:2px 7px;border-radius:4px;
      font-size:10px;font-weight:700;letter-spacing:.3px; }
    .nqa-badge.green  { background:rgba(0,212,170,.12);color:var(--ac); }
    .nqa-badge.red    { background:rgba(255,77,109,.12);color:var(--ar); }
    .nqa-badge.yellow { background:rgba(255,209,102,.12);color:var(--ay); }
    .nqa-badge.blue   { background:rgba(0,136,255,.12);color:var(--ab); }
    .nqa-badge.purple { background:rgba(167,139,250,.12);color:var(--ap); }
    .nqa-badge.grey   { background:rgba(139,150,163,.12);color:var(--t2); }
    .nqa-tab { padding:7px 14px;border-radius:7px;cursor:pointer;font-size:12px;
      font-weight:600;color:var(--t2);border:1px solid transparent;transition:all .12s; }
    .nqa-tab.active { background:rgba(0,212,170,.1);color:var(--ac);border-color:rgba(0,212,170,.25); }
    .nqa-tab:hover:not(.active) { background:var(--b1);color:var(--tx); }
    .nqa-progress { height:5px;background:var(--c3);border-radius:99px;overflow:hidden; }
    .nqa-progress-bar { height:100%;border-radius:99px;transition:width .6s ease; }
    .nqa-toggle { width:42px;height:23px;border-radius:99px;position:relative;
      cursor:pointer;border:none;transition:background .2s;flex-shrink:0; }
    .nqa-toggle .knob { position:absolute;top:3px;width:17px;height:17px;
      border-radius:50%;background:#fff;transition:left .2s;left:3px; }
    .nqa-toggle.on { background:var(--ac); }
    .nqa-toggle.on .knob { left:22px; }
    .nqa-toggle.off { background:var(--c3); }
    .nqa-modal-bg { position:fixed;inset:0;z-index:10100;background:rgba(0,0,0,.75);
      display:flex;align-items:center;justify-content:center;padding:16px;
      backdrop-filter:blur(8px);animation:nqaFade .15s ease; }
    .nqa-modal { background:var(--c1);border:1px solid var(--b2);border-radius:14px;
      padding:26px;width:100%;position:relative;max-height:90vh;overflow-y:auto; }
    .nqa-live-dot { width:7px;height:7px;border-radius:50%;background:var(--ac);
      display:inline-block;animation:nqaPulse 1.5s infinite; }
    .nqa-section-title { font-size:19px;font-weight:700;letter-spacing:-.4px;color:var(--tx);margin-bottom:4px; }
    .nqa-section-sub { font-size:12.5px;color:var(--t3);margin-bottom:22px; }
    .nqa-grid-2 { display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px; }
    .nqa-grid-3 { display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px; }
    .nqa-grid-4 { display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px; }
    .nqa-alert { padding:11px 14px;border-radius:8px;font-size:13px;
      display:flex;align-items:flex-start;gap:9px; }
    .nqa-alert.warn { background:rgba(255,209,102,.08);border:1px solid rgba(255,209,102,.2);color:var(--ay); }
    .nqa-alert.error { background:rgba(255,77,109,.08);border:1px solid rgba(255,77,109,.2);color:var(--ar); }
    .nqa-alert.info  { background:rgba(0,136,255,.08);border:1px solid rgba(0,136,255,.2);color:var(--ab); }
    .nqa-alert.ok    { background:rgba(0,212,170,.08);border:1px solid rgba(0,212,170,.2);color:var(--ac); }
    .nqa-metric-spark { display:flex;align-items:flex-end;gap:2px;height:32px; }
    .nqa-metric-spark span { flex:1;border-radius:2px 2px 0 0;min-width:4px;transition:height .3s; }

    /* ── MOBİL RESPONSIVE ── */
    @media (max-width:768px) {
      #nqa-sidebar { display:none !important; }
      #nqa-sidebar.open { display:block !important; position:fixed;top:52px;left:0;bottom:0;z-index:200;width:240px;box-shadow:4px 0 20px rgba(0,0,0,.5); }
      #nqa-content { padding:14px 12px !important; }
      #nqa-topbar  { padding:0 10px !important; }
      .nqa-grid-2, .nqa-grid-3, .nqa-grid-4 { grid-template-columns:1fr !important; }
      .nqa-table-head, .nqa-table-row { font-size:11px !important; }
      #nqa-gsearch { max-width:160px !important; }
      #nqa-top-pills { display:none !important; }
      #nqa-mobile-menu { display:flex !important; }
    }
    @media (min-width:769px) {
      #nqa-mobile-menu { display:none !important; }
    }
    #nqa-mobile-overlay { display:none; }
    #nqa-mobile-overlay.open { display:block;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:199; }
  `;
  document.head.appendChild(s);
}

/* ════════════════════════════════════════════════════════════
   SHELL — Ana panel yapısı
════════════════════════════════════════════════════════════ */
const NAV_GROUPS = [
  { label: 'Overview', items: [
    { id:'dashboard',       icon:'📊', label:'Dashboard' },
    { id:'livechart',       icon:'📡', label:'Canlı İzleme' },
    { id:'realtime',        icon:'⚡', label:'API Durumu' },
    { id:'analytics',       icon:'📈', label:'Analitik & Büyüme' },
    { id:'searchanalytics', icon:'🔍', label:'Arama Analizi' },
  ]},
  { label: 'Kullanıcılar', items: [
    { id:'users',     icon:'👥', label:'Kullanıcı Yönetimi' },
    { id:'roles',     icon:'🔐', label:'Roller & Yetkiler' },
    { id:'sessions',  icon:'🖥',  label:'Oturum & IP Logları' },
    { id:'gamification', icon:'🎮', label:'Oyunlaştırma' },
  ]},
  { label: 'İçerik', items: [
    { id:'posts',     icon:'💬', label:'Forum & Gönderiler' },
    { id:'chat',      icon:'🗨',  label:'Chat Moderasyonu' },
    { id:'comments',  icon:'💭', label:'Yorumlar' },
    { id:'polls',     icon:'📊', label:'Anketler' },
    { id:'notifs',    icon:'🔔', label:'Bildirim Gönder' },
    { id:'signals',   icon:'⚡', label:'Signal Yönetimi' },
    { id:'companies', icon:'🏢', label:'Şirket Profilleri' },
    { id:'pages',     icon:'📄', label:'Sayfa Yöneticisi' },
    { id:'cms',       icon:'✏️', label:'CMS & SEO' },
  ]},
  { label: 'Finans Verileri', items: [
    { id:'whales',    icon:'🐋', label:'Whale Room' },
    { id:'alarms',    icon:'🔔', label:'Fiyat Alarmleri' },
    { id:'portfolio', icon:'💼', label:'Portföyler' },
  ]},
  { label: 'Platform', items: [
    { id:'apis',        icon:'🔌', label:'API & Veri Kaynakları' },
    { id:'monetize',    icon:'💰', label:'Finans & Abonelik' },
    { id:'emails',      icon:'📧', label:'E-posta Merkezi' },
    { id:'predictions', icon:'🎯', label:'Tahmin Yönetimi' },
    { id:'messages',    icon:'✉️', label:'Mesaj Moderasyonu' },
    { id:'reports',     icon:'⚑',  label:'Kullanıcı Raporları' },
  ]},
  { label: 'Sistem', items: [
    { id:'leaderboard',icon:'🏆', label:'Leaderboard' },
    { id:'webhooks',   icon:'🔗', label:'Webhook Yönetimi' },
    { id:'abtests',    icon:'🧪', label:'A/B Testler' },
    { id:'theme',      icon:'🎨', label:'Tema & Görünüm' },
    { id:'errorlogs',  icon:'🐛', label:'Hata Logları' },
    { id:'rls',        icon:'🔒', label:'RLS & Tablo Durumu' },
    { id:'banhistory', icon:'⛔', label:'Ban Geçmişi' },
    { id:'security',   icon:'🛡', label:'Güvenlik & WAF' },
    { id:'auditlogs',  icon:'📋', label:'Denetim İzleri' },
    { id:'backup',     icon:'💾', label:'Yedek & Sistem' },
    { id:'settings',   icon:'⚙️', label:'Platform Ayarları' },
  ]},
];

function _buildShell() {
  document.getElementById('nqa')?.remove();
  _injectStyles();

  const panel = document.createElement('div');
  panel.id = 'nqa';
  panel.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:var(--c0);color:var(--tx);overflow:hidden;';

  // Detect extra modules from index.html
  const extraModules = _detectModules();

  // Sidebar nav HTML
  const sidebarNav = NAV_GROUPS.map(g => `
    <div class="nqa-nav-group">${g.label}</div>
    ${g.items.map(item => `
      <div class="nqa-nav-item ${item.id===_sec?'active':''}" data-sec="${item.id}" onclick="NQAdmin._go('${item.id}')">
        <span style="font-size:14px;width:20px;text-align:center">${item.icon}</span>
        <span>${item.label}</span>
        <span id="nqa-badge-${item.id}" style="margin-left:auto;display:none;background:rgba(255,77,109,.2);color:#ff4d6d;border-radius:99px;font-size:9px;font-weight:700;padding:1px 6px"></span>
      </div>`).join('')}
  `).join('') + (extraModules.length ? `
    <div class="nqa-nav-group">Özel Sayfalar</div>
    ${extraModules.map(m=>`<div class="nqa-nav-item" data-sec="${m.id}" onclick="NQAdmin._go('${m.id}')"><span style="font-size:14px;width:20px;text-align:center">${m.icon}</span><span>${m.label}</span></div>`).join('')}` : '');

  panel.innerHTML = `
    <!-- TOP BAR -->
    <div style="height:52px;background:rgba(6,9,16,.97);border-bottom:1px solid var(--b1);
      display:flex;align-items:center;padding:0 16px;gap:14px;flex-shrink:0;
      box-shadow:0 1px 0 rgba(255,255,255,.04),0 4px 20px rgba(0,0,0,.5);">

      <button id="nqa-mobile-menu" onclick="NQAdmin._toggleMobileMenu()" style="background:none;border:none;color:var(--t2);font-size:20px;cursor:pointer;padding:4px 8px;display:none">☰</button>
      <div style="display:flex;align-items:center;gap:9px;margin-right:6px;cursor:pointer" onclick="NQAdmin._go('dashboard')">
        <div style="width:30px;height:30px;border-radius:8px;background:linear-gradient(135deg,#00d4aa,#0088ff);
          display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:900;color:#060910;">N</div>
        <div>
          <div style="font-size:12.5px;font-weight:700;color:var(--tx);line-height:1">Nexqual</div>
          <div style="font-size:9px;font-weight:700;color:var(--ac);text-transform:uppercase;letter-spacing:1px">GOD MODE</div>
        </div>
      </div>

      <!-- Global Search -->
      <div style="flex:1;max-width:400px;display:flex;align-items:center;gap:8px;
        background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:0 11px;">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input id="nqa-gsearch" placeholder="Kullanıcı, gönderi, sembol ara... (Ctrl+K)" autocomplete="off"
          style="background:none;border:none;padding:8px 0;font-size:13px;color:var(--tx);width:100%;"
          oninput="NQAdmin._gsearch(this.value)" onkeydown="if(event.key==='Escape')this.value=''"/>
      </div>

      <!-- Live indicators -->
      <div style="display:flex;align-items:center;gap:14px;font-size:11px;color:var(--t3)">
        <span><span class="nqa-live-dot"></span> <span id="nqa-online-count">—</span> online</span>
        <span id="nqa-server-status" style="color:var(--ac)">● Supabase OK</span>
      </div>

      <!-- Quick stats pills -->
      <div id="nqa-top-pills" style="display:flex;gap:6px"></div>

      <!-- Right -->
      <div style="display:flex;align-items:center;gap:7px;margin-left:auto">
        <button class="nqa-btn" onclick="NQAdmin._refreshSection()" title="Yenile">🔄</button>
        <button class="nqa-btn yellow" onclick="NQAdmin._go('realtime')">📊 Canlı</button>
        <button class="nqa-btn danger" onclick="NQAdmin.close()">✕ Çıkış</button>
      </div>
    </div>

    <!-- BODY -->
    <div style="display:flex;flex:1;overflow:hidden;">

      <!-- SIDEBAR -->
      <div id="nqa-sidebar" style="width:218px;flex-shrink:0;background:rgba(8,12,20,.9);
        border-right:1px solid var(--b1);overflow-y:auto;padding:8px;">
        ${sidebarNav}
        <div style="border-top:1px solid var(--b1);margin:10px 6px;"></div>
        <div style="padding:8px 11px">
          <div style="font-size:9.5px;color:var(--t3);margin-bottom:4px">Admin</div>
          <div style="font-size:11.5px;font-weight:600;color:var(--ac)">${ADMIN_EMAIL}</div>
          <div style="font-size:10px;color:var(--t3);margin-top:2px" id="nqa-last-action">—</div>
        </div>
      </div>

      <!-- MAIN CONTENT -->
      <div id="nqa-content" style="flex:1;overflow-y:auto;padding:24px 28px;background:var(--c0);">
        <div style="display:flex;align-items:center;justify-content:center;height:200px;color:var(--t3)">
          <div class="nqa-spin" style="width:24px;height:24px;border:2px solid var(--b2);border-top-color:var(--ac);border-radius:50%;"></div>
        </div>
      </div>
    </div>

    <!-- MOBİL OVERLAY -->
    <div id="nqa-mobile-overlay" onclick="NQAdmin._closeMobileMenu()"></div>

    <!-- GLOBAL SEARCH RESULTS -->
    <div id="nqa-gsearch-results" style="display:none;position:fixed;top:60px;left:50%;transform:translateX(-50%);
      width:480px;background:var(--c1);border:1px solid var(--b2);border-radius:12px;
      z-index:10200;box-shadow:0 8px 40px rgba(0,0,0,.6);max-height:400px;overflow-y:auto;"></div>
  `;

  document.body.appendChild(panel);
  document.body.style.overflow = 'hidden';

  // Keyboard shortcut
  document.addEventListener('keydown', _keyHandler);
  _initKeyboardShortcuts();
  // Kaydedilmiş temayı uygula
  const savedTheme = localStorage.getItem('nqa_theme');
  if(savedTheme && ADMIN_THEMES[savedTheme]) {
    setTimeout(()=>{
      const panel=document.getElementById('nqa');
      if(panel) Object.entries(ADMIN_THEMES[savedTheme]).forEach(([k,v])=>panel.style.setProperty(k,v));
    },10);
  }
  // Start live metrics
  _startLiveMetrics();
  // Render initial section
  _go(_sec);
}

function _keyHandler(e) {
  if(!document.getElementById('nqa')) return;
  if((e.ctrlKey||e.metaKey) && e.key==='k') { e.preventDefault(); document.getElementById('nqa-gsearch')?.focus(); }
  if(e.key==='Escape') { document.getElementById('nqa-gsearch-results').style.display='none'; document.getElementById('nqa-gsearch').value=''; }
}

/* ════════════════════════════════════════════════════════════
   NAVIGATION
════════════════════════════════════════════════════════════ */
async function _go(sec) {
  _sec = sec;
  // Sidebar highlight
  document.querySelectorAll('.nqa-nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.sec === sec);
  });
  // Last action
  const la = document.getElementById('nqa-last-action');
  if(la) la.textContent = sec + ' · ' + new Date().toLocaleTimeString();

  const ct = document.getElementById('nqa-content');
  if(!ct) return;
  ct.innerHTML = `<div style="display:flex;align-items:center;gap:10px;color:var(--t3);padding:20px">
    <div class="nqa-spin" style="width:16px;height:16px;border:2px solid var(--b2);border-top-color:var(--ac);border-radius:50%;"></div>
    Yükleniyor...
  </div>`;

  const MAP = {
    dashboard:    _secDashboard,
    livechart:    _secLiveChart,
    searchanalytics: _secSearchAnalytics,
    realtime:     _secRealtime,
    analytics:    _secAnalytics,
    users:        _secUsers,
    roles:        _secRoles,
    sessions:     _secSessions,
    gamification: _secGamification,
    posts:        _secPosts,
    chat:         _secChat,
    comments:     _secComments,
    earnings:     _secEarnings,
    polls:        _secPolls,
    notifs:       _secNotifs,
    signals:      _secSignals,
    companies:    _secCompanies,
    pages:        _secPages,
    cms:          _secCMS,
    whales:       _secWhales,
    alarms:       _secAlarms,
    portfolio:    _secPortfolio,
    apis:         _secAPIs,
    monetize:     _secMonetize,
    emails:       _secEmails,
    predictions:  _secPredictions,
    messages:     _secMessages,
    reports:      _secReports,
    leaderboard:  _secLeaderboard,
    abtests:      _secABTests,
    theme:        _secTheme,
    errorlogs:    _secErrorLogs,
    rls:          _secRLS,
    banhistory:   _secBanHistory,
    webhooks:     _secWebhooks,
    security:     _secSecurity,
    auditlogs:    _secAuditLogs,
    backup:       _secBackup,
    settings:     _secSettings,
  };

  if(MAP[sec]) {
    try { await MAP[sec](ct); }
    catch(e) { ct.innerHTML = `<div class="nqa-alert error">⚠️ Hata: ${esc(e.message)}</div>`; console.error(e); }
  } else if(sec.startsWith('custom_')) {
    ct.innerHTML = _ph(`📄 Özel Sayfa: ${sec.replace('custom_','')}`, 'Bu sayfa index.html\'de tespit edildi.');
  }
}

function _refreshSection() { _go(_sec); }

/* ════════════════════════════════════════════════════════════
   UI HELPERS
════════════════════════════════════════════════════════════ */
const _ph = (t,s='') => `<div class="nqa-section-title">${t}</div>${s?`<div class="nqa-section-sub">${s}</div>`:''}`;

const _card = (html, cls='') => `<div class="nqa-card ${cls}">${html}</div>`;

const _stat = (icon,label,val,sub='',color='var(--ac)') => `
  <div class="nqa-card nqa-stat nqa-fade">
    <div class="lbl">${icon} ${label}</div>
    <div class="val" style="color:${color}">${val}</div>
    ${sub?`<div class="sub">${sub}</div>`:''}
  </div>`;

const _btn = (label, onclick, cls='', size='') =>
  `<button class="nqa-btn ${cls} ${size}" onclick="${onclick}">${label}</button>`;

const _badge = (text, color='grey') => `<span class="nqa-badge ${color}">${text}</span>`;

const _input = (id, ph, val='', type='text', extra='') =>
  `<input id="${id}" type="${type}" value="${esc(String(val))}" placeholder="${esc(ph)}" ${extra}/>`;

const _textarea = (id, ph, val='', rows=4) =>
  `<textarea id="${id}" placeholder="${esc(ph)}" rows="${rows}">${esc(String(val))}</textarea>`;

const _select = (id, opts, selected='') =>
  `<select id="${id}">${opts.map(o=>`<option value="${esc(o.v||o)}" ${(o.v||o)===selected?'selected':''}>${esc(o.l||o)}</option>`).join('')}</select>`;

const _label = (text) => `<label style="font-size:10.5px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:5px">${text}</label>`;

const _fieldGroup = (label, html) => `<div style="margin-bottom:12px">${_label(label)}${html}</div>`;

const _tableHead = (cols) => `<div class="nqa-table-head" style="grid-template-columns:${cols.map(c=>c.w||'1fr').join(' ')}">
  ${cols.map(c=>`<span>${c.l}</span>`).join('')}</div>`;

const _tableRow = (cols, cells, onclick='') => `
  <div class="nqa-table-row" style="grid-template-columns:${cols.map(c=>c.w||'1fr').join(' ')};${onclick?'cursor:pointer':''}" ${onclick?`onclick="${onclick}"`:''}>${cells.join('')}</div>`;

const _progress = (pct, color='var(--ac)') =>
  `<div class="nqa-progress"><div class="nqa-progress-bar" style="width:${pct}%;background:${color}"></div></div>`;

const _toggle = (id, on, onclick) =>
  `<button id="${id}" class="nqa-toggle ${on?'on':'off'}" onclick="${onclick}"><div class="knob"></div></button>`;

const _modal = (id, title, body, footer='') => {
  const m = document.createElement('div');
  m.className = 'nqa-modal-bg';
  m.id = id + '_bg';
  m.innerHTML = `<div class="nqa-modal" style="max-width:500px;">
    <button onclick="document.getElementById('${id}_bg').remove()" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--t3);font-size:18px;cursor:pointer">✕</button>
    <div style="font-size:17px;font-weight:700;margin-bottom:18px;color:var(--tx)">${title}</div>
    ${body}
    ${footer?`<div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end">${footer}</div>`:''}
  </div>`;
  m.onclick = e => { if(e.target===m) m.remove(); };
  document.body.appendChild(m);
  return m;
};

const _loading = (text='Yükleniyor...') => `
  <div style="display:flex;align-items:center;gap:10px;color:var(--t3);padding:20px">
    <div class="nqa-spin" style="width:14px;height:14px;border:2px solid var(--b2);border-top-color:var(--ac);border-radius:50%;"></div>
    ${text}
  </div>`;

/* ════════════════════════════════════════════════════════════
   LIVE METRICS — Top bar & sidebar
════════════════════════════════════════════════════════════ */
async function _startLiveMetrics() {
  clearInterval(_liveMetricsInterval);
  _updateLiveMetrics();
  _liveMetricsInterval = setInterval(_updateLiveMetrics, 30000);
}

async function _updateLiveMetrics() {
  try {
    const start = Date.now();
    const d = db(); if(!d) return;
    const [u, p, a] = await Promise.all([
      d.from('profiles').select('id',{count:'exact',head:true}),
      d.from('posts').select('id',{count:'exact',head:true}),
      d.from('alarms').select('id',{count:'exact',head:true}),
    ]);
    const ping = Date.now()-start;

    // Top pills
    const pills = document.getElementById('nqa-top-pills');
    if(pills) pills.innerHTML = [
      {l:'Users', v:u.count||0, c:'var(--ac)'},
      {l:'Posts', v:p.count||0, c:'var(--ab)'},
      {l:'Alarms',v:a.count||0, c:'var(--ay)'},
    ].map(x=>`<div style="background:var(--c2);border:1px solid var(--b1);border-radius:6px;padding:3px 9px;font-size:11px;color:${x.c}"><strong style="font-family:monospace">${x.v}</strong> ${x.l}</div>`).join('');

    // Server status
    const ss = document.getElementById('nqa-server-status');
    if(ss) ss.innerHTML = `<span style="color:${ping<500?'var(--ac)':'var(--ay)'}">● DB ${ping}ms</span>`;

    // Online count — Son 5 dakikada aktif profil (last_seen üzerinden)
    try {
      const fiveMinAgo = new Date(Date.now()-5*60000).toISOString();
      const {count:onlineCount} = await d.from('profiles').select('id',{count:'exact',head:true}).gte('last_seen',fiveMinAgo);
      const oc = document.getElementById('nqa-online-count');
      if(oc) oc.textContent = onlineCount||0;
    } catch(e) {
      const oc = document.getElementById('nqa-online-count');
      if(oc) oc.textContent = '—';
    }

    // Update nav badges
    const reports = await safeQ(d.from('reports').select('id',{count:'exact',head:true}), {count:0});
    _setBadge('reports', reports.count||0);

  } catch(e) {
    const ss = document.getElementById('nqa-server-status');
    if(ss) ss.innerHTML = '<span style="color:var(--ar)">● DB Error</span>';
  }
}

function _setBadge(sec, count) {
  const b = document.getElementById(`nqa-badge-${sec}`);
  if(!b) return;
  if(count > 0) { b.style.display='inline'; b.textContent=count; }
  else b.style.display='none';
}

/* ════════════════════════════════════════════════════════════
   GLOBAL SEARCH
════════════════════════════════════════════════════════════ */
let _gsTimer;
async function _gsearch(q) {
  const box = document.getElementById('nqa-gsearch-results');
  if(!box) return;
  clearTimeout(_gsTimer);
  if(!q.trim()) { box.style.display='none'; return; }
  box.style.display='block';
  box.innerHTML = _loading('Aranıyor...');
  _gsTimer = setTimeout(async () => {
    const d = db(); if(!d) return;
    const [users,posts] = await Promise.all([
      d.from('profiles').select('id,name,email').ilike('name',`%${q}%`).limit(5),
      d.from('posts').select('id,title,user_name').ilike('title',`%${q}%`).limit(5),
    ]);
    let html = '<div style="padding:8px">';
    if(users.data?.length) {
      html += `<div style="font-size:10px;color:var(--t3);padding:4px 6px;text-transform:uppercase;letter-spacing:.5px">Kullanıcılar</div>`;
      html += users.data.map(u=>`
        <div onclick="NQAdmin._go('users');NQAdmin._openUserModal('${u.id}')" class="nqa-table-row" style="grid-template-columns:auto 1fr;border-radius:7px;cursor:pointer;">
          <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--ac),var(--ab));display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910">${(u.name||'?').slice(0,2).toUpperCase()}</div>
          <div><div style="font-size:13px;font-weight:600">${esc(u.name)}</div><div style="font-size:11px;color:var(--t3)">${esc(u.email)}</div></div>
        </div>`).join('');
    }
    if(posts.data?.length) {
      html += `<div style="font-size:10px;color:var(--t3);padding:4px 6px;text-transform:uppercase;letter-spacing:.5px;margin-top:6px">Gönderiler</div>`;
      html += posts.data.map(p=>`
        <div onclick="NQAdmin._go('posts')" class="nqa-table-row" style="grid-template-columns:auto 1fr;border-radius:7px;cursor:pointer;">
          <span style="font-size:16px">💬</span>
          <div><div style="font-size:13px">${esc((p.title||'').slice(0,60))}</div><div style="font-size:11px;color:var(--t3)">by ${esc(p.user_name)}</div></div>
        </div>`).join('');
    }
    if(!users.data?.length && !posts.data?.length) {
      html += `<div style="padding:20px;text-align:center;color:var(--t3)">"${esc(q)}" için sonuç yok</div>`;
    }
    html += '</div>';
    box.innerHTML = html;
  }, 300);
  document.addEventListener('click', e => {
    if(!box.contains(e.target) && e.target.id!=='nqa-gsearch') box.style.display='none';
  }, {once:true});
}


/* ════════════════════════════════════════════════════════════
   1. DASHBOARD — Cache'li, zengin metrikler
════════════════════════════════════════════════════════════ */
let _dashCache = null;
let _dashCacheTime = 0;

async function _secDashboard(ct) {
  ct.innerHTML = _loading('Dashboard yükleniyor...');
  const d = db(); if(!d) { ct.innerHTML = '<div class="nqa-alert error">Supabase bağlantısı yok</div>'; return; }

  // 60 saniyelik cache
  const now = Date.now();
  let stats;
  if(_dashCache && now - _dashCacheTime < 60000) {
    stats = _dashCache;
  } else {
    const t0 = Date.now();
    const [users, posts, alarms, port, comments, chatMsgs] = await Promise.all([
      d.from('profiles').select('id,created_at,is_admin'),
      d.from('posts').select('id,created_at,likes,cat'),
      d.from('alarms').select('id,triggered,sym'),
      d.from('portfolio').select('id,sym'),
      safeQ(d.from('comments').select('id,created_at')),
      safeQ(d.from('chat_messages').select('id,created_at')),
    ]);
    const dbPing = Date.now()-t0;
    const DAY=864e5, WEEK=7*DAY, MONTH=30*DAY;
    stats = {
      users: users.data||[], posts: posts.data||[], alarms: alarms.data||[],
      port: port.data||[], comments: comments.data||[], chatMsgs: chatMsgs.data||[],
      dbPing,
      newToday:  (users.data||[]).filter(u=>now-new Date(u.created_at)<DAY).length,
      newWeek:   (users.data||[]).filter(u=>now-new Date(u.created_at)<WEEK).length,
      newMonth:  (users.data||[]).filter(u=>now-new Date(u.created_at)<MONTH).length,
      triggered: (alarms.data||[]).filter(a=>a.triggered).length,
      totalLikes:(posts.data||[]).reduce((s,p)=>s+(p.likes||0),0),
      admins:    (users.data||[]).filter(u=>u.is_admin).length,
      premium:   0,
      suspended: 0,
    };
    _dashCache = stats; _dashCacheTime = now;
  }

  const { users, posts, alarms, port, comments, chatMsgs,
          dbPing, newToday, newWeek, newMonth, triggered,
          totalLikes, admins, premium, suspended } = stats;

  // 14-day reg chart
  const days14 = Array.from({length:14},(_,i)=>{ const d2=new Date(); d2.setDate(d2.getDate()-(13-i)); return d2.toDateString(); });
  const regByDay = {}; days14.forEach(d2=>regByDay[d2]=0);
  users.forEach(u=>{ const k=new Date(u.created_at).toDateString(); if(k in regByDay) regByDay[k]++; });
  const maxReg = Math.max(...Object.values(regByDay),1);

  // Category breakdown
  const cats = {}; posts.forEach(p=>{ cats[p.cat||'general']=(cats[p.cat||'general']||0)+1; });
  const catColors = {stocks:'var(--ab)',crypto:'var(--ay)',macro:'var(--ap)',general:'var(--t2)'};

  ct.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;flex-wrap:wrap;gap:10px">
      <div>
        <div class="nqa-section-title">📊 Dashboard</div>
        <div class="nqa-section-sub">DB ping: ${dbPing}ms · Cache: 60s · ${new Date().toLocaleTimeString('tr')}</div>
      </div>
      ${_btn('🔄 Cache Temizle',"NQAdmin._clearDashCache()",'lg')}
    </div>

    <!-- ANA KPI GRID -->
    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('👥','Toplam Kullanıcı', fmtNum(users.length), '+'+newWeek+' bu hafta')}
      ${_stat('💬','Gönderi', fmtNum(posts.length), fmtNum(totalLikes)+' beğeni','var(--ab)')}
      ${_stat('🔔','Alarmlar', fmtNum(alarms.length), triggered+' tetiklendi','var(--ay)')}
      ${_stat('💼','Port. Pozisyon', fmtNum(port.length), 'tüm kullanıcılar','var(--ap)')}
    </div>

    <!-- İKİNCİL KPI -->
    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('🛡','Admin', admins, '', 'var(--ap)')}
      ${_stat('💎','Premium', premium, '', 'var(--ay)')}
      ${_stat('🚫','Askıda', suspended, '', 'var(--ar)')}
      ${_stat('💬','Yorum', fmtNum(comments.length), '', 'var(--t2)')}
    </div>

    <div class="nqa-grid-2" style="margin-bottom:18px">
      <!-- 14 günlük kayıt grafiği -->
      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📈 14 Günlük Kayıt Trendi</div>
          <div style="display:flex;align-items:flex-end;gap:3px;height:72px">
            ${days14.map((day,i)=>{
              const v=regByDay[day], h=Math.max(4,Math.round((v/maxReg)*68)), isToday=i===13;
              return `<div style="flex:1;cursor:default" title="${day}: ${v} kayıt">
                <div style="width:100%;background:${isToday?'var(--ac)':'rgba(0,212,170,.3)'};border-radius:3px 3px 0 0;height:${h}px;min-height:4px"></div>
              </div>`;
            }).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--t3);margin-top:5px">
            <span>${new Date(Date.now()-13*864e5).toLocaleDateString('tr',{month:'short',day:'numeric'})}</span>
            <span>Bugün (+${newToday})</span>
          </div>
        </div>
      `)}

      <!-- Platform özeti -->
      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📊 Platform Özeti</div>
          ${[
            ['👥 Bugün kayıt', newToday, 'var(--ac)'],
            ['📅 Bu ay kayıt', newMonth, 'var(--ab)'],
            ['💬 Chat mesajı', fmtNum(chatMsgs.length), 'var(--ap)'],
            ['⚡ Tetiklenen alarm', triggered, 'var(--ay)'],
            ['❤️ Toplam beğeni', fmtNum(totalLikes), 'var(--ar)'],
            ['🗄 DB ping', dbPing+'ms', dbPing<300?'var(--ac)':'var(--ay)'],
          ].map(([l,v,c])=>`
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--b1)">
              <span style="font-size:12px;color:var(--t3)">${l}</span>
              <span style="font-size:13px;font-weight:700;color:${c};font-family:monospace">${v}</span>
            </div>`).join('')}
        </div>
      `)}
    </div>

    <div class="nqa-grid-2" style="margin-bottom:18px">
      <!-- Kategori dağılımı -->
      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">💬 Gönderi Kategorileri</div>
          ${Object.entries(cats).map(([cat,n])=>{
            const pct=Math.round(n/(posts.length||1)*100), color=catColors[cat]||'var(--t2)';
            return `<div style="margin-bottom:10px">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                <span style="color:var(--t2);text-transform:capitalize">${cat}</span>
                <span style="color:${color};font-weight:700">${n} (${pct}%)</span>
              </div>${_progress(pct,color)}
            </div>`;
          }).join('')||'<span style="color:var(--t3)">Veri yok</span>'}
        </div>
      `)}

      <!-- Hızlı aksiyonlar -->
      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">⚡ Hızlı Aksiyonlar</div>
          <div style="display:flex;flex-direction:column;gap:7px">
            ${_btn('👥 Kullanıcı Yönetimi',"NQAdmin._go('users')",'primary lg')}
            ${_btn('💬 Gönderi Moderasyonu',"NQAdmin._go('posts')",'blue lg')}
            ${_btn('🔔 Bildirim Gönder',"NQAdmin._go('notifications')",'lg')}
            ${_btn('📧 Toplu E-posta',"NQAdmin._go('emails')",'lg')}
            ${_btn('🔌 API Durumu',"NQAdmin._go('realtime')",'lg')}
            ${_btn('📋 Denetim İzleri',"NQAdmin._go('auditlogs')",'yellow lg')}
          </div>
        </div>
      `)}
    </div>

    <!-- Kritik uyarılar -->
    <div id="nqa-dash-alerts" style="margin-bottom:18px"></div>

    <!-- Son kayıtlar -->
    ${_card(`
      <div style="padding:16px 18px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <div style="font-size:13px;font-weight:600;color:var(--t2)">🕒 Son Kayıtlar</div>
          ${_btn('Tümünü Gör →',"NQAdmin._go('users')",'primary')}
        </div>
        <div id="nqa-recent-users">${_loading()}</div>
      </div>
    `)}
  `;

  // Kritik uyarılar
  const alertEl = document.getElementById('nqa-dash-alerts');
  if(alertEl) {
    const alerts = [];
    if(triggered>0) alerts.push({type:'warn',msg:`🔔 ${triggered} tetiklenen fiyat alarmı var.`,sec:'alarms'});
    if(suspended>0) alerts.push({type:'warn',msg:`🚫 ${suspended} askıya alınmış hesap var.`,sec:'users'});
    if(dbPing>1000)  alerts.push({type:'error',msg:`⚠️ Veritabanı yavaş: ${dbPing}ms gecikme.`,sec:'realtime'});
    alertEl.innerHTML = alerts.map(a=>`
      <div class="nqa-alert ${a.type}" style="margin-bottom:8px;cursor:pointer" onclick="NQAdmin._go('${a.sec}')">
        <span style="flex:1">${a.msg}</span><span style="font-size:11px;opacity:.7">→ İncele</span>
      </div>`).join('');
  }

  // Son kayıtlar async
  const {data:recent} = await d.from('profiles').select('id,name,email,created_at,is_admin,is_premium').order('created_at',{ascending:false}).limit(8);
  const el = document.getElementById('nqa-recent-users');
  if(el) el.innerHTML = (recent||[]).map(u=>`
    <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--b1)">
      <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,var(--ac),var(--ab));display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910;flex-shrink:0">${(u.name||'?').slice(0,2).toUpperCase()}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:600">${esc(u.name||'—')} ${u.is_admin?_badge('Admin','purple'):''} ${u.is_premium?_badge('Premium','yellow'):''}</div>
        <div style="font-size:11px;color:var(--t3)">${esc(u.email||'—')}</div>
      </div>
      <div style="font-size:11px;color:var(--t3)">${ago(u.created_at)}</div>
      ${_btn('👁',`NQAdmin._openUserDetail('${u.id}')`, 'blue')}
      ${_btn('✏️',`NQAdmin._openUserModal('${u.id}')`, '')}
    </div>`).join('') || '<div style="color:var(--t3)">Henüz kullanıcı yok.</div>';

  // Top bar pills güncelle
  const pills = document.getElementById('nqa-top-pills');
  if(pills) pills.innerHTML = [
    {l:'Users',v:users.length,c:'var(--ac)'},
    {l:'Posts',v:posts.length,c:'var(--ab)'},
    {l:'Alarms',v:alarms.length,c:'var(--ay)'},
  ].map(x=>`<div style="background:var(--c2);border:1px solid var(--b1);border-radius:6px;padding:3px 9px;font-size:11px;color:${x.c}"><strong style="font-family:monospace">${x.v}</strong> ${x.l}</div>`).join('');
}

function _clearDashCache() {
  _dashCache = null; _dashCacheTime = 0;
  toast('Cache temizlendi, yenileniyor...','info');
  _secDashboard(document.getElementById('nqa-content'));
}

/* ════════════════════════════════════════════════════════════
   2. REAL-TIME METRICS
════════════════════════════════════════════════════════════ */
async function _secRealtime(ct) {
  ct.innerHTML = `
    ${_ph('⚡ Canlı Metrikler', 'Sunucu, veritabanı ve API durumu — 10 saniyede bir güncellenir')}
    <div class="nqa-grid-4" id="nqa-rt-grid" style="margin-bottom:20px">${_loading()}</div>
    <div class="nqa-grid-2" style="margin-bottom:20px">
      ${_card(`<div style="padding:16px 18px"><div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📡 API Sağlık Durumu</div><div id="nqa-api-health">${_loading()}</div></div>`)}
      ${_card(`<div style="padding:16px 18px"><div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📊 Trafik Logları (Son 24s)</div><div id="nqa-traffic-log">${_loading()}</div></div>`)}
    </div>
  `;
  await _loadRealtimeMetrics();
  // Auto-refresh
  const interval = setInterval(async () => {
    if(!document.getElementById('nqa') || _sec!=='realtime') { clearInterval(interval); return; }
    await _loadRealtimeMetrics();
  }, 10000);
}

async function _loadRealtimeMetrics() {
  const d = db(); if(!d) return;
  const apis = [
    { name:'Supabase DB', fn: async () => { const s=Date.now(); await d.from('profiles').select('id',{head:true,count:'exact'}); return Date.now()-s; } },
    { name:'Finnhub', fn: async () => { const s=Date.now(); const r=await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${FINNHUB_KEY}`,{signal:AbortSignal.timeout(5000)}); if(!r.ok) throw new Error(r.status); return Date.now()-s; } },
    { name:'Groq AI', fn: async () => { const s=Date.now(); const r=await fetch('https://api.groq.com/openai/v1/models',{headers:{Authorization:`Bearer ${GROQ_KEY}`},signal:AbortSignal.timeout(5000)}); if(!r.ok) throw new Error(r.status); return Date.now()-s; } },
    { name:'Binance', fn: async () => { const s=Date.now(); const r=await fetch('https://api.binance.com/api/v3/ping',{signal:AbortSignal.timeout(5000)}); if(!r.ok) throw new Error(r.status); return Date.now()-s; } },
    { name:'CoinGecko', fn: async () => { const s=Date.now(); const r=await fetch('https://api.coingecko.com/api/v3/ping',{signal:AbortSignal.timeout(5000)}); if(!r.ok) throw new Error(r.status); return Date.now()-s; } },
  ];

  const results = await Promise.allSettled(apis.map(a => a.fn()));

  const grid = document.getElementById('nqa-rt-grid');
  if(grid) grid.innerHTML = apis.map((a,i) => {
    const r = results[i];
    const ok = r.status === 'fulfilled';
    const ms = ok ? r.value : null;
    const color = !ok ? 'var(--ar)' : ms < 300 ? 'var(--ac)' : ms < 800 ? 'var(--ay)' : 'var(--ar)';
    return _stat(ok?'✅':'❌', a.name, ok?`${ms}ms`:'Hata', ok?(ms<300?'Hızlı':ms<800?'Normal':'Yavaş'):'Bağlanamıyor', color);
  }).join('');

  const health = document.getElementById('nqa-api-health');
  if(health) health.innerHTML = apis.map((a,i) => {
    const r = results[i];
    const ok = r.status === 'fulfilled';
    const ms = ok ? r.value : null;
    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--b1)">
      <span style="font-size:14px">${ok?'🟢':'🔴'}</span>
      <span style="flex:1;font-size:13px;font-weight:500">${a.name}</span>
      <span style="font-size:12px;font-family:monospace;color:${ok?'var(--ac)':'var(--ar)'}">
        ${ok?ms+'ms':'TIMEOUT'}
      </span>
    </div>`;
  }).join('');

  const traffic = document.getElementById('nqa-traffic-log');
  if(traffic) {
    const [recent_users, recent_posts] = await Promise.all([
      d.from('profiles').select('created_at').order('created_at',{ascending:false}).limit(20),
      d.from('posts').select('created_at,user_name').order('created_at',{ascending:false}).limit(10),
    ]);
    const events = [
      ...(recent_users.data||[]).map(u=>({t:u.created_at, icon:'👤', text:'Yeni kayıt'})),
      ...(recent_posts.data||[]).map(p=>({t:p.created_at, icon:'💬', text:`${esc(p.user_name)} gönderi yazdı`})),
    ].sort((a,b)=>new Date(b.t)-new Date(a.t)).slice(0,12);
    traffic.innerHTML = events.map(e=>`
      <div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--b1);font-size:12px">
        <span>${e.icon}</span>
        <span style="flex:1;color:var(--t2)">${e.text}</span>
        <span style="color:var(--t3)">${ago(e.t)}</span>
      </div>`).join('') || '<div style="color:var(--t3)">Etkinlik yok</div>';
  }
}

/* ════════════════════════════════════════════════════════════
   3. ANALYTICS
════════════════════════════════════════════════════════════ */
/* ════════════════════════════════════════════════════════════
   3. ANALİTİK & BÜYÜME — Gelişmiş
════════════════════════════════════════════════════════════ */
async function _secAnalytics(ct) {
  ct.innerHTML = _loading('Analitik hesaplanıyor...');
  const d = db(); if(!d) return;

  const [users, posts, alarms, port, comments] = await Promise.all([
    d.from('profiles').select('created_at'),
    d.from('posts').select('created_at,likes,cat,user_id'),
    d.from('alarms').select('sym,triggered'),
    d.from('portfolio').select('sym'),
    safeQ(d.from('comments').select('created_at')),
  ]);

  const now = Date.now(), DAY = 864e5;

  // 30-day growth
  const growth30 = Array.from({length:30},(_,i)=>{
    const s=now-(29-i)*DAY, e=s+DAY;
    return (users.data||[]).filter(u=>{const t=new Date(u.created_at).getTime();return t>=s&&t<e;}).length;
  });
  const maxG = Math.max(...growth30,1);

  // DAU/MAU
  const dau = (users.data||[]).filter(u=>now-new Date(u.created_at)<DAY).length;
  const mau = (users.data||[]).filter(u=>now-new Date(u.created_at)<30*DAY).length;
  const wau = (users.data||[]).filter(u=>now-new Date(u.created_at)<7*DAY).length;
  const dauMau = mau>0?((dau/mau)*100).toFixed(1):0;
  const premium = 0; // is_premium kolonu profiles tablosunda yoksa 0
  const premiumRate = users.data?.length?(premium/users.data.length*100).toFixed(1):0;

  // Alarm symbols
  const symCount={};
  (alarms.data||[]).forEach(a=>{symCount[a.sym]=(symCount[a.sym]||0)+1;});
  const topSyms=Object.entries(symCount).sort((a,b)=>b[1]-a[1]).slice(0,10);

  // Portfolio symbols
  const portCount={};
  (port.data||[]).forEach(p=>{portCount[p.sym]=(portCount[p.sym]||0)+1;});
  const topPort=Object.entries(portCount).sort((a,b)=>b[1]-a[1]).slice(0,8);

  // Post activity by hour (last 7 days posts)
  const hourDist = new Array(24).fill(0);
  (posts.data||[]).filter(p=>now-new Date(p.created_at)<7*DAY).forEach(p=>{
    const h = new Date(p.created_at).getHours();
    hourDist[h]++;
  });
  const maxHour = Math.max(...hourDist,1);

  // Category breakdown
  const cats={};
  (posts.data||[]).forEach(p=>{cats[p.cat||'general']=(cats[p.cat||'general']||0)+1;});
  const catColors={stocks:'var(--ab)',crypto:'var(--ay)',macro:'var(--ap)',general:'var(--t2)'};

  ct.innerHTML = `
    ${_ph('📈 Analitik & Büyüme','DAU/MAU, büyüme trendi, aktivite analizi')}

    <!-- KPIlar -->
    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('📅','DAU', dau, 'bugün','var(--ac)')}
      ${_stat('📆','WAU', wau, 'bu hafta','var(--ab)')}
      ${_stat('📊','MAU', mau, '30 gün','var(--ap)')}
      ${_stat('📉','DAU/MAU', dauMau+'%', 'bağlılık skoru', parseFloat(dauMau)>15?'var(--ac)':'var(--ay)')}
    </div>
    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('💎','Premium', premium, premiumRate+'% oran','var(--ay)')}
      ${_stat('💬','Toplam Post', fmtNum(posts.data?.length||0),'','var(--ab)')}
      ${_stat('🗨','Toplam Yorum', fmtNum(comments.data?.length||0),'','var(--t2)')}
      ${_stat('❤️','Toplam Beğeni', fmtNum((posts.data||[]).reduce((s,p)=>s+(p.likes||0),0)),'','var(--ar)')}
    </div>

    <!-- 30 günlük büyüme grafiği -->
    ${_card(`
      <div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📈 30 Günlük Büyüme</div>
        <div style="display:flex;align-items:flex-end;gap:2px;height:80px">
          ${growth30.map((v,i)=>{
            const h=Math.max(3,Math.round((v/maxG)*76));
            return `<div style="flex:1;background:rgba(0,212,170,${.15+v/maxG*.75});border-radius:2px 2px 0 0;height:${h}px;min-height:3px;cursor:default" title="${v} kayıt"></div>`;
          }).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--t3);margin-top:5px">
          <span>${new Date(Date.now()-29*DAY).toLocaleDateString('tr',{month:'short',day:'numeric'})}</span>
          <span>Bugün</span>
        </div>
      </div>
    `,'')}

    <!-- Saat dağılımı (aktivite haritası) -->
    ${_card(`
      <div style="padding:16px 18px;margin-top:14px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">⏰ Gönderi Aktivitesi (Son 7 Gün — Saate Göre)</div>
        <div style="display:flex;align-items:flex-end;gap:2px;height:60px">
          ${hourDist.map((v,h)=>{
            const ht=Math.max(3,Math.round((v/maxHour)*56));
            const isPeak=v===Math.max(...hourDist);
            return `<div style="flex:1;cursor:default" title="${h}:00 — ${v} gönderi">
              <div style="width:100%;background:${isPeak?'var(--ac)':'rgba(0,136,255,.4)'};border-radius:2px 2px 0 0;height:${ht}px;min-height:3px"></div>
            </div>`;
          }).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--t3);margin-top:5px">
          <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
        </div>
        <div style="font-size:11px;color:var(--t3);margin-top:6px">
          En aktif saat: <strong style="color:var(--ac)">${hourDist.indexOf(Math.max(...hourDist))}:00</strong>
        </div>
      </div>
    `,'')}

    <div class="nqa-grid-2" style="margin-top:14px">
      <!-- Alarm sembolleri -->
      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🔔 En Çok Alarm Kurulan</div>
          ${topSyms.map(([sym,n],i)=>`
            <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--b1)">
              <span style="font-size:11px;color:var(--t3);min-width:18px">${i+1}</span>
              <span style="font-weight:700;font-family:monospace;color:var(--ac);min-width:55px">${sym}</span>
              <div style="flex:1">${_progress(Math.round(n/topSyms[0][1]*100))}</div>
              <span style="font-size:12px;font-weight:600;color:var(--t2)">${n}</span>
            </div>`).join('')||'<div style="color:var(--t3)">Veri yok</div>'}
        </div>
      `)}

      <!-- Portföy sembolleri -->
      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">💼 En Çok Portföye Eklenen</div>
          ${topPort.map(([sym,n],i)=>`
            <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--b1)">
              <span style="font-size:11px;color:var(--t3);min-width:18px">${i+1}</span>
              <span style="font-weight:700;font-family:monospace;color:var(--ap);min-width:55px">${sym}</span>
              <div style="flex:1">${_progress(Math.round(n/(topPort[0]?.[1]||1)*100),'var(--ap)')}</div>
              <span style="font-size:12px;font-weight:600;color:var(--t2)">${n} kullanıcı</span>
            </div>`).join('')||'<div style="color:var(--t3)">Veri yok</div>'}
        </div>
      `)}
    </div>

    <!-- Kategori + dönüşüm hunisi -->
    <div class="nqa-grid-2" style="margin-top:14px">
      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">💬 Gönderi Kategorileri</div>
          ${Object.entries(cats).map(([cat,n])=>{
            const pct=Math.round(n/(posts.data?.length||1)*100),color=catColors[cat]||'var(--t2)';
            return `<div style="margin-bottom:10px">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                <span style="color:var(--t2);text-transform:capitalize">${cat}</span>
                <span style="color:${color};font-weight:700">${n} (${pct}%)</span>
              </div>${_progress(pct,color)}
            </div>`;
          }).join('')||'<div style="color:var(--t3)">Veri yok</div>'}
        </div>
      `)}

      ${_card(`
        <div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:16px">🔄 Dönüşüm Hunisi</div>
          ${[
            {l:'Kayıtlı Kullanıcı', v:fmtNum(users.data?.length||0), pct:100, c:'var(--b2)'},
            {l:'Gönderi Yazan', v:fmtNum(new Set((posts.data||[]).map(p=>p.user_id)).size), pct:60, c:'rgba(0,212,170,.3)'},
            {l:'Aylık Aktif (MAU)', v:fmtNum(mau), pct:40, c:'rgba(0,136,255,.3)'},
            {l:'Premium', v:fmtNum(premium), pct:Math.round(premium/(users.data?.length||1)*100), c:'rgba(167,139,250,.3)'},
          ].map(step=>`
            <div style="margin-bottom:8px">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
                <span style="color:var(--t2)">${step.l}</span>
                <span style="font-weight:700;color:var(--tx)">${step.v}</span>
              </div>
              <div style="background:var(--c3);height:20px;border-radius:4px;overflow:hidden">
                <div style="width:${step.pct}%;height:100%;background:${step.c};border-radius:4px;display:flex;align-items:center;padding-left:8px">
                  <span style="font-size:10px;color:var(--tx);font-weight:600">${step.pct}%</span>
                </div>
              </div>
            </div>`).join('')}
        </div>
      `)}
    </div>
  `;
}



/* ════════════════════════════════════════════════════════════
   PAGINATION SİSTEMİ
════════════════════════════════════════════════════════════ */
const PAGE_SIZE = 50;
let _userSort = {col:'created_at', asc:false};
let _postSort = {col:'created_at', asc:false};

// Sortable header helper
function sh(label, col) {
  const active = _userSort.col === col;
  const arrow  = active ? (_userSort.asc ? ' ↑' : ' ↓') : '';
  return `<span style="cursor:pointer;user-select:none;${active?'color:var(--ac);':''}" onclick="NQAdmin._sortUsers('${col}')">${label}${arrow}</span>`;
}

let _userPage = 0;
let _postPage = 0;

function _pager(current, total, pageSize, onPageFn) {
  const pages = Math.ceil(total / pageSize);
  if(pages <= 1) return '';
  const start = current * pageSize + 1;
  const end   = Math.min((current+1)*pageSize, total);

  const btn = (label, page, active=false, disabled=false) =>
    `<button onclick="${disabled?'':onPageFn+'('+page+')'}" style="
      background:${active?'rgba(0,212,170,.15)':'var(--c2)'};
      border:1px solid ${active?'rgba(0,212,170,.4)':'var(--b1)'};
      border-radius:5px;padding:4px 9px;
      color:${disabled?'var(--t3)':active?'var(--ac)':'var(--t2)'};
      cursor:${disabled?'default':'pointer'};
      font-size:12px;font-weight:${active?700:400};
      opacity:${disabled?.4:1};
      font-family:Sora,sans-serif;
    ">${label}</button>`;

  // Gösterilecek sayfa numaraları
  let pageBtns = '';
  const WINDOW = 2;
  for(let p=0; p<pages; p++) {
    if(p===0 || p===pages-1 || Math.abs(p-current)<=WINDOW) {
      pageBtns += btn(p+1, p, p===current);
    } else if(Math.abs(p-current)===WINDOW+1) {
      pageBtns += `<span style="color:var(--t3);padding:0 4px;font-size:12px">…</span>`;
    }
  }

  return `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-top:1px solid var(--b1);flex-wrap:wrap;gap:8px">
    <span style="font-size:12px;color:var(--t3)">${start}–${end} / <strong>${total}</strong> kayıt</span>
    <div style="display:flex;gap:4px;align-items:center">
      ${btn('«', 0, false, current===0)}
      ${btn('‹', current-1, false, current===0)}
      ${pageBtns}
      ${btn('›', current+1, false, current===pages-1)}
      ${btn('»', pages-1, false, current===pages-1)}
    </div>
  </div>`;
}

async function _secUsers(ct) {
  ct.innerHTML = `
    ${_ph('👥 Kullanıcı Yönetimi', 'RBAC, IP logları, yaptırım aksiyonları')}
    <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap;align-items:center">
      <div style="flex:1;min-width:200px;display:flex;align-items:center;gap:8px;background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:0 11px">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input id="nqa-user-search" placeholder="İsim veya e-posta ara..." oninput="NQAdmin._filterUsers(this.value)"
          style="background:none;border:none;padding:8px 0;font-size:13px;color:var(--tx);width:100%"/>
      </div>
      <select id="nqa-user-role-filter" onchange="NQAdmin._filterUsers(document.getElementById('nqa-user-search').value)"
        style="background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:8px 11px;font-size:13px;color:var(--tx);min-width:140px">
        <option value="">Tüm Roller</option>
        <option value="admin">Admin</option>
        <option value="premium">Premium</option>
        <option value="suspended">Askıya Alınan</option>
      </select>
      ${_btn('+ Yeni Kullanıcı', "NQAdmin._openUserModal(null)", 'primary lg')}
      ${_btn('📥 Export', "NQAdmin._exportUsers()", 'lg')}
    </div>
    <div id="nqa-bulk-toolbar" style="display:none;background:rgba(0,212,170,.08);border:1px solid rgba(0,212,170,.2);border-radius:8px;padding:10px 14px;margin-bottom:10px;align-items:center;gap:10px;flex-wrap:wrap">
      <span id="nqa-bulk-count" style="font-size:13px;font-weight:600;color:var(--ac)">0 seçili</span>
      <div style="display:flex;gap:7px;margin-left:auto">
        ${_btn('✅ Seçilenleri Aktif Et',"NQAdmin._bulkAction('activate')",'primary')}
        ${_btn('🚫 Askıya Al',"NQAdmin._bulkAction('suspend')",'danger')}
        ${_btn('👑 Admin Yap',"NQAdmin._bulkAction('makeAdmin')",'purple')}
        ${_btn('🗑 Toplu Sil',"NQAdmin._bulkAction('delete')",'danger')}
      </div>
    </div>
    <div id="nqa-users-table">${_loading()}</div>
  `;
  await _loadUsersTable();
}

async function _loadUsersTable(search='', roleFilter='', page=0) {
  _userPage = page;
  const d = db(); if(!d) return;
  const from = page * PAGE_SIZE;
  const to   = from + PAGE_SIZE - 1;

  let q = d.from('profiles').select('*', {count:'exact'}).order(_userSort.col, {ascending:_userSort.asc}).range(from, to);
  if(search) q = q.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
  if(roleFilter==='admin') q = q.eq('is_admin',true);
  if(roleFilter==='suspended') q = q.eq('suspended',true);
  const {data, count} = await q;
  const rows = data||[];
  const total = count||0;
  const el = document.getElementById('nqa-users-table');
  if(!el) return;
  const cols = [{l:'#',w:'36px'},{l:'Kullanıcı',w:'1fr'},{l:'E-posta',w:'1fr'},{l:'Rol',w:'90px'},{l:'XP',w:'60px'},{l:'Katıldı',w:'100px'},{l:'Durum',w:'90px'},{l:'Aksiyonlar',w:'200px'}];
  el.innerHTML = `<div class="nqa-card">
    <div class="nqa-table-head" style="grid-template-columns:32px 1fr 1fr 90px 60px 100px 90px 240px">
      <span>☐</span>
      ${sh('Kullanıcı','name')}
      ${sh('E-posta','email')}
      <span>Rol</span>
      ${sh('XP','xp')}
      ${sh('Katıldı','created_at')}
      <span>Durum</span>
      <span>Aksiyonlar</span>
    </div>
    ${rows.map((u,i)=>`
      <div class="nqa-table-row" style="grid-template-columns:36px 1fr 1fr 90px 60px 100px 90px 240px">
        <input type="checkbox" class="nqa-user-cb" data-id="${u.id}" style="accent-color:var(--ac);width:14px;height:14px"/>
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--ac),var(--ab));display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910;flex-shrink:0">${(u.name||'?').slice(0,2).toUpperCase()}</div>
          <span style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name||'—')}</span>
        </div>
        <span style="font-size:12px;color:var(--t2);overflow:hidden;text-overflow:ellipsis">${esc(u.email||'—')}</span>
        <span>${u.is_admin?_badge('Admin','purple'):u.suspended?_badge('Askıda','red'):_badge('Kullanıcı','grey')}</span>
        <span style="font-family:monospace;font-size:12px;color:var(--ay)">${fmtNum(u.xp||0)}</span>
        <span style="font-size:11px;color:var(--t3)">${fmtDate(u.created_at)}</span>
        <span><span style="width:7px;height:7px;border-radius:50%;background:${u.suspended?'var(--ar)':'var(--ac)'};display:inline-block;margin-right:4px"></span>${u.suspended?'Pasif':'Aktif'}</span>
        <div style="display:flex;gap:4px">
          ${_btn('👁',`NQAdmin._openUserDetail('${u.id}')`, 'blue')}
          ${_btn('✏️',`NQAdmin._openUserModal('${u.id}')`,'')}
          ${u.is_admin?_btn('Yetki Kaldır',`NQAdmin._setAdmin('${u.id}',false)`,'yellow'):_btn('Admin Yap',`NQAdmin._setAdmin('${u.id}',true)`,'purple')}
          ${_btn(u.suspended?'Aktif Et':'Askıya Al',`NQAdmin._toggleSuspend('${u.id}',${!u.suspended})`,u.suspended?'primary':'danger')}
        </div>
      </div>`).join('')||'<div style="padding:32px;text-align:center;color:var(--t3)">Kullanıcı bulunamadı.</div>'}
  ${_pager(_userPage, total, PAGE_SIZE, 'NQAdmin._loadUsersTable')}
  </div>`;
}


function _selectAllUsers(checked) {
  document.querySelectorAll('.nqa-user-cb').forEach(cb => cb.checked = checked);
  _updateBulkToolbar();
}

function _updateBulkToolbar() {
  const selected = document.querySelectorAll('.nqa-user-cb:checked');
  const toolbar = document.getElementById('nqa-bulk-toolbar');
  const countEl = document.getElementById('nqa-bulk-count');
  if(toolbar) toolbar.style.display = selected.length > 0 ? 'flex' : 'none';
  if(countEl) countEl.textContent = selected.length + ' seçili';
}

async function _bulkAction(action) {
  const selected = [...document.querySelectorAll('.nqa-user-cb:checked')].map(cb => cb.dataset.id);
  if(!selected.length) { toast('Kullanıcı seçilmedi','error'); return; }

  const labels = {activate:'aktif et', suspend:'askıya al', makeAdmin:'admin yap', delete:'sil'};
  if(!confirm(`${selected.length} kullanıcıyı ${labels[action]}?`)) return;

  const d = db(); if(!d) return;
  let done = 0;

  for(const id of selected) {
    try {
      if(action === 'activate')  await d.from('profiles').update({suspended:false}).eq('id',id);
      if(action === 'suspend')   await d.from('profiles').update({suspended:true}).eq('id',id);
      if(action === 'makeAdmin') await d.from('profiles').update({is_admin:true}).eq('id',id);
      if(action === 'delete')    await d.from('profiles').delete().eq('id',id);
      done++;
    } catch(e) {}
  }

  _audit('bulk_action', `action=${action},count=${done}`);
  toast(`${done} kullanıcıya ${labels[action]} uygulandı ✓`, 'success');
  _loadUsersTable();
}


function _sortUsers(col) {
  if(_userSort.col === col) _userSort.asc = !_userSort.asc;
  else { _userSort.col = col; _userSort.asc = true; }
  const search = document.getElementById('nqa-user-search')?.value||'';
  const role   = document.getElementById('nqa-user-role-filter')?.value||'';
  _loadUsersTable(search, role, 0);
}

let _userFilterTimer;
function _filterUsers(q) {
  clearTimeout(_userFilterTimer);
  const role = document.getElementById('nqa-user-role-filter')?.value||'';
  _userFilterTimer = setTimeout(()=>_loadUsersTable(q.trim(),role),300);
}

async function _setAdmin(id,isAdmin) {
  await db()?.from('profiles').update({is_admin:isAdmin}).eq('id',id);
  _audit('set_admin',`is_admin=${isAdmin}`,id);
  toast(isAdmin?'Admin yetkisi verildi':'Admin yetkisi kaldırıldı','success');
  _loadUsersTable();
}

async function _toggleSuspend(id,suspend) {
  await db()?.from('profiles').update({suspended:suspend}).eq('id',id);
  _audit(suspend?'suspend_user':'unsuspend_user','',id);
  toast(suspend?'Hesap askıya alındı':'Hesap aktif edildi','info');
  _loadUsersTable();
}

function _openUserModal(id) {
  const doOpen = (u) => {
    _modal('nqa-user-modal', id?'✏️ Kullanıcıyı Düzenle':'➕ Yeni Kullanıcı', `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        ${_fieldGroup('Ad Soyad', _input('nqa-eu-name','John Doe',u?.name||''))}
        ${_fieldGroup('E-posta', _input('nqa-eu-email','john@example.com',u?.email||'','email'))}
        ${!id?_fieldGroup('Şifre',_input('nqa-eu-pass','Min. 8 karakter','','password')):''}
        ${_fieldGroup('Bio', _textarea('nqa-eu-bio','Biyografi...',u?.bio||'',2))}
        ${_fieldGroup('XP', _input('nqa-eu-xp','0',u?.xp||0,'number'))}
        ${_fieldGroup('Streak', _input('nqa-eu-streak','0',u?.streak||0,'number'))}
      </div>
      <div style="display:flex;gap:16px;margin-top:12px;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px;color:var(--t2)">
          <input type="checkbox" id="nqa-eu-admin" ${u?.is_admin?'checked':''} style="width:15px;height:15px;accent-color:var(--ac)"> Admin yetkisi
        </label>
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px;color:var(--t2)">
          <input type="checkbox" id="nqa-eu-premium" ${u?.is_premium?'checked':''} style="width:15px;height:15px;accent-color:var(--ap)"> Premium üye
        </label>
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px;color:var(--t2)">
          <input type="checkbox" id="nqa-eu-suspended" ${u?.suspended?'checked':''} style="width:15px;height:15px;accent-color:var(--ar)"> Askıya alınmış
        </label>
      </div>
      <div id="nqa-eu-err" style="display:none;color:var(--ar);font-size:12px;margin-top:8px"></div>
    `, `
      ${_btn('💾 Kaydet',`NQAdmin._saveUser('${id||''}')`, 'primary lg')}
      ${_btn('İptal',"document.getElementById('nqa-user-modal_bg').remove()",'lg')}
      ${id?_btn('🔑 Şifre Sıfırla',`NQAdmin._resetUserPassword('${id}')`, 'yellow lg'):''}
      ${id?_btn('🗑 Sil',`NQAdmin._deleteUser('${id}')`, 'danger lg'):''}
    `);
  };
  if(id) db()?.from('profiles').select('*').eq('id',id).maybeSingle().then(({data})=>doOpen(data));
  else doOpen(null);
}

async function _saveUser(id) {
  const d=db(); if(!d) return;
  const name=document.getElementById('nqa-eu-name')?.value?.trim();
  const email=document.getElementById('nqa-eu-email')?.value?.trim();
  const bio=document.getElementById('nqa-eu-bio')?.value?.trim();
  const xp=parseInt(document.getElementById('nqa-eu-xp')?.value||'0');
  const streak=parseInt(document.getElementById('nqa-eu-streak')?.value||'0');
  const is_admin=document.getElementById('nqa-eu-admin')?.checked;
  const is_premium=document.getElementById('nqa-eu-premium')?.checked;
  const suspended=document.getElementById('nqa-eu-suspended')?.checked;
  const errEl=document.getElementById('nqa-eu-err');
  if(!name||!email){if(errEl){errEl.style.display='block';errEl.textContent='Ad ve e-posta zorunlu.';}return;}
  if(id) {
    const {error}=await d.from('profiles').update({name,email,bio,xp,streak,is_admin,is_premium,suspended}).eq('id',id);
    if(error){if(errEl){errEl.style.display='block';errEl.textContent=error.message;}return;}
    _audit('edit_user',`name=${name}`,id);
  } else {
    const pass=document.getElementById('nqa-eu-pass')?.value;
    if(!pass||pass.length<8){if(errEl){errEl.style.display='block';errEl.textContent='Şifre min 8 karakter.';}return;}
    const {error}=await d.auth.signUp({email,password:pass,options:{data:{name}}});
    if(error){if(errEl){errEl.style.display='block';errEl.textContent=error.message;}return;}
    _audit('create_user',`email=${email}`);
  }
  document.getElementById('nqa-user-modal_bg')?.remove();
  toast('Kaydedildi ✓','success');
  _loadUsersTable();
}

async function _deleteUser(id) {
  if(!confirm('Bu kullanıcıyı kalıcı sil? (profiles + Auth kaydı silinecek)')) return;
  const d = db(); if(!d) return;

  // 1. Önce profiles tablosundan sil
  await d.from('profiles').delete().eq('id', id);

  // 2. Supabase Admin API ile Auth'dan sil
  // Not: Bu işlem service_role key gerektirir.
  // publishable key ile Auth silme mümkün değil — kullanıcıyı suspended yapıyoruz
  const {error} = await d.auth.admin?.deleteUser?.(id) || {error: {message:'admin API yok'}};
  if(error) {
    // Fallback: Auth silme yapılamıyorsa suspended yap
    await d.from('profiles').upsert({id, suspended:true, deleted:true, name:'[Silindi]', email:'deleted_'+id.slice(0,8)+'@deleted.com'}).catch(()=>{});
    toast('Profil silindi. Auth kaydı için Supabase Dashboard kullanın.','info');
  } else {
    toast('Kullanıcı tamamen silindi ✓','success');
  }

  _audit('delete_user','profiles+auth',id);
  document.getElementById('nqa-user-modal_bg')?.remove();
  document.getElementById('nqa-user-detail')?.remove();
  _loadUsersTable();
}

async function _resetUserPassword(id) {
  const {data:u}=await db()?.from('profiles').select('email').eq('id',id).maybeSingle()||{};
  if(!u?.email){toast('E-posta bulunamadı','error');return;}
  await db()?.auth.resetPasswordForEmail(u.email);
  _audit('reset_password','',id);
  toast(`Şifre sıfırlama gönderildi: ${u.email}`,'success');
}


/* ════════════════════════════════════════════════════════════
   KULLANICI DETAY SAYFASI
════════════════════════════════════════════════════════════ */
async function _openUserDetail(id) {
  const d = db(); if(!d) return;

  // Kullanıcı verisini ve tüm aktivitesini paralel çek
  const [
    {data:u},
    {data:posts},
    {data:alarms},
    {data:port},
    {data:sigs},
    {data:msgs},
  ] = await Promise.all([
    d.from('profiles').select('*').eq('id',id).maybeSingle(),
    d.from('posts').select('id,title,likes,cat,created_at').eq('user_id',id).order('created_at',{ascending:false}).limit(20),
    d.from('alarms').select('id,sym,direction,target,triggered,created_at').eq('user_id',id).order('created_at',{ascending:false}).limit(20),
    d.from('portfolio').select('id,sym,shares,avg_price').eq('user_id',id),
    safeQ(d.from('signals').select('id,ticker,position,created_at').eq('user_id',id).order('created_at',{ascending:false}).limit(10)),
    safeQ(d.from('messages').select('id,content,created_at').eq('sender_id',id).order('created_at',{ascending:false}).limit(10)),
  ]);

  if(!u) { toast('Kullanıcı bulunamadı','error'); return; }

  const totalPosts   = posts?.length||0;
  const totalAlarms  = alarms?.length||0;
  const triggeredA   = (alarms||[]).filter(a=>a.triggered).length;
  const totalPort    = port?.length||0;
  const totalLikes   = (posts||[]).reduce((s,p)=>s+(p.likes||0),0);
  const joinedDays   = Math.floor((Date.now()-new Date(u.created_at))/864e5);

  const overlay = document.createElement('div');
  overlay.id = 'nqa-user-detail';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:10100;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(8px);animation:nqaFade .15s ease';
  overlay.innerHTML = `
    <div style="background:var(--c1,#0d1117);border:1px solid rgba(255,255,255,.1);border-radius:16px;width:100%;max-width:780px;max-height:90vh;overflow-y:auto;position:relative">

      <!-- Header -->
      <div style="display:flex;align-items:center;gap:16px;padding:22px 24px;border-bottom:1px solid rgba(255,255,255,.07);position:sticky;top:0;background:var(--c1,#0d1117);z-index:10">
        <div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,var(--ac,#00d4aa),var(--ab,#0088ff));display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#060910;flex-shrink:0">${(u.name||'?').slice(0,2).toUpperCase()}</div>
        <div style="flex:1">
          <div style="font-size:18px;font-weight:700;color:var(--tx,#e8edf2)">${esc(u.name||'—')}
            ${u.is_admin?'<span style="font-size:10px;background:rgba(167,139,250,.2);color:#a78bfa;padding:2px 7px;border-radius:4px;margin-left:6px">ADMIN</span>':''}
            ${u.is_premium?'<span style="font-size:10px;background:rgba(255,209,102,.2);color:#ffd166;padding:2px 7px;border-radius:4px;margin-left:4px">PREMIUM</span>':''}
            ${u.suspended?'<span style="font-size:10px;background:rgba(255,77,109,.2);color:#ff4d6d;padding:2px 7px;border-radius:4px;margin-left:4px">ASKIDA</span>':''}
          </div>
          <div style="font-size:13px;color:var(--t3,#4a5568);margin-top:2px">${esc(u.email||'—')} · ${joinedDays} gündür üye</div>
        </div>
        <div style="display:flex;gap:8px">
          ${_btn('✏️ Düzenle',`NQAdmin._openUserModal('${id}')`,'')}
          ${_btn(u.suspended?'Aktif Et':'Askıya Al',`NQAdmin._toggleSuspend('${id}',${!u.suspended})`,u.suspended?'primary':'danger')}
          <button onclick="document.getElementById('nqa-user-detail').remove()" style="background:none;border:none;color:var(--t3,#4a5568);font-size:20px;cursor:pointer;padding:0 4px">✕</button>
        </div>
      </div>

      <div style="padding:22px 24px">

        <!-- Stats -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-bottom:22px">
          ${[
            ['⭐ XP', fmtNum(u.xp||0), 'var(--ay,#ffd166)'],
            ['🔥 Streak', (u.streak||0)+' gün', 'var(--ar,#ff4d6d)'],
            ['💬 Gönderi', totalPosts, 'var(--ab,#0088ff)'],
            ['❤️ Beğeni', totalLikes, 'var(--ar,#ff4d6d)'],
            ['🔔 Alarm', totalAlarms, 'var(--ay,#ffd166)'],
            ['💼 Pozisyon', totalPort, 'var(--ap,#a78bfa)'],
          ].map(([l,v,c])=>`
            <div style="background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:12px 14px">
              <div style="font-size:10px;color:var(--t3,#4a5568);margin-bottom:6px">${l}</div>
              <div style="font-size:20px;font-weight:700;font-family:monospace;color:${c}">${v}</div>
            </div>`).join('')}
        </div>

        <!-- Bio -->
        ${u.bio?`<div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:14px;margin-bottom:18px;font-size:13px;color:var(--t2,#8b96a3);line-height:1.6">${esc(u.bio)}</div>`:''}

        <!-- 2 kolon -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">

          <!-- Gönderiler -->
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--t3,#4a5568);text-transform:uppercase;letter-spacing:.5px;margin-bottom:9px">💬 Son Gönderiler</div>
            <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;overflow:hidden">
              ${(posts||[]).slice(0,8).map(p=>`
                <div style="padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.05);display:flex;align-items:center;gap:8px">
                  <span style="font-size:9px;background:rgba(255,255,255,.07);color:var(--t2,#8b96a3);padding:1px 5px;border-radius:3px;flex-shrink:0">${p.cat||'genel'}</span>
                  <span style="font-size:12px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.title||'—')}</span>
                  <span style="font-size:11px;color:var(--ar,#ff4d6d)">❤${p.likes||0}</span>
                </div>`).join('')||'<div style="padding:16px;text-align:center;color:var(--t3,#4a5568);font-size:12px">Gönderi yok</div>'}
            </div>
          </div>

          <!-- Portföy -->
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--t3,#4a5568);text-transform:uppercase;letter-spacing:.5px;margin-bottom:9px">💼 Portföy</div>
            <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;overflow:hidden">
              ${(port||[]).map(p=>`
                <div style="padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.05);display:flex;align-items:center;gap:8px">
                  <span style="font-weight:700;font-family:monospace;color:var(--ac,#00d4aa);min-width:50px">${esc(p.sym)}</span>
                  <span style="font-size:12px;color:var(--t2,#8b96a3)">×${p.shares}</span>
                  <span style="font-size:11px;color:var(--t3,#4a5568);margin-left:auto">@$${p.avg_price}</span>
                </div>`).join('')||'<div style="padding:16px;text-align:center;color:var(--t3,#4a5568);font-size:12px">Pozisyon yok</div>'}
            </div>
          </div>

          <!-- Alarmlar -->
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--t3,#4a5568);text-transform:uppercase;letter-spacing:.5px;margin-bottom:9px">🔔 Aktif Alarmlar</div>
            <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;overflow:hidden">
              ${(alarms||[]).slice(0,8).map(a=>`
                <div style="padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.05);display:flex;align-items:center;gap:8px">
                  <span style="font-weight:700;font-family:monospace;color:var(--ac,#00d4aa);min-width:50px">${esc(a.sym)}</span>
                  <span style="font-size:11px;color:${a.direction==='above'?'var(--ac,#00d4aa)':'var(--ar,#ff4d6d)'}">${a.direction==='above'?'↑':'↓'} $${a.target}</span>
                  <span style="margin-left:auto">${a.triggered?'<span style="font-size:9px;background:rgba(255,209,102,.2);color:#ffd166;padding:1px 5px;border-radius:3px">TETİKLENDİ</span>':'<span style="font-size:9px;color:var(--ac,#00d4aa)">● Aktif</span>'}</span>
                </div>`).join('')||'<div style="padding:16px;text-align:center;color:var(--t3,#4a5568);font-size:12px">Alarm yok</div>'}
            </div>
          </div>

          <!-- Sinyaller -->
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--t3,#4a5568);text-transform:uppercase;letter-spacing:.5px;margin-bottom:9px">⚡ Sinyaller</div>
            <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;overflow:hidden">
              ${(sigs?.data||[]).slice(0,8).map(s=>`
                <div style="padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.05);display:flex;align-items:center;gap:8px">
                  <span style="font-weight:700;font-family:monospace;color:var(--ac,#00d4aa);min-width:50px">${esc(s.ticker||'—')}</span>
                  <span style="font-size:11px;font-weight:700;color:${(s.position||'').includes('Long')?'var(--ac,#00d4aa)':'var(--ar,#ff4d6d)'}">${esc(s.position||'—')}</span>
                  <span style="font-size:11px;color:var(--t3,#4a5568);margin-left:auto">${ago(s.created_at)}</span>
                </div>`).join('')||'<div style="padding:16px;text-align:center;color:var(--t3,#4a5568);font-size:12px">Sinyal yok</div>'}
            </div>
          </div>

        </div>

        <!-- Hesap bilgileri -->
        <div style="margin-top:18px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:16px">
          <div style="font-size:12px;font-weight:700;color:var(--t3,#4a5568);text-transform:uppercase;letter-spacing:.5px;margin-bottom:12px">🔑 Hesap Bilgileri</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${[
              ['Kullanıcı ID', u.id?.slice(0,18)+'...'],
              ['Kayıt Tarihi', fmtDate(u.created_at)],
              ['Son Görülme', u.last_seen?ago(u.last_seen):'Bilinmiyor'],
              ['Watchlist', (u.watchlist||[]).length+' sembol'],
              ['Dil', u.lang||'Varsayılan'],
              ['Tema', u.theme||'Varsayılan'],
            ].map(([l,v])=>`
              <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.05)">
                <span style="font-size:12px;color:var(--t3,#4a5568)">${l}</span>
                <span style="font-size:12px;font-family:monospace;color:var(--t2,#8b96a3)">${esc(String(v||'—'))}</span>
              </div>`).join('')}
          </div>
        </div>

        <!-- Aksiyon butonları -->
        <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
          ${_btn('🔑 Şifre Sıfırla',`NQAdmin._resetUserPassword('${id}')`, 'yellow lg')}
          ${_btn('📧 E-posta Gönder',`NQAdmin._quickEmail('${esc(u.email||'')}','${esc(u.name||'')}')`, 'blue lg')}
          ${_btn('🗑 Hesabı Sil',`NQAdmin._deleteUser('${id}')`, 'danger lg')}
        </div>

      </div>
    </div>
  `;
  overlay.onclick = e => { if(e.target===overlay) overlay.remove(); };
  document.body.appendChild(overlay);
}

function _quickEmail(email, name) {
  document.getElementById('nqa-user-detail')?.remove();
  _go('emails');
  setTimeout(() => {
    const emailEl = document.getElementById('nqa-single-email');
    const nameEl  = document.getElementById('nqa-single-name');
    if(emailEl) emailEl.value = email;
    if(nameEl)  nameEl.value  = name;
  }, 400);
}

async function _exportUsers() {
  const {data}=await db()?.from('profiles').select('id,name,email,is_admin,is_premium,suspended,xp,streak,created_at')||{};
  const csv=['ID,İsim,Email,Admin,Premium,Askıda,XP,Streak,Katıldı',
    ...(data||[]).map(u=>`${u.id},"${u.name}","${u.email}",${u.is_admin},${u.is_premium},${u.suspended},${u.xp||0},${u.streak||0},${u.created_at}`)
  ].join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);
  a.download=`users-${new Date().toISOString().slice(0,10)}.csv`;a.click();
  toast('Export tamamlandı','success');
}

/* ════════════════════════════════════════════════════════════
   5. ROLLER & YETKİLER
════════════════════════════════════════════════════════════ */
async function _secRoles(ct) {
  const {data:users}=await db()?.from('profiles').select('id,name,email,is_admin,is_premium,suspended')||{};
  const admins=(users||[]).filter(u=>u.is_admin);
  const premiums=(users||[]).filter(u=>u.is_premium&&!u.is_admin);
  const standard=(users||[]).filter(u=>!u.is_admin&&!u.is_premium&&!u.suspended);
  const suspended=(users||[]).filter(u=>u.suspended);
  ct.innerHTML=`
    ${_ph('🔐 Roller & Yetki Matrisi')}
    <div class="nqa-grid-4" style="margin-bottom:20px">
      ${_stat('🛡','Super Admin',admins.length,'tam yetki','var(--ap)')}
      ${_stat('💎','Premium',premiums.length,'gelişmiş erişim','var(--ay)')}
      ${_stat('👤','Standart',standard.length,'temel erişim','var(--t2)')}
      ${_stat('🚫','Askıda',suspended.length,'erişim yok','var(--ar)')}
    </div>
    ${_card(`
      <div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📋 Yetki Matrisi</div>
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead><tr style="border-bottom:1px solid var(--b1)">
              <th style="text-align:left;padding:8px 10px;color:var(--t3);min-width:180px">Özellik</th>
              ${['Super Admin','Premium','Standart','Askıda'].map(r=>`<th style="text-align:center;padding:8px 10px;color:var(--t2)">${r}</th>`).join('')}
            </tr></thead>
            <tbody>
              ${[['Forum Gönderisi',1,1,1,0],['AI Analiz',1,1,0,0],['Sinyal Oluşturma',1,1,1,0],
                 ['Portföy Takip',1,1,1,0],['Fiyat Alarmı',1,1,1,0],['Whale Room',1,1,0,0],
                 ['NQSignal',1,1,0,0],['NQAlpha',1,1,0,0],['Leaderboard',1,1,1,0],['Admin Panel',1,0,0,0]
              ].map(([f,...p])=>`<tr style="border-bottom:1px solid var(--b1)">
                <td style="padding:8px 10px;color:var(--t2)">${f}</td>
                ${p.map(x=>`<td style="text-align:center;padding:8px 10px">${x?'<span style="color:var(--ac)">✓</span>':'<span style="color:var(--ar)">✗</span>'}</td>`).join('')}
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `)}
    <div style="margin-top:16px">
      <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:10px">🛡 Admin Kullanıcılar</div>
      ${_card(`${admins.map(u=>`
        <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--b1)">
          <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,var(--ap),var(--ab));display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910">${(u.name||'?').slice(0,2).toUpperCase()}</div>
          <div style="flex:1"><div style="font-size:13px;font-weight:600">${esc(u.name)}</div><div style="font-size:11px;color:var(--t3)">${esc(u.email)}</div></div>
          ${_badge('Super Admin','purple')}
          ${u.email!==ADMIN_EMAIL?_btn('Yetki Kaldır',`NQAdmin._setAdmin('${u.id}',false)`,'danger'):'<span style="font-size:10px;color:var(--t3)">Ana Admin</span>'}
        </div>`).join('')||'<div style="padding:16px;color:var(--t3)">Admin yok</div>'}`)}
    </div>`;
}

/* ════════════════════════════════════════════════════════════
   6. OTURUM & IP LOGLARI
════════════════════════════════════════════════════════════ */
async function _secSessions(ct) {
  const d=db(); if(!d) return;
  let auditRows=[];
  try { const {data}=await safeQ(d.from('audit_logs').select('*').order('ts',{ascending:false}).limit(100)); auditRows=data||[]; }
  catch(e) { auditRows=JSON.parse(localStorage.getItem('nq_audit')||'[]'); }
  const {data:users}=await d.from('profiles').select('id,name,email,last_seen,created_at').order('last_seen',{ascending:false}).limit(50);
  ct.innerHTML=`
    ${_ph('🖥 Oturum & IP Logları','Son aktif kullanıcılar ve admin işlem geçmişi')}
    <div class="nqa-grid-2">
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">🕒 Son Aktif Kullanıcılar</div>
        ${(users||[]).slice(0,15).map(u=>`
          <div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--b1)">
            <div style="width:8px;height:8px;border-radius:50%;flex-shrink:0;background:${u.last_seen&&(Date.now()-new Date(u.last_seen))<3600000?'var(--ac)':'var(--t3)'}"></div>
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name||'—')}</div>
              <div style="font-size:10.5px;color:var(--t3)">${esc(u.email)}</div>
            </div>
            <div style="font-size:10.5px;color:var(--t3);white-space:nowrap">${u.last_seen?ago(u.last_seen):'bilinmiyor'}</div>
          </div>`).join('')||'<div style="color:var(--t3)">Veri yok</div>'}
      </div>`)}
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">📋 Admin Aksiyon Geçmişi</div>
        ${auditRows.slice(0,20).map(r=>`
          <div style="display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px solid var(--b1)">
            <span style="font-size:14px">🔐</span>
            <div style="flex:1;min-width:0">
              <div style="font-size:12px;font-weight:600">${esc(r.action||'—')}</div>
              <div style="font-size:10.5px;color:var(--t3);overflow:hidden;text-overflow:ellipsis">${esc(r.detail||'')}</div>
            </div>
            <div style="font-size:10px;color:var(--t3);white-space:nowrap">${r.ts?ago(r.ts):'—'}</div>
          </div>`).join('')||'<div style="color:var(--t3)">Log yok</div>'}
      </div>`)}
    </div>`;
}

/* ════════════════════════════════════════════════════════════
   7. OYUNLAŞTıRMA
════════════════════════════════════════════════════════════ */
async function _secGamification(ct) {
  const {data:users}=await db()?.from('profiles').select('id,name,xp,streak,level').order('xp',{ascending:false}).limit(100)||{};
  const rows=users||[];
  const totalXP=rows.reduce((s,u)=>s+(u.xp||0),0);
  const avgXP=rows.length?Math.round(totalXP/rows.length):0;
  ct.innerHTML=`
    ${_ph('🎮 Oyunlaştırma Takibi','XP, streak, seviye istatistikleri')}
    <div class="nqa-grid-4" style="margin-bottom:20px">
      ${_stat('⭐','Toplam XP',fmtNum(totalXP),'tüm kullanıcılar','var(--ay)')}
      ${_stat('📊','Ortalama XP',fmtNum(avgXP),'kullanıcı başına','var(--ac)')}
      ${_stat('🏆','En Yüksek XP',fmtNum(rows[0]?.xp||0),esc(rows[0]?.name||'—'),'var(--ap)')}
      ${_stat('🔥','Streak\'te Olan',rows.filter(u=>(u.streak||0)>0).length,'aktif streak','var(--ar)')}
    </div>
    ${_card(`
      <div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🏆 XP Liderlik Tablosu</div>
        ${_tableHead([{l:'#',w:'36px'},{l:'Kullanıcı',w:'1fr'},{l:'XP',w:'80px'},{l:'Streak',w:'70px'},{l:'Seviye',w:'70px'},{l:'XP Ekle',w:'80px'}])}
        ${rows.slice(0,30).map((u,i)=>`
          <div class="nqa-table-row" style="grid-template-columns:36px 1fr 80px 70px 70px 80px">
            <span style="font-size:12px;font-weight:700;color:${i<3?'var(--ay)':'var(--t3)'}">${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</span>
            <div style="display:flex;align-items:center;gap:8px">
              <div style="width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--ac),var(--ab));display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#060910">${(u.name||'?').slice(0,2).toUpperCase()}</div>
              <span style="font-size:13px;font-weight:600">${esc(u.name||'—')}</span>
            </div>
            <span style="font-family:monospace;font-weight:700;color:var(--ay)">${fmtNum(u.xp||0)}</span>
            <span style="font-size:12px">${(u.streak||0)>0?'🔥'+(u.streak):'—'}</span>
            <span style="font-size:12px;color:var(--ap)">${u.level||1}</span>
            ${_btn('+ XP',`NQAdmin._giveXP('${u.id}','${esc(u.name||'')}')`, 'yellow')}
          </div>`).join('')}
      </div>
    `)}`;
}

async function _giveXP(id,name) {
  const amount=prompt(`"${name}" - kaç XP eklensin? (negatif = azalt)`);
  if(amount===null) return;
  const n=parseInt(amount);
  if(isNaN(n)){toast('Geçersiz sayı','error');return;}
  const {data:u}=await db()?.from('profiles').select('xp').eq('id',id).maybeSingle()||{};
  await db()?.from('profiles').update({xp:(u?.xp||0)+n}).eq('id',id);
  _audit('give_xp',`amount=${n}`,id);
  toast(`${n>0?'+':''}${n} XP verildi ✓`,'success');
  _secGamification(document.getElementById('nqa-content'));
}

/* ════════════════════════════════════════════════════════════
   8. FORUM GÖNDERİLERİ
════════════════════════════════════════════════════════════ */
async function _secPosts(ct) {
  ct.innerHTML=`
    ${_ph('💬 Forum Gönderileri','Moderasyon, pin, düzenle, sil')}
    <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap;align-items:center">
      <div style="flex:1;min-width:200px;display:flex;align-items:center;gap:8px;background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:0 11px">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input id="nqa-post-search" placeholder="Başlık veya yazar ara..." oninput="NQAdmin._filterPosts(this.value)"
          style="background:none;border:none;padding:8px 0;font-size:13px;color:var(--tx);width:100%"/>
      </div>
      ${_btn('📥 Export',"NQAdmin._exportPosts()",'lg')}
    </div>
    <div id="nqa-posts-table">${_loading()}</div>`;
  await _loadPostsTable();
}

async function _loadPostsTable(search='', page=0) {
  _postPage = page;
  const d=db(); if(!d) return;
  const from = page * PAGE_SIZE;
  const to   = from + PAGE_SIZE - 1;
  let q=d.from('posts').select('id,title,user_name,likes,cat,pinned,created_at',{count:'exact'}).order('created_at',{ascending:false}).range(from,to);
  if(search) q=q.or(`title.ilike.%${search}%,user_name.ilike.%${search}%`);
  const {data,count}=await q;
  const rows=data||[];
  const total=count||0;
  const el=document.getElementById('nqa-posts-table'); if(!el) return;
  const cols=[{l:'Başlık',w:'1fr'},{l:'Yazar',w:'130px'},{l:'Kat.',w:'80px'},{l:'❤',w:'55px'},{l:'Tarih',w:'100px'},{l:'Aksiyonlar',w:'190px'}];
  el.innerHTML=`<div class="nqa-card">
    ${_tableHead(cols)}
    ${rows.map(p=>`
      <div class="nqa-table-row" style="grid-template-columns:1fr 130px 80px 55px 100px 190px">
        <div>${p.pinned?'<span style="font-size:9px;background:rgba(255,209,102,.15);color:var(--ay);padding:1px 5px;border-radius:3px;margin-right:5px">📌</span>':''}<span style="font-size:13px">${esc((p.title||'').slice(0,65))}</span></div>
        <span style="font-size:12px;color:var(--t2)">${esc(p.user_name||'—')}</span>
        <span>${_badge(p.cat||'genel','grey')}</span>
        <span style="font-size:13px;color:var(--ar);font-weight:600">${p.likes||0}</span>
        <span style="font-size:11px;color:var(--t3)">${fmtDate(p.created_at)}</span>
        <div style="display:flex;gap:4px">
          ${_btn('✏️',`NQAdmin._editPost(${p.id})`,'')}
          ${_btn(p.pinned?'Unpin':'📌',`NQAdmin._pinPost(${p.id},${!p.pinned})`,'yellow')}
          ${_btn('🗑',`NQAdmin._deletePost(${p.id})`,'danger')}
        </div>
      </div>`).join('')||'<div style="padding:32px;text-align:center;color:var(--t3)">Gönderi yok.</div>'}
  ${_pager(_postPage, total, PAGE_SIZE, 'NQAdmin._loadPostsTable')}
  </div>`;
}

let _postFilterTimer;
function _filterPosts(q){clearTimeout(_postFilterTimer);_postFilterTimer=setTimeout(()=>_loadPostsTable(q),300);}

function _editPost(id) {
  db()?.from('posts').select('*').eq('id',id).maybeSingle().then(async ({data:p})=>{
    if(!p) return;
    // Yorumları da çek
    const {data:comments} = await safeQ(db()?.from('comments').select('*').eq('post_id',id).order('created_at',{ascending:true}).limit(50));
    const commentList = (comments||[]);

    const overlay = document.createElement('div');
    overlay.id = 'nqa-post-editor-bg';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10100;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(8px)';
    overlay.innerHTML = `
      <div style="background:var(--c1,#0d1117);border:1px solid rgba(255,255,255,.1);border-radius:14px;width:100%;max-width:680px;max-height:90vh;overflow-y:auto;position:relative">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:18px 22px;border-bottom:1px solid rgba(255,255,255,.07);position:sticky;top:0;background:var(--c1,#0d1117);z-index:10">
          <div style="font-size:16px;font-weight:700">✏️ Gönderiyi Düzenle</div>
          <button onclick="document.getElementById('nqa-post-editor-bg').remove()" style="background:none;border:none;color:var(--t3,#4a5568);font-size:18px;cursor:pointer">✕</button>
        </div>
        <div style="padding:20px 22px">
          <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:18px">
            ${_fieldGroup('Başlık', _input('nqa-ep-title','Başlık',p.title||''))}
            ${_fieldGroup('İçerik', `<textarea id="nqa-ep-content" rows="6" style="width:100%;background:var(--c2,#131920);border:1px solid rgba(255,255,255,.1);border-radius:7px;padding:9px 11px;font-size:13px;color:var(--tx,#e8edf2);font-family:Sora,sans-serif;outline:none;resize:vertical;box-sizing:border-box">${esc(p.content||p.body||'')}</textarea>`)}
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              ${_fieldGroup('Yazar', _input('nqa-ep-author','Kullanıcı',p.user_name||''))}
              ${_fieldGroup('Kategori', _select('nqa-ep-cat',[{v:'stocks',l:'Hisseler'},{v:'crypto',l:'Kripto'},{v:'macro',l:'Makro'},{v:'general',l:'Genel'}],p.cat||'general'))}
            </div>
            <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px;color:var(--t2,#8b96a3)">
              <input type="checkbox" id="nqa-ep-pin" ${p.pinned?'checked':''} style="accent-color:var(--ay)"> Sabit gönderi
            </label>
          </div>

          <div style="display:flex;gap:8px;margin-bottom:20px">
            ${_btn('💾 Kaydet',`NQAdmin._savePost(${id})`,'primary lg')}
            ${_btn('İptal',"document.getElementById('nqa-post-editor-bg').remove()",'lg')}
          </div>

          <!-- YORUMLAR -->
          <div style="border-top:1px solid rgba(255,255,255,.07);padding-top:18px">
            <div style="font-size:13px;font-weight:700;color:var(--t2,#8b96a3);margin-bottom:12px">
              💬 Yorumlar (${commentList.length})
            </div>
            ${commentList.length ? commentList.map(c=>`
              <div id="nqa-comment-${c.id}" style="display:flex;gap:10px;padding:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:8px;margin-bottom:7px">
                <div style="flex:1">
                  <div style="font-size:11px;color:var(--t3,#4a5568);margin-bottom:4px">
                    <strong style="color:var(--t2,#8b96a3)">${esc(c.user_name||'?')}</strong> · ${ago(c.created_at)}
                  </div>
                  <div style="font-size:13px;color:var(--tx,#e8edf2);line-height:1.5">${esc(c.content||'')}</div>
                </div>
                <button onclick="NQAdmin._deleteComment(${c.id},'nqa-comment-${c.id}')" style="background:rgba(255,77,109,.1);border:1px solid rgba(255,77,109,.2);color:#ff4d6d;border-radius:5px;padding:3px 8px;font-size:12px;cursor:pointer;flex-shrink:0;height:fit-content">🗑</button>
              </div>`).join('') : '<div style="color:var(--t3,#4a5568);font-size:13px">Yorum yok.</div>'}
          </div>
        </div>
      </div>`;
    overlay.onclick = e => { if(e.target===overlay) overlay.remove(); };
    document.body.appendChild(overlay);
  });
}

async function _savePost(id) {
  const title    = document.getElementById('nqa-ep-title')?.value?.trim();
  const content  = document.getElementById('nqa-ep-content')?.value?.trim();
  const user_name= document.getElementById('nqa-ep-author')?.value?.trim();
  const cat      = document.getElementById('nqa-ep-cat')?.value;
  const pinned   = document.getElementById('nqa-ep-pin')?.checked;
  const update   = {title, user_name, cat, pinned};
  if(content !== undefined) { update.content = content; update.body = content; }
  await db()?.from('posts').update(update).eq('id',id);
  _audit('edit_post','',String(id));
  document.getElementById('nqa-post-editor-bg')?.remove();
  toast('Güncellendi ✓','success');
  _loadPostsTable();
}

async function _pinPost(id,pin){
  await db()?.from('posts').update({pinned:pin}).eq('id',id);
  toast(pin?'Sabitlendi 📌':'Sabit kaldırıldı','info');
  _loadPostsTable();
}

async function _deletePost(id){
  if(!confirm('Sil?')) return;
  await db()?.from('posts').delete().eq('id',id);
  _audit('delete_post','',String(id));
  toast('Silindi','info');
  _loadPostsTable();
}


async function _deleteComment(id, elId) {
  if(!confirm('Bu yorumu sil?')) return;
  await db()?.from('comments').delete().eq('id',id);
  document.getElementById(elId)?.remove();
  _audit('delete_comment','',String(id));
  toast('Yorum silindi','info');
}
async function _exportPosts(){
  const {data}=await db()?.from('posts').select('id,title,user_name,likes,cat,created_at')||{};
  const csv=['ID,Başlık,Yazar,Beğeni,Kategori,Tarih',...(data||[]).map(p=>`${p.id},"${(p.title||'').replace(/"/g,'""')}",${p.user_name},${p.likes||0},${p.cat},${p.created_at}`)].join('\n');
  const a=document.createElement('a');a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);a.download=`posts-${new Date().toISOString().slice(0,10)}.csv`;a.click();
}

/* ════════════════════════════════════════════════════════════
   9. SİGNAL YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secSignals(ct) {
  const {data}=await safeQ(db()?.from('signals').select('*').order('created_at',{ascending:false}).limit(100));
  const rows=data||[];
  ct.innerHTML=`
    ${_ph('⚡ Signal Yönetimi',`${rows.length} toplam sinyal`)}
    ${_card(`
      ${_tableHead([{l:'Sembol',w:'80px'},{l:'Pozisyon',w:'100px'},{l:'Kullanıcı',w:'140px'},{l:'Tez',w:'1fr'},{l:'Tarih',w:'100px'},{l:'Sil',w:'60px'}])}
      ${rows.map(s=>`
        <div class="nqa-table-row" style="grid-template-columns:80px 100px 140px 1fr 100px 60px">
          <span style="font-weight:700;font-family:monospace;color:var(--ac)">${esc(s.ticker||'—')}</span>
          <span style="font-size:11px;font-weight:700;color:${(s.position||'').includes('Long')?'var(--ac)':(s.position||'').includes('Short')?'var(--ar)':'var(--t2)'}">${esc(s.position||'—')}</span>
          <span style="font-size:12px;color:var(--t2)">${esc(s.user_name||'—')}</span>
          <span style="font-size:12px;color:var(--t3)">${esc((s.thesis||'').slice(0,80))}</span>
          <span style="font-size:11px;color:var(--t3)">${fmtDate(s.created_at)}</span>
          ${_btn('🗑',`NQAdmin._deleteSignal('${s.id}')`,'danger')}
        </div>`).join('')||'<div style="padding:32px;text-align:center;color:var(--t3)">Sinyal yok.</div>'}
    `)}`;
}

async function _deleteSignal(id){
  if(!confirm('Sil?')) return;
  try{await db()?.from('signals').delete().eq('id',id);}catch(e){}
  _audit('delete_signal','',id);
  toast('Silindi','info');
  _secSignals(document.getElementById('nqa-content'));
}

/* ════════════════════════════════════════════════════════════
   10. ŞİRKET PROFİLLERİ
════════════════════════════════════════════════════════════ */
async function _secCompanies(ct) {
  ct.innerHTML=`
    ${_ph('🏢 Şirket Profilleri','Analiz sayfası için derin araştırma profilleri')}
    <div class="nqa-grid-2">
      <div>${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">➕ Profil Ekle / Güncelle</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          ${_fieldGroup('Ticker *',_input('nqa-cp-ticker','AAPL','','text','style="text-transform:uppercase"'))}
          ${_fieldGroup('Şirket Adı *',_input('nqa-cp-name','Apple Inc.'))}
        </div>
        ${_fieldGroup('Kısa Özet',_input('nqa-cp-summary','Tek satır özet...'))}
        ${_fieldGroup('Derin Araştırma',_textarea('nqa-cp-research','ChatGPT raporu buraya...','' ,6))}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          ${_fieldGroup('Boğa Senaryosu',_textarea('nqa-cp-bull','Neden boğalar seviyor...','' ,3))}
          ${_fieldGroup('Ayı Senaryosu',_textarea('nqa-cp-bear','Neden ayılar temkinli...','' ,3))}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          ${_fieldGroup('Hedef Fiyat ($)',_input('nqa-cp-target','250.00','','number'))}
          ${_fieldGroup('Rating',_select('nqa-cp-rating',[{v:'Strong Buy',l:'Strong Buy'},{v:'Buy',l:'Buy'},{v:'Hold',l:'Hold'},{v:'Sell',l:'Sell'},{v:'Strong Sell',l:'Strong Sell'}],'Buy'))}
        </div>
        ${_fieldGroup('Ses URL (NotebookLM)',_input('nqa-cp-audio','https://...'))}
        ${_btn('💾 Kaydet',"NQAdmin._saveCompany()",'primary lg')}
      </div>`)}</div>
      <div>
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:10px">📋 Mevcut Profiller</div>
        <div id="nqa-cp-list">${_loading()}</div>
      </div>
    </div>`;
  _loadCompanyList();
}

async function _loadCompanyList(){
  const {data}=await db()?.from('company_profiles').select('ticker,name,rating,price_target,updated_at').order('updated_at',{ascending:false})||{};
  const el=document.getElementById('nqa-cp-list'); if(!el) return;
  el.innerHTML=(data||[]).map(p=>`
    <div class="nqa-card" style="padding:11px 14px;margin-bottom:7px;display:flex;align-items:center;gap:10px">
      <span style="font-weight:700;font-family:monospace;color:var(--ac);min-width:50px">${p.ticker}</span>
      <span style="flex:1;font-size:13px">${esc(p.name)}</span>
      <span style="font-size:11px;color:var(--t3)">${p.rating}</span>
      ${p.price_target?`<span style="font-family:monospace;font-size:11px;color:var(--ay)">$${p.price_target}</span>`:''}
      <span style="font-size:10px;color:var(--t3)">${fmtDate(p.updated_at)}</span>
      ${_btn('🗑',`NQAdmin._deleteCompany('${p.ticker}')`,'danger')}
    </div>`).join('')||'<div style="color:var(--t3)">Profil yok.</div>';
}

async function _saveCompany(){
  const d=db(); if(!d) return;
  const ticker=(document.getElementById('nqa-cp-ticker')?.value||'').trim().toUpperCase();
  const name=(document.getElementById('nqa-cp-name')?.value||'').trim();
  if(!ticker||!name){toast('Ticker ve ad zorunlu','error');return;}
  await d.from('company_profiles').upsert({
    ticker,name,
    summary:(document.getElementById('nqa-cp-summary')?.value||'').trim(),
    research:(document.getElementById('nqa-cp-research')?.value||'').trim(),
    bull_case:(document.getElementById('nqa-cp-bull')?.value||'').trim(),
    bear_case:(document.getElementById('nqa-cp-bear')?.value||'').trim(),
    price_target:parseFloat(document.getElementById('nqa-cp-target')?.value||'0')||null,
    rating:document.getElementById('nqa-cp-rating')?.value||'Hold',
    audio_url:(document.getElementById('nqa-cp-audio')?.value||'').trim()||null,
    updated_at:new Date().toISOString()
  },{onConflict:'ticker'});
  _audit('save_company','',ticker);
  toast(`${ticker} kaydedildi ✓`,'success');
  ['nqa-cp-ticker','nqa-cp-name','nqa-cp-summary','nqa-cp-research','nqa-cp-bull','nqa-cp-bear','nqa-cp-target','nqa-cp-audio'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  _loadCompanyList();
}

async function _deleteCompany(ticker){
  if(!confirm(`${ticker} silinsin?`)) return;
  await db()?.from('company_profiles').delete().eq('ticker',ticker);
  _audit('delete_company','',ticker);
  toast(`${ticker} silindi`,'info');
  _loadCompanyList();
}


/* ════════════════════════════════════════════════════════════
   11. SAYFA YÖNETİCİSİ
════════════════════════════════════════════════════════════ */
function _secPages(ct) {
  const pages=JSON.parse(localStorage.getItem('nq_pages')||'[]');
  ct.innerHTML=`
    ${_ph('📄 Sayfa Yöneticisi','Kod yazmadan özel sayfa oluştur, yayınla, düzenle')}
    <div style="margin-bottom:14px">${_btn('+ Yeni Sayfa',"NQAdmin._openPageEditor(null)",'primary lg')}</div>
    ${pages.length?pages.map(p=>`
      <div class="nqa-card" style="padding:14px 16px;margin-bottom:8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <span style="font-size:22px">${p.icon||'📄'}</span>
        <div style="flex:1">
          <div style="font-size:14px;font-weight:700">${esc(p.title)}</div>
          <div style="font-size:11px;color:var(--t3)">/page/${p.slug} · ${JSON.parse(p.blocks||'[]').length} blok</div>
        </div>
        <span style="font-size:12px;font-weight:700;color:${p.published?'var(--ac)':'var(--t3)'}">${p.published?'● Yayında':'○ Taslak'}</span>
        ${_btn('✏️ Düzenle',`NQAdmin._openPageEditor('${p.id}')`,'')}
        ${_btn('🗑',`NQAdmin._deletePage('${p.id}')`,'danger')}
      </div>`).join(''):
      `<div class="nqa-card" style="padding:48px;text-align:center;color:var(--t3)">
        <div style="font-size:36px;margin-bottom:12px">📄</div>
        <div>Henüz sayfa yok. Sağ üstten oluştur.</div>
      </div>`}`;
}

function _deletePage(id){
  if(!confirm('Sayfayı sil?')) return;
  const pages=JSON.parse(localStorage.getItem('nq_pages')||'[]').filter(p=>p.id!==id);
  localStorage.setItem('nq_pages',JSON.stringify(pages));
  if(typeof renderAllCustomPages==='function') renderAllCustomPages();
  _secPages(document.getElementById('nqa-content'));
}

function _openPageEditor(id){
  const pages=JSON.parse(localStorage.getItem('nq_pages')||'[]');
  const existing=id?pages.find(p=>p.id===id):null;
  _editorBlocks=existing?JSON.parse(existing.blocks||'[]'):[];

  const overlay=document.createElement('div');
  overlay.id='nqa-page-editor';
  overlay.style.cssText='position:fixed;inset:0;z-index:10050;background:var(--c0,#060910);overflow-y:auto;font-family:Sora,sans-serif;color:var(--tx,#e8edf2)';
  overlay.innerHTML=`
    <div style="max-width:860px;margin:0 auto;padding:24px">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:22px;position:sticky;top:0;background:var(--c0,#060910);padding:12px 0;z-index:10;border-bottom:1px solid rgba(255,255,255,0.06)">
        <button onclick="document.getElementById('nqa-page-editor').remove()" style="background:none;border:none;color:var(--t3,#4a5568);font-size:20px;cursor:pointer">←</button>
        <div style="flex:1;font-size:17px;font-weight:700">${existing?'Sayfayı Düzenle':'Yeni Sayfa'}</div>
        ${_btn('Taslak Kaydet',"NQAdmin._savePage(false)",'lg')}
        ${_btn('🚀 Yayınla',"NQAdmin._savePage(true)",'primary lg')}
      </div>
      <div class="nqa-card" style="padding:18px;margin-bottom:16px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          ${_fieldGroup('Sayfa Başlığı *',_input('pe-title','Sayfa başlığı',existing?.title||''))}
          ${_fieldGroup('Slug *',_input('pe-slug','url-slug',existing?.slug||'','text',"oninput=\"this.value=this.value.toLowerCase().replace(/[^a-z0-9-]/g,'-')\""))}
          ${_fieldGroup('Alt Başlık',_input('pe-sub','Kısa açıklama',existing?.subtitle||''))}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${_fieldGroup('İkon',_input('pe-icon','📄',existing?.icon||''))}
            ${_fieldGroup('Etiket',_input('pe-tag','YENİ',existing?.tag||''))}
          </div>
        </div>
      </div>
      <input type="hidden" id="pe-id" value="${existing?.id||''}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <div style="font-size:13px;font-weight:600">İçerik Blokları</div>
      </div>
      <div id="pe-blocks" style="display:flex;flex-direction:column;gap:8px;min-height:40px"></div>
      <div class="nqa-card" style="padding:14px;margin-top:10px;border-style:dashed">
        <div style="font-size:10px;font-weight:700;color:var(--t3,#4a5568);text-transform:uppercase;letter-spacing:.5px;margin-bottom:9px">Blok Ekle</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${['heading','text','callout','button','image','cards','html','divider'].map(t=>`
            <button onclick="NQAdmin._peAddBlock('${t}')" class="nqa-btn">${{heading:'H Başlık',text:'¶ Metin',callout:'💡 Callout',button:'🔗 Buton',image:'🖼 Görsel',cards:'🃏 Kartlar',html:'</> HTML',divider:'— Çizgi'}[t]}</button>`).join('')}
        </div>
      </div>
      <div style="height:48px"></div>
    </div>`;
  document.body.appendChild(overlay);
  _peRenderBlocks();
}

function _peAddBlock(type){
  const defaults={heading:{type:'heading',content:'Yeni Başlık'},text:{type:'text',content:'İçerik buraya...'},callout:{type:'callout',content:'💡 Önemli bilgi'},button:{type:'button',content:'Tıkla',url:'https://'},image:{type:'image',content:'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1200'},cards:{type:'cards',content:JSON.stringify([{icon:'📈',title:'Başlık',body:'Açıklama'}])},html:{type:'html',content:'<div>Özel HTML</div>'},divider:{type:'divider',content:''}};
  _editorBlocks.push({...(defaults[type]||defaults.text),id:Date.now()});
  _peRenderBlocks();
}

function _peRemoveBlock(i){_editorBlocks.splice(i,1);_peRenderBlocks();}
function _peMoveBlock(i,dir){const n=i+dir;if(n<0||n>=_editorBlocks.length)return;[_editorBlocks[i],_editorBlocks[n]]=[_editorBlocks[n],_editorBlocks[i]];_peRenderBlocks();}

function _peRenderBlocks(){
  const ct=document.getElementById('pe-blocks'); if(!ct) return;
  if(!_editorBlocks.length){ct.innerHTML='<div style="text-align:center;padding:18px;color:var(--t3,#4a5568);border:1px dashed rgba(255,255,255,.08);border-radius:8px">Blok yok ↓</div>';return;}
  ct.innerHTML=_editorBlocks.map((b,i)=>`
    <div class="nqa-card" style="overflow:hidden">
      <div style="display:flex;align-items:center;gap:8px;padding:6px 12px;background:rgba(255,255,255,.02);border-bottom:1px solid var(--b1,rgba(255,255,255,.06))">
        <span style="font-size:10px;font-weight:700;color:var(--t3,#4a5568);text-transform:uppercase">${b.type}</span>
        <div style="flex:1"></div>
        <button onclick="NQAdmin._peMoveBlock(${i},-1)" style="background:none;border:none;color:var(--t3,#4a5568);cursor:pointer;padding:2px 5px" ${i===0?'disabled':''}>↑</button>
        <button onclick="NQAdmin._peMoveBlock(${i},1)" style="background:none;border:none;color:var(--t3,#4a5568);cursor:pointer;padding:2px 5px" ${i===_editorBlocks.length-1?'disabled':''}>↓</button>
        <button onclick="NQAdmin._peRemoveBlock(${i})" style="background:none;border:none;color:var(--ar,#ff4d6d);cursor:pointer;padding:2px 5px;font-size:15px">×</button>
      </div>
      <div style="padding:10px">
        ${b.type==='divider'?'<div style="color:var(--t3,#4a5568);font-size:12px">— Yatay çizgi</div>':`
          <textarea onchange="NQAdmin._editorBlocks[${i}].content=this.value" style="width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:8px 10px;font-size:13px;color:var(--tx,#e8edf2);font-family:${b.type==='html'||b.type==='cards'?'monospace':'Sora,sans-serif'};outline:none;resize:vertical;min-height:${b.type==='text'||b.type==='html'?'72':'38'}px;box-sizing:border-box">${b.content||''}</textarea>
          ${b.type==='button'?`<input value="${esc(b.url||'')}" placeholder="URL" onchange="NQAdmin._editorBlocks[${i}].url=this.value" style="width:100%;margin-top:6px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:7px 10px;font-size:12px;color:var(--t2,#8b96a3);font-family:monospace;outline:none;box-sizing:border-box"/>`:''}`}
      </div>
    </div>`).join('');
}

function _savePage(publish){
  const title=document.getElementById('pe-title')?.value?.trim();
  const slug=document.getElementById('pe-slug')?.value?.trim();
  if(!title||!slug){toast('Başlık ve slug zorunlu','error');return;}
  const id=document.getElementById('pe-id')?.value||String(Date.now());
  const data={id,title,slug,subtitle:document.getElementById('pe-sub')?.value?.trim(),icon:document.getElementById('pe-icon')?.value?.trim(),tag:document.getElementById('pe-tag')?.value?.trim(),blocks:JSON.stringify(_editorBlocks),published:publish};
  const pages=JSON.parse(localStorage.getItem('nq_pages')||'[]');
  const idx=pages.findIndex(p=>p.id===id);
  if(idx>-1) pages[idx]=data; else pages.push(data);
  localStorage.setItem('nq_pages',JSON.stringify(pages));
  if(typeof renderAllCustomPages==='function') renderAllCustomPages();
  document.getElementById('nqa-page-editor')?.remove();
  _audit('save_page',`slug=${slug},published=${publish}`);
  toast(publish?'Sayfa yayınlandı 🚀':'Taslak kaydedildi','success');
  _secPages(document.getElementById('nqa-content'));
}

/* ════════════════════════════════════════════════════════════
   12. CMS & SEO
════════════════════════════════════════════════════════════ */
async function _secCMS(ct) {
  const d=db(); if(!d) return;
  const {data:rows}=await safeQ(d.from('site_settings').select('key,value'));
  const SS={}; (rows||[]).forEach(r=>SS[r.key]=r.value);
  ct.innerHTML=`
    ${_ph('✏️ CMS & SEO','Statik metinler, meta etiketler, duyurular')}
    <div class="nqa-grid-2">
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📝 Statik Sayfalar</div>
        ${_fieldGroup('Hakkımızda',_textarea('nqa-cms-about','Hakkımızda metni...',SS.page_about||'',4))}
        ${_fieldGroup('Gizlilik Politikası',_textarea('nqa-cms-privacy','Gizlilik metni...',SS.page_privacy||'',4))}
        ${_fieldGroup('KVKK',_textarea('nqa-cms-kvkk','KVKK metni...',SS.page_kvkk||'',4))}
        ${_btn('💾 Kaydet',"NQAdmin._saveCMSPages()",'primary lg')}
      </div>`)}
      <div>
        ${_card(`<div style="padding:18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🔍 SEO Ayarları</div>
          ${_fieldGroup('Site Başlığı (Meta Title)',_input('nqa-seo-title','Nexqual | AI Financial Intelligence',SS.meta_title||''))}
          ${_fieldGroup('Meta Description',_textarea('nqa-seo-desc','Site açıklaması...',SS.meta_description||'',2))}
          ${_fieldGroup('Canonical URL',_input('nqa-seo-canonical','https://nexqual.com',SS.canonical_url||''))}
          ${_fieldGroup('Open Graph Resmi',_input('nqa-seo-og','https://...og-image.png',SS.og_image||''))}
          ${_fieldGroup('Twitter Card',_select('nqa-seo-twitter',[{v:'summary',l:'Summary'},{v:'summary_large_image',l:'Summary Large Image'}],SS.twitter_card||'summary_large_image'))}
          ${_btn('💾 SEO Kaydet',"NQAdmin._saveSEO()",'primary lg')}
        </div>`)}
        ${_card(`<div style="padding:18px;margin-top:12px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📢 Duyuru Banner</div>
          ${_fieldGroup('Duyuru Metni (boş = gizle)',_input('nqa-cms-ann','e.g. Piyasalar Cuma erken kapanıyor',SS.announcement||''))}
          ${_fieldGroup('Banner Rengi',_select('nqa-cms-ann-color',[{v:'info',l:'Mavi (Bilgi)'},{v:'warn',l:'Sarı (Uyarı)'},{v:'error',l:'Kırmızı (Acil)'}],SS.announcement_color||'info'))}
          ${_btn('💾 Kaydet',"NQAdmin._saveAnnouncement()",'primary lg')}
        </div>`)}
      </div>
    </div>`;
}

async function _saveCMSPages(){
  const d=db(); if(!d) return;
  const upserts=[
    {key:'page_about',value:document.getElementById('nqa-cms-about')?.value||''},
    {key:'page_privacy',value:document.getElementById('nqa-cms-privacy')?.value||''},
    {key:'page_kvkk',value:document.getElementById('nqa-cms-kvkk')?.value||''},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try{await d.from('site_settings').upsert(upserts,{onConflict:'key'});}catch(e){}
  _audit('save_cms_pages');
  toast('CMS sayfaları kaydedildi ✓','success');
}

async function _saveSEO(){
  const d=db(); if(!d) return;
  const upserts=[
    {key:'meta_title',value:document.getElementById('nqa-seo-title')?.value||''},
    {key:'meta_description',value:document.getElementById('nqa-seo-desc')?.value||''},
    {key:'canonical_url',value:document.getElementById('nqa-seo-canonical')?.value||''},
    {key:'og_image',value:document.getElementById('nqa-seo-og')?.value||''},
    {key:'twitter_card',value:document.getElementById('nqa-seo-twitter')?.value||'summary_large_image'},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try{await d.from('site_settings').upsert(upserts,{onConflict:'key'});}catch(e){}
  _audit('save_seo');
  toast('SEO ayarları kaydedildi ✓','success');
}

async function _saveAnnouncement(){
  const d=db(); if(!d) return;
  const ann=document.getElementById('nqa-cms-ann')?.value?.trim()||'';
  const color=document.getElementById('nqa-cms-ann-color')?.value||'info';
  await d.from('site_settings').upsert([
    {key:'announcement',value:ann,updated_at:new Date().toISOString()},
    {key:'announcement_color',value:color,updated_at:new Date().toISOString()},
  ],{onConflict:'key'});
  _audit('save_announcement',`text=${ann.slice(0,50)}`);
  toast(ann?'Duyuru yayınlandı 📢':'Duyuru kaldırıldı','success');
}

/* ════════════════════════════════════════════════════════════
   13. WHALE ROOM
════════════════════════════════════════════════════════════ */
async function _secWhales(ct){
  ct.innerHTML=`
    ${_ph('🐋 Whale Room','Insider işlemler, kongre, fon holdingleri, kripto balinaları')}
    <div style="display:flex;gap:7px;margin-bottom:18px;flex-wrap:wrap" id="nqa-whale-tabs">
      ${['insider','congress','funds','crypto'].map(t=>`
        <button onclick="NQAdmin._whaleSwitchTab('${t}')" data-wt="${t}" class="nqa-tab ${t==='insider'?'active':''}">${{insider:'👔 Insider',congress:'🏛️ Kongre',funds:'🏦 Fonlar',crypto:'🐳 Kripto'}[t]}</button>`).join('')}
    </div>
    <div id="nqa-whale-content">${_loading()}</div>`;
  _whaleSwitchTab('insider');
}

function _whaleSwitchTab(tab){
  _adminWhaleTab=tab;
  document.querySelectorAll('[data-wt]').forEach(b=>b.classList.toggle('active',b.dataset.wt===tab));
  const ct=document.getElementById('nqa-whale-content'); if(!ct) return;
  const MAP={insider:_whaleInsider,congress:_whaleCongress,funds:_whaleFunds,crypto:_whaleCrypto};
  if(MAP[tab]) MAP[tab](ct);
}

async function _whaleInsider(ct){
  const {data}=await db()?.from('insider_trades').select('*').order('trade_date',{ascending:false}).limit(80)||{};
  ct.innerHTML=`<div style="margin-bottom:10px;text-align:right">${_btn('+ Ekle',"NQAdmin._whaleForm('insider',null)",'primary')}</div>
  ${_card(`${_tableHead([{l:'Sembol',w:'70px'},{l:'Şirket',w:'1fr'},{l:'Kişi',w:'140px'},{l:'Tür',w:'65px'},{l:'Miktar',w:'90px'},{l:'Tarih',w:'100px'},{l:'Düzenle',w:'80px'}])}
    ${(data||[]).map(t=>`
      <div class="nqa-table-row" style="grid-template-columns:70px 1fr 140px 65px 90px 100px 80px">
        <span style="font-weight:700;font-family:monospace;color:var(--ac)">${esc(t.sym)}</span>
        <span style="font-size:12px;color:var(--t2)">${esc(t.company||'—')}</span>
        <div><div style="font-size:12.5px;font-weight:600">${esc(t.name||'—')}</div><div style="font-size:10px;color:var(--t3)">${esc(t.title||'')}</div></div>
        <span style="font-weight:700;color:${t.trade_type==='Buy'?'var(--ac)':'var(--ar)'}">${esc(t.trade_type||'—')}</span>
        <span style="font-size:12px;color:var(--t2)">${esc(t.amount||'—')}</span>
        <span style="font-size:11px;color:var(--t3)">${t.trade_date||'—'}</span>
        <div style="display:flex;gap:4px">
          ${_btn('✏️',`NQAdmin._whaleForm('insider',${JSON.stringify(t).replace(/'/g,"&#39;")})`,'','')}
          ${_btn('🗑',`NQAdmin._whaleDelete('insider_trades',${t.id})`,'danger')}
        </div>
      </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Veri yok</div>'}`)}`;
}

async function _whaleCongress(ct){
  const {data}=await db()?.from('congress_trades').select('*').order('trade_date',{ascending:false}).limit(80)||{};
  ct.innerHTML=`<div style="margin-bottom:10px;text-align:right">${_btn('+ Ekle',"NQAdmin._whaleForm('congress',null)",'primary')}</div>
  ${_card(`${_tableHead([{l:'Üye',w:'140px'},{l:'Sembol',w:'70px'},{l:'Tür',w:'110px'},{l:'Miktar',w:'90px'},{l:'Tarih',w:'100px'},{l:'Sil',w:'60px'}])}
    ${(data||[]).map(t=>`
      <div class="nqa-table-row" style="grid-template-columns:140px 70px 110px 90px 100px 60px">
        <div><div style="font-size:12.5px;font-weight:600">${esc(t.member||'—')}</div><div style="font-size:10px;color:var(--t3)">${t.party==='Democrat'?'🔵':'🔴'} ${t.state||''}</div></div>
        <span style="font-weight:700;font-family:monospace;color:var(--ac)">${esc(t.sym||'—')}</span>
        <span style="font-weight:700;font-size:11px;color:${(t.trade_type||'').includes('Purchase')?'var(--ac)':'var(--ar)'}">${esc(t.trade_type||'—')}</span>
        <span style="font-size:12px;color:var(--t2)">${esc(t.amount||'—')}</span>
        <span style="font-size:11px;color:var(--t3)">${t.trade_date||'—'}</span>
        ${_btn('🗑',`NQAdmin._whaleDelete('congress_trades',${t.id})`,'danger')}
      </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Veri yok</div>'}`)}`;
}

async function _whaleFunds(ct){
  const {data}=await db()?.from('fund_holdings').select('*').order('fund_name').limit(100)||{};
  ct.innerHTML=`<div style="margin-bottom:10px;text-align:right">${_btn('+ Ekle',"NQAdmin._whaleForm('funds',null)",'primary')}</div>
  ${_card(`${_tableHead([{l:'Fon',w:'1fr'},{l:'Sembol',w:'70px'},{l:'% Ağırlık',w:'80px'},{l:'Değer',w:'90px'},{l:'Tarih',w:'100px'},{l:'Sil',w:'60px'}])}
    ${(data||[]).map(t=>`
      <div class="nqa-table-row" style="grid-template-columns:1fr 70px 80px 90px 100px 60px">
        <div><div style="font-size:12.5px;font-weight:600">${esc(t.fund_name||'—')}</div><div style="font-size:10px;color:var(--t3)">${esc(t.manager||'')}</div></div>
        <span style="font-weight:700;font-family:monospace;color:var(--ac)">${esc(t.sym||'—')}</span>
        <span style="font-size:12px;color:var(--t2)">${t.percentage||'—'}%</span>
        <span style="font-family:monospace;font-size:12px;color:var(--t2)">${esc(t.value||'—')}</span>
        <span style="font-size:11px;color:var(--t3)">${t.filing_date||'—'}</span>
        ${_btn('🗑',`NQAdmin._whaleDelete('fund_holdings',${t.id})`,'danger')}
      </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Veri yok</div>'}`)}`;
}

async function _whaleCrypto(ct){
  const {data}=await db()?.from('whale_alerts').select('*').order('alert_time',{ascending:false}).limit(80)||{};
  ct.innerHTML=`<div style="margin-bottom:10px;text-align:right">${_btn('+ Ekle',"NQAdmin._whaleForm('crypto',null)",'primary')}</div>
  ${_card(`${_tableHead([{l:'Coin',w:'65px'},{l:'Miktar',w:'100px'},{l:'USD',w:'100px'},{l:'From → To',w:'1fr'},{l:'Tür',w:'80px'},{l:'Sil',w:'60px'}])}
    ${(data||[]).map(t=>`
      <div class="nqa-table-row" style="grid-template-columns:65px 100px 100px 1fr 80px 60px">
        <span style="font-weight:700;font-family:monospace;color:var(--ay)">${esc(t.coin||'—')}</span>
        <span style="font-family:monospace;font-size:12px;color:var(--t2)">${Number(t.amount||0).toLocaleString()}</span>
        <span style="font-family:monospace;font-size:12px;color:var(--ac)">$${t.amount_usd>=1e6?(t.amount_usd/1e6).toFixed(1)+'M':Math.round(t.amount_usd||0).toLocaleString()}</span>
        <span style="font-size:11px;color:var(--t3)">${esc(t.from_wallet||'?')} → ${esc(t.to_wallet||'?')}</span>
        <span style="font-weight:700;font-size:11px;color:${t.trade_type==='buy'?'var(--ac)':t.trade_type==='sell'?'var(--ar)':'var(--t2)'}">${(t.trade_type||'transfer').toUpperCase()}</span>
        ${_btn('🗑',`NQAdmin._whaleDelete('whale_alerts',${t.id})`,'danger')}
      </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Veri yok</div>'}`)}`;
}

function _whaleForm(type,existing){
  const FIELDS={
    insider:[{id:'sym',l:'Sembol',ph:'AAPL'},{id:'company',l:'Şirket',ph:'Apple Inc'},{id:'name',l:'Kişi',ph:'Tim Cook'},{id:'title',l:'Unvan',ph:'CEO'},{id:'trade_type',l:'İşlem Türü',ph:'Buy'},{id:'amount',l:'Miktar',ph:'$5M'},{id:'price',l:'Fiyat',ph:'$185'},{id:'trade_date',l:'Tarih',ph:'2024-03-15'},{id:'source_url',l:'Kaynak URL',ph:'https://sec.gov...'}],
    congress:[{id:'member',l:'Üye',ph:'Nancy Pelosi'},{id:'party',l:'Parti',ph:'Democrat'},{id:'state',l:'Eyalet',ph:'CA'},{id:'sym',l:'Sembol',ph:'NVDA'},{id:'company',l:'Şirket',ph:'NVIDIA'},{id:'trade_type',l:'İşlem Türü',ph:'Purchase'},{id:'amount',l:'Miktar',ph:'$1M-$5M'},{id:'trade_date',l:'Tarih',ph:'2024-03-10'}],
    funds:[{id:'fund_name',l:'Fon Adı',ph:'Berkshire Hathaway'},{id:'manager',l:'Yönetici',ph:'Warren Buffett'},{id:'sym',l:'Sembol',ph:'AAPL'},{id:'company',l:'Şirket',ph:'Apple Inc'},{id:'percentage',l:'% Ağırlık',ph:'44.8'},{id:'value',l:'Değer',ph:'$174B'},{id:'filing_date',l:'13F Tarihi',ph:'2024-02-15'}],
    crypto:[{id:'coin',l:'Coin',ph:'BTC'},{id:'amount',l:'Miktar',ph:'5000'},{id:'amount_usd',l:'USD Değeri',ph:'325000000'},{id:'from_wallet',l:'Kaynak',ph:'Unknown'},{id:'to_wallet',l:'Hedef',ph:'Binance'},{id:'trade_type',l:'Tür',ph:'transfer'},{id:'blockchain',l:'Zincir',ph:'bitcoin'}],
  };
  const tables={insider:'insider_trades',congress:'congress_trades',funds:'fund_holdings',crypto:'whale_alerts'};
  const fields=FIELDS[type]||[];
  _modal('nqa-whale-modal',`${existing?'Düzenle':'Ekle'} — ${type}`,`
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      ${fields.map(f=>`${_fieldGroup(f.l,_input('nqa-wf-'+f.id,f.ph,typeof existing==='object'&&existing?existing[f.id]||'':''))}`).join('')}
    </div>`,`
    ${_btn('💾 Kaydet',`NQAdmin._whaleSave('${type}','${typeof existing==='object'&&existing?existing.id:''}','${tables[type]}')`,'primary lg')}
    ${_btn('İptal',"document.getElementById('nqa-whale-modal_bg').remove()",'lg')}`);
}

async function _whaleSave(type,id,table){
  const d=db(); if(!d) return;
  const FIELDS={insider:['sym','company','name','title','trade_type','amount','price','trade_date','source_url'],congress:['member','party','state','sym','company','trade_type','amount','trade_date'],funds:['fund_name','manager','sym','company','percentage','value','filing_date'],crypto:['coin','amount','amount_usd','from_wallet','to_wallet','trade_type','blockchain']};
  const row={};
  (FIELDS[type]||[]).forEach(f=>{const v=document.getElementById('nqa-wf-'+f)?.value?.trim();if(v!==undefined&&v!=='')row[f]=['percentage','amount_usd'].includes(f)?parseFloat(v)||null:v;});
  if(id) await d.from(table).update(row).eq('id',id);
  else await d.from(table).insert(row);
  _audit('whale_save',`type=${type}`,id||'new');
  document.getElementById('nqa-whale-modal_bg')?.remove();
  toast('Kaydedildi ✓','success');
  _whaleSwitchTab(_adminWhaleTab);
}

async function _whaleDelete(table,id){
  if(!confirm('Sil?')) return;
  await db()?.from(table).delete().eq('id',id);
  _audit('whale_delete',`table=${table}`,String(id));
  toast('Silindi','info');
  _whaleSwitchTab(_adminWhaleTab);
}

/* ════════════════════════════════════════════════════════════
   14. ALARMLAR
════════════════════════════════════════════════════════════ */
async function _secAlarms(ct){
  const {data}=await db()?.from('alarms').select('*,profiles(name)').order('created_at',{ascending:false})||{};
  const rows=data||[];
  const triggered=rows.filter(a=>a.triggered).length;
  // Tetiklenen alarm varsa webhook
  if(triggered > 0) {
    _triggerWebhook('alarm_trigger', `${triggered} fiyat alarmı tetiklendi.`, 0xff4d6d).catch(()=>{});
  }
  ct.innerHTML=`
    ${_ph('🔔 Fiyat Alarmleri',`${rows.length} toplam · ${triggered} tetiklenmiş`)}
    <div class="nqa-grid-4" style="margin-bottom:16px">
      ${_stat('🔔','Toplam',rows.length,'')}
      ${_stat('⚡','Tetiklenen',triggered,'işlem gerekiyor','var(--ay)')}
      ${_stat('✅','Aktif',rows.length-triggered,'bekliyor','var(--ac)')}
    </div>
    <div style="display:flex;gap:8px;margin-bottom:14px">
      ${_btn('Reset Tüm Tetiklenenleri',"NQAdmin._resetAllAlarms()",'yellow lg')}
      ${_btn('🗑 Tetiklenenleri Sil',"NQAdmin._deleteTriggered()",'danger lg')}
    </div>
    ${_card(`
      ${_tableHead([{l:'Sembol',w:'70px'},{l:'Kullanıcı',w:'150px'},{l:'Yön',w:'80px'},{l:'Hedef',w:'90px'},{l:'Durum',w:'100px'},{l:'Tarih',w:'100px'},{l:'Aksiyonlar',w:'100px'}])}
      ${rows.map(a=>`
        <div class="nqa-table-row" style="grid-template-columns:70px 150px 80px 90px 100px 100px 100px">
          <span style="font-weight:700;font-family:monospace;color:var(--ac)">${esc(a.sym||'—')}</span>
          <span style="font-size:12px;color:var(--t2)">${esc(a.profiles?.name||a.user_id?.slice(0,10)||'—')}</span>
          <span style="font-weight:700;font-size:11px;color:${a.direction==='above'?'var(--ac)':'var(--ar)'}">${a.direction==='above'?'↑ Üzerinde':'↓ Altında'}</span>
          <span style="font-family:monospace;font-size:12px">$${a.target}</span>
          <span>${a.triggered?_badge('TETİKLENDİ','yellow'):_badge('Aktif','green')}</span>
          <span style="font-size:11px;color:var(--t3)">${fmtDate(a.created_at)}</span>
          <div style="display:flex;gap:4px">
            ${a.triggered?_btn('Reset',`NQAdmin._resetAlarm('${a.id}')`,'yellow'):''}
            ${_btn('🗑',`NQAdmin._deleteAlarm('${a.id}')`,'danger')}
          </div>
        </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Alarm yok.</div>'}
    `)}`;
}

async function _resetAlarm(id){await db()?.from('alarms').update({triggered:false}).eq('id',id);toast('Reset edildi','info');_secAlarms(document.getElementById('nqa-content'));}
async function _deleteAlarm(id){if(!confirm('Sil?'))return;await db()?.from('alarms').delete().eq('id',id);toast('Silindi','info');_secAlarms(document.getElementById('nqa-content'));}
async function _resetAllAlarms(){await db()?.from('alarms').update({triggered:false}).eq('triggered',true);toast('Tümü reset edildi','success');_secAlarms(document.getElementById('nqa-content'));}
async function _deleteTriggered(){if(!confirm('Tüm tetiklenenleri sil?'))return;await db()?.from('alarms').delete().eq('triggered',true);toast('Silindi','info');_secAlarms(document.getElementById('nqa-content'));}

/* ════════════════════════════════════════════════════════════
   15. PORTFÖY
════════════════════════════════════════════════════════════ */
async function _secPortfolio(ct){
  const {data}=await db()?.from('portfolio').select('*,profiles(name,email)').order('created_at',{ascending:false}).limit(300)||{};
  const rows=data||[];
  const byUser={};
  rows.forEach(p=>{if(!byUser[p.user_id])byUser[p.user_id]={name:p.profiles?.name||'?',email:p.profiles?.email||'',positions:[]};byUser[p.user_id].positions.push(p);});
  ct.innerHTML=`
    ${_ph('💼 Portföy Yönetimi',`${rows.length} pozisyon · ${Object.keys(byUser).length} kullanıcı`)}
    <div class="nqa-grid-4" style="margin-bottom:16px">
      ${_stat('💼','Toplam Pozisyon',rows.length,'')}
      ${_stat('👥','Portföy Sahibi',Object.keys(byUser).length,'kullanıcı','var(--ab)')}
    </div>
    ${Object.entries(byUser).slice(0,40).map(([uid,u])=>`
      <div class="nqa-card" style="padding:12px 14px;margin-bottom:8px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:9px">
          <div style="font-size:13px;font-weight:700">${esc(u.name)}</div>
          <div style="font-size:11px;color:var(--t3)">${esc(u.email)}</div>
          <span style="font-size:11px;color:var(--t3);margin-left:auto">${u.positions.length} pozisyon</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px">
          ${u.positions.map(p=>`
            <div style="background:var(--c2);border:1px solid var(--b1);border-radius:6px;padding:4px 9px;font-size:12px;display:flex;align-items:center;gap:6px">
              <span style="font-weight:700;color:var(--ac);font-family:monospace">${esc(p.sym)}</span>
              <span style="color:var(--t3)">×${p.shares} @$${p.avg_price}</span>
              ${_btn('🗑',`NQAdmin._deletePortRow('${p.id}')`,'danger')}
            </div>`).join('')}
        </div>
      </div>`).join('')}`;
}

async function _deletePortRow(id){if(!confirm('Sil?'))return;await db()?.from('portfolio').delete().eq('id',id);toast('Pozisyon silindi','info');_secPortfolio(document.getElementById('nqa-content'));}


/* ════════════════════════════════════════════════════════════
   16. API & VERİ KAYNAKLARI
════════════════════════════════════════════════════════════ */
async function _secAPIs(ct){
  ct.innerHTML=`
    ${_ph('🔌 API & Veri Kaynakları','Bağlantı durumu, cache kontrolü, rate limit takibi')}
    <div class="nqa-grid-2" style="margin-bottom:16px">
      <div>
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:10px">📡 Canlı API Durumu</div>
        <div id="nqa-api-live">${_loading()}</div>
      </div>
      <div>
        ${_card(`<div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">⏱ Cache Kontrolü</div>
          ${[
            {key:'finnhub_ttl',label:'Finnhub Fiyat (sn)',def:'60'},
            {key:'news_ttl',label:'Haberler (sn)',def:'300'},
            {key:'whale_ttl',label:'Whale Verileri (sn)',def:'600'},
            {key:'analysis_ttl',label:'AI Analiz (sn)',def:'1800'},
          ].map(c=>`<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <label style="font-size:12px;color:var(--t2);flex:1">${c.label}</label>
            <input id="nqa-cache-${c.key}" type="number" value="${c.def}" style="width:80px;background:var(--c2);border:1px solid var(--b1);border-radius:6px;padding:5px 8px;font-size:12px;color:var(--tx);text-align:right"/>
          </div>`).join('')}
          ${_btn('💾 Cache Ayarlarını Kaydet',"NQAdmin._saveCacheSettings()",'primary lg')}
        </div>`)}
        ${_card(`<div style="padding:16px 18px;margin-top:12px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🚦 Rate Limit Dolulukları</div>
          ${[
            {label:'Finnhub (60/dk)',used:42,max:60,color:'var(--ac)'},
            {label:'Groq (30/dk)',used:8,max:30,color:'var(--ap)'},
            {label:'Supabase (500/sn)',used:23,max:500,color:'var(--ab)'},
          ].map(r=>`
            <div style="margin-bottom:10px">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                <span style="color:var(--t2)">${r.label}</span>
                <span style="color:${r.used/r.max>0.8?'var(--ar)':r.used/r.max>0.5?'var(--ay)':'var(--ac)'};font-weight:700">${r.used}/${r.max}</span>
              </div>
              ${_progress(Math.round(r.used/r.max*100),r.color)}
            </div>`).join('')}
          <div class="nqa-alert info" style="margin-top:12px;font-size:11px">Rate limit değerleri simülasyon — gerçek değerler için API dashboard'larını kontrol edin.</div>
        </div>`)}
      </div>
    </div>`;

  // Live API ping
  const apis=[
    {name:'Supabase',fn:async()=>{const s=Date.now();await db()?.from('profiles').select('id',{head:true,count:'exact'});return Date.now()-s;}},
    {name:'Finnhub',fn:async()=>{const s=Date.now();const r=await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${FINNHUB_KEY}`,{signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error(r.status);return Date.now()-s;}},
    {name:'Groq AI',fn:async()=>{const s=Date.now();const r=await fetch('https://api.groq.com/openai/v1/models',{headers:{Authorization:`Bearer ${GROQ_KEY}`},signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error(r.status);return Date.now()-s;}},
    {name:'Binance',fn:async()=>{const s=Date.now();const r=await fetch('https://api.binance.com/api/v3/ping',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error(r.status);return Date.now()-s;}},
    {name:'CoinGecko',fn:async()=>{const s=Date.now();const r=await fetch('https://api.coingecko.com/api/v3/ping',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error(r.status);return Date.now()-s;}},
    {name:'Resend',fn:async()=>{const s=Date.now();try{const r=await fetch('https://api.resend.com/domains',{headers:{Authorization:`Bearer ${RESEND_KEY}`},signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error(r.status);return Date.now()-s;}catch(e){if(e.message&&(e.message.includes('CORS')||e.message.includes('Failed to fetch')))throw new Error('CORS — server-side only');throw e;}}},
  ];
  const results=await Promise.allSettled(apis.map(a=>a.fn()));
  const liveEl=document.getElementById('nqa-api-live');
  if(liveEl) liveEl.innerHTML=apis.map((a,i)=>{
    const r=results[i];
    const ok=r.status==='fulfilled';
    const ms=ok?r.value:null;
    const color=!ok?'var(--ar)':ms<300?'var(--ac)':ms<800?'var(--ay)':'var(--ar)';
    return `<div class="nqa-card" style="padding:12px 14px;margin-bottom:6px;display:flex;align-items:center;gap:10px">
      <span style="font-size:16px">${ok?'🟢':'🔴'}</span>
      <span style="flex:1;font-size:13px;font-weight:600">${a.name}</span>
      <span style="font-family:monospace;font-size:12px;color:${color}">${ok?ms+'ms':'HATA'}</span>
      <span style="font-size:11px;color:${color}">${ok?ms<300?'Hızlı':ms<800?'Normal':'Yavaş':'Bağlanamıyor'}</span>
    </div>`;
  }).join('');
}

async function _saveCacheSettings(){
  const d=db(); if(!d) return;
  const keys=['finnhub_ttl','news_ttl','whale_ttl','analysis_ttl'];
  const upserts=keys.map(k=>({key:`cache_${k}`,value:document.getElementById(`nqa-cache-${k}`)?.value||'60',updated_at:new Date().toISOString()}));
  try{await d.from('site_settings').upsert(upserts,{onConflict:'key'});}catch(e){}
  _audit('save_cache_settings');
  toast('Cache ayarları kaydedildi ✓','success');
}

/* ════════════════════════════════════════════════════════════
   17. FİNANS & ABONELİK
════════════════════════════════════════════════════════════ */
async function _secMonetize(ct){
  const d=db(); if(!d) return;
  const {data:subs}=await safeQ(d.from('subscriptions').select('*,profiles(name,email)').order('created_at',{ascending:false}).limit(200));
  const rows=subs||[];
  const active=rows.filter(s=>s.status==='active');
  const cancelled=rows.filter(s=>s.status==='cancelled');
  const mrr=active.reduce((s,r)=>s+(parseFloat(r.amount)||0),0);

  ct.innerHTML=`
    ${_ph('💰 Finans & Abonelik','MRR, abonelik döngüleri, işlem logları')}
    <div class="nqa-grid-4" style="margin-bottom:20px">
      ${_stat('💰','MRR','$'+mrr.toFixed(2),'aylık tekrarlayan gelir','var(--ac)')}
      ${_stat('✅','Aktif Abonelik',active.length,'','var(--ab)')}
      ${_stat('❌','İptal Edilen',cancelled.length,'','var(--ar)')}
      ${_stat('📊','Churn Rate',active.length?(cancelled.length/(active.length+cancelled.length)*100).toFixed(1)+'%':'0%','','var(--ay)')}
    </div>
    ${rows.length?_card(`
      ${_tableHead([{l:'Kullanıcı',w:'1fr'},{l:'Plan',w:'90px'},{l:'Tutar',w:'80px'},{l:'Durum',w:'90px'},{l:'Başlangıç',w:'110px'},{l:'Bitiş',w:'110px'},{l:'Aksiyon',w:'80px'}])}
      ${rows.map(s=>`
        <div class="nqa-table-row" style="grid-template-columns:1fr 90px 80px 90px 110px 110px 80px">
          <div>
            <div style="font-size:13px;font-weight:600">${esc(s.profiles?.name||'—')}</div>
            <div style="font-size:10.5px;color:var(--t3)">${esc(s.profiles?.email||'—')}</div>
          </div>
          <span>${_badge(s.plan||'basic',s.plan==='premium'?'purple':'grey')}</span>
          <span style="font-family:monospace;font-weight:700;color:var(--ac)">$${s.amount||0}</span>
          <span>${s.status==='active'?_badge('Aktif','green'):s.status==='cancelled'?_badge('İptal','red'):_badge(s.status||'?','grey')}</span>
          <span style="font-size:11px;color:var(--t3)">${fmtDate(s.created_at)}</span>
          <span style="font-size:11px;color:var(--t3)">${fmtDate(s.ends_at)}</span>
          ${s.status==='active'?_btn('İptal',`NQAdmin._cancelSub('${s.id}')`, 'danger'):_btn('Yenile',`NQAdmin._renewSub('${s.id}')`, 'primary')}
        </div>`).join('')}
    `) : `<div class="nqa-alert info">Henüz abonelik verisi yok. Stripe/Iyzico entegrasyonu için subscriptions tablosunu oluşturun.</div>`}`;
}

async function _cancelSub(id){if(!confirm('Aboneliği iptal et?'))return;await db()?.from('subscriptions').update({status:'cancelled'}).eq('id',id);_audit('cancel_sub','',id);toast('Abonelik iptal edildi','info');_secMonetize(document.getElementById('nqa-content'));}
async function _renewSub(id){await db()?.from('subscriptions').update({status:'active'}).eq('id',id);_audit('renew_sub','',id);toast('Abonelik yenilendi','success');_secMonetize(document.getElementById('nqa-content'));}

/* ════════════════════════════════════════════════════════════
   18. E-POSTA MERKEZİ
════════════════════════════════════════════════════════════ */
function _secEmails(ct) {
  ct.innerHTML = `
    ${_ph('📧 E-posta Merkezi','Toplu e-posta, segmentasyon, şablonlar, geçmiş')}
    <div class="nqa-grid-2">

      <!-- Toplu gönderim -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📤 Toplu E-posta</div>
        ${_fieldGroup('Konu', _input('nqa-em-subject','Konu...'))}
        ${_fieldGroup('HTML İçerik', _textarea('nqa-em-body','<h2>Merhaba!</h2><p>Mesajınız...</p>','',5))}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
          ${['maintenance','welcome','feature','weekly','alert'].map(t=>
            _btn({maintenance:'🔧 Bakım',welcome:'🎉 Hoş Geldin',feature:'🚀 Yeni Özellik',weekly:'📊 Haftalık',alert:'⚠️ Acil Duyuru'}[t],
            `NQAdmin._fillEmailTpl('${t}')`,'')).join('')}
        </div>
        ${_fieldGroup('Segment', _select('nqa-em-segment',[
          {v:'all',l:'Tüm Kullanıcılar'},
          {v:'premium',l:'Sadece Premium'},
          {v:'inactive30',l:'30+ Gün Pasif'},
          {v:'new7',l:'Son 7 Günde Kayıt'},
          {v:'admins',l:'Sadece Adminler'},
        ],'all'))}
        ${_btn('📤 Gönder',"NQAdmin._sendBulk()",'primary lg')}
        <div id="nqa-em-status" style="margin-top:10px;display:none"></div>
      </div>`)}

      <div>
        <!-- Tek kullanıcı -->
        ${_card(`<div style="padding:18px;margin-bottom:12px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">✉️ Tek Kullanıcıya Gönder</div>
          ${_fieldGroup('E-posta', _input('nqa-single-email','user@example.com','','email'))}
          ${_fieldGroup('İsim', _input('nqa-single-name','Kullanıcı'))}
          ${_fieldGroup('Konu', _input('nqa-single-subject','Nexqual Mesajı'))}
          ${_fieldGroup('Mesaj', _textarea('nqa-single-body','Mesajınız...','' ,3))}
          ${_btn('Gönder →',"NQAdmin._sendSingle()",'primary lg')}
        </div>`)}

        <!-- Gönderim istatistikleri -->
        ${_card(`<div style="padding:18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">📊 Gönderim Geçmişi</div>
          <div id="nqa-email-history">${_loading()}</div>
        </div>`)}
      </div>
    </div>`;

  // E-posta gönderim geçmişini localStorage'dan yükle
  const hist = JSON.parse(localStorage.getItem('nq_email_history')||'[]');
  const histEl = document.getElementById('nqa-email-history');
  if(histEl) {
    histEl.innerHTML = hist.length ? hist.slice(0,10).map(h=>`
      <div style="padding:8px 0;border-bottom:1px solid var(--b1);font-size:12px">
        <div style="display:flex;justify-content:space-between;margin-bottom:2px">
          <span style="font-weight:600;color:var(--tx)">${esc(h.subject)}</span>
          <span style="color:${h.sent>0?'var(--ac)':'var(--ar)'}">✓${h.sent} ✗${h.failed}</span>
        </div>
        <div style="color:var(--t3)">${esc(h.segment)} · ${h.date}</div>
      </div>`).join('') : '<div style="color:var(--t3)">Gönderim geçmişi yok.</div>';
  }
}

function _fillEmailTpl(type) {
  const T = {
    maintenance:{s:'🔧 Bakım Bildirimi',b:'<h2 style="color:#00d4aa">Bakım Duyurusu</h2><p>Merhaba,</p><p>Nexqual planlı bakım nedeniyle geçici olarak hizmet veremeyecektir. Anlayışınız için teşekkürler.</p><p style="color:#8b96a3">— Nexqual Ekibi</p>'},
    welcome:{s:'🎉 Nexqual - Hos Geldiniz!',b:'<h2 style="color:#00d4aa">Merhaba! 🚀</h2><p>Nexqual platformuna katildiginiz için teşekkürler.</p><ul><li>Gerçek zamanlı piyasa verileri</li><li>AI destekli analiz</li><li>Topluluk forum & whale room</li><li>Fiyat alarmleri & portföy</li></ul><p>İyi işlemler!</p>'},
    feature:{s:'🚀 Nexqual - Yenilikler',b:'<h2 style="color:#00d4aa">Yeni Özellikler!</h2><ul><li>✅ Geliştirilmiş AI Analiz</li><li>✅ NQSignal 2.0</li><li>✅ Yeni Admin Paneli</li></ul>'},
    weekly:{s:'📊 Haftalık Nexqual Özeti',b:'<h2 style="color:#00d4aa">Bu Hafta Nexqual da</h2><p>Piyasalar hareketliydi. Güncel analizler ve sinyal akışı için giriş yapın.</p>'},
    alert:{s:'⚠️ Önemli Duyuru — Nexqual',b:'<h2 style="color:#ff4d6d">⚠️ Önemli Duyuru</h2><p>Dikkatinizi çekmek istediğimiz önemli bir güncelleme var:</p><p>[Duyuru içeriğini buraya yazın]</p>'},
  };
  const t = T[type]; if(!t) return;
  const s = document.getElementById('nqa-em-subject');
  const b = document.getElementById('nqa-em-body');
  if(s) s.value = t.s;
  if(b) b.value = t.b;
}

async function _sendBulk() {
  const d = db(); if(!d) return;
  const subject = (document.getElementById('nqa-em-subject')?.value||'').trim();
  const body    = (document.getElementById('nqa-em-body')?.value||'').trim();
  const segment = document.getElementById('nqa-em-segment')?.value||'all';
  if(!subject||!body){ toast('Konu ve içerik zorunlu','error'); return; }
  if(!confirm(`"${subject}" — ${segment} segmentine gönderilsin?`)) return;

  let q = d.from('profiles').select('name,email,created_at,last_seen');
  const now = Date.now();
  if(segment==='premium')    q = q.eq('is_premium',true);
  if(segment==='admins')     q = q.eq('is_admin',true);
  if(segment==='new7')       q = q.gte('created_at',new Date(now-7*864e5).toISOString());
  if(segment==='inactive30') {
    // last_seen kolonu varsa kullan, yoksa created_at ile tahmin et
    const thirtyDaysAgo = new Date(now-30*864e5).toISOString();
    q = q.or(`last_seen.is.null,last_seen.lte.${thirtyDaysAgo}`);
  }
  const {data:users} = await q;

  const stEl = document.getElementById('nqa-em-status');
  if(stEl){ stEl.style.display='block'; stEl.className='nqa-alert warn'; stEl.textContent=`Gönderiliyor: 0/${users?.length||0}...`; }

  let sent=0, failed=0;
  for(const u of (users||[])) {
    const ok = await _sendEmail(u.email, u.name, subject, body);
    if(ok) sent++; else failed++;
    if(stEl) stEl.textContent = `Gönderiliyor: ${sent+failed}/${users.length}...`;
    await new Promise(r=>setTimeout(r,120));
  }

  // Geçmişe kaydet
  const hist = JSON.parse(localStorage.getItem('nq_email_history')||'[]');
  hist.unshift({subject:subject.slice(0,50),segment,sent,failed,date:new Date().toLocaleString('tr')});
  localStorage.setItem('nq_email_history',JSON.stringify(hist.slice(0,20)));

  if(stEl){ stEl.className=sent>0?'nqa-alert ok':'nqa-alert error'; stEl.textContent=`✅ Gönderildi: ${sent} | ❌ Başarısız: ${failed}`; }
  _audit('send_bulk_email',`subject=${subject.slice(0,50)},sent=${sent},segment=${segment}`);
}

async function _sendSingle() {
  const email   = (document.getElementById('nqa-single-email')?.value||'').trim();
  const name    = (document.getElementById('nqa-single-name')?.value||'').trim()||'Kullanıcı';
  const subject = (document.getElementById('nqa-single-subject')?.value||'').trim();
  const body    = (document.getElementById('nqa-single-body')?.value||'').trim();
  if(!email||!subject||!body){ toast('Tüm alanları doldurun','error'); return; }
  const ok = await _sendEmail(email, name, subject, `<p style="line-height:1.7">${body.replace(/\n/g,'</p><p style="line-height:1.7">')}</p>`);
  toast(ok?`E-posta gönderildi ✓`:'Gönderim başarısız — Resend API hatası', ok?'success':'error');
  _audit('send_single_email',`to=${email}`);
}

async function _sendEmail(to, name, subject, html) {
  try {
    const fullHtml = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#060910;font-family:Sora,sans-serif">
      <div style="max-width:600px;margin:0 auto;padding:32px 16px">
        <div style="background:#0d1117;border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:32px">
          <div style="text-align:center;margin-bottom:24px">
            <span style="background:linear-gradient(135deg,#00d4aa,#0088ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:24px;font-weight:900">Nexqual</span>
          </div>
          <div style="color:#c9d1d9;font-size:14px;line-height:1.7">${html}</div>
          <hr style="border:none;border-top:1px solid rgba(255,255,255,.08);margin:24px 0"/>
          <p style="text-align:center;color:#555f6b;font-size:12px">© 2025 Nexqual · <a href="https://nexqual.com" style="color:#00d4aa">nexqual.com</a></p>
        </div>
      </div>
    </body></html>`;
    const r = await fetch('https://api.resend.com/emails',{
      method:'POST',
      headers:{'Authorization':`Bearer ${RESEND_KEY}`,'Content-Type':'application/json'},
      body:JSON.stringify({from:'Nexqual <noreply@nexqual.com>',to:[to],subject,html:fullHtml})
    });
    return r.ok;
  } catch(e){ return false; }
}


/* ════════════════════════════════════════════════════════════
   CHAT MODERASYONU — Trading Floor
════════════════════════════════════════════════════════════ */
async function _secChat(ct) {
  const d = db(); if(!d) return;
  ct.innerHTML = `
    ${_ph('💬 Chat Moderasyonu', 'Trading Floor mesajlarını yönet')}
    <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap;align-items:center">
      <div style="flex:1;min-width:200px;display:flex;align-items:center;gap:8px;background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:0 11px">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input id="nqa-chat-search" placeholder="Mesaj veya kullanıcı ara..." oninput="NQAdmin._filterChat(this.value)"
          style="background:none;border:none;padding:8px 0;font-size:13px;color:var(--tx);width:100%"/>
      </div>
      ${_btn('🗑 Tümünü Temizle',"NQAdmin._clearAllChat()",'danger lg')}
    </div>
    <div id="nqa-chat-table">${_loading()}</div>`;
  await _loadChatTable();
}

async function _loadChatTable(search='') {
  const d = db(); if(!d) return;
  let q = d.from('chat_messages').select('*').order('created_at',{ascending:false}).limit(200);
  if(search) q = q.or(`content.ilike.%${search}%,user_name.ilike.%${search}%`);
  const {data} = await safeQ(q);
  const rows = data||[];
  const el = document.getElementById('nqa-chat-table'); if(!el) return;

  el.innerHTML = `<div class="nqa-card">
    ${_tableHead([{l:'Kullanıcı',w:'140px'},{l:'Mesaj',w:'1fr'},{l:'Kanal',w:'90px'},{l:'Zaman',w:'100px'},{l:'Sil',w:'60px'}])}
    ${rows.map(m=>`
      <div class="nqa-table-row" id="nqa-cm-${m.id}" style="grid-template-columns:140px 1fr 90px 100px 60px">
        <div style="display:flex;align-items:center;gap:7px">
          <div style="width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,var(--ac),var(--ab));display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#060910;flex-shrink:0">${(m.user_name||'?').slice(0,2).toUpperCase()}</div>
          <span style="font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.user_name||'—')}</span>
        </div>
        <span style="font-size:13px;color:var(--t2)">${esc((m.content||'').slice(0,120))}</span>
        <span>${_badge(m.room||m.channel||'genel','grey')}</span>
        <span style="font-size:11px;color:var(--t3)">${ago(m.created_at)}</span>
        ${_btn('🗑',`NQAdmin._deleteChatMsg(${m.id},'nqa-cm-${m.id}')`,'danger')}
      </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Mesaj yok.</div>'}
  </div>`;
}

let _chatFilterTimer;
function _filterChat(q) { clearTimeout(_chatFilterTimer); _chatFilterTimer=setTimeout(()=>_loadChatTable(q),300); }

async function _deleteChatMsg(id, elId) {
  await db()?.from('chat_messages').delete().eq('id',id);
  document.getElementById(elId)?.remove();
  _audit('delete_chat_msg','',String(id));
  toast('Mesaj silindi','info');
}

async function _clearAllChat() {
  if(!confirm('Tüm chat mesajlarını sil?')) return;
  await db()?.from('chat_messages').delete().neq('id',0);
  _audit('clear_chat');
  toast('Chat temizlendi','info');
  _loadChatTable();
}

/* ════════════════════════════════════════════════════════════
   BİLDİRİM MERKEZİ — Kullanıcılara sistem bildirimi gönder
════════════════════════════════════════════════════════════ */
async function _secNotifications(ct) {
  const d = db(); if(!d) return;
  const {data:recent} = await safeQ(d.from('notifications').select('*').order('created_at',{ascending:false}).limit(50));

  ct.innerHTML = `
    ${_ph('🔔 Bildirim Merkezi', 'Kullanıcılara sistem bildirimi gönder')}
    <div class="nqa-grid-2">
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📢 Yeni Bildirim Gönder</div>
        ${_fieldGroup('Başlık', _input('nqa-notif-title','Bildirim başlığı...'))}
        ${_fieldGroup('Mesaj', _textarea('nqa-notif-body','Bildirim içeriği...','' ,3))}
        ${_fieldGroup('Tip', _select('nqa-notif-type',[
          {v:'info',l:'ℹ️ Bilgi'},
          {v:'success',l:'✅ Başarı'},
          {v:'warning',l:'⚠️ Uyarı'},
          {v:'error',l:'❌ Hata'},
        ],'info'))}
        ${_fieldGroup('Alıcı', _select('nqa-notif-target',[
          {v:'all',l:'Tüm Kullanıcılar'},
          {v:'premium',l:'Sadece Premium'},
          {v:'admins',l:'Sadece Adminler'},
        ],'all'))}
        ${_fieldGroup('URL (opsiyonel)', _input('nqa-notif-url','https://nexqual.com/...'))}
        ${_btn('📤 Bildirim Gönder',"NQAdmin._sendNotification()",'primary lg')}
        <div id="nqa-notif-status" style="margin-top:10px"></div>
      </div>`)}

      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">📋 Son Gönderilen Bildirimler</div>
        ${(recent||[]).slice(0,15).map(n=>`
          <div style="padding:9px 0;border-bottom:1px solid var(--b1);display:flex;align-items:flex-start;gap:8px">
            <span style="font-size:15px">${{info:'ℹ️',success:'✅',warning:'⚠️',error:'❌'}[n.type]||'🔔'}</span>
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(n.title||'—')}</div>
              <div style="font-size:11px;color:var(--t3)">${esc((n.message||n.body||'').slice(0,60))}</div>
            </div>
            <div style="font-size:10px;color:var(--t3);white-space:nowrap">${ago(n.created_at)}</div>
          </div>`).join('')||'<div style="color:var(--t3);font-size:13px">Bildirim yok</div>'}
      </div>`)}
    </div>`;
}

async function _sendNotification() {
  const d = db(); if(!d) return;
  const title  = document.getElementById('nqa-notif-title')?.value?.trim();
  const body   = document.getElementById('nqa-notif-body')?.value?.trim();
  const type   = document.getElementById('nqa-notif-type')?.value || 'info';
  const target = document.getElementById('nqa-notif-target')?.value || 'all';
  const url    = document.getElementById('nqa-notif-url')?.value?.trim();
  if(!title||!body) { toast('Başlık ve mesaj zorunlu','error'); return; }

  const stEl = document.getElementById('nqa-notif-status');

  // Hedef kullanıcıları bul
  let q = d.from('profiles').select('id');
  if(target==='premium') q = q.eq('is_premium',true);
  if(target==='admins')  q = q.eq('is_admin',true);
  const {data:users} = await q;

  if(stEl) { stEl.className='nqa-alert warn'; stEl.textContent=`Gönderiliyor: 0/${users?.length||0}...`; }

  // Her kullanıcıya bildirim ekle
  const notifs = (users||[]).map(u=>({
    user_id: u.id,
    title,
    message: body,
    type,
    url: url||null,
    read: false,
    created_at: new Date().toISOString(),
  }));

  // Batch insert (50'şer)
  let sent = 0;
  for(let i=0; i<notifs.length; i+=50) {
    const batch = notifs.slice(i,i+50);
    const {error} = await d.from('notifications').insert(batch);
    if(!error) sent += batch.length;
    if(stEl) stEl.textContent = `Gönderiliyor: ${sent}/${notifs.length}...`;
  }

  if(stEl) { stEl.className='nqa-alert ok'; stEl.textContent=`✅ ${sent} kullanıcıya bildirim gönderildi`; }
  _audit('send_notification',`title=${title},target=${target},count=${sent}`);
  toast(`${sent} bildirim gönderildi ✓`,'success');

  // Formu temizle
  ['nqa-notif-title','nqa-notif-body','nqa-notif-url'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
}


/* ════════════════════════════════════════════════════════════
   EARNINGS & HABER YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secEarnings(ct) {
  const d = db(); if(!d) return;

  // Manuel haberler / earnings kayıtları
  const {data:news}     = await safeQ(d.from('site_settings').select('value').eq('key','admin_news').maybeSingle(), {data:{value:'[]'}});
  const {data:featured} = await safeQ(d.from('site_settings').select('value').eq('key','featured_symbols').maybeSingle(), {data:{value:'AAPL,TSLA,NVDA,BTC'}});

  let newsItems = [];
  try { newsItems = JSON.parse(news?.value||'[]'); } catch(e){}
  const featuredSyms = (featured?.value||'').split(',').map(s=>s.trim()).filter(Boolean);

  ct.innerHTML = `
    ${_ph('📰 Earnings & Haber Yönetimi','Manuel haber ekle, öne çıkan semboller, earnings takvimi')}
    <div class="nqa-grid-2">

      <!-- Manuel haber ekle -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">➕ Manuel Haber / Duyuru Ekle</div>
        ${_fieldGroup('Başlık *', _input('nqa-news-title','Haber başlığı...'))}
        ${_fieldGroup('Özet', _textarea('nqa-news-summary','Kısa özet...','' ,2))}
        ${_fieldGroup('Kaynak URL', _input('nqa-news-url','https://...'))}
        ${_fieldGroup('Sembol (varsa)', _input('nqa-news-sym','AAPL'))}
        ${_fieldGroup('Kategori', _select('nqa-news-cat',[
          {v:'stocks',l:'Hisse'},
          {v:'crypto',l:'Kripto'},
          {v:'macro',l:'Makro'},
          {v:'earnings',l:'Earnings'},
          {v:'ipo',l:'IPO'},
          {v:'merger',l:'Birleşme/Satın Alma'},
        ],'stocks'))}
        ${_fieldGroup('Önem', _select('nqa-news-importance',[
          {v:'low',l:'Düşük'},
          {v:'medium',l:'Orta'},
          {v:'high',l:'Yüksek — Öne Çıkar'},
        ],'medium'))}
        ${_btn('➕ Haber Ekle',"NQAdmin._addNewsItem()",'primary lg')}
      </div>`)}

      <div>
        <!-- Öne çıkan semboller -->
        ${_card(`<div style="padding:16px 18px;margin-bottom:12px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">⭐ Öne Çıkan Semboller</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
            ${featuredSyms.map(s=>`
              <div style="background:rgba(0,212,170,.1);border:1px solid rgba(0,212,170,.25);border-radius:6px;padding:4px 10px;display:flex;align-items:center;gap:7px">
                <span style="font-weight:700;font-family:monospace;color:var(--ac)">${esc(s)}</span>
                <button onclick="NQAdmin._removeFeaturedSym('${esc(s)}')" style="background:none;border:none;color:var(--ar);cursor:pointer;font-size:13px;padding:0">×</button>
              </div>`).join('') || '<span style="color:var(--t3);font-size:13px">Sembol yok</span>'}
          </div>
          <div style="display:flex;gap:8px">
            ${_input('nqa-featured-sym','Sembol ekle (AAPL)')}
            ${_btn('Ekle',"NQAdmin._addFeaturedSym()",'primary')}
          </div>
        </div>`)}

        <!-- Mevcut haberler -->
        ${_card(`<div style="padding:16px 18px">
          <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">📋 Eklenen Haberler (${newsItems.length})</div>
          <div id="nqa-news-list" style="max-height:320px;overflow-y:auto">
            ${newsItems.length ? newsItems.slice(0,10).map((n,i)=>`
              <div style="padding:9px 0;border-bottom:1px solid var(--b1);display:flex;align-items:flex-start;gap:8px">
                <div style="flex:1;min-width:0">
                  <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
                    ${n.importance==='high'?'<span style="font-size:9px;background:rgba(255,77,109,.15);color:var(--ar);padding:1px 5px;border-radius:3px">YÜK SEK</span>':''}
                    ${n.sym?`<span style="font-size:10px;font-weight:700;color:var(--ac);font-family:monospace">${esc(n.sym)}</span>`:''}
                    <span style="font-size:9px;background:var(--c3);color:var(--t3);padding:1px 5px;border-radius:3px">${n.cat||'genel'}</span>
                  </div>
                  <div style="font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(n.title)}</div>
                  <div style="font-size:10.5px;color:var(--t3)">${n.date||'—'}</div>
                </div>
                <button onclick="NQAdmin._removeNewsItem(${i})" style="background:rgba(255,77,109,.1);border:1px solid rgba(255,77,109,.2);color:var(--ar);border-radius:5px;padding:3px 7px;font-size:11px;cursor:pointer;flex-shrink:0">🗑</button>
              </div>`).join('') : '<div style="color:var(--t3);font-size:13px">Henüz haber eklenmedi.</div>'}
          </div>
        </div>`)}
      </div>
    </div>`;
}

async function _addNewsItem() {
  const d = db(); if(!d) return;
  const title = document.getElementById('nqa-news-title')?.value?.trim();
  if(!title) { toast('Başlık zorunlu','error'); return; }

  const item = {
    title,
    summary: document.getElementById('nqa-news-summary')?.value?.trim()||'',
    url:     document.getElementById('nqa-news-url')?.value?.trim()||'',
    sym:     (document.getElementById('nqa-news-sym')?.value?.trim()||'').toUpperCase(),
    cat:     document.getElementById('nqa-news-cat')?.value||'stocks',
    importance: document.getElementById('nqa-news-importance')?.value||'medium',
    date:    new Date().toLocaleString('tr'),
  };

  const {data:existing} = await safeQ(d.from('site_settings').select('value').eq('key','admin_news').maybeSingle(), {data:{value:'[]'}});
  let items = []; try { items = JSON.parse(existing?.value||'[]'); } catch(e){}
  items.unshift(item);
  items = items.slice(0,50); // max 50 haber

  try {
    await d.from('site_settings').upsert({key:'admin_news', value:JSON.stringify(items), updated_at:new Date().toISOString()},{onConflict:'key'});
  } catch(e) {}

  _audit('add_news_item',`title=${title.slice(0,50)}`);
  toast('Haber eklendi ✓','success');
  ['nqa-news-title','nqa-news-summary','nqa-news-url','nqa-news-sym'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  _secEarnings(document.getElementById('nqa-content'));
}

async function _removeNewsItem(idx) {
  const d = db(); if(!d) return;
  const {data:existing} = await safeQ(d.from('site_settings').select('value').eq('key','admin_news').maybeSingle(), {data:{value:'[]'}});
  let items = []; try { items = JSON.parse(existing?.value||'[]'); } catch(e){}
  items.splice(idx, 1);
  try { await d.from('site_settings').upsert({key:'admin_news',value:JSON.stringify(items),updated_at:new Date().toISOString()},{onConflict:'key'}); } catch(e){}
  toast('Haber silindi','info');
  _secEarnings(document.getElementById('nqa-content'));
}

async function _addFeaturedSym() {
  const d = db(); if(!d) return;
  const sym = (document.getElementById('nqa-featured-sym')?.value||'').trim().toUpperCase();
  if(!sym) { toast('Sembol girin','error'); return; }
  const {data:existing} = await safeQ(d.from('site_settings').select('value').eq('key','featured_symbols').maybeSingle(), {data:{value:'AAPL,TSLA,NVDA,BTC'}});
  const syms = (existing?.value||'').split(',').map(s=>s.trim()).filter(Boolean);
  if(!syms.includes(sym)) syms.push(sym);
  try { await d.from('site_settings').upsert({key:'featured_symbols',value:syms.join(','),updated_at:new Date().toISOString()},{onConflict:'key'}); } catch(e){}
  toast(`${sym} eklendi ✓`,'success');
  document.getElementById('nqa-featured-sym').value='';
  _secEarnings(document.getElementById('nqa-content'));
}

async function _removeFeaturedSym(sym) {
  const d = db(); if(!d) return;
  const {data:existing} = await safeQ(d.from('site_settings').select('value').eq('key','featured_symbols').maybeSingle(), {data:{value:''}});
  const syms = (existing?.value||'').split(',').map(s=>s.trim()).filter(s=>s&&s!==sym);
  try { await d.from('site_settings').upsert({key:'featured_symbols',value:syms.join(','),updated_at:new Date().toISOString()},{onConflict:'key'}); } catch(e){}
  toast(`${sym} kaldırıldı`,'info');
  _secEarnings(document.getElementById('nqa-content'));
}

/* ════════════════════════════════════════════════════════════
   ANKET YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secPolls(ct) {
  const d = db(); if(!d) return;
  const {data:polls} = await safeQ(d.from('poll_votes').select('poll_id,option').order('poll_id'));

  // Poll oylarını grupla
  const grouped = {};
  (polls||[]).forEach(v=>{
    if(!grouped[v.poll_id]) grouped[v.poll_id]={total:0,options:{}};
    grouped[v.poll_id].total++;
    grouped[v.poll_id].options[v.option]=(grouped[v.poll_id].options[v.option]||0)+1;
  });

  ct.innerHTML = `
    ${_ph('📊 Anket Yönetimi','Poll oyları ve istatistikleri')}
    <div class="nqa-grid-2" style="margin-bottom:16px">
      ${_stat('📊','Toplam Anket',Object.keys(grouped).length,'','')}
      ${_stat('🗳','Toplam Oy',(polls||[]).length,'','var(--ab)')}
    </div>
    ${Object.keys(grouped).length ? Object.entries(grouped).map(([pollId,data])=>`
      ${_card(`<div style="padding:14px 16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <div style="font-size:13px;font-weight:700">Poll #${esc(pollId)}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:11px;color:var(--t3)">${data.total} oy</span>
            ${_btn('🗑 Oyları Sil',`NQAdmin._clearPollVotes('${esc(pollId)}')`,'danger')}
          </div>
        </div>
        ${Object.entries(data.options).sort((a,b)=>b[1]-a[1]).map(([opt,n])=>{
          const pct = Math.round(n/data.total*100);
          return `<div style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
              <span style="color:var(--t2)">${esc(String(opt))}</span>
              <span style="font-weight:700;color:var(--ac)">${n} (${pct}%)</span>
            </div>
            ${_progress(pct)}
          </div>`;
        }).join('')}
      </div>`)}
    `).join('') : `<div class="nqa-alert info">Henüz oy kullanılmamış.</div>`}`;
}

async function _clearPollVotes(pollId) {
  if(!confirm(`Poll #${pollId} oylarını sil?`)) return;
  await db()?.from('poll_votes').delete().eq('poll_id',pollId);
  _audit('clear_poll_votes',`poll_id=${pollId}`);
  toast('Oylar silindi','info');
  _secPolls(document.getElementById('nqa-content'));
}


/* ════════════════════════════════════════════════════════════
   TAHMİN YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secPredictions(ct) {
  const d = db(); if(!d) return;
  const {data} = await safeQ(d.from('predictions').select('*,profiles(name)').order('created_at',{ascending:false}).limit(100));
  const rows = data||[];

  const open     = rows.filter(p=>p.status==='open'||!p.status).length;
  const correct  = rows.filter(p=>p.status==='correct').length;
  const wrong    = rows.filter(p=>p.status==='wrong').length;
  const accuracy = (correct+wrong)>0 ? Math.round(correct/(correct+wrong)*100) : 0;

  ct.innerHTML = `
    ${_ph('🎯 Tahmin Yönetimi','Kullanıcı tahminleri, doğruluk oranları')}
    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('🎯','Toplam Tahmin', rows.length,'')}
      ${_stat('⏳','Açık', open, 'sonuç bekleniyor','var(--ay)')}
      ${_stat('✅','Doğru', correct, '','var(--ac)')}
      ${_stat('📊','Doğruluk', accuracy+'%', correct+' / '+(correct+wrong),'var(--ab)')}
    </div>
    ${_card(`
      ${_tableHead([{l:'Kullanıcı',w:'130px'},{l:'Sembol',w:'70px'},{l:'Tahmin',w:'90px'},{l:'Hedef',w:'80px'},{l:'Bitiş',w:'100px'},{l:'Durum',w:'100px'},{l:'Sonuç Gir',w:'130px'}])}
      ${rows.map(p=>`
        <div class="nqa-table-row" style="grid-template-columns:130px 70px 90px 80px 100px 100px 130px">
          <span style="font-size:12px;color:var(--t2)">${esc(p.profiles?.name||'—')}</span>
          <span style="font-weight:700;font-family:monospace;color:var(--ac)">${esc(p.symbol||p.ticker||'—')}</span>
          <span style="font-size:11px;font-weight:700;color:${(p.direction||p.prediction||'').toLowerCase().includes('bull')||p.direction==='up'?'var(--ac)':'var(--ar)'}">
            ${esc(p.direction||p.prediction||'—')}
          </span>
          <span style="font-size:12px;font-family:monospace">${p.target_price?'$'+p.target_price:'—'}</span>
          <span style="font-size:11px;color:var(--t3)">${fmtDate(p.end_date||p.expires_at)}</span>
          <span>${p.status==='correct'?_badge('Doğru','green'):p.status==='wrong'?_badge('Yanlış','red'):_badge('Açık','yellow')}</span>
          <div style="display:flex;gap:4px">
            ${p.status==='open'||!p.status ? `
              ${_btn('✅',`NQAdmin._resolvePrediction('${p.id}','correct')`,'primary')}
              ${_btn('❌',`NQAdmin._resolvePrediction('${p.id}','wrong')`,'danger')}
            ` : _btn('↩️ Sıfırla',`NQAdmin._resolvePrediction('${p.id}','open')`,'yellow')}
            ${_btn('🗑',`NQAdmin._deletePrediction('${p.id}')`,'danger')}
          </div>
        </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Tahmin yok.</div>'}
    `)}`;
}

async function _resolvePrediction(id, status) {
  await db()?.from('predictions').update({status}).eq('id',id);
  _audit('resolve_prediction',`status=${status}`,id);
  toast(status==='correct'?'✅ Doğru işaretlendi':status==='wrong'?'❌ Yanlış işaretlendi':'↩️ Sıfırlandı','info');
  _secPredictions(document.getElementById('nqa-content'));
}

async function _deletePrediction(id) {
  if(!confirm('Tahmini sil?')) return;
  await db()?.from('predictions').delete().eq('id',id);
  _audit('delete_prediction','',id);
  toast('Silindi','info');
  _secPredictions(document.getElementById('nqa-content'));
}

/* ════════════════════════════════════════════════════════════
   MESAJ MODERASYONu (DM)
════════════════════════════════════════════════════════════ */
async function _secMessages(ct) {
  const d = db(); if(!d) return;
  const {data} = await safeQ(d.from('messages').select('*,profiles!sender_id(name)').order('created_at',{ascending:false}).limit(200));
  const rows = data||[];

  ct.innerHTML = `
    ${_ph('✉️ Mesaj Moderasyonu','Kullanıcılar arasi DM moderasyonu')}
    <div class="nqa-alert warn" style="margin-bottom:14px">
      ⚠️ Kullanıcı gizliliğini gözetin. DM'lere ancak şikayet durumunda bakın.
    </div>
    <div style="display:flex;gap:10px;margin-bottom:14px;align-items:center">
      <div style="flex:1;display:flex;align-items:center;gap:8px;background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:0 11px">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input placeholder="Gönderen veya içerik ara..." oninput="NQAdmin._filterMessages(this.value)"
          style="background:none;border:none;padding:8px 0;font-size:13px;color:var(--tx);width:100%"/>
      </div>
    </div>
    <div id="nqa-msg-table">
      ${_card(`
        ${_tableHead([{l:'Gönderen',w:'130px'},{l:'İçerik',w:'1fr'},{l:'Zaman',w:'100px'},{l:'Sil',w:'60px'}])}
        ${rows.map(m=>`
          <div class="nqa-table-row" id="nqa-msg-${m.id}" style="grid-template-columns:130px 1fr 100px 60px">
            <span style="font-size:12px;font-weight:600;color:var(--t2)">${esc(m.profiles?.name||m.sender_id?.slice(0,10)||'—')}</span>
            <span style="font-size:13px;color:var(--t2)">${esc((m.content||'').slice(0,100))}</span>
            <span style="font-size:11px;color:var(--t3)">${ago(m.created_at)}</span>
            ${_btn('🗑',`NQAdmin._deleteMessage(${m.id},'nqa-msg-${m.id}')`,'danger')}
          </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Mesaj yok.</div>'}
      `)}
    </div>`;
}

async function _deleteMessage(id, elId) {
  await db()?.from('messages').delete().eq('id',id);
  document.getElementById(elId)?.remove();
  _audit('delete_message','',String(id));
  toast('Mesaj silindi','info');
}

function _filterMessages(q) {
  // Client-side filter
  document.querySelectorAll('#nqa-msg-table .nqa-table-row').forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(q.toLowerCase()) ? '' : 'none';
  });
}


/* ════════════════════════════════════════════════════════════
   ARAMA ANALİZİ
════════════════════════════════════════════════════════════ */
async function _secSearchAnalytics(ct) {
  const d = db(); if(!d) return;

  // Alarm ve portföy sembollerinden arama trendi çıkar
  const [alarms, port, posts, sigs] = await Promise.all([
    d.from('alarms').select('sym,created_at').order('created_at',{ascending:false}).limit(1000),
    d.from('portfolio').select('sym').limit(1000),
    d.from('posts').select('title,cat,created_at,likes').order('created_at',{ascending:false}).limit(500),
    safeQ(d.from('signals').select('ticker,created_at').order('created_at',{ascending:false}).limit(200)),
  ]);

  // Sembol frekansları
  const symFreq = {};
  (alarms.data||[]).forEach(a=>{ symFreq[a.sym]=(symFreq[a.sym]||0)+3; }); // alarm = 3 puan
  (port.data||[]).forEach(p=>{ symFreq[p.sym]=(symFreq[p.sym]||0)+2; });   // portföy = 2 puan
  (sigs.data||[]).forEach(s=>{ symFreq[s.ticker]=(symFreq[s.ticker]||0)+5; }); // sinyal = 5 puan
  const topSyms = Object.entries(symFreq).sort((a,b)=>b[1]-a[1]).slice(0,20);

  // Son 7 günde en popüler semboller
  const now = Date.now(), WEEK=7*864e5;
  const recentSymFreq = {};
  (alarms.data||[]).filter(a=>now-new Date(a.created_at)<WEEK).forEach(a=>{
    recentSymFreq[a.sym]=(recentSymFreq[a.sym]||0)+1;
  });
  const trendingSyms = Object.entries(recentSymFreq).sort((a,b)=>b[1]-a[1]).slice(0,10);

  // En çok beğenilen gönderiler
  const topPosts = [...(posts.data||[])].sort((a,b)=>(b.likes||0)-(a.likes||0)).slice(0,8);

  // Kategori trendi son 7 gün
  const recentCats = {};
  (posts.data||[]).filter(p=>now-new Date(p.created_at)<WEEK).forEach(p=>{
    const c=p.cat||'general'; recentCats[c]=(recentCats[c]||0)+1;
  });

  ct.innerHTML = `
    ${_ph('🔍 Arama & İçerik Analizi','En çok ilgi gören semboller, trendler, popüler içerik')}

    <div class="nqa-grid-2" style="margin-bottom:18px">
      <!-- Top semboller (skor bazlı) -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">
          🔥 En Popüler Semboller <span style="font-size:10px;color:var(--t3);font-weight:400">(alarm+portföy+sinyal skoru)</span>
        </div>
        ${topSyms.slice(0,12).map(([sym,score],i)=>`
          <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--b1)">
            <span style="font-size:11px;color:var(--t3);min-width:22px;text-align:right">${i+1}</span>
            <span style="font-weight:700;font-family:monospace;color:var(--ac);min-width:60px">${sym}</span>
            <div style="flex:1">${_progress(Math.round(score/topSyms[0][1]*100))}</div>
            <span style="font-size:12px;font-weight:600;color:var(--t2);min-width:30px;text-align:right">${score}</span>
          </div>`).join('')||'<div style="color:var(--t3)">Veri yok</div>'}
      </div>`)}

      <!-- Bu hafta trend -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">
          📈 Bu Hafta Trend <span style="font-size:10px;color:var(--t3);font-weight:400">(son 7 gün alarm)</span>
        </div>
        ${trendingSyms.length ? trendingSyms.map(([sym,n],i)=>`
          <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--b1)">
            <span style="font-size:11px;color:var(--t3);min-width:22px;text-align:right">${i+1}</span>
            <span style="font-weight:700;font-family:monospace;color:${i<3?'var(--ay)':'var(--ac)'};min-width:60px">${sym}</span>
            <div style="flex:1">${_progress(Math.round(n/trendingSyms[0][1]*100), i<3?'var(--ay)':'var(--ac)')}</div>
            <span style="font-size:12px;font-weight:600;color:var(--t2)">${n} alarm</span>
          </div>`).join('') : '<div style="color:var(--t3)">Bu hafta veri yok</div>'}

        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--b1)">
          <div style="font-size:12px;font-weight:600;color:var(--t3);margin-bottom:8px">Kategori Trendi (7 gün)</div>
          ${Object.entries(recentCats).sort((a,b)=>b[1]-a[1]).map(([cat,n])=>{
            const colors={stocks:'var(--ab)',crypto:'var(--ay)',macro:'var(--ap)',general:'var(--t2)'};
            const total = Object.values(recentCats).reduce((s,v)=>s+v,0)||1;
            return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
              <span style="font-size:11px;color:${colors[cat]||'var(--t2)'};min-width:55px;text-transform:capitalize">${cat}</span>
              <div style="flex:1">${_progress(Math.round(n/total*100), colors[cat]||'var(--t2)')}</div>
              <span style="font-size:11px;color:var(--t3)">${n}</span>
            </div>`;
          }).join('')}
        </div>
      </div>`)}
    </div>

    <!-- En popüler gönderiler -->
    ${_card(`<div style="padding:16px 18px">
      <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">❤️ En Çok Beğenilen Gönderiler</div>
      ${_tableHead([{l:'#',w:'36px'},{l:'Başlık',w:'1fr'},{l:'Kategori',w:'90px'},{l:'Beğeni',w:'70px'},{l:'Tarih',w:'110px'}])}
      ${topPosts.map((p,i)=>`
        <div class="nqa-table-row" style="grid-template-columns:36px 1fr 90px 70px 110px">
          <span style="font-size:12px;font-weight:700;color:${i<3?'var(--ay)':'var(--t3)'}">${i+1}</span>
          <span style="font-size:13px">${esc((p.title||'').slice(0,70))}</span>
          <span>${_badge(p.cat||'genel','grey')}</span>
          <span style="font-weight:700;color:var(--ar)">❤ ${p.likes||0}</span>
          <span style="font-size:11px;color:var(--t3)">${fmtDate(p.created_at)}</span>
        </div>`).join('')||'<div style="padding:20px;text-align:center;color:var(--t3)">Gönderi yok</div>'}
    </div>`)}
  `;
}

/* ════════════════════════════════════════════════════════════
   CANLI GRAFİK — Gerçek zamanlı metrikler
════════════════════════════════════════════════════════════ */
let _liveChartData = { labels:[], users:[], posts:[], alarms:[] };
let _liveChartInterval = null;

async function _secLiveChart(ct) {
  ct.innerHTML = `
    ${_ph('📡 Canlı Metrikler', 'Gerçek zamanlı veri — 10 saniyede bir güncellenir')}

    <!-- Büyük sayaçlar -->
    <div class="nqa-grid-4" style="margin-bottom:18px" id="nqa-live-counters">
      ${_loading()}
    </div>

    <!-- Canlı aktivite akışı + Grafik -->
    <div class="nqa-grid-2" style="margin-bottom:18px">
      ${_card(`<div style="padding:16px 18px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
          <span class="nqa-live-dot"></span>
          <span style="font-size:13px;font-weight:600;color:var(--t2)">Canlı Aktivite Akışı</span>
          <span id="nqa-live-time" style="font-size:11px;color:var(--t3);margin-left:auto"></span>
        </div>
        <div id="nqa-live-feed" style="max-height:340px;overflow-y:auto">${_loading()}</div>
      </div>`)}

      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📊 Son 60 Saniye — Aktif Sorgular</div>
        <div id="nqa-live-sparkline" style="height:120px;display:flex;align-items:flex-end;gap:3px"></div>
        <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--t3);margin-top:6px">
          <span>60s önce</span><span>Şimdi</span>
        </div>
        <div id="nqa-live-api-status" style="margin-top:14px"></div>
      </div>`)}
    </div>

    <!-- API sağlık grid -->
    <div class="nqa-grid-4" id="nqa-live-api-grid">${_loading()}</div>
  `;

  // İlk yükleme
  await _updateLiveChart();

  // 10 saniyelik interval
  clearInterval(_liveChartInterval);
  _liveChartInterval = setInterval(async ()=>{
    if(!document.getElementById('nqa-content') || _sec !== 'livechart') {
      clearInterval(_liveChartInterval); return;
    }
    await _updateLiveChart();
  }, 10000);
}

let _sparklineHistory = new Array(20).fill(0);

async function _updateLiveChart() {
  const d = db(); if(!d) return;
  const now = Date.now();

  // Paralel sorgular
  const t0 = Date.now();
  const [users, posts, alarms, recentPosts, recentUsers, recentAlarms] = await Promise.all([
    d.from('profiles').select('id',{count:'exact',head:true}),
    d.from('posts').select('id',{count:'exact',head:true}),
    d.from('alarms').select('id',{count:'exact',head:true}),
    d.from('posts').select('title,user_name,created_at').order('created_at',{ascending:false}).limit(8),
    d.from('profiles').select('name,email,created_at').order('created_at',{ascending:false}).limit(5),
    d.from('alarms').select('sym,direction,target,created_at').order('created_at',{ascending:false}).limit(5),
  ]);
  const ping = Date.now()-t0;

  // Sparkline güncelle
  _sparklineHistory.push(ping);
  if(_sparklineHistory.length > 20) _sparklineHistory.shift();
  const maxPing = Math.max(..._sparklineHistory, 1);

  // Büyük sayaçlar
  const counters = document.getElementById('nqa-live-counters');
  if(counters) counters.innerHTML = [
    {icon:'👥', label:'Kullanıcı', val:fmtNum(users.count||0), color:'var(--ac)'},
    {icon:'💬', label:'Gönderi',   val:fmtNum(posts.count||0), color:'var(--ab)'},
    {icon:'🔔', label:'Alarm',     val:fmtNum(alarms.count||0), color:'var(--ay)'},
    {icon:'⚡', label:'DB Ping',   val:ping+'ms', color:ping<300?'var(--ac)':ping<700?'var(--ay)':'var(--ar)'},
  ].map(s=>`
    <div class="nqa-card nqa-stat nqa-fade">
      <div class="lbl">${s.icon} ${s.label}</div>
      <div class="val" style="color:${s.color}">${s.val}</div>
    </div>`).join('');

  // Canlı feed
  const feed = document.getElementById('nqa-live-feed');
  if(feed) {
    const events = [
      ...(recentPosts.data||[]).map(p=>({t:p.created_at, icon:'💬', text:`<strong>${esc(p.user_name||'?')}</strong> gönderi yazdı: ${esc((p.title||'').slice(0,50))}`})),
      ...(recentUsers.data||[]).map(u=>({t:u.created_at, icon:'🆕', text:`Yeni kayıt: <strong>${esc(u.name||'?')}</strong>`})),
      ...(recentAlarms.data||[]).map(a=>({t:a.created_at, icon:'🔔', text:`Alarm kuruldu: <strong>${esc(a.sym)}</strong> ${a.direction==='above'?'↑':'↓'} $${a.target}`})),
    ].sort((a,b)=>new Date(b.t)-new Date(a.t)).slice(0,15);

    feed.innerHTML = events.map(e=>`
      <div style="display:flex;align-items:flex-start;gap:9px;padding:8px 0;border-bottom:1px solid var(--b1)">
        <span style="font-size:15px;flex-shrink:0">${e.icon}</span>
        <div style="flex:1;min-width:0">
          <div style="font-size:12.5px;line-height:1.4">${e.text}</div>
          <div style="font-size:10px;color:var(--t3);margin-top:2px">${ago(e.t)}</div>
        </div>
      </div>`).join('') || '<div style="color:var(--t3);padding:20px;text-align:center">Henüz aktivite yok</div>';
  }

  // Sparkline grafik
  const spark = document.getElementById('nqa-live-sparkline');
  if(spark) {
    spark.innerHTML = _sparklineHistory.map((v,i)=>{
      const h = Math.max(4, Math.round((v/maxPing)*116));
      const isLatest = i===_sparklineHistory.length-1;
      const color = v<300?'var(--ac)':v<700?'var(--ay)':'var(--ar)';
      return `<div style="flex:1;cursor:default" title="${v}ms">
        <div style="width:100%;background:${isLatest?color:'rgba(255,255,255,.15)'};border-radius:2px 2px 0 0;height:${h}px;min-height:4px;transition:height .3s"></div>
      </div>`;
    }).join('');
  }

  // API status summary
  const apiStatus = document.getElementById('nqa-live-api-status');
  if(apiStatus) {
    const statusColor = ping<300?'var(--ac)':ping<700?'var(--ay)':'var(--ar)';
    apiStatus.innerHTML = `
      <div style="font-size:12px;color:var(--t3)">
        Son güncelleme: <strong style="color:var(--tx)">${new Date().toLocaleTimeString('tr')}</strong>
        · Sorgu süresi: <strong style="color:${statusColor}">${ping}ms</strong>
        · Sonraki güncelleme: <strong style="color:var(--t2)">10s</strong>
      </div>`;
  }

  // API grid (hızlı ping)
  const apiGrid = document.getElementById('nqa-live-api-grid');
  if(apiGrid) {
    const apis = [
      {name:'Supabase',  fn:async()=>{ const s=Date.now(); await d.from('profiles').select('id',{head:true,count:'exact'}); return Date.now()-s; }},
      {name:'Finnhub',   fn:async()=>{ const s=Date.now(); const r=await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${FINNHUB_KEY}`,{signal:AbortSignal.timeout(4000)}); if(!r.ok)throw new Error(); return Date.now()-s; }},
      {name:'Groq AI',   fn:async()=>{ const s=Date.now(); const r=await fetch('https://api.groq.com/openai/v1/models',{headers:{Authorization:`Bearer ${GROQ_KEY}`},signal:AbortSignal.timeout(4000)}); if(!r.ok)throw new Error(); return Date.now()-s; }},
      {name:'Binance',   fn:async()=>{ const s=Date.now(); const r=await fetch('https://api.binance.com/api/v3/ping',{signal:AbortSignal.timeout(4000)}); if(!r.ok)throw new Error(); return Date.now()-s; }},
    ];
    const results = await Promise.allSettled(apis.map(a=>a.fn()));
    apiGrid.innerHTML = apis.map((a,i)=>{
      const r=results[i], ok=r.status==='fulfilled', ms=ok?r.value:null;
      const color=!ok?'var(--ar)':ms<300?'var(--ac)':ms<700?'var(--ay)':'var(--ar)';
      return `<div class="nqa-card nqa-stat">
        <div class="lbl">${ok?'🟢':'🔴'} ${a.name}</div>
        <div class="val" style="color:${color};font-size:20px">${ok?ms+'ms':'HATA'}</div>
        <div class="sub">${ok?ms<300?'Hızlı':ms<700?'Normal':'Yavaş':'Bağlanamıyor'}</div>
      </div>`;
    }).join('');
  }

  // Zaman göstergesi
  const timeEl = document.getElementById('nqa-live-time');
  if(timeEl) timeEl.textContent = new Date().toLocaleTimeString('tr');
}


/* ════════════════════════════════════════════════════════════
   YORUM MODERASYONu
════════════════════════════════════════════════════════════ */
async function _secComments(ct) {
  const d = db(); if(!d) return;
  const {data} = await safeQ(
    d.from('comments').select('*,profiles(name)').order('created_at',{ascending:false}).limit(200)
  );
  const rows = data||[];
  const reported = rows.filter(c=>c.reported).length;

  ct.innerHTML = `
    ${_ph('💭 Yorum Moderasyonu','Forum gönderilerindeki yorumları yönet')}
    <div class="nqa-grid-4" style="margin-bottom:16px">
      ${_stat('💭','Toplam Yorum', fmtNum(rows.length),'')}
      ${_stat('⚠️','Şikayet Edilen', reported, '','var(--ar)')}
    </div>
    <div style="display:flex;gap:10px;margin-bottom:14px;align-items:center">
      <div style="flex:1;display:flex;align-items:center;gap:8px;background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:0 11px">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input id="nqa-comment-search" placeholder="Yorum veya kullanıcı ara..." oninput="NQAdmin._filterComments(this.value)"
          style="background:none;border:none;padding:8px 0;font-size:13px;color:var(--tx);width:100%"/>
      </div>
      <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px;color:var(--t2);white-space:nowrap">
        <input type="checkbox" id="nqa-comment-reported" onchange="NQAdmin._filterComments(document.getElementById('nqa-comment-search').value)" style="accent-color:var(--ar)">
        Sadece şikayet edilenler
      </label>
    </div>
    ${_card(`
      ${_tableHead([{l:'Kullanıcı',w:'130px'},{l:'Yorum',w:'1fr'},{l:'Gönderi',w:'120px'},{l:'Tarih',w:'100px'},{l:'Aksiyonlar',w:'100px'}])}
      <div id="nqa-comments-rows">
        ${rows.map(c=>`
          <div class="nqa-table-row" id="nqa-c-${c.id}" style="grid-template-columns:130px 1fr 120px 100px 100px;${c.reported?'background:rgba(255,77,109,.04)':''}">
            <div style="display:flex;align-items:center;gap:7px">
              ${c.reported?'<span style="font-size:10px;color:var(--ar)">⚠️</span>':''}
              <span style="font-size:12px;font-weight:600;color:var(--t2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.profiles?.name||c.user_name||'—')}</span>
            </div>
            <span style="font-size:12.5px">${esc((c.content||c.body||'').slice(0,90))}</span>
            <span style="font-size:11px;color:var(--t3)">${c.post_id?'Post #'+c.post_id:'—'}</span>
            <span style="font-size:11px;color:var(--t3)">${ago(c.created_at)}</span>
            <div style="display:flex;gap:4px">
              ${_btn('🗑',`NQAdmin._deleteComment(${c.id},'nqa-c-${c.id}')`,'danger')}
            </div>
          </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Yorum yok.</div>'}
      </div>
    `)}`;
}

function _filterComments(q) {
  const onlyReported = document.getElementById('nqa-comment-reported')?.checked;
  document.querySelectorAll('#nqa-comments-rows .nqa-table-row').forEach(row => {
    const text = row.textContent.toLowerCase();
    const matchSearch = !q || text.includes(q.toLowerCase());
    const matchReported = !onlyReported || row.style.background.includes('77,109');
    row.style.display = matchSearch && matchReported ? '' : 'none';
  });
}

/* ════════════════════════════════════════════════════════════
   BİLDİRİM GÖNDER (notifs)
════════════════════════════════════════════════════════════ */
async function _secNotifs(ct) {
  // _secNotifications ile aynı — yönlendir
  return _secNotifications(ct);
}

/* ════════════════════════════════════════════════════════════
   19. KULLANICI RAPORLARI
════════════════════════════════════════════════════════════ */
async function _secReports(ct){
  const d=db(); if(!d) return;
  const {data}=await safeQ(d.from('reports').select('*,profiles(name)').order('created_at',{ascending:false}).limit(100));
  const rows=data||[];
  _setBadge('reports',rows.length);
  ct.innerHTML=`
    ${_ph('⚑ Kullanıcı Raporları',`${rows.length} bekleyen rapor`)}
    <div style="margin-bottom:12px">${_btn('🗑 Tümünü Kapat',"NQAdmin._clearReports()",'danger lg')}</div>
    ${rows.length?_card(`
      ${_tableHead([{l:'Tür',w:'80px'},{l:'Bildiren',w:'130px'},{l:'Sebep',w:'140px'},{l:'Detay',w:'1fr'},{l:'Tarih',w:'100px'},{l:'Aksiyon',w:'70px'}])}
      ${rows.map(r=>`
        <div class="nqa-table-row" style="grid-template-columns:80px 130px 140px 1fr 100px 70px">
          <span>${_badge(r.type||'?','red')}</span>
          <span style="font-size:12px;color:var(--t2)">${esc(r.profiles?.name||r.reporter_id?.slice(0,10)||'—')}</span>
          <span style="font-size:12px;color:var(--ay)">${esc(r.reason||'—')}</span>
          <span style="font-size:12px;color:var(--t3)">${esc((r.details||'').slice(0,80))}</span>
          <span style="font-size:11px;color:var(--t3)">${fmtDate(r.created_at)}</span>
          ${_btn('✓ Kapat',`NQAdmin._closeReport(${r.id})`,'primary')}
        </div>`).join('')}
    `) : `<div class="nqa-card" style="padding:48px;text-align:center;color:var(--t3)"><div style="font-size:36px;margin-bottom:12px">✅</div><div>Bekleyen rapor yok. Topluluk iyi davranıyor!</div></div>`}`;
}

async function _closeReport(id){await db()?.from('reports').delete().eq('id',id);_audit('close_report','',String(id));toast('Rapor kapatıldı','info');_secReports(document.getElementById('nqa-content'));}
async function _clearReports(){if(!confirm('Tüm raporları kapat?'))return;try{await db()?.from('reports').delete().neq('id',0);}catch(e){}_audit('clear_all_reports');_setBadge('reports',0);toast('Tümü kapatıldı','info');_secReports(document.getElementById('nqa-content'));}

/* ════════════════════════════════════════════════════════════
   20. GÜVENLİK & WAF
════════════════════════════════════════════════════════════ */
/* ════════════════════════════════════════════════════════════
   GELİŞMİŞ GÜVENLİK & TEHDIT TESPİTİ
════════════════════════════════════════════════════════════ */
async function _secSecurity(ct) {
  const d = db(); if(!d) return;

  const [blacklistRow, settings, auditRows, users, posts] = await Promise.all([
    safeQ(d.from('site_settings').select('value').eq('key','ip_blacklist').maybeSingle(), {data:{value:'[]'}}),
    safeQ(d.from('site_settings').select('key,value')),
    safeQ(d.from('audit_logs').select('*').order('ts',{ascending:false}).limit(200)),
    d.from('profiles').select('id,name,email,suspended,created_at'),
    d.from('posts').select('user_id,created_at').order('created_at',{ascending:false}).limit(500),
  ]);

  const ips = JSON.parse(blacklistRow.data?.value||'[]');
  const SS = {}; (settings.data||[]).forEach(r=>SS[r.key]=r.value);
  const logs = auditRows.data||[];

  // Şüpheli aktivite tespiti: son 1 saatte 10+ gönderi atan kullanıcılar
  const now = Date.now();
  const postsByUser = {};
  (posts.data||[]).filter(p=>now-new Date(p.created_at)<3600000).forEach(p=>{
    postsByUser[p.user_id]=(postsByUser[p.user_id]||0)+1;
  });
  const spamSuspects = Object.entries(postsByUser).filter(([,n])=>n>=5)
    .map(([uid,n])=>({uid,n,user:(users.data||[]).find(u=>u.id===uid)}));

  // Yeni kayıtlar (son 1 saat) - olası bot kayıt tespiti
  const newRecentUsers = (users.data||[]).filter(u=>now-new Date(u.created_at)<3600000);

  ct.innerHTML = `
    ${_ph('🛡 Güvenlik & WAF','IP kara liste, tehdit tespiti, erişim kontrolü')}

    <!-- Tehdit özeti -->
    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('🚫','IP Kara Listesi', ips.length, 'engellenen IP','var(--ar)')}
      ${_stat('⚠️','Spam Şüphelisi', spamSuspects.length, 'son 1 saatte 5+ gönderi', spamSuspects.length>0?'var(--ar)':'var(--ac)')}
      ${_stat('🆕','Son 1s Kayıt', newRecentUsers.length, 'yeni kullanıcı', newRecentUsers.length>10?'var(--ar)':'var(--ac)')}
      ${_stat('🔒','Kara Liste Aktif', ips.length>0?'Evet':'Hayır','',ips.length>0?'var(--ac)':'var(--t3)')}
    </div>

    ${spamSuspects.length>0?`
    <div class="nqa-alert warn" style="margin-bottom:14px">
      ⚠️ ${spamSuspects.length} kullanıcı son 1 saatte yoğun gönderi atıyor. Spam olabilir.
    </div>
    ${_card(`
      <div style="padding:14px 16px">
        <div style="font-size:13px;font-weight:600;color:var(--ay);margin-bottom:10px">⚠️ Spam Şüphelileri</div>
        ${spamSuspects.map(s=>`
          <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--b1)">
            <div style="flex:1">
              <div style="font-size:13px;font-weight:600">${esc(s.user?.name||s.uid.slice(0,12))}</div>
              <div style="font-size:11px;color:var(--t3)">${esc(s.user?.email||'—')}</div>
            </div>
            <span class="nqa-badge yellow">${s.n} gönderi/saat</span>
            ${_btn('🚫 Askıya Al',`NQAdmin._toggleSuspend('${s.uid}',true)`,'danger')}
            ${_btn('👁 Detay',`NQAdmin._openUserDetail('${s.uid}')`,'blue')}
          </div>`).join('')}
      </div>
    `)}`:'' }

    <div class="nqa-grid-2" style="margin-bottom:14px">
      <!-- IP Kara Listesi -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">🚫 IP Kara Listesi (${ips.length})</div>
        <div style="display:flex;gap:8px;margin-bottom:12px">
          <input id="nqa-sec-ip" placeholder="192.168.1.1 veya 10.0.0.0/24"
            style="flex:1;background:var(--c2);border:1px solid var(--b1);border-radius:7px;padding:8px 10px;font-size:13px;color:var(--tx);outline:none"/>
          ${_btn('+ Ekle',"NQAdmin._addBlacklist()",'danger lg')}
        </div>
        <div style="max-height:240px;overflow-y:auto">
          ${ips.length?ips.map(ip=>`
            <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--b1)">
              <span style="font-family:monospace;font-size:13px;color:var(--ar)">${esc(ip)}</span>
              ${_btn('Kaldır',`NQAdmin._removeBlacklist('${esc(ip)}')`,'yellow')}
            </div>`).join(''):'<div style="color:var(--t3);font-size:13px">Kara liste boş.</div>'}
        </div>
      </div>`)}

      <!-- Erişim kontrolleri -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">🔒 Erişim Kontrolleri</div>
        ${[
          {key:'registration_open', label:'Yeni Kayıt', sub:'Yeni kullanıcı kaydına izin ver', def:'true'},
          {key:'maintenance_mode',  label:'Bakım Modu',  sub:'Siteyi geçici kapat', def:'false'},
          {key:'email_verification',label:'E-posta Doğrulama', sub:'Kayıtta onay zorunlu', def:'true'},
          {key:'two_factor_admin',  label:'Admin 2FA',  sub:'Admin girişinde ek doğrulama', def:'false'},
        ].map(s=>{
          const val = SS[s.key]!==undefined ? SS[s.key]==='true' : s.def==='true';
          return `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--b1)">
            <div>
              <div style="font-size:13px;font-weight:600">${s.label}</div>
              <div style="font-size:11px;color:var(--t3)">${s.sub}</div>
            </div>
            ${_toggle('nqa-tog-'+s.key, val, "NQAdmin._toggleSetting('"+s.key+"',this)")}
          </div>`;
        }).join('')}
      </div>`)}
    </div>

    <!-- Son admin aksiyonları -->
    ${_card(`
      <div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">📋 Son Güvenlik Aksiyonları</div>
        ${logs.filter(l=>['suspend_user','delete_user','add_blacklist','remove_blacklist','toggle_setting','bulk_action'].includes(l.action)).slice(0,15).map(r=>`
          <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--b1)">
            <span style="font-size:14px">${{suspend_user:'🚫',delete_user:'🗑',add_blacklist:'🔴',remove_blacklist:'✅',toggle_setting:'🔧',bulk_action:'⚡'}[r.action]||'🔒'}</span>
            <div style="flex:1">
              <div style="font-size:12.5px;font-weight:600">${esc(r.action)}</div>
              <div style="font-size:11px;color:var(--t3)">${esc(r.detail||'')}</div>
            </div>
            <span style="font-size:10px;color:var(--t3);white-space:nowrap">${r.ts?ago(r.ts):'—'}</span>
          </div>`).join('')||'<div style="color:var(--t3);font-size:13px">Güvenlik aksiyonu yok.</div>'}
      </div>
    `)}

    <div class="nqa-alert info" style="margin-top:14px">
      ⚠️ IP kara listesi Supabase Row Level Security ile uygulanmalıdır. Bu panel yönetim kaydı tutar.
    </div>`;
}


async function _addBlacklist(){
  const ip=(document.getElementById('nqa-sec-ip')?.value||'').trim();
  if(!ip){toast('IP adresi girin','error');return;}
  const d=db(); if(!d) return;
  const {data}=await d.from('site_settings').select('value').eq('key','ip_blacklist').maybeSingle(); if(!data) data={value:'[]'};
  const list=JSON.parse(data?.value||'[]');
  if(list.includes(ip)){toast('Bu IP zaten listede','warn');return;}
  list.push(ip);
  await d.from('site_settings').upsert({key:'ip_blacklist',value:JSON.stringify(list),updated_at:new Date().toISOString()},{onConflict:'key'});
  _audit('add_blacklist',`ip=${ip}`);
  toast(`${ip} kara listeye eklendi`,'success');
  document.getElementById('nqa-sec-ip').value='';
  _secSecurity(document.getElementById('nqa-content'));
}

async function _removeBlacklist(ip){
  const d=db(); if(!d) return;
  const {data}=await d.from('site_settings').select('value').eq('key','ip_blacklist').maybeSingle(); if(!data) data={value:'[]'};
  const list=JSON.parse(data?.value||'[]').filter(x=>x!==ip);
  await d.from('site_settings').upsert({key:'ip_blacklist',value:JSON.stringify(list),updated_at:new Date().toISOString()},{onConflict:'key'});
  _audit('remove_blacklist',`ip=${ip}`);
  toast(`${ip} kaldırıldı`,'info');
  _secSecurity(document.getElementById('nqa-content'));
}

async function _toggleSetting(key,btn){
  const d=db(); if(!d) return;
  const isOn=btn.classList.contains('on');
  btn.classList.toggle('on',!isOn);
  btn.classList.toggle('off',isOn);
  btn.querySelector('.knob').style.left=!isOn?'22px':'3px';
  await d.from('site_settings').upsert({key,value:String(!isOn),updated_at:new Date().toISOString()},{onConflict:'key'});
  _audit('toggle_setting',`key=${key},value=${!isOn}`);
  toast(`${key}: ${!isOn?'aktif':'devre dışı'}`,'info');
}


/* ════════════════════════════════════════════════════════════
   LEADERBOARD YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secLeaderboard(ct) {
  const d = db(); if(!d) return;
  const {data:users} = await d.from('profiles')
    .select('id,name,email,xp,streak,level,is_admin,is_premium,suspended')
    .order('xp',{ascending:false}).limit(100);
  const rows = users||[];

  ct.innerHTML = `
    ${_ph('🏆 Leaderboard Yönetimi','Sıralama düzenle, skor sıfırla, sahte hesap tespit')}

    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('🥇','1. Sıra', fmtNum(rows[0]?.xp||0), esc(rows[0]?.name||'—'), 'var(--ay)')}
      ${_stat('⭐','Toplam XP', fmtNum(rows.reduce((s,u)=>s+(u.xp||0),0)), 'tüm kullanıcılar')}
      ${_stat('🔥','En Uzun Streak', Math.max(...rows.map(u=>u.streak||0)), 'gün', 'var(--ar)')}
      ${_stat('📊','Ort. XP', fmtNum(rows.length?Math.round(rows.reduce((s,u)=>s+(u.xp||0),0)/rows.length):0), 'kullanıcı başına', 'var(--ab)')}
    </div>

    <!-- Toplu XP aksiyonları -->
    <div class="nqa-card" style="padding:14px 16px;margin-bottom:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <span style="font-size:13px;font-weight:600;color:var(--t2)">Toplu Aksiyon:</span>
      ${_btn('🔄 Tüm Streak Sıfırla',"NQAdmin._resetAllStreaks()",'danger')}
      ${_btn('📊 XP Sıralamayı Yeniden Hesapla',"NQAdmin._recalcLevels()",'yellow')}
      ${_btn('🏅 Top 3 Rozet Ver',"NQAdmin._giveTop3Badge()",'purple')}
    </div>

    <!-- Leaderboard tablosu -->
    ${_card(`
      ${_tableHead([{l:'Sıra',w:'50px'},{l:'Kullanıcı',w:'1fr'},{l:'XP',w:'90px'},{l:'Streak',w:'80px'},{l:'Seviye',w:'70px'},{l:'Durum',w:'90px'},{l:'Aksiyonlar',w:'200px'}])}
      ${rows.map((u,i)=>`
        <div class="nqa-table-row" style="grid-template-columns:50px 1fr 90px 80px 70px 90px 200px;${i<3?'background:rgba(255,209,102,.04)':''}">
          <span style="font-size:14px;font-weight:700;color:${i===0?'#ffd700':i===1?'#c0c0c0':i===2?'#cd7f32':'var(--t3)'}">
            ${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}
          </span>
          <div style="display:flex;align-items:center;gap:8px">
            <div style="width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--ac),var(--ab));display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#060910;flex-shrink:0">${(u.name||'?').slice(0,2).toUpperCase()}</div>
            <div>
              <div style="font-size:13px;font-weight:600">${esc(u.name||'—')} ${u.is_admin?_badge('Admin','purple'):''} ${u.is_premium?_badge('P','yellow'):''}</div>
              <div style="font-size:10px;color:var(--t3)">${esc(u.email||'')}</div>
            </div>
          </div>
          <span style="font-family:monospace;font-weight:700;color:var(--ay)">${fmtNum(u.xp||0)}</span>
          <span style="font-size:12px">${(u.streak||0)>0?'🔥'+(u.streak):'—'}</span>
          <span style="font-size:12px;color:var(--ap)">Lv.${u.level||1}</span>
          <span>${u.suspended?_badge('Askıda','red'):_badge('Aktif','green')}</span>
          <div style="display:flex;gap:4px">
            ${_btn('+ XP',`NQAdmin._giveXP('${u.id}','${esc(u.name||'')}')`, 'yellow')}
            ${_btn('Sıfırla',`NQAdmin._resetUserXP('${u.id}','${esc(u.name||'')}')`, 'danger')}
            ${_btn('👁',`NQAdmin._openUserDetail('${u.id}')`, 'blue')}
          </div>
        </div>`).join('')}
    `)}`;
}

async function _resetUserXP(id, name) {
  if(!confirm(`"${name}" kullanıcısının XP ve streak bilgisi sıfırlansın?`)) return;
  await db()?.from('profiles').update({xp:0, streak:0, level:1}).eq('id',id);
  _audit('reset_user_xp','',id);
  toast(`${name} sıfırlandı`,'info');
  _secLeaderboard(document.getElementById('nqa-content'));
}

async function _resetAllStreaks() {
  if(!confirm('Tüm kullanıcıların streak bilgisi sıfırlansın?')) return;
  await db()?.from('profiles').update({streak:0}).neq('id','00000000-0000-0000-0000-000000000000');
  _audit('reset_all_streaks');
  toast('Tüm streakler sıfırlandı','info');
  _secLeaderboard(document.getElementById('nqa-content'));
}

async function _recalcLevels() {
  const d = db(); if(!d) return;
  const {data:users} = await d.from('profiles').select('id,xp');
  let updated = 0;
  for(const u of (users||[])) {
    const xp = u.xp||0;
    const level = xp<100?1:xp<300?2:xp<600?3:xp<1000?4:xp<1500?5:xp<2500?6:xp<4000?7:xp<6000?8:xp<9000?9:10;
    await d.from('profiles').update({level}).eq('id',u.id);
    updated++;
  }
  _audit('recalc_levels',`count=${updated}`);
  toast(`${updated} kullanıcı seviyesi güncellendi ✓`,'success');
  _secLeaderboard(document.getElementById('nqa-content'));
}

async function _giveTop3Badge() {
  const d = db(); if(!d) return;
  const {data:top3} = await d.from('profiles').select('id,name,xp').order('xp',{ascending:false}).limit(3);
  for(const u of (top3||[])) {
    const {data:existing} = await d.from('profiles').select('badges').eq('id',u.id).maybeSingle().catch(()=>({data:{}}));
    const badges = existing?.badges||[];
    if(!badges.includes('top3')) {
      await d.from('profiles').update({badges:[...badges,'top3']}).eq('id',u.id);
    }
  }
  _audit('give_top3_badge');
  toast('Top 3 rozetleri verildi 🏅','success');
}

/* ════════════════════════════════════════════════════════════
   WEBHOOK YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secWebhooks(ct) {
  const d = db(); if(!d) return;
  const {data:rows} = await safeQ(d.from('site_settings').select('key,value').ilike('key','webhook_%'));
  const WH = {}; (rows||[]).forEach(r=>WH[r.key]=r.value);

  // Webhook tetikleyicilerini localStorage'dan al
  const whl = JSON.parse(localStorage.getItem('nq_webhook_log')||'[]');

  ct.innerHTML = `
    ${_ph('🔗 Webhook Yönetimi','Otomatik Discord/Slack bildirimleri')}

    <div class="nqa-grid-2" style="margin-bottom:14px">
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">⚙️ Webhook Ayarları</div>

        ${_fieldGroup('Discord Genel Webhook URL', _input('nqa-wh-discord','https://discord.com/api/webhooks/...', WH.webhook_discord||''))}
        ${_fieldGroup('Discord Uyarı Kanalı URL', _input('nqa-wh-discord-alert','https://discord.com/api/webhooks/...', WH.webhook_discord_alert||''))}
        ${_fieldGroup('Slack Webhook URL', _input('nqa-wh-slack','https://hooks.slack.com/...', WH.webhook_slack||''))}

        <div style="font-size:12px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:.5px;margin:14px 0 10px">Tetikleyiciler</div>
        ${[
          {key:'wh_new_user',    label:'Yeni Kullanıcı Kaydı',     def:false},
          {key:'wh_new_post',    label:'Yeni Forum Gönderisi',      def:false},
          {key:'wh_new_signal',  label:'Yeni Sinyal',               def:true},
          {key:'wh_whale_alert', label:'Büyük Whale Hareketi',      def:true},
          {key:'wh_alarm_trigger',label:'Fiyat Alarmı Tetiklendi',  def:false},
          {key:'wh_new_report',  label:'Yeni Kullanıcı Şikayeti',   def:true},
          {key:'wh_error',       label:'Sistem Hatası',             def:true},
        ].map(t=>{
          const val = WH['webhook_'+t.key]==='true'||(WH['webhook_'+t.key]===undefined&&t.def);
          return `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--b1)">
            <span style="font-size:13px;color:var(--t2)">${t.label}</span>
            ${_toggle('nqa-wh-'+t.key, val, "NQAdmin._saveWebhookTrigger('"+t.key+"',this)")}
          </div>`;
        }).join('')}

        <div style="display:flex;gap:8px;margin-top:14px">
          ${_btn('💾 Kaydet',"NQAdmin._saveWebhookSettings()",'primary lg')}
          ${_btn('🧪 Test Gönder',"NQAdmin._testWebhook()",'lg')}
        </div>
      </div>`)}

      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📋 Son Webhook Gönderileri</div>
        ${whl.length ? whl.slice(0,15).map(l=>`
          <div style="padding:8px 0;border-bottom:1px solid var(--b1)">
            <div style="display:flex;justify-content:space-between;margin-bottom:2px">
              <span style="font-size:12.5px;font-weight:600;color:${l.ok?'var(--ac)':'var(--ar)'}">${l.ok?'✅':'❌'} ${esc(l.event)}</span>
              <span style="font-size:10px;color:var(--t3)">${l.time}</span>
            </div>
            <div style="font-size:11px;color:var(--t3)">${esc(l.detail||'')}</div>
          </div>`).join('') : '<div style="color:var(--t3);font-size:13px">Henüz webhook gönderimi yok.</div>'}

        <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--b1)">
          <div style="font-size:12px;font-weight:600;color:var(--t2);margin-bottom:8px">📤 Manuel Mesaj Gönder</div>
          ${_fieldGroup('Mesaj', _input('nqa-wh-manual','Discord kanalına gönderilecek mesaj...'))}
          ${_btn('Gönder',"NQAdmin._sendManualWebhook()",'primary')}
        </div>
      </div>`)}
    </div>`;
}

async function _saveWebhookSettings() {
  const d = db(); if(!d) return;
  const upserts = [
    {key:'webhook_discord',       value:document.getElementById('nqa-wh-discord')?.value||''},
    {key:'webhook_discord_alert', value:document.getElementById('nqa-wh-discord-alert')?.value||''},
    {key:'webhook_slack',         value:document.getElementById('nqa-wh-slack')?.value||''},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try { await d.from('site_settings').upsert(upserts,{onConflict:'key'}); } catch(e){}
  _audit('save_webhook_settings');
  toast('Webhook ayarları kaydedildi ✓','success');
}

async function _saveWebhookTrigger(key, btn) {
  const d = db(); if(!d) return;
  const isOn = btn.classList.contains('on');
  btn.classList.toggle('on',!isOn); btn.classList.toggle('off',isOn);
  btn.querySelector('.knob').style.left = !isOn?'22px':'3px';
  try { await d.from('site_settings').upsert({key:'webhook_'+key,value:String(!isOn),updated_at:new Date().toISOString()},{onConflict:'key'}); } catch(e){}
  toast(`${key}: ${!isOn?'aktif':'pasif'}`,'info');
}

async function _testWebhook() {
  const url = document.getElementById('nqa-wh-discord')?.value?.trim();
  if(!url) { toast('Discord webhook URL giriniz','error'); return; }
  const ok = await _fireWebhook(url, {
    embeds:[{
      title:'🧪 Nexqual Admin Test',
      description:'Bu bir test mesajıdır. Webhook çalışıyor!',
      color:0x00d4aa,
      timestamp:new Date().toISOString(),
      footer:{text:'Nexqual Admin Panel'}
    }]
  });
  toast(ok?'Test gönderildi ✓':'Gönderim başarısız — URL kontrol edin', ok?'success':'error');
}

async function _sendManualWebhook() {
  const d = db(); if(!d) return;
  const msg = document.getElementById('nqa-wh-manual')?.value?.trim();
  if(!msg) { toast('Mesaj giriniz','error'); return; }
  const {data} = await safeQ(d.from('site_settings').select('value').eq('key','webhook_discord').maybeSingle());
  const url = data?.value;
  if(!url) { toast('Discord webhook URL ayarlanmamış','error'); return; }
  const ok = await _fireWebhook(url, {content:`📢 **Admin:** ${msg}`});
  toast(ok?'Mesaj gönderildi ✓':'Gönderim başarısız','success');
  if(document.getElementById('nqa-wh-manual')) document.getElementById('nqa-wh-manual').value='';
}

async function _fireWebhook(url, payload) {
  try {
    const r = await fetch(url, {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload)
    });
    const ok = r.ok || r.status === 204;
    // Loga kaydet
    const log = JSON.parse(localStorage.getItem('nq_webhook_log')||'[]');
    log.unshift({event:payload.embeds?.[0]?.title||payload.content||'message', ok, time:new Date().toLocaleString('tr'), detail:url.slice(0,40)+'...'});
    localStorage.setItem('nq_webhook_log', JSON.stringify(log.slice(0,30)));
    return ok;
  } catch(e) { return false; }
}

// Platform genelinde webhook ateşleme (diğer modüllerden çağrılabilir)
async function _triggerWebhook(event, message, color=0x00d4aa) {
  const d = db(); if(!d) return;
  const {data:settings} = await safeQ(d.from('site_settings').select('key,value').ilike('key','webhook_%'));
  const WH = {}; (settings||[]).forEach(r=>WH[r.key]=r.value);

  const triggerKey = 'webhook_wh_'+event.replace(/ /g,'_').toLowerCase();
  if(WH[triggerKey]==='false') return;

  const url = WH['webhook_discord'];
  if(!url) return;

  await _fireWebhook(url, {
    embeds:[{
      title:`🔔 ${event}`,
      description:message,
      color,
      timestamp:new Date().toISOString(),
      footer:{text:'Nexqual'}
    }]
  });
}

/* ════════════════════════════════════════════════════════════
   21. DENETİM İZLERİ
════════════════════════════════════════════════════════════ */
async function _secAuditLogs(ct){
  const d=db(); if(!d) return;
  let rows=[];
  try{const {data}=await d.from('audit_logs').select('*').order('ts',{ascending:false}).limit(200);rows=data||[];}
  catch(e){rows=JSON.parse(localStorage.getItem('nq_audit')||'[]');}

  ct.innerHTML=`
    ${_ph('📋 Denetim İzleri','Tüm admin aksiyonlarının silinemez kaydı')}
    <div class="nqa-alert info" style="margin-bottom:14px">🔒 Bu kayıtlar değiştirilemez. Tüm admin aksiyonları otomatik loglanır.</div>
    ${_btn('📥 Export',"NQAdmin._exportAuditLogs()",'lg')} 
    <div style="margin-top:14px">
      ${_card(`
        ${_tableHead([{l:'Zaman',w:'140px'},{l:'Aksiyon',w:'160px'},{l:'Detay',w:'1fr'},{l:'Hedef',w:'120px'}])}
        ${rows.map(r=>`
          <div class="nqa-table-row" style="grid-template-columns:140px 160px 1fr 120px">
            <span style="font-size:11px;color:var(--t3);font-family:monospace">${r.ts?new Date(r.ts).toLocaleString('tr'):'—'}</span>
            <span>${_badge(r.action||'—','blue')}</span>
            <span style="font-size:12px;color:var(--t2)">${esc(r.detail||'—')}</span>
            <span style="font-size:11px;color:var(--t3);font-family:monospace">${esc((r.target||'').slice(0,20))}</span>
          </div>`).join('')||'<div style="padding:28px;text-align:center;color:var(--t3)">Log yok.</div>'}
      `)}
    </div>`;
}

async function _exportAuditLogs(){
  const d=db(); if(!d) return;
  let rows=[];
  try{const {data}=await safeQ(d.from('audit_logs').select('*').order('ts',{ascending:false}));rows=data||[];}
  catch(e){rows=JSON.parse(localStorage.getItem('nq_audit')||'[]');}
  const csv=['Zaman,Aksiyon,Detay,Hedef',...rows.map(r=>`"${r.ts}","${r.action}","${(r.detail||'').replace(/"/g,'""')}","${r.target||''}"`)].join('\n');
  const a=document.createElement('a');a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);a.download=`audit-${new Date().toISOString().slice(0,10)}.csv`;a.click();
}

/* ════════════════════════════════════════════════════════════
   22. YEDEK & SİSTEM
════════════════════════════════════════════════════════════ */
async function _secBackup(ct) {
  const d = db(); if(!d) return;
  const tables = ['profiles','posts','signals','alarms','portfolio','company_profiles',
                  'site_settings','reports','insider_trades','congress_trades','fund_holdings','whale_alerts'];
  const lastBackup = localStorage.getItem('nq_last_backup');
  const backupSize = localStorage.getItem('nq_last_backup_size');

  ct.innerHTML = `
    ${_ph('💾 Yedek & Sistem','Veritabanı yedekleme ve sistem durumu')}

    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('💾','Son Yedek', lastBackup?ago(lastBackup):'Hiç','','var(--ac)')}
      ${_stat('📦','Son Yedek Boyutu', backupSize?backupSize+'KB':'—','','var(--ab)')}
      ${_stat('🗃','Tablo Sayısı', tables.length,'','var(--ap)')}
      ${_stat('🕐','Otomatik Yedek','Supabase','Dashboard uzerinden','var(--t2)')}
    </div>

    <div class="nqa-grid-2" style="margin-bottom:14px">
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">💾 Manuel Yedek Al</div>
        ${lastBackup?`<div class="nqa-alert ok" style="margin-bottom:12px">✅ Son yedek: ${new Date(lastBackup).toLocaleString('tr')} (${backupSize}KB)</div>`
          :'<div class="nqa-alert warn" style="margin-bottom:12px">⚠️ Henüz yedek alınmamış.</div>'}
        <div style="display:flex;flex-direction:column;gap:8px">
          ${_btn('📦 Tam Yedek Al (JSON)',"NQAdmin._takeFullBackup()",'primary lg')}
          ${_btn('👥 Kullanıcıları Yedekle',"NQAdmin._backupTable('profiles')",'lg')}
          ${_btn('💬 Gönderileri Yedekle',"NQAdmin._backupTable('posts')",'lg')}
          ${_btn('🐋 Whale Verilerini Yedekle',"NQAdmin._backupWhales()",'lg')}
          ${_btn('⚙️ Ayarları Yedekle',"NQAdmin._backupTable('site_settings')",'lg')}
        </div>
        <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--b1)">
          <div style="font-size:12px;font-weight:600;color:var(--t3);margin-bottom:8px">JSON Dosyasından Geri Yükle</div>
          <input type="file" id="nqa-restore-file" accept=".json" onchange="NQAdmin._previewRestore(this)"
            style="background:var(--c2);border:1px solid var(--b1);border-radius:7px;padding:7px;font-size:12px;color:var(--t2);width:100%"/>
          <div id="nqa-restore-preview" style="margin-top:8px"></div>
        </div>
      </div>`)}

      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🗃 Tablo Durumu</div>
        <div id="nqa-table-counts">${_loading()}</div>
      </div>`)}
    </div>
    <div class="nqa-alert warn">
      ⚠️ Supabase otomatik yedeklerini kontrol edin: <strong>Supabase Dashboard → Settings → Backups</strong>
    </div>`;

  // Tablo satır sayılarını yükle
  const counts = await Promise.allSettled(tables.map(t=>d.from(t).select('id',{count:'exact',head:true})));
  const el = document.getElementById('nqa-table-counts');
  if(el) el.innerHTML = `
    ${tables.map((t,i)=>{
      const r=counts[i], n=r.status==='fulfilled'?r.value.count:null;
      return `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--b1)">
        <span style="font-size:12px;color:var(--t2);font-family:monospace">${t}</span>
        <span style="font-size:12px;font-weight:700;color:${n===null?'var(--ar)':'var(--ac)'};font-family:monospace">${n===null?'ERR':fmtNum(n)}</span>
      </div>`;
    }).join('')}
    <div style="padding-top:8px;font-size:11px;color:var(--t3)">
      Toplam: ${counts.reduce((s,r)=>s+(r.status==='fulfilled'?r.value.count||0:0),0)} kayıt
    </div>`;
}

async function _takeFullBackup() {
  const d = db(); if(!d) return;
  const tables = ['profiles','posts','signals','alarms','portfolio','company_profiles',
                  'site_settings','reports','insider_trades','congress_trades','fund_holdings','whale_alerts'];
  const backup = {timestamp:new Date().toISOString(),version:'2.0',tables:{}};
  let totalRows = 0;
  for(const t of tables) {
    try { const {data}=await d.from(t).select('*'); backup.tables[t]=data||[]; totalRows+=data?.length||0; }
    catch(e){ backup.tables[t]=[]; }
  }
  const json = JSON.stringify(backup, null, 2);
  const sizeKB = Math.round(json.length/1024);
  const blob = new Blob([json],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `nexqual-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  localStorage.setItem('nq_last_backup', new Date().toISOString());
  localStorage.setItem('nq_last_backup_size', sizeKB);
  _audit('full_backup', `tables=${tables.length},rows=${totalRows},size=${sizeKB}KB`);
  toast(`✅ Yedek indirildi — ${totalRows} kayıt, ${sizeKB}KB`,'success');
}

async function _backupTable(table) {
  const {data} = await db()?.from(table).select('*')||{};
  const blob = new Blob([JSON.stringify({table,timestamp:new Date().toISOString(),data},null,2)],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download=`${table}-${new Date().toISOString().slice(0,10)}.json`; a.click();
  _audit('table_backup',`table=${table}`);
  toast(`${table} yedeği indirildi ✓`,'success');
}

async function _backupWhales() {
  const d = db(); if(!d) return;
  const tables = ['insider_trades','congress_trades','fund_holdings','whale_alerts'];
  const data = {};
  for(const t of tables) { try{const r=await d.from(t).select('*');data[t]=r.data||[];}catch(e){data[t]=[]; }}
  const blob = new Blob([JSON.stringify({timestamp:new Date().toISOString(),data},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`whale-data-${new Date().toISOString().slice(0,10)}.json`;a.click();
  toast('Whale verileri yedeği indirildi ✓','success');
}

function _previewRestore(input) {
  const file = input.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      const tables = Object.keys(data.tables||{});
      const total = Object.values(data.tables||{}).reduce((s,v)=>s+v.length,0);
      const prev = document.getElementById('nqa-restore-preview');
      if(prev) prev.innerHTML = `
        <div class="nqa-alert info">
          📦 Yedek: ${data.timestamp||'?'}<br>
          Tablolar: ${tables.join(', ')}<br>
          Toplam kayıt: ${total}<br>
          <button onclick="NQAdmin._doRestore()" style="margin-top:8px;background:rgba(255,77,109,.15);border:1px solid rgba(255,77,109,.3);color:#ff4d6d;border-radius:6px;padding:5px 12px;cursor:pointer;font-size:12px;font-family:Sora,sans-serif">
            ⚠️ Geri Yükle (Mevcut Verilerin Üzerine Yazar)
          </button>
        </div>`;
      window._restoreData = data;
    } catch(err) {
      document.getElementById('nqa-restore-preview').innerHTML = '<div class="nqa-alert error">Geçersiz JSON dosyası</div>';
    }
  };
  reader.readAsText(file);
}

async function _doRestore() {
  if(!window._restoreData) { toast('Önce dosya seçin','error'); return; }
  if(!confirm('DİKKAT: Mevcut veriler silinecek ve yedekten geri yüklenecek. Emin misin?')) return;
  if(!confirm('Son kez soruyorum: Bu işlem geri alınamaz!')) return;
  const d = db(); if(!d) return;
  const {tables} = window._restoreData;
  let done = 0;
  for(const [table, rows] of Object.entries(tables)) {
    if(!rows?.length) continue;
    try {
      await d.from(table).delete().neq('id',0);
      for(let i=0;i<rows.length;i+=50) {
        await d.from(table).insert(rows.slice(i,i+50));
      }
      done += rows.length;
    } catch(e) { console.error(`Restore error ${table}:`, e); }
  }
  _audit('restore_backup',`rows=${done}`);
  toast(`Geri yükleme tamamlandı: ${done} kayıt`,'success');
  window._restoreData = null;
}


/* ════════════════════════════════════════════════════════════
   23. PLATFORM AYARLARI
════════════════════════════════════════════════════════════ */
async function _secSettings(ct) {
  const d = db(); if(!d) return;
  const {data:rows} = await safeQ(d.from('site_settings').select('key,value'));
  const SS = {}; (rows||[]).forEach(r=>SS[r.key]=r.value);

  ct.innerHTML = `
    ${_ph('⚙️ Platform Ayarları','Genel site yapılandırması')}
    <div class="nqa-grid-2">

      <!-- Genel -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🌐 Genel</div>
        ${_fieldGroup('Site Adı', _input('nqa-ss-name','Nexqual', SS.site_name||'Nexqual'))}
        ${_fieldGroup('Slogan', _input('nqa-ss-slogan','AI Financial Intelligence', SS.site_slogan||''))}
        ${_fieldGroup('Öne Çıkan Semboller', _input('nqa-ss-syms','AAPL,TSLA,NVDA,BTC', SS.featured_symbols||'AAPL,TSLA,NVDA,BTC'))}
        ${_fieldGroup('Max. Gönderi Uzunluğu', _input('nqa-ss-len','2000', SS.max_post_length||'2000','number'))}
        ${_fieldGroup('Max. Yorum Uzunluğu', _input('nqa-ss-clen','500', SS.max_comment_length||'500','number'))}
        ${_btn('💾 Genel Kaydet',"NQAdmin._saveGeneralSettings()",'primary lg')}
      </div>`)}

      <!-- Entegrasyonlar -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🔗 Entegrasyonlar</div>
        ${_fieldGroup('Discord Webhook', _input('nqa-ss-discord','https://discord.com/api/webhooks/...', SS.discord_webhook||''))}
        ${_fieldGroup('Google Analytics ID', _input('nqa-ss-ga','G-XXXXXXXXXX', SS.ga_id||''))}
        ${_fieldGroup('Meta Pixel ID', _input('nqa-ss-pixel','XXXXXXXXXXXXXXXXXX', SS.meta_pixel||''))}
        ${_fieldGroup('Hotjar Site ID', _input('nqa-ss-hotjar','1234567', SS.hotjar_id||''))}
        ${_btn('💾 Entegrasyonları Kaydet',"NQAdmin._saveIntegrations()",'primary lg')}
      </div>`)}

      <!-- Oyunlaştırma kuralları -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🎮 Oyunlaştırma Kuralları</div>
        ${_fieldGroup('Gönderi XP', _input('nqa-xp-post','10', SS.xp_post||'10','number'))}
        ${_fieldGroup('Yorum XP', _input('nqa-xp-comment','3', SS.xp_comment||'3','number'))}
        ${_fieldGroup('Sinyal XP', _input('nqa-xp-signal','15', SS.xp_signal||'15','number'))}
        ${_fieldGroup('Günlük Giriş XP', _input('nqa-xp-login','5', SS.xp_login||'5','number'))}
        ${_fieldGroup('Streak Bonusu (x)', _input('nqa-xp-streak','1.5', SS.xp_streak_mult||'1.5','number'))}
        ${_btn('💾 XP Kurallarını Kaydet',"NQAdmin._saveXPRules()",'primary lg')}
      </div>`)}

      <!-- Tehlikeli bölge -->
      ${_card(`<div style="padding:18px;border:1px solid rgba(255,77,109,.2) !important;border-radius:11px">
        <div style="font-size:13px;font-weight:600;color:var(--ar);margin-bottom:14px">⚠️ Tehlikeli Bölge</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${_btn('🗑 Tüm Forum Gönderilerini Sil',"NQAdmin._clearPosts()",'danger lg')}
          ${_btn('🗑 Tüm Alarm Geçmişini Temizle',"NQAdmin._clearAlarmHistory()",'danger lg')}
          ${_btn('📥 Kullanıcıları Export',"NQAdmin._exportUsers()",'lg')}
          ${_btn('📦 Tam Sistem Yedeği',"NQAdmin._takeFullBackup()",'lg')}
          ${_btn('🔄 Dashboard Cache Temizle',"NQAdmin._clearDashCache()",'yellow lg')}
        </div>
      </div>`,'border:none !important')}

    </div>

    <!-- API Anahtarları -->
    ${_card(`<div style="padding:16px 18px;margin-top:14px">
      <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">🔑 API Anahtarları (salt okunur)</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">
        ${[
          ['Groq AI','var(--ap)','…'+GROQ_KEY.slice(-8)],
          ['Resend','var(--ac)','…'+RESEND_KEY.slice(-8)],
          ['Finnhub','var(--ab)','…'+FINNHUB_KEY.slice(-8)],
          ['Supabase','var(--t2)',SB_URL.replace('https://','').slice(0,24)+'...'],
        ].map(([l,c,v])=>`
          <div style="background:var(--c2);border:1px solid var(--b1);border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center">
            <span style="font-size:12px;color:var(--t3)">${l}</span>
            <span style="font-family:monospace;font-size:12px;color:${c}">${v}</span>
          </div>`).join('')}
      </div>
    </div>`)}
  `;
}

async function _saveIntegrations() {
  const d = db(); if(!d) return;
  const upserts = [
    {key:'discord_webhook', value: document.getElementById('nqa-ss-discord')?.value||''},
    {key:'ga_id',           value: document.getElementById('nqa-ss-ga')?.value||''},
    {key:'meta_pixel',      value: document.getElementById('nqa-ss-pixel')?.value||''},
    {key:'hotjar_id',       value: document.getElementById('nqa-ss-hotjar')?.value||''},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try { await d.from('site_settings').upsert(upserts,{onConflict:'key'}); } catch(e){}
  _audit('save_integrations');
  toast('Entegrasyonlar kaydedildi ✓','success');
}

async function _saveXPRules() {
  const d = db(); if(!d) return;
  const upserts = [
    {key:'xp_post',        value: document.getElementById('nqa-xp-post')?.value||'10'},
    {key:'xp_comment',     value: document.getElementById('nqa-xp-comment')?.value||'3'},
    {key:'xp_signal',      value: document.getElementById('nqa-xp-signal')?.value||'15'},
    {key:'xp_login',       value: document.getElementById('nqa-xp-login')?.value||'5'},
    {key:'xp_streak_mult', value: document.getElementById('nqa-xp-streak')?.value||'1.5'},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try { await d.from('site_settings').upsert(upserts,{onConflict:'key'}); } catch(e){}
  _audit('save_xp_rules');
  toast('XP kuralları kaydedildi ✓','success');
}

async function _clearAlarmHistory() {
  if(!confirm('Tetiklenmiş tüm alarm geçmişini temizle?')) return;
  await db()?.from('alarms').update({triggered:false}).eq('triggered',true);
  _audit('clear_alarm_history');
  toast('Alarm geçmişi temizlendi','info');
}


async function _saveGeneralSettings(){
  const d=db(); if(!d) return;
  const upserts=[
    {key:'site_name',value:document.getElementById('nqa-ss-name')?.value||'Nexqual'},
    {key:'site_slogan',value:document.getElementById('nqa-ss-slogan')?.value||''},
    {key:'featured_symbols',value:document.getElementById('nqa-ss-syms')?.value||'AAPL,TSLA,NVDA,BTC'},
    {key:'max_post_length',value:document.getElementById('nqa-ss-len')?.value||'2000'},
    {key:'discord_webhook',value:document.getElementById('nqa-ss-discord')?.value||''},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try{await d.from('site_settings').upsert(upserts,{onConflict:'key'});}catch(e){}
  _audit('save_general_settings');
  toast('Ayarlar kaydedildi ✓','success');
}

async function _clearPosts(){
  if(!confirm('TÜM forum gönderilerini sil? Bu işlem geri alınamaz!')) return;
  try{await db()?.from('posts').delete().neq('id',0);}catch(e){}
  _audit('clear_all_posts');
  toast('Tüm gönderiler silindi','info');
}

/* ════════════════════════════════════════════════════════════
   PUBLIC API + EXPORT
════════════════════════════════════════════════════════════ */

function _toggleMobileMenu() {
  const sidebar = document.getElementById('nqa-sidebar');
  const overlay = document.getElementById('nqa-mobile-overlay');
  if(!sidebar) return;
  const isOpen = sidebar.classList.contains('open');
  sidebar.classList.toggle('open', !isOpen);
  overlay?.classList.toggle('open', !isOpen);
}

function _closeMobileMenu() {
  document.getElementById('nqa-sidebar')?.classList.remove('open');
  document.getElementById('nqa-mobile-overlay')?.classList.remove('open');
}


function _showKeyboardHelp() {
  _modal('nqa-kb-help', '⌨️ Klavye Kısayolları', `
    <div style="display:flex;flex-direction:column;gap:8px">
      ${[
        ['Ctrl+K',      'Global arama aç'],
        ['Ctrl+R',      'Bölümü yenile'],
        ['Ctrl+1',      'Dashboard'],
        ['Ctrl+2',      'Kullanıcılar'],
        ['Ctrl+3',      'Forum Gönderileri'],
        ['Ctrl+4',      'Whale Room'],
        ['Ctrl+5',      'Alarmlar'],
        ['Ctrl+6',      'E-posta Merkezi'],
        ['Ctrl+7',      'Ayarlar'],
        ['Ctrl+8',      'Denetim İzleri'],
        ['Ctrl+9',      'Yedek & Sistem'],
        ['Escape',      'Aramayı kapat'],
      ].map(([k,d])=>`
        <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--b1)">
          <span style="font-family:monospace;background:var(--c3);color:var(--ac);padding:3px 9px;border-radius:5px;font-size:12px;font-weight:700">${k}</span>
          <span style="font-size:13px;color:var(--t2)">${d}</span>
        </div>`).join('')}
    </div>
  `, `${_btn('Tamam',"document.getElementById('nqa-kb-help_bg').remove()",'primary lg')}`);
}
function open() {
  if(!_isAdmin()) { toast('Admin erişimi gerekli','error'); return; }
  _buildShell();
  _audit('open_panel','Admin paneli açıldı');
}

function close() {
  clearInterval(_liveMetricsInterval);
  document.removeEventListener('keydown',_keyHandler);
  document.getElementById('nqa')?.remove();
  document.body.style.overflow='';
  if(typeof nav==='function') nav('home');
  _audit('close_panel','Admin paneli kapatıldı');
}

// Expose all internals for inline onclick handlers


/* ════════════════════════════════════════════════════════════
   IIFE İÇİNE TAŞINDI — DIŞARIDAN GELEN FONKSİYONLAR
════════════════════════════════════════════════════════════ */

/* ════════════════════════════════════════════════════════════
   SUPABASE RLS YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secRLS(ct) {
  const d = db(); if(!d) return;

  // Tablolardaki satır sayılarını çekerek RLS'nin aktif olup olmadığını test et
  const tables = [
    'profiles','posts','signals','alarms','portfolio','messages',
    'notifications','comments','predictions','insider_trades',
    'congress_trades','fund_holdings','whale_alerts','company_profiles',
    'site_settings','reports','poll_votes','chat_messages','audit_logs',
  ];

  ct.innerHTML = `
    ${_ph('🔒 Row Level Security','Supabase tablo erişim durumu')}
    <div class="nqa-alert info" style="margin-bottom:16px">
      ℹ️ RLS durumu Supabase Dashboard üzerinden yönetilir.
      Bu panel tabloların erişilebilirliğini test eder ve öneriler sunar.
    </div>
    <div id="nqa-rls-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px">
      ${_loading()}
    </div>
    <div style="margin-top:18px">
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">📋 RLS Önerileri</div>
        ${[
          {table:'profiles',      rec:'SELECT herkese açık olabilir, UPDATE/DELETE sadece kendi satırı',   risk:'medium'},
          {table:'posts',         rec:'SELECT herkese açık, INSERT login gerektirir, DELETE sadece sahip', risk:'low'},
          {table:'messages',      rec:'Sadece sender_id veya receiver_id erişebilmeli',                    risk:'high'},
          {table:'notifications', rec:'Sadece kendi user_id\'si erişebilmeli',                             risk:'high'},
          {table:'portfolio',     rec:'Sadece kendi user_id\'si okuyup yazabilmeli',                       risk:'high'},
          {table:'alarms',        rec:'Sadece kendi user_id\'si erişebilmeli',                             risk:'medium'},
          {table:'site_settings', rec:'Sadece adminler yazabilmeli, herkes okuyabilir',                    risk:'high'},
          {table:'audit_logs',    rec:'Sadece adminler okuyabilmeli, hiçbir client yazamamalı',            risk:'high'},
        ].map(r=>`
          <div style="display:flex;align-items:flex-start;gap:10px;padding:9px 0;border-bottom:1px solid var(--b1)">
            <span style="font-size:14px;flex-shrink:0">${r.risk==='high'?'🔴':r.risk==='medium'?'🟡':'🟢'}</span>
            <div>
              <div style="font-size:12.5px;font-weight:700;font-family:monospace;color:var(--ac)">${r.table}</div>
              <div style="font-size:11.5px;color:var(--t3);margin-top:2px">${r.rec}</div>
            </div>
          </div>`).join('')}
      </div>`)}
    </div>`;

  // Tablo erişim testleri
  const results = await Promise.allSettled(
    tables.map(t => d.from(t).select('id',{count:'exact',head:true}))
  );

  const grid = document.getElementById('nqa-rls-grid');
  if(grid) grid.innerHTML = tables.map((t,i) => {
    const r = results[i];
    const ok = r.status==='fulfilled' && !r.value.error;
    const count = ok ? r.value.count : null;
    const err = r.status==='rejected' ? r.reason?.message : r.value?.error?.message;
    const sensitiveTable = ['messages','notifications','portfolio','alarms','audit_logs','site_settings'].includes(t);
    return `<div class="nqa-card" style="padding:12px 14px;border-left:3px solid ${ok?'var(--ac)':'var(--ar)'}">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
        <span style="font-family:monospace;font-size:13px;font-weight:700;color:var(--tx)">${t}</span>
        <span style="font-size:11px;font-weight:700;color:${ok?'var(--ac)':'var(--ar)'}">${ok?'✅ Erişilebilir':'❌ Hata'}</span>
      </div>
      <div style="font-size:11px;color:var(--t3)">
        ${ok?`${fmtNum(count||0)} satır`:esc(err||'Bağlanılamıyor')}
      </div>
      ${sensitiveTable?`<div style="font-size:10px;color:var(--ay);margin-top:4px">⚠️ Hassas tablo — RLS zorunlu</div>`:''}
    </div>`;
  }).join('');
}

/* ════════════════════════════════════════════════════════════
   RATE LIMIT & BAN GEÇMİŞİ
════════════════════════════════════════════════════════════ */
async function _secBanHistory(ct) {
  const d = db(); if(!d) return;
  const [suspended, auditRows, blacklistRow] = await Promise.all([
    d.from('profiles').select('id,name,email,suspended,created_at').eq('suspended',true),
    safeQ(d.from('audit_logs').select('*').in('action',['suspend_user','unsuspend_user','delete_user','add_blacklist','bulk_action']).order('ts',{ascending:false}).limit(100)),
    safeQ(d.from('site_settings').select('value').eq('key','ip_blacklist').maybeSingle(), {data:{value:'[]'}}),
  ]);

  const ips = JSON.parse(blacklistRow.data?.value||'[]');
  const logs = auditRows.data||[];

  // Aksiyonlara göre grupla
  const suspensions  = logs.filter(l=>l.action==='suspend_user');
  const unsuspensions= logs.filter(l=>l.action==='unsuspend_user');
  const deletions    = logs.filter(l=>l.action==='delete_user');
  const ipBans       = logs.filter(l=>l.action==='add_blacklist');

  ct.innerHTML = `
    ${_ph('⛔ Rate Limit & Ban Geçmişi','Askıya almalar, IP yasakları, silinen hesaplar')}

    <div class="nqa-grid-4" style="margin-bottom:18px">
      ${_stat('🚫','Askıdaki Hesap', suspended.data?.length||0, 'şu an aktif ban','var(--ar)')}
      ${_stat('🔨','Toplam Askı', suspensions.length, 'tüm zamanlar','var(--ay)')}
      ${_stat('🔴','IP Kara Liste', ips.length, 'engellenen IP','var(--ar)')}
      ${_stat('🗑','Silinen Hesap', deletions.length, 'tüm zamanlar','var(--t3)')}
    </div>

    <div class="nqa-grid-2" style="margin-bottom:16px">

      <!-- Askıdaki hesaplar -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">🚫 Şu An Askıdaki Hesaplar (${suspended.data?.length||0})</div>
        ${(suspended.data||[]).length ? (suspended.data||[]).map(u=>`
          <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--b1)">
            <div style="flex:1;min-width:0">
              <div style="font-size:13px;font-weight:600">${esc(u.name||'—')}</div>
              <div style="font-size:11px;color:var(--t3)">${esc(u.email||'—')}</div>
            </div>
            <div style="display:flex;gap:6px">
              ${_btn('Aktif Et',`NQAdmin._toggleSuspend('${u.id}',false)`,'primary')}
              ${_btn('👁',`NQAdmin._openUserDetail('${u.id}')`,'blue')}
            </div>
          </div>`).join('') : '<div style="color:var(--t3);font-size:13px;padding:8px 0">Askıdaki hesap yok</div>'}
      </div>`)}

      <!-- IP kara listesi özeti -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">🔴 IP Kara Listesi (${ips.length})</div>
        ${ips.length ? ips.map(ip=>`
          <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--b1)">
            <span style="font-family:monospace;font-size:13px;color:var(--ar)">${esc(ip)}</span>
            ${_btn('Kaldır',`NQAdmin._removeBlacklist('${esc(ip)}')`,'yellow')}
          </div>`).join('') : '<div style="color:var(--t3);font-size:13px">Kara liste boş</div>'}
        <div style="margin-top:12px;display:flex;gap:8px">
          ${_input('nqa-ban-ip-quick','Hızlı IP ekle...')}
          ${_btn('Ekle',"NQAdmin._addBlacklist()",'danger')}
        </div>
      </div>`)}
    </div>

    <!-- Aksiyon geçmişi -->
    ${_card(`<div style="padding:16px 18px">
      <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📋 Ban/Askı Aksiyon Geçmişi</div>
      ${logs.length ? _tableHead([{l:'Aksiyon',w:'130px'},{l:'Detay',w:'1fr'},{l:'Hedef',w:'140px'},{l:'Zaman',w:'130px'}]) : ''}
      ${logs.map(r=>`
        <div class="nqa-table-row" style="grid-template-columns:130px 1fr 140px 130px">
          <span>${_badge(r.action, r.action.includes('unsuspend')||r.action.includes('remove')?'green':r.action.includes('delete')?'red':'yellow')}</span>
          <span style="font-size:12px;color:var(--t2)">${esc(r.detail||'—')}</span>
          <span style="font-size:11px;font-family:monospace;color:var(--t3)">${esc((r.target||'').slice(0,18))}</span>
          <span style="font-size:11px;color:var(--t3)">${r.ts?new Date(r.ts).toLocaleString('tr',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—'}</span>
        </div>`).join('')||'<div style="padding:20px;text-align:center;color:var(--t3)">Aksiyon geçmişi yok</div>'}
    </div>`)}`;

  // Hızlı IP input'u nqa-sec-ip yerine nqa-ban-ip-quick kullanacak
  // Geçici alias
  const quickIp = document.getElementById('nqa-ban-ip-quick');
  if(quickIp) quickIp.id = 'nqa-sec-ip';
}

/* ════════════════════════════════════════════════════════════
   A/B TEST PANELİ
════════════════════════════════════════════════════════════ */
async function _secABTests(ct) {
  const d = db(); if(!d) return;
  const {data:row} = await safeQ(d.from('site_settings').select('value').eq('key','ab_tests').maybeSingle(), {data:{value:'[]'}});
  let tests = []; try { tests = JSON.parse(row?.value||'[]'); } catch(e){}

  ct.innerHTML = `
    ${_ph('🧪 A/B Test Paneli','Farklı kullanıcı segmentlerine farklı özellikler göster')}

    <div class="nqa-grid-2">
      <!-- Yeni test oluştur -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">➕ Yeni A/B Test</div>
        ${_fieldGroup('Test Adı', _input('nqa-ab-name','Yeni Dashboard Tasarımı'))}
        ${_fieldGroup('Açıklama', _textarea('nqa-ab-desc','Test ne hakkında?','',2))}
        ${_fieldGroup('Özellik Bayrağı (feature flag)', _input('nqa-ab-flag','new_dashboard_v2'))}
        ${_fieldGroup('Hedef Segment', _select('nqa-ab-segment',[
          {v:'all',      l:'Tüm Kullanıcılar'},
          {v:'premium',  l:'Sadece Premium'},
          {v:'new',      l:'Son 7 Günde Kayıt'},
          {v:'percent10',l:'Rastgele %10'},
          {v:'percent50',l:'Rastgele %50'},
        ],'percent50'))}
        ${_fieldGroup('Durum', _select('nqa-ab-status',[
          {v:'active',  l:'🟢 Aktif'},
          {v:'paused',  l:'⏸ Duraklatıldı'},
          {v:'finished',l:'✅ Tamamlandı'},
        ],'active'))}
        ${_btn('➕ Test Oluştur',"NQAdmin._createABTest()",'primary lg')}
      </div>`)}

      <!-- Mevcut testler -->
      <div>
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:10px">📋 Aktif Testler (${tests.length})</div>
        ${tests.length ? tests.map((t,i)=>`
          ${_card(`<div style="padding:13px 15px;margin-bottom:8px">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
              <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                  <span style="font-size:13px;font-weight:700">${esc(t.name)}</span>
                  <span>${_badge(t.status==='active'?'Aktif':t.status==='paused'?'Duraklatıldı':'Tamam', t.status==='active'?'green':t.status==='paused'?'yellow':'grey')}</span>
                </div>
                <div style="font-size:11px;color:var(--t3);margin-bottom:6px">${esc(t.desc||'')}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <span style="font-size:10px;background:var(--c3);color:var(--t2);padding:2px 7px;border-radius:4px;font-family:monospace">${esc(t.flag)}</span>
                  <span style="font-size:10px;color:var(--t3)">→ ${esc(t.segment)}</span>
                  <span style="font-size:10px;color:var(--t3)">${t.created||'—'}</span>
                </div>
              </div>
              <div style="display:flex;gap:5px;flex-shrink:0">
                ${t.status==='active'
                  ? _btn('⏸',`NQAdmin._updateABTest(${i},'paused')`,'yellow')
                  : _btn('▶',`NQAdmin._updateABTest(${i},'active')`,'primary')}
                ${_btn('🗑',`NQAdmin._deleteABTest(${i})`,'danger')}
              </div>
            </div>
            <!-- Basit istatistik göster -->
            <div style="margin-top:10px;background:rgba(255,255,255,.03);border-radius:6px;padding:8px 10px">
              <div style="font-size:11px;color:var(--t3);margin-bottom:4px">Tahmini kapsam</div>
              <div style="font-size:12px;color:var(--tx)">
                ${t.segment==='all'?'Tüm kullanıcılar':t.segment==='premium'?'Premium kullanıcılar':t.segment==='new'?'Son kayıtlar':t.segment==='percent10'?'%10 rastgele':'%50 rastgele'}
              </div>
            </div>
          </div>`)}
        `).join('') : `<div class="nqa-alert info">Henüz A/B test yok. Soldaki formdan oluşturun.</div>`}
      </div>
    </div>

    <!-- Nasıl kullanılır -->
    ${_card(`<div style="padding:16px 18px;margin-top:16px">
      <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">💡 Nasıl Kullanılır?</div>
      <div style="font-size:13px;color:var(--t3);line-height:1.8">
        1. Admin panelinden bir A/B test oluşturun ve feature flag belirleyin (örn: <code style="background:var(--c3);padding:1px 5px;border-radius:3px;color:var(--ac)">new_dashboard_v2</code>)<br>
        2. index.html'de bu flag'i kontrol edin:<br>
        <code style="display:block;background:var(--c3);padding:8px 12px;border-radius:6px;margin:6px 0;color:var(--ac);font-size:12px">const abTests = await NQAdmin.getABTests();<br>if(abTests.includes('new_dashboard_v2') && isInSegment(user, 'percent50')) { /* Yeni tasarım */ }</code>
        3. Sonuçları analiz ederek testi tamamlayın.
      </div>
    </div>`)}`;
}

async function _createABTest() {
  const d = db(); if(!d) return;
  const name = document.getElementById('nqa-ab-name')?.value?.trim();
  if(!name) { toast('Test adı zorunlu','error'); return; }

  const {data:row} = await safeQ(d.from('site_settings').select('value').eq('key','ab_tests').maybeSingle(), {data:{value:'[]'}});
  let tests = []; try { tests = JSON.parse(row?.value||'[]'); } catch(e){}

  tests.unshift({
    name,
    desc:    document.getElementById('nqa-ab-desc')?.value?.trim()||'',
    flag:    (document.getElementById('nqa-ab-flag')?.value||'').trim().replace(/\s+/g,'_').toLowerCase(),
    segment: document.getElementById('nqa-ab-segment')?.value||'percent50',
    status:  document.getElementById('nqa-ab-status')?.value||'active',
    created: new Date().toLocaleDateString('tr'),
  });

  try { await d.from('site_settings').upsert({key:'ab_tests',value:JSON.stringify(tests),updated_at:new Date().toISOString()},{onConflict:'key'}); } catch(e){}
  _audit('create_ab_test',`name=${name}`);
  toast(`"${name}" testi oluşturuldu ✓`,'success');
  ['nqa-ab-name','nqa-ab-desc','nqa-ab-flag'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  _secABTests(document.getElementById('nqa-content'));
}

async function _updateABTest(idx, status) {
  const d = db(); if(!d) return;
  const {data:row} = await safeQ(d.from('site_settings').select('value').eq('key','ab_tests').maybeSingle(), {data:{value:'[]'}});
  let tests = []; try { tests = JSON.parse(row?.value||'[]'); } catch(e){}
  if(tests[idx]) tests[idx].status = status;
  try { await d.from('site_settings').upsert({key:'ab_tests',value:JSON.stringify(tests),updated_at:new Date().toISOString()},{onConflict:'key'}); } catch(e){}
  toast(`Test ${status==='active'?'başlatıldı':'duraklatıldı'}`,'info');
  _secABTests(document.getElementById('nqa-content'));
}

async function _deleteABTest(idx) {
  if(!confirm('Bu testi sil?')) return;
  const d = db(); if(!d) return;
  const {data:row} = await safeQ(d.from('site_settings').select('value').eq('key','ab_tests').maybeSingle(), {data:{value:'[]'}});
  let tests = []; try { tests = JSON.parse(row?.value||'[]'); } catch(e){}
  tests.splice(idx,1);
  try { await d.from('site_settings').upsert({key:'ab_tests',value:JSON.stringify(tests),updated_at:new Date().toISOString()},{onConflict:'key'}); } catch(e){}
  toast('Test silindi','info');
  _secABTests(document.getElementById('nqa-content'));
}

// Dışarıdan çağrılabilir — hangi A/B testler aktif?
async function getABTests() {
  try {
    const d = db(); if(!d) return [];
    const {data} = await d.from('site_settings').select('value').eq('key','ab_tests').maybeSingle();
    const tests = JSON.parse(data?.value||'[]');
    return tests.filter(t=>t.status==='active').map(t=>t.flag);
  } catch(e) { return []; }
}


/* ════════════════════════════════════════════════════════════
   TEMA & GÖRÜNÜM YÖNETİMİ
════════════════════════════════════════════════════════════ */
async function _secTheme(ct) {
  const d = db(); if(!d) return;
  const {data:rows} = await safeQ(d.from('site_settings').select('key,value'));
  const SS = {}; (rows||[]).forEach(r=>SS[r.key]=r.value);

  const currentTheme = SS.default_theme || 'dark';
  const currentLang  = SS.default_lang  || 'en';
  const adminTheme   = localStorage.getItem('nqa_theme') || 'dark';

  ct.innerHTML = `
    ${_ph('🎨 Tema & Görünüm','Admin panel teması, site varsayılanları, dil ayarları')}

    <div class="nqa-grid-2">
      <!-- Admin panel teması -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🖥 Admin Panel Teması</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px">
          ${[
            {id:'dark',     label:'Dark',     bg:'#060910', border:'#00d4aa', text:'#e8edf2', accent:'#00d4aa'},
            {id:'midnight', label:'Midnight', bg:'#0a0a1a', border:'#7c3aed', text:'#e8edf2', accent:'#7c3aed'},
            {id:'forest',   label:'Forest',   bg:'#0a1a0e', border:'#22c55e', text:'#e8edf2', accent:'#22c55e'},
          ].map(t=>`
            <div onclick="NQAdmin._applyAdminTheme('${t.id}')" style="
              cursor:pointer;border-radius:10px;overflow:hidden;
              border:2px solid ${adminTheme===t.id?t.border:'rgba(255,255,255,.1)'};
              transition:all .15s;
            ">
              <div style="background:${t.bg};padding:12px;text-align:center">
                <div style="width:100%;height:32px;background:rgba(255,255,255,.05);border-radius:6px;margin-bottom:6px;
                  border-left:3px solid ${t.accent}"></div>
                <div style="font-size:11px;color:${t.text};font-weight:600">${t.label}</div>
              </div>
            </div>`).join('')}
        </div>
        <div class="nqa-alert info" style="font-size:11px">Admin panel teması sadece tarayıcıda saklanır.</div>
      </div>`)}

      <!-- Site varsayılan teması -->
      ${_card(`<div style="padding:18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">🌐 Site Varsayılan Ayarları</div>
        ${_fieldGroup('Varsayılan Tema', _select('nqa-theme-default',[
          {v:'dark',    l:'🌙 Dark (Varsayılan)'},
          {v:'light',   l:'☀️ Light'},
          {v:'terminal',l:'💻 Terminal'},
        ], currentTheme))}
        ${_fieldGroup('Varsayılan Dil', _select('nqa-lang-default',[
          {v:'en',l:'🇬🇧 English'},
          {v:'tr',l:'🇹🇷 Türkçe'},
          {v:'de',l:'🇩🇪 Deutsch'},
          {v:'fr',l:'🇫🇷 Français'},
          {v:'es',l:'🇪🇸 Español'},
          {v:'ar',l:'🇸🇦 العربية'},
          {v:'zh',l:'🇨🇳 中文'},
          {v:'ja',l:'🇯🇵 日本語'},
        ], currentLang))}
        ${_fieldGroup('Site Logosu Metni', _input('nqa-theme-logo','Nexqual', SS.site_logo_text||'Nexqual'))}
        ${_fieldGroup('Favicon URL', _input('nqa-theme-favicon','https://...favicon.ico', SS.favicon_url||''))}
        ${_fieldGroup('Birincil Renk (hex)', _input('nqa-theme-accent','#00d4aa', SS.primary_color||'#00d4aa'))}
        ${_btn('💾 Kaydet',"NQAdmin._saveThemeSettings()",'primary lg')}
      </div>`)}
    </div>

    <!-- Yazı tipleri ve spacing -->
    ${_card(`<div style="padding:16px 18px;margin-top:14px">
      <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px">📝 Gelişmiş Görünüm</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">
        ${_fieldGroup('Ana Yazı Tipi', _select('nqa-font-main',[
          {v:'Sora',     l:'Sora (Varsayılan)'},
          {v:'Inter',    l:'Inter'},
          {v:'Outfit',   l:'Outfit'},
          {v:'system-ui',l:'System UI'},
        ], SS.font_main||'Sora'))}
        ${_fieldGroup('Kod Yazı Tipi', _select('nqa-font-mono',[
          {v:"'JetBrains Mono'",l:'JetBrains Mono'},
          {v:'monospace',       l:'System Mono'},
          {v:"'Fira Code'",     l:'Fira Code'},
        ], SS.font_mono||"'JetBrains Mono'"))}
        ${_fieldGroup('Border Radius', _select('nqa-border-radius',[
          {v:'4px', l:'Keskin (4px)'},
          {v:'8px', l:'Normal (8px)'},
          {v:'12px',l:'Yuvarlak (12px)'},
          {v:'16px',l:'Çok Yuvarlak (16px)'},
        ], SS.border_radius||'8px'))}
      </div>
      ${_btn('💾 Görünüm Kaydet',"NQAdmin._saveAppearance()",'primary lg')}
    </div>`)}`;
}

const ADMIN_THEMES = {
  dark:     {'--c0':'#060910','--c1':'#0d1117','--c2':'#131920','--c3':'#1a2230','--ac':'#00d4aa','--ab':'#0088ff'},
  midnight: {'--c0':'#0a0a1a','--c1':'#12122a','--c2':'#1a1a38','--c3':'#22224a','--ac':'#7c3aed','--ab':'#6d28d9'},
  forest:   {'--c0':'#0a1a0e','--c1':'#0f2414','--c2':'#162d1a','--c3':'#1e3a24','--ac':'#22c55e','--ab':'#16a34a'},
};

function _applyAdminTheme(themeId) {
  const theme = ADMIN_THEMES[themeId];
  if(!theme) return;
  const panel = document.getElementById('nqa');
  if(!panel) return;
  Object.entries(theme).forEach(([k,v])=>panel.style.setProperty(k,v));
  localStorage.setItem('nqa_theme', themeId);
  toast(`Tema: ${themeId} ✓`,'success');
  // Seçilen tema butonunu güncelle
  _secTheme(document.getElementById('nqa-content'));
}

async function _saveThemeSettings() {
  const d = db(); if(!d) return;
  const upserts = [
    {key:'default_theme',   value:document.getElementById('nqa-theme-default')?.value||'dark'},
    {key:'default_lang',    value:document.getElementById('nqa-lang-default')?.value||'en'},
    {key:'site_logo_text',  value:document.getElementById('nqa-theme-logo')?.value||'Nexqual'},
    {key:'favicon_url',     value:document.getElementById('nqa-theme-favicon')?.value||''},
    {key:'primary_color',   value:document.getElementById('nqa-theme-accent')?.value||'#00d4aa'},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try { await d.from('site_settings').upsert(upserts,{onConflict:'key'}); } catch(e){}
  _audit('save_theme_settings');
  toast('Tema ayarları kaydedildi ✓','success');
}

async function _saveAppearance() {
  const d = db(); if(!d) return;
  const upserts = [
    {key:'font_main',     value:document.getElementById('nqa-font-main')?.value||'Sora'},
    {key:'font_mono',     value:document.getElementById('nqa-font-mono')?.value||"'JetBrains Mono'"},
    {key:'border_radius', value:document.getElementById('nqa-border-radius')?.value||'8px'},
  ].map(r=>({...r,updated_at:new Date().toISOString()}));
  try { await d.from('site_settings').upsert(upserts,{onConflict:'key'}); } catch(e){}
  _audit('save_appearance');
  toast('Görünüm kaydedildi ✓','success');
}

/* ════════════════════════════════════════════════════════════
   HATA LOGLARI
════════════════════════════════════════════════════════════ */
async function _secErrorLogs(ct) {
  // Client-side JS hatalarını yakala
  const errors = JSON.parse(localStorage.getItem('nq_errors')||'[]');
  const d = db();

  // Audit logs'taki hata kayıtları
  const {data:sysErrors} = d ? await safeQ(
    d.from('audit_logs').select('*').ilike('action','%error%').order('ts',{ascending:false}).limit(50)
  ) : {data:[]};

  ct.innerHTML = `
    ${_ph('🐛 Hata Logları','Client-side JS hataları ve sistem hataları')}

    <div style="display:flex;gap:8px;margin-bottom:16px">
      ${_btn('🗑 Client Logları Temizle',"NQAdmin._clearErrorLogs()",'danger')}
      ${_btn('📥 Export',"NQAdmin._exportErrorLogs()",'lg')}
    </div>

    <div class="nqa-grid-2">
      <!-- Client hatalar -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">
          🖥 Client Hataları (${errors.length})
        </div>
        ${errors.length ? errors.slice(0,20).map(e=>`
          <div style="padding:9px 0;border-bottom:1px solid var(--b1)">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
              <div style="flex:1;min-width:0">
                <div style="font-size:12px;font-weight:600;color:var(--ar);margin-bottom:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                  ${esc(e.message||'—')}
                </div>
                <div style="font-size:10.5px;color:var(--t3);font-family:monospace">${esc((e.source||'').slice(0,60))}</div>
                ${e.stack?`<div style="font-size:10px;color:var(--t3);margin-top:3px;font-family:monospace;white-space:pre-wrap;overflow:hidden;max-height:40px">${esc(e.stack.slice(0,150))}</div>`:''}
              </div>
              <div style="font-size:10px;color:var(--t3);white-space:nowrap">${e.time||'—'}</div>
            </div>
          </div>`).join('') : `<div class="nqa-alert ok">✅ Client hata logu temiz!</div>`}
      </div>`)}

      <!-- Sistem hataları (audit log'dan) -->
      ${_card(`<div style="padding:16px 18px">
        <div style="font-size:13px;font-weight:600;color:var(--t2);margin-bottom:12px">
          ⚙️ Sistem Hata Kayıtları (${sysErrors?.length||0})
        </div>
        ${(sysErrors||[]).length ? (sysErrors||[]).map(e=>`
          <div style="padding:9px 0;border-bottom:1px solid var(--b1)">
            <div style="font-size:12px;font-weight:600;color:var(--ar)">${esc(e.action||'—')}</div>
            <div style="font-size:11px;color:var(--t3);margin-top:2px">${esc(e.detail||'—')}</div>
            <div style="font-size:10px;color:var(--t3)">${e.ts?new Date(e.ts).toLocaleString('tr'):'—'}</div>
          </div>`).join('') : `<div class="nqa-alert ok">✅ Sistem hata kaydı yok.</div>`}
      </div>`)}
    </div>`;

  // Hata yakalayıcıyı kur (sayfa bazlı)
  if(!window._nqaErrorListenerActive) {
    window._nqaErrorListenerActive = true;
    window.addEventListener('error', (e) => {
      const errs = JSON.parse(localStorage.getItem('nq_errors')||'[]');
      errs.unshift({
        message: e.message,
        source:  e.filename,
        line:    e.lineno,
        col:     e.colno,
        stack:   e.error?.stack,
        time:    new Date().toLocaleString('tr'),
      });
      localStorage.setItem('nq_errors', JSON.stringify(errs.slice(0,50)));
    });
    window.addEventListener('unhandledrejection', (e) => {
      const errs = JSON.parse(localStorage.getItem('nq_errors')||'[]');
      errs.unshift({
        message: 'Unhandled Promise Rejection: '+(e.reason?.message||String(e.reason)),
        source:  'promise',
        time:    new Date().toLocaleString('tr'),
      });
      localStorage.setItem('nq_errors', JSON.stringify(errs.slice(0,50)));
    });
  }
}

function _clearErrorLogs() {
  localStorage.removeItem('nq_errors');
  toast('Hata logları temizlendi','info');
  _secErrorLogs(document.getElementById('nqa-content'));
}

function _exportErrorLogs() {
  const errors = JSON.parse(localStorage.getItem('nq_errors')||'[]');
  const blob = new Blob([JSON.stringify(errors,null,2)],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `nexqual-errors-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

/* ════════════════════════════════════════════════════════════
   HIZLI AKSİYONLAR — Klavye kısayolları
════════════════════════════════════════════════════════════ */
function _initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if(!document.getElementById('nqa')) return;
    // Ctrl+K — global arama
    if((e.ctrlKey||e.metaKey) && e.key==='k') {
      e.preventDefault();
      document.getElementById('nqa-gsearch')?.focus();
      return;
    }
    // Escape — arama kapat
    if(e.key==='Escape') {
      document.getElementById('nqa-gsearch-results').style.display='none';
      document.getElementById('nqa-gsearch').value='';
      return;
    }
    // Ctrl+1..9 — hızlı bölüm geçişi
    if(e.ctrlKey && !e.shiftKey && !e.altKey && e.key>='1' && e.key<='9') {
      e.preventDefault();
      const shortcuts = ['dashboard','users','posts','whales','alarms','emails','settings','auditlogs','backup'];
      const sec = shortcuts[parseInt(e.key)-1];
      if(sec) _go(sec);
      return;
    }
    // Ctrl+R — refresh
    if((e.ctrlKey||e.metaKey) && e.key==='r' && document.getElementById('nqa')) {
      e.preventDefault();
      _refreshSection();
    }
  });
}

return {
  open, close,
  _go, _refreshSection, _gsearch,
  // Users
  _openUserModal, _openUserDetail, _quickEmail, _selectAllUsers, _updateBulkToolbar, _bulkAction, _saveUser, _deleteUser, _resetUserPassword, _exportUsers,
  _setAdmin, _toggleSuspend, _filterUsers, _loadUsersTable,
  // Gamification
  _giveXP,
  // Posts
  _filterPosts, _editPost, _savePost, _pinPost, _deletePost, _deleteComment, _exportPosts,
  _filterChat, _deleteChatMsg, _clearAllChat,
  _filterComments,
  _resolvePrediction, _deletePrediction,
  _deleteMessage, _filterMessages,
  _clearPollVotes,
  // Signals
  _deleteSignal,
  // Companies
  _saveCompany, _deleteCompany,
  // Pages
  _openPageEditor, _deletePage, _savePage,
  _peAddBlock, _peRemoveBlock, _peMoveBlock, _peRenderBlocks,
  get _editorBlocks(){return _editorBlocks;},
  set _editorBlocks(v){_editorBlocks=v;},
  // CMS
  _saveCMSPages, _saveSEO, _saveAnnouncement,
  // Whales
  _whaleSwitchTab, _whaleForm, _whaleSave, _whaleDelete,
  // Alarms
  _resetAlarm, _deleteAlarm, _resetAllAlarms, _deleteTriggered,
  // Portfolio
  _deletePortRow,
  // APIs
  _saveCacheSettings,
  // Monetize
  _cancelSub, _renewSub,
  // Emails
  _fillEmailTpl, _sendBulk, _sendSingle,
  // Reports
  _closeReport, _clearReports,
  // Security
  _addBlacklist, _removeBlacklist, _toggleSetting,
  // Audit
  _exportAuditLogs,
  // Backup
  _takeFullBackup, _backupTable, _backupWhales, _previewRestore, _doRestore,
  // Settings
  _saveGeneralSettings, _saveIntegrations, _saveXPRules, _clearPosts, _clearAlarmHistory,
  // Helpers (exposed for custom use)
  _clearDashCache, _toggleMobileMenu, _closeMobileMenu, _updateLiveChart,
  _resetUserXP, _resetAllStreaks, _recalcLevels, _giveTop3Badge,
  _saveWebhookSettings, _saveWebhookTrigger, _testWebhook, _sendManualWebhook, _fireWebhook, _triggerWebhook,
  _createABTest, _updateABTest, _deleteABTest, getABTests,
  _applyAdminTheme, _saveThemeSettings, _saveAppearance,
  _clearErrorLogs, _exportErrorLogs, _showKeyboardHelp,
  _sortUsers, _loadUsersTable, _pager,
  _setBadge, _audit, _modal, _btn, esc, fmtNum, fmtDate, ago, db,
};

})(); // End NQAdmin IIFE
