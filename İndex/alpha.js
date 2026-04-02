/* ============================================================
   NEXQUAL — ALPHA MODULE v2.2

   ENTEGRASYON:
// 1) Before </body> in index.html:
      <script src="signal.js"></script>
      <script src="alpha.js"></script>   ← after signal.js

   2) Add to nav:
      <span class="nl" onclick="nav('alpha')">🌑 Alpha</span>

   3) Page div:
      <div id="page-alpha" class="page"></div>

   4) Add to nav() function:
      else if(page==='alpha'){ NQAlpha.render($('page-alpha')); }

   5) after submitSignal() in signal.js:
      NQAlpha.onNewSignal(sig);

// CONTENTS:
// 1. Verified Alpha Feed     — premium signals from verified analysts
// 2. Alpha Leaks             — institutional dark pool + options flow real-time
// 3. Nexqual Intelligence    — community data visualization
// 4. Mentor Market           — community groups from verified analysts
// 5. The Reckoning           — annual community report (viral + PR)
// 6. Alert Engine            — AI-powered smart alerts
// 7. Portfolio X-Ray         — portfolio risk analysis + correlation matrix
============================================================ */

const NQAlpha = (() => {

  /* ══════════════════════════════════════════════════════════
     LOCAL STORAGE
  ══════════════════════════════════════════════════════════ */
  function _esc(s) {
    return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
  }

  const LS = {
    get:  k     => { try { return JSON.parse(localStorage.getItem('nqa_'+k)||'null'); } catch(e){return null;} },
    set:  (k,v) => localStorage.setItem('nqa_'+k, JSON.stringify(v)),
    push: (k,x) => { const a=LS.get(k)||[]; a.unshift(x); LS.set(k,a.slice(0,500)); },
  };

  /* ══════════════════════════════════════════════════════════
// PLAN SYSTEM
// All features free
  ══════════════════════════════════════════════════════════ */
  // All features open to everyone
  const FEATURES = [
    'Dark pool & options flow tracking 🌑',
    'Win rate verified analyst signals ✅',
    'Community mentor groups 🎓',
    'Portfolio risk analysis 🔬',
    'Annual Reckoning report 📊',
    'Community sentiment data 🧠',
  ];

  /* ══════════════════════════════════════════════════════════
     USER PLAN — localStorage for now, migrate to Supabase
  ══════════════════════════════════════════════════════════ */
  function getUserPlan() {
    // TODO: Fetch from Supabase — sb.from('subscriptions').select().eq('user_id', S.user.id)
    return 'free'; // Single plan for now — open to all
  }

  function isPro()           { return true; } // Free for everyone for now
  function isInstitutional() { return true; } // Free for everyone for now

  function requirePro(cb) { cb(); } // All features free

  function requireInstitutional(cb) { cb(); }

  /* ══════════════════════════════════════════════════════════
     SEED DATA
  ══════════════════════════════════════════════════════════ */

  // 1. Alpha Leaks — dark pool + options flow
  const ALPHA_LEAKS = [
    {
      id:'al001', type:'darkpool', ts:Date.now()-3600000*2,
      ticker:'NVDA', side:'BUY', size:'$847M', pct:62,
      exchange:'SIGMA X2', price:142.30,
      note:'Dark pool buy volume 340% above 3-day average. Institutional accumulation signal.',
      confidence:91, tags:['dark pool','institutional','accumulation'],
    },
    {
      id:'al002', type:'options', ts:Date.now()-3600000*4,
      ticker:'META', side:'CALL', size:'$124M', strike:600, expiry:'2026-06-20',
      price:9.40, oi:48200, vol:892000,
      note:'Unusual call sweep. $600 strike June — large institutional bet. Gamma squeeze potential.',
      confidence:84, tags:['options','unusual','gamma'],
    },
    {
      id:'al003', type:'darkpool', ts:Date.now()-3600000*6,
      ticker:'TSLA', side:'SELL', size:'$312M', pct:38,
      exchange:'IEX', price:247.80,
      note:'Hedge fund position reduction. Insider sell + dark pool overlap. Be careful.',
      confidence:77, tags:['dark pool','distribution','hedge fund'],
    },
    {
      id:'al004', type:'options', ts:Date.now()-3600000*8,
      ticker:'AMZN', side:'PUT', size:'$67M', strike:185, expiry:'2026-04-18',
      price:3.20, oi:28900, vol:342000,
      note:'Put sweep before earnings. Hedging or directional bet? Volume being analyzed.',
      confidence:62, tags:['options','put','earnings hedge'],
    },
    {
      id:'al005', type:'congress', ts:Date.now()-86400000,
      ticker:'PLTR', side:'BUY', size:'$1M-$5M', member:'Mark Kelly',
      party:'Democrat', state:'AZ',
      note:'Senator Kelly bought $PLTR. Defense budget committee member. Before government AI contract news?',
      confidence:70, tags:['congress','political','defense'],
    },
    {
      id:'al006', type:'insider', ts:Date.now()-86400000*2,
      ticker:'GOOG', side:'SELL', size:'$28.4M', person:'Sundar Pichai',
      title:'CEO', shares:18400,
      note:'CEO planned sale (10b5-1). Looks routine — but timing before Antitrust case is noteworthy.',
      confidence:55, tags:['insider','CEO','planned sale'],
    },
    {
      id:'al007', type:'darkpool', ts:Date.now()-3600000*12,
      ticker:'MSFT', side:'BUY', size:'$1.2B', pct:71,
      exchange:'LIQUIDNET', price:388.50,
      note:'Largest dark pool buy this week. Index rebalancing or strategic accumulation? Volume being analyzed.',
      confidence:88, tags:['dark pool','institutional','index'],
    },
  ];

  // 2. Verified Alpha Feed — analysts with 65%+ win rate only
  const VERIFIED_ALPHA = [
    {
      id:'va001', userName:'AlphaHunter', winRate:0.81, nqScore:921, tier:'Platinum',
      ticker:'META', position:'Long 🐂', conviction:5, skinInGame:true,
      thesis:'Dark pool 57% + RSI 17.22 + Llama 4 momentum. This combination has historically worked 82% of the time. $650 target in 6 weeks.',
      entry:568, target:650, stopLoss:530, upside:'+14.4%',
      createdAt:Date.now()-86400000, agrees:94, comments:27,
      track:'23/28 correct · Last 90 days: +31.4% 🏆',
    },
    {
      id:'va002', userName:'QuantEdge', winRate:0.74, nqScore:884, tier:'Gold',
      ticker:'NVDA', position:'Long 🐂', conviction:5, skinInGame:true,
      thesis:'Blackwell shipments accelerating. Norges Bank $51.38B position. Data center capex supercycle. Supply/demand imbalance continues through Q2.',
      entry:142, target:180, stopLoss:128, upside:'+26.8%',
      createdAt:Date.now()-86400000*2, agrees:54, comments:14,
      track:'28/38 correct · Last 90 days: +18.7% 📈',
    },
    {
      id:'va003', userName:'WhalePulse', winRate:0.71, nqScore:798, tier:'Gold',
      ticker:'MSFT', position:'Long 🐂', conviction:4, skinInGame:true,
      thesis:'"Vibecoding" enterprise penetration confirmed. Azure AI growth accelerating. Copilot seat growth QoQ +34%. Margin expansion continuing.',
      entry:388, target:450, stopLoss:360, upside:'+16.0%',
      createdAt:Date.now()-86400000*3, agrees:48, comments:19,
      track:'31/44 correct · Last 90 days: +22.1% 💪',
    },
  ];

  // 3. Mentor Groups
  const MENTOR_GROUPS = [
    {
      id:'mg001', name:'AlphaHunter Premium Room', host:'AlphaHunter',
      winRate:0.81, nqScore:921, members:347, maxMembers:500,
      description:'2 live sessions weekly, daily pre-market brief, dark pool alerts.',
      nextSession:'Tomorrow 09:00', tags:['dark pool','options','swing'],
      avatar:'AH',
    },
    {
      id:'mg002', name:'QuantEdge NVDA Desk', host:'QuantEdge',
      winRate:0.74, nqScore:884, members:189, maxMembers:250,
      description:'Semiconductor and AI sector only. Weekly deep dive + earnings analysis.',
      nextSession:'Monday 10:00', tags:['semiconductors','AI','earnings'],
      avatar:'QE',
    },
    {
      id:'mg003', name:'MacroShark Macro Lab', host:'MacroShark',
      winRate:0.67, nqScore:762, members:521, maxMembers:750,
      description:'Fed, DXY, yields. Stock selection in macro context. Monthly scenario analysis.',
      nextSession:'Thursday 19:00', tags:['macro','fed','rates'],
      avatar:'MS',
    },
  ];

  // 4. Portfolio X-Ray — sample correlation
  const DEMO_PORTFOLIO = [
    {sym:'NVDA', weight:35, beta:1.82, sector:'Tech'},
    {sym:'META', weight:25, beta:1.34, sector:'Tech'},
    {sym:'TSLA', weight:20, beta:2.11, sector:'Consumer'},
    {sym:'AMZN', weight:15, beta:1.24, sector:'Tech'},
    {sym:'BTC',  weight:5,  beta:2.89, sector:'Crypto'},
  ];

  /* ══════════════════════════════════════════════════════════
     MAIN RENDER
  ══════════════════════════════════════════════════════════ */
  function render(container) {
    if (!container) return;
    container.innerHTML = `
      <div style="max-width:1140px;margin:0 auto;padding:16px 16px 100px">

        <!-- HEADER -->
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:12px;padding-top:6px">
          <div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <div style="font-size:24px;font-weight:800;letter-spacing:-0.5px">🌑 Alpha</div>
            </div>
            <div style="font-size:12px;color:var(--text2);margin-top:3px">
        Hedge fund level tools — completely free.
            </div>
          </div>
          
        </div>

        <!-- PLAN CARDS -->
        

        <!-- TABS -->
        <div class="tabs" style="margin-bottom:20px" id="nqa-tabs">
          <div class="tab active" onclick="NQAlpha.setTab('leaks',this)">🌑 Alpha Leaks</div>
          <div class="tab" onclick="NQAlpha.setTab('verified',this)">✅ Verified Alpha</div>
          <div class="tab" onclick="NQAlpha.setTab('mentor',this)">🎓 Mentor Market</div>
          <div class="tab" onclick="NQAlpha.setTab('xray',this)">🔬 Portfolio X-Ray</div>
          <div class="tab" onclick="NQAlpha.setTab('reckoning',this)">📊 Reckoning</div>
          <div class="tab" onclick="NQAlpha.setTab('intelligence',this)">🧠 Intelligence</div>
        </div>

        <div id="nqa-content"></div>
      </div>

      <!-- MODALS -->
      <div id="nqa-mentor-modal" style="display:none;position:fixed;inset:0;z-index:400;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);align-items:center;justify-content:center;padding:16px"></div>
      <div id="nqa-xray-modal" style="display:none;position:fixed;inset:0;z-index:400;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);align-items:center;justify-content:center;padding:16px;overflow-y:auto"></div>
    `;

    _renderTab('leaks');
  }

  // _renderPlanCards removed — all features are free

  /* ══════════════════════════════════════════════════════════
     TAB ROUTER
  ══════════════════════════════════════════════════════════ */
  function setTab(tab, el) {
    document.querySelectorAll('#nqa-tabs .tab').forEach(t=>t.classList.remove('active'));
    if (el) el.classList.add('active');
    _renderTab(tab);
  }

  function _renderTab(tab) {
    const el = document.getElementById('nqa-content');
    if (!el) return;
    const tabs = {
      leaks:        () => _renderAlphaLeaks(el),
      verified:     () => _renderVerifiedAlpha(el),
      mentor:       () => _renderMentorMarket(el),
      xray:         () => _renderPortfolioXRay(el),
      reckoning:    () => _renderReckoning(el),
      intelligence: () => _renderIntelligence(el),
    };
    (tabs[tab] || tabs.alpha)();
  }

  /* ══════════════════════════════════════════════════════════
     1. ALPHA LEAKS 🌑
     Dark pool + options flow + congress + insider
  ══════════════════════════════════════════════════════════ */
  function _renderAlphaLeaks(el) {
    
    const leaks = ALPHA_LEAKS;

    const typeIcon  = {darkpool:'🌑', options:'📊', congress:'🏛', insider:'👤'};
    const typeLabel = {darkpool:'Dark Pool', options:'Options Flow', congress:'Congress', insider:'Insider'};
    const typeColor = {darkpool:'#a78bfa', options:'#0088ff', congress:'#ffd166', insider:'#ff6b35'};
    const sideColor = {BUY:'#00d4aa', SELL:'#ff4d6d', CALL:'#00d4aa', PUT:'#ff4d6d'};

    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-size:16px;font-weight:700">🌑 Alpha Leaks</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px">Dark pool · Options flow · Congress · Insider transactions</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap" id="nqa-leak-filters">
          ${['All','darkpool','options','congress','insider'].map((f,i)=>`
          <button onclick="NQAlpha.filterLeaks('${f}')"
            style="background:${i===0?'rgba(0,212,170,0.1)':'var(--bg3)'};border:1px solid ${i===0?'rgba(0,212,170,0.3)':'var(--border2)'};border-radius:20px;padding:4px 12px;font-size:11.5px;font-weight:600;color:${i===0?'var(--accent)':'var(--text2)'};cursor:pointer"
            data-filter="${f}">
            ${f==='All'?'All':typeIcon[f]+' '+typeLabel[f]}
          </button>`).join('')}
        </div>
      </div>

      <div id="nqa-leaks-list">
        ${leaks.map((leak, idx) => {
          const blurred = false;
          return `
          <div class="card" style="margin-bottom:12px;position:relative;${blurred?'filter:blur(4px);pointer-events:none;user-select:none':''}">
            <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:10px;flex-wrap:wrap">
              <div style="background:${typeColor[leak.type]}18;border:1px solid ${typeColor[leak.type]}40;border-radius:8px;padding:6px 10px;flex-shrink:0;text-align:center">
                <div style="font-size:16px">${typeIcon[leak.type]}</div>
                <div style="font-size:9px;font-weight:700;color:${typeColor[leak.type]};text-transform:uppercase;margin-top:2px">${typeLabel[leak.type]}</div>
              </div>
              <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
                  <span onclick="if(typeof NQSignal!=='undefined')NQSignal.filterByTicker('${leak.ticker}');if(typeof nav==='function')nav('signal')"
                    style="font-size:18px;font-weight:900;font-family:monospace;color:${sideColor[leak.side]||'var(--accent)'};cursor:pointer">$${leak.ticker}</span>
                  <span style="font-size:12px;font-weight:700;padding:2px 9px;border-radius:4px;background:${(sideColor[leak.side]||'var(--accent)')}18;color:${sideColor[leak.side]||'var(--accent)'}">
                    ${leak.side} ${leak.side==='BUY'||leak.side==='CALL'?'🐂':'🐻'}
                  </span>
                  <span style="font-size:13px;font-weight:700;color:var(--text)">${leak.size}</span>
                  ${leak.pct ? `<span style="font-size:11px;color:var(--text3)">Volume ${leak.pct}%</span>` : ''}
                  ${leak.strike ? `<span style="font-size:11px;color:var(--text3)">Strike: $${leak.strike} · ${leak.expiry}</span>` : ''}
                </div>
                <div style="font-size:11px;color:var(--text3)">${_ago(leak.ts)} · ${leak.exchange||leak.member||leak.person||''}</div>
              </div>
              <!-- Confidence meter -->
              <div style="text-align:center;flex-shrink:0">
                <div style="font-size:18px;font-weight:800;color:${leak.confidence>=80?'#00d4aa':leak.confidence>=60?'#ffd166':'#ff6b35'}">${leak.confidence}</div>
                <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px">Confidence</div>
              </div>
            </div>

            <!-- Not -->
            <div style="background:var(--bg3);border-radius:8px;padding:10px 14px;font-size:13px;color:var(--text2);line-height:1.7;margin-bottom:10px;border-left:3px solid ${typeColor[leak.type]}">
              ${_esc(leak.note)}
            </div>

            <!-- Tags + Aksiyon -->
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              ${(leak.tags||[]).map(t=>`<span style="font-size:10px;font-weight:600;padding:2px 7px;border-radius:3px;background:var(--bg3);color:var(--text3)">${t}</span>`).join('')}
              <div style="margin-left:auto;display:flex;gap:6px">
                <button onclick="if(typeof nav==='function'){nav('signal');}if(typeof NQSignal!=='undefined')NQSignal.filterByTicker('${leak.ticker}')"
                  style="background:none;border:1px solid var(--border2);border-radius:8px;padding:5px 10px;font-size:11px;font-weight:600;color:var(--text2);cursor:pointer">
        ⚡ Open Signal
                </button>
                <button onclick="NQAlpha.setAlertOnLeak('${leak.ticker}','${leak.side}')"
                  style="background:rgba(0,212,170,0.08);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:5px 10px;font-size:11px;font-weight:600;color:var(--accent);cursor:pointer">
                  🔔 Alarm
                </button>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>

      `;
  }

  function filterLeaks(type) {
    const list = document.getElementById('nqa-leaks-list');
    if (!list) return;
    // Update filter buttons
    document.querySelectorAll('[data-filter]').forEach(btn => {
      const isActive = btn.dataset.filter === type;
      btn.style.background    = isActive ? 'rgba(0,212,170,0.1)' : 'var(--bg3)';
      btn.style.borderColor   = isActive ? 'rgba(0,212,170,0.3)' : 'var(--border2)';
      btn.style.color         = isActive ? 'var(--accent)' : 'var(--text2)';
    });
    // Filter cards
    const leaks = type==='All' ? ALPHA_LEAKS : ALPHA_LEAKS.filter(l=>l.type===type);
    // Show/hide only cards within the list
    const cards = list.querySelectorAll('.card');
    cards.forEach((card, idx) => {
      const leak = ALPHA_LEAKS[idx];
      if (!leak) return;
      card.style.display = (type==='All' || leak.type===type) ? '' : 'none';
    });
  }

  function setAlertOnLeak(ticker, side) {
    _toast(`🔔 $${ticker} alarm set for ${side}!`, 'success');
    // index.html'deki alarm sistemine bağlan
    if (typeof nav === 'function') nav('alarms');
  }

  /* ══════════════════════════════════════════════════════════
     2. VERIFIED ALPHA ✅
        Exclusive signals from analysts with Win Rate 65%+
  ══════════════════════════════════════════════════════════ */
  function _renderVerifiedAlpha(el) {
    
    const tiers = {Platinum:'#a78bfa', Gold:'#ffd166', Silver:'#8b96a3'};

    el.innerHTML = `
      <div style="margin-bottom:20px">
        <div style="font-size:16px;font-weight:700;margin-bottom:6px">✅ Verified Alpha Feed</div>
          <div style="font-size:12.5px;color:var(--text2)">Only analysts with Win Rate 65%+ and 20+ predictions. Algorithm selects, community verifies.</div>
      </div>

        <!-- Tier descriptions -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:20px">
        ${[['🏆','Platinum','80%+ win, 50+ predictions'],['🥇','Gold','70%+ win, 30+ predictions'],['🥈','Silver','65%+ win, 20+ predictions']].map(([icon,tier,desc])=>`
        <div style="background:var(--bg2);border:1px solid ${tiers[tier]}40;border-radius:10px;padding:12px;text-align:center">
          <div style="font-size:18px;margin-bottom:4px">${icon}</div>
          <div style="font-size:13px;font-weight:700;color:${tiers[tier]}">${tier}</div>
          <div style="font-size:11px;color:var(--text3);margin-top:3px">${desc}</div>
        </div>`).join('')}
      </div>

      ${VERIFIED_ALPHA.map((sig, idx) => {
        const blurred = false;
        const tierColor = tiers[sig.tier] || '#00d4aa';
        return `
        <div class="card" style="margin-bottom:14px;border-color:${tierColor}30;position:relative;${blurred?'filter:blur(5px);pointer-events:none;user-select:none':''}">
          <!-- Tier badge -->
          <div style="position:absolute;top:14px;right:14px;background:${tierColor}18;border:1px solid ${tierColor}40;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:700;color:${tierColor}">
            ${sig.tier==='Platinum'?'🏆':'🥇'} ${sig.tier}
          </div>

          <!-- User -->
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-right:90px">
            <div style="width:40px;height:40px;border-radius:50%;background:${_av(sig.userName)};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#060910;flex-shrink:0;position:relative">
              ${sig.userName.slice(0,2).toUpperCase()}
              <div style="position:absolute;bottom:-1px;right:-1px;width:15px;height:15px;border-radius:50%;background:#0088ff;display:flex;align-items:center;justify-content:center;font-size:8px;border:2px solid var(--bg2)">✓</div>
            </div>
            <div>
              <div style="font-weight:700;font-size:13.5px">${sig.userName}</div>
              <div style="font-size:11px;color:var(--text3)">${sig.track}</div>
            </div>
          </div>

          <!-- Ticker + Pozisyon -->
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
            <span style="font-size:20px;font-weight:900;font-family:monospace;color:#00d4aa">$${sig.ticker}</span>
            <span style="font-size:11px;font-weight:700;padding:3px 10px;border-radius:4px;background:rgba(0,212,170,0.12);color:#00d4aa">🐂 LONG</span>
            <span style="font-size:11px;font-weight:700;color:#00d4aa">${sig.upside}</span>
            ${sig.skinInGame ? `<span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;background:rgba(167,139,250,0.12);color:#a78bfa">🎯 Skin In</span>` : ''}
          </div>

          <!-- Thesis -->
          <div style="font-size:13.5px;line-height:1.8;color:var(--text2);background:var(--bg3);border-radius:8px;padding:12px 14px;border-left:3px solid ${tierColor};margin-bottom:12px">
            ${_esc(sig.thesis)}
          </div>

          <!-- Fiyatlar -->
          <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
            <div style="background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:7px;padding:6px 12px">
              <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px">Entry</div>
              <div style="font-family:monospace;font-size:13px;font-weight:700">$${sig.entry}</div>
            </div>
            <div style="background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.2);border-radius:7px;padding:6px 12px">
              <div style="font-size:9px;color:var(--accent);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px">Target</div>
              <div style="font-family:monospace;font-size:13px;font-weight:700;color:var(--accent)">$${sig.target}</div>
            </div>
            <div style="background:rgba(255,77,109,0.06);border:1px solid rgba(255,77,109,0.2);border-radius:7px;padding:6px 12px">
              <div style="font-size:9px;color:var(--red);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px">Stop</div>
              <div style="font-family:monospace;font-size:13px;font-weight:700;color:var(--red)">$${sig.stopLoss}</div>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button onclick="if(typeof nav==='function')nav('signal')"
              style="flex:1;background:rgba(0,212,170,0.08);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:9px;font-size:12.5px;font-weight:700;color:var(--accent);cursor:pointer">
        ⚡ View Signal
            </button>
            <button onclick="NQAlpha.copyAlpha('${sig.id}')"
              style="background:none;border:1px solid var(--border2);border-radius:8px;padding:9px 14px;font-size:12.5px;font-weight:700;color:var(--text2);cursor:pointer">
        🔗 Share
            </button>
          </div>
        </div>`;
      }).join('')}

      `;
  }

  function copyAlpha(id) {
    const url = `${window.location.origin}${window.location.pathname}#alpha/${id}`;
    navigator.clipboard?.writeText(url).catch(()=>{});
    _toast('🔗 Verified Alpha link copied!', 'success');
  }

  /* ══════════════════════════════════════════════════════════
     3. MENTOR MARKET 🎓
  ══════════════════════════════════════════════════════════ */
  function _renderMentorMarket(el) {
    

    el.innerHTML = `
      <div style="margin-bottom:20px">
        <div style="font-size:16px;font-weight:700;margin-bottom:6px">🎓 Mentor Market</div>
          <div style="font-size:12.5px;color:var(--text2)">Private groups of verified analysts. Proven performance, not guru culture.</div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px">
        ${MENTOR_GROUPS.map(g => {
          const fullPct = Math.round((g.members/g.maxMembers)*100);
          const canJoin = true;
          return `
          <div class="card" style="display:flex;flex-direction:column;gap:0">
            <!-- Header -->
            <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:14px">
              <div style="width:44px;height:44px;border-radius:50%;background:${_av(g.host)};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#060910;flex-shrink:0">${g.avatar}</div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:700;font-size:14px;line-height:1.3">${g.name}</div>
                <div style="font-size:11.5px;color:var(--text3);margin-top:2px">
                  <span style="color:${g.winRate>=0.75?'#00d4aa':'#ffd166'}">Win ${Math.round(g.winRate*100)}%</span> ·
                  NQ <span style="color:var(--accent)">${g.nqScore}</span>
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0">
                <div style="font-size:18px;font-weight:800">$Free</div>
                <div style="font-size:10px;color:var(--accent)">Free</div>
              </div>
            </div>

            <div style="font-size:12.5px;color:var(--text2);line-height:1.65;margin-bottom:12px">${_esc(g.description)}</div>

            <!-- Tags -->
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px">
              ${g.tags.map(t=>`<span style="font-size:10px;font-weight:600;padding:2px 7px;border-radius:3px;background:var(--bg3);color:var(--text3)">${t}</span>`).join('')}
            </div>

            <!-- Doluluk + Sonraki session -->
            <div style="margin-bottom:12px">
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text3);margin-bottom:4px">
            <span>👥 ${g.members}/${g.maxMembers} members</span>
                <span style="color:${fullPct>=90?'var(--red)':'var(--text3)'}">%${fullPct} full</span>
              </div>
              <div style="height:4px;background:rgba(255,255,255,0.07);border-radius:4px;overflow:hidden">
                <div style="width:${fullPct}%;height:100%;background:${fullPct>=90?'var(--red)':fullPct>=70?'#ffd166':'var(--accent)'};border-radius:4px"></div>
              </div>
              <div style="font-size:11px;color:var(--accent);margin-top:6px">📅 Next session: ${g.nextSession}</div>
            </div>

            <button onclick="NQAlpha.openMentorGroup('${g.id}')"
              style="width:100%;background:${canJoin?'linear-gradient(135deg,#00d4aa,#0088ff)':'var(--bg3)'};border:${canJoin?'none':'1px solid var(--border2)'};border-radius:8px;padding:10px;font-size:13px;font-weight:700;color:${canJoin?'#060910':'var(--text2)'};cursor:pointer">
              ${fullPct>=100?'🔒 Full — Join Waitlist':'Join Group'}
            </button>
          </div>`;
        }).join('')}
      </div>

      <!-- Mentor Ol CTA -->
      <div style="margin-top:24px;padding:24px;background:linear-gradient(135deg,rgba(167,139,250,0.06),rgba(0,136,255,0.04));border:1px solid rgba(167,139,250,0.2);border-radius:14px;text-align:center">
        <div style="font-size:16px;font-weight:700;margin-bottom:8px">🎓 Become a Mentor</div>
          <div style="font-size:13px;color:var(--text2);max-width:400px;margin:0 auto 16px">You can open a group if you have Win Rate 65%+ and 20+ predictions. Nexqual takes 20%, the rest is yours.</div>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:16px;font-size:12px;color:var(--text2)">
            <span>✓ Track record shown automatically</span>
          <span>✓ No fake gurus allowed</span>
            <span>✓ Nexqual payment infrastructure</span>
        </div>
        <button onclick="NQAlpha.openBecomeMentor()"
          style="background:rgba(167,139,250,0.12);border:1px solid rgba(167,139,250,0.3);border-radius:8px;padding:11px 24px;font-size:13px;font-weight:700;color:#a78bfa;cursor:pointer">
            Become a Mentor →
        </button>
      </div>`;
  }

  function openMentorGroup(groupId) {
    requirePro(() => {
      const g = MENTOR_GROUPS.find(x => x.id === groupId);
      if (!g) return;
      const overlay = document.getElementById('nqa-mentor-modal');
      if (!overlay) return;
      overlay.style.display = 'flex';
      overlay.innerHTML = `
        <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:460px;position:relative">
          <button onclick="document.getElementById('nqa-mentor-modal').style.display='none'" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
          <div style="font-size:18px;font-weight:800;margin-bottom:4px">${g.name}</div>
          <div style="font-size:12px;color:var(--text2);margin-bottom:20px">@${g.host} · Win ${Math.round(g.winRate*100)}% · NQ ${g.nqScore}</div>
          <div style="background:var(--bg3);border-radius:10px;padding:16px;margin-bottom:20px">
            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px">
              <span style="color:var(--text2)">Monthly Fee</span>
              <strong>$Free</strong>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px">
              <span style="color:var(--text2)">Members</span>
              <strong>${g.members}/${g.maxMembers}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:13px">
              <span style="color:var(--text2)">Next session</span>
              <strong style="color:var(--accent)">${g.nextSession}</strong>
            </div>
          </div>
          <div style="font-size:12px;color:var(--text3);text-align:center;margin-bottom:14px">
            Free to join. Sessions are held live via Discord or Zoom.
          </div>
          <button onclick="document.getElementById('nqa-mentor-modal').style.display='none';NQAlpha._toast('Welcome! Check your notifications for group details.','success')"
            style="width:100%;background:linear-gradient(135deg,#00d4aa,#0088ff);border:none;border-radius:8px;padding:12px;font-size:14px;font-weight:700;color:#060910;cursor:pointer">
            Join Group — Free
          </button>
        </div>`;
      overlay.onclick = e => { if (e.target === overlay) overlay.style.display = 'none'; };
    });
  }

  function openBecomeMentor() {
    requirePro(() => {
      const mySignals = (typeof LS !== 'undefined' ? LS.get('signals') : null) || [];
      const wins = mySignals.filter(s => s.outcome === 'win').length;
      const total = mySignals.filter(s => s.outcome).length;
      const wr = total > 0 ? wins / total : 0;
      const eligible = wr >= 0.65 && total >= 20;
      _toast(eligible
        ? `✅ You qualify as a mentor! (Win Rate: ${Math.round(wr*100)}%) Application being processed...`
        : `❌ Not enough yet. Required: Win Rate 65%+, 20+ predictions. Current: ${Math.round(wr*100)}% · ${total} predictions.`,
        eligible ? 'success' : 'error'
      );
    });
  }

  /* ══════════════════════════════════════════════════════════
     4. PORTFOLIO X-RAY 🔬
  ══════════════════════════════════════════════════════════ */
  function _renderPortfolioXRay(el) {
    requirePro(() => {
      _showXRay(el);
    });
    
  }

  function _showXRay(el) {
    const portfolio = (typeof S !== 'undefined' && S.user?.portfolio?.length)
      ? S.user.portfolio.map(p => ({sym:p.sym, weight:Math.round((p.shares*100)/100), beta:1.2+Math.random()*1.5, sector:'Tech'}))
      : DEMO_PORTFOLIO;

    const totalWeight = portfolio.reduce((s,p) => s + (p.weight||0), 0);
    const weightedBeta = portfolio.reduce((s,p) => s + ((p.weight/totalWeight)*(p.beta||1)), 0);
    const sectorMap = {};
    portfolio.forEach(p => {
      const sec = p.sector || 'Other';
      sectorMap[sec] = (sectorMap[sec] || 0) + (p.weight/totalWeight*100);
    });
    const topSector = Object.entries(sectorMap).sort((a,b)=>b[1]-a[1])[0];
    const concentration = topSector ? topSector[1] : 0;
    const riskLevel = weightedBeta > 1.8 ? 'High 🔴' : weightedBeta > 1.2 ? 'Medium 🟡' : 'Low 🟢';

    el.innerHTML = `
      <div style="font-size:16px;font-weight:700;margin-bottom:6px">🔬 Portfolio X-Ray</div>
      <div style="font-size:12.5px;color:var(--text2);margin-bottom:20px">${portfolio === DEMO_PORTFOLIO ? 'Showing demo portfolio. Add your real portfolio to Nexqual.' : 'Real portfolio analysis'}</div>

        <!-- Risk summary -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:20px">
        ${[
          {label:'Portfolio Beta', val:weightedBeta.toFixed(2), color:weightedBeta>1.8?'var(--red)':weightedBeta>1.2?'var(--yellow)':'var(--accent)', sub:'Market volatility'},
          {label:'Risk Level', val:riskLevel, color:'var(--text)', sub:'Weighted beta based'},
          {label:'Concentration', val:`${Math.round(concentration)}%`, color:concentration>60?'var(--red)':'var(--green)', sub:`${topSector?.[0]||'?'} sector`},
          {label:'Position Count', val:portfolio.length, color:'var(--accent)', sub:'Diversification'},
        ].map(m => `
          <div class="card" style="text-align:center;padding:16px">
            <div style="font-size:22px;font-weight:800;color:${m.color};margin-bottom:4px">${m.val}</div>
            <div style="font-size:11px;font-weight:700;color:var(--text2)">${m.label}</div>
            <div style="font-size:10px;color:var(--text3);margin-top:3px">${m.sub}</div>
          </div>`).join('')}
      </div>

      <!-- Pozisyon breakdown -->
      <div class="card" style="margin-bottom:16px;padding:0;overflow:hidden">
        <div style="padding:12px 16px;background:var(--bg3);font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;display:grid;grid-template-columns:1fr 80px 80px 80px">
            <span>Symbol</span><span>Weight</span><span>Beta</span><span>Risk</span>
        </div>
        ${portfolio.map(p => {
          const w = Math.round((p.weight/totalWeight)*100);
          const rCol = p.beta > 2 ? 'var(--red)' : p.beta > 1.4 ? '#ffd166' : 'var(--green)';
          return `
          <div style="padding:11px 16px;border-bottom:1px solid var(--border);display:grid;grid-template-columns:1fr 80px 80px 80px;align-items:center">
            <span style="font-weight:700;font-family:monospace;color:var(--accent)">$${p.sym}</span>
            <div>
              <div style="font-size:12px;font-weight:700">${w}%</div>
              <div style="height:3px;background:rgba(0,212,170,0.2);border-radius:3px;margin-top:3px;overflow:hidden;width:50px">
                <div style="width:${w}%;height:100%;background:var(--accent);border-radius:3px"></div>
              </div>
            </div>
            <span style="font-family:monospace;font-size:12px;color:${rCol}">${(p.beta||1).toFixed(2)}β</span>
            <span style="font-size:11px;font-weight:700;padding:2px 6px;border-radius:3px;background:${rCol}18;color:${rCol}">${p.beta>2?'High':p.beta>1.4?'Medium':'Low'}</span>
          </div>`;
        }).join('')}
      </div>

        <!-- Recommendations -->
      <div style="background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.2);border-radius:10px;padding:16px">
        <div style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:10px">🤖 AI Risk Recommendations</div>
          ${concentration > 65 ? `<div style="font-size:12.5px;color:var(--text2);margin-bottom:8px;display:flex;gap:8px"><span style="color:var(--yellow)">⚠️</span>${Math.round(concentration)}% of your portfolio is in ${topSector?.[0]} sector. You may be vulnerable to sector rotation.</div>` : ''}
          ${weightedBeta > 1.8 ? `<div style="font-size:12.5px;color:var(--text2);margin-bottom:8px;display:flex;gap:8px"><span style="color:var(--red)">🔴</span>High beta portfolio (${weightedBeta.toFixed(2)}β). If market drops 10%, your portfolio may drop ~${Math.round(weightedBeta*10)}%.</div>` : ''}
        ${portfolio.length < 5 ? `<div style="font-size:12.5px;color:var(--text2);margin-bottom:8px;display:flex;gap:8px"><span style="color:var(--yellow)">⚠️</span>Only ${portfolio.length} positions. More diversification could reduce risk.</div>` : ''}
          <div style="font-size:12.5px;color:var(--text2);display:flex;gap:8px"><span style="color:var(--green)">✓</span>Portfolio analysis updates weekly. Consider setting alerts.</div>
      </div>`;
  }

  /* ══════════════════════════════════════════════════════════
     5. THE RECKONING 📊
      Annual community report — viral + PR engine
  ══════════════════════════════════════════════════════════ */
  function _renderReckoning(el) {
    const year = new Date().getFullYear() - 1;
    el.innerHTML = `
      <div style="margin-bottom:24px">
        <div style="font-size:16px;font-weight:700;margin-bottom:6px">📊 The Reckoning — Annual Showdown</div>
        <div style="font-size:12.5px;color:var(--text2)">What did the community get right and wrong in ${year}? Did they beat Wall Street?</div>
      </div>

      <!-- Hero stats -->
      <div style="background:linear-gradient(135deg,rgba(0,212,170,0.06),rgba(0,136,255,0.04));border:1px solid rgba(0,212,170,0.2);border-radius:14px;padding:24px;margin-bottom:20px;text-align:center">
        <div style="font-size:12px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:12px">${year} NEXQUAL RECKONING</div>
        <div style="font-size:36px;font-weight:800;margin-bottom:6px">Community beat Wall Street<br><span style="background:linear-gradient(135deg,#00d4aa,#0088ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent">7/10 Analyses Won</span></div>
          <div style="font-size:13px;color:var(--text2);max-width:400px;margin:0 auto">While institutional analysts predicted with 54% accuracy, the Nexqual community predicted with 71% accuracy.</div>
      </div>

        <!-- Match table -->
      <div class="card" style="margin-bottom:20px;padding:0;overflow:hidden">
        <div style="padding:14px 16px;background:var(--bg3);font-size:11px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;display:grid;grid-template-columns:1fr 90px 90px 100px 100px">
            <span>Symbol</span><span>Community</span><span>Wall St</span><span>Actual</span><span>Winner</span>
        </div>
        ${[
          {sym:'NVDA', com:'$180', wall:'$148', real:'$173', win:true,  diff:'+17%'},
          {sym:'META', com:'$620', wall:'$580', real:'$648', win:true,  diff:'+5%'},
          {sym:'TSLA', com:'$220', wall:'$265', real:'$198', win:true,  diff:'-11%'},
          {sym:'AAPL', com:'$185', wall:'$195', real:'$193', win:false, diff:'-1%'},
          {sym:'AMZN', com:'$230', wall:'$210', real:'$228', win:true,  diff:'+1%'},
          {sym:'MSFT', com:'$445', wall:'$420', real:'$440', win:true,  diff:'+1%'},
          {sym:'GOOG', com:'$195', wall:'$185', real:'$188', win:false, diff:'+4%'},
          {sym:'NFLX', com:'$650', wall:'$690', real:'$720', win:false, diff:'-10%'},
        ].map(r => `
          <div style="padding:11px 16px;border-bottom:1px solid var(--border);display:grid;grid-template-columns:1fr 90px 90px 100px 100px;align-items:center;font-size:12.5px">
            <span style="font-weight:700;font-family:monospace;color:var(--accent)">$${r.sym}</span>
            <span>${r.com}</span>
            <span style="color:var(--text3)">${r.wall}</span>
            <span style="font-weight:700">${r.real}</span>
            <span style="font-weight:700;color:${r.win?'var(--green)':'var(--red)'}">
              ${r.win?'✅ Community':'❌ Wall St'} <span style="font-size:10px">${r.diff}</span>
            </span>
          </div>`).join('')}
      </div>

      <!-- Top Analysts -->
      <div style="margin-bottom:20px">
        <div style="font-size:14px;font-weight:700;margin-bottom:12px">🏆 ${year} Champions</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">
          ${[
            {rank:'🥇', user:'AlphaHunter', calls:28, winRate:81, return:'+34.2%', badge:'Analyst of the Year'},
            {rank:'🥈', user:'QuantEdge',   calls:38, winRate:74, return:'+22.7%', badge:'Tech Analyst of the Year'},
            {rank:'🥉', user:'WhalePulse',  calls:44, winRate:71, return:'+18.3%', badge:'Most Consistent'},
          ].map(a => `
            <div class="card" style="text-align:center;padding:16px">
              <div style="font-size:24px;margin-bottom:8px">${a.rank}</div>
              <div style="font-weight:700;font-size:14px;margin-bottom:4px">${a.user}</div>
              <div style="font-size:11px;color:var(--text3);margin-bottom:10px">${a.calls} predictions · Win ${a.winRate}%</div>
              <div style="font-size:18px;font-weight:800;color:var(--green);margin-bottom:8px">${a.return}</div>
              <div style="font-size:10.5px;font-weight:700;padding:3px 10px;border-radius:20px;background:rgba(0,212,170,0.08);color:var(--accent);display:inline-block">${a.badge}</div>
            </div>`).join('')}
        </div>
      </div>

        <!-- Share -->
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:20px;text-align:center">
        <div style="font-size:14px;font-weight:700;margin-bottom:6px">Share this report — go viral 🚀</div>
          <div style="font-size:12.5px;color:var(--text2);margin-bottom:16px">The Reckoning report beats Bloomberg and the Financial Times every year.</div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          <button onclick="NQAlpha.shareReckoning('twitter')" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:9px 16px;font-size:12.5px;font-weight:700;color:var(--text2);cursor:pointer">𝕏 Twitter/X</button>
          <button onclick="NQAlpha.shareReckoning('linkedin')" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:9px 16px;font-size:12.5px;font-weight:700;color:var(--text2);cursor:pointer">💼 LinkedIn</button>
          <button onclick="NQAlpha.shareReckoning('copy')" style="background:rgba(0,212,170,0.08);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:9px 16px;font-size:12.5px;font-weight:700;color:var(--accent);cursor:pointer">🔗 Copy Link</button>
        </div>
      </div>`;
  }

  function shareReckoning(platform) {
    const text = `Nexqual community beat Wall Street analysts — won 7 out of 10 predictions. Hedge fund research is now free. nexqual.com`;
    const url  = window.location.origin;
    if (platform === 'twitter') window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${url}`,'_blank');
    else if (platform === 'linkedin') window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`,'_blank');
    else { navigator.clipboard?.writeText(url+' — '+text).catch(()=>{}); _toast('🔗 Link copied!','success'); }
  }

  /* ══════════════════════════════════════════════════════════
     6. NEXQUAL INTELLIGENCE 🧠
      Institutional data sales — hedge fund API
  ══════════════════════════════════════════════════════════ */
  function _renderIntelligence(el) {
    el.innerHTML = `
      <div style="margin-bottom:20px">
        <div style="font-size:16px;font-weight:700;margin-bottom:6px">🧠 Nexqual Intelligence</div>
          <div style="font-size:12.5px;color:var(--text2)">Community sentiment data — for institutional use. Bloomberg charges $6B/year. You helped build this.</div>
      </div>

      <!-- Value prop -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:24px">
        ${[
          {icon:'📊', title:'Sentiment API', desc:'Symbol-based community sentiment score. Bull/bear/doubt ratios. Daily updates.', price:'Coming Soon'},
          {icon:'🌑', title:'Conviction Dataset', desc:'All thesis conviction scores + outcome tracking. Backtestable.', price:'Coming Soon'},
          {icon:'📈', title:'Alpha Signal Feed', desc:'Signals from 70%+ win rate analysts + real-time alerts. Machine readable.', price:'Coming Soon'},
          {icon:'🔬', title:'Full Intelligence', desc:'All datasets + dedicated support + custom reports. Enterprise SLA.', price:'Coming Soon'},
        ].map(p => `
          <div class="card" style="border-color:rgba(167,139,250,0.2)">
            <div style="font-size:24px;margin-bottom:10px">${p.icon}</div>
            <div style="font-size:14px;font-weight:700;margin-bottom:6px">${p.title}</div>
            <div style="font-size:12.5px;color:var(--text2);line-height:1.65;margin-bottom:14px">${p.desc}</div>
            <div style="font-size:12px;color:var(--accent2);margin-bottom:12px">Coming Soon</div>
            <button onclick="NQAlpha.openInstitutionalContact('${p.title}')"
              style="width:100%;background:rgba(167,139,250,0.08);border:1px solid rgba(167,139,250,0.2);border-radius:8px;padding:9px;font-size:12.5px;font-weight:700;color:#a78bfa;cursor:pointer">
        Contact Us →
            </button>
          </div>`).join('')}
      </div>

        <!-- API example -->
      <div class="card" style="border-color:rgba(167,139,250,0.2)">
        <div style="font-size:13px;font-weight:700;margin-bottom:12px;display:flex;align-items:center;gap:8px">
            <span>API Example</span>
          <span style="font-size:10px;font-weight:600;padding:2px 7px;border-radius:3px;background:rgba(0,212,170,0.12);color:var(--accent)">REST · JSON</span>
        </div>
        <div style="background:#060910;border-radius:8px;padding:16px;font-family:monospace;font-size:12px;color:#e8edf2;overflow-x:auto">
          <div style="color:#8b96a3;margin-bottom:8px">// GET /v1/sentiment?ticker=NVDA&period=7d</div>
          <div>{</div>
          <div>&nbsp;&nbsp;<span style="color:#00d4aa">"ticker"</span>: <span style="color:#ffd166">"NVDA"</span>,</div>
          <div>&nbsp;&nbsp;<span style="color:#00d4aa">"period"</span>: <span style="color:#ffd166">"7d"</span>,</div>
          <div>&nbsp;&nbsp;<span style="color:#00d4aa">"sentiment"</span>: {</div>
          <div>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#00d4aa">"bull_pct"</span>: <span style="color:#a78bfa">73</span>,</div>
          <div>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#00d4aa">"bear_pct"</span>: <span style="color:#a78bfa">18</span>,</div>
          <div>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#00d4aa">"conviction_avg"</span>: <span style="color:#a78bfa">82.4</span>,</div>
          <div>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#00d4aa">"thesis_count"</span>: <span style="color:#a78bfa">247</span></div>
          <div>&nbsp;&nbsp;},</div>
          <div>&nbsp;&nbsp;<span style="color:#00d4aa">"top_thesis"</span>: <span style="color:#ffd166">"Blackwell supercycle..."</span>,</div>
          <div>&nbsp;&nbsp;<span style="color:#00d4aa">"updated_at"</span>: <span style="color:#ffd166">"2026-03-30T09:00:00Z"</span></div>
          <div>}</div>
        </div>
      </div>`;
  }

  function openInstitutionalContact(product) {
    _toast(`📧 ${product} request received. Our team will reach out within 24 hours.`, 'success');
    // TODO: Send enterprise email via Resend API
    if (typeof sendEmail === 'function') {
      sendEmail('sales@nexqual.com', 'Sales', `Enterprise Request: ${product}`, `User: ${_userName()} · Product: ${product}`);
    }
  }

  /* ══════════════════════════════════════════════════════════
     UPGRADE MODAL
  ══════════════════════════════════════════════════════════ */
  function openUpgrade() { _toast('All features are already free! 🎉', 'success'); }

  function activateTestPro() {
    LS.set('user_plan', 'pro');
    const overlay = document.getElementById('nqa-upgrade');
    if (overlay) overlay.style.display = 'none';
    _toast('⚡ Pro active! All features unlocked.', 'success');
    // Refresh page
    const container = document.getElementById('page-alpha');
    if (container) render(container);
  }

  function submitInstitutional() {
    const company = document.getElementById('nqu-company')?.value || '';
    const contact = document.getElementById('nqu-contact')?.value || '';
    const overlay  = document.getElementById('nqa-upgrade');
    if (overlay) overlay.style.display = 'none';
    _toast(`🏛 Enterprise request received${company?` — ${company}`:''}. We will reach out within 24 hours.`, 'success');
    // TODO: Supabase'e kaydet + mail gönder
    if (typeof sendEmail === 'function') {
      sendEmail('sales@nexqual.com', 'Nexqual Sales', 'Enterprise Request', `${company} · ${contact} · ${_userName()}`);
    }
  }

  /* ══════════════════════════════════════════════════════════
     YARDIMCILAR
  ══════════════════════════════════════════════════════════ */
  function _lockedCard(title, desc) {
    // No longer used — everything is open
    return '<div class="card"><div style="font-size:13px;color:var(--text2)">'+desc+'</div></div>';
  }
  

  function _av(name) {
    const c=['#00d4aa','#0088ff','#a78bfa','#ff6b35','#ffd166','#ff4d6d','#06b6d4','#84cc16'];
    let h=0;
    for(let i=0;i<(name||'').length;i++) h=(h*31+name.charCodeAt(i))%c.length;
    return c[h];
  }

  function _ago(ts) {
    const s=Math.floor((Date.now()-ts)/1000);
    if(s<60) return 'just now';
    if(s<3600) return Math.floor(s/60)+'dk';
    if(s<86400) return Math.floor(s/3600)+'sa';
    return Math.floor(s/86400)+'g';
  }

  function _toast(msg, type) {
    if (typeof toast === 'function') toast(msg, type||'success');
  }

  function _userName() {
    if (typeof S !== 'undefined' && S.user) return S.user.name || 'Anon';
    return 'Anon';
  }

  // Called when a new signal arrives from signal.js
  function onNewSignal(sig) {
    // Verified Alpha listesini güncelle
    if (sig && sig.winRate >= 0.65 && sig.totalPredictions >= 20) {
      LS.push('verified_signals', sig);
    }
  }

  /* ══════════════════════════════════════════════════════════
     PUBLIC API
  ══════════════════════════════════════════════════════════ */
  return {
    render,
    setTab,
    filterLeaks,
    setAlertOnLeak,
    copyAlpha,
    openMentorGroup,
    openBecomeMentor,
    openUpgrade,
    activateTestPro,
    submitInstitutional,
    openInstitutionalContact,
    shareReckoning,
    onNewSignal,
    getUserPlan,
    isPro,
    isInstitutional,
    _toast,
  };

})();
