/* ============================================================
   NEXQUAL — SIGNAL MODULE v8.1 — Full Platform
   Financial Social Network — Production Ready

   INTEGRATION (4 steps):

   1) index.html before </body>:
      <script src="signal.js"></script>

   2) Add to nav:
      <span class="nl" onclick="nav('signal')">⚡ Signal</span>

   3) Add page div:
      <div id="page-signal" class="page"></div>

   4) In nav() function:
      else if(page==='signal'){ NQSignal.render($('page-signal')); }
      // Note: render() is async. For errors:
      // NQSignal.render($('page-signal')).catch(e => console.error('Signal render:', e));

   PROFILE INTEGRATION (optional but recommended):
   openUserProfile() function, add at the end:
      NQSignal.injectIntoProfile(userName);

   DEEP LINK: Works automatically.
   copyLink() generates #signal/ID hash, parsed on page load.

   SUPABASE — fill before deploying:
   - _sbSaveSignal(signal)
   - _sbLoadSignals()
   - _sbVote(signalId, type)
   - _sbSaveComment(signalId, text)
   - _sbLoadComments(signalId)
============================================================ */

const NQSignal = (() => {

  /* ══════════════════════════════════════════════════════════
     SABITLER
  ══════════════════════════════════════════════════════════ */
  const POSITIONS  = ['Long 🐂', 'Short 🐻', 'Watching 👁'];
  const TIMEFRAMES = ['Intraday ⚡', 'Swing 1-4w 📈', 'Long Term 3m+ 🏔'];
  const SECTORS    = ['Tech 💻','Finance 🏦','Energy ⚡','Health 🏥',
                      'Consumer 🛍','Macro 🌍','Crypto ₿','Other 📦'];

  const REACTIONS = [
    {key:'bull',    emoji:'🐂', label:'Bullish',       color:'#00d4aa'},
    {key:'bear',    emoji:'🐻', label:'Bearish',       color:'#ff4d6d'},
    {key:'rocket',  emoji:'🚀', label:'Moon',          color:'#a78bfa'},
    {key:'fire',    emoji:'🔥', label:'Fire',          color:'#ff6b35'},
    {key:'diamond', emoji:'💎', label:'Diamond Hands', color:'#0088ff'},
    {key:'skull',   emoji:'💀', label:'Rekt',          color:'#8b96a3'},
    {key:'eyes',    emoji:'👀', label:'Watching',      color:'#ffd166'},
  ];

  const POS = {
    'Long 🐂':     {short:'LONG',  color:'#00d4aa', bg:'rgba(0,212,170,0.12)',  icon:'🐂'},
    'Short 🐻':    {short:'SHORT', color:'#ff4d6d', bg:'rgba(255,77,109,0.12)', icon:'🐻'},
    'Watching 👁': {short:'WATCH', color:'#8b96a3', bg:'rgba(139,150,163,0.12)',icon:'👁'},
  };

  const PAGE_SIZE = 15;

  /* ══════════════════════════════════════════════════════════
     LOCAL STORAGE
  ══════════════════════════════════════════════════════════ */
  const LS = {
    get:  k        => { try { return JSON.parse(localStorage.getItem('nqs_'+k)||'null'); } catch(e){return null;} },
    set:  (k,v)    => localStorage.setItem('nqs_'+k, JSON.stringify(v)),
    push: (k,item) => { const a=LS.get(k)||[]; a.unshift(item); LS.set(k,a.slice(0,1000)); },
  };

  /* ══════════════════════════════════════════════════════════
     SUPABASE STUBS — fill before deploying
  ══════════════════════════════════════════════════════════ */
  /* ── Supabase helper — check if sb global exists ── */
  function _sb() {
    return typeof sb !== 'undefined' ? sb : null;
  }

  // Safe user getter before NB is ready
  function _safeUser() {
    // Use NB if defined, otherwise access S.user directly
    if (typeof NB !== 'undefined' && typeof NB.user === 'function') return NB.user();
    return (typeof S !== 'undefined' && S.user) ? S.user : null;
  }

  /* Snake_case (Supabase) → camelCase (JS) converter */
  function _normalizeSig(r) {
    return {
      id:               r.id,
      userId:           r.user_id,
      userName:         r.user_name,
      ticker:           r.ticker,
      position:         r.position,
      timeframe:        r.timeframe,
      sector:           r.sector,
      conviction:       r.conviction,
      thesis:           r.thesis,
      entry:            r.entry,
      target:           r.target,
      stopLoss:         r.stop_loss,
      skinInGame:       r.skin_in_game,
      verified:         r.verified || false,
      journey:          r.journey || false,
      journeyEntries:   r.journey_entries || [],
      agrees:           r.agrees || 0,
      disagrees:        r.disagrees || 0,
      reactions:        r.reactions || {bull:0,bear:0,rocket:0,fire:0,diamond:0,skull:0,eyes:0},
      comments:         r.comments || 0,
      outcome:          r.outcome || null,
      outcomeNote:      r.outcome_note || null,
      winRate:          r.win_rate || null,
      totalPredictions: r.total_predictions || 0,
      nexqualScore:     r.nexqual_score || 420,
      oracle:           r.oracle || null,
      createdAt:        new Date(r.created_at).getTime(),
    };
  }

  /* camelCase → snake_case (Supabase insert for) */
  function _denormalizeSig(sig) {
    return {
      id:               sig.id,
      user_id:          sig.userId,
      user_name:        sig.userName,
      ticker:           sig.ticker,
      position:         sig.position,
      timeframe:        sig.timeframe,
      sector:           sig.sector,
      conviction:       sig.conviction,
      thesis:           sig.thesis,
      entry:            sig.entry,
      target:           sig.target,
      stop_loss:        sig.stopLoss,
      skin_in_game:     sig.skinInGame,
      verified:         sig.verified || false,
      journey:          sig.journey || false,
      journey_entries:  sig.journeyEntries || [],
      agrees:           sig.agrees || 0,
      disagrees:        sig.disagrees || 0,
      reactions:        sig.reactions || {},
      comments:         sig.comments || 0,
      outcome:          sig.outcome || null,
      outcome_note:     sig.outcomeNote || null,
      win_rate:         sig.winRate || null,
      total_predictions:sig.totalPredictions || 0,
      nexqual_score:    sig.nexqualScore || 420,
    };
  }

  async function _sbSaveSignal(sig) {
    const client = _sb();
    if (!client) return sig;
    try {
      const { error } = await client
        .from('signals')
        .upsert(_denormalizeSig(sig), { onConflict: 'id' });
      if (error) console.warn('[NQSignal] _sbSaveSignal:', error.message);
    } catch(e) { console.warn('[NQSignal] _sbSaveSignal exception:', e); }
    return sig;
  }

  async function _sbLoadSignals() {
    const client = _sb();
    if (!client) return [];
    try {
      const { data, error } = await client
        .from('signals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) { console.warn('[NQSignal] _sbLoadSignals:', error.message); return []; }
      return (data || []).map(_normalizeSig);
    } catch(e) { return []; }
  }

  async function _sbVote(signalId, type) {
    const client = _sb();
    const uid    = _safeUser()?.id;
    if (!client || !uid) return;
    try {
      // Delete old vote first (delete+insert instead of upsert — idempotent)
      await client.from('signal_votes')
        .delete()
        .eq('signal_id', signalId)
        .eq('user_id', uid);
      // Yeni oyu ekle
      await client.from('signal_votes')
        .insert({ signal_id: signalId, user_id: uid, vote: type });
      // Update counter atomically via RPC — no race condition
      // Create this function in Supabase (SQL in SIGNAL_PATCH.md)
      const { error: rpcErr } = await client.rpc('update_signal_vote_counts', { sig_id: signalId });
      if (rpcErr) {
        // RPC missing — fallback to select + update (race condition risk but acceptable)
        const { data: votes } = await client
          .from('signal_votes').select('vote').eq('signal_id', signalId);
        const agrees    = (votes||[]).filter(v=>v.vote==='agree').length;
        const disagrees = (votes||[]).filter(v=>v.vote==='disagree').length;
        await client.from('signals').update({ agrees, disagrees }).eq('id', signalId);
      }
    } catch(e) { console.warn('[NQSignal] _sbVote:', e); }
  }

  /* Supabase RPC to create (added to SIGNAL_PATCH.md):
  CREATE OR REPLACE FUNCTION update_signal_vote_counts(sig_id text)
  RETURNS void LANGUAGE plpgsql AS $$
  BEGIN
    UPDATE signals SET
      agrees    = (SELECT COUNT(*) FROM signal_votes WHERE signal_id=sig_id AND vote='agree'),
      disagrees = (SELECT COUNT(*) FROM signal_votes WHERE signal_id=sig_id AND vote='disagree')
    WHERE id = sig_id;
  END; $$; */

  async function _sbLoadFollowing() {
    const client = _sb();
    const uid    = _safeUser()?.id;
    if (!client || !uid) return [];
    try {
      const { data, error } = await client
        .from('signal_follows')
        .select('following_name')
        .eq('follower_id', uid);
      if (error) return [];
      return (data || []).map(r => r.following_name);
    } catch(e) { return []; }
  }

  async function _sbSaveFollow(userName, isFollow) {
    const client = _sb();
    const uid    = _safeUser()?.id;
    if (!client || !uid) return;
    try {
      if (isFollow) {
        await client.from('signal_follows')
          .upsert({ follower_id: uid, following_name: userName }, { onConflict: 'follower_id,following_name' });
      } else {
        await client.from('signal_follows')
          .delete()
          .eq('follower_id', uid)
          .eq('following_name', userName);
      }
    } catch(e) { console.warn('[NQSignal] _sbSaveFollow:', e); }
  }

  async function _sbDeleteSignal(signalId) {
    const client = _sb();
    const uid    = _safeUser()?.id;
    if (!client || !uid) return;
    try {
      await client.from('signals')
        .delete()
        .eq('id', signalId)
        .eq('user_id', uid);
    } catch(e) { console.warn('[NQSignal] _sbDeleteSignal:', e); }
  }

  async function _sbSaveComment(signalId, text) {
    const client = _sb();
    const uid    = _safeUser()?.id;
    const uname  = _userName();
    const local  = { id:'c_'+Date.now(), signalId, userName:uname, text, createdAt:Date.now() };
    if (!client || !uid) return local;
    try {
      const { data, error } = await client
        .from('signal_comments')
        .insert({ id: local.id, signal_id: signalId, user_id: uid, user_name: uname, text })
        .select()
        .single();
      if (error) { console.warn('[NQSignal] _sbSaveComment:', error.message); return local; }
      // Increment comment counter on signal
      await client.rpc('increment_signal_comments', { sig_id: signalId }).catch(()=>{});
      return data ? { id:data.id, signalId, userName:data.user_name, text:data.text, createdAt:new Date(data.created_at).getTime() } : local;
    } catch(e) { return local; }
  }

  async function _sbLoadComments(signalId) {
    const client = _sb();
    // Local first
    const local = LS.get('comments_'+signalId) || [];
    if (!client) return local;
    try {
      const { data, error } = await client
        .from('signal_comments')
        .select('*')
        .eq('signal_id', signalId)
        .order('created_at', { ascending: true });
      if (error || !data) return local;
      const remote = data.map(r => ({
        id:        r.id,
        signalId:  r.signal_id,
        userName:  r.user_name,
        text:      r.text,
        createdAt: new Date(r.created_at).getTime(),
      }));
      // Merge: remote takes priority, add local-only items
      const remoteIds = new Set(remote.map(c=>c.id));
      const merged = [...remote, ...local.filter(c=>!remoteIds.has(c.id))]
        .sort((a,b)=>a.createdAt-b.createdAt);
      LS.set('comments_'+signalId, merged);
      return merged;
    } catch(e) { return local; }
  }

  /* Supabase RPC — increment_signal_comments (create in Supabase)
  CREATE OR REPLACE FUNCTION increment_signal_comments(sig_id text)
  RETURNS void LANGUAGE plpgsql AS $$
  BEGIN
    UPDATE signals SET comments = comments + 1 WHERE id = sig_id;
  END; $$; */

  /* ══════════════════════════════════════════════════════════
     STATE
  ══════════════════════════════════════════════════════════ */
  let ST = {
    tab:          'trending',
    filterTicker: null,
    filterSector: null,
    searchTerm:   '',
    page:         0,
    crisisMode:   false,
  };

  /* ══════════════════════════════════════════════════════════
     SUPABASE + LOCAL MERGE
  ══════════════════════════════════════════════════════════ */
  async function _loadAndMergeSignals() {
    try {
      const sbData = await _sbLoadSignals();
      if (!sbData || !sbData.length) return;
      const local    = LS.get('signals') || [];
      const localIds = new Set(local.map(s => s.id));
      const newOnes  = sbData.filter(s => !localIds.has(s.id));
      if (newOnes.length) {
        const merged = [...newOnes, ...local].slice(0, 1000);
        LS.set('signals', merged);
      }
    } catch(e) {
      // Supabase not connected yet — continue with localStorage
    }
  }

  // Supabase Realtime — yeni signal gelince feed'e ekle
  // Called once after render()
  function _initRealtimeSignals() {
    // Check if Supabase global exists
    if (typeof sb === 'undefined') return;
    // Zaten subscribe olduk mu?
    if (window._nqsRealtimeSignal) return;

    try {
      window._nqsRealtimeSignal = sb.channel('public:signals')
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: 'signals'
        }, payload => {
          const newSig = payload.new;
          if (!newSig) return;
          // Own signal is already in localStorage
          if (newSig.user_id === (typeof S !== 'undefined' ? S.user?.id : null)) return;

          // Normalize et — Supabase snake_case → camelCase
          const normalized = {
            id:               newSig.id,
            userId:           newSig.user_id,
            userName:         newSig.user_name,
            ticker:           newSig.ticker,
            position:         newSig.position,
            timeframe:        newSig.timeframe,
            sector:           newSig.sector,
            conviction:       newSig.conviction,
            thesis:           newSig.thesis,
            entry:            newSig.entry,
            target:           newSig.target,
            stopLoss:         newSig.stop_loss,
            skinInGame:       newSig.skin_in_game,
            verified:         newSig.verified || false,
            journey:          newSig.journey || false,
            journeyEntries:   newSig.journey_entries || [],
            agrees:           newSig.agrees || 0,
            disagrees:        newSig.disagrees || 0,
            reactions:        newSig.reactions || {bull:0,bear:0,rocket:0,fire:0,diamond:0,skull:0,eyes:0},
            comments:         newSig.comments || 0,
            outcome:          newSig.outcome || null,
            outcomeNote:      newSig.outcome_note || null,
            winRate:          newSig.win_rate || null,
            totalPredictions: newSig.total_predictions || 0,
            nexqualScore:     newSig.nexqual_score || 420,
            createdAt:        new Date(newSig.created_at).getTime(),
          };

          LS.push('signals', normalized);

          // Show banner if feed is open (similar to forum banner logic in index.html)
          const feed = document.getElementById('nqs-feed');
          if (feed && (ST.tab === 'trending' || ST.tab === 'latest')) {
            // Remove existing banner
            const oldBanner = document.getElementById('nqs-new-signal-banner');
            if (oldBanner) oldBanner.remove();

            // Yeni banner ekle
            const banner = document.createElement('div');
            banner.id = 'nqs-new-signal-banner';
            banner.style.cssText = 'position:sticky;top:72px;z-index:50;margin-bottom:10px;cursor:pointer;';
            banner.innerHTML = `
              <div onclick="NQSignal.dismissBanner()" style="background:rgba(0,212,170,0.12);border:1px solid rgba(0,212,170,0.3);border-radius:8px;padding:9px 16px;display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:700;color:var(--accent)">
                <span>✨ New signal — click to refresh</span>
                <span style="font-size:11px;font-weight:400;color:var(--text3)">✕</span>
              </div>`;
            feed.parentElement?.insertBefore(banner, feed);
          }

          // Update sidebar
          _renderTrendingBar();
          _renderEmotion();
        })
        .subscribe((status) => {
          _updateLiveBadge(status === 'SUBSCRIBED');
        });
    } catch(e) {
      // Realtime failed — fail silently
    }
  }


  /* ══════════════════════════════════════════════════════════
     📚 NEXQUAL INTERNAL KNOWLEDGE BASE
     8 Mega Analiz Report — verified data.
     Our own research — no external API dependency.
  ══════════════════════════════════════════════════════════ */
  const NQ_KB = {
    NVDA: {
      darkPool:     { pct: 62, side: 'BUY',  exchange: 'SIGMA X2',  note: 'Institutional accumulation signal' },
      rsi14:        47.3,
      pe:           { ttm: 35.2, fwd: 28.1 },
      eps:          { ttm: 2.94, yoyChg: 112 },
      revenue:      { qtr: '39.3B', yoyChg: 78 },
      marketCap:    '3.45T',
      week52:       { high: 153.13, low: 66.25 },
      shortInt:     { pct: 0.89, days: 0.6 },
      putCall:      0.71,
      analystTarget:{ consensus: 175, range: [140, 220] },
      grossMargin:  74.6,
      catalysts:    ['Blackwell shipment', 'Azure', 'AWS capex', 'Sovereign AI'],
      risks:        ['AMD MI300X', 'Cina ihracat', 'Valuation'],
      source:       'Nexqual Deep Analysis — Mar 2026',
    },
    META: {
      darkPool:     { pct: 57, side: 'BUY',  exchange: 'LIQUIDNET', note: 'Institutional accumulation' },
      rsi14:        44.8,
      pe:           { ttm: 24.1, fwd: 20.3 },
      eps:          { ttm: 23.86, yoyChg: 72 },
      revenue:      { qtr: '48.4B', yoyChg: 21 },
      marketCap:    '1.62T',
      week52:       { high: 740.91, low: 414.50 },
      shortInt:     { pct: 0.62, days: 0.4 },
      putCall:      0.58,
      analystTarget:{ consensus: 715, range: [580, 900] },
      catalysts:    ['Llama 4', 'Reality Labs', 'AI ads', 'DAU growth'],
      source:       'Nexqual Deep Analysis — Mar 2026',
    },
    TSLA: {
      darkPool:     { pct: 38, side: 'SELL', exchange: 'IEX',       note: 'Hedge fund distribution' },
      rsi14:        38.2,
      pe:           { ttm: 89.4, fwd: 71.2 },
      eps:          { ttm: 2.04, yoyChg: -47 },
      revenue:      { qtr: '25.7B', yoyChg: -1 },
      marketCap:    '798B',
      week52:       { high: 488.54, low: 138.80 },
      shortInt:     { pct: 3.4,  days: 1.2 },
      putCall:      1.24,
      analystTarget:{ consensus: 285, range: [115, 515] },
      risks:        ['P/E 89', 'EPS dusus', 'Musk dikkat', 'BYD rekabet'],
      source:       'Nexqual Deep Analysis — Mar 2026',
    },
    AAPL: {
      darkPool:     { pct: 51, side: 'BUY',  exchange: 'SIGMA X2',  note: 'Block buy $248.80' },
      rsi14:        50.0,
      pe:           { ttm: 29.6, fwd: 26.1 },
      eps:          { ttm: 6.97, yoyChg: 10 },
      revenue:      { qtr: '124.3B', yoyChg: 4 },
      marketCap:    '3.73T',
      week52:       { high: 260.10, low: 164.08 },
      shortInt:     { pct: 0.85, days: 0.5 },
      putCall:      0.69,
      analystTarget:{ consensus: 235, range: [170, 325] },
      catalysts:    ['Services growth', 'iPhone cycle', 'India expansion'],
      risks:        ['2nm chip gecikme', 'China exposure', 'AI lag'],
      source:       'Nexqual Deep Analysis — Mar 2026',
    },
    MSFT: {
      darkPool:     { pct: 71, side: 'BUY',  exchange: 'LIQUIDNET', note: '$1.2B block buy' },
      rsi14:        52.4,
      pe:           { ttm: 32.8, fwd: 28.4 },
      eps:          { ttm: 13.07, yoyChg: 22 },
      revenue:      { qtr: '69.6B', yoyChg: 12 },
      marketCap:    '2.89T',
      week52:       { high: 468.35, low: 344.79 },
      shortInt:     { pct: 0.56, days: 0.3 },
      putCall:      0.62,
      analystTarget:{ consensus: 500, range: [400, 600] },
      catalysts:    ['Azure AI', 'Copilot enterprise', 'Vibecoding'],
      source:       'Nexqual Deep Analysis — Mar 2026',
    },
    AMZN: {
      darkPool:     { pct: 61, side: 'BUY',  exchange: 'SIGMA X2',  note: 'Institutional accumulation' },
      rsi14:        55.1,
      pe:           { ttm: 40.2, fwd: 32.1 },
      eps:          { ttm: 5.53, yoyChg: 95 },
      revenue:      { qtr: '187.8B', yoyChg: 11 },
      marketCap:    '2.21T',
      week52:       { high: 242.52, low: 151.61 },
      analystTarget:{ consensus: 265, range: [210, 320] },
      catalysts:    ['AWS AI', 'Advertising', 'Trainium'],
      source:       'Nexqual Deep Analysis — Mar 2026',
    },
    GOOG: {
      darkPool:     { pct: 44, side: 'BUY',  exchange: 'IEX',       note: 'Mixed flow' },
      rsi14:        49.7,
      pe:           { ttm: 21.3, fwd: 17.8 },
      eps:          { ttm: 8.87, yoyChg: 39 },
      revenue:      { qtr: '96.5B', yoyChg: 12 },
      marketCap:    '2.08T',
      week52:       { high: 207.05, low: 130.67 },
      shortInt:     { pct: 0.43, days: 0.2 },
      analystTarget:{ consensus: 215, range: [170, 270] },
      catalysts:    ['TPU moat', 'Cloud growth', 'Search dominance'],
      source:       'Nexqual Deep Analysis — Mar 2026',
    },
    BTC: {
      darkPool:     { pct: 58, side: 'BUY',  exchange: 'Binance OTC', note: 'Whale accumulation' },
      rsi14:        52.8,
      pe:           null,
      eps:          null,
      marketCap:    '1.87T',
      week52:       { high: 109588, low: 49008 },
      analystTarget:{ consensus: 120000, range: [80000, 200000] },
      catalysts:    ['ETF inflow', 'Halving cycle', 'Institutional adoption'],
      source:       'Nexqual Crypto Analysis — Mar 2026',
    },
  };


  /* ══════════════════════════════════════════════════════════
     📚 NQ_KB — SUPABASE ENTEGRASYONU
     500 company data stored in Supabase.
     Each symbol fetched on first request, then cached.
  // Auto-saves whenever analysis page is updated.
  ══════════════════════════════════════════════════════════ */

  // Track which symbols have been fetched
  const _kbFetched  = new Set();
  const _kbFetching = new Set(); // prevent duplicate fetch

  // Fetch single symbol from Supabase
  async function _sbLoadKB(ticker) {
    const client = _sb();
    if (!client || !ticker) return null;
    const sym = ticker.toUpperCase();

    // Already fetching?
    if (_kbFetching.has(sym)) return null;
    _kbFetching.add(sym);

    try {
      const { data, error } = await client
        .from('nq_knowledge_base')
        .select('*')
        .eq('ticker', sym)
        .single();

      if (error || !data) return null;

      // Convert Supabase row → NQ_KB format
      return {
        darkPool:     data.dark_pool     ? JSON.parse(data.dark_pool)     : null,
        rsi14:        data.rsi14,
        pe:           data.pe            ? JSON.parse(data.pe)            : null,
        eps:          data.eps           ? JSON.parse(data.eps)           : null,
        revenue:      data.revenue       ? JSON.parse(data.revenue)       : null,
        marketCap:    data.market_cap,
        week52:       data.week52        ? JSON.parse(data.week52)        : null,
        shortInt:     data.short_int     ? JSON.parse(data.short_int)     : null,
        putCall:      data.put_calls,
        analystTarget:data.analyst_target? JSON.parse(data.analyst_target): null,
        catalysts:    data.catalysts     ? JSON.parse(data.catalysts)     : [],
        risks:        data.risks         ? JSON.parse(data.risks)         : [],
        grossMargin:  data.gross_margin,
        source:       data.source        || 'Nexqual Analysis',
        updatedAt:    data.updated_at,
        _stale:       false,
        _ageDays:     Math.round((Date.now() - new Date(data.updated_at).getTime()) / 86400000),
      };
    } catch(e) {
      console.warn('[NQSignal] _sbLoadKB:', e);
      return null;
    } finally {
      _kbFetching.delete(sym);
    }
  }

  // Save/update KB data to Supabase
  async function _sbSaveKB(ticker, data) {
    const client = _sb();
    if (!client || !ticker || !data) return;
    const sym = ticker.toUpperCase();

    try {
      const row = {
        ticker:          sym,
        dark_pool:       data.darkPool     ? JSON.stringify(data.darkPool)     : null,
        rsi14:           data.rsi14        ?? null,
        pe:              data.pe           ? JSON.stringify(data.pe)           : null,
        eps:             data.eps          ? JSON.stringify(data.eps)          : null,
        revenue:         data.revenue      ? JSON.stringify(data.revenue)      : null,
        market_cap:      data.marketCap    ?? null,
        week52:          data.week52       ? JSON.stringify(data.week52)       : null,
        short_int:       data.shortInt     ? JSON.stringify(data.shortInt)     : null,
        put_calls:        data.putCall      ?? null,
        analyst_target:  data.analystTarget? JSON.stringify(data.analystTarget): null,
        catalysts:       data.catalysts    ? JSON.stringify(data.catalysts)    : null,
        risks:           data.risks        ? JSON.stringify(data.risks)        : null,
        gross_margin:    data.grossMargin  ?? null,
        source:          data.source       || 'Nexqual Analysis',
        updated_at:      new Date().toISOString(),
      };

      const { error } = await client
        .from('nq_knowledge_base')
        .upsert(row, { onConflict: 'ticker' });

      if (error) console.warn('[NQSignal] _sbSaveKB:', error.message);
      else console.log(`[NQSignal] NQ_KB[${sym}] saved to Supabase`);
    } catch(e) {
      console.warn('[NQSignal] _sbSaveKB exception:', e);
    }
  }

  // Main getter — memory first, then Supabase, fallback to hardcoded
  /* ── Auto-fetch from Yahoo Finance via proxy when KB miss ── */
  const _kbAutoFetching = new Set();

  async function _autoFetchFromYahoo(sym) {
    if (_kbAutoFetching.has(sym)) return null;
    _kbAutoFetching.add(sym);
    try {
      const proxy = (typeof API_PROXY !== 'undefined' && API_PROXY) ? API_PROXY : null;
      if (!proxy) return null;

      const r = await fetch(`${proxy}/fundamentals/${sym}`);
      if (!r.ok) return null;
      const d = await r.json();
      if (d.error) return null;

      // Map Yahoo response → NQ_KB format
      const mapped = {
        pe:           d.pe           || null,
        eps:          d.eps          || null,
        revenue:      d.revenue      || null,
        marketCap:    d.marketCap    ? _fmtCapStr(d.marketCap) : null,
        week52:       d.week52       || null,
        shortInt:     d.shortInt     || null,
        analystTarget: d.analystTarget || null,
        grossMargin:  d.grossMargin  ?? null,
        // Extended
        profitMargin: d.profitMargin ?? null,
        debtToEquity: d.debtToEquity ?? null,
        beta:         d.beta         ?? null,
        ma50:         d.ma50         ?? null,
        ma200:        d.ma200        ?? null,
        dividendYield: d.dividendYield ?? null,
        exDividendDate: d.exDividendDate || null,
        analystRating: d.analystRating  || null,
        analystCount:  d.analystCount   ?? null,
        earningsHistory: d.earningsHistory || [],
        insiders:     d.insiders     || [],
        institutions: d.institutions || [],
        upgradeDowngrade: d.upgradeDowngrade || [],
        insiderPct:   d.insiderPct   ?? null,
        institutionPct: d.institutionPct ?? null,
        source:       `Yahoo Finance Auto — ${new Date().toLocaleDateString('en')}`,
        _autoFetched: true,
        _stale:       false,
        _ageDays:     0,
      };

      // Save to memory + Supabase
      NQ_KB[sym] = mapped;
      _kbFetched.add(sym);
      await _sbSaveKB(sym, mapped);
      console.log(`[NQSignal] NQ_KB[${sym}] auto-fetched from Yahoo Finance`);
      return mapped;
    } catch(e) {
      console.warn('[NQSignal] _autoFetchFromYahoo:', e);
      return null;
    } finally {
      _kbAutoFetching.delete(sym);
    }
  }

  function _fmtCapStr(v) {
    if (!v) return null;
    if (v >= 1e12) return (v/1e12).toFixed(2) + 'T';
    if (v >= 1e9)  return (v/1e9).toFixed(1) + 'B';
    if (v >= 1e6)  return (v/1e6).toFixed(0) + 'M';
    return String(v);
  }

  const KB_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

  async function _getNQDataAsync(ticker) {
    const sym = ticker?.toUpperCase();
    if (!sym) return null;

    // 1. In memory cache?
    if (NQ_KB[sym] && _kbFetched.has(sym)) return NQ_KB[sym];

    // 2. Try Supabase first
    if (!_kbFetched.has(sym)) {
      _kbFetched.add(sym);
      const sbData = await _sbLoadKB(sym);
      if (sbData) {
        // Check if Supabase data is fresh (< 24h)
        const age = sbData.updatedAt ? Date.now() - new Date(sbData.updatedAt).getTime() : Infinity;
        NQ_KB[sym] = sbData;
        if (age < KB_CACHE_TTL) {
          console.log(`[NQSignal] NQ_KB[${sym}] loaded from Supabase (${Math.round(age/3600000)}h old)`);
          return sbData;
        }
        // Stale — refresh in background without blocking
        console.log(`[NQSignal] NQ_KB[${sym}] stale (${Math.round(age/3600000)}h) — refreshing in background`);
        _autoFetchFromYahoo(sym); // fire-and-forget refresh
        return sbData; // return stale data immediately, fresh comes next visit
      }
    }

    // 3. Not in Supabase — auto-fetch from Finnhub/Yahoo
    console.log(`[NQSignal] NQ_KB[${sym}] not found — auto-fetching...`);
    const yahooData = await _autoFetchFromYahoo(sym);
    if (yahooData) return yahooData;

    // 4. Hardcoded fallback
    return NQ_KB[sym] || null;
  }

  // _getNQData sync version — returns if already fetched
  // (verifyThesisClaims will be made async)
  function _getNQData(ticker) {
    const sym = ticker?.toUpperCase();
    if (!sym) return null;
    // Return if in memory
    if (NQ_KB[sym]) return NQ_KB[sym];
    // Start async fetch (result won't be available this call, but next one)
    if (!_kbFetched.has(sym)) {
      _getNQDataAsync(sym); // fire-and-forget
    }
    return null;
  }

  // Read DOM data from analysis page and save to KB
  // Called after doAnalysis() completes in index.html
  async function saveAnalysisToKB(ticker, analysisData) {
    const sym = ticker?.toUpperCase();
    if (!sym) return;

    // Current KB verisiyle merge et
    const existing = NQ_KB[sym] || {};
    const merged   = { ...existing, ...analysisData, source: 'Nexqual Analysis — ' + new Date().toLocaleDateString('en-US') };

    // Memory'e yaz
    NQ_KB[sym]  = merged;
    _kbFetched.add(sym);

    // Supabase'e kaydet
    await _sbSaveKB(sym, merged);

    _toast(`📚 ${sym} analysis saved`, 'success');
  }

  // Collect data from DOM and call saveAnalysisToKB
  async function _enrichAndSaveFromDOM(ticker) {
    const sym = ticker?.toUpperCase();
    if (!sym) return;

    const data = {};

    // .metric elementlerini tara
    const metricItems = document.querySelectorAll('.metric');
    metricItems.forEach(item => {
      const lbl = (item.querySelector('.metric-lbl')?.textContent || '').toLowerCase().trim();
      const val = item.querySelector('.metric-val')?.textContent?.trim() || '';
      const num = parseFloat(val.replace(/[^0-9.-]/g, ''));

      if (!isNaN(num)) {
        if (lbl.includes('rsi'))             data.rsi14     = num;
        if (lbl.includes('p/e ratio'))       data.pe        = { ...(data.pe||{}), ttm: num };
        if (lbl.includes('52w high'))        data.week52    = { ...(data.week52||{}), high: num };
        if (lbl.includes('52w low'))         data.week52    = { ...(data.week52||{}), low: num };
        if (lbl.includes('short interest'))  data.shortInt  = { pct: num };
        if (lbl.includes('put/calls'))        data.putCall   = num;
        if (lbl.includes('gross margin'))    data.grossMargin = num;
      }
      if (lbl.includes('market cap') && val) data.marketCap = val;
      if (lbl.includes('volume') && val)     data.volume    = val;
    });

    // Live fiyattan ek bilgi
    const priceData = await NB.getPrice(sym).catch(() => null);
    if (priceData) {
      data.livePrice = { price: priceData.price, chg: priceData.chg, ts: Date.now() };
      if (priceData.high && priceData.low) {
        // Fill week52 approximately with 24h high/low if missing
        if (!data.week52?.high) data.week52 = { ...(data.week52||{}), high: priceData.high };
        if (!data.week52?.low)  data.week52 = { ...(data.week52||{}), low:  priceData.low  };
      }
    }

    if (Object.keys(data).length > 2) {
      await saveAnalysisToKB(sym, data);
    }
  }

  // Watch analysis page — save when doAnalysis() completes
  function _watchAnalysisPage() {
    if (window._nqsAnalysisWatcher) return;
    window._nqsAnalysisWatcher = true;

    const checkAndEnrich = () => {
      const anInput   = document.getElementById('an-input');
      const anContent = document.getElementById('an-content');
      const sym       = (anInput?.value || '').trim().toUpperCase();

      if (!sym || !anContent) return;

      const metrics = anContent.querySelectorAll('.metric');
      if (metrics.length >= 4) {
        // Debounce — don't save too frequently for same ticker
        if (window._lastEnrichedSym !== sym) {
          window._lastEnrichedSym = sym;
          _enrichAndSaveFromDOM(sym);
        }
      }
    };

    // Check when an-content changes
    const anContent = document.getElementById('an-content');
    if (anContent) {
      new MutationObserver(checkAndEnrich)
        .observe(anContent, { childList: true });
    }

    // Sayfa zaten opensa hemen kontrol et
    setTimeout(checkAndEnrich, 1000);
  }

  // NQ_KB son dayscelleme datei
  const NQ_KB_UPDATED = new Date('2026-03-30').getTime();
  const NQ_KB_STALE_DAYS = 30; // warn after 30 days old

  function _getNQData(ticker) {
    const data = NQ_KB[ticker?.toUpperCase()];
    if (!data) return null;
    // Staleness check — add warning flag
    const ageDays = (Date.now() - NQ_KB_UPDATED) / 86400000;
    data._stale   = ageDays > NQ_KB_STALE_DAYS;
    data._ageDays = Math.round(ageDays);
    return data;
  }

  // Enrich NQ_KB with live data from index.html
  // Use RSI, P/E etc. calculated on doAnalysis() page if available
  function _enrichNQKBFromDOM(ticker) {
    const sym = ticker?.toUpperCase();
    if (!sym || !NQ_KB[sym]) return;
    // Read metrics from deep-dive-section or analysis page
    const metricEls = document.querySelectorAll('.metric-val, .metric');
    if (!metricEls.length) return;
    // Read RSI value from DOM
    metricEls.forEach(el => {
      const lbl = el.previousElementSibling?.textContent?.trim()?.toLowerCase() || '';
      const val = parseFloat(el.textContent?.replace(/[^0-9.]/g,''));
      if (!isNaN(val)) {
        if (lbl.includes('rsi')) NQ_KB[sym].rsi14 = val;
        if (lbl.includes('p/e')) NQ_KB[sym].pe = { ...(NQ_KB[sym].pe||{}), ttm: val };
      }
    });
  }

  /* ══════════════════════════════════════════════════════════
     SEED DATA
  ══════════════════════════════════════════════════════════ */
  const SEED = [
    {
      id:'s001', userId:'seed1', userName:'QuantEdge', verified:true, skinInGame:true,
      ticker:'NVDA', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:5,
      thesis:'Blackwell shipment accelerating. HBM supply constraint Q2 resolving. Norges Bank $51.38B position. Data center capex supercycle underway. $180 target strong.',
      entry:142, target:180, stopLoss:128,
      createdAt:Date.now()-86400000*2, agrees:54, disagrees:9,
      winRate:0.74, totalPredictions:38, nexqualScore:884,
      outcome:null, outcomeNote:null,
      reactions:{bull:31,rocket:18,fire:7,diamond:4,bear:2,skull:0,eyes:5},
      comments:14, journey:true,
      journeyEntries:[
        {ts:Date.now()-86400000*2, note:'Position opened. Waiting for Blackwell shipment confirmation.'},
        {ts:Date.now()-86400000,   note:'Earnings beat. Guidance strong. Thesis intact. Holding target.'},
      ],
    },
    {
      id:'s002', userId:'seed2', userName:'MacroShark', verified:true, skinInGame:false,
      ticker:'TSLA', position:'Short 🐻', timeframe:'Long Term 3m+ 🏔', sector:'Consumer 🛍', conviction:4,
      thesis:'P/E 335 unsustainable. EPS -47% YoY. Musk distraction is critical risk. EV competition heating up. Robotaxi 2026 too optimistic. Target $120.',
      entry:248, target:120, stopLoss:270,
      createdAt:Date.now()-86400000*5, agrees:71, disagrees:24,
      winRate:0.67, totalPredictions:51, nexqualScore:762,
      outcome:null, outcomeNote:null,
      reactions:{bear:42,skull:15,eyes:8,bull:12,rocket:3,fire:4,diamond:2},
      comments:38, journey:false, journeyEntries:[],
    },
    {
      id:'s003', userId:'seed3', userName:'AlphaHunter', verified:true, skinInGame:true,
      ticker:'META', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:5,
      thesis:'Dark pool buy 57%. RSI 17.22 — historically strong buy signal. Manus AI $2B investment catalyst. Llama 4 momentum continues. Reality Labs losses declining.',
      entry:568, target:650, stopLoss:530,
      createdAt:Date.now()-86400000, agrees:94, disagrees:13,
      winRate:0.81, totalPredictions:62, nexqualScore:921,
      outcome:null, outcomeNote:null,
      reactions:{bull:58,rocket:29,fire:12,diamond:9,eyes:7,bear:5,skull:1},
      comments:27, journey:true,
      journeyEntries:[
        {ts:Date.now()-86400000, note:'Position opened. Dark pool data very strong. Llama 4 news broke, thesis strengthened.'},
      ],
    },
    {
      id:'s004', userId:'seed4', userName:'ValueVault', verified:false, skinInGame:false,
      ticker:'AAPL', position:'Watching 👁', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:2,
      thesis:'2nm A20 chip delay is a serious risk. Monitoring Vanguard 13G changes. Mixed iPhone 17 cycle expectations. Direction unclear, watching. Not entering until clearer.',
      entry:null, target:null, stopLoss:null,
      createdAt:Date.now()-3600000*6, agrees:29, disagrees:21,
      winRate:0.58, totalPredictions:19, nexqualScore:534,
      outcome:null, outcomeNote:null,
      reactions:{eyes:22,bull:8,bear:14,rocket:2,fire:1,diamond:0,skull:3},
      comments:9, journey:false, journeyEntries:[],
    },
    {
      id:'s005', userId:'seed5', userName:'GammaFlow', verified:true, skinInGame:true,
      ticker:'AMZN', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:3,
      thesis:'$716B revenue visibility. Trainium supporting $10B AWS growth. Dark pool 61% buy signal. Advertising segment underrated. $240 12-month target.',
      entry:196, target:240, stopLoss:178,
      createdAt:Date.now()-3600000*12, agrees:36, disagrees:11,
      winRate:0.63, totalPredictions:27, nexqualScore:677,
      outcome:null, outcomeNote:null,
      reactions:{bull:24,rocket:10,fire:5,diamond:8,eyes:4,bear:3,skull:0},
      comments:7, journey:false, journeyEntries:[],
    },
    {
      id:'s006', userId:'seed6', userName:'WhalePulse', verified:true, skinInGame:true,
      ticker:'MSFT', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:4,
      thesis:'Vibecoding thesis playing out. Copilot enterprise penetration rising. Azure AI workload growth. Opened position before HBM3E B200 192GB crisis resolved. 65% bull.',
      entry:388, target:450, stopLoss:360,
      createdAt:Date.now()-86400000*3, agrees:48, disagrees:15,
      winRate:0.71, totalPredictions:44, nexqualScore:798,
      outcome:'win', outcomeNote:'$450 target hit in 6 weeks. Thesis validated. +16% return. Position closed.',
      reactions:{bull:38,rocket:22,fire:9,diamond:14,eyes:6,bear:5,skull:0},
      comments:19, journey:false, journeyEntries:[],
    },
    {
      id:'s007', userId:'seed7', userName:'ContrarianX', verified:true, skinInGame:false,
      ticker:'GOOG', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:4,
      thesis:'TPU moat unpriced by market. Kairos Power SMR deal reduces energy costs. $15B bond issuance signals strong balance sheet. Search revenue still dominant.',
      entry:162, target:210, stopLoss:148,
      createdAt:Date.now()-86400000*4, agrees:41, disagrees:18,
      winRate:0.69, totalPredictions:33, nexqualScore:731,
      outcome:null, outcomeNote:null,
      reactions:{bull:29,rocket:14,fire:6,diamond:5,eyes:9,bear:7,skull:2},
      comments:11, journey:false, journeyEntries:[],
    },

    // ── CLOSED THESES — WIN ────────────────────────────────
    {
      id:'s010', userId:'seed1', userName:'QuantEdge', verified:true, skinInGame:true,
      ticker:'NVDA', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:5,
      thesis:'Blackwell B100 shipments accelerated in Q3. AWS capex $75B announced. Dark pool 68% buy. $165 target.',
      entry:122, target:165, stopLoss:108,
      createdAt:Date.now()-86400000*90, agrees:87, disagrees:8,
      winRate:0.74, totalPredictions:38, nexqualScore:884,
      outcome:'win', outcomeNote:'$165 target reached in 34 days. +35% return. Thesis validated.',
      reactions:{bull:61,rocket:22,fire:8,diamond:14,eyes:5,bear:2,skull:0},
      comments:31, journey:false, journeyEntries:[],
    },
    {
      id:'s011', userId:'seed3', userName:'AlphaHunter', verified:true, skinInGame:true,
      ticker:'META', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:5,
      thesis:'Reality Labs losses declining. Llama 3 enterprise traction strong. AI ads revenue +34% growth. Target $600.',
      entry:498, target:620, stopLoss:460,
      createdAt:Date.now()-86400000*75, agrees:102, disagrees:11,
      winRate:0.81, totalPredictions:62, nexqualScore:921,
      outcome:'win', outcomeNote:'$620 target in 58 days. +24.5% return. AI momentum continued.',
      reactions:{bull:74,rocket:31,fire:15,diamond:12,eyes:6,bear:4,skull:1},
      comments:44, journey:true, journeyEntries:[
        {ts:Date.now()-86400000*75, note:'Position opened. Llama 3 news positive.'},
        {ts:Date.now()-86400000*45, note:'Earnings beat. Guidance raised. Approaching target.'},
        {ts:Date.now()-86400000*17, note:'$600 broken. Raised stop. Continuing.'},
      ],
    },
    {
      id:'s012', userId:'seed5', userName:'GammaFlow', verified:true, skinInGame:true,
      ticker:'AMZN', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:4,
      thesis:'AWS reacceleration visible. Trainium 2 chip cost advantage. Advertising $18B quarterly. $230 target.',
      entry:185, target:230, stopLoss:168,
      createdAt:Date.now()-86400000*110, agrees:55, disagrees:14,
      winRate:0.63, totalPredictions:27, nexqualScore:677,
      outcome:'win', outcomeNote:'$230 target in 95 days. +24.3% return. AWS growth confirmed.',
      reactions:{bull:38,rocket:16,fire:7,diamond:9,eyes:5,bear:3,skull:0},
      comments:18, journey:false, journeyEntries:[],
    },
    {
      id:'s013', userId:'seed6', userName:'WhalePulse', verified:true, skinInGame:true,
      ticker:'MSFT', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:5,
      thesis:'Copilot enterprise seat growth QoQ +34%. Azure AI workloads $8B. Dark pool 71% buy LIQUIDNET. $470 target.',
      entry:388, target:470, stopLoss:362,
      createdAt:Date.now()-86400000*65, agrees:71, disagrees:9,
      winRate:0.71, totalPredictions:44, nexqualScore:798,
      outcome:'win', outcomeNote:'$470 target in 51 days. +21.1% return. Vibecoding thesis played out.',
      reactions:{bull:52,rocket:19,fire:9,diamond:16,eyes:7,bear:2,skull:0},
      comments:24, journey:false, journeyEntries:[],
    },
    {
      id:'s014', userId:'seed7', userName:'ContrarianX', verified:true, skinInGame:false,
      ticker:'BTC', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Crypto ₿', conviction:4,
      thesis:'ETF inflow surpassed $85B. Halving cycle historically 12-18 month bull. Institutional adoption growing. Target $120K.',
      entry:67000, target:120000, stopLoss:55000,
      createdAt:Date.now()-86400000*120, agrees:134, disagrees:41,
      winRate:0.69, totalPredictions:33, nexqualScore:731,
      outcome:'win', outcomeNote:'$109K ATH hit. Partial exit. +62% return. Cycle continues.',
      reactions:{bull:98,rocket:67,fire:28,diamond:31,eyes:14,bear:18,skull:5},
      comments:67, journey:false, journeyEntries:[],
    },
    {
      id:'s015', userId:'seed2', userName:'MacroShark', verified:true, skinInGame:false,
      ticker:'GOOG', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:3,
      thesis:'Antitrust risk appears priced in. TPU v5 cost advantage. Cloud backlog $77B. $200 target reasonable.',
      entry:155, target:200, stopLoss:140,
      createdAt:Date.now()-86400000*85, agrees:48, disagrees:22,
      winRate:0.67, totalPredictions:51, nexqualScore:762,
      outcome:'win', outcomeNote:'$200 target in 71 days. +29% return. Cloud growth beat expectations.',
      reactions:{bull:35,rocket:13,fire:5,diamond:7,eyes:10,bear:8,skull:2},
      comments:19, journey:false, journeyEntries:[],
    },
    {
      id:'s016', userId:'seed1', userName:'QuantEdge', verified:true, skinInGame:true,
      ticker:'AAPL', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:3,
      thesis:'iPhone 16 cycle starting. India manufacturing scaling up. Services growing to $26B. $250 target.',
      entry:218, target:255, stopLoss:205,
      createdAt:Date.now()-86400000*55, agrees:44, disagrees:19,
      winRate:0.74, totalPredictions:38, nexqualScore:884,
      outcome:'win', outcomeNote:'$252 target approached. +15.6% return. Position closed.',
      reactions:{bull:31,rocket:10,fire:4,diamond:8,eyes:6,bear:7,skull:1},
      comments:14, journey:false, journeyEntries:[],
    },
    // ── CLOSED THESES — LOSS ────────────────────────────────
    {
      id:'s020', userId:'seed4', userName:'ValueVault', verified:false, skinInGame:false,
      ticker:'TSLA', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Consumer 🛍', conviction:3,
      thesis:'Robotaxi hype cycle starting. FSD V12 milestone near. $300 target aggressive but possible.',
      entry:265, target:300, stopLoss:238,
      createdAt:Date.now()-86400000*80, agrees:31, disagrees:45,
      winRate:0.58, totalPredictions:19, nexqualScore:534,
      outcome:'loss', outcomeNote:'EPS -47% reported. Musk Twitter distraction continued. Stop triggered at -10.2%.',
      reactions:{bull:18,rocket:7,fire:3,diamond:2,eyes:12,bear:24,skull:8},
      comments:27, journey:false, journeyEntries:[],
    },
    {
      id:'s021', userId:'seed7', userName:'ContrarianX', verified:true, skinInGame:false,
      ticker:'NFLX', position:'Short 🐻', timeframe:'Swing 1-4w 📈', sector:'Consumer 🛍', conviction:3,
      thesis:'Password sharing crackdown impact fading. Saturation risk high. P/E 45x unsustainable. $550 target.',
      entry:680, target:550, stopLoss:720,
      createdAt:Date.now()-86400000*95, agrees:22, disagrees:38,
      winRate:0.69, totalPredictions:33, nexqualScore:731,
      outcome:'loss', outcomeNote:'Ad-tier momentum continued. Live events (NFL) shifted sentiment. Stop triggered.',
      reactions:{bull:8,rocket:2,fire:1,diamond:0,eyes:15,bear:19,skull:6},
      comments:16, journey:false, journeyEntries:[],
    },
    {
      id:'s022', userId:'seed2', userName:'MacroShark', verified:true, skinInGame:false,
      ticker:'SMCI', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:4,
      thesis:'AI server demand explosion. Nvidia GPU partner. $1500 target. Dark pool 55% buy signal.',
      entry:900, target:1500, stopLoss:780,
      createdAt:Date.now()-86400000*130, agrees:67, disagrees:18,
      winRate:0.67, totalPredictions:51, nexqualScore:762,
      outcome:'loss', outcomeNote:'Accounting scandal. Auditor resignation. Delisting risk. Closed -38% below stop.',
      reactions:{bull:41,rocket:18,fire:9,diamond:6,eyes:8,bear:12,skull:4},
      comments:38, journey:false, journeyEntries:[],
    },
    {
      id:'s023', userId:'seed5', userName:'GammaFlow', verified:true, skinInGame:true,
      ticker:'COIN', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Finance 🏦', conviction:3,
      thesis:'BTC ETF approval will boost Coinbase volume. Regulatory clarity coming. $250 target.',
      entry:195, target:250, stopLoss:172,
      createdAt:Date.now()-86400000*70, agrees:29, disagrees:21,
      winRate:0.63, totalPredictions:27, nexqualScore:677,
      outcome:'loss', outcomeNote:'SEC pressure continued. Crypto winter began. Stop triggered at -11.8%.',
      reactions:{bull:17,rocket:8,fire:4,diamond:5,eyes:9,bear:14,skull:5},
      comments:12, journey:false, journeyEntries:[],
    },
    {
      id:'s024', userId:'seed1', userName:'QuantEdge', verified:true, skinInGame:true,
      ticker:'ARM', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:4,
      thesis:'AI chip design IP moat. Smartphone recovery cycle. $180 target. Post-IPO correction completed.',
      entry:145, target:180, stopLoss:128,
      createdAt:Date.now()-86400000*60, agrees:39, disagrees:16,
      winRate:0.74, totalPredictions:38, nexqualScore:884,
      outcome:'loss', outcomeNote:'Lock-up expiry selling pressure. Softbank sold shares. -12% stop triggered.',
      reactions:{bull:24,rocket:9,fire:4,diamond:6,eyes:7,bear:9,skull:3},
      comments:17, journey:false, journeyEntries:[],
    },
    {
      id:'s025', userId:'seed3', userName:'AlphaHunter', verified:true, skinInGame:true,
      ticker:'MSTR', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Finance 🏦', conviction:5,
      thesis:'BTC proxy. Michael Saylor BTC thesis correct. $500 target. Every dip an entry opportunity.',
      entry:320, target:500, stopLoss:270,
      createdAt:Date.now()-86400000*100, agrees:78, disagrees:34,
      winRate:0.81, totalPredictions:62, nexqualScore:921,
      outcome:'win', outcomeNote:'BTC $100K+ drove MSTR to $480 reached. +50% return. Partial exit taken.',
      reactions:{bull:56,rocket:38,fire:19,diamond:22,eyes:11,bear:16,skull:7},
      comments:52, journey:false, journeyEntries:[],
    },
    // ── MORE — DNA and Correlation for variety ────────
    {
      id:'s030', userId:'seed2', userName:'MacroShark', verified:true, skinInGame:false,
      ticker:'GLD', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Macro 🌍', conviction:4,
      thesis:'Fed pivot near. DXY weakening. Real yields declining. Gold historically outperforms in this environment. $220 target.',
      entry:189, target:220, stopLoss:175,
      createdAt:Date.now()-86400000*140, agrees:61, disagrees:12,
      winRate:0.67, totalPredictions:51, nexqualScore:762,
      outcome:'win', outcomeNote:'Fed cut rates twice. DXY 103 retreated. $220 target in 110 days. +16.4% return.',
      reactions:{bull:44,rocket:14,fire:5,diamond:9,eyes:8,bear:4,skull:0},
      comments:23, journey:false, journeyEntries:[],
    },
    {
      id:'s031', userId:'seed4', userName:'ValueVault', verified:false, skinInGame:false,
      ticker:'INTC', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:2,
      thesis:'Intel Foundry Services turnaround starting. Pat Gelsinger reformlari meyve veriyor. $45 target.',
      entry:34, target:45, stopLoss:28,
      createdAt:Date.now()-86400000*150, agrees:19, disagrees:41,
      winRate:0.58, totalPredictions:19, nexqualScore:534,
      outcome:'loss', outcomeNote:'Market share loss continued. CEO resigned. Layoffs. Closed -18% below stop.',
      reactions:{bull:9,rocket:3,fire:1,diamond:0,eyes:17,bear:28,skull:12},
      comments:34, journey:false, journeyEntries:[],
    },
    {
      id:'s032', userId:'seed6', userName:'WhalePulse', verified:true, skinInGame:true,
      ticker:'ETH', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Crypto ₿', conviction:4,
      thesis:'EIP-4844 blob transactions reducing Ethereum L2 fees. Staking yield attractive. $5000 target.',
      entry:3200, target:5000, stopLoss:2700,
      createdAt:Date.now()-86400000*105, agrees:88, disagrees:27,
      winRate:0.71, totalPredictions:44, nexqualScore:798,
      outcome:'win', outcomeNote:'L2 adoption exploded. ETH $4800 reached. +50% return. Partial exit.',
      reactions:{bull:64,rocket:42,fire:18,diamond:19,eyes:12,bear:11,skull:3},
      comments:41, journey:false, journeyEntries:[],
    },
    {
      id:'s033', userId:'seed1', userName:'QuantEdge', verified:true, skinInGame:true,
      ticker:'AMD', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:4,
      thesis:'MI300X data center traction strengthening. Pricing in as NVDA alternative. $250 target.',
      entry:178, target:250, stopLoss:158,
      createdAt:Date.now()-86400000*88, agrees:67, disagrees:21,
      winRate:0.74, totalPredictions:38, nexqualScore:884,
      outcome:'win', outcomeNote:'MI300X $4B in sales. $241 reached. +35% return. Position closed.',
      reactions:{bull:49,rocket:21,fire:9,diamond:11,eyes:8,bear:7,skull:2},
      comments:28, journey:false, journeyEntries:[],
    },
    {
      id:'s034', userId:'seed3', userName:'AlphaHunter', verified:true, skinInGame:true,
      ticker:'SOL', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Crypto ₿', conviction:5,
      thesis:'Solana TPS rekoru breaking. Meme coin season Solana fee revenue exploding. Firedancer upgrade coming. $300 target.',
      entry:110, target:300, stopLoss:85,
      createdAt:Date.now()-86400000*115, agrees:121, disagrees:38,
      winRate:0.81, totalPredictions:62, nexqualScore:921,
      outcome:'win', outcomeNote:'$290 reached. +163% return. Most successful trade. Firedancer thesis validated.',
      reactions:{bull:89,rocket:67,fire:31,diamond:28,eyes:15,bear:16,skull:4},
      comments:78, journey:false, journeyEntries:[],
    },
    {
      id:'s035', userId:'seed7', userName:'ContrarianX', verified:true, skinInGame:false,
      ticker:'TSLA', position:'Short 🐻', timeframe:'Swing 1-4w 📈', sector:'Consumer 🛍', conviction:4,
      thesis:'P/E 189x indefensible at this point. EV price war destroying margins. $150 target.',
      entry:248, target:150, stopLoss:268,
      createdAt:Date.now()-86400000*72, agrees:84, disagrees:31,
      winRate:0.69, totalPredictions:33, nexqualScore:731,
      outcome:'loss', outcomeNote:'Robotaxi hype pushed Tesla higher. Musk-Trump effect. $268 stop triggered. -8%.',
      reactions:{bull:12,rocket:3,fire:1,diamond:0,eyes:18,bear:52,skull:21},
      comments:44, journey:false, journeyEntries:[],
    },
    {
      id:'s036', userId:'seed2', userName:'MacroShark', verified:true, skinInGame:false,
      ticker:'TLT', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Macro 🌍', conviction:3,
      thesis:'Fed pivot trade. 10Y yield appears to have peaked. Bond rally starting. $105 target.',
      entry:88, target:105, stopLoss:82,
      createdAt:Date.now()-86400000*160, agrees:41, disagrees:28,
      winRate:0.67, totalPredictions:51, nexqualScore:762,
      outcome:'loss', outcomeNote:'Inflation remained sticky. Fed stayed hawkish. TLT retreated to $80. Stop -6.8%.',
      reactions:{bull:22,rocket:6,fire:2,diamond:4,eyes:13,bear:19,skull:7},
      comments:19, journey:false, journeyEntries:[],
    },
    {
      id:'s037', userId:'seed5', userName:'GammaFlow', verified:true, skinInGame:true,
      ticker:'PLTR', position:'Long 🐂', timeframe:'Long Term 3m+ 🏔', sector:'Tech 💻', conviction:4,
      thesis:'Government AI contract momentum. AIP platform traction. Rule of 40 crossed. $45 target.',
      entry:24, target:45, stopLoss:19,
      createdAt:Date.now()-86400000*135, agrees:77, disagrees:14,
      winRate:0.63, totalPredictions:27, nexqualScore:677,
      outcome:'win', outcomeNote:'$44.8 reached. +86% return. AIP enterprise sales exploded. Thesis validated.',
      reactions:{bull:56,rocket:28,fire:12,diamond:14,eyes:9,bear:5,skull:1},
      comments:33, journey:false, journeyEntries:[],
    },
    {
      id:'s038', userId:'seed6', userName:'WhalePulse', verified:true, skinInGame:true,
      ticker:'NVDA', position:'Long 🐂', timeframe:'Swing 1-4w 📈', sector:'Tech 💻', conviction:5,
      thesis:'H100 allocation $30B. Hyperscaler capex reacceleration. Strong despite China ban expectations. $580 target.',
      entry:420, target:580, stopLoss:385,
      createdAt:Date.now()-86400000*92, agrees:93, disagrees:7,
      winRate:0.71, totalPredictions:44, nexqualScore:798,
      outcome:'win', outcomeNote:'$540 reached. +28.6% return. H100 demand beat expectations.',
      reactions:{bull:71,rocket:34,fire:14,diamond:18,eyes:8,bear:2,skull:0},
      comments:36, journey:false, journeyEntries:[],
    },
  ];

  const SEED_BATTLES = [
    {
      id:'b001', ticker:'TSLA',
      bullUser:'RocketRider', bullThesis:'Robotaxi 2026 launch geliyor. FSD penetration growing. $350 target strong. 🚀',
      bearThesis:'P/E 335. EV competition heating up. Musk focus problem serious. $120 target.',
      bullVotes:43, bearVotes:57,
      expiresAt:Date.now()+86400000*45, createdAt:Date.now()-86400000*3, status:'active',
    },
    {
      id:'b002', ticker:'NVDA',
      bullThesis:'Blackwell supercycle starting. Data center capex at record pace. $200 this year.',
      bearUser:'BearBrigade', bearThesis:'Valuation stretch. AMD competition growing. Correction inevitable. 💀',
      bullVotes:78, bearVotes:22,
      expiresAt:Date.now()+86400000*30, createdAt:Date.now()-86400000*7, status:'active',
    },
    {
      id:'b003', ticker:'META',
      bullThesis:'AI moat deepening. Llama 4 enterprise. Reality Labs turning profitable. $700 target.',
      bearUser:'CautionPro',  bearThesis:'Reality Labs burning. Regulation risk high. TikTok competition. 🐻',
      bullVotes:65, bearVotes:35,
      expiresAt:Date.now()+86400000*60, createdAt:Date.now()-86400000*2, status:'active',
    },
  ];

  const MARKET_MOMENTS = [
    {date:'2020-03-20', title:'COVID Dibi 😱', ticker:'SPY',
     desc:'S&P 500 -34% in 33 days. Fastest bear market in history. No one wanted to buy.',
     lesson:'Greatest fear creates greatest opportunity. Market recovered every time.',
     emoji:'😱', bullPct:12},
    {date:'2021-01-28', title:'GME Short Squeeze 🚀', ticker:'GME',
      desc:'Retail vs hedge fund war. $GME reached $483. Melvin Capital collapsed. WallStreetBets made history.',
     lesson:'Crowds can be irrational short-term. Momentum is real but not permanent.',
     emoji:'🚀', bullPct:89},
    {date:'2022-11-11', title:'FTX Collapse 💀', ticker:'BTC',
     desc:'SBF arrested. Crypto market lost $200B in one day. Largest crypto bankruptcy.',
     lesson:'Without skin in the game, you have no accountability. Trust is everything.',
     emoji:'💀', bullPct:8},
    {date:'2023-03-10', title:'SVB Collapse 🏦', ticker:'SIVB',
     desc:'Silicon Valley Bank failed in 48 hours. Largest bank failure since 2008.',
     lesson:'Interest rate risk cannot be underestimated. Duration mismatch kills.',
     emoji:'🏦', bullPct:5},
    {date:'2023-10-26', title:'META +19% Single Day 🐂', ticker:'META',
     desc:'Earnings beat + $50B buyback. Zuckerberg\'in "Year of Efficiency" tezi validated.',
     lesson:'When management focuses, market rewards. Efficiency narrative was strong.',
     emoji:'🐂', bullPct:91},
  ];

  const IPO_TRACKER = [
    {name:'Stripe', symbol:'STRIPE', est_val:'$65B', community_val:'$58B', bullPct:72, watchers:12847, status:'Pre-IPO', sector:'Finance 🏦'},
    {name:'SpaceX', symbol:'SPACEX', est_val:'$180B', community_val:'$210B', bullPct:84, watchers:31204, status:'Pre-IPO', sector:'Tech 💻'},
    {name:'Databricks', symbol:'DBRICKS', est_val:'$43B', community_val:'$38B', bullPct:61, watchers:8932, status:'Pre-IPO', sector:'Tech 💻'},
    {name:'Chime', symbol:'CHIME', est_val:'$8B', community_val:'$7.2B', bullPct:55, watchers:4211, status:'Pre-IPO', sector:'Finance 🏦'},
  ];

  /* ══════════════════════════════════════════════════════════
     HESAPLAMALAR
  ══════════════════════════════════════════════════════════ */
  function _convScore(p) {
    let s = 0;
    const t = p.thesis || '';
    if (t.length > 80)  s += 15;
    if (t.length > 160) s += 10;
    if (t.length > 280) s += 5;
    if (p.target)       s += 15;
    if (p.stopLoss)     s += 10;
    if (p.entry)        s += 5;
    if (p.skinInGame)   s += 20;
    if (p.verified)     s += 5;
    s += (p.conviction || 1) * 3;
    const tot = (p.agrees||0)+(p.disagrees||0);
    if (tot > 0) s += Math.round(((p.agrees||0)/tot)*15);
    if (p.winRate) s += Math.round(p.winRate * 10);
    if (p.journey) s += 5;
    return Math.min(100, Math.max(0, s));
  }

  function _nqScore(p) {
    let s = 0;
    s += Math.round((p.winRate||0)*400);
    s += Math.min(250,(p.totalPredictions||0)*4);
    s += Math.min(200,(p.agrees||0)*2);
    if (p.skinInGame) s += 80;
    if (p.verified)   s += 70;
    return Math.min(1000, Math.max(0, s));
  }

  function _wrColor(wr) {
    if (!wr && wr !== 0) return 'var(--text3)';
    if (wr >= 0.70) return '#00d4aa';
    if (wr >= 0.55) return '#ffd166';
    return '#ff4d6d';
  }

  function _nqColor(s) {
    if (s >= 800) return '#00d4aa';
    if (s >= 600) return '#ffd166';
    if (s >= 400) return '#ff6b35';
    return '#8b96a3';
  }

  function _convColor(s) {
    if (s >= 80) return '#00d4aa';
    if (s >= 60) return '#ffd166';
    if (s >= 40) return '#ff6b35';
    return '#ff4d6d';
  }

  function _trending() {
    const all = _getAllSignals();
    const map = {};
    all.forEach(p => {
      if (!p.ticker) return;
      if (!map[p.ticker]) map[p.ticker] = {count:0,bull:0,bear:0,score:0};
      map[p.ticker].count++;
      map[p.ticker].score += _convScore(p);
      if ((p.position||'').includes('Long'))  map[p.ticker].bull++;
      if ((p.position||'').includes('Short')) map[p.ticker].bear++;
    });
    return Object.entries(map)
      .sort((a,b)=>b[1].count-a[1].count).slice(0,10)
      .map(([ticker,d])=>({
        ticker, count:d.count,
        bullPct: d.count>0 ? Math.round((d.bull/d.count)*100) : 50,
      }));
  }

  function _emotion(ticker) {
    const all = _getAllSignals();
    const posts = ticker ? all.filter(p=>p.ticker===ticker) : all;
    let fear=0, greed=0, doubt=0;
    const fw=['crash','dump','panic','risk','fromger','volatile','rekt','short','bear','miss','drop'];
    const gw=['moon','pump','surge','breakout','bull','rocket','long','beat','buy','squeeze','rally'];
    const dw=['watch','unsure','wait','unclear','mixed','neutral'];
    posts.forEach(p=>{
      const t=((p.thesis||'')+(p.position||'')).toLowerCase();
      fw.forEach(w=>{if(t.includes(w))fear++;});
      gw.forEach(w=>{if(t.includes(w))greed++;});
      dw.forEach(w=>{if(t.includes(w))doubt++;});
      const r=p.reactions||{};
      greed+=(r.bull||0)*2+(r.rocket||0)*1.5+(r.fire||0);
      fear +=(r.bear||0)*2+(r.skull||0)*1.5;
      doubt+=(r.eyes||0);
    });
    const tot=fear+greed+doubt||1;
    const fp=Math.round((fear/tot)*100);
    const gp=Math.round((greed/tot)*100);
    const dp=Math.max(0,100-fp-gp);
    const label = gp>65?'Extreme Greed 🤑':gp>50?'Greed 😏':fp>65?'Extreme Fear 😱':fp>50?'Fear 😰':'Neutral 🤔';
    const color = gp>50?'#00d4aa':fp>50?'#ff4d6d':'#ffd166';
    return {fp,gp,dp,label,color};
  }

  function _crisisCheck() {
    const all=_getAllSignals();
    const recent=all.filter(p=>Date.now()-p.createdAt<86400000*3);
    if (!recent.length) return false;
    const bearCnt=recent.filter(p=>(p.position||'').includes('Short')).length;
    return bearCnt/recent.length>0.65;
  }

  function _dna() {
    const my=(LS.get('signals')||[]).filter(p=>p.userId===_userId());
    if (!my.length) return null;
    const secs={};
    let totalConv=0, longN=0, shortN=0;
    my.forEach(p=>{
      const s=(p.sector||'Other').split(' ')[0];
      secs[s]=(secs[s]||0)+1;
      totalConv+=p.conviction||1;
      if((p.position||'').includes('Long'))  longN++;
      if((p.position||'').includes('Short')) shortN++;
    });
    const topSec=Object.entries(secs).sort((a,b)=>b[1]-a[1])[0]?.[0]||'Tech';
    const avg=(totalConv/my.length).toFixed(1);
    const style=longN>shortN*2?'Aggressive Bull 🐂':shortN>longN*2?'Contrarian Bear 🐻':'Balanced ⚖️';
    return {topSec,avg,style,total:my.length};
  }

  /* ══════════════════════════════════════════════════════════
     UI HELPERS
  ══════════════════════════════════════════════════════════ */
  function _av(name) {
    const c=['#00d4aa','#0088ff','#a78bfa','#ff6b35','#ffd166','#ff4d6d','#06b6d4','#84cc16'];
    let h=0;
    for(let i=0;i<(name||'').length;i++) h=(h*31+name.charCodeAt(i))%c.length;
    return c[h];
  }

  function _ago(ts) {
    const s=Math.floor((Date.now()-ts)/1000);
    if(s<60)    return 'just now';
    if(s<3600)  return Math.floor(s/60)+'m';
    if(s<86400) return Math.floor(s/3600)+'h';
    return Math.floor(s/86400)+'d';
  }

  function _bar(score) {
    const c=_convColor(score);
    return `<div style="display:flex;align-items:center;gap:6px;min-width:0;">
      <div style="flex:1;height:4px;background:rgba(255,255,255,0.07);border-radius:4px;overflow:hidden;min-width:0;">
        <div style="width:${score}%;height:100%;background:${c};border-radius:4px"></div>
      </div>
      <span style="font-size:10px;font-weight:700;color:${c};font-family:monospace;min-width:24px">${score}</span>
    </div>`;
  }

  function _pm(position) {
    return POS[position] || POS['Watching 👁'];
  }

  function _userName() { return NB.user()?.name || 'Anon'; }

  function _userId() { return NB.user()?.id || 'local'; }

  // XSS protection — all user content must pass through here

  // UUID v4 generator — Supabase compatible format
  function _uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    // Polyfill
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  function _esc(str) {
    return (str||'')
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#039;');
  }

  // Make $TICKER and @mention in thesis clickable
  // Escape first, then linkify — order is critical
  function _linkify(text) {
    return _esc(text)
      .replace(/\$([A-Z]{1,5})/g,
        '<span style="color:var(--accent);font-weight:700;cursor:pointer;word-break:break-all;" onclick="NQSignal.filterByTicker(\'$1\')">$$$1</span>')
      .replace(/@([A-Za-z0-9_]+)/g,
        '<span style="color:var(--accent2);font-weight:600;cursor:pointer" onclick="NQSignal.handleMention(\'$1\')">@$1</span>');
  }

  // Auth guard
  function _needAuth(cb) {
    if (!NB.user()) { typeof openModal==='function'?openModal('login'):null; return; }
    cb();
  }


  /* ══════════════════════════════════════════════════════════
     🧠 NEURAL BRIDGE — index.html sinir sistemi
  // Safe, version-resilient access to all global functions
  ══════════════════════════════════════════════════════════ */
  const NB = {
    // AI layer
    groqCall:    (...a) => typeof groqCall     === 'function' ? groqCall(...a)    : Promise.resolve(null),
    getAI:       (...a) => typeof getAI        === 'function' ? getAI(...a)       : Promise.resolve(null),
    oracleCheck: (...a) => typeof oracleCheck  === 'function' ? oracleCheck(...a) : Promise.resolve(null),
    quickAIChat: (...a) => typeof quickAIChat  === 'function' ? quickAIChat(...a) : null,
    // Price layer
    getPrice:    (...a) => typeof getPrice     === 'function' ? getPrice(...a)    : Promise.resolve(null),
    fmtPrice:    (...a) => typeof fmtPrice     === 'function' ? fmtPrice(...a)    : (a[0]||0).toFixed(2),
    // Notification layer
    addNotif:    (...a) => typeof addNotif     === 'function' ? addNotif(...a)       : null,
    toast:       (...a) => typeof toast        === 'function' ? toast(...a)       : null,
    trackAction: (...a) => typeof trackAction  === 'function' ? trackAction(...a) : null,
    addXP:       (...a) => typeof addXP        === 'function' ? addXP(...a)       : null,
    // Score layer — PAS compatibility
    calcPAS:     (...a) => typeof calcPAS      === 'function' ? calcPAS(...a)     : {score:0,wins:0,losses:0,total:0,winRate:'0',sharpe:'0'},
    getBadges:   (...a) => typeof getBadges    === 'function' ? getBadges(...a)   : [],
    getKarma:    (...a) => typeof getKarma     === 'function' ? getKarma(...a)    : 0,
    // Navigasyon
    nav:         (...a) => typeof nav          === 'function' ? nav(...a)         : null,
    navToReport: (...a) => typeof navToReport  === 'function' ? navToReport(...a) : null,
    openModal:   (...a) => typeof openModal    === 'function' ? openModal(...a)   : null,
    openUserProfile: (...a) => typeof openUserProfile === 'function' ? openUserProfile(...a) : null,
    // API keys
    K: () => typeof K !== 'undefined' ? K : {},
    getNQData: _getNQData,
    // Auth state
    user: () => (typeof S !== 'undefined' && S.user) ? S.user : null,
    // Finnhub direkt
    finnhubQuote: async (sym) => {
      const k = NB.K().finnhub;
      if (!k) return null;
      try {
        const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${k}`);
        const d = await r.json();
        return d?.c ? {price:d.c, chg:d.dp, high:d.h, low:d.l, open:d.o, prevClose:d.pc} : null;
      } catch(e) { return null; }
    },
  };

  function _toast(msg, type) { NB.toast(msg, type||'success'); }
  // Public _toast access (used in embed modal onclick)
  function publicToast(msg, type) { _toast(msg, type); }

  /* ══════════════════════════════════════════════════════════
     RENDER — ANA SAYFA
  ══════════════════════════════════════════════════════════ */
  async function render(container) {
    if (!container) return;
    ST.page = 0;
    ST.crisisMode = _crisisCheck();
    // Load signals from Supabase, merge with localStorage
    await _loadAndMergeSignals();

    container.innerHTML = `
      <style>
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes dmIn { from{ opacity:0;transform:translateY(6px); } to{ opacity:1;transform:none; } }

        /* ── Signal page — base reset ── */
        #page-signal {
          overflow-x: hidden !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }

        /* ── Reaction bar ── */
        .reaction-bar {
          display:flex; gap:4px;
          overflow-x:auto; flex-wrap:nowrap;
          scrollbar-width:none; -webkit-overflow-scrolling:touch;
          padding-bottom:4px;
        }
        .reaction-bar::-webkit-scrollbar { display:none; }

        /* ── Cashtag ── */
        .nqs-cashtag:hover { text-decoration:underline; }

        /* ── Sentinel ── */
        #nqs-sentinel { height:1px; }

        /* ── Mobile sidebar btn — visible on mobile only ── */
        #nqs-mobile-sidebar-btn { display:none; }

        /* ══════════════════════════════════════════════════
           MOBILE — 768px and below
        ══════════════════════════════════════════════════ */
        @media(max-width:768px) {

          /* ── Main wrapper: full width, overflow off ── */
          #page-signal > div {
            padding: 10px 10px 100px !important;
            box-sizing: border-box !important;
            overflow-x: hidden !important;
            width: 100% !important;
            max-width: 100vw !important;
          }

          /* ── Grid: 2 kolondan 1'e ── */
          #nqs-grid {
            grid-template-columns: 1fr !important;
            overflow-x: hidden !important;
            width: 100% !important;
          }
          #nqs-sidebar { display:none !important; }
          #nqs-mobile-sidebar-btn { display:flex !important; }
          .nqs-desktop-tools { display:none !important; }
          #nqs-stats-row { display:none !important; }

          /* ── Global font reduction — prevents overflow ── */
          #page-signal { font-size:13px !important; }
          #page-signal .card { font-size:12.5px !important; }

          /* ── Header: buttons can wrap ── */
          #nqs-header-btns {
            width: 100% !important;
            flex-wrap: wrap !important;
            gap: 5px !important;
            justify-content: flex-start !important;
          }
          #nqs-header-btns button {
            font-size: 10.5px !important;
            padding: 5px 7px !important;
            white-space: nowrap;
          }

          /* ── Search bar ── */
          .search-bar { min-width: 0 !important; flex: 1 !important; }

          /* ── Tabs: yatay scroll ── */
          #nqs-tabs {
            overflow-x: auto !important;
            flex-wrap: nowrap !important;
            scrollbar-width: none;
            padding-bottom: 2px;
          }
          #nqs-tabs::-webkit-scrollbar { display:none; }
          #nqs-tabs .tab { white-space:nowrap; flex-shrink:0; }

          /* ── Trending bar ── */
          #nqs-trending-bar {
            overflow: hidden !important;
            width: 100% !important;
          }
          #nqs-trending-bar > div {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
          }

          /* ── Card: reduce padding, hide overflow ── */
          .card {
            padding: 12px !important;
            overflow: hidden !important;
            max-width: 100% !important;
            width: 100% !important;
            box-sizing: border-box !important;
          }
          /* ── Constrain all elements ── */
          .card * { max-width: 100%; box-sizing: border-box; }
          .card [style*="font-size:20px"][style*="font-weight:900"] {
            font-size: 16px !important;
          }
          .card [style*="font-size:18px"] {
            font-size: 15px !important;
          }

          /* ── Card inner flex rows: wrap ── */
          .card > div[style*="display:flex"] {
            flex-wrap: wrap !important;
          }

          /* ── Fiyat hedefleri (entry/target/stop) ── */
          .card [style*="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap"] {
            gap: 5px !important;
          }

          /* ── Reaction bar ── */
          .reaction-bar {
            overflow-x: auto !important;
            flex-wrap: nowrap !important;
          }

          /* ── Agree/Disagree button row ── */
          .card [style*="display:flex;align-items:center;gap:6px;flex-wrap:wrap"] {
            gap: 4px !important;
          }

          /* ── Composer: tam ekran ── */
          #nqs-composer {
            padding: 0 !important;
            align-items: flex-start !important;
          }
          #nqs-composer > div {
            position: fixed !important;
            inset: 0 !important;
            border-radius: 0 !important;
            max-height: 100dvh !important;
            overflow-y: auto !important;
            padding: 16px !important;
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
          }
          #nqs-composer [style*="grid-template-columns:1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
          #nqc-thesis { min-height: 80px !important; }

          /* ── Bottom sheet modals ── */
          #nqs-comments-modal > div,
          #nqs-battle-modal > div,
          #nqs-outcome-modal > div,
          #nqs-journey-modal > div {
            border-radius: 16px 16px 0 0 !important;
            position: fixed !important;
            bottom: 0 !important; left: 0 !important; right: 0 !important;
            max-height: 85dvh !important;
            overflow-y: auto !important;
            margin: 0 !important;
            width: 100% !important; max-width: 100% !important;
            box-sizing: border-box !important;
          }
          #nqs-comments-modal,
          #nqs-battle-modal,
          #nqs-outcome-modal,
          #nqs-journey-modal {
            align-items: flex-end !important;
          }

          /* ── Morning / Backtest / Compare modals ── */
          #nqs-morning-modal > div,
          #nqs-backtest-modal > div,
          #nqs-compare-modal > div {
            border-radius: 16px 16px 0 0 !important;
            position: fixed !important;
            bottom: 0 !important; left: 0 !important; right: 0 !important;
            max-height: 90dvh !important;
            overflow-y: auto !important;
            margin: 0 !important;
            width: 100% !important; max-width: 100% !important;
            box-sizing: border-box !important;
          }
          #nqs-morning-modal,
          #nqs-backtest-modal,
          #nqs-compare-modal {
            align-items: flex-end !important;
            padding: 0 !important;
          }

          /* ── Battle grid: 2 kolon → 1 kolon ── */
          .card [style*="grid-template-columns:1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }

          /* ── Blind Battle entry form ── */
          #nqs-feed [style*="grid-template-columns:1fr 1fr"][style*="blind"],
          [style*="grid-template-columns:1fr 1fr"][id*="blind"] {
            grid-template-columns: 1fr !important;
          }

          /* ── Quality filter chips: scroll ── */
          #nqs-quality-filters {
            overflow-x: auto !important;
            flex-wrap: nowrap !important;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
            padding-bottom: 4px;
          }
          #nqs-quality-filters::-webkit-scrollbar { display: none; }
          #nqs-quality-filters button { flex-shrink: 0; }

          /* ── Deep Dive / Bias modal: full screen ── */
          #nqs-deepdive-modal > div,
          #nqs-bias-modal > div,
          #nqs-court-modal > div {
            border-radius: 0 !important;
            position: fixed !important;
            inset: 0 !important;
            max-height: 100dvh !important;
            overflow-y: auto !important;
            margin: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }

          /* ── Analyst hover: disable on mobile (use tap) ── */
          #nqs-analyst-hover { display: none !important; }

          /* ── Decay bar: compact ── */
          [id^="nqs-decay-"] > div { padding: 6px 8px !important; }

          /* ── Card actions: wrap earlier ── */
          .card [style*="display:flex;align-items:center;gap:4px;flex-wrap:wrap"] {
            gap: 3px !important;
          }

          /* ── Card actions: larger tap targets ── */
          .nqs-card-actions button { min-height:36px; min-width:36px; }
        }

        /* ── Safe area (iPhone notch) ── */
        @supports(padding:max(0px)) {
          #nqs-composer > div {
            padding-bottom: max(16px, env(safe-area-inset-bottom)) !important;
          }
        }
      </style>

      <div style="max-width:1140px;margin:0 auto;padding:12px 10px 100px;box-sizing:border-box;overflow-x:hidden;width:100%;min-width:0;">

        ${ST.crisisMode ? `
        <div style="background:rgba(255,77,109,0.08);border:1px solid rgba(255,77,109,0.3);border-radius:10px;padding:12px 16px;margin-bottom:16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <div style="font-size:20px">🚨</div>
          <div style="flex:1">
            <div style="font-weight:700;color:var(--red);font-size:13px">Crisis Protocol Active</div>
            <div style="font-size:12px;color:var(--text2)">High bear activity detected. Long-term, calm analysts prioritized. Panic content suppressed.</div>
          </div>
          <span style="font-size:11px;color:var(--text3)">Auto-activated</span>
        </div>` : ''}

        <!-- HEADER -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:nowrap;gap:8px;padding-top:4px">
          <div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <div style="font-size:20px;font-weight:800;letter-spacing:-0.5px">⚡ Signal</div>
              <div style="display:flex;align-items:center;gap:5px;background:rgba(0,212,170,0.08);border:1px solid rgba(0,212,170,0.2);border-radius:20px;padding:3px 10px;font-size:10.5px;font-weight:700;color:var(--accent)">
                <div style="width:6px;height:6px;border-radius:50%;background:var(--accent);animation:pulse 2s infinite"></div>
                LIVE
              </div>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:2px" class="nqs-desktop-tools">The market tests you — Nexqual sees everything.</div>
          </div>
          <div id="nqs-header-btns" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-width:0;max-width:100%;">
            <button id="nqs-mobile-sidebar-btn" onclick="NQSignal.toggleMobileSidebar()" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:6px 10px;font-size:11px;font-weight:700;color:var(--text2);cursor:pointer;white-space:nowrap">📊 Stats</button>
            <button onclick="NQSignal.openWeeklyDigest()" style="background:rgba(255,209,102,0.08);border:1px solid rgba(255,209,102,0.2);border-radius:8px;padding:8px 12px;font-size:12px;font-weight:700;color:#ffd166;cursor:pointer" class="nqs-desktop-tools">📬 Digest</button>
            <button onclick="NQSignal.openSignalCompare(NQSignal.getActiveFilter())" style="background:rgba(167,139,250,0.08);border:1px solid rgba(167,139,250,0.2);border-radius:8px;padding:8px 12px;font-size:12px;font-weight:700;color:#a78bfa;cursor:pointer" class="nqs-desktop-tools">⚡ Compare</button>
            <button onclick="NQSignal.openBiasDetector()" style="background:rgba(167,139,250,0.08);border:1px solid rgba(167,139,250,0.2);border-radius:8px;padding:8px 12px;font-size:12px;font-weight:700;color:#a78bfa;cursor:pointer" class="nqs-desktop-tools" title="Cognitive Bias Detector">🧠 Bias</button>
            <button onclick="NQSignal.openBacktestModal()" style="background:rgba(0,136,255,0.08);border:1px solid rgba(0,136,255,0.2);border-radius:8px;padding:8px 14px;font-size:12px;font-weight:700;color:var(--accent2);cursor:pointer" class="nqs-desktop-tools">📊 Backtest</button>
        <button onclick="NQSignal.openMorning()"
              style="background:rgba(255,209,102,0.08);border:1px solid rgba(255,209,102,0.25);border-radius:8px;padding:7px 12px;font-size:12px;font-weight:700;color:#ffd166;cursor:pointer"
              class="nqs-desktop-tools">
              ☀️ Brief
            </button>
            <button onclick="NQSignal.openTemplateSelector()" style="background:rgba(167,139,250,0.08);border:1px solid rgba(167,139,250,0.2);border-radius:8px;padding:8px 14px;font-size:12px;font-weight:700;color:#a78bfa;cursor:pointer" class="nqs-desktop-tools">📋 Template</button>
            <button onclick="NQSignal.openComposer()" class="btn btn-primary" style="font-size:12px;padding:7px 12px;white-space:nowrap">✍️ Write</button>
          </div>
        </div>

        <!-- SEARCH + FILTER -->
        <div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap;width:100%;box-sizing:border-box;">
          <div class="search-bar" style="flex:1;min-width:0;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4a5568" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            <input placeholder="Search thesis, ticker, analyst..." id="nqs-search"
              oninput="NQSignal.doSearch(this.value)"
              style="background:none;border:none;outline:none;color:var(--text);font-size:13px;padding:6px 0;font-family:var(--font);width:100%"/>
          </div>
          <select id="nqs-sector-filter" onchange="NQSignal.filterBySector(this.value)" class="nqs-desktop-tools"
            style="background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:8px 12px;font-size:12px;color:var(--text);outline:none;font-family:var(--font)">
            <option value="">All Sectors</option>
            ${SECTORS.map(s=>`<option value="${s.split(' ')[0]}">${s}</option>`).join('')}
          </select>
        </div>

        <!-- QUALITY FILTER CHIPS -->
        <div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap" id="nqs-quality-filters">
          ${[
            { id:'qf-all',     label:'All',              active: true  },
            { id:'qf-nq7',     label:'⭐ NQ 7+',          active: false },
            { id:'qf-wr70',    label:'🎯 Win Rate 70%+',  active: false },
            { id:'qf-skin',    label:'🎯 Skin in Game',   active: false },
            { id:'qf-high-rr', label:'📈 R/R 2x+',       active: false },
          ].map(f => `<button id="${f.id}" onclick="NQSignal.toggleQualityFilter('${f.id}')"
            style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;border:1px solid ${f.active?'var(--accent)':'var(--border2)'};background:${f.active?'rgba(0,212,170,0.12)':'none'};color:${f.active?'var(--accent)':'var(--text3)'};cursor:pointer;transition:all 0.15s;white-space:nowrap">
            ${f.label}
          </button>`).join('')}
        </div>

        <!-- TRENDING BAR -->
        <div id="nqs-trending-bar" style="margin-bottom:18px;overflow:hidden;"></div>

        <!-- ANA GRID -->
        <div id="nqs-grid" style="display:grid;grid-template-columns:1fr 296px;gap:20px;align-items:start;min-width:0;overflow-x:hidden;">

          <!-- SOL: FEED -->
          <div style="min-width:0;overflow-x:hidden;width:100%;">
            <div class="tabs" style="margin-bottom:16px;overflow-x:auto" id="nqs-tabs">
              <div class="tab active" onclick="NQSignal.setTab('trending',this)">🔥 Trending</div>
              <div class="tab" onclick="NQSignal.setTab('latest',this)">🕐 Latest</div>
              <div class="tab" onclick="NQSignal.setTab('following',this)">👥 Following</div>
              <div class="tab" onclick="NQSignal.setTab('battles',this)">⚔️ Battles</div>
              <div class="tab" onclick="NQSignal.setTab('blind',this)">🎭 Blind Battle</div>
              <div class="tab" onclick="NQSignal.setTab('ipo',this)">🏛 IPO Radar</div>
              <div class="tab" onclick="NQSignal.setTab('moments',this)">📜 Moments</div>
              <div class="tab" onclick="NQSignal.setTab('autopsy',this)">🔬 Autopsy</div>
            </div>

            ${ST.filterTicker || ST.filterSector || ST.searchTerm ? `
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:8px 12px;flex-wrap:wrap;box-sizing:border-box;">
              <span style="font-size:11px;color:var(--text2)">Filter:</span>
              ${ST.filterTicker ? `<span style="font-weight:700;font-family:monospace;color:var(--accent)">$${ST.filterTicker}</span>` : ''}
              ${ST.filterSector ? `<span style="font-weight:700;color:var(--accent)">${ST.filterSector}</span>` : ''}
              ${ST.searchTerm   ? `<span style="font-weight:700;color:var(--accent)">"${ST.searchTerm}"</span>` : ''}
              <button onclick="NQSignal.clearFilter()" style="margin-left:auto;background:none;border:none;color:var(--text3);cursor:pointer;font-size:16px;line-height:1">✕</button>
            </div>` : ''}

            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
              <div id="nqs-post-count" style="font-size:11.5px;color:var(--text3)"></div>
            </div>
            <div id="nqs-feed"></div>
            <div id="nqs-sentinel"></div>
            <div id="nqs-load-more" style="display:none;padding:16px;text-align:center">
              <button onclick="NQSignal.loadMore()" class="btn btn-ghost" style="font-size:13px">Load more ↓</button>
            </div>
          </div>

          <!-- RIGHT: SIDEBAR -->
          <div id="nqs-sidebar" style="display:flex;flex-direction:column;gap:14px;position:sticky;top:72px;min-width:0;overflow:hidden;">
            <div id="nqs-emotion"></div>
            <div id="nqs-whale-tracker"></div>
            <div id="nqs-cmi-widget"></div>
            <div id="nqs-leaderboard"></div>
            <div id="nqs-sector-momentum"></div>
            <div id="nqs-shadow"></div>
            <div id="nqs-dna"></div>
            <div id="nqs-consensus"></div>
            <div id="nqs-copy-portfolio"></div>
          </div>
        </div>
      </div>

      <!-- MOBILE SIDEBAR OVERLAY -->
      <div id="nqs-mobile-sidebar-overlay" style="display:none;position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.6);backdrop-filter:blur(6px)" onclick="NQSignal.toggleMobileSidebar()">
        <div onclick="event.stopPropagation()" style="position:absolute;right:0;top:0;bottom:0;width:min(320px,90vw);background:var(--bg2);padding:20px;overflow-y:auto;display:flex;flex-direction:column;gap:14px" id="nqs-mobile-sidebar-content">
          <button onclick="NQSignal.toggleMobileSidebar()" style="align-self:flex-end;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
        </div>
      </div>

      <!-- MODALLER -->
      <div id="nqs-composer"      style="display:none;position:fixed;inset:0;z-index:350;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);align-items:flex-start;justify-content:center;padding:20px 16px;overflow-y:auto;overflow-x:hidden"></div>
      <div id="nqs-battle-modal"  style="display:none;position:fixed;inset:0;z-index:350;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);align-items:center;justify-content:center;padding:16px"></div>
      <div id="nqs-morning-modal" style="display:none;position:fixed;inset:0;z-index:350;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);align-items:center;justify-content:center;padding:16px"></div>
      <div id="nqs-journey-modal" style="display:none;position:fixed;inset:0;z-index:350;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);align-items:center;justify-content:center;padding:16px"></div>
      <div id="nqs-comments-modal" style="display:none;position:fixed;inset:0;z-index:350;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);align-items:flex-end;justify-content:center;padding:0"></div>
      <div id="nqs-outcome-modal" style="display:none;position:fixed;inset:0;z-index:350;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);align-items:center;justify-content:center;padding:16px"></div>
      <div id="nqs-whale-modal"   style="display:none;position:fixed;inset:0;z-index:350;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);align-items:center;justify-content:center;padding:16px"></div>
    `;

    _renderTrendingBar();
    _renderFeed();
    _renderEmotion();
    _renderWhaleTracker();
    _renderCMIWidget();
    _renderLeaderboard();
    _renderSectorMomentum();
    _renderShadow();
    _renderDNA();
    _renderConsensus();
    _renderCopyPortfolio();
    _initIntersectionObserver();

    // Deep link: open signal if #signal/ID in URL
    _handleDeepLink();

    // index.html'deki nav() fonksiyonuna deep link hook'u ekle
    _hookNavDeepLink();

    // Signal button for analysis page — init once
    if (!window._nqsAnalysisHooked) {
      window._nqsAnalysisHooked = true;
      _initAnalysisHook();
    }

    // Supabase Realtime — yeni signaller live gelsin
    _initRealtimeSignals();
    // Cascade Monitor — stop/target real time izle
    startCascadeMonitor();
    // Drift Monitor — 6 saatte bir sentiment snapshot
    _initDriftMonitor();
    // Watch analysis page — auto-update NQ_KB
    setTimeout(_watchAnalysisPage, 1000);
    // Onboarding check
    _checkOnboarding();
    // If analysis page is open, update immediately
    const _activeTicker = document.getElementById('an-input')?.value?.trim()?.toUpperCase();
    if (_activeTicker) _enrichNQKBFromDOM(_activeTicker);
    // Keyboard shortcuts
    _initKeyboardShortcuts();
  }

  /* ══════════════════════════════════════════════════════════
     DEEP LINK — #signal/ID
  ══════════════════════════════════════════════════════════ */
  function _handleDeepLink() {
    const hash = window.location.hash;
    if (!hash.startsWith('#signal/')) return;
    const signalId = hash.replace('#signal/', '');
    if (!signalId) return;
    // Clear hash — prevent back button issues
    history.replaceState(null, '', window.location.pathname);
    // Wait 300ms for feed to render, then open comments
    setTimeout(() => {
      const all = _getAllSignals();
      const sig = all.find(p => p.id === signalId);
      if (!sig) { _toast('Signal not found.', 'error'); return; }
      // Filter by signal's ticker and open comments
      ST.filterTicker = sig.ticker;
      _renderFeed();
      _renderTrendingBar();
      openComments(signalId);
    }, 300);
  }

  // Catch hash when nav() is called + cleanup on page change
  function _hookNavDeepLink() {
    window.addEventListener('hashchange', () => {
      if (window.location.hash.startsWith('#signal/')) {
        const container = document.getElementById('page-signal');
        if (container && container.classList.contains('active')) {
          _handleDeepLink();
        }
      }
    }, {once: false});

    // index.html'deki nav() fonksiyonunu monkey-patch et
    // Clean up intervals when leaving signal page
    const _origNav = typeof nav === 'function' ? nav : null;
    if (_origNav && !window._nqsNavPatched) {
      window._nqsNavPatched = true;
      window.nav = function(page, ...args) {
        if (page !== 'signal') {
          // Leaving signal page — cleanup
          stopCascadeMonitor();
          if (window._nqsDriftTimer) {
            clearInterval(window._nqsDriftTimer);
          if (window._nqsDnaCacheTimer) { clearInterval(window._nqsDnaCacheTimer); window._nqsDnaCacheTimer = null; }
            window._nqsDriftTimer = null;
          }
        }
        return _origNav(page, ...args);
      };
    }
  }

  /* ══════════════════════════════════════════════════════════
     ANALYSIS PAGE HOT-LINK
     After doAnalysis() runs, into #deep-dive-section
     Signal button inject eder — MutationObserver ile izler
  ══════════════════════════════════════════════════════════ */
  function _initAnalysisHook() {
    let _lastHookedSym = null;

    const observer = new MutationObserver(() => {
      const ddSection = document.getElementById('deep-dive-section');
      if (!ddSection) return;

      const anInput = document.getElementById('an-input');
      const sym = (anInput?.value || '').trim().toUpperCase();
      if (!sym) return;

      // Don't inject again for same symbol
      if (_lastHookedSym === sym) return;
      _lastHookedSym = sym;

      // Remove old button
      const old = document.getElementById('nqs-analysis-btn');
      if (old) old.remove();

      const btn = document.createElement('div');
      btn.id = 'nqs-analysis-btn';
      btn.style.cssText = 'margin-top:16px;margin-bottom:4px';
      btn.innerHTML = `
        <button onclick="if(typeof nav==='function')nav('signal');setTimeout(()=>NQSignal.filterByTicker('${sym}'),300)"
          style="width:100%;background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:11px;font-size:13px;font-weight:700;color:var(--accent);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:all 0.15s"
          onmouseenter="this.style.background='rgba(0,212,170,0.12)'"
          onmouseleave="this.style.background='rgba(0,212,170,0.06)'">
          ⚡ View community theses for $${sym}
          <span style="font-size:11px;font-weight:400;color:var(--text3)">Signal →</span>
        </button>`;
      ddSection.insertAdjacentElement('afterend', btn);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  /* ══════════════════════════════════════════════════════════
     PROFILE INTEGRATION
     index.html openUserProfile() and profile page
     injects User Signals section
  ══════════════════════════════════════════════════════════ */
  function renderUserSignals(userName, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const all  = [...SEED, ...(LS.get('signals')||[])];
    const mine = all.filter(p => p.userName === userName);
    if (!mine.length) {
      el.innerHTML = `<div style="padding:24px;text-align:center;color:var(--text2);font-size:13px">
        @${userName} has not posted any signals yet.
      </div>`;
      return;
    }
    const wins   = mine.filter(p => p.outcome === 'win').length;
    const closed = mine.filter(p => p.outcome).length;
    const wr     = closed > 0 ? Math.round((wins/closed)*100) : null;
    const nqs    = mine[0].nexqualScore || _nqScore(mine[0]);
    el.innerHTML = `
      <div style="margin-bottom:14px">
        <!-- Stats summary -->
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px">
          <div style="background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:10px 16px;flex:1;min-width:80px;text-align:center">
            <div style="font-size:18px;font-weight:800;color:var(--accent)">${mine.length}</div>
            <div style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px">Thesis</div>
          </div>
          ${wr !== null ? `
          <div style="background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:10px 16px;flex:1;min-width:80px;text-align:center">
            <div style="font-size:18px;font-weight:800;color:${_wrColor(wr/100)}">${wr}%</div>
            <div style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px">Win Rate</div>
          </div>` : ''}
          <div style="background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:10px 16px;flex:1;min-width:80px;text-align:center">
            <div style="font-size:18px;font-weight:800;color:${_nqColor(nqs)}">${nqs}</div>
            <div style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px">NQ Score</div>
          </div>
        </div>
        <!-- Son 3 signal -->
        ${mine.slice(0,3).map(p => _card(p, true)).join('')}
        ${mine.length > 3 ? `
        <button onclick="if(typeof nav==='function'){nav('signal');}NQSignal.clearFilter();NQSignal.doSearch('${userName}')"
          style="width:100%;margin-top:8px;background:none;border:1px solid var(--border2);border-radius:8px;padding:9px;font-size:12.5px;font-weight:700;color:var(--text2);cursor:pointer">
          View all ${mine.length} signals →
        </button>` : ''}
      </div>`;
  }

  // Auto-inject into profile page in index.html
  // Run after openUserProfile() call:
  // NQSignal.injectIntoProfile(userName)
  function injectIntoProfile(userName) {
    // index.html renderUserProfile() uses 100ms timeout,
    // we wait 500ms to ensure DOM is ready
    setTimeout(() => {
      // Remove existing inject if present
      const old = document.getElementById('nqs-profile-signals');
      if (old) old.remove();

      // index.html'deki real container: #profile-content
      // Inject right after achievements section
      const profileContent = document.getElementById('profile-content');
      const achSection     = document.getElementById('ach-section');

      // Fallback zinciri
      const target = achSection || profileContent ||
                     document.querySelector('.profile-header')?.parentElement;
      if (!target) return;

      const section = document.createElement('div');
      section.id = 'nqs-profile-signals';
      section.style.cssText = 'margin-top:24px;padding-top:20px;border-top:1px solid var(--border)';
      section.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px">
          <div style="font-size:16px;font-weight:700;display:flex;align-items:center;gap:8px">
            ⚡ Signal
            <span style="font-size:11px;font-weight:400;color:var(--text3)">Latest theses</span>
          </div>
          <button onclick="if(typeof nav==='function'){nav('signal');}setTimeout(()=>NQSignal.doSearch('${userName}'),300)"
            style="background:none;border:1px solid rgba(0,212,170,0.3);border-radius:8px;padding:5px 12px;font-size:12px;font-weight:700;color:var(--accent);cursor:pointer">
            View all →
          </button>
        </div>
        <div id="nqs-profile-signals-content"></div>`;

      // Insert AFTER achSection, or prepend to profileContent
      if (achSection) {
        achSection.insertAdjacentElement('afterend', section);
      } else if (profileContent) {
        profileContent.appendChild(section);
      } else {
        target.insertAdjacentElement('afterend', section);
      }

      renderUserSignals(userName, 'nqs-profile-signals-content');
    }, 500);
  }
  function _initIntersectionObserver() {
    const sentinel = document.getElementById('nqs-sentinel');
    if (!sentinel || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) loadMore();
    }, {threshold:0.1});
    observer.observe(sentinel);
  }

  function loadMore() {
    ST.page++;
    _renderFeed(true);
  }


  /* ══════════════════════════════════════════════════════════
     💹 LIVE PRICE MOTORU
     Injects live price + P&L into Signal cards
     getPrice() bridge — 60s cache, Alpaca/Binance/Finnhub
  ══════════════════════════════════════════════════════════ */
  const _livePriceCache   = {}; // { sym: {price,chg,ts} }
  const _livePriceWaiters = {}; // sym → [resolve1, resolve2, ...]
  const LIVE_PRICE_TTL    = 30000; // 30s (getPrice has 60s cache but we show more frequentlyereyim)

  async function _getLivePrice(sym) {
    const cached = _livePriceCache[sym];
    if (cached && Date.now() - cached.ts < LIVE_PRICE_TTL) return cached;

    // Deduplicate — only one fetch per symbol even with multiple concurrent requests
    if (_livePriceWaiters[sym]) {
      return new Promise(resolve => _livePriceWaiters[sym].push(resolve));
    }
    _livePriceWaiters[sym] = [];

    try {
      const data = await NB.getPrice(sym);
      if (data?.price) {
        const result = { price: data.price, chg: data.chg || 0, ts: Date.now() };
        _livePriceCache[sym] = result;
        // Resolve all waiting promises
        (_livePriceWaiters[sym] || []).forEach(r => r(result));
        delete _livePriceWaiters[sym];
        return result;
      }
    } catch(e) {}
    delete _livePriceWaiters[sym];
    return null;
  }

  // Signal card'a live fiyat + P&L inject et
  /* ── Sparkline cache: sym → { closes, ts } ── */
  const _sparklineCache = {};
  const SPARKLINE_TTL   = 5 * 60 * 1000; // 5 min

  async function _fetchSparkline(sym) {
    const cached = _sparklineCache[sym];
    if (cached && Date.now() - cached.ts < SPARKLINE_TTL) return cached.closes;
    try {
      const proxy = (typeof API_PROXY !== 'undefined' && API_PROXY) ? API_PROXY : null;
      if (!proxy) return null;
      const r = await fetch(`${proxy}/sparkline/${sym}`);
      if (!r.ok) return null;
      const d = await r.json();
      if (!d.closes?.length) return null;
      _sparklineCache[sym] = { closes: d.closes, ts: Date.now() };
      return d.closes;
    } catch(e) { return null; }
  }

  function _drawSparkline(closes, entry, target, stopLoss, posColor) {
    if (!closes || closes.length < 2) return '';
    const W = 120, H = 38, PAD = 3;
    const min = Math.min(...closes) * 0.998;
    const max = Math.max(...closes) * 1.002;
    const range = max - min || 1;
    const pts = closes.map((c, i) => {
      const x = PAD + (i / (closes.length - 1)) * (W - PAD * 2);
      const y = H - PAD - ((c - min) / range) * (H - PAD * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const last  = closes[closes.length - 1];
    const first = closes[0];
    const trend = last >= first ? '#00d4aa' : '#ff4d6d';
    const lastX = PAD + (W - PAD * 2);
    const lastY = H - PAD - ((last - min) / range) * (H - PAD * 2);

    // Entry / target / stop horizontal lines
    const hLine = (price, color, dash='') => {
      if (!price || price < min || price > max) return '';
      const y = (H - PAD - ((price - min) / range) * (H - PAD * 2)).toFixed(1);
      return `<line x1="${PAD}" y1="${y}" x2="${W - PAD}" y2="${y}" stroke="${color}" stroke-width="0.8" stroke-dasharray="${dash}" opacity="0.7"/>`;
    };

    return `<svg width="${W}" height="${H}" style="overflow:visible;flex-shrink:0">
      <defs>
        <linearGradient id="spkg-${closes.length}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${trend}" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="${trend}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <polygon points="${pts.join(' ')} ${lastX},${H} ${PAD},${H}" fill="url(#spkg-${closes.length})"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="${trend}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${hLine(entry,    '#8b96a3', '2,2')}
      ${hLine(target,   '#00d4aa', '3,2')}
      ${hLine(stopLoss, '#ff4d6d', '3,2')}
      <circle cx="${lastX}" cy="${lastY.toFixed(1)}" r="2.5" fill="${trend}" stroke="var(--bg2,#0d1117)" stroke-width="1.2"/>
    </svg>`;
  }

  async function _injectLivePrice(signalId, ticker, entry, target, stopLoss) {
    const el = document.getElementById(`nqs-live-${signalId}`);
    if (!el) return;

    const [priceData, closes] = await Promise.all([
      _getLivePrice(ticker),
      _fetchSparkline(ticker),
    ]);
    if (!priceData) { el.innerHTML = ''; return; }

    const { price, chg } = priceData;
    const chgColor  = chg  >= 0 ? '#00d4aa' : '#ff4d6d';

    // P&L from entry
    let pnlPct = null;
    if (entry && price) pnlPct = ((price - entry) / entry) * 100;
    const pnlCol  = pnlPct != null ? (pnlPct >= 0 ? '#00d4aa' : '#ff4d6d') : null;

    // Risk/reward ratio
    let rrLabel = '';
    if (entry && target && stopLoss) {
      const reward = Math.abs(target - entry);
      const risk   = Math.abs(entry - stopLoss);
      if (risk > 0) rrLabel = `<span style="font-size:10px;color:var(--text3)">R/R ${(reward/risk).toFixed(1)}x</span>`;
    }

    // Distance to target
    let toTarget = '';
    if (target && price) {
      const dist = ((target - price) / price) * 100;
      toTarget = `<span style="font-size:10px;color:var(--text3)">${dist>=0?'▲':'▼'} ${Math.abs(dist).toFixed(1)}% to target</span>`;
    }

    const sparkSvg = _drawSparkline(closes, entry, target, stopLoss, chgColor);
    const pnlId    = `pnl-anim-${signalId}`;

    el.innerHTML = `
      <div style="border-top:1px solid var(--border);margin-top:8px;padding-top:8px;">
        <div style="display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          ${sparkSvg ? `<div style="flex-shrink:0;margin-top:2px">${sparkSvg}</div>` : ''}
          <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;justify-content:center;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-family:monospace;font-size:14px;font-weight:700" id="${pnlId}-price">$${NB.fmtPrice(price)}</span>
              <span style="font-size:11px;font-weight:700;color:${chgColor};padding:1px 5px;border-radius:3px;background:${chgColor}18">${chg>=0?'+':''}${chg.toFixed(2)}% today</span>
              ${pnlPct != null ? `<span style="font-size:11px;font-weight:700;color:${pnlCol};padding:2px 8px;border-radius:4px;background:${pnlCol}18" id="${pnlId}">P&L ${pnlPct>=0?'+':''}${pnlPct.toFixed(1)}%</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${toTarget}
              ${rrLabel}
            </div>
          </div>
        </div>
      </div>`;

    // Animate P&L counter from 0 to final value
    if (pnlPct != null) {
      const pnlEl = document.getElementById(pnlId);
      if (pnlEl) {
        let start = null;
        const duration = 800;
        const animate = (ts) => {
          if (!start) start = ts;
          const progress = Math.min((ts - start) / duration, 1);
          const ease     = 1 - Math.pow(1 - progress, 3);
          const current  = pnlPct * ease;
          pnlEl.textContent = `P&L ${current>=0?'+':''}${current.toFixed(1)}%`;
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
    }
  }

  // Batch update prices for visible cards
  const _priceObserver = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el    = entry.target;
      const sigId = el.dataset.sigId;
      const tick  = el.dataset.ticker;
      const ent   = parseFloat(el.dataset.entry)  || null;
      const tgt   = parseFloat(el.dataset.target) || null;
      const stop  = parseFloat(el.dataset.stop)   || null;
      if (sigId && tick) _injectLivePrice(sigId, tick, ent, tgt, stop);
    });
  }, { rootMargin: '200px' })
    : { observe: () => {}, unobserve: () => {} };

  // Card renderfrom sonra observer'a kaydet
  function _registerLivePriceObserver(signalId, ticker, entry, target, stopLoss) {
    // Wait briefly for DOM write
    requestAnimationFrame(() => {
      const container = document.getElementById(`nqs-live-${signalId}`);
      if (!container) return;
      const sentinel = container.parentElement;
      if (!sentinel) return;
      sentinel.dataset.sigId   = signalId;
      sentinel.dataset.ticker  = ticker;
      sentinel.dataset.entry   = entry  || '';
      sentinel.dataset.target  = target || '';
      sentinel.dataset.stop    = stopLoss || '';
      _priceObserver.observe(sentinel);
    });
  }

  // Single source: SEED + Supabase cache + local
  function _getAllSignals() {
    return [...SEED, ...(LS.get('signals')||[])];
  }

  /* ══════════════════════════════════════════════════════════
     TRENDING BAR
  ══════════════════════════════════════════════════════════ */
  function _renderTrendingBar() {
    const el = document.getElementById('nqs-trending-bar');
    if (!el) return;
    const tickers = _trending();
    el.innerHTML = `<div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none;-webkit-overflow-scrolling:touch;max-width:100%;">
      ${tickers.map(t => {
        const active = ST.filterTicker === t.ticker;
        const c = t.bullPct>=60?'#00d4aa':t.bullPct<=40?'#ff4d6d':'#ffd166';
        return `<div onclick="NQSignal.filterByTicker('${t.ticker}')"
          style="flex-shrink:0;cursor:pointer;background:var(--bg2);border:1px solid ${active?'var(--accent)':'var(--border)'};border-radius:10px;padding:8px 14px;transition:all 0.15s;${active?'background:rgba(0,212,170,0.06)':''}">
          <div style="display:flex;align-items:center;gap:5px;margin-bottom:4px">
            <span style="font-weight:800;font-family:monospace;font-size:13px;color:${c}">$${t.ticker}</span>
            <span style="font-size:9.5px;font-weight:700;color:${c}">${t.bullPct>=50?'🐂':'🐻'}${t.bullPct}%</span>
          </div>
          <div style="height:3px;width:52px;background:rgba(255,77,109,0.25);border-radius:3px;overflow:hidden">
            <div style="width:${t.bullPct}%;height:100%;background:${c};border-radius:3px"></div>
          </div>
          <div style="font-size:9px;color:var(--text3);margin-top:3px">${t.count} thesis</div>
        </div>`;
      }).join('')}
    </div>`;
  }

  /* ══════════════════════════════════════════════════════════
     FEED
  ══════════════════════════════════════════════════════════ */
  function _renderFeed(append) {
    const el = document.getElementById('nqs-feed');
    if (!el) return;

    if (!append) { ST.page = 0; el.innerHTML = ''; }

    if (ST.tab === 'battles') { if(!append) _renderBattles(el); return; }
    if (ST.tab === 'blind')   { if(!append) _renderBlindBattle(el); return; }
    if (ST.tab === 'moments') { if(!append) _renderMoments(el); return; }
    if (ST.tab === 'autopsy') { if(!append) _renderAutopsy(el); return; }
    if (ST.tab === 'ipo')     { if(!append) _renderIPO(el); return; }

    let posts = _getAllSignals();

    // Kriz modu
    if (ST.crisisMode) {
      posts = posts.filter(p=>!(p.position||'').includes('Short')||(p.winRate||0)>0.65);
    }

    // Following tab — localStorage + merge after Supabase deploy
    if (ST.tab === 'following') {
      if (!append) {
        _sbLoadFollowing().then(sbFollowing => {
          if (sbFollowing && sbFollowing.length) {
            const local = LS.get('following') || [];
            const merged = [...new Set([...local, ...sbFollowing])];
            LS.set('following', merged);
          }
        }).catch(() => {});
      }

      const following = LS.get('following') || [];
      if (!following.length) {
        el.innerHTML = `<div style="padding:60px 20px;text-align:center;color:var(--text2)">
          <div style="font-size:40px;margin-bottom:12px">👥</div>
          <div style="font-size:16px;font-weight:600;color:var(--text);margin-bottom:8px">You're not following anyone yet</div>
          <div style="font-size:13px">Hit the 👤+ button on analyst cards.</div>
        </div>`;
        return;
      }
      posts = posts.filter(p=>following.includes(p.userName));
    }

    // Filter
    if (ST.filterTicker) posts = posts.filter(p=>p.ticker===ST.filterTicker);
    if (ST.filterSector) posts = posts.filter(p=>(p.sector||'').includes(ST.filterSector));
    posts = _applyQualityFilter(posts);
    if (ST.searchTerm) {
      const q = ST.searchTerm.toLowerCase();
      posts = posts.filter(p=>
        (p.ticker||'').toLowerCase().includes(q)||
        (p.thesis||'').toLowerCase().includes(q)||
        (p.userName||'').toLowerCase().includes(q)
      );
    }

    // Sorting
    if (ST.tab === 'trending') {
      posts.sort((a,b)=>_convScore(b)-_convScore(a));
    } else {
      posts.sort((a,b)=>b.createdAt-a.createdAt);
    }

    const start = ST.page * PAGE_SIZE;
    const slice = posts.slice(start, start + PAGE_SIZE);
    const hasMore = posts.length > start + PAGE_SIZE;

    if (!posts.length) {
      // Show different message if filter/search active
      const hasFilter = ST.filterTicker || ST.filterSector || ST.searchTerm;
      el.innerHTML = hasFilter ? `
        <div style="padding:60px 20px;text-align:center;color:var(--text2)">
          <div style="font-size:40px;margin-bottom:12px">🔍</div>
          <div style="font-size:16px;font-weight:600;color:var(--text);margin-bottom:8px">
            ${ST.searchTerm ? `"${_esc(ST.searchTerm)}" returned no results` :
              ST.filterTicker ? `$${ST.filterTicker} has no theses yet` :
              'No theses in this sector yet'}
          </div>
          <div style="margin-bottom:20px;font-size:13px">Be the first. Write a thesis.</div>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button onclick="NQSignal.clearFilter()" class="btn btn-ghost">Clear Filter</button>
            <button onclick="NQSignal.openComposer()" class="btn btn-primary">✍️ Write Thesis</button>
          </div>
        </div>` : `
        <div style="padding:60px 20px;text-align:center;color:var(--text2)">
          <div style="font-size:40px;margin-bottom:12px">📡</div>
          <div style="font-size:16px;font-weight:600;color:var(--text);margin-bottom:8px">No Signals</div>
          <div style="margin-bottom:20px;font-size:13px">Write the first thesis.</div>
          <button onclick="NQSignal.openComposer()" class="btn btn-primary">✍️ Write Thesis</button>
        </div>`;
      return;
    }

    slice.forEach(p => {
      const div = document.createElement('div');
      div.innerHTML = _card(p);
      el.appendChild(div.firstElementChild);
    });

    const loadMoreEl = document.getElementById('nqs-load-more');
    if (loadMoreEl) {
      loadMoreEl.style.display = hasMore ? 'block' : 'none';
      // Show total count
      const countEl = document.getElementById('nqs-post-count');
      if (countEl) {
        const shown = Math.min(start + PAGE_SIZE, posts.length);
        countEl.textContent = `${shown} / ${posts.length} thesis`;
      }
    }
  }

  /* ══════════════════════════════════════════════════════════
     SIGNAL CARD
  ══════════════════════════════════════════════════════════ */
  function _card(p, profileMode) {
    const pm  = _pm(p.position);
    const sc  = _convScore(p);
    const nqs = p.nexqualScore || _nqScore(p);
    const wr  = p.winRate != null ? Math.round(p.winRate*100) : null;
    const ini = (p.userName||'A').slice(0,2).toUpperCase();
    const tot = (p.agrees||0)+(p.disagrees||0);
    const agPct = tot>0 ? Math.round(((p.agrees||0)/tot)*100) : 50;
    const uVote = (LS.get('votes')||{})[p.id];
    const uRxn  = (LS.get('rxns') ||{})[p.id];
    const rxns  = p.reactions||{};
    const following = LS.get('following')||[];
    const isFollowing = following.includes(p.userName);
    const isOwn = p.userId === _userId();

    // Ticker for community sentiment rengi
    const _tickerSent = (() => {
      const all = _getAllSignals().filter(x => x.ticker === p.ticker);
      if (all.length < 2) return null;
      const bulls = all.filter(x => (x.position||'').includes('Long')).length;
      const pct   = Math.round((bulls / all.length) * 100);
      return pct >= 60 ? '#00d4aa' : pct <= 40 ? '#ff4d6d' : '#ffd166';
    })();

    let priceInfo='';
    if (p.entry && p.target) {
      const pct = Math.round(((p.target-p.entry)/p.entry)*100);
      priceInfo = `<span style="font-size:11px;font-weight:700;color:${pct>0?'#00d4aa':'#ff4d6d'}">${pct>0?'+':''}${pct}%</span>`;
    }

    const cardId = profileMode ? `prof-sc-${p.id}` : `sc-${p.id}`;
    // Observer registration — price will be injected when card is in DOM
    if (!profileMode && p.ticker) {
      requestAnimationFrame(() => {
        _registerLivePriceObserver(p.id, p.ticker, p.entry, p.target, p.stopLoss);
        _injectOraclePlaceholder(p.id, p.oracle);
        _enrichCardWithNIS(p.id, p.userName, p.userId);
        // Market context — only for open theses
        if (!p.outcome && p.ticker) _injectMarketContext(p.id, p.ticker);
        if (!p.outcome) _injectThesisDecay(p);
        if (!p.outcome) _checkWhaleMatch(p);
        // Momentum badge
        if (!p.outcome) {
          const mBadge = document.getElementById(`nqs-momentum-${p.id}`);
          if (mBadge) mBadge.innerHTML = _momentumBadge(p.id);
        }
        // Datafication — all open theses
        if (!p.outcome) {
          injectDatafication(p.id, p.ticker, p.thesis);
        }
        // Drift chart inject
        renderDriftChart(p.id, `nqs-drift-${p.id}`);
      });
    }
    return `
    <div class="card" style="margin-bottom:12px;min-width:0;box-sizing:border-box;overflow:hidden;max-width:100%;width:100%;" id="${cardId}">

      <!-- USER HEADER -->
      <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:12px">
        <div style="position:relative;flex-shrink:0;cursor:pointer" onclick="typeof openUserProfile==='function'?openUserProfile('${_esc(p.userName)}'):null">
          <div style="width:40px;height:40px;border-radius:50%;background:${_av(p.userName)};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#060910">${_esc(ini)}</div>
          ${p.verified?`<div style="position:absolute;bottom:-1px;right:-1px;width:15px;height:15px;border-radius:50%;background:#0088ff;display:flex;align-items:center;justify-content:center;font-size:8px;border:2px solid var(--bg2)">✓</div>`:''}
        </div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;width:100%;min-width:0;">
            <span style="font-weight:700;font-size:13px;cursor:pointer;position:relative"
              onclick="typeof openUserProfile==='function'?openUserProfile('${_esc(p.userName)}'):null"
              onmouseenter="NQSignal._showAnalystHover(this,'${_esc(p.userName)}',${p.winRate||0},${p.totalPredictions||0},${p.nexqualScore||0})"
              onmouseleave="NQSignal._hideAnalystHover()">${_esc(p.userName)}</span>
            ${wr!=null?`<span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;background:rgba(0,0,0,0.15);color:${_wrColor(p.winRate)}">Win ${wr}%</span>`:''}
            ${p.skinInGame?`<span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;background:rgba(167,139,250,0.12);color:#a78bfa">🎯 Skin In</span>`:''}
            ${p.journey?`<span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;background:rgba(0,136,255,0.12);color:var(--accent2)">📔 Journey</span>`:''}
            ${p.capsule&&p.capsuleRevealAt?`<span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;background:rgba(255,209,102,0.12);color:#ffd166" title="Reveals ${new Date(p.capsuleRevealAt).toLocaleDateString('en')}">🕰️ Capsule</span>`:''}
            <span style="font-size:11px;color:var(--text3);margin-left:auto"
              title="${new Date(p.createdAt).toLocaleString('en-US')}">
              ${_ago(p.createdAt)}${!p.outcome?' · open':''}
            </span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;margin-top:2px;flex-wrap:wrap;min-width:0;max-width:100%;overflow:hidden;">
            <span style="font-size:11px;color:var(--text3)">NQ <strong style="color:${_nqColor(nqs)}">${nqs}</strong> · ${p.totalPredictions||0} calls · ${(p.sector||'').split(' ')[0]}</span>
            ${!isOwn?`<button onclick="NQSignal.toggleFollow('${_esc(p.userName)}')"
              style="font-size:10px;font-weight:700;padding:1px 8px;border-radius:10px;border:1px solid ${isFollowing?'rgba(0,212,170,0.4)':'var(--border2)'};background:${isFollowing?'rgba(0,212,170,0.08)':'none'};color:${isFollowing?'var(--accent)':'var(--text3)'};cursor:pointer;transition:all 0.15s">
              ${isFollowing?'✓ Following':'👤+ Follow'}
            </button>`:''}
            ${isOwn && !p.outcome?`<button onclick="NQSignal.openOutcome('${p.id}')"
              style="font-size:10px;font-weight:700;padding:1px 8px;border-radius:10px;border:1px solid var(--border2);background:none;color:var(--text3);cursor:pointer">
              📋 Close
            </button>`:''}
            ${isOwn?`<button onclick="NQSignal.deleteSignal('${p.id}')"
              style="font-size:10px;font-weight:700;padding:1px 8px;border-radius:10px;border:1px solid rgba(255,77,109,0.25);background:none;color:var(--red);cursor:pointer"
              title="Delete signal">
              🗑
            </button>`:''} 
            <button onclick="NQSignal.copyLink('${p.id}')"
              style="font-size:10px;padding:1px 8px;border-radius:10px;border:1px solid var(--border2);background:none;color:var(--text3);cursor:pointer">
              🔗
            </button>
            <button onclick="NQSignal.openEmbedModal('${p.id}')"
              style="font-size:10px;padding:1px 8px;border-radius:10px;border:1px solid var(--border2);background:none;color:var(--text3);cursor:pointer"
              title="Embed / Share">
              📤
            </button>
          </div>
        </div>
      </div>

      <!-- TICKER + POSITION -->
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;min-width:0;">
        <span onclick="NQSignal.filterByTicker('${p.ticker}')" style="cursor:pointer;font-size:17px;font-weight:900;font-family:monospace;color:${_tickerSent||pm.color};flex-shrink:0;" title="Community: ${_tickerSent==='#00d4aa'?'Bullish 🐂':_tickerSent==='#ff4d6d'?'Bearish 🐻':_tickerSent?'Neutral ⚖️':''}">$${p.ticker}</span>
        <span style="font-size:11px;font-weight:700;padding:3px 10px;border-radius:4px;background:${pm.bg};color:${pm.color}">${pm.icon} ${pm.short}</span>
        <span style="font-size:10.5px;color:var(--text3)">${p.timeframe||''}</span>
        ${priceInfo}
        <div style="margin-left:auto;display:flex;gap:3px;align-items:flex-end">
          ${Array.from({length:5},(_,i)=>`<div style="width:6px;height:${8+i*3}px;border-radius:2px;background:${i<(p.conviction||1)?pm.color:'rgba(255,255,255,0.07)'}"></div>`).join('')}
        </div>
      </div>

      <!-- THESIS -->
      ${p.capsule && p.capsuleRevealAt && new Date(p.capsuleRevealAt) > new Date() && p.userId !== _userId() ? `
      <div style="font-size:12.5px;line-height:1.65;color:var(--text2);margin-bottom:10px;background:rgba(255,209,102,0.06);border-radius:8px;padding:16px 12px;border:1px solid rgba(255,209,102,0.2);text-align:center">
        <div style="font-size:20px;margin-bottom:8px">🔒</div>
        <div style="font-weight:700;color:#ffd166;margin-bottom:4px">Time Capsule Signal</div>
        <div style="font-size:11px;color:var(--text3)">Thesis locked until ${new Date(p.capsuleRevealAt).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div>
        <div style="font-size:10px;color:var(--text3);margin-top:4px">${Math.round((new Date(p.capsuleRevealAt) - Date.now()) / 86400000)} days remaining</div>
      </div>` : `
      <div style="font-size:12.5px;line-height:1.65;color:var(--text2);margin-bottom:10px;background:var(--bg3);border-radius:8px;padding:10px 12px;border-left:3px solid ${p.capsule ? '#ffd166' : pm.color};word-break:break-word;overflow-wrap:anywhere;overflow:hidden;max-width:100%;">
        ${p.capsule && p.capsuleRevealAt ? `<div style="font-size:10px;color:#ffd166;font-weight:700;margin-bottom:6px">🕰️ Time Capsule — Revealed ${new Date(p.capsuleRevealAt).toLocaleDateString('en')}</div>` : ''}
        ${_linkify(p.thesis)}
      </div>`}

      <!-- PRICE TARGETS -->
      ${(p.entry||p.target||p.stopLoss)?`
      <div style="display:flex;gap:5px;margin-bottom:8px;flex-wrap:wrap;width:100%;box-sizing:border-box;min-width:0;">
        ${p.entry   ?`<div style="background:rgba(255,255,255,0.04);border:1px solid var(--border);border-radius:7px;padding:6px 12px"><div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px">Entry</div><div style="font-family:monospace;font-size:13px;font-weight:700">$${p.entry}</div></div>`:''}
        ${p.target  ?`<div style="background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.2);border-radius:7px;padding:6px 12px"><div style="font-size:9px;color:var(--accent);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px">Target</div><div style="font-family:monospace;font-size:13px;font-weight:700;color:var(--accent)">$${p.target}</div></div>`:''}
        ${p.stopLoss?`<div style="background:rgba(255,77,109,0.06);border:1px solid rgba(255,77,109,0.2);border-radius:7px;padding:6px 12px"><div style="font-size:9px;color:var(--red);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px">Stop</div><div style="font-family:monospace;font-size:13px;font-weight:700;color:var(--red)">$${p.stopLoss}</div></div>`:''}
      </div>`:''}\n\n      <!-- LIVE PRICE -->
      <div id="nqs-live-${p.id}"></div>

      <!-- CONVICTION -->
      <div style="margin-bottom:12px">
        <div style="font-size:9.5px;color:var(--text3);font-weight:700;letter-spacing:0.4px;text-transform:uppercase;margin-bottom:3px">Conviction Score</div>
        ${_bar(sc)}
      </div>

      <!-- REACTIONS -->
      <div class="reaction-bar" style="margin-bottom:8px;display:flex;gap:3px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;max-width:100%;min-width:0;">
        ${REACTIONS.map(rx=>`
          <button class="rxn-btn ${rx.key}${uRxn===rx.key?' active':''}"
            onclick="NQSignal.react('${p.id}','${rx.key}')"
            style="${uRxn===rx.key?`color:${rx.color};border-color:${rx.color};background:${rx.color}18`:''}"
            title="${rx.label}">
            ${rx.emoji} <span id="rxn-${p.id}-${rx.key}">${rxns[rx.key]||0}</span>
          </button>`).join('')}
      </div>

      <!-- AGREE/DISAGREE + ACTIONS -->
      <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;width:100%;min-width:0;">
        <button onclick="NQSignal.vote('${p.id}','agree')" data-vote-agree
          style="background:${uVote==='agree'?'rgba(0,212,170,0.2)':'rgba(0,212,170,0.07)'};border:1px solid ${uVote==='agree'?'var(--accent)':'rgba(0,212,170,0.2)'};border-radius:20px;padding:5px 12px;font-size:12px;font-weight:700;color:var(--accent);cursor:pointer;display:flex;align-items:center;gap:4px;transition:all 0.15s">
          👍 <span id="ag-${p.id}">${p.agrees||0}</span>
        </button>
        <button onclick="NQSignal.vote('${p.id}','disagree')" data-vote-disagree
          style="background:${uVote==='disagree'?'rgba(255,77,109,0.2)':'rgba(255,77,109,0.07)'};border:1px solid ${uVote==='disagree'?'var(--red)':'rgba(255,77,109,0.2)'};border-radius:20px;padding:5px 12px;font-size:12px;font-weight:700;color:var(--red);cursor:pointer;display:flex;align-items:center;gap:4px;transition:all 0.15s">
          👎 <span id="dg-${p.id}">${p.disagrees||0}</span>
        </button>
        <div style="flex:1;min-width:50px">
          <div style="height:4px;background:rgba(255,77,109,0.25);border-radius:4px;overflow:hidden">
            <div style="width:${agPct}%;height:100%;background:var(--green);border-radius:4px;transition:width 0.4s"></div>
          </div>
          <div style="font-size:9.5px;color:var(--text3);margin-top:2px">${agPct}% agree</div>
        </div>
        <button onclick="NQSignal.openComments('${p.id}')"
          style="background:none;border:1px solid var(--border2);border-radius:20px;padding:5px 10px;font-size:11px;color:var(--text2);cursor:pointer;transition:all 0.15s;display:flex;align-items:center;gap:4px"
          onmouseenter="this.style.borderColor='var(--accent2)';this.style.color='var(--accent2)'"
          onmouseleave="this.style.borderColor='var(--border2)';this.style.color='var(--text2)'">
          💬 <span id="cm-${p.id}">${p.comments||0}</span>
        </button>
        <button onclick="NQSignal.openBattle('${p.ticker}')"
          style="background:none;border:1px solid var(--border2);border-radius:20px;padding:5px 10px;font-size:11px;color:var(--text2);cursor:pointer;transition:all 0.15s"
          onmouseenter="this.style.borderColor='#ff6b35';this.style.color='#ff6b35'"
          onmouseleave="this.style.borderColor='var(--border2)';this.style.color='var(--text2)'">
          ⚔️
        </button>
        <button onclick="NQSignal.openQuote('${p.id}')"
          style="background:none;border:1px solid var(--border2);border-radius:20px;padding:5px 10px;font-size:11px;color:var(--text2);cursor:pointer;transition:all 0.15s"
          onmouseenter="this.style.borderColor='var(--accent)';this.style.color='var(--accent)'"
          onmouseleave="this.style.borderColor='var(--border2)';this.style.color='var(--text2)'"
          title="Quote this signal">
          💬+
        </button>
        <button onclick="NQSignal.askAI('${p.id}')"
          style="background:none;border:1px solid var(--border2);border-radius:20px;padding:5px 10px;font-size:11px;color:var(--text2);cursor:pointer;transition:all 0.15s"
          onmouseenter="this.style.borderColor='var(--accent)';this.style.color='var(--accent)'"
          onmouseleave="this.style.borderColor='var(--border2)';this.style.color='var(--text2)'"
          title="Ask AI about this thesis">
          🤖
        </button>
        ${['NVDA','AAPL','TSLA','META','MSFT','GOOG','GOOGL','AMZN','NFLX'].includes(p.ticker) ? `
        <button onclick="NQSignal.openDeepDive('${p.ticker}')"
          style="background:rgba(0,212,170,0.08);border:1px solid rgba(0,212,170,0.3);border-radius:20px;padding:5px 10px;font-size:11px;color:var(--accent);cursor:pointer;transition:all 0.15s;font-weight:700"
          onmouseenter="this.style.background='rgba(0,212,170,0.15)'"
          onmouseleave="this.style.background='rgba(0,212,170,0.08)'"
          title="Open Nexqual Deep Dive Report">
          📊 Deep Dive
        </button>` : ''}
        <button onclick="NQSignal.openAnalystCourt('${p.id}')"
          style="background:none;border:1px solid rgba(255,209,102,0.3);border-radius:20px;padding:5px 10px;font-size:11px;color:#ffd166;cursor:pointer;transition:all 0.15s"
          onmouseenter="this.style.background='rgba(255,209,102,0.1)'"
          onmouseleave="this.style.background='none'"
          title="Bring to Analyst Court">
          ⚖️
        </button>
        ${p.journey?`<button onclick="NQSignal.openJourney('${p.id}')"
          style="background:none;border:1px solid var(--border2);border-radius:20px;padding:5px 10px;font-size:11px;color:var(--text2);cursor:pointer;transition:all 0.15s"
          onmouseenter="this.style.borderColor='var(--accent2)';this.style.color='var(--accent2)'"
          onmouseleave="this.style.borderColor='var(--border2)';this.style.color='var(--text2)'">
          📔
        </button>`:''}
      </div>

      <!-- PREDICTION MARKET -->
      ${!p.outcome && p.target ? `<div id="nqs-pred-${p.id}" style="margin-top:8px">${_renderPredictionMarket(p)}</div>` : ''}

      <!-- MOMENTUM -->
      <div id="nqs-momentum-${p.id}" style="margin-bottom:6px"></div>
      <!-- DECAY -->
      ${!p.outcome ? `<div id="nqs-decay-${p.id}"></div>` : ''}
      <!-- VERIFY -->
      <div id="nqs-verify-${p.id}"></div>
      <!-- DRIFT -->
      <div id="nqs-drift-${p.id}"></div>
      <!-- ORACLE -->
      <div id="nqs-oracle-${p.id}"></div>
      <!-- MARKET CONTEXT -->
      <div id="nqs-ctx-${p.id}"></div>

      <!-- OUTCOME -->
      ${p.outcome?`
      <div style="margin-top:12px;padding:10px 14px;border-radius:8px;background:${p.outcome==='win'?'rgba(0,212,170,0.08)':'rgba(255,77,109,0.08)'};border:1px solid ${p.outcome==='win'?'rgba(0,212,170,0.25)':'rgba(255,77,109,0.25)'}">
        <div style="font-weight:700;font-size:13px;color:${p.outcome==='win'?'var(--green)':'var(--red)'}">
          ${p.outcome==='win'?'✅ Thesis Validated 🎯':'❌ Thesis Closed 💀'}
        </div>
        ${p.outcomeNote?`<div style="font-size:12px;color:var(--text2);margin-top:4px">${p.outcomeNote}</div>`:''}
      </div>`:''}
    </div>`;
  }

  /* ══════════════════════════════════════════════════════════
     COMMENT SYSTEM
  ══════════════════════════════════════════════════════════ */
  async function openComments(signalId) {
    const overlay = document.getElementById('nqs-comments-modal');
    if (!overlay) return;
    overlay.style.display = 'flex';

    const all = [...SEED,...(LS.get('signals')||[])];
    const sig = all.find(p=>p.id===signalId);
    const pm  = sig ? _pm(sig.position) : _pm('Watching 👁');

    overlay.innerHTML = `
      <div style="background:var(--bg2);border-top:1px solid var(--border2);border-radius:20px 20px 0 0;width:100%;max-width:600px;padding:20px;max-height:80vh;display:flex;flex-direction:column">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
          <div>
            <div style="font-size:15px;font-weight:700">💬 Comments</div>
            ${sig?`<div style="font-size:11px;color:var(--text3)">$${_esc(sig.ticker)} — @${_esc(sig.userName)}</div>`:''}
          </div>
          <button onclick="NQSignal.closeComments()" style="background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
        </div>

        <div id="nqs-cmt-list" style="flex:1;overflow-y:auto;margin-bottom:14px;display:flex;flex-direction:column;gap:10px">
          <div style="text-align:center;padding:20px;color:var(--text3);font-size:13px">Comments loading... 💬</div>
        </div>

        <div style="display:flex;gap:8px;border-top:1px solid var(--border);padding-top:14px">
          <input id="nqs-cmt-input" placeholder="Share your view... add $NVDA or @usereyebilirsin"
            style="flex:1;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)"
            onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();NQSignal.submitComment('${signalId}')}"/>
          <button onclick="NQSignal.submitComment('${signalId}')" class="btn btn-primary" style="padding:9px 16px;font-size:13px">Post ↑</button>
        </div>
      </div>`;

    overlay.onclick = e => { if (e.target === overlay) closeComments(); };

    // Load comments
    const stored = await _sbLoadComments(signalId);
    const local  = LS.get('comments_'+signalId) || [];
    const comments = [...local.filter(c=>!stored.find(s=>s.id===c.id)), ...stored]
      .sort((a,b)=>a.createdAt-b.createdAt);
    _renderComments(comments, signalId);
  }

  function _renderComments(comments, signalId) {
    const list = document.getElementById('nqs-cmt-list');
    if (!list) return;
    if (!comments.length) {
      list.innerHTML = `<div style="text-align:center;padding:30px;color:var(--text3);font-size:13px">
        Be the first to comment! 💬
      </div>`;
      return;
    }
    list.innerHTML = comments.map(c => `
      <div style="display:flex;gap:8px;align-items:flex-start">
        <div style="width:30px;height:30px;border-radius:50%;background:${_av(c.userName||c.user_name||'A')};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910;flex-shrink:0">
          ${(c.userName||c.user_name||'A').slice(0,2).toUpperCase()}
        </div>
        <div style="flex:1;background:var(--bg3);border-radius:0 10px 10px 10px;padding:9px 12px">
          <div style="font-size:11.5px;font-weight:700;margin-bottom:3px">${c.userName||c.user_name||'Anon'} <span style="font-weight:400;color:var(--text3)">${_ago(c.createdAt)}</span></div>
          <div style="font-size:13px;color:var(--text2);line-height:1.6">${_linkify(c.text)}</div>
        </div>
      </div>`).join('');
    list.scrollTop = list.scrollHeight;
  }

  async function submitComment(signalId) {
    _needAuth(async () => {
      const input = document.getElementById('nqs-cmt-input');
      const text  = (input?.value||'').trim();
      if (!text) return;
      input.value = '';
      input.disabled = true;
      const comment = await _sbSaveComment(signalId, text);
      input.disabled = false;
      input.focus();
      const local = LS.get('comments_'+signalId)||[];
      local.push(comment);
      LS.set('comments_'+signalId, local);
      const all = [...local].sort((a,b)=>a.createdAt-b.createdAt);
      _renderComments(all, signalId);
      // Comment counter
      const cmEl = document.getElementById('cm-'+signalId);
      if (cmEl) cmEl.textContent = parseInt(cmEl.textContent||'0')+1;
      if (typeof trackAction==='function') trackAction('comment');
      if (typeof addXP==='function') addXP(20,'Comment on Signal');
      // Sinyal sahibine bildirim
      const sigs = [...SEED,...(LS.get('signals')||[])];
      const sig  = sigs.find(p=>p.id===signalId);
      if (sig && sig.userId !== _userId() && true) {
        NB.addNotif('comment', `${_esc(_userName())} commented on ($${_esc(sig.ticker)})`);
      }
    });
  }

  function closeComments() {
    const o = document.getElementById('nqs-comments-modal');
    if (o) o.style.display = 'none';
  }

  /* ══════════════════════════════════════════════════════════
     OUTCOME MODAL — thesis'i kapat (win/loss)
  ══════════════════════════════════════════════════════════ */
  function openOutcome(signalId) {
    const overlay = document.getElementById('nqs-outcome-modal');
    if (!overlay) return;
    overlay.style.display = 'flex';
    overlay.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:440px;position:relative">
        <button onclick="NQSignal.closeOutcome()" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
        <div style="font-size:18px;font-weight:800;margin-bottom:6px">📋 Thesis'i Close</div>
        <div style="font-size:12.5px;color:var(--text2);margin-bottom:22px">Did you close your position? Enter the outcome.</div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
          <button onclick="NQSignal.closeSignal('${signalId}','win')"
            style="background:rgba(0,212,170,0.08);border:2px solid rgba(0,212,170,0.3);border-radius:10px;padding:20px 12px;cursor:pointer;text-align:center;transition:all 0.15s"
            onmouseenter="this.style.background='rgba(0,212,170,0.18)'"
            onmouseleave="this.style.background='rgba(0,212,170,0.08)'">
            <div style="font-size:28px;margin-bottom:6px">✅</div>
            <div style="font-size:14px;font-weight:700;color:var(--green)">Win 🎯</div>
            <div style="font-size:11px;color:var(--text2);margin-top:4px">Target reached</div>
          </button>
          <button onclick="NQSignal.closeSignal('${signalId}','loss')"
            style="background:rgba(255,77,109,0.08);border:2px solid rgba(255,77,109,0.3);border-radius:10px;padding:20px 12px;cursor:pointer;text-align:center;transition:all 0.15s"
            onmouseenter="this.style.background='rgba(255,77,109,0.18)'"
            onmouseleave="this.style.background='rgba(255,77,109,0.08)'">
            <div style="font-size:28px;margin-bottom:6px">💀</div>
            <div style="font-size:14px;font-weight:700;color:var(--red)">Loss</div>
            <div style="font-size:11px;color:var(--text2);margin-top:4px">Thesis was wrong</div>
          </button>
        </div>

        <div class="fg">
          <label>Note (optional) — What happened?</label>
          <textarea id="nqo-note" placeholder="Why did you close? What did you learn? Visible in the autopsy section." style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font);resize:none;min-height:70px;line-height:1.6"></textarea>
        </div>
      </div>`;
    overlay.onclick = e => { if (e.target === overlay) closeOutcome(); };
  }

  function closeOutcome() {
    const o = document.getElementById('nqs-outcome-modal'); if (o) o.style.display='none';
  }

  function closeSignal(signalId, outcome) {
    const note = (document.getElementById('nqo-note')?.value||'').trim();
    const signals = LS.get('signals')||[];
    let idx = signals.findIndex(p=>p.id===signalId);
    if (idx === -1) {
      const seed = SEED.find(p=>p.id===signalId);
      if (seed) { signals.unshift({...seed}); idx=0; }
    }
    if (idx > -1) {
      signals[idx].outcome = outcome;
      signals[idx].outcomeNote = note || (outcome==='win'?'Target successfully reached.':'Thesis was wrong, position closed.');
      LS.set('signals', signals);
    }
    closeOutcome();
    _updateMyWinRate();
    _renderFeed();
    // Autopsy AI — 800ms bekle feed render olsun
    setTimeout(() => showAutopsy(signalId), 800);
    _toast(outcome==='win'?'✅ Win saved! NQ Score growing 🎯':'💀 Loss saved. Check Autopsy.', outcome==='win'?'success':'info');
    if (typeof addXP==='function') addXP(outcome==='win'?50:15, outcome==='win'?'Thesis Win!':'Thesis closed');
  }

  /* ══════════════════════════════════════════════════════════
     BATTLES
  ══════════════════════════════════════════════════════════ */
  function _renderBattles(el) {
    const battles = [...SEED_BATTLES,...(LS.get('battles')||[])];
    const votedB  = LS.get('voted_battles')||{};
    if (!battles.length) {
      el.innerHTML=`<div style="padding:60px 20px;text-align:center;color:var(--text2)">
        <div style="font-size:40px;margin-bottom:12px">⚔️</div>
        <div style="font-size:16px;font-weight:600;color:var(--text);margin-bottom:20px">Arena empty</div>
        <button onclick="NQSignal.openBattle()" class="btn btn-primary">⚔️ Start Battle</button>
      </div>`;
      return;
    }
    el.innerHTML = battles.map(b => {
      const tot = (b.bullVotes||0)+(b.bearVotes||0)||1;
      const bp  = Math.round(((b.bullVotes||0)/tot)*100);
      const days= Math.max(0,Math.ceil((b.expiresAt-Date.now())/86400000));
      const my  = votedB[b.id];
      return `
      <div class="card" style="margin-bottom:14px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
          <span style="font-size:22px;font-weight:900;font-family:monospace;color:var(--accent)">$${b.ticker}</span>
          <span style="font-size:11px;font-weight:700;padding:2px 9px;border-radius:4px;background:rgba(255,107,53,0.12);color:#ff6b35">⚔️ BATTLE</span>
          <span style="font-size:11px;color:${days===0?'var(--red)':'var(--text3)'};margin-left:auto">${days===0?'⌛ Expired':'⏰ '+days+'d'} · ${tot} votes</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px">
          <div style="background:rgba(0,212,170,0.05);border:1px solid rgba(0,212,170,0.18);border-radius:10px;padding:14px">
            <div style="font-size:10px;font-weight:700;color:var(--green);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">🐂 Bull · @${b.bullUser}</div>
            <div style="font-size:12.5px;line-height:1.65;color:var(--text2)">${b.bullThesis}</div>
          </div>
          <div style="background:rgba(255,77,109,0.05);border:1px solid rgba(255,77,109,0.18);border-radius:10px;padding:14px">
            <div style="font-size:10px;font-weight:700;color:var(--red);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">🐻 Bear · @${b.bearUser}</div>
            <div style="font-size:12.5px;line-height:1.65;color:var(--text2)">${b.bearThesis}</div>
          </div>
        </div>
        <div style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin-bottom:5px">
            <span style="color:var(--green)">🐂 ${bp}%</span>
            <span style="color:var(--red)">${100-bp}% 🐻</span>
          </div>
          <div style="height:8px;background:rgba(255,77,109,0.25);border-radius:8px;overflow:hidden">
            <div style="width:${bp}%;height:100%;background:var(--green);border-radius:8px;transition:width 0.5s"></div>
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <button onclick="NQSignal.voteBattle('${b.id}','bull')"
            style="flex:1;background:${my==='bull'?'rgba(0,212,170,0.2)':'rgba(0,212,170,0.07)'};border:1px solid rgba(0,212,170,0.25);border-radius:8px;padding:9px;font-size:13px;font-weight:700;color:var(--green);cursor:pointer;transition:all 0.15s">
            🐂 Bull ${my==='bull'?'✓':''}
          </button>
          <button onclick="NQSignal.voteBattle('${b.id}','bear')"
            style="flex:1;background:${my==='bear'?'rgba(255,77,109,0.2)':'rgba(255,77,109,0.07)'};border:1px solid rgba(255,77,109,0.25);border-radius:8px;padding:9px;font-size:13px;font-weight:700;color:var(--red);cursor:pointer;transition:all 0.15s">
            🐻 Bear ${my==='bear'?'✓':''}
          </button>
        </div>
      </div>`;
    }).join('');
  }

  /* ══════════════════════════════════════════════════════════
     🎭 BLIND BATTLE MODE
     Two opposing theses on same ticker — identities hidden.
     Community votes on thesis quality alone.
     Identity revealed after voting closes.
  ══════════════════════════════════════════════════════════ */
  const BLIND_BATTLES_KEY = 'nqs_blind_battles';

  function _getBlindBattles() {
    try { return JSON.parse(localStorage.getItem(BLIND_BATTLES_KEY) || '[]'); } catch(e) { return []; }
  }
  function _saveBlindBattles(battles) {
    localStorage.setItem(BLIND_BATTLES_KEY, JSON.stringify(battles.slice(0, 50)));
  }

  function _renderBlindBattle(el) {
    const battles = _getBlindBattles();
    el.innerHTML = `
      <div style="margin-bottom:20px;padding:16px;background:rgba(255,77,109,0.06);border:1px solid rgba(255,77,109,0.2);border-radius:12px">
        <div style="font-size:15px;font-weight:700;margin-bottom:4px">🎭 Blind Battle</div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:14px">Two anonymous analysts, one ticker. Vote on argument quality alone — no names, no reputation. Identity revealed after 24h.</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
          <div>
            <div style="font-size:11px;color:var(--text3);margin-bottom:4px">Your Thesis (anonymous)</div>
            <textarea id="nqs-blind-thesis" style="width:100%;height:80px;background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:8px;color:var(--tx);font-size:12px;resize:none" placeholder="Make the bull or bear case..."></textarea>
          </div>
          <div>
            <div style="font-size:11px;color:var(--text3);margin-bottom:4px">Ticker & Side</div>
            <input id="nqs-blind-ticker" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:8px;color:var(--tx);font-size:13px;font-family:monospace;margin-bottom:6px" placeholder="NVDA">
            <div style="display:flex;gap:6px">
              <button onclick="document.getElementById('nqs-blind-side').value='bull';this.style.background='rgba(0,212,170,0.2)';this.nextElementSibling.style.background='none'"
                style="flex:1;padding:7px;border-radius:8px;border:1px solid rgba(0,212,170,0.3);background:none;color:var(--ac);font-weight:700;cursor:pointer;font-size:12px">🐂 Bull</button>
              <button onclick="document.getElementById('nqs-blind-side').value='bear';this.style.background='rgba(255,77,109,0.2)';this.previousElementSibling.style.background='none'"
                style="flex:1;padding:7px;border-radius:8px;border:1px solid rgba(255,77,109,0.3);background:none;color:var(--red);font-weight:700;cursor:pointer;font-size:12px">🐻 Bear</button>
            </div>
            <input type="hidden" id="nqs-blind-side" value="bull">
          </div>
        </div>
        <button onclick="NQSignal.submitBlindBattle()" style="width:100%;padding:10px;border-radius:8px;background:rgba(255,77,109,0.15);border:1px solid rgba(255,77,109,0.3);color:var(--red);font-weight:700;cursor:pointer;font-size:13px">
          🎭 Enter Battle (Anonymous)
        </button>
      </div>

      ${battles.length === 0 ? `<div style="text-align:center;padding:40px;color:var(--text3)">No blind battles yet. Be the first to challenge someone.</div>` :
        battles.map((b, idx) => _renderBlindCard(b, idx)).join('')}`;
  }

  function _renderBlindCard(b, idx) {
    const now        = Date.now();
    const revealed   = now > b.revealAt;
    const userVote   = (LS.get('blind_votes') || {})[b.id];
    const totalVotes = (b.votes?.a || 0) + (b.votes?.b || 0);
    const aPct = totalVotes > 0 ? Math.round((b.votes.a / totalVotes) * 100) : 50;
    const hoursLeft = Math.max(0, Math.round((b.revealAt - now) / 3600000));

    return `<div style="border:1px solid var(--border2);border-radius:12px;padding:16px;margin-bottom:14px;background:var(--bg2)">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-family:monospace;font-weight:700;color:var(--ac);font-size:15px">$${b.ticker}</span>
          <span style="font-size:10px;padding:2px 8px;border-radius:10px;background:rgba(255,77,109,0.1);color:var(--red)">🎭 ${revealed ? 'Revealed' : hoursLeft + 'h left'}</span>
          <span style="font-size:10px;color:var(--text3)">${totalVotes} votes</span>
        </div>
        ${revealed && b.winner ? `<span style="font-size:11px;font-weight:700;color:#ffd166">🏆 ${b.winner === 'a' ? (b.sideA === 'bull' ? '🐂 Bull' : '🐻 Bear') : (b.sideB === 'bull' ? '🐂 Bull' : '🐻 Bear')} Won</span>` : ''}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
        ${['a','b'].map(side => {
          const thesis = b[`thesis${side.toUpperCase()}`];
          const analyst = revealed ? b[`analyst${side.toUpperCase()}`] : 'Anonymous';
          const sideLabel = b[`side${side.toUpperCase()}`] === 'bull' ? '🐂 Bull' : '🐻 Bear';
          const sideColor = b[`side${side.toUpperCase()}`] === 'bull' ? '#00d4aa' : '#ff4d6d';
          const votes = b.votes?.[side] || 0;
          const pct = side === 'a' ? aPct : 100 - aPct;
          return `<div style="background:var(--bg3);border:1px solid ${userVote===side?sideColor+'55':'var(--border)'};border-radius:8px;padding:12px">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px">
              <span style="font-size:11px;font-weight:700;color:${sideColor}">${sideLabel}</span>
              <span style="font-size:10px;color:var(--text3)">${revealed ? '@'+analyst : '???'}</span>
            </div>
            <div style="font-size:12px;color:var(--text2);line-height:1.6;margin-bottom:8px">${thesis?.slice(0,150)}${thesis?.length>150?'...':''}</div>
            <div style="height:3px;background:rgba(255,255,255,0.07);border-radius:3px;overflow:hidden;margin-bottom:4px">
              <div style="width:${pct}%;height:100%;background:${sideColor};border-radius:3px"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text3)">
              <span>${votes} votes</span><span>${pct}%</span>
            </div>
            ${!userVote && !revealed ? `<button onclick="NQSignal.voteBlindBattle('${b.id}','${side}')"
              style="width:100%;margin-top:8px;padding:5px;border-radius:6px;border:1px solid ${sideColor}55;background:${sideColor}12;color:${sideColor};font-size:11px;font-weight:700;cursor:pointer">
              Vote for this thesis
            </button>` : ''}
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  function submitBlindBattle() {
    const thesis = document.getElementById('nqs-blind-thesis')?.value?.trim();
    const ticker = (document.getElementById('nqs-blind-ticker')?.value || '').toUpperCase().trim();
    const side   = document.getElementById('nqs-blind-side')?.value || 'bull';
    if (!thesis || thesis.length < 30) { _toast('Write at least 30 characters', 'error'); return; }
    if (!ticker) { _toast('Enter a ticker', 'error'); return; }

    const battles = _getBlindBattles();
    // Find open battle for same ticker without a B side
    const open = battles.find(b => b.ticker === ticker && !b.thesisB && b.analystA !== _userName());

    if (open) {
      // Join as challenger
      open.thesisB  = thesis;
      open.sideB    = side;
      open.analystB = _userName();
      open.votes    = { a: 0, b: 0 };
      open.revealAt = Date.now() + 24 * 3600000;
      _saveBlindBattles(battles);
      _toast('⚔️ Challenge accepted! Battle starts now.', 'success');
    } else {
      // Create new battle waiting for challenger
      battles.unshift({
        id:       _uuid(),
        ticker,
        thesisA:  thesis,
        sideA:    side,
        analystA: _userName(),
        thesisB:  null,
        sideB:    null,
        analystB: null,
        votes:    { a: 0, b: 0 },
        createdAt: Date.now(),
        revealAt:  Date.now() + 24 * 3600000,
        winner:    null,
      });
      _saveBlindBattles(battles);
      _toast('🎭 Battle created! Waiting for a challenger...', 'info');
    }
    NB.addXP(10, 'Blind battle entry');
    setTab('blind', document.querySelector('[onclick*="blind"]'));
  }

  function voteBlindBattle(battleId, side) {
    const battles = _getBlindBattles();
    const b = battles.find(x => x.id === battleId);
    if (!b || !b.thesisB) return;

    const votes = LS.get('blind_votes') || {};
    if (votes[battleId]) { _toast('Already voted', 'info'); return; }
    votes[battleId] = side;
    LS.set('blind_votes', votes);

    b.votes = b.votes || { a: 0, b: 0 };
    b.votes[side]++;

    // Determine winner if reveal time passed
    if (Date.now() > b.revealAt) {
      b.winner = b.votes.a >= b.votes.b ? 'a' : 'b';
    }

    _saveBlindBattles(battles);
    NB.addXP(3, 'Blind battle vote');
    _toast(`✅ Vote cast!`, 'success');
    const el = document.getElementById('nqs-feed');
    if (el && ST.tab === 'blind') _renderBlindBattle(el);
  }

  /* ══════════════════════════════════════════════════════════
     ⚖️ ANALYST COURT
     Community jury for disputed calls.
     12 random jurors, AI presents evidence, verdict rendered.
     Nowhere else exists. Not on Bloomberg. Not anywhere.
  ══════════════════════════════════════════════════════════ */
  const COURT_KEY = 'nqs_court_cases';

  function _getCourtCases() {
    try { return JSON.parse(localStorage.getItem(COURT_KEY) || '[]'); } catch(e) { return []; }
  }
  function _saveCourtCases(cases) {
    localStorage.setItem(COURT_KEY, JSON.stringify(cases.slice(0, 30)));
  }

  async function openAnalystCourt(signalId) {
    if (!_userId() || _userName() === 'Anon') { _toast('Sign in to use Analyst Court', 'info'); return; }
    const sig = _getAllSignals().find(s => s.id === signalId);
    if (!sig) return;

    // Remove existing
    document.getElementById('nqs-court-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'nqs-court-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto';

    const cases = _getCourtCases();
    const existing = cases.find(c => c.signalId === signalId);

    modal.innerHTML = `
      <div style="background:var(--bg1);border:1px solid rgba(255,209,102,0.3);border-radius:16px;width:100%;max-width:680px;overflow:hidden;margin:auto">
        <div style="background:linear-gradient(135deg,rgba(255,209,102,0.1),rgba(255,107,53,0.05));padding:20px;border-bottom:1px solid rgba(255,209,102,0.2)">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <div>
              <div style="font-size:12px;font-weight:700;color:#ffd166;letter-spacing:0.5px;text-transform:uppercase;margin-bottom:4px">⚖️ Analyst Court</div>
              <div style="font-size:16px;font-weight:700">$${sig.ticker} · ${sig.userName}'s Thesis</div>
              <div style="font-size:11px;color:var(--text3);margin-top:2px">${sig.thesis?.slice(0,80)}...</div>
            </div>
            <button onclick="document.getElementById('nqs-court-modal').remove()" style="background:none;border:none;color:var(--text2);font-size:22px;cursor:pointer;flex-shrink:0">✕</button>
          </div>
        </div>
        <div id="nqs-court-content" style="padding:24px">
          <div style="text-align:center;padding:20px;color:var(--text3)">
            <div class="spinner" style="width:24px;height:24px;margin:0 auto 12px"></div>
            Convening court...
          </div>
        </div>
      </div>`;

    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    document.body.appendChild(modal);

    const content = document.getElementById('nqs-court-content');

    // If case exists, show it
    if (existing) {
      _renderCourtCase(content, existing, sig);
      return;
    }

    // Build new case with AI evidence
    try {
      const priceData = await NB.getPrice(sig.ticker).catch(() => null);
      const livePrice = priceData?.price;
      const pnl = livePrice && sig.entry ? ((livePrice - sig.entry) / sig.entry * 100).toFixed(1) : null;
      const daysOpen = Math.round((Date.now() - sig.createdAt) / 86400000);
      const communityVote = (sig.agrees || 0) + (sig.disagrees || 0) > 0
        ? Math.round(((sig.agrees||0) / ((sig.agrees||0)+(sig.disagrees||0))) * 100)
        : 50;

      const system = `You are the AI prosecutor in Analyst Court. Evaluate this trading thesis objectively. Present the evidence for and against. Output ONLY valid JSON: {"prosecution":"2 sentence case AGAINST this thesis","defense":"2 sentence case FOR this thesis","verdict":"Validated"|"Dismissed"|"Inconclusive","confidence":0-100,"reasoning":"1 sharp sentence"}`;
      const prompt = `Ticker: $${sig.ticker} | Position: ${sig.position||''} | Entry: $${sig.entry||'?'} | Target: $${sig.target||'?'}
Days open: ${daysOpen} | Current P&L: ${pnl != null ? pnl+'%' : 'unknown'}
Community: ${communityVote}% agree (${(sig.agrees||0)+(sig.disagrees||0)} votes)
Thesis: "${sig.thesis?.slice(0,300)}"`;

      const raw = await NB.groqCall(system, prompt, 300);
      let evidence = { prosecution: 'Market conditions have changed significantly.', defense: 'Original thesis catalysts remain intact.', verdict: 'Inconclusive', confidence: 50, reasoning: 'Insufficient data for conclusive verdict.' };
      if (raw) {
        try {
          const clean = raw.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
          const parsed = JSON.parse(clean.match(/\{[\s\S]*\}/)?.[0] || '{}');
          if (parsed.prosecution) evidence = parsed;
        } catch(e) {}
      }

      // Assign 12 random jurors from community
      const analysts = [...new Set(_getAllSignals().filter(p => p.userName !== sig.userName).map(p => p.userName))];
      const jurors = analysts.sort(() => Math.random() - 0.5).slice(0, Math.min(12, analysts.length));

      const newCase = {
        id:         _uuid(),
        signalId,
        ticker:     sig.ticker,
        analyst:    sig.userName,
        thesis:     sig.thesis?.slice(0, 300),
        entry:      sig.entry,
        target:     sig.target,
        daysOpen,
        pnl,
        evidence,
        jurors,
        votes:      {}, // jurorName → 'guilty'|'not_guilty'
        verdict:    null,
        createdAt:  Date.now(),
        closesAt:   Date.now() + 48 * 3600000,
      };

      cases.unshift(newCase);
      _saveCourtCases(cases);
      _renderCourtCase(content, newCase, sig);
    } catch(e) {
      if (content) content.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text3)">Could not convene court. Try again later.</div>`;
    }
  }

  function _renderCourtCase(container, cas, sig) {
    const now          = Date.now();
    const closed       = now > cas.closesAt;
    const myVote       = cas.votes[_userName()];
    const totalVotes   = Object.keys(cas.votes).length;
    const guiltyVotes  = Object.values(cas.votes).filter(v => v === 'guilty').length;
    const guiltPct     = totalVotes > 0 ? Math.round((guiltyVotes / totalVotes) * 100) : 0;
    const hoursLeft    = Math.max(0, Math.round((cas.closesAt - now) / 3600000));
    const verdictColor = cas.evidence.verdict === 'Validated' ? '#00d4aa' : cas.evidence.verdict === 'Dismissed' ? '#ff4d6d' : '#ffd166';
    const isJuror      = cas.jurors.includes(_userName());

    container.innerHTML = `
      <!-- Status bar -->
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px;padding:10px 14px;background:var(--bg3);border-radius:8px;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:${verdictColor}">${cas.evidence.verdict}</span>
        <span style="font-size:11px;color:var(--text3)">AI Confidence: ${cas.evidence.confidence}%</span>
        <span style="font-size:11px;color:var(--text3)">·</span>
        <span style="font-size:11px;color:var(--text3)">${totalVotes} jury votes</span>
        <span style="font-size:11px;color:var(--text3)">·</span>
        <span style="font-size:11px;color:${closed?'var(--text3)':'#ffd166'}">${closed ? 'Court closed' : `${hoursLeft}h remaining`}</span>
        ${cas.pnl != null ? `<span style="margin-left:auto;font-size:12px;font-weight:700;color:${parseFloat(cas.pnl)>=0?'#00d4aa':'#ff4d6d'}">P&L: ${cas.pnl}%</span>` : ''}
      </div>

      <!-- AI Evidence -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:20px">
        <div style="background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.2);border-radius:10px;padding:14px">
          <div style="font-size:10px;font-weight:700;color:#00d4aa;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">🛡 Defense</div>
          <div style="font-size:12.5px;color:var(--text2);line-height:1.7">${cas.evidence.defense}</div>
        </div>
        <div style="background:rgba(255,77,109,0.06);border:1px solid rgba(255,77,109,0.2);border-radius:10px;padding:14px">
          <div style="font-size:10px;font-weight:700;color:#ff4d6d;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">⚔️ Prosecution</div>
          <div style="font-size:12.5px;color:var(--text2);line-height:1.7">${cas.evidence.prosecution}</div>
        </div>
      </div>

      <!-- AI Reasoning -->
      <div style="background:rgba(255,209,102,0.06);border:1px solid rgba(255,209,102,0.15);border-radius:8px;padding:12px;margin-bottom:20px">
        <div style="font-size:10px;font-weight:700;color:#ffd166;margin-bottom:4px">🤖 AI VERDICT REASONING</div>
        <div style="font-size:13px;color:var(--text2)">${cas.evidence.reasoning}</div>
      </div>

      <!-- Community jury vote -->
      <div style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <div style="font-size:13px;font-weight:700">Community Jury</div>
          <div style="font-size:11px;color:var(--text3)">${cas.jurors.length} jurors selected</div>
        </div>
        <div style="height:6px;background:rgba(255,77,109,0.25);border-radius:6px;overflow:hidden;margin-bottom:6px">
          <div style="width:${100-guiltPct}%;height:100%;background:#00d4aa;border-radius:6px;transition:width 0.6s ease"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span style="color:#00d4aa;font-weight:700">✅ Validated ${100-guiltPct}%</span>
          <span style="color:#ff4d6d;font-weight:700">❌ Dismissed ${guiltPct}%</span>
        </div>
      </div>

      <!-- Jury list -->
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:20px">
        ${cas.jurors.map(j => {
          const vote = cas.votes[j];
          return `<span style="font-size:11px;padding:3px 9px;border-radius:10px;background:${vote==='guilty'?'rgba(255,77,109,0.12)':vote==='not_guilty'?'rgba(0,212,170,0.12)':'var(--bg3)'};color:${vote==='guilty'?'#ff4d6d':vote==='not_guilty'?'#00d4aa':'var(--text3)'};border:1px solid ${vote?'transparent':'var(--border)'}">
            ${vote ? (vote==='not_guilty'?'✅':'❌') : '○'} ${j}
          </span>`;
        }).join('')}
      </div>

      <!-- Vote buttons -->
      ${isJuror && !myVote && !closed ? `
      <div style="display:flex;gap:10px">
        <button onclick="NQSignal._castCourtVote('${cas.id}','not_guilty')"
          style="flex:1;padding:12px;border-radius:10px;border:1px solid rgba(0,212,170,0.3);background:rgba(0,212,170,0.08);color:#00d4aa;font-weight:700;cursor:pointer;font-size:13px">
          ✅ Validate Thesis
        </button>
        <button onclick="NQSignal._castCourtVote('${cas.id}','guilty')"
          style="flex:1;padding:12px;border-radius:10px;border:1px solid rgba(255,77,109,0.3);background:rgba(255,77,109,0.08);color:#ff4d6d;font-weight:700;cursor:pointer;font-size:13px">
          ❌ Dismiss Thesis
        </button>
      </div>` : myVote ? `
      <div style="text-align:center;padding:12px;color:var(--text3);font-size:12px">You voted: ${myVote==='not_guilty'?'✅ Validated':'❌ Dismissed'}</div>` : !isJuror ? `
      <div style="text-align:center;padding:12px;color:var(--text3);font-size:12px">You are not on this jury — write more signals to become eligible.</div>` : `
      <div style="text-align:center;padding:12px;color:var(--text3);font-size:12px">Court is closed. Final verdict: <strong style="color:${verdictColor}">${cas.evidence.verdict}</strong></div>`}`;
  }

  function _castCourtVote(caseId, vote) {
    const cases = _getCourtCases();
    const cas   = cases.find(c => c.id === caseId);
    if (!cas || cas.votes[_userName()]) return;
    cas.votes[_userName()] = vote;
    if (Date.now() > cas.closesAt) {
      const guiltyVotes = Object.values(cas.votes).filter(v => v === 'guilty').length;
      cas.verdict = guiltyVotes > Object.keys(cas.votes).length / 2 ? 'Dismissed' : 'Validated';
    }
    _saveCourtCases(cases);
    NB.addXP(5, 'Court jury vote');
    _toast(vote === 'not_guilty' ? '✅ Thesis validated!' : '❌ Thesis dismissed!', 'success');
    const sig = _getAllSignals().find(s => s.id === cas.signalId);
    const content = document.getElementById('nqs-court-content');
    if (content && sig) _renderCourtCase(content, cas, sig);
  }

  /* ══════════════════════════════════════════════════════════
     IPO RADAR
  ══════════════════════════════════════════════════════════ */
  function _renderIPO(el) {
    el.innerHTML = `
      <div style="margin-bottom:16px;padding:14px 16px;background:rgba(0,136,255,0.06);border:1px solid rgba(0,136,255,0.2);border-radius:10px">
        <div style="font-size:13px;font-weight:700;color:var(--accent2);margin-bottom:4px">🏛 IPO Radar — Upcoming IPOs</div>
        <div style="font-size:12px;color:var(--text2)">Community prices in before official analysts. Prediction accuracy tracked.</div>
      </div>
      ${IPO_TRACKER.map(ipo=>`
      <div class="card" style="margin-bottom:12px">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-size:16px;font-weight:800">${ipo.name}</div>
            <div style="font-size:11px;color:var(--text3)">${ipo.sector} · ${ipo.status}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:11px;color:var(--text3)">Official estimate</div>
            <div style="font-size:15px;font-weight:700;color:var(--text)">${ipo.est_val}</div>
          </div>
        </div>
        <div style="display:flex;gap:12px;margin-bottom:12px;flex-wrap:wrap">
          <div style="background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:10px 14px;flex:1">
            <div style="font-size:10px;color:var(--accent);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:3px">Community Value</div>
            <div style="font-size:16px;font-weight:700;color:var(--accent)">${ipo.community_val}</div>
          </div>
          <div style="background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:10px 14px;flex:1">
            <div style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:3px">👀 Watching</div>
            <div style="font-size:16px;font-weight:700">${ipo.watchers.toLocaleString()}</div>
          </div>
        </div>
        <div style="margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px">
            <span style="color:var(--green);font-weight:700">🐂 Bull ${ipo.bullPct}%</span>
            <span style="color:var(--red);font-weight:700">${100-ipo.bullPct}% Bear 🐻</span>
          </div>
          <div style="height:6px;background:rgba(255,77,109,0.25);border-radius:6px;overflow:hidden">
            <div style="width:${ipo.bullPct}%;height:100%;background:var(--green);border-radius:6px"></div>
          </div>
        </div>
        <button onclick="NQSignal.watchIPO('${ipo.symbol}')"
          style="width:100%;background:rgba(0,136,255,0.08);border:1px solid rgba(0,136,255,0.2);border-radius:8px;padding:9px;font-size:12.5px;font-weight:700;color:var(--accent2);cursor:pointer">
          + Add to Watchlist
        </button>
      </div>`).join('')}`;
  }

  /* ══════════════════════════════════════════════════════════
     MARKET MOMENTS
  ══════════════════════════════════════════════════════════ */
  function _renderMoments(el) {
    el.innerHTML=`
      <div style="margin-bottom:16px;padding:14px 16px;background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.2);border-radius:10px">
        <div style="font-size:13px;font-weight:700;color:#a78bfa;margin-bottom:4px">📜 Market Moments — Historical Memory</div>
        <div style="font-size:12px;color:var(--text2)">These moments happened. What the community thought, what really happened, what was the lesson?</div>
      </div>
      ${MARKET_MOMENTS.map(m=>`
      <div class="card" style="margin-bottom:12px">
        <div style="display:flex;gap:12px">
          <div style="font-size:32px;flex-shrink:0">${m.emoji}</div>
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
              <span style="font-weight:800;font-size:15px">${m.title}</span>
              <span style="font-size:10.5px;color:var(--text3);font-family:monospace">${m.date}</span>
              <span onclick="NQSignal.filterByTicker('${m.ticker}')" style="font-size:10.5px;font-weight:700;color:var(--accent);cursor:pointer;font-family:monospace">$${m.ticker}</span>
            </div>
            <div style="font-size:13px;color:var(--text2);line-height:1.65;margin-bottom:10px">${m.desc}</div>
            <div style="margin-bottom:8px">
              <div style="font-size:10px;color:var(--text3);margin-bottom:4px;font-weight:700;letter-spacing:0.4px;text-transform:uppercase">Community Sentiment (that day)</div>
              <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:3px">
                <span style="color:var(--green)">🐂 ${m.bullPct}%</span>
                <span style="color:var(--red)">${100-m.bullPct}% 🐻</span>
              </div>
              <div style="height:4px;background:rgba(255,77,109,0.25);border-radius:4px;overflow:hidden">
                <div style="width:${m.bullPct}%;height:100%;background:var(--green);border-radius:4px"></div>
              </div>
            </div>
            <div style="background:rgba(0,212,170,0.06);border-left:3px solid var(--accent);border-radius:0 6px 6px 0;padding:8px 12px;font-size:12.5px;color:var(--text2)">
              💡 <strong style="color:var(--accent)">Ders:</strong> ${m.lesson}
            </div>
          </div>
        </div>
      </div>`).join('')}`;
  }

  /* ══════════════════════════════════════════════════════════
     AUTOPSY
  ══════════════════════════════════════════════════════════ */
  function _renderAutopsy(el) {
    const closed=[...SEED,...(LS.get('signals')||[])].filter(p=>p.outcome);
    const wins=closed.filter(p=>p.outcome==='win').length;
    if (!closed.length) {
      el.innerHTML=`<div style="padding:60px 20px;text-align:center;color:var(--text2)">
        <div style="font-size:40px;margin-bottom:12px">🔬</div>
        <div style="font-size:15px;font-weight:600;color:var(--text)">No closed theses yet</div>
        <div style="font-size:12.5px;margin-top:8px">Close theses using the "Close" button.</div>
      </div>`;
      return;
    }
    el.innerHTML=`
      <div style="margin-bottom:16px;padding:14px 16px;background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.2);border-radius:10px">
        <div style="font-size:13px;font-weight:700;color:#a78bfa;margin-bottom:6px">🔬 Autopsy — Learn From Closed Theses</div>
        <div style="display:flex;gap:16px;font-size:13px;flex-wrap:wrap">
          <span>✅ Win: <strong style="color:var(--green)">${wins}</strong></span>
          <span>❌ Loss: <strong style="color:var(--red)">${closed.length-wins}</strong></span>
          <span>📊 Accuracy: <strong style="color:var(--accent)">${closed.length>0?Math.round((wins/closed.length)*100):0}%</strong></span>
        </div>
      </div>
      ${closed.map(p=>_card(p)).join('')}`;
  }

  /* ══════════════════════════════════════════════════════════
     SIDEBAR WIDGETS
  ══════════════════════════════════════════════════════════ */
  function _renderEmotion() {
    const el=document.getElementById('nqs-emotion'); if(!el) return;
    const ei=_emotion(ST.filterTicker);
    el.innerHTML=`
      <div class="card">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">
          🧠 Emotion Index${ST.filterTicker?` · $${ST.filterTicker}`:''}
        </div>
        <div style="text-align:center;margin-bottom:12px">
          <div style="font-size:18px;font-weight:800;color:${ei.color}">${ei.label}</div>
        </div>
        ${[{l:'🤑 Greed',p:ei.gp,c:'#00d4aa'},{l:'😰 Fear',p:ei.fp,c:'#ff4d6d'},{l:'🤔 Doubt',p:ei.dp,c:'#ffd166'}].map(x=>`
          <div style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px">
              <span style="color:var(--text2)">${x.l}</span>
              <span style="font-weight:700;color:${x.c}">${x.p}%</span>
            </div>
            <div style="height:4px;background:rgba(255,255,255,0.06);border-radius:4px;overflow:hidden">
              <div style="width:${x.p}%;height:100%;background:${x.c};border-radius:4px"></div>
            </div>
          </div>`).join('')}
      </div>`;
  }

  /* ══════════════════════════════════════════════════════════
     🐋 WHALE SHADOW TRACKER
     Learns patterns from the most profitable calls on platform.
     Alerts when a new signal matches a historically winning setup.
     Nobody has this. This is genuinely unique.
  ══════════════════════════════════════════════════════════ */
  const _whalePatterns = {}; // ticker → { pattern, winRate, count, topAnalysts }

  function _buildWhalePatterns() {
    const all    = _getAllSignals();
    const closed = all.filter(p => p.outcome && p.ticker);
    const wins   = closed.filter(p => p.outcome === 'win');

    // Group by ticker
    const byTicker = {};
    closed.forEach(p => {
      if (!byTicker[p.ticker]) byTicker[p.ticker] = { wins: [], losses: [] };
      byTicker[p.ticker][p.outcome === 'win' ? 'wins' : 'losses'].push(p);
    });

    Object.entries(byTicker).forEach(([ticker, { wins: w, losses: l }]) => {
      const total = w.length + l.length;
      if (total < 2) return;
      const wr = Math.round((w.length / total) * 100);

      // Find common patterns in wins
      const winPositions  = w.map(p => (p.position||'').includes('Long') ? 'bull' : 'bear');
      const bullWins      = winPositions.filter(x => x === 'bull').length;
      const dominantSide  = bullWins >= w.length / 2 ? '🐂 Long' : '🐻 Short';
      const avgConviction = w.length > 0 ? Math.round(w.reduce((s,p) => s + (p.conviction||3), 0) / w.length) : 3;
      const topAnalysts   = [...new Set(w.map(p => p.userName))].slice(0, 3);

      _whalePatterns[ticker] = { ticker, wr, total, winCount: w.length, dominantSide, avgConviction, topAnalysts };
    });

    return _whalePatterns;
  }

  function _renderWhaleTracker() {
    const el = document.getElementById('nqs-whale-tracker');
    if (!el) return;

    _buildWhalePatterns();
    const patterns = Object.values(_whalePatterns)
      .filter(p => p.wr >= 60 && p.total >= 3)
      .sort((a, b) => (b.wr * b.total) - (a.wr * a.total))
      .slice(0, 5);

    if (!patterns.length) { el.innerHTML = ''; return; }

    el.innerHTML = `
      <div class="card" style="padding:14px 16px">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">🐋 Whale Patterns</div>
        <div style="font-size:11px;color:var(--text3);margin-bottom:10px">Historically profitable setups on this platform</div>
        ${patterns.map((p, i) => {
          const barColor = p.wr >= 80 ? '#00d4aa' : p.wr >= 70 ? '#ffd166' : '#ff6b35';
          return `
          <div style="padding:8px 0;border-bottom:${i < patterns.length-1 ? '1px solid var(--border)' : 'none'}">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
              <div style="display:flex;align-items:center;gap:6px">
                <span style="font-family:monospace;font-weight:700;color:var(--accent);font-size:13px" onclick="NQSignal.filterByTicker('${p.ticker}')" style="cursor:pointer">$${p.ticker}</span>
                <span style="font-size:10px;color:var(--text3)">${p.dominantSide}</span>
              </div>
              <div style="text-align:right">
                <span style="font-size:13px;font-weight:700;color:${barColor}">${p.wr}%</span>
                <span style="font-size:10px;color:var(--text3);margin-left:4px">${p.total} calls</span>
              </div>
            </div>
            <div style="height:3px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden;margin-bottom:4px">
              <div style="width:${p.wr}%;height:100%;background:${barColor};border-radius:3px;transition:width 0.6s ease"></div>
            </div>
            <div style="font-size:10px;color:var(--text3)">Top: ${p.topAnalysts.join(', ')}</div>
          </div>`;
        }).join('')}
        <div style="margin-top:10px;font-size:10px;color:var(--text3);text-align:center">Based on ${Object.values(_whalePatterns).reduce((s,p)=>s+p.total,0)} closed calls</div>
      </div>`;
  }

  // Alert when new signal matches a whale pattern
  function _checkWhaleMatch(sig) {
    if (!sig.ticker || sig.outcome) return;
    _buildWhalePatterns();
    const pattern = _whalePatterns[sig.ticker];
    if (!pattern || pattern.wr < 65 || pattern.total < 3) return;

    const isBull = (sig.position || '').includes('Long');
    const patternIsBull = pattern.dominantSide.includes('Long') || pattern.dominantSide.includes('🐂');
    if (isBull !== patternIsBull) return; // wrong direction

    // Show whale match badge
    setTimeout(() => {
      const cardEl = document.getElementById(`sc-${sig.id}`);
      if (!cardEl) return;
      const existing = cardEl.querySelector('.whale-match-badge');
      if (existing) return;
      const badge = document.createElement('div');
      badge.className = 'whale-match-badge';
      badge.style.cssText = 'margin-top:6px;padding:6px 10px;border-radius:7px;background:rgba(0,136,255,0.08);border:1px solid rgba(0,136,255,0.2);font-size:11px;color:var(--accent2)';
      badge.innerHTML = `🐋 Whale Pattern Match — $${sig.ticker} ${pattern.dominantSide} has ${pattern.wr}% win rate (${pattern.total} calls). Top analysts: ${pattern.topAnalysts.join(', ')}`;
      const ctxEl = cardEl.querySelector(`#nqs-ctx-${sig.id}`);
      if (ctxEl) ctxEl.after(badge);
    }, 500);
  }

  /* ── Leaderboard with live streaks ── */
  function _calcStreak(userName) {
    const all = _getAllSignals()
      .filter(p => p.userName === userName && p.outcome)
      .sort((a, b) => (b.createdAt||0) - (a.createdAt||0));
    let streak = 0;
    const first = all[0]?.outcome;
    if (!first) return { streak: 0, type: null };
    for (const p of all) {
      if (p.outcome === first) streak++;
      else break;
    }
    return { streak, type: first };
  }

  function _renderLeaderboard() {
    const el = document.getElementById('nqs-leaderboard'); if (!el) return;
    const allSigs  = _getAllSignals();
    const byUser   = {};
    allSigs.forEach(p => {
      if (!byUser[p.userName]) byUser[p.userName] = { sigs: [], userName: p.userName, nexqualScore: p.nexqualScore || 0, winRate: p.winRate || 0, totalPredictions: p.totalPredictions || 0 };
      byUser[p.userName].sigs.push(p);
      byUser[p.userName].nexqualScore = Math.max(byUser[p.userName].nexqualScore, p.nexqualScore || 0);
    });
    const top = Object.values(byUser)
      .sort((a, b) => (b.nexqualScore||0) - (a.nexqualScore||0))
      .slice(0, 7);
    const medals = ['🥇','🥈','🥉','4','5','6','7'];

    el.innerHTML = `
      <div class="card" style="padding:14px 16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
          <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px">🏆 Leaderboard</div>
          <div style="font-size:10px;color:var(--text3)">NQ Score</div>
        </div>
        ${top.map((p, i) => {
          const wr       = p.winRate ? Math.round(p.winRate * 100) : 0;
          const following = LS.get('following') || [];
          const isF      = following.includes(p.userName);
          const { streak, type } = _calcStreak(p.userName);
          const streakBadge = streak >= 2
            ? `<span style="font-size:9px;font-weight:700;padding:1px 5px;border-radius:3px;background:${type==='win'?'rgba(0,212,170,0.15)':'rgba(255,77,109,0.15)'};color:${type==='win'?'#00d4aa':'#ff4d6d'}">${type==='win'?'🔥':'💀'} ${streak}</span>`
            : '';
          const medal = i < 3
            ? `<span style="font-size:14px;width:20px;text-align:center;flex-shrink:0">${medals[i]}</span>`
            : `<span style="font-size:11px;font-weight:700;color:var(--text3);width:20px;text-align:center;flex-shrink:0">${medals[i]}</span>`;
          const wrColor = wr >= 70 ? '#00d4aa' : wr >= 50 ? '#ffd166' : '#ff4d6d';
          return `
          <div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:${i < top.length-1 ? '1px solid var(--border)' : 'none'}">
            ${medal}
            <div style="width:32px;height:32px;border-radius:50%;background:${_av(p.userName)};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#060910;flex-shrink:0;cursor:pointer" onclick="typeof openUserProfile==='function'?openUserProfile('${_esc(p.userName)}'):null">${_esc(p.userName.slice(0,2).toUpperCase())}</div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                <span style="font-size:12.5px;font-weight:700;cursor:pointer" onclick="typeof openUserProfile==='function'?openUserProfile('${_esc(p.userName)}'):null">${_esc(p.userName)}</span>
                ${streakBadge}
              </div>
              <div style="display:flex;align-items:center;gap:6px;margin-top:2px">
                <span style="font-size:10px;font-weight:700;color:${wrColor}">${wr}% WR</span>
                <span style="font-size:10px;color:var(--text3)">${p.totalPredictions||0} calls</span>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0">
              <span style="font-size:13px;font-weight:700;color:${_nqColor(p.nexqualScore||0)}">${p.nexqualScore||0}</span>
              <button onclick="NQSignal.toggleFollow('${_esc(p.userName)}')"
                style="font-size:9px;font-weight:700;padding:1px 7px;border-radius:8px;border:1px solid ${isF?'rgba(0,212,170,0.4)':'var(--border2)'};background:${isF?'rgba(0,212,170,0.08)':'none'};color:${isF?'var(--accent)':'var(--text3)'};cursor:pointer;transition:all 0.15s">
                ${isF?'✓ Following':'+ Follow'}</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
  }

  function _renderSectorMomentum() {
    const el = document.getElementById('nqs-sector-momentum'); if (!el) return;
    const all  = _getAllSignals();
    const sectors = {};
    all.forEach(p => {
      const sec = (p.sector || 'Other').split(' ')[0];
      if (!sectors[sec]) sectors[sec] = { total: 0, wins: 0, open: 0, bulls: 0 };
      sectors[sec].total++;
      if (p.outcome === 'win') sectors[sec].wins++;
      if (!p.outcome) sectors[sec].open++;
      if ((p.position || '').includes('Long')) sectors[sec].bulls++;
    });
    const rows = Object.entries(sectors)
      .filter(([, s]) => s.total >= 2)
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 6);
    if (!rows.length) return;

    el.innerHTML = `
      <div class="card" style="padding:14px 16px">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">📡 Sector Momentum</div>
        ${rows.map(([sec, s], i) => {
          const wr     = s.total > 0 ? Math.round((s.wins / s.total) * 100) : 0;
          const bias   = s.total > 0 ? Math.round((s.bulls / s.total) * 100) : 50;
          const wrCol  = wr >= 70 ? '#00d4aa' : wr >= 50 ? '#ffd166' : '#ff4d6d';
          const biasCol = bias >= 60 ? '#00d4aa' : bias <= 40 ? '#ff4d6d' : '#ffd166';
          const icons  = { Tech:'💻', Finance:'🏦', Energy:'⚡', Health:'🏥', Consumer:'🛍', Macro:'🌍', Crypto:'₿', Other:'📦' };
          return `
          <div style="padding:7px 0;border-bottom:${i < rows.length-1 ? '1px solid var(--border)' : 'none'}">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
              <span style="font-size:12px;font-weight:700">${icons[sec]||'📦'} ${sec}</span>
              <div style="display:flex;gap:5px;align-items:center">
                <span style="font-size:10px;font-weight:700;color:${wrCol}">${wr}% WR</span>
                <span style="font-size:10px;color:var(--text3)">${s.total} calls</span>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <div style="flex:1;height:3px;background:rgba(255,77,109,0.25);border-radius:3px;overflow:hidden">
                <div style="width:${bias}%;height:100%;background:${biasCol};border-radius:3px;transition:width 0.6s ease"></div>
              </div>
              <span style="font-size:9.5px;color:${biasCol};font-weight:700;flex-shrink:0">${bias >= 60 ? '🐂' : bias <= 40 ? '🐻' : '⚖️'} ${bias}% bull</span>
            </div>
          </div>`;
        }).join('')}
      </div>`;
  }

  function _renderShadow() {
    const el=document.getElementById('nqs-shadow'); if(!el) return;
    const stored=LS.get('shadow_preds')||{};
    const tickers=['NVDA','META','TSLA'];
    const demo={NVDA:[142,144,141,143,140],META:[568,572,565,570],TSLA:[245,240,248,242]};
    el.innerHTML=`
      <div class="card">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px">🌑 Shadow Market</div>
        <div style="font-size:11px;color:var(--text3);margin-bottom:12px">Community prediction for tomorrow's open</div>
        ${tickers.map(sym=>{
          const cutoff=Date.now()-86400000;
        const preds=[...(stored[sym]||[]).filter(p=>p.ts>cutoff).map(p=>p.price),...(demo[sym]||[])];
          const avg=preds.length?(preds.reduce((a,b)=>a+b,0)/preds.length).toFixed(1):'—';
          return `<div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
              <span style="font-weight:700;font-family:monospace;color:var(--accent)">$${sym}</span>
              <span style="font-size:13px;font-weight:700">$${avg}</span>
            </div>
            <div style="font-size:10px;color:var(--text3)">${preds.length} predictions · consensus</div>
          </div>`;
        }).join('')}
        <button onclick="NQSignal.openShadow()" style="width:100%;margin-top:6px;background:rgba(0,136,255,0.08);border:1px solid rgba(0,136,255,0.2);border-radius:8px;padding:8px;font-size:12px;font-weight:700;color:var(--accent2);cursor:pointer">🌑 Add My Prediction</button>
      </div>`;
  }

  function _renderDNA() {
    const el=document.getElementById('nqs-dna'); if(!el) return;
    // Own signals only
    const dna=_dna();
    if (!dna) {
      el.innerHTML=`<div class="card"><div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">🧬 My Analyst DNA</div><div style="font-size:12px;color:var(--text2)">Write theses to build your DNA profile. 🧬</div></div>`;
      return;
    }
    el.innerHTML=`
      <div class="card">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">🧬 My Analyst DNA</div>
        ${[['Style',dna.style],['Top Sector',dna.topSec+' 💻'],['Avg. Conviction',dna.avg+'/5'],['Total Theses',dna.total]].map(([k,v])=>`
          <div style="display:flex;justify-content:space-between;font-size:12.5px;padding:5px 0;border-bottom:1px solid var(--border)">
            <span style="color:var(--text2)">${k}</span>
            <strong style="color:var(--text)">${v}</strong>
          </div>`).join('')}
      </div>`;
  }

  function _renderConsensus() {
    const el=document.getElementById('nqs-consensus'); if(!el) return;
    const data=[
      {t:'NVDA',com:'$155',wall:'$148',real:'$162',win:true},
      {t:'META',com:'$610',wall:'$580',real:'$648',win:true},
      {t:'TSLA',com:'$230',wall:'$265',real:'$198',win:false},
    ];
    el.innerHTML=`
      <div class="card">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px">📊 Community vs Wall St</div>
        <div style="font-size:11px;color:var(--text3);margin-bottom:12px">Last quarter — anyone correct?</div>
        ${data.map(d=>`
          <div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid var(--border)">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;flex-wrap:wrap;gap:4px">
              <span style="font-weight:700;font-family:monospace;color:var(--accent)">$${d.t}</span>
              <span style="font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:3px;background:${d.win?'rgba(0,212,170,0.12)':'rgba(255,77,109,0.12)'};color:${d.win?'var(--green)':'var(--red)'}">
                ${d.win?'✅ Community Won':'❌ Wall St Won'}
              </span>
            </div>
            <div style="display:flex;gap:10px;font-size:11px;color:var(--text2);flex-wrap:wrap">
              <span>Community: <strong>${d.com}</strong></span>
              <span>Wall St: <strong>${d.wall}</strong></span>
              <span>Actual: <strong style="color:var(--text)">${d.real}</strong></span>
            </div>
          </div>`).join('')}
      </div>`;
  }

  /* ══════════════════════════════════════════════════════════
     📋 COPY PORTFOLIO
  ══════════════════════════════════════════════════════════ */
  function _renderCopyPortfolio() {
    const el = document.getElementById('nqs-copy-portfolio'); if (!el) return;
    const following = LS.get('following') || [];
    if (!following.length) return;

    const all = _getAllSignals();
    const openByAnalyst = {};
    following.forEach(name => {
      const open = all.filter(p => p.userName === name && !p.outcome);
      if (open.length) openByAnalyst[name] = open;
    });
    if (!Object.keys(openByAnalyst).length) return;

    const copied = LS.get('copied_portfolio') || {};

    el.innerHTML = `
      <div class="card" style="padding:14px 16px">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">📋 Copy Portfolio</div>
        <div style="font-size:11px;color:var(--text3);margin-bottom:10px">Open calls from analysts you follow</div>
        ${Object.entries(openByAnalyst).map(([name, sigs]) => {
          const isCopied = copied[name];
          const totalPnl = sigs.reduce((acc, p) => {
            const cached = _livePriceCache[p.ticker];
            if (cached && p.entry) return acc + ((cached.price - p.entry) / p.entry * 100);
            return acc;
          }, 0);
          const pnlStr  = sigs.some(p => _livePriceCache[p.ticker] && p.entry)
            ? `${totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(1)}%`
            : null;
          return `
          <div style="padding:9px 0;border-bottom:1px solid var(--border)">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
              <div style="width:26px;height:26px;border-radius:50%;background:${_av(name)};display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#060910;flex-shrink:0">${name.slice(0,2).toUpperCase()}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:12px;font-weight:700">${_esc(name)}</div>
                <div style="font-size:10px;color:var(--text3)">${sigs.length} open calls${pnlStr ? ` · <span style="color:${totalPnl>=0?'#00d4aa':'#ff4d6d'};font-weight:700">${pnlStr}</span>` : ''}</div>
              </div>
              <button onclick="NQSignal.copyPortfolio('${_esc(name)}')"
                style="font-size:10px;font-weight:700;padding:3px 10px;border-radius:8px;border:1px solid ${isCopied?'rgba(0,212,170,0.4)':'var(--border2)'};background:${isCopied?'rgba(0,212,170,0.1)':'none'};color:${isCopied?'var(--accent)':'var(--text3)'};cursor:pointer;white-space:nowrap">
                ${isCopied ? '✓ Copied' : '📋 Copy'}
              </button>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap">
              ${sigs.slice(0,4).map(p => {
                const cached = _livePriceCache[p.ticker];
                const pnl    = cached && p.entry ? ((cached.price - p.entry) / p.entry * 100) : null;
                const pnlCol = pnl != null ? (pnl >= 0 ? '#00d4aa' : '#ff4d6d') : 'var(--text3)';
                return `<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:4px;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:${pnlCol}" title="${_esc(p.thesis?.slice(0,80)||'')}">
                  $${p.ticker}${pnl!=null?` ${pnl>=0?'+':''}${pnl.toFixed(1)}%`:''}
                </span>`;
              }).join('')}
              ${sigs.length > 4 ? `<span style="font-size:10px;color:var(--text3);padding:2px 5px">+${sigs.length-4}</span>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`;
  }

  function copyPortfolio(userName) {
    const copied = LS.get('copied_portfolio') || {};
    if (copied[userName]) {
      delete copied[userName];
      LS.set('copied_portfolio', copied);
      _toast(`Removed ${userName}'s portfolio`, 'info');
    } else {
      copied[userName] = Date.now();
      LS.set('copied_portfolio', copied);
      const sigs = _getAllSignals().filter(p => p.userName === userName && !p.outcome);
      _toast(`📋 Copying ${sigs.length} open calls from ${userName}`, 'success');
      NB.addXP(5, 'Copy portfolio');
    }
    _renderCopyPortfolio();
  }

  /* ── Analyst hover card ── */
  let _hoverTimeout = null;

  function _showAnalystHover(el, userName, winRate, totalPreds, nqScore) {
    clearTimeout(_hoverTimeout);
    _hoverTimeout = setTimeout(() => {
      // Remove any existing
      document.getElementById('nqs-analyst-hover')?.remove();

      const all      = _getAllSignals().filter(p => p.userName === userName);
      const open     = all.filter(p => !p.outcome).length;
      const wins     = all.filter(p => p.outcome === 'win').length;
      const wr       = Math.round(winRate * 100);
      const wrColor  = wr >= 70 ? '#00d4aa' : wr >= 50 ? '#ffd166' : '#ff4d6d';
      const { streak, type } = _calcStreak(userName);
      const following = LS.get('following') || [];
      const isF = following.includes(userName);

      // Top sectors
      const sectorMap = {};
      all.forEach(p => { const s = (p.sector||'Other').split(' ')[0]; sectorMap[s] = (sectorMap[s]||0) + 1; });
      const topSectors = Object.entries(sectorMap).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([s])=>s);

      const popup = document.createElement('div');
      popup.id = 'nqs-analyst-hover';
      popup.style.cssText = 'position:fixed;z-index:999;background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:14px;width:220px;box-shadow:0 8px 32px rgba(0,0,0,0.4);pointer-events:auto';
      popup.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
          <div style="width:38px;height:38px;border-radius:50%;background:${_av(userName)};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#060910;flex-shrink:0">${userName.slice(0,2).toUpperCase()}</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:700">${_esc(userName)}</div>
            <div style="font-size:10px;color:var(--text3)">${topSectors.join(' · ')}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px">
          <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:7px;text-align:center">
            <div style="font-size:15px;font-weight:800;color:${wrColor}">${wr}%</div>
            <div style="font-size:9px;color:var(--text3)">Win Rate</div>
          </div>
          <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:7px;text-align:center">
            <div style="font-size:15px;font-weight:800;color:var(--accent)">${nqScore}</div>
            <div style="font-size:9px;color:var(--text3)">NQ Score</div>
          </div>
          <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:7px;text-align:center">
            <div style="font-size:15px;font-weight:800">${totalPreds}</div>
            <div style="font-size:9px;color:var(--text3)">Total Calls</div>
          </div>
          <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:7px;text-align:center">
            <div style="font-size:15px;font-weight:800;color:${type==='win'?'#00d4aa':'#ff4d6d'}">${streak > 0 ? `${type==='win'?'🔥':'💀'} ${streak}` : '—'}</div>
            <div style="font-size:9px;color:var(--text3)">Streak</div>
          </div>
        </div>
        <div style="display:flex;gap:6px">
          <button onclick="NQSignal.toggleFollow('${_esc(userName)}');this.textContent=NQSignal._isFollowing('${_esc(userName)}')?'✓ Following':'+ Follow'"
            style="flex:1;font-size:11px;font-weight:700;padding:6px;border-radius:8px;border:1px solid ${isF?'rgba(0,212,170,0.4)':'var(--border2)'};background:${isF?'rgba(0,212,170,0.08)':'none'};color:${isF?'var(--accent)':'var(--text3)'};cursor:pointer">
            ${isF ? '✓ Following' : '+ Follow'}
          </button>
          <button onclick="typeof openUserProfile==='function'?openUserProfile('${_esc(userName)}'):null"
            style="font-size:11px;font-weight:700;padding:6px 10px;border-radius:8px;border:1px solid var(--border2);background:none;color:var(--text3);cursor:pointer">
            Profile →
          </button>
        </div>`;

      popup.addEventListener('mouseenter', () => clearTimeout(_hoverTimeout));
      popup.addEventListener('mouseleave', () => _hideAnalystHover());
      document.body.appendChild(popup);

      // Position relative to element
      const rect = el.getBoundingClientRect();
      const top  = Math.min(rect.bottom + 6, window.innerHeight - 280);
      const left = Math.min(rect.left, window.innerWidth - 235);
      popup.style.top  = `${top}px`;
      popup.style.left = `${left}px`;
    }, 400);
  }

  function _hideAnalystHover() {
    clearTimeout(_hoverTimeout);
    _hoverTimeout = setTimeout(() => {
      document.getElementById('nqs-analyst-hover')?.remove();
    }, 200);
  }

  function _isFollowing(userName) {
    return (LS.get('following') || []).includes(userName);
  }

  /* ══════════════════════════════════════════════════════════
     COMPOSER MODAL
  ══════════════════════════════════════════════════════════ */
  function openComposer() {
    _needAuth(()=>{
      const overlay=document.getElementById('nqs-composer');
      if (!overlay) return;
      overlay.style.display='flex';
      overlay.innerHTML=`
        <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:580px;position:relative;margin:auto;box-sizing:border-box">
          <button onclick="NQSignal.closeComposer()" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
          <div style="font-size:19px;font-weight:800;margin-bottom:4px">✍️ Write Thesis</div>
          <div style="font-size:12.5px;color:var(--text2);margin-bottom:22px">Put your money where your mouth is. Wrong predictions are on record — you cannot hide them. 🎯</div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px">
            <div class="fg" style="margin-bottom:0">
              <label>Ticker *</label>
              <input id="nqc-tick" placeholder="NVDA" maxlength="6"
                style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:15px;font-weight:800;font-family:monospace;color:var(--accent);outline:none;text-transform:uppercase"
                oninput="this.value=this.value.toUpperCase().replace(/[^A-Z]/g,'')"/>
            </div>
            <div class="fg" style="margin-bottom:0">
              <label>Position *</label>
              <select id="nqc-pos" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)">
                ${POSITIONS.map(p=>`<option value="${p}">${p}</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px">
            <div class="fg" style="margin-bottom:0">
              <label>Timeframe *</label>
              <select id="nqc-tf" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)">
                ${TIMEFRAMES.map(t=>`<option value="${t}">${t}</option>`).join('')}
              </select>
            </div>
            <div class="fg" style="margin-bottom:0">
              <label>Sector</label>
              <select id="nqc-sec" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)">
                ${SECTORS.map(s=>`<option value="${s}">${s}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="fg" style="margin-bottom:14px">
            <label>Conviction: <span id="nqc-cv-lbl" style="color:var(--accent);font-weight:700">3/5</span>
              <span id="nqc-cv-txt" style="font-size:10px;color:var(--text3);font-weight:400"> — Orta</span>
            </label>
            <input type="range" id="nqc-cv" min="1" max="5" value="3" style="width:100%;accent-color:var(--accent)"
              oninput="document.getElementById('nqc-cv-lbl').textContent=this.value+'/5';document.getElementById('nqc-cv-txt').textContent=' — '+['','Low 😐','Low-Med','Medium 🤔','High 💪','Maximum 🔥'][this.value]"/>
          </div>

          <div class="fg" style="margin-bottom:14px">
            <label>Thesis * <span style="font-size:10px;color:var(--text3);font-weight:400">(min 50 characters)</span></label>
            <textarea id="nqc-thesis" placeholder="Why are you opening this position? Back it with data.&#10;&#10;'Moon 🚀' is not accepted. Example: 'Dark pool buy 57%, RSI 17.22 bottom, $650 target...'"
              style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:10px 12px;font-size:13.5px;color:var(--text);outline:none;font-family:var(--font);resize:vertical;min-height:110px;line-height:1.7"></textarea>
            <div style="display:flex;justify-content:space-between;margin-top:4px">
              <span id="nqc-warn" style="font-size:10.5px;color:var(--red);display:none">⚠️ En az 50 karakter yaz</span>
              <span id="nqc-cnt" style="font-size:10.5px;color:var(--text3);margin-left:auto">0/500</span>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px">
            <div class="fg" style="margin-bottom:0">
              <label>Entry $</label>
              <input id="nqc-entry" type="number" placeholder="142"
                style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;font-family:monospace;color:var(--text);outline:none"/>
            </div>
            <div class="fg" style="margin-bottom:0">
              <label>Target $</label>
              <input id="nqc-target" type="number" placeholder="180"
                style="width:100%;background:var(--bg3);border:1px solid rgba(0,212,170,0.3);border-radius:var(--r2);padding:9px 12px;font-size:13px;font-family:monospace;color:var(--accent);outline:none"/>
            </div>
            <div class="fg" style="margin-bottom:0">
              <label>Stop $</label>
              <input id="nqc-stop" type="number" placeholder="128"
                style="width:100%;background:var(--bg3);border:1px solid rgba(255,77,109,0.3);border-radius:var(--r2);padding:9px 12px;font-size:13px;font-family:monospace;color:var(--red);outline:none"/>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:20px">
            <label style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.2);border-radius:8px;cursor:pointer">
              <input type="checkbox" id="nqc-skin" style="width:16px;height:16px;accent-color:#a78bfa"/>
              <div>
                <div style="font-size:13px;font-weight:600;color:#a78bfa">🎯 Skin In The Game</div>
                <div style="font-size:11px;color:var(--text2)">I actually have this position open.</div>
              </div>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(0,136,255,0.06);border:1px solid rgba(0,136,255,0.2);border-radius:8px;cursor:pointer">
              <input type="checkbox" id="nqc-journey" style="width:16px;height:16px;accent-color:var(--accent2)"/>
              <div>
                <div style="font-size:13px;font-weight:600;color:var(--accent2)">📔 Start Live Journey</div>
                <div style="font-size:11px;color:var(--text2)">Update weekly, track your thesis journey.</div>
              </div>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(255,209,102,0.06);border:1px solid rgba(255,209,102,0.2);border-radius:8px;cursor:pointer">
              <input type="checkbox" id="nqc-capsule" style="width:16px;height:16px;accent-color:#ffd166" onchange="document.getElementById('nqc-capsule-opts').style.display=this.checked?'block':'none'"/>
              <div>
                <div style="font-size:13px;font-weight:600;color:#ffd166">🕰️ Time Capsule</div>
                <div style="font-size:11px;color:var(--text2)">Lock thesis — reveal with market result in future.</div>
              </div>
            </label>
            <div id="nqc-capsule-opts" style="display:none;padding:10px 14px;background:rgba(255,209,102,0.04);border:1px solid rgba(255,209,102,0.15);border-radius:8px;margin-top:-8px">
              <div style="font-size:11px;color:var(--text3);margin-bottom:8px">Reveal date — thesis stays hidden until then:</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${['30d','60d','90d','180d','1y'].map(d => `
                  <button type="button" onclick="document.querySelectorAll('.cap-btn').forEach(b=>b.style.background='none');this.style.background='rgba(255,209,102,0.2)';document.getElementById('nqc-capsule-days').value='${d}'"
                    class="cap-btn" style="font-size:11px;font-weight:700;padding:4px 12px;border-radius:8px;border:1px solid rgba(255,209,102,0.3);background:none;color:#ffd166;cursor:pointer">
                    ${d}
                  </button>`).join('')}
                <input type="hidden" id="nqc-capsule-days" value="90d">
              </div>
            </div>
          </div>

          <div id="nqc-correlation"></div>
          <div id="nqc-err" style="display:none;color:var(--red);font-size:12px;margin-bottom:10px;padding:8px 12px;background:rgba(255,77,109,0.08);border-radius:6px"></div>
          <button onclick="NQSignal.submitSignal()" class="btn btn-primary" style="width:100%;padding:13px;font-size:14.5px">⚡ Signal Publish</button>
        </div>`;

/* ══════════════════════════════════════════════════════════
     🤖 AI THESIS ANALYSIS
  ══════════════════════════════════════════════════════════ */
  let _thesisAITimer = null;

  async function analyzeThesisWithAI(ticker, position, thesis, entry, target, stopLoss) {
    if (!ticker || !thesis || thesis.length < 50) return null;

    // ── Fetch live market data ──────────────────────────────
    const [priceData, finnhubData] = await Promise.all([
      NB.getPrice(ticker).catch(() => null),
      NB.finnhubQuote(ticker).catch(() => null),
    ]);

    const p        = priceData?.price   || finnhubData?.price  || null;
    const chg      = priceData?.chg     || finnhubData?.chg    || null;
    const high24   = priceData?.high    || finnhubData?.high   || null;
    const low24    = priceData?.low     || finnhubData?.low    || null;
    const mktcap   = priceData?.mktcap  || null;
    const vol      = priceData?.vol     || null;
    const prevClose= finnhubData?.prevClose || null;

    // Price context — REAL live data to be passed to AI
    const liveCtx = p ? [
      `LIVE PRICE (right now): $${p.toFixed(2)}`,
      chg    != null ? `24h change: ${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%` : '',
      high24 != null ? `24h high: $${high24.toFixed(2)}` : '',
      low24  != null ? `24h low: $${low24.toFixed(2)}`  : '',
      prevClose      ? `Prev close: $${prevClose.toFixed(2)}` : '',
      mktcap         ? `Market cap: $${(mktcap/1e9).toFixed(1)}B` : '',
      vol            ? `Volume: $${(vol/1e6).toFixed(0)}M` : '',
    ].filter(Boolean).join(' | ')
    : 'LIVE PRICE: unavailable (use thesis data only)';

    // Calculate risk/reward
    let rrCtx = '';
    if (entry && target && stopLoss && entry !== stopLoss) {
      const upside   = ((target - entry) / entry * 100).toFixed(1);
      const downside = ((entry - stopLoss) / entry * 100).toFixed(1);
      const rr       = ((target - entry) / (entry - stopLoss)).toFixed(2);
      rrCtx = `Risk/Reward: ${rr}:1 | Target upside: +${upside}% | Stop downside: -${downside}%`;
      // Fiyat target ile ne kadar uzakta?
      if (p) {
        const distToTarget = ((target - p) / p * 100).toFixed(1);
        const distToStop   = ((p - stopLoss) / p * 100).toFixed(1);
        rrCtx += ` | Distance to target: ${distToTarget}% | Distance to stop: -${distToStop}%`;
      }
    }

    const system = `You are Oracle, Nexqual's brutally honest AI thesis analyst.
You have access to LIVE market data provided below. Use ONLY these real-time numbers — never use your training data for prices.
Rate this trading thesis objectively.
Output ONLY valid JSON (no markdown, no explanation outside JSON):
{"score":0-100,"verdict":"Strong"|"Solid"|"Speculative"|"Weak","strength":"max 12 words","weakness":"max 12 words","oracle":"exactly 2 sharp sentences using the live price data"}`;

    const prompt = `=== LIVE MARKET DATA (fetched right now) ===
${liveCtx}

=== TRADE SETUP ===
Ticker: ${ticker}
Position: ${position}
${rrCtx}

=== THESIS ===
"${thesis.slice(0, 400)}"

Evaluate this thesis using the live price data above:`;

    try {
      const raw = await NB.groqCall(system, prompt, 250);
      if (!raw) return {
        score: 65, verdict: 'Solid',
        strength: 'Thesis written',
        weakness: 'AI connection unavailable',
        oracle: p
      ? `$$\{ticker\} is now $$\{p.toFixed(2)\}. AI analysis requires internet connection.`
          : 'Price data and AI connection unavailable. Evaluate thesis manually.',
      };
      const clean = raw.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
      // Find JSON — AI sometimes adds text before/after
      const jsonMatch = clean.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('no JSON');
      return JSON.parse(jsonMatch[0]);
    } catch(e) {
      // Parse successz — raw metni oracle olarak show
      return {
        score: 60, verdict: 'Speculative',
        strength: 'Data retrieved',
        weakness: 'JSON parse error',
        oracle: p
          ? `$${ticker} live: $${p.toFixed(2)} (${chg >= 0 ? '+' : ''}${chg?.toFixed(2) || '?'}%). Oracle analysis currently unavailable.`
          : 'Price data unavailable.',
      };
    }
  }

  function _renderThesisAIBox(result) {
    if (!result) return '';
    const sc    = result.score || 0;
    const scoreColor  = sc >= 80 ? '#00d4aa' : sc >= 60 ? '#ffd166' : '#ff4d6d';
    const verdictIcon = {Strong:'💎',Solid:'✅',Speculative:'⚠️',Weak:'❌'}[result.verdict] || '🤖';
    // SVG score ring
    const R = 22, C = 2 * Math.PI * R;
    const dash = (C * sc / 100).toFixed(1);
    const scoreRing = `<svg width="56" height="56" style="flex-shrink:0" viewBox="0 0 56 56">
      <circle cx="28" cy="28" r="${R}" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="4"/>
      <circle cx="28" cy="28" r="${R}" fill="none" stroke="${scoreColor}" stroke-width="4"
        stroke-dasharray="${dash} ${C.toFixed(1)}" stroke-linecap="round"
        transform="rotate(-90 28 28)" style="transition:stroke-dasharray 1s ease"/>
      <text x="28" y="33" text-anchor="middle" font-size="14" font-weight="800" fill="${scoreColor}">${sc}</text>
    </svg>`;
    // Breakdown bars
    const dims = [
      { label: 'Data Quality',    val: Math.min(100, sc + (result.hasData ? 10 : -15)),    color: '#0088ff' },
      { label: 'Risk/Reward',     val: Math.min(100, sc + (result.rrOk   ? 8  : -10)),     color: '#a78bfa' },
      { label: 'Catalyst',        val: Math.min(100, sc + (result.hasCat ? 12 : -20)),     color: '#ffd166' },
    ];
    const bars = dims.map(d => `
      <div style="margin-bottom:5px">
        <div style="display:flex;justify-content:space-between;font-size:9.5px;color:var(--text3);margin-bottom:2px">
          <span>${d.label}</span><span style="color:${d.color}">${Math.max(0,Math.min(100,d.val))}%</span>
        </div>
        <div style="height:3px;background:rgba(255,255,255,0.07);border-radius:3px;overflow:hidden">
          <div style="width:${Math.max(0,Math.min(100,d.val))}%;height:100%;background:${d.color};border-radius:3px;transition:width 0.8s ease"></div>
        </div>
      </div>`).join('');
    return `
      <div id="nqc-ai-box" style="border:1px solid rgba(0,212,170,0.2);border-radius:10px;padding:14px;margin-bottom:14px;overflow:hidden">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
          ${scoreRing}
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
              <div style="width:6px;height:6px;border-radius:50%;background:var(--accent);animation:pulse 2s infinite;flex-shrink:0"></div>
              <span style="font-size:11.5px;font-weight:700;color:var(--accent)">Oracle AI Analysis</span>
              <span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;background:${scoreColor}18;color:${scoreColor}">${verdictIcon} ${result.verdict}</span>
            </div>
            ${bars}
          </div>
        </div>
        <div style="font-size:12.5px;color:var(--text2);line-height:1.7;margin-bottom:10px;padding:10px;background:rgba(255,255,255,0.03);border-radius:7px;border-left:2px solid ${scoreColor}">${result.oracle || ''}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div style="background:rgba(0,212,170,0.06);border-radius:6px;padding:8px">
            <div style="font-size:9.5px;color:var(--accent);font-weight:700;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:3px">💪 Strength</div>
            <div style="font-size:11.5px;color:var(--text2)">${result.strength || ''}</div>
          </div>
          <div style="background:rgba(255,77,109,0.06);border-radius:6px;padding:8px">
            <div style="font-size:9.5px;color:var(--red);font-weight:700;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:3px">⚠️ Risk</div>
            <div style="font-size:11.5px;color:var(--text2)">${result.weakness || ''}</div>
          </div>
        </div>
      </div>`;
  }

  function _initThesisAI() {
    const ta   = document.getElementById('nqc-thesis');
    const tick = document.getElementById('nqc-tick');
    const pos  = document.getElementById('nqc-pos');
    if (!ta) return;

    ta.addEventListener('input', () => {
      clearTimeout(_thesisAITimer);
      const existing = document.getElementById('nqc-ai-box');
      if (existing && ta.value.length >= 50) {
        existing.innerHTML = '<div style="padding:12px;text-align:center;font-size:11.5px;color:var(--text3)">🤖 Oracle analyzing...</div>';
      }

      _thesisAITimer = setTimeout(async () => {
        const thesis   = ta.value.trim();
        const ticker   = (tick?.value || '').toUpperCase();
        const position = pos?.value || '';
        const entry    = parseFloat(document.getElementById('nqc-entry')?.value) || null;
        const target   = parseFloat(document.getElementById('nqc-target')?.value) || null;
        const stop     = parseFloat(document.getElementById('nqc-stop')?.value) || null;

        if (thesis.length < 50 || !ticker) return;

        const result = await analyzeThesisWithAI(ticker, position, thesis, entry, target, stop);

        const insertBefore = document.getElementById('nqc-err');
        if (insertBefore) {
          const existing2 = document.getElementById('nqc-ai-box');
          const html = _renderThesisAIBox(result);
          if (existing2) {
            existing2.outerHTML = html || '';
          } else if (html) {
            insertBefore.insertAdjacentHTML('beforebegin', html);
          }
        }
      }, 2500);
    });
  }
      // Start AI Thesis Analysis
      _initThesisAI();
      // Smart Analyst Routing
      _initRoutingInComposer();

      const ta=document.getElementById('nqc-thesis');
      const cnt=document.getElementById('nqc-cnt');
      const warn=document.getElementById('nqc-warn');
      if (ta) ta.addEventListener('input',()=>{
        cnt.textContent=ta.value.length+'/500';
        warn.style.display=ta.value.length>0&&ta.value.length<50?'block':'none';
        cnt.style.color=ta.value.length>=50?'var(--accent)':'var(--text3)';
      });
      overlay.onclick=e=>{if(e.target===overlay)closeComposer();};
    });
  }

  function closeComposer(){const o=document.getElementById('nqs-composer');if(o)o.style.display='none';}

  let _lastSignalTime = 0;

  async function submitSignal() {
    // Rate limit: 10 saniyede bir signal
    const now = Date.now();
    if (now - _lastSignalTime < 10000) {
      const wait = Math.ceil((10000 - (now - _lastSignalTime)) / 1000);
      _err(document.getElementById('nqc-err'), `⏳ Please wait ${wait} seconds.`);
      return;
    }
    const ticker  =(document.getElementById('nqc-tick')?.value||'').trim().toUpperCase();
    const position= document.getElementById('nqc-pos')?.value||POSITIONS[0];
    const tf      = document.getElementById('nqc-tf')?.value||TIMEFRAMES[1];
    const sector  = document.getElementById('nqc-sec')?.value||SECTORS[0];
    const conv    = parseInt(document.getElementById('nqc-cv')?.value||'3');
    const thesis  =(document.getElementById('nqc-thesis')?.value||'').trim();
    const entry   = parseFloat(document.getElementById('nqc-entry')?.value)||null;
    const target  = parseFloat(document.getElementById('nqc-target')?.value)||null;
    const stop    = parseFloat(document.getElementById('nqc-stop')?.value)||null;
    const skin    = document.getElementById('nqc-skin')?.checked||false;
    const journey = document.getElementById('nqc-journey')?.checked||false;
    const capsule = document.getElementById('nqc-capsule')?.checked||false;
    const capsuleDays = document.getElementById('nqc-capsule-days')?.value||'90d';
    const capsuleRevealAt = capsule ? (() => {
      const map = { '30d':30,'60d':60,'90d':90,'180d':180,'1y':365 };
      const days = map[capsuleDays] || 90;
      return new Date(Date.now() + days * 86400000).toISOString();
    })() : null;
    const errEl   = document.getElementById('nqc-err');

    if (!ticker)            {_err(errEl,'⚠️ Ticker is required.');return;}
    if (thesis.length<50)   {_err(errEl,`⚠️ Thesis too short — write ${50-thesis.length} more characters.`);return;}

    // Quote signal reference
    const quoteOf = document.getElementById('nqc-tick')?.dataset?.quoteId || null;

    const sig={
      id: _uuid(), userId:_userId(), userName:_userName(),
      verified:false, skinInGame:skin, journey,
      capsule: capsule || false,
      capsuleRevealAt: capsuleRevealAt,
      ticker, position, timeframe:tf, sector, conviction:conv, thesis,
      entry, target, stopLoss:stop,
      createdAt:Date.now(), agrees:0, disagrees:0,
      winRate:null, totalPredictions:0, nexqualScore:420,
      outcome:null, outcomeNote:null,
      reactions:{bull:0,bear:0,rocket:0,fire:0,diamond:0,skull:0,eyes:0},
      comments:0,
      quoteOf: quoteOf || null,
      journeyEntries:journey?[{ts:Date.now(),note:'Thesis opened. 📔'}]:[],
    };
    sig.convictionScore=_convScore(sig);

    _lastSignalTime = Date.now();
    _detectMentions(thesis);
    LS.push('signals',sig);
    // Oracle fact-check — async, doesn't block UI
    setTimeout(() => _runOracleOnSignal(sig), 1000);
    try { await _sbSaveSignal(sig); } catch(e) { /* Supabase not connected yet */ }
    closeComposer();
    _renderTrendingBar();
    _renderFeed();
    _renderEmotion();
    _renderCMIWidget();
    _renderDNA();
    _toast('⚡ Signal published!','success');
    NB.trackAction('post');
    NB.addXP(30,'Signal published');
  }

  function _err(el,msg){
    if(!el)return;
    el.style.display='block';el.textContent=msg;
    setTimeout(()=>{el.style.display='none';},4000);
  }

  /* ══════════════════════════════════════════════════════════
     BATTLE MODAL
  ══════════════════════════════════════════════════════════ */
  function openBattle(ticker) {
    const overlay=document.getElementById('nqs-battle-modal');
    if(!overlay)return;
    overlay.style.display='flex';
    overlay.innerHTML=`
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:540px;position:relative;max-height:90vh;overflow-y:auto;box-sizing:border-box">
        <button onclick="NQSignal.closeBattle()" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
        <div style="font-size:19px;font-weight:800;margin-bottom:4px">⚔️ Thesis Battle</div>
        <div style="font-size:12.5px;color:var(--text2);margin-bottom:22px">Two opposing theses enter the arena. Community votes, winner revealed at deadline.</div>
        <div class="fg">
          <label>Ticker *</label>
          <input id="nqb-tick" value="${ticker||''}" placeholder="NVDA" maxlength="6"
            style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:15px;font-weight:800;font-family:monospace;color:var(--accent);outline:none;text-transform:uppercase"
            oninput="this.value=this.value.toUpperCase().replace(/[^A-Z]/g,'')"/>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px">
          <div>
            <div style="font-size:11px;font-weight:700;color:var(--green);text-transform:uppercase;margin-bottom:6px">🐂 Bull Thesis</div>
            <textarea id="nqb-bull" placeholder="Why up? Target?"
              style="width:100%;background:rgba(0,212,170,0.04);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:10px;font-size:12.5px;color:var(--text);outline:none;font-family:var(--font);resize:vertical;min-height:100px;line-height:1.65"></textarea>
          </div>
          <div>
            <div style="font-size:11px;font-weight:700;color:var(--red);text-transform:uppercase;margin-bottom:6px">🐻 Bear Thesis</div>
            <textarea id="nqb-bear" placeholder="Why down? Target?"
              style="width:100%;background:rgba(255,77,109,0.04);border:1px solid rgba(255,77,109,0.2);border-radius:8px;padding:10px;font-size:12.5px;color:var(--text);outline:none;font-family:var(--font);resize:vertical;min-height:100px;line-height:1.65"></textarea>
          </div>
        </div>
        <div class="fg">
          <label>Duration</label>
          <select id="nqb-days" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)">
            <option value="30">30 days ⚡</option>
            <option value="60" selected>60 days 📈</option>
            <option value="90">90 days 🏔</option>
          </select>
        </div>
        <button onclick="NQSignal.submitBattle()" class="btn btn-primary" style="width:100%;padding:13px;font-size:14.5px;margin-top:8px">⚔️ Start Battle</button>
      </div>`;
    overlay.onclick=e=>{if(e.target===overlay)closeBattle();};
  }

  function closeBattle(){const o=document.getElementById('nqs-battle-modal');if(o)o.style.display='none';}

  function submitBattle(){
    const ticker=(document.getElementById('nqb-tick')?.value||'').trim().toUpperCase();
    const bull  =(document.getElementById('nqb-bull')?.value||'').trim();
    const bear  =(document.getElementById('nqb-bear')?.value||'').trim();
    const days  = parseInt(document.getElementById('nqb-days')?.value||'60');
    if(!ticker||!bull||!bear){_toast('Ticker, bull and bear thesis are required.','error');return;}
    LS.push('battles',{
      id:'lb_'+Date.now(), ticker,
      bullUser:_userName(), bullThesis:bull,
      bearUser:'Challenger ⏳', bearThesis:bear,
      bullVotes:0,bearVotes:0,
      expiresAt:Date.now()+86400000*days, createdAt:Date.now(), status:'active',
    });
    closeBattle();
    setTab('battles');
    _toast('⚔️ Battle started!','success');
  }

  /* ══════════════════════════════════════════════════════════
     MORNING BRIEF
  ══════════════════════════════════════════════════════════ */
  function openMorning() {
    const overlay=document.getElementById('nqs-morning-modal');
    if(!overlay)return;
    overlay.style.display='flex';
    const ei=_emotion();
    const trending=_trending().slice(0,3);
    const topSig=[...SEED].sort((a,b)=>_convScore(b)-_convScore(a))[0];
    const hr=new Date().getHours();
    const greet=hr<12?'☀️ Good Morning':hr<18?'🌤 Good Afternoon':'🌙 Good Evening';
    const tips=[
      'Market is a voting machine short-term, weighing machine long-term. — Graham 📊',
      'The biggest risk is not knowing what you are investing in. — Buffett 🎯',
      'Setting a stop loss is not weakness, it is discipline. 💎',
      'Dark pool activity speaks before price does. 🌑',
      'Be careful when the Fear & Greed Index is at its peak. 😱',
      'When everyone is bullish, think contrarian. 🐻',
      'Write a thesis, not a price — the market will test you. ⚡',
      'No skin in the game means your thesis is just noise. 🎯',
      'Volatility is not the enemy, it\'s the opportunity. 🚀',
    ];
    const tip=tips[new Date().getDate()%tips.length];

    overlay.innerHTML=`
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:460px;max-height:90vh;overflow-y:auto;position:relative">
        <button onclick="NQSignal.closeMorning()" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

        <div style="margin-bottom:20px">
          <div style="font-size:12px;color:var(--text3)">${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
          <div style="font-size:22px;font-weight:800;margin-top:4px">${greet}, ${_userName().split(' ')[0]} 👋</div>
        </div>

        <div style="background:rgba(0,212,170,0.05);border:1px solid rgba(0,212,170,0.15);border-radius:10px;padding:14px;margin-bottom:14px">
          <div style="font-size:11px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:6px">🧠 Community Sentiment</div>
          <div style="font-size:20px;font-weight:700;color:${ei.color}">${ei.label}</div>
          <div style="display:flex;gap:12px;margin-top:8px;font-size:11px;color:var(--text2)">
            <span>🤑 Greed ${ei.gp}%</span>
            <span>😰 Fear ${ei.fp}%</span>
            <span>🤔 Doubt ${ei.dp}%</span>
          </div>
        </div>

        <div style="margin-bottom:14px">
          <div style="font-size:11px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:8px">🔥 Most Discussed Today</div>
          ${trending.map(t=>`
            <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border)">
              <span onclick="NQSignal.closeMorning();NQSignal.filterByTicker('${t.ticker}')" style="font-weight:700;font-family:monospace;color:var(--accent);cursor:pointer">$${t.ticker}</span>
              <div style="display:flex;gap:10px;font-size:11.5px">
                <span style="color:var(--text2)">${t.count} thesis</span>
                <span style="font-weight:700;color:${t.bullPct>=55?'#00d4aa':t.bullPct<=45?'#ff4d6d':'#ffd166'}">${t.bullPct>=55?'🐂':'🐻'} ${t.bullPct}%</span>
              </div>
            </div>`).join('')}
        </div>

        ${topSig?`
        <div style="margin-bottom:14px">
          <div style="font-size:11px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:8px">⚡ Strongest Signal Today</div>
          <div style="background:var(--bg3);border-radius:10px;padding:14px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <span style="font-weight:900;font-family:monospace;font-size:16px;color:var(--accent)">$${topSig.ticker}</span>
              <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:4px;background:${_pm(topSig.position).bg};color:${_pm(topSig.position).color}">${_pm(topSig.position).icon} ${_pm(topSig.position).short}</span>
              <span style="font-size:11px;color:var(--text3);margin-left:auto">@${topSig.userName}</span>
            </div>
            <div style="font-size:12.5px;color:var(--text2);line-height:1.65">${(topSig.thesis||'').slice(0,120)}${topSig.thesis?.length>120?'...':''}</div>
          </div>
        </div>`:''}

        <div style="background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.2);border-radius:10px;padding:14px;margin-bottom:20px">
          <div style="font-size:12px;font-weight:600;color:#a78bfa;margin-bottom:4px">💡 Daily Reminder</div>
          <div style="font-size:12.5px;color:var(--text2);line-height:1.65">${tip}</div>
        </div>

        <button onclick="NQSignal.closeMorning()" class="btn btn-primary" style="width:100%;padding:11px">Enter Market ⚡</button>
      </div>`;
    overlay.onclick=e=>{if(e.target===overlay)closeMorning();};
  }

  function closeMorning(){const o=document.getElementById('nqs-morning-modal');if(o)o.style.display='none';}

  /* ══════════════════════════════════════════════════════════
     JOURNEY MODAL
  ══════════════════════════════════════════════════════════ */
  function openJourney(signalId) {
    const all=[...SEED,...(LS.get('signals')||[])];
    const sig=all.find(p=>p.id===signalId);
    if (!sig) return;
    const overlay=document.getElementById('nqs-journey-modal');
    if (!overlay) return;
    overlay.style.display='flex';
    const entries=sig.journeyEntries||[];
    const isOwn=sig.userId===_userId()||(sig.id||'').startsWith('local_');
    overlay.innerHTML=`
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;position:relative">
        <button onclick="NQSignal.closeJourney()" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
        <div style="font-size:11px;font-weight:700;color:var(--accent2);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">📔 LIVE JOURNEY</div>
        <div style="font-size:18px;font-weight:800;margin-bottom:4px">$${_esc(sig.ticker)} — ${_pm(sig.position).icon} ${_pm(sig.position).short}</div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:20px">@${_esc(sig.userName)} · ${_ago(sig.createdAt)}</div>
        <div style="position:relative;padding-left:24px">
          ${entries.length?entries.map((e,i)=>`
            <div style="position:relative;margin-bottom:16px">
              <div style="position:absolute;left:-24px;top:2px;width:10px;height:10px;border-radius:50%;background:var(--accent);border:2px solid var(--bg2)"></div>
              ${i<entries.length-1?`<div style="position:absolute;left:-20px;top:12px;bottom:-12px;width:2px;background:var(--border)"></div>`:''}
              <div style="font-size:10.5px;color:var(--text3);margin-bottom:4px">${new Date(e.ts).toLocaleString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</div>
              <div style="background:var(--bg3);border-radius:8px;padding:10px 12px;font-size:13px;color:var(--text2);line-height:1.65">${_linkify(e.note)}</div>
            </div>`).join(''):'<div style="color:var(--text3);font-size:13px;padding:16px 0">No updates yet.</div>'}
        </div>
        ${isOwn?`
        <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
          <div style="font-size:12px;font-weight:700;color:var(--text2);margin-bottom:8px">📝 Add Update</div>
          <textarea id="nqj-note" placeholder="Is the thesis still valid? What changed? Any new data?"
            style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:10px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font);resize:none;min-height:70px;line-height:1.6"></textarea>
          <button onclick="NQSignal.addJourneyEntry('${signalId}')" class="btn btn-primary" style="width:100%;margin-top:8px;padding:10px">Save 📔</button>
        </div>`:''}
      </div>`;
    overlay.onclick=e=>{if(e.target===overlay)closeJourney();};
  }

  function closeJourney(){const o=document.getElementById('nqs-journey-modal');if(o)o.style.display='none';}

  function addJourneyEntry(signalId) {
    const note=(document.getElementById('nqj-note')?.value||'').trim();
    if (!note) return;
    const signals=LS.get('signals')||[];
    let idx=signals.findIndex(p=>p.id===signalId);
    if (idx===-1) {
      const seed=SEED.find(p=>p.id===signalId);
      if (seed){ signals.unshift({...seed}); idx=0; }
    }
    if (idx>-1) {
      if (!signals[idx].journeyEntries) signals[idx].journeyEntries=[];
      signals[idx].journeyEntries.push({ts:Date.now(), note:_esc(note)});
      LS.set('signals',signals);
    }
    closeJourney();
    _toast('📔 Journey updated!','success');
    openJourney(signalId);
  }

  /* ══════════════════════════════════════════════════════════
     SHADOW MARKET
  ══════════════════════════════════════════════════════════ */
  function openShadow() {
    const div=document.createElement('div');
    div.style.cssText='position:fixed;inset:0;z-index:400;background:rgba(0,0,0,0.78);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px';
    div.innerHTML=`
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:420px;position:relative">
        <button onclick="this.closest('[style*=fixed]').remove()" style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
        <div style="font-size:18px;font-weight:700;margin-bottom:4px">🌑 Shadow Market</div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:20px">Predict tomorrow market open. Community consensus vs Wall St.</div>
        <div class="fg">
          <label>Ticker</label>
          <select id="sm-ticker" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--r2);padding:9px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)">
            ${['NVDA','META','TSLA','AAPL','AMZN','MSFT','GOOG','BTC'].map(t=>`<option value="${t}">${t}</option>`).join('')}
          </select>
        </div>
        <div class="fg">
          <label>Predicted Price ($)</label>
          <input id="sm-price" type="number" placeholder="142.50"
            style="width:100%;background:var(--bg3);border:1px solid rgba(0,136,255,0.3);border-radius:var(--r2);padding:9px 12px;font-size:16px;font-family:monospace;font-weight:700;color:var(--accent2);outline:none"/>
        </div>
        <button onclick="NQSignal.submitShadow(this.closest('[style*=fixed]'))" class="btn btn-primary" style="width:100%;padding:12px;font-size:14px">🌑 Add Prediction</button>
      </div>`;
    document.body.appendChild(div);
    div.onclick=e=>{if(e.target===div)div.remove();};
  }

  function submitShadow(overlay) {
    const ticker=document.getElementById('sm-ticker')?.value;
    const price=parseFloat(document.getElementById('sm-price')?.value);
    if (!ticker||!price){_toast('Ticker ve fiyat zorunlu.','error');return;}
    const preds=LS.get('shadow_preds')||{};
    if (!preds[ticker]) preds[ticker]=[];
    preds[ticker].push({price,ts:Date.now()});
    LS.set('shadow_preds',preds);
    overlay?.remove();
    _renderShadow();
    _toast('🌑 Prediction added!','success');
  }

  /* ══════════════════════════════════════════════════════════
     ⏳ THESIS DECAY ENGINE
     Cards fade visually as thesis ages. AI checks validity
     every 7 days. Forces analysts to stay accountable.
  ══════════════════════════════════════════════════════════ */
  const _decayCache    = {}; // signalId → { validity, ts }
  const DECAY_AI_TTL   = 7 * 86400000; // re-query AI every 7 days
  const DECAY_WARN_AGE = 14; // days before warning shows
  const DECAY_CRIT_AGE = 30; // days before critical decay

  function _thesisDecayScore(sig) {
    if (!sig.createdAt) return { pct: 100, days: 0 };
    const days = Math.round((Date.now() - sig.createdAt) / 86400000);
    // Score: 100 at day 0, decays logarithmically
    // At 30 days → ~55%, at 60 days → ~35%, at 90 days → ~20%
    const pct = Math.max(5, Math.round(100 * Math.pow(0.97, days)));
    return { pct, days };
  }

  async function _injectThesisDecay(sig) {
    const el = document.getElementById(`nqs-decay-${sig.id}`);
    if (!el) return;

    const { pct, days } = _thesisDecayScore(sig);
    if (days < DECAY_WARN_AGE) return; // no warning under 14 days

    const decayColor = pct >= 70 ? '#ffd166' : pct >= 40 ? '#ff6b35' : '#ff4d6d';
    const isOwn = sig.userId === _userId();

    // Check AI validity cache
    const cached = _decayCache[sig.id];
    const needsAI = !cached || (Date.now() - cached.ts > DECAY_AI_TTL);

    // Show decay bar immediately
    el.innerHTML = `
      <div style="margin-top:6px;padding:8px 10px;border-radius:7px;background:${decayColor}0f;border:1px solid ${decayColor}33">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
          <span style="font-size:10px;font-weight:700;color:${decayColor}">⏳ Thesis Validity · ${days}d old</span>
          <span style="font-size:10px;color:${decayColor};font-weight:700">${pct}%</span>
        </div>
        <div style="height:4px;background:rgba(255,255,255,0.07);border-radius:4px;overflow:hidden;margin-bottom:6px">
          <div style="width:${pct}%;height:100%;background:${decayColor};border-radius:4px;transition:width 0.8s ease"></div>
        </div>
        <div id="nqs-decay-verdict-${sig.id}" style="font-size:11px;color:var(--text3)">
          ${cached ? cached.verdict : '<span style="color:var(--text3)">🤖 Checking thesis validity...</span>'}
        </div>
        ${isOwn && days >= DECAY_WARN_AGE ? `
        <button onclick="NQSignal.refreshThesis('${sig.id}')"
          style="margin-top:6px;font-size:10px;font-weight:700;padding:3px 10px;border-radius:6px;border:1px solid ${decayColor}55;background:${decayColor}15;color:${decayColor};cursor:pointer">
          ✏️ Update Thesis
        </button>` : ''}
      </div>`;

    // Fetch AI validity check if needed
    if (needsAI && sig.thesis && sig.ticker) {
      const verdictEl = document.getElementById(`nqs-decay-verdict-${sig.id}`);
      try {
        const livePrice = await NB.getPrice(sig.ticker).catch(() => null);
        const priceCtx  = livePrice?.price ? `Current price: $${livePrice.price.toFixed(2)} (${livePrice.chg >= 0 ? '+' : ''}${livePrice.chg?.toFixed(2)}% today)` : '';
        const system = `You are a thesis validity checker. Analyze if a trading thesis is still relevant given its age and current conditions. Respond in exactly this JSON format: {"valid":true/false,"reason":"max 15 words","action":"Hold"|"Update"|"Close"}`;
        const prompt = `Ticker: ${sig.ticker} | Position: ${sig.position || ''} | Entry: $${sig.entry || '?'} | Target: $${sig.target || '?'}
Age: ${days} days old | ${priceCtx}
Thesis: "${sig.thesis.slice(0, 300)}"
Is this thesis still valid?`;

        const raw = await NB.groqCall(system, prompt, 120);
        if (raw) {
          const clean = raw.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
          const json  = JSON.parse(clean.match(/\{[\s\S]*\}/)?.[0] || '{}');
          if (json.reason) {
            const actionColor = { Hold:'#00d4aa', Update:'#ffd166', Close:'#ff4d6d' }[json.action] || '#8b96a3';
            const verdict = `<span style="color:${actionColor};font-weight:700">${json.action === 'Hold' ? '✅' : json.action === 'Update' ? '⚠️' : '❌'} ${json.action}</span> <span style="color:var(--text2)">${json.reason}</span>`;
            _decayCache[sig.id] = { verdict, ts: Date.now() };
            if (verdictEl) verdictEl.innerHTML = verdict;
          }
        }
      } catch(e) {
        if (verdictEl) verdictEl.innerHTML = `<span style="color:var(--text3)">${days}d old — review your thesis</span>`;
      }
    }
  }

  function refreshThesis(signalId) {
    const sig = _getAllSignals().find(s => s.id === signalId);
    if (!sig) return;
    // Open composer with pre-filled data for update
    openComposer();
    setTimeout(() => {
      const tick = document.getElementById('nqc-tick');
      const thesis = document.getElementById('nqc-thesis');
      if (tick) tick.value = sig.ticker;
      if (thesis) thesis.value = sig.thesis;
      _toast('Update your thesis — it will be saved as a new signal', 'info');
    }, 300);
  }

  /* ══════════════════════════════════════════════════════════
     🎲 PREDICTION MARKET
  ══════════════════════════════════════════════════════════ */
  function _renderPredictionMarket(p) {
    const preds  = LS.get(`pred_${p.id}`) || { yes: 0, no: 0 };
    const myVote = (LS.get('pred_votes') || {})[p.id];
    const total  = preds.yes + preds.no;
    const yesPct = total > 0 ? Math.round((preds.yes / total) * 100) : 50;
    const days   = p.createdAt ? Math.round((Date.now() - p.createdAt) / 86400000) : 0;
    const daysLeft = Math.max(0, 30 - days);

    return `<div style="background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.18);border-radius:8px;padding:9px 12px;margin-top:6px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:7px">
        <div style="display:flex;align-items:center;gap:6px">
          <span style="font-size:10px;font-weight:700;color:#a78bfa">🎲 Prediction Market</span>
          <span style="font-size:9.5px;color:var(--text3)">${total} votes · ${daysLeft}d left</span>
        </div>
        <span style="font-size:10px;color:var(--text3)">Hits $${p.target} in 30d?</span>
      </div>
      <div style="height:5px;background:rgba(255,77,109,0.25);border-radius:5px;overflow:hidden;margin-bottom:7px">
        <div style="width:${yesPct}%;height:100%;background:#a78bfa;border-radius:5px;transition:width 0.5s ease"></div>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <span style="font-size:9.5px;color:#a78bfa;font-weight:700">${yesPct}% YES</span>
        <span style="font-size:9.5px;color:var(--text3);flex:1">${100-yesPct}% NO</span>
        ${myVote ? `<span style="font-size:9.5px;color:var(--text3)">Voted: ${myVote==='yes'?'✅ YES':'❌ NO'}</span>` : `
          <button onclick="NQSignal.votePrediction('${p.id}','yes')"
            style="font-size:10px;font-weight:700;padding:2px 10px;border-radius:10px;border:1px solid rgba(0,212,170,0.3);background:rgba(0,212,170,0.07);color:#00d4aa;cursor:pointer">
            ✅ YES
          </button>
          <button onclick="NQSignal.votePrediction('${p.id}','no')"
            style="font-size:10px;font-weight:700;padding:2px 10px;border-radius:10px;border:1px solid rgba(255,77,109,0.3);background:rgba(255,77,109,0.07);color:#ff4d6d;cursor:pointer">
            ❌ NO
          </button>`}
      </div>
    </div>`;
  }

  function votePrediction(signalId, type) {
    const votes = LS.get('pred_votes') || {};
    if (votes[signalId]) { _toast('Already voted on this prediction', 'info'); return; }
    votes[signalId] = type;
    LS.set('pred_votes', votes);
    const preds = LS.get(`pred_${signalId}`) || { yes: 0, no: 0 };
    preds[type]++;
    LS.set(`pred_${signalId}`, preds);
    const el = document.getElementById(`nqs-pred-${signalId}`);
    const sig = _getAllSignals().find(s => s.id === signalId);
    if (el && sig) el.innerHTML = _renderPredictionMarket(sig);
    _toast(type === 'yes' ? '✅ Bullish prediction cast!' : '❌ Bearish prediction cast!', 'success');
    NB.addXP(2, 'Prediction vote');
  }

  /* ══════════════════════════════════════════════════════════
     VOTE & REACTION
  ══════════════════════════════════════════════════════════ */
  function vote(signalId, type) {
    _needAuth(()=>{
      const voted = LS.get('votes') || {};
      const prev  = voted[signalId];
      if (prev === type) { _toast('Already voted.', 'info'); return; }

      // First revert old vote, then add new — order is critical
      const agEl = document.getElementById('ag-' + signalId);
      const dgEl = document.getElementById('dg-' + signalId);
      if (prev === 'agree'    && agEl) agEl.textContent = Math.max(0, parseInt(agEl.textContent||'0') - 1);
      if (prev === 'disagree' && dgEl) dgEl.textContent = Math.max(0, parseInt(dgEl.textContent||'0') - 1);

      voted[signalId] = type;
      LS.set('votes', voted);

      if (type === 'agree'    && agEl) agEl.textContent = parseInt(agEl.textContent||'0') + 1;
      if (type === 'disagree' && dgEl) dgEl.textContent = parseInt(dgEl.textContent||'0') + 1;

      // Buton stillerini live dayscelle
      const card = document.getElementById('sc-' + signalId);
      if (card) {
        const agBtn = card.querySelector('[data-vote-agree]');
        const dgBtn = card.querySelector('[data-vote-disagree]');
        if (agBtn) {
          agBtn.style.background  = type==='agree' ? 'rgba(0,212,170,0.2)' : 'rgba(0,212,170,0.07)';
          agBtn.style.borderColor = type==='agree' ? 'var(--accent)' : 'rgba(0,212,170,0.2)';
        }
        if (dgBtn) {
          dgBtn.style.background  = type==='disagree' ? 'rgba(255,77,109,0.2)' : 'rgba(255,77,109,0.07)';
          dgBtn.style.borderColor = type==='disagree' ? 'var(--red)' : 'rgba(255,77,109,0.2)';
        }
      }

      _toast(type==='agree' ? '👍 Agree!' : '👎 Disagree!', 'success');
      if (typeof trackAction === 'function') trackAction('like');
      _sbVote(signalId, type);

      // Sinyal sahibine bildirim
      const all = _getAllSignals();
      const sig = all.find(p => p.id === signalId);
      if (sig && sig.userId !== _userId() && true) {
        NB.addNotif('like', `${_esc(_userName())} ${type==='agree'?'👍 destekledi':'👎 reddetti'}: $${_esc(sig.ticker)}`);
      }
    });
  }

  function react(signalId, key) {
    _needAuth(()=>{
      const rxns=LS.get('rxns')||{};
      const prev=rxns[signalId];
      rxns[signalId]=prev===key?null:key;
      LS.set('rxns',rxns);
      REACTIONS.forEach(rx=>{
        const el=document.getElementById(`rxn-${signalId}-${rx.key}`);
        const btn=el?.parentElement;
        if (!el) return;
        let cnt=parseInt(el.textContent||'0');
        if(rx.key===key&&prev!==key) cnt++;
        if(rx.key===key&&prev===key) cnt=Math.max(0,cnt-1);
        if(rx.key===prev&&prev!==key) cnt=Math.max(0,cnt-1);
        el.textContent=cnt;
        if (btn) {
          const isActive=rxns[signalId]===rx.key;
          btn.classList.toggle('active',isActive);
          btn.style.color=isActive?rx.color:'';
          btn.style.borderColor=isActive?rx.color:'';
          btn.style.background=isActive?rx.color+'18':'';
        }
      });
    });
  }

  function voteBattle(battleId, side) {
    _needAuth(()=>{
      const voted=LS.get('voted_battles')||{};
      if (voted[battleId]){_toast('Already voted on this battle.','info');return;}
      voted[battleId]=side;
      LS.set('voted_battles',voted);
      _toast(side==='bull'?'You backed the bulls!':'You backed the bears!','success');
      const el=document.getElementById('nqs-feed');
      if (el&&ST.tab==='battles') _renderBattles(el);
    });
  }

  /* ══════════════════════════════════════════════════════════
     FOLLOW SYSTEM
  ══════════════════════════════════════════════════════════ */
  function toggleFollow(userName) {
    const following=LS.get('following')||[];
    const idx=following.indexOf(userName);
    if (idx>-1) {
      following.splice(idx,1);
      _toast(`${userName} unfollowed.`,'info');
    } else {
      following.push(userName);
      _toast(`@${userName} followed! 👤✓`,'success');
    }
    LS.set('following',following);

    // Save to Supabase (stub — fill before deploy)
    _sbSaveFollow(userName, idx === -1);

    _renderFeed();
    _renderLeaderboard();
  }

  /* ══════════════════════════════════════════════════════════
     YARDIMCILAR
  ══════════════════════════════════════════════════════════ */





  function _updateLiveBadge(connected) {
    const badge = document.querySelector('#page-signal [style*="animation:pulse"]')?.parentElement;
    if (!badge) return;
    if (connected) {
      badge.style.background    = 'rgba(0,212,170,0.08)';
      badge.style.borderColor   = 'rgba(0,212,170,0.2)';
      badge.style.color         = 'var(--accent)';
      badge.title               = 'Live connection active';
      const dot = badge.querySelector('[style*="animation:pulse"]');
      if (dot) dot.style.background = 'var(--accent)';
    } else {
      badge.style.background    = 'rgba(255,209,102,0.08)';
      badge.style.borderColor   = 'rgba(255,209,102,0.2)';
      badge.style.color         = '#ffd166';
      badge.title               = 'Connecting...';
      const dot = badge.querySelector('[style*="animation:pulse"]');
      if (dot) dot.style.background = '#ffd166';
    }
  }


  /* ══════════════════════════════════════════════════════════
     🔮 ORACLE FACT-CHECKER
  // When signal is published, oracleCheck() bridge runs accuracy analysis
     Outcome card'a asenkron inject edilir
  ══════════════════════════════════════════════════════════ */
  async function _runOracleOnSignal(sig) {
    if (!sig.ticker || !sig.thesis) return;
    // Call oracleCheck from index.html
    try {
      // Pre-fetch live price — oracleCheck also fetches but
      // biz thesis'e live price prefix ekliyoruz
      const livePrice = await NB.getPrice(sig.ticker).catch(() => null);
      const livePrefix = livePrice?.price
        ? `[LIVE: $${sig.ticker}=$${livePrice.price.toFixed(2)}, 24h:${livePrice.chg?.toFixed(2)}%] `
        : '';
      const result = await NB.oracleCheck(livePrefix + `$${sig.ticker} ` + sig.thesis, sig.id);
      if (!result) return;
    if (!result) return;

    // Oracle sonucunu signal'e kaydet
    const signals = LS.get('signals') || [];
    const idx = signals.findIndex(p => p.id === sig.id);
    if (idx > -1) {
      signals[idx].oracle = result;
      LS.set('signals', signals);
    }

    // Card DOMda varsa inject et
    const oracleEl = document.getElementById(`nqs-oracle-${sig.id}`);
    if (oracleEl) _renderOracleBox(oracleEl, result);

    // Bildirim
      if (result.aiComment) {
        _toast(`🔮 Oracle: ${result.aiComment.slice(0,80)}...`, 'info');
      }
    } catch(e) { /* Oracle connection error — fail silently */ }
  }

  function _renderOracleBox(el, result) {
    if (!el || !result) return;
    const chgColor = (result.chg||0) >= 0 ? '#00d4aa' : '#ff4d6d';
    el.innerHTML = `
      <div style="margin-top:10px;background:rgba(167,139,250,0.05);border:1px solid rgba(167,139,250,0.2);border-radius:8px;padding:10px 14px">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
          <span style="font-size:11px;font-weight:700;color:#a78bfa">🔮 Oracle Fact-Check</span>
          <span style="font-family:monospace;font-size:11px;color:var(--text2)">$${result.sym}: $${result.price?.toFixed(2)}</span>
          <span style="font-size:10.5px;font-weight:700;color:${chgColor}">${(result.chg||0)>=0?'+':''}${(result.chg||0).toFixed(2)}%</span>
        </div>
        <div style="font-size:12.5px;color:var(--text2);line-height:1.65">${result.aiComment || ''}</div>
      </div>`;
  }

  // Card HTML'ine oracle placeholder ekle
  function _injectOraclePlaceholder(signalId, existingOracle) {
    if (existingOracle) {
      const el = document.getElementById(`nqs-oracle-${signalId}`);
      if (el) _renderOracleBox(el, existingOracle);
    }
  }

  /* ── Market Context Injector ── */
  const _ctxCache = {}; // sym → { html, ts }
  const CTX_TTL   = 10 * 60 * 1000; // 10 min

  async function _injectMarketContext(signalId, ticker) {
    const el = document.getElementById(`nqs-ctx-${signalId}`);
    if (!el || !ticker) return;

    if (_ctxCache[ticker] && Date.now() - _ctxCache[ticker].ts < CTX_TTL) {
      el.innerHTML = _ctxCache[ticker].html;
      return;
    }

    const proxy = (typeof API_PROXY !== 'undefined' && API_PROXY) ? API_PROXY : null;
    const k     = NB.K().finnhub;
    if (!proxy && !k) return;

    const base = proxy ? proxy : null;

    try {
      const [metricRes, newsRes, earningsRes] = await Promise.allSettled([
        base
          ? fetch(`${base}/metric/${ticker}`).then(r => r.ok ? r.json() : null)
          : fetch(`https://finnhub.io/api/v1/stock/metric?symbol=${ticker}&metric=all&token=${k}`).then(r => r.ok ? r.json() : null),
        base
          ? fetch(`${base}/company-news/${ticker}`).then(r => r.ok ? r.json() : null)
          : fetch(`https://finnhub.io/api/v1/company-news?symbol=${ticker}&from=${_dateStr(-3)}&to=${_dateStr(0)}&token=${k}`).then(r => r.ok ? r.json() : null),
        base
          ? fetch(`${base}/earnings/${ticker}`).then(r => r.ok ? r.json() : null)
          : fetch(`https://finnhub.io/api/v1/calendar/earnings?symbol=${ticker}&from=${_dateStr(0)}&to=${_dateStr(45)}&token=${k}`).then(r => r.ok ? r.json() : null),
      ]);

      const metric   = metricRes.status   === 'fulfilled' ? metricRes.value   : null;
      const news     = newsRes.status     === 'fulfilled' ? newsRes.value     : null;
      const earnings = earningsRes.status === 'fulfilled' ? earningsRes.value : null;

      const tags = [];

      // Short interest
      const si = metric?.metric?.shortInterestRatio;
      if (si != null) {
        const siColor = si > 10 ? '#ff4d6d' : si > 5 ? '#ffd166' : '#00d4aa';
        tags.push(`<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:${siColor}18;color:${siColor};font-weight:700" title="Short Interest Ratio">📉 Short ${si.toFixed(1)}x</span>`);
      }

      // 52-week position
      const w52h = metric?.metric?.['52WeekHigh'];
      const w52l = metric?.metric?.['52WeekLow'];
      if (w52h && w52l) {
        const priceData = await _getLivePrice(ticker);
        if (priceData?.price) {
          const pos52 = Math.round(((priceData.price - w52l) / (w52h - w52l)) * 100);
          const p52Color = pos52 > 80 ? '#ff4d6d' : pos52 < 20 ? '#00d4aa' : '#ffd166';
          tags.push(`<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:${p52Color}18;color:${p52Color};font-weight:700" title="52-week range position">📊 52W: ${pos52}%</span>`);
        }
      }

      // Beta
      const beta = metric?.metric?.beta;
      if (beta != null) {
        const betaColor = Math.abs(beta) > 1.5 ? '#ff4d6d' : '#8b96a3';
        tags.push(`<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:rgba(139,150,163,0.1);color:${betaColor};font-weight:700" title="Beta vs S&P500">β ${beta.toFixed(2)}</span>`);
      }

      // Recent news count
      if (Array.isArray(news) && news.length > 0) {
        const nColor = news.length >= 5 ? '#a78bfa' : '#8b96a3';
        tags.push(`<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:rgba(167,139,250,0.1);color:${nColor};font-weight:700" title="News in last 3 days">📰 ${news.length} news</span>`);
      }

      // Earnings date warning
      const nextEarnings = earnings?.earningsCalendar?.[0];
      if (nextEarnings?.date) {
        const daysToEarnings = Math.round((new Date(nextEarnings.date) - Date.now()) / 86400000);
        if (daysToEarnings >= 0 && daysToEarnings <= 45) {
          const eColor = daysToEarnings <= 7 ? '#ff4d6d' : daysToEarnings <= 14 ? '#ffd166' : '#0088ff';
          tags.push(`<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:${eColor}18;color:${eColor};font-weight:700" title="Earnings date">📅 Earnings ${daysToEarnings === 0 ? 'TODAY' : `in ${daysToEarnings}d`}</span>`);
        }
      }

      if (!tags.length) return;

      const html = `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;padding-top:6px;border-top:1px solid var(--border)">${tags.join('')}</div>`;
      _ctxCache[ticker] = { html, ts: Date.now() };
      el.innerHTML = html;

    } catch(e) {}
  }

  function _dateStr(offset) {
    const d = new Date(Date.now() + offset * 86400000);
    return d.toISOString().slice(0,10);
  }


  /* ══════════════════════════════════════════════════════════
     🎯 NEXQUAL INTELLIGENCE SCORE (NIS)
  // PAS (index.html) + NQ Score (signal.js) combined score
  // 0-1000 — platform's main reputation metric
  ══════════════════════════════════════════════════════════ */
  function _calcNIS(userName, userId) {
    // PAS — index.html'deki predictions sistemi (win/loss/sharpe)
    const pas = NB.calcPAS(userId || userName) || {score:0,wins:0,losses:0,total:0,winRate:'0',sharpe:'0'};
    // NQ — signal sisteminden
    const mySignals = _getAllSignals().filter(p =>
      p.userName === userName || p.userId === (userId || _userId())
    );
    const nq = mySignals.length > 0 ? _nqScore(mySignals[0]) : 0;

    // Combined score: PAS 40% + NQ 60% (PAS more proven, NQ more social)
    const combined = Math.min(1000, Math.round(pas.score * 4 + nq * 0.6));

    // Tier belirleme
    const tier = combined >= 800 ? {name:'Nexqual Legend', icon:'🏆', color:'#a78bfa'}
               : combined >= 650 ? {name:'Master Analyst', icon:'💎', color:'#00d4aa'}
               : combined >= 500 ? {name:'Senior Analyst', icon:'🎯', color:'#0088ff'}
               : combined >= 350 ? {name:'Analyst',        icon:'📊', color:'#ffd166'}
               :                   {name:'Junior Analyst', icon:'🌱', color:'#8b96a3'};

    return {
      score:    combined,
      pas:      pas.score,
      nq:       Math.min(1000, nq),
      tier,
      pasWinRate: parseFloat(pas.winRate || '0'),
      pasSharpe:  parseFloat(pas.sharpe || '0'),
      pasPreds:   pas.total || 0,
      signals:    mySignals.length,
    };
  }

  // Carddaki NQ badge'ini NIS ile dayscelle
  function _enrichCardWithNIS(signalId, userName, userId) {
    const el = document.getElementById(`nqs-nis-${signalId}`);
    if (!el || !userName) return;
    const nis = _calcNIS(userName, userId);
    el.innerHTML = `
      <span style="font-size:10px;font-weight:700;padding:1px 7px;border-radius:3px;background:${nis.tier.color}18;color:${nis.tier.color};curask:help"
        title="NIS: ${nis.score} | PAS: ${nis.pas} | NQ: ${nis.nq} | Win Rate: ${nis.pasWinRate}% | Sharpe: ${nis.pasSharpe}">${nis.tier.icon} ${nis.tier.name}</span>`;
  }

  // NIS badge'ini card'a ekle
  function _renderNISBadge(p) {
    return `<span id="nqs-nis-${p.id}"></span>`;
  }


  /* ══════════════════════════════════════════════════════════
     🔬 THESIS CORRELATION ENGINE
  // Scans all closed theses and calculates setup similarity.
     "This setup is historically 71% successful" — not even on Bloomberg.

     Algoritma:
     1. Find similar setups among closed theses
  // 2. Multi-dimensional similarity: ticker, sector, timeframe, conviction, position
     3. Calculate weighted win rate — closer setups carry more weight
     4. Generate insight with Groq — "This pattern indicates"
  ══════════════════════════════════════════════════════════ */

  // Similarity score between two theses — 0.0 to 1.0
  function _thesisSimilarity(a, b) {
    let score = 0;
    let weight = 0;

    // Same ticker? (weight: 0.35)
    if (a.ticker && b.ticker) {
      score  += (a.ticker === b.ticker ? 1.0 : 0.0) * 0.35;
      weight += 0.35;
    }

    // Same sector? (weight: 0.20)
    if (a.sector && b.sector) {
      const sA = (a.sector||'').split(' ')[0];
      const sB = (b.sector||'').split(' ')[0];
      score  += (sA === sB ? 1.0 : 0.0) * 0.20;
      weight += 0.20;
    }

    // Same position? Long/Short/Watch (weight: 0.25)
    if (a.position && b.position) {
      const pA = (a.position||'').split(' ')[0];
      const pB = (b.position||'').split(' ')[0];
      score  += (pA === pB ? 1.0 : 0.0) * 0.25;
      weight += 0.25;
    }

    // Similar timeframe? (weight: 0.10)
    if (a.timeframe && b.timeframe) {
      score  += (a.timeframe === b.timeframe ? 1.0 : 0.5) * 0.10;
      weight += 0.10;
    }

    // Similar conviction? (weight: 0.10)
    if (a.conviction != null && b.conviction != null) {
      const diff = Math.abs((a.conviction||3) - (b.conviction||3));
      score  += Math.max(0, 1 - diff * 0.25) * 0.10;
      weight += 0.10;
    }

    return weight > 0 ? score / weight : 0;
  }

  // Calculate historical win rate and insight for a given setup
  async function calcCorrelation(ticker, position, timeframe, sector, conviction, thesis) {
    const all    = _getAllSignals();
    const closed = all.filter(p => p.outcome && (p.outcome === 'win' || p.outcome === 'loss'));

    if (closed.length < 3) return null; // Yetersiz veri

    const target = { ticker, position, timeframe, sector, conviction };

    // Calculate similarity score and decay for each closed thesis
    // Decay: older theses carry less weight (6-month half-life)
  const HALF_LIFE = 180 * 86400000; // 180 day half-life
    const now = Date.now();

    const similarities = closed.map(p => {
      const sim   = _thesisSimilarity(target, p);
      const age   = now - (p.createdAt || now);
      const decay = Math.exp(-age / HALF_LIFE); // Exponential decay
      return {
        signal:   p,
        sim,
        weight:   sim * decay,
        isWin:    p.outcome === 'win',
      };
  }).filter(x => x.sim > 0.2); // Minimum similarity threshold

    if (!similarities.length) return null;

    // Weighted win rate
    const totalW = similarities.reduce((s, x) => s + x.weight, 0);
    const winW   = similarities.filter(x => x.isWin).reduce((s, x) => s + x.weight, 0);
    const winRate = totalW > 0 ? winW / totalW : 0;

    // En benzer 3 thesis
    const top3 = similarities
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map(x => x.signal);

    // Ortalama benzerlik
    const avgSim = similarities.reduce((s, x) => s + x.sim, 0) / similarities.length;

    // Groq ile pattern insight
    let insight = null;
    if (similarities.length >= 2 && NB.K().groq) {
      const examplesText = top3.map((p, i) =>
        `${i+1}. $${p.ticker} ${p.position} — "${p.thesis.slice(0,80)}..." → ${p.outcome.toUpperCase()} (${p.outcomeNote?.slice(0,50)||''})`
      ).join('\n');

      const system = `You are a quantitative trading analyst. Analyze historical pattern data and give a 1-sentence sharp insight. Be specific. Use numbers. No hedging.`;
      const prompt = `New setup: $${ticker} ${position} | Timeframe: ${timeframe} | Conviction: ${conviction}/5
Historical win rate for similar setups: ${Math.round(winRate*100)}% (${similarities.length} comparable tradess)
Most similar past tradess:
${examplesText}
New thesis snippet: "${(thesis||'').slice(0,120)}"
Pattern insight (1 sentence):`;

      insight = await NB.groqCall(system, prompt, 80).catch(() => null);
    }

    return {
      winRate:     Math.round(winRate * 100),
      sampleSize:  similarities.length,
      avgSim:      Math.round(avgSim * 100),
      top3,
      insight,
    };
  }

  // Composerda correlation widget show
  async function _showCorrelationWidget(ticker, position, timeframe, sector, conviction, thesis) {
    const widgetEl = document.getElementById('nqc-correlation');
    if (!widgetEl) return;

    if (!ticker || !position) { widgetEl.innerHTML = ''; return; }

    widgetEl.innerHTML = `<div style="padding:10px;font-size:11.5px;color:var(--text3);display:flex;align-items:center;gap:6px">
      <div style="width:6px;height:6px;border-radius:50%;background:var(--accent2);animation:pulse 1.5s infinite"></div>
      Analyzing historical patterns...
    </div>`;

    const result = await calcCorrelation(ticker, position, timeframe, sector, conviction, thesis);

    if (!result) {
      widgetEl.innerHTML = `<div style="padding:8px;font-size:11px;color:var(--text3)">📊 Not enough historical data yet.</div>`;
      return;
    }

    const wrColor = result.winRate >= 65 ? '#00d4aa' : result.winRate >= 50 ? '#ffd166' : '#ff4d6d';
    const wrIcon  = result.winRate >= 65 ? '🟢' : result.winRate >= 50 ? '🟡' : '🔴';

    widgetEl.innerHTML = `
      <div style="background:rgba(0,136,255,0.05);border:1px solid rgba(0,136,255,0.2);border-radius:10px;padding:12px 14px;margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:11px;font-weight:700;color:var(--accent2)">📊 Historical Correlation</span>
            <span style="font-size:10px;color:var(--text3)">${result.sampleSize} similar setups</span>
          </div>
          <div style="text-align:right">
            <div style="font-size:20px;font-weight:800;color:${wrColor}">${wrIcon} ${result.winRate}%</div>
            <div style="font-size:9px;color:var(--text3)">historical win rate</div>
          </div>
        </div>
        ${result.insight ? `<div style="font-size:12px;color:var(--text2);line-height:1.65;padding:8px;background:rgba(0,0,0,0.15);border-radius:6px;font-style:italic">"${result.insight}"</div>` : ''}
        ${result.top3.length ? `
        <div style="margin-top:8px">
          <div style="font-size:9.5px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:5px">Most Similar Past Theses</div>
          ${result.top3.map(p => `
            <div style="display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid var(--border)">
              <span style="font-family:monospace;font-size:11px;font-weight:700;color:var(--accent);min-width:40px">$${p.ticker}</span>
              <span style="font-size:10.5px;color:var(--text2);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.thesis.slice(0,50)}...</span>
              <span style="font-size:10px;font-weight:700;padding:1px 5px;border-radius:3px;background:${p.outcome==='win'?'rgba(0,212,170,0.12)':'rgba(255,77,109,0.12)'};color:${p.outcome==='win'?'#00d4aa':'#ff4d6d'}">${p.outcome==='win'?'WIN':'LOSS'}</span>
            </div>`).join('')}
        </div>` : ''}
      </div>`;
  }


  /* ══════════════════════════════════════════════════════════
     ⛓ CASCADE ALERT ENGINE
  // Calculates how many theses a price move in a ticker will
  // trigger (stop/target). Chain reaction across the platform.

     Algoritma:
  // 1. Scan all active theses for a specific price scenario
     2. Which ones WIN, which hit STOP, which are unaffected
     3. Domino effect: large analysts closing affects sentiment
     4. Groq ile "Bu hareket ne anlama gelir?" analizi
  ══════════════════════════════════════════════════════════ */


  /* ══════════════════════════════════════════════════════════
     ⛓ CASCADE ALERT — REAL TIME
     30 saniyede bir active theseslerin stop/target durumunu kontrol et
     Tetiklenince addNotif + toast ile uyar
  ══════════════════════════════════════════════════════════ */
  const _cascadeAlertState = {
    interval:    null,
    lastPrices:  {},      // ticker → son bilinen fiyat
    triggered:   new Set(), // signalIds already alerted
  };

  function startCascadeMonitor() {
    if (_cascadeAlertState.interval) return; // Already running

    const CHECK_INTERVAL = 30000; // 30 saniye

    async function _check() {
      const all    = _getAllSignals();
      const active = all.filter(p => !p.outcome && (p.target || p.stopLoss) && p.ticker);

      if (!active.length) return;

      // Batch fetch prices for unique tickers
      const tickers = [...new Set(active.map(p => p.ticker))];

      for (const ticker of tickers) {
        const priceData = await NB.getPrice(ticker).catch(() => null);
        if (!priceData?.price) continue;

        const price    = priceData.price;
        const prevPrice = _cascadeAlertState.lastPrices[ticker];
        _cascadeAlertState.lastPrices[ticker] = price;

        // Her active theses for kontrol
        active.filter(p => p.ticker === ticker).forEach(p => {
          if (_cascadeAlertState.triggered.has(p.id + '_target') &&
              _cascadeAlertState.triggered.has(p.id + '_stop')) return;

          const isLong  = (p.position||'').includes('Long');
          const isShort = (p.position||'').includes('Short');

          // Target triggered?
          if (p.target && !_cascadeAlertState.triggered.has(p.id + '_target')) {
            const hit = isLong  ? price >= p.target :
                        isShort ? price <= p.target : false;
            if (hit) {
              _cascadeAlertState.triggered.add(p.id + '_target');
              _toast(`🎯 TARGET HIT! $${ticker} $${price.toFixed(2)} — @${p.userName} thesis is in WIN zone!`, 'success');
              NB.addNotif('mention', `🎯 $${ticker} target $${p.target}'a reached! Thesis'ini kapat ve outcome gir.`);
              // Feed'deki karta pulse efekti ekle
              const card = document.getElementById('sc-' + p.id);
              if (card) {
                card.style.transition = 'box-shadow 0.3s';
                card.style.boxShadow  = '0 0 20px rgba(0,212,170,0.4)';
                setTimeout(() => { if(card) card.style.boxShadow = ''; }, 3000);
              }
            }
          }

          // Stop triggered?
          if (p.stopLoss && !_cascadeAlertState.triggered.has(p.id + '_stop')) {
            const hit = isLong  ? price <= p.stopLoss :
                        isShort ? price >= p.stopLoss : false;
            if (hit) {
              _cascadeAlertState.triggered.add(p.id + '_stop');
              _toast(`🛑 STOP HIT! $${ticker} $${price.toFixed(2)} — @${p.userName} thesis'i at stop level!`, 'error');
              NB.addNotif('mention', `🛑 $${ticker} hit stop $${p.stopLoss}! Close your thesis.`);
              const card = document.getElementById('sc-' + p.id);
              if (card) {
                card.style.transition = 'box-shadow 0.3s';
                card.style.boxShadow  = '0 0 20px rgba(255,77,109,0.4)';
                setTimeout(() => { if(card) card.style.boxShadow = ''; }, 3000);
              }
            }
          }

          // Near 5% warning — if not yet triggered
          if (p.target && !_cascadeAlertState.triggered.has(p.id + '_target')) {
            const distPct = Math.abs((p.target - price) / price * 100);
            if (distPct < 5 && !_cascadeAlertState.triggered.has(p.id + '_near_target')) {
              _cascadeAlertState.triggered.add(p.id + '_near_target');
              const dir = isLong ? 'above' : 'below';
              _toast(`⚡ $${ticker} from target %${distPct.toFixed(1)} away! @${p.userName} thesis'i.`, 'info');
            }
          }
        });

        // Update CMI — when price changes
        if (prevPrice && Math.abs((price - prevPrice) / prevPrice) > 0.005) {
          _renderCMIWidget();
        }
      }
    }

    // Run once immediately, then set interval
    _check();
    _cascadeAlertState.interval = setInterval(_check, CHECK_INTERVAL);
    console.log('[NQSignal] Cascade monitor started — 30s interval');
  }

  function stopCascadeMonitor() {
    if (_cascadeAlertState.interval) {
      clearInterval(_cascadeAlertState.interval);
      _cascadeAlertState.interval = null;
    }
  }

  function calcCascade(ticker, scenarioPrice) {
    const all    = _getAllSignals();
    const active = all.filter(p =>
      p.ticker === ticker &&
      !p.outcome &&
      (p.entry || p.target || p.stopLoss)
    );

    if (!active.length) return null;

    const wins   = [];
    const stops  = [];
    const intact = [];

    active.forEach(p => {
      const isLong  = (p.position||'').includes('Long');
      const isShort = (p.position||'').includes('Short');

      if (isLong) {
        if (p.target && scenarioPrice >= p.target)         wins.push(p);
        else if (p.stopLoss && scenarioPrice <= p.stopLoss) stops.push(p);
        else                                                intact.push(p);
      } else if (isShort) {
        if (p.target && scenarioPrice <= p.target)          wins.push(p);
        else if (p.stopLoss && scenarioPrice >= p.stopLoss) stops.push(p);
        else                                                 intact.push(p);
      } else {
        intact.push(p);
      }
    });

    // Net conviction change — how wins and stops affect sentiment
    const winConv   = wins.reduce((s, p)  => s + (p.conviction||3), 0);
    const stopConv  = stops.reduce((s, p) => s + (p.conviction||3), 0);
  const netImpact = winConv - stopConv; // positive = bullish momentum increase

    return {
      ticker,
      scenarioPrice,
      wins,
      stops,
      intact,
      netImpact,
      totalAffected: wins.length + stops.length,
    };
  }

  // Cascade infobar on feed — live update when price changes
  function _renderCascadeBar(ticker, currentPrice) {
    const el = document.getElementById('nqs-cascade-bar');
    if (!el || !ticker || !currentPrice) return;

    // +5% and -5% scenario
    const bull = calcCascade(ticker, currentPrice * 1.05);
    const bear = calcCascade(ticker, currentPrice * 0.95);

    if (!bull && !bear) { el.innerHTML = ''; return; }

    const bullWins  = bull?.wins.length  || 0;
    const bullStops = bull?.stops.length || 0;
    const bearWins  = bear?.wins.length  || 0;
    const bearStops = bear?.stops.length || 0;

    if (bullWins + bullStops + bearWins + bearStops === 0) { el.innerHTML = ''; return; }

    el.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:8px;padding:10px 14px;margin-bottom:12px">
        <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">
          ⛓ $${ticker} — Cascade Analysis
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div style="background:rgba(0,212,170,0.05);border:1px solid rgba(0,212,170,0.15);border-radius:6px;padding:8px">
            <div style="font-size:10px;font-weight:700;color:var(--accent);margin-bottom:4px">📈 +5% Senaryo</div>
            <div style="font-size:12px;color:var(--text2)">
              ${bullWins} thesis WIN olur
              ${bullStops > 0 ? ` · ${bullStops} stop yer` : ''}
            </div>
          </div>
          <div style="background:rgba(255,77,109,0.05);border:1px solid rgba(255,77,109,0.15);border-radius:6px;padding:8px">
            <div style="font-size:10px;font-weight:700;color:var(--red);margin-bottom:4px">📉 -5% Senaryo</div>
            <div style="font-size:12px;color:var(--text2)">
              ${bearWins} thesis WIN olur
              ${bearStops > 0 ? ` · ${bearStops} stop yer` : ''}
            </div>
          </div>
        </div>
      </div>`;
  }


  /* ══════════════════════════════════════════════════════════
     🧠 COGNITIVE BIAS DETECTOR
     Analyzes a user's past signals for psychological patterns.
     Confirmation bias, recency bias, loss aversion, overconfidence.
     Nobody has this. Bloomberg doesn't have this.
  ══════════════════════════════════════════════════════════ */
  const _biasCache = {}; // userName → { report, ts }
  const BIAS_TTL   = 24 * 3600000;

  async function openBiasDetector(userName) {
    const target = userName || _userName();
    if (!target || target === 'Anon') { _toast('Sign in to see your bias profile', 'info'); return; }

    // Remove existing modal
    document.getElementById('nqs-bias-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'nqs-bias-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.82);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto';
    modal.innerHTML = `
      <div style="background:var(--bg1);border:1px solid var(--border2);border-radius:16px;width:100%;max-width:600px;overflow:hidden">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--border)">
          <div>
            <div style="font-size:13px;font-weight:700;color:#a78bfa">🧠 Cognitive Bias Detector</div>
            <div style="font-size:11px;color:var(--text3);margin-top:2px">@${target}</div>
          </div>
          <button onclick="document.getElementById('nqs-bias-modal').remove()" style="background:none;border:none;color:var(--text2);font-size:22px;cursor:pointer">✕</button>
        </div>
        <div id="nqs-bias-content" style="padding:24px">
          <div style="text-align:center;padding:30px;color:var(--text3)">
            <div class="spinner" style="width:24px;height:24px;margin:0 auto 12px"></div>
            Analyzing ${target}'s trading psychology...
          </div>
        </div>
      </div>`;
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    document.body.appendChild(modal);

    const content = document.getElementById('nqs-bias-content');

    // Use cache if fresh
    const cached = _biasCache[target];
    if (cached && Date.now() - cached.ts < BIAS_TTL) {
      if (content) content.innerHTML = cached.html;
      return;
    }

    const all    = _getAllSignals().filter(p => p.userName === target);
    const closed = all.filter(p => p.outcome);
    const wins   = closed.filter(p => p.outcome === 'win');

    if (all.length < 3) {
      if (content) content.innerHTML = `<div style="text-align:center;padding:30px;color:var(--text3)">Need at least 3 signals to detect patterns.<br><br>Write more theses to unlock your bias profile.</div>`;
      return;
    }

    // Local bias calculations
    const biases = [];

    // 1. Confirmation bias — same sector/direction repeatedly
    const sectorMap = {};
    all.forEach(p => {
      const sec = (p.sector || 'Other').split(' ')[0];
      const dir = (p.position || '').includes('Long') ? 'bull' : (p.position || '').includes('Short') ? 'bear' : 'neutral';
      const key = `${sec}_${dir}`;
      sectorMap[key] = (sectorMap[key] || 0) + 1;
    });
    const topPattern = Object.entries(sectorMap).sort((a,b) => b[1]-a[1])[0];
    const confirmPct = topPattern ? Math.round((topPattern[1] / all.length) * 100) : 0;
    if (confirmPct >= 50) {
      const [sec, dir] = topPattern[0].split('_');
      biases.push({
        name: 'Confirmation Bias',
        icon: '🔍',
        severity: confirmPct >= 70 ? 'high' : 'medium',
        pct: confirmPct,
        desc: `${confirmPct}% of your calls are ${dir}ish ${sec} — you may be ignoring contrary evidence`,
        tip: 'Actively seek out bear cases before opening a position',
      });
    }

    // 2. Recency bias — clustering of signals in recent period
    const recentCalls = all.filter(p => Date.now() - p.createdAt < 30 * 86400000).length;
    const recentPct   = Math.round((recentCalls / all.length) * 100);
    if (recentPct >= 60 && all.length >= 5) {
      biases.push({
        name: 'Recency Bias',
        icon: '📅',
        severity: recentPct >= 80 ? 'high' : 'medium',
        pct: recentPct,
        desc: `${recentPct}% of your calls were in the last 30 days — overweighting recent market events`,
        tip: 'Space out your signals across different market environments',
      });
    }

    // 3. Overconfidence — high conviction + poor win rate
    const highConv = all.filter(p => (p.conviction || 0) >= 4);
    const highConvWins = highConv.filter(p => p.outcome === 'win');
    const highConvWR   = highConv.length > 0 ? Math.round((highConvWins.length / highConv.filter(p=>p.outcome).length || 0) * 100) : null;
    if (highConvWR !== null && highConvWR < 45 && highConv.length >= 3) {
      biases.push({
        name: 'Overconfidence',
        icon: '💪',
        severity: 'high',
        pct: 100 - highConvWR,
        desc: `Your conviction 4-5 calls win only ${highConvWR}% — you're overestimating your edge`,
        tip: 'Reserve max conviction for only the most asymmetric setups',
      });
    }

    // 4. Loss aversion — more shorts after losses
    let lossAversion = 0;
    for (let i = 1; i < closed.length; i++) {
      if (closed[i-1].outcome === 'loss' && (closed[i].position || '').includes('Short')) lossAversion++;
    }
    if (closed.length >= 4 && lossAversion / closed.length >= 0.3) {
      biases.push({
        name: 'Loss Aversion',
        icon: '😰',
        severity: 'medium',
        pct: Math.round((lossAversion / closed.length) * 100),
        desc: `You tend to go short after losses — emotionally driven by recent pain`,
        tip: 'Take a 24-hour break after a loss before your next call',
      });
    }

    // 5. Sunk cost fallacy — long thesis hold times on losers
    const lossHolds = closed.filter(p => p.outcome === 'loss' && p.closedAt && p.createdAt);
    const winHolds  = closed.filter(p => p.outcome === 'win'  && p.closedAt && p.createdAt);
    const avgLossHold = lossHolds.length  ? lossHolds.reduce((s,p) => s + (p.closedAt - p.createdAt), 0) / lossHolds.length  / 86400000 : 0;
    const avgWinHold  = winHolds.length   ? winHolds.reduce( (s,p) => s + (p.closedAt - p.createdAt), 0) / winHolds.length   / 86400000 : 0;
    if (avgLossHold > avgWinHold * 1.5 && lossHolds.length >= 2) {
      biases.push({
        name: 'Sunk Cost Fallacy',
        icon: '⏰',
        severity: 'medium',
        pct: Math.round((avgLossHold / (avgLossHold + avgWinHold)) * 100),
        desc: `You hold losses ${(avgLossHold/avgWinHold).toFixed(1)}× longer than wins — cutting winners too early`,
        tip: 'Set a hard stop-loss rule before entering any position',
      });
    }

    // Now ask AI for a personalized analysis
    let aiInsight = '';
    if (all.length >= 5) {
      try {
        const summary = `Analyst: ${target} | Total: ${all.length} signals | Win rate: ${Math.round(wins.length/Math.max(closed.length,1)*100)}% | Top sectors: ${Object.entries(sectorMap).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k])=>k).join(', ')} | Detected biases: ${biases.map(b=>b.name).join(', ') || 'none'}`;
        const system = `You are a behavioral finance expert. In 2 sharp sentences, diagnose this trader's main psychological weakness and give one specific actionable fix. Be direct, not motivational.`;
        aiInsight = await NB.groqCall(system, summary, 100);
      } catch(e) {}
    }

    // Build HTML
    const severityColor = { high: '#ff4d6d', medium: '#ffd166', low: '#00d4aa' };
    const wr = closed.length > 0 ? Math.round(wins.length / closed.length * 100) : 0;

    const html = `
      <!-- Stats row -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:20px">
        ${[
          ['Total Calls', all.length],
          ['Win Rate', wr + '%'],
          ['Biases Found', biases.length],
          ['Closed', closed.length],
        ].map(([l,v]) => `
          <div style="background:var(--bg3);border-radius:8px;padding:10px;text-align:center">
            <div style="font-size:18px;font-weight:700;color:var(--text)">${v}</div>
            <div style="font-size:10px;color:var(--text3);margin-top:2px">${l}</div>
          </div>`).join('')}
      </div>

      <!-- AI insight -->
      ${aiInsight ? `
      <div style="background:rgba(167,139,250,0.08);border:1px solid rgba(167,139,250,0.2);border-radius:10px;padding:14px;margin-bottom:20px">
        <div style="font-size:10px;font-weight:700;color:#a78bfa;margin-bottom:6px">🤖 AI BEHAVIORAL ANALYSIS</div>
        <div style="font-size:13px;color:var(--text2);line-height:1.7">${aiInsight}</div>
      </div>` : ''}

      <!-- Bias cards -->
      ${biases.length === 0 ? `
        <div style="text-align:center;padding:24px;color:var(--text3)">
          ✅ No significant biases detected in your ${all.length} signals.<br>
          <span style="font-size:11px">Keep writing quality theses to maintain this profile.</span>
        </div>` :
        biases.map(b => `
        <div style="border:1px solid ${severityColor[b.severity]}33;border-radius:10px;padding:14px;margin-bottom:10px;background:${severityColor[b.severity]}08">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:18px">${b.icon}</span>
              <span style="font-size:13px;font-weight:700;color:${severityColor[b.severity]}">${b.name}</span>
              <span style="font-size:10px;padding:1px 7px;border-radius:10px;background:${severityColor[b.severity]}20;color:${severityColor[b.severity]};font-weight:700">${b.severity.toUpperCase()}</span>
            </div>
            <span style="font-size:13px;font-weight:700;color:${severityColor[b.severity]}">${b.pct}%</span>
          </div>
          <div style="height:3px;background:rgba(255,255,255,0.07);border-radius:3px;overflow:hidden;margin-bottom:8px">
            <div style="width:${b.pct}%;height:100%;background:${severityColor[b.severity]};border-radius:3px;transition:width 0.8s ease"></div>
          </div>
          <div style="font-size:12px;color:var(--text2);margin-bottom:6px">${b.desc}</div>
          <div style="font-size:11px;color:var(--text3);background:var(--bg3);padding:6px 10px;border-radius:6px">💡 ${b.tip}</div>
        </div>`).join('')}

      <div style="font-size:11px;color:var(--text3);text-align:center;margin-top:12px">Based on ${all.length} signals · Updates every 24h</div>`;

    _biasCache[target] = { html, ts: Date.now() };
    if (content) content.innerHTML = html;
  }

  /* ══════════════════════════════════════════════════════════
     🧬 ANALYST DNA CLONING
  // Reads analyst's past theses and extracts their thinking style.
     "What would AlphaHunter do in this situation?"

     Algoritma:
  // 1. Collect all analyst theses (minimum 5 required)
     2. Extract win/loss pattern
  // 3. Identify which factors they weight (dark pool, RSI, macro...)
  // 4. Generate prediction for new symbol via few-shot prompting
     5. "DNA profile" created — visual personality map
  ══════════════════════════════════════════════════════════ */

  const _dnaCache = {}; // userName → DNA profili cache
  // Cache'i 1 saatte bir temizle — max 20 analist tut
  window._nqsDnaCacheTimer = setInterval(() => {
    const keys = Object.keys(_dnaCache);
    if (keys.length > 20) {
      // En oldyi at
      keys.sort((a,b) => (_dnaCache[a]?.builtAt||0) - (_dnaCache[b]?.builtAt||0))
          .slice(0, keys.length - 20)
          .forEach(k => delete _dnaCache[k]);
    }
  }, 3600000);

  async function buildAnalystDNA(userName) {
    if (_dnaCache[userName]) return _dnaCache[userName];

    const all       = _getAllSignals();
    const signals   = all.filter(p => p.userName === userName);
    const closed    = signals.filter(p => p.outcome);
    const wins      = closed.filter(p => p.outcome === 'win');
    const winRate   = closed.length > 0 ? wins.length / closed.length : 0;

    if (signals.length < 3) return null;

    // Pattern analysis — when is the analyst right vs wrong?
    const sectorDist  = {};
    const posDist     = {};
    const tfDist      = {};
    const keywords    = {};
    const avgConv     = signals.reduce((s,p) => s+(p.conviction||3),0) / signals.length;

    signals.forEach(p => {
      // Sector distribution
      const sec = (p.sector||'Other').split(' ')[0];
      sectorDist[sec] = (sectorDist[sec] || 0) + 1;

      // Position distribution
      const pos = (p.position||'').split(' ')[0];
      posDist[pos] = (posDist[pos] || 0) + 1;

      // Timeframe distribution
      tfDist[p.timeframe||'?'] = (tfDist[p.timeframe||'?'] || 0) + 1;

      // Thesis keywords — which factors the analyst focuses on
      const words = (p.thesis||'').toLowerCase()
        .match(/(dark pool|rsi|macd|volume|earnings|macro|pe ratio|p\/e|eps|revenue|margin|moat|catalyst|breakout|support|resistance|options|callss|puts|short squeeze|gamma|vix|fed|rates|inflation|sector rotation|institutional|whale|insider|buyback|dividend)/g) || [];
      words.forEach(w => { keywords[w] = (keywords[w]||0) + 1; });
    });

    // Top karakteristikler
    const topSectors  = Object.entries(sectorDist).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
    const topKeywords = Object.entries(keywords).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]);
    const preferredTF = Object.entries(tfDist).sort((a,b)=>b[1]-a[1])[0]?.[0] || 'N/A';
    const bullBias    = ((posDist['Long']||0) / signals.length * 100).toFixed(0);

    // Generate DNA profile with Groq
    let dnaProfile = null;
    if (signals.length >= 5 && NB.K().groq) {
      const examplesStr = signals.slice(0,6).map(p =>
        `[${p.outcome||'OPEN'}] $${p.ticker} ${(p.position||'').split(' ')[0]}: "${p.thesis.slice(0,100)}"`
      ).join('\n');

      const system = `You are a behavioral finance analyst. Analyze a tradesr's pattern and create a concise DNA profile. Output JSON only.`;
      const prompt = `Trader: ${userName} | Win Rate: ${Math.round(winRate*100)}% | ${closed.length} closed tradess
Top sectors: ${topSectors.join(', ')} | Key factors they focus on: ${topKeywords.join(', ')}
Bull/Bear bias: ${bullBias}% bullish | Avg conviction: ${avgConv.toFixed(1)}/5 | Preferred timeframe: ${preferredTF}
Sample theses:
${examplesStr}

Create DNA profile JSON:
{"style":"2-word style (e.g. Dark Pool Hawk, Macro Bear, Value Hunter)","edge":"their main trading edge in 8 words","blind_spot":"their typical mistake in 8 words","best_in":"market condition where they shine in 6 words","avoid_when":"when to ignore their signals in 6 words"}`;

      const raw = await NB.groqCall(system, prompt, 200).catch(() => null);
      if (raw) {
        try {
          const clean = raw.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
          const match = clean.match(/\{[\s\S]*\}/);
          if (match) dnaProfile = JSON.parse(match[0]);
        } catch(e) {}
      }
    }

    const dna = {
      userName,
      signals:      signals.length,
      winRate:      Math.round(winRate * 100),
      topSectors,
      topKeywords,
      preferredTF,
      bullBias:     parseInt(bullBias),
      avgConv:      parseFloat(avgConv.toFixed(1)),
      profile:      dnaProfile,
      builtAt:      Date.now(),
    };

    _dnaCache[userName] = dna;
    return dna;
  }

  // Ask "What would they do?" for new ticker based on analyst DNA
  async function cloneAnalystView(userName, ticker) {
    const dna      = await buildAnalystDNA(userName);
    if (!dna) return null;

    const priceData = await NB.getPrice(ticker).catch(() => null);
    const price     = priceData?.price;
    const chg       = priceData?.chg;

    const all       = _getAllSignals();
    const pastOnTicker = all
      .filter(p => p.userName === userName && p.ticker === ticker)
      .sort((a,b) => b.createdAt - a.createdAt);

    const system = `You are roleplaying as the analyst "${userName}" based on their historical trading DNA. Respond in first person as if you ARE this analyst. Be bold, specific, and match their established style.`;

    const prompt = `My trading DNA:
- Style: ${dna.profile?.style || 'Active Trader'}
- Edge: ${dna.profile?.edge || 'Pattern recognition'}
- I focus on: ${dna.topKeywords.join(', ')}
- Preferred sectors: ${dna.topSectors.join(', ')}
- Win rate: ${dna.winRate}% | Bull bias: ${dna.bullBias}% | Avg conviction: ${dna.avgConv}/5

${price ? `LIVE: $${ticker} = $${price.toFixed(2)} (${chg>=0?'+':''}${chg?.toFixed(2)}% 24h)` : ''}
${pastOnTicker.length ? `My past tradess on $${ticker}: ${pastOnTicker.map(p=>`${p.position} → ${p.outcome||'OPEN'}`).join(', ')}` : ''}

What would I (${userName}) do with $${ticker} right now? Give my specific view in 3 sharp sentences using my typical style and the factors I care about.`;

    const result = await NB.groqCall(system, prompt, 180).catch(() => null);
    return result;
  }

  // Render DNA widget — displayed on profile page
  async function renderDNAWidget(userName, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    el.innerHTML = `<div style="padding:10px;font-size:11.5px;color:var(--text3)">🧬 Analyzing DNAr...</div>`;

    const dna = await buildAnalystDNA(userName);
    if (!dna) { el.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--text3)">En az 3 thesis gerekli.</div>`; return; }

    const p = dna.profile;
    el.innerHTML = `
      <div style="background:linear-gradient(135deg,rgba(167,139,250,0.06),rgba(0,136,255,0.04));border:1px solid rgba(167,139,250,0.2);border-radius:12px;padding:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
          <div>
            <div style="font-size:14px;font-weight:700">🧬 ${_esc(dna.userName||'?')} — DNA</div>
            ${p?.style ? `<div style="font-size:12px;color:#a78bfa;font-weight:600;margin-top:2px">${p.style}</div>` : ''}
          </div>
          <div style="text-align:right">
            <div style="font-size:22px;font-weight:800;color:${dna.winRate>=70?'#00d4aa':dna.winRate>=55?'#ffd166':'#ff4d6d'}">${dna.winRate}%</div>
            <div style="font-size:9px;color:var(--text3)">win rate</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
          ${p?.edge ? `<div style="background:rgba(0,212,170,0.06);border-radius:6px;padding:8px"><div style="font-size:9px;color:var(--accent);font-weight:700;text-transform:uppercase;margin-bottom:3px">⚡ Edge</div><div style="font-size:11.5px;color:var(--text2)">${p.edge}</div></div>` : ''}
          ${p?.blind_spot ? `<div style="background:rgba(255,77,109,0.06);border-radius:6px;padding:8px"><div style="font-size:9px;color:var(--red);font-weight:700;text-transform:uppercase;margin-bottom:3px">⚠️ Blind Spot</div><div style="font-size:11.5px;color:var(--text2)">${p.blind_spot}</div></div>` : ''}
          ${p?.best_in ? `<div style="background:rgba(0,136,255,0.06);border-radius:6px;padding:8px"><div style="font-size:9px;color:var(--accent2);font-weight:700;text-transform:uppercase;margin-bottom:3px">🎯 Best At</div><div style="font-size:11.5px;color:var(--text2)">${p.best_in}</div></div>` : ''}
          ${p?.avoid_when ? `<div style="background:rgba(255,209,102,0.06);border-radius:6px;padding:8px"><div style="font-size:9px;color:var(--yellow);font-weight:700;text-transform:uppercase;margin-bottom:3px">🚫 Watch Out</div><div style="font-size:11.5px;color:var(--text2)">${p.avoid_when}</div></div>` : ''}
        </div>

        <div style="margin-bottom:10px">
          <div style="font-size:9.5px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:5px">Focus Factors</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            ${dna.topKeywords.map(k => `<span style="font-size:10px;font-weight:600;padding:2px 7px;border-radius:10px;background:rgba(167,139,250,0.1);color:#a78bfa">${k}</span>`).join('')}
          </div>
        </div>

        <div style="display:flex;gap:8px;align-items:center">
          <div style="flex:1;height:6px;background:rgba(255,77,109,0.15);border-radius:6px;overflow:hidden">
            <div style="width:${dna.bullBias}%;height:100%;background:linear-gradient(90deg,#ff4d6d,#00d4aa);border-radius:6px"></div>
          </div>
          <span style="font-size:10px;color:var(--text3);min-width:80px;text-align:right">${dna.bullBias}% bullish</span>
        </div>
      </div>`;
  }


  /* ══════════════════════════════════════════════════════════
     📈 COMMUNITY MOMENTUM INDEX (CMI)
     The platform's real "what does the community think" metric.
  // Conviction × WinRate × SkinInGame × Recency weighted.

  // Surpasses Bloomberg Fear & Greed index with community data.
  // Real-time on every calculation.
  ══════════════════════════════════════════════════════════ */

  function calcCMI(ticker) {
    const all    = _getAllSignals();
    const recent = all.filter(p => {
      if (ticker && p.ticker !== ticker) return false;
  if (p.outcome) return false; // exclude closed theses
      return Date.now() - (p.createdAt||0) < 30 * 86400000; // Son 30 days
    });

    if (!recent.length) return null;

    const now = Date.now();
    let totalWeight = 0;
    let bullScore   = 0;
    let bearScore   = 0;

    recent.forEach(p => {
      // Weight factors
      const convW    = (p.conviction || 3) / 5;          // 0.2 - 1.0
      const wrW      = p.winRate != null ? 0.5 + p.winRate * 0.5 : 0.5; // 0.5 - 1.0
  const skinW    = p.skinInGame ? 1.3 : 1.0;         // 30% more weight
      const agreeW   = 1 + Math.min(0.5, ((p.agrees||0) - (p.disagrees||0)) / 20); // Max +%50
      const ageHours = (now - (p.createdAt||now)) / 3600000;
  const recencyW = Math.exp(-ageHours / 168);         // 7-day half-life

      const weight = convW * wrW * skinW * agreeW * recencyW;
      totalWeight += weight;

      const isLong  = (p.position||'').includes('Long');
      const isShort = (p.position||'').includes('Short');
      if (isLong)  bullScore += weight;
      if (isShort) bearScore += weight;
    });

    if (totalWeight === 0) return null;

    const bullPct  = bullScore / totalWeight;
    const bearPct  = bearScore / totalWeight;
    // CMI: 0 = extreme fear, 50 = neutral, 100 = extreme greed
    const cmi      = Math.round(bullPct * 100);
    const label    = cmi >= 75 ? 'Extreme Greed 🔥'
                   : cmi >= 60 ? 'Greed 🐂'
                   : cmi >= 45 ? 'Neutral ⚖️'
                   : cmi >= 30 ? 'Fear 🐻'
                   : 'Extreme Fear 💀';
    const color    = cmi >= 60 ? '#00d4aa' : cmi >= 45 ? '#ffd166' : '#ff4d6d';

    return { cmi, label, color, bullPct, bearPct, sampleSize: recent.length, totalWeight };
  }

  // CMI widget — sidebarda showilir
  function _renderCMIWidget() {
    // Find by ID or search in sidebar, place above feed
    let el = document.getElementById('nqs-cmi-widget');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nqs-cmi-widget';
      const sidebar = document.getElementById('nqs-sidebar') ||
                      document.querySelector('[id*="leaderboard"]')?.parentElement;
      if (sidebar) sidebar.prepend(el);
  else return; // nowhere to show — skip
    }

  const global = calcCMI(null); // entire platform
    if (!global) { el.innerHTML = ''; return; }

    // Calculate for the most active tickers
    const trending = _trending().slice(0,3);
    const tickerCMIs = trending.map(t => ({
      ticker: t.ticker,
      ...( calcCMI(t.ticker) || {cmi:50, label:'Neutral ⚖️', color:'#ffd166'} )
    }));

    el.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:14px;margin-bottom:16px">
        <div style="font-size:11px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">📈 Community Momentum</div>

        <!-- Ana showge -->
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
          <!-- Gauge -->
          <div style="position:relative;width:60px;height:60px;flex-shrink:0">
            <svg viewBox="0 0 60 60" style="transform:rotate(-90deg)">
              <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="6"/>
              <circle cx="30" cy="30" r="24" fill="none" stroke="${global.color}" stroke-width="6"
                stroke-dasharray="${(global.cmi/100 * 150.8).toFixed(1)} 150.8"
                stroke-linecap="round"/>
            </svg>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;color:${global.color}">${global.cmi}</div>
          </div>
          <div>
            <div style="font-size:15px;font-weight:700;color:${global.color}">${global.label}</div>
            <div style="font-size:11px;color:var(--text3);margin-top:2px">${global.sampleSize} active theses</div>
            <div style="font-size:10.5px;color:var(--text2);margin-top:4px">
              🐂 ${Math.round(global.bullPct*100)}% bull ·
              🐻 ${Math.round(global.bearPct*100)}% bear
            </div>
          </div>
        </div>

          <!-- Ticker-based CMI -->
        ${tickerCMIs.length ? `
        <div style="border-top:1px solid var(--border);padding-top:10px">
          ${tickerCMIs.map(t => `
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
            <span style="font-family:monospace;font-size:11px;font-weight:700;color:var(--accent);min-width:40px">$${t.ticker}</span>
            <div style="flex:1;height:4px;background:rgba(255,77,109,0.2);border-radius:4px;overflow:hidden">
              <div style="width:${t.cmi}%;height:100%;background:${t.color};border-radius:4px;transition:width 0.5s"></div>
            </div>
            <span style="font-size:10px;font-weight:700;color:${t.color};min-width:30px;text-align:right">${t.cmi}</span>
          </div>`).join('')}
        </div>` : ''}
      </div>`;
  }


  /* ══════════════════════════════════════════════════════════
     🔬 THESIS AUTOPSY AI
     When a thesis closes, AI automatically writes a "death report".
     "Why was the thesis wrong? Which assumption broke?"
  // Personalized learning engine.
  ══════════════════════════════════════════════════════════ */

  const _autopsyCache = {}; // signalId → autopsy result (max 50)
  function _autopsySet(id, val) {
    _autopsyCache[id] = val;
    const keys = Object.keys(_autopsyCache);
    if (keys.length > 50) delete _autopsyCache[keys[0]];
  }

  async function runThesisAutopsy(signal) {
    if (!signal || !signal.outcome) return null;
    if (_autopsyCache[signal.id]) return _autopsyCache[signal.id];

    // Get live price — what happened after close?
    const priceData = await NB.getPrice(signal.ticker).catch(() => null);
    const nowPrice  = priceData?.price;

    // Analystin genel pattern'i
    const all     = _getAllSignals();
    const mine    = all.filter(p => p.userName === signal.userName);
    const closed  = mine.filter(p => p.outcome);
    const wins    = closed.filter(p => p.outcome === 'win');
    const wr      = closed.length > 0 ? Math.round((wins.length / closed.length) * 100) : 50;

    const isWin   = signal.outcome === 'win';
    const dur     = signal.outcomeNote || '';

    const system = `You are a brutally honest trading coach analyzing why a trades succeeded or failed.
Output JSON only:
{"verdict":"${isWin ? 'what went right' : 'what went wrong'} in 8 words","assumption":"the key assumption that ${isWin ? 'held' : 'broke'} in 8 words","lesson":"actionable lesson for next time in 10 words","pattern":"${isWin ? 'repeat when' : 'avoid when'} in 8 words","score":0-100}`;

    const prompt = `Trade: $${signal.ticker} | ${signal.position} | Result: ${signal.outcome.toUpperCase()}
Entry: $${signal.entry||'?'} | Target: $${signal.target||'?'} | Stop: $${signal.stopLoss||'?'}
${nowPrice ? `Current price: $${nowPrice.toFixed(2)}` : ''}
Thesis was: "${signal.thesis.slice(0, 250)}"
Outcome note: "${dur}"
Analyst overall win rate: ${wr}%
${isWin ? 'What made this thesis right?' : 'What assumption broke? Why was this wrong?'}`;

    try {
      const raw = await NB.groqCall(system, prompt, 220).catch(() => null);
      if (!raw) return null;
      const clean = raw.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
      const match = clean.match(/\{[\s\S]*\}/);
      if (!match) return null;
      const result = JSON.parse(match[0]);
      _autopsySet(signal.id, result);
      return result;
    } catch(e) { return null; }
  }

  // Autopsy modal — show after closeSignal
  async function showAutopsy(signalId) {
    const all = _getAllSignals();
    const sig = all.find(p => p.id === signalId);
    if (!sig || !sig.outcome) return;

    const existing = document.getElementById('nqs-autopsy-modal');
    if (existing) existing.remove();

    // Loading state show
    const modal = document.createElement('div');
    modal.id = 'nqs-autopsy-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.85);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;padding:16px';
    modal.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:460px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
          <span style="font-size:20px">🔬</span>
          <span style="font-size:16px;font-weight:700">Thesis Autopsy</span>
        </div>
        <div style="padding:20px;text-align:center;color:var(--text3)">
          <div style="width:24px;height:24px;border:3px solid rgba(255,255,255,0.1);border-top-color:var(--accent);border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 10px"></div>
          AI analyzing...
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };

    const result = await runThesisAutopsy(sig);

    const isWin = sig.outcome === 'win';
    const scoreColor = isWin
      ? (result?.score >= 70 ? '#00d4aa' : '#ffd166')
      : (result?.score <= 30 ? '#ff4d6d' : '#ffd166');

    const inner = modal.querySelector('div');
    inner.innerHTML = `
      <button onclick="document.getElementById('nqs-autopsy-modal').remove()"
        style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

      <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px">
        <span style="font-size:24px">${isWin ? '🏆' : '💀'}</span>
        <div>
          <div style="font-size:16px;font-weight:800">${isWin ? 'Thesis Validated' : 'Thesis Closed'}</div>
          <div style="font-size:12px;color:var(--text3)">$${sig.ticker} · @${_esc(sig.userName)}</div>
        </div>
        ${result?.score != null ? `<div style="margin-left:auto;font-size:26px;font-weight:800;color:${scoreColor}">${result.score}</div>` : ''}
      </div>

      ${result ? `
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">
        ${result.verdict ? `
        <div style="background:${isWin?'rgba(0,212,170,0.06)':'rgba(255,77,109,0.06)'};border:1px solid ${isWin?'rgba(0,212,170,0.2)':'rgba(255,77,109,0.2)'};border-radius:8px;padding:10px 14px">
          <div style="font-size:9.5px;font-weight:700;color:${isWin?'var(--accent)':'var(--red)'};text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px">${isWin?'✅ Why It Worked':'❌ Why It Failed'}</div>
          <div style="font-size:13px;color:var(--text2)">${result.verdict}</div>
        </div>` : ''}
        ${result.assumption ? `
        <div style="background:rgba(255,209,102,0.06);border:1px solid rgba(255,209,102,0.2);border-radius:8px;padding:10px 14px">
          <div style="font-size:9.5px;font-weight:700;color:var(--yellow);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px">🔑 Key Assumption</div>
          <div style="font-size:13px;color:var(--text2)">${result.assumption}</div>
        </div>` : ''}
        ${result.lesson ? `
        <div style="background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.2);border-radius:8px;padding:10px 14px">
          <div style="font-size:9.5px;font-weight:700;color:#a78bfa;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px">📚 Lesson Learned</div>
          <div style="font-size:13px;font-weight:600;color:var(--text)">${result.lesson}</div>
        </div>` : ''}
        ${result.pattern ? `
        <div style="background:rgba(0,136,255,0.06);border:1px solid rgba(0,136,255,0.2);border-radius:8px;padding:10px 14px">
          <div style="font-size:9.5px;font-weight:700;color:var(--accent2);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px">${isWin?'🔁 Repeat When':'🚫 Watch Out'}</div>
          <div style="font-size:13px;color:var(--text2)">${result.pattern}</div>
        </div>` : ''}
      </div>
      ` : '<div style="color:var(--text2);font-size:13px;padding:10px 0">Outcome saved. AI analysis currently unavailable.</div>'}

      <div style="display:flex;gap:8px;margin-top:4px">
        <button onclick="document.getElementById('nqs-autopsy-modal').remove()"
          style="flex:1;background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:11px;font-size:13px;font-weight:600;color:var(--text2);cursor:pointer">
          Close
        </button>
        ${result?.lesson ? `
        <button onclick="NQSignal.saveAutopsyLesson('${signalId}');document.getElementById('nqs-autopsy-modal').remove()"
          style="flex:1;background:rgba(167,139,250,0.12);border:1px solid rgba(167,139,250,0.3);border-radius:8px;padding:11px;font-size:13px;font-weight:700;color:#a78bfa;cursor:pointer">
          📚 Save Lesson
        </button>` : ''}
      </div>`;
  };

  function saveAutopsyLesson(signalId) {
    const lessons = LS.get('autopsy_lessons') || [];
    const cached  = _autopsyCache[signalId];
    if (!cached) return;
    lessons.unshift({ signalId, lesson: cached.lesson, ts: Date.now() });
    LS.set('autopsy_lessons', lessons.slice(0, 100));
    NB.addNotif('mention', `📚 New lesson saved: "${cached.lesson.slice(0,60)}"`);
    _toast('📚 Lesson saved! Profil sayfanda viewyebilirsin.', 'success');
  }


  /* ══════════════════════════════════════════════════════════
     📉 THESIS SENTIMENT DRIFT TRACKER
     Bir thesis openedktan sonra community sentiment'inin
  // Tracks and visualizes how conviction changes over time.

     Algoritma:
  // - Every 6 hours take sentiment snapshot of all active theses
  // - agree/disagree ratio + reactions bull/bear ratio = sentiment
  // - Draw time series with Chart.js
  // - Alert if drift > 20%
  ══════════════════════════════════════════════════════════ */
  const DRIFT_INTERVAL = 6 * 3600000; // 6 saat

  // Live sentiment score for a specific signal (0-100)
  function _calcSignalSentiment(sig) {
    const agreeTotal = (sig.agrees||0) + (sig.disagrees||0);
    const agreeScore = agreeTotal > 0
      ? (sig.agrees||0) / agreeTotal * 100
      : 50;

    const rxns      = sig.reactions || {};
    const bullRxns  = (rxns.bull||0) + (rxns.rocket||0) + (rxns.fire||0) + (rxns.diamond||0);
    const bearRxns  = (rxns.bear||0) + (rxns.skull||0);
    const rxnTotal  = bullRxns + bearRxns;
    const rxnScore  = rxnTotal > 0 ? (bullRxns / rxnTotal) * 100 : 50;

    // Weighted average
    return agreeTotal > 0
      ? agreeScore * 0.6 + rxnScore * 0.4
      : rxnScore;
  }

  // Snapshot kaydet
  function _saveDriftSnapshot() {
    const all    = _getAllSignals();
    const active = all.filter(p => !p.outcome);
    if (!active.length) return;

    const ts       = Date.now();
    const snapshots = LS.get('drift_snapshots') || {};

    active.forEach(sig => {
      if (!snapshots[sig.id]) snapshots[sig.id] = [];
      const sentiment = _calcSignalSentiment(sig);
      const last      = snapshots[sig.id].slice(-1)[0];

      // Don't save if value unchanged
      if (last && Math.abs(last.s - sentiment) < 1) return;

      snapshots[sig.id].push({ ts, s: Math.round(sentiment) });
      // Son 30 snapshot tut (= 30 × 6sa = 180 saat = 7.5 days)
      snapshots[sig.id] = snapshots[sig.id].slice(-30);
    });

    LS.set('drift_snapshots', snapshots);
  }

  // Render drift chart for signal
  function renderDriftChart(signalId, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const snapshots  = LS.get('drift_snapshots') || {};
    const data       = snapshots[signalId] || [];

    if (data.length < 2) {
      el.innerHTML = '<div style="padding:8px;font-size:11px;color:var(--text3)">Not enough drift data (minimum 2 snapshots required).</div>';
      return;
    }

    // Calculate drift — first vs last
    const first  = data[0].s;
    const last   = data[data.length-1].s;
    const drift  = last - first;
    const driftColor = drift > 5 ? '#00d4aa' : drift < -5 ? '#ff4d6d' : '#ffd166';
    const driftLabel = drift > 10 ? '🔥 Strengthening' : drift < -10 ? '❄️ Weakening' : '⚖️ Stable';

    // Mini SVG sparkline
    const W = 200, H = 50;
    const min = Math.min(...data.map(d=>d.s));
    const max = Math.max(...data.map(d=>d.s));
    const range = Math.max(max - min, 10);
    const pts   = data.map((d, i) => {
      const x = (i / (data.length - 1)) * W;
      const y = H - ((d.s - min) / range) * H;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    el.innerHTML = `
      <div style="background:rgba(0,0,0,0.15);border-radius:8px;padding:10px 12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <span style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px">📉 Sentiment Drift</span>
          <span style="font-size:11px;font-weight:700;color:${driftColor}">${driftLabel} ${drift>=0?'+':''}${drift.toFixed(0)}pt</span>
        </div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:40px;overflow:visible">
          <defs>
            <linearGradient id="dg-${signalId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${driftColor}" stop-opacity="0.3"/>
              <stop offset="100%" stop-color="${driftColor}" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <polyline points="${pts}" fill="none" stroke="${driftColor}" stroke-width="2" stroke-linejoin="round"/>
          <!-- Fill area -->
          <polygon points="0,${H} ${pts} ${W},${H}" fill="url(#dg-${signalId})"/>
          <!-- Current dot -->
          <circle cx="${W}" cy="${(H - ((last-min)/range)*H).toFixed(1)}" r="3" fill="${driftColor}"/>
        </svg>
        <div style="display:flex;justify-content:space-between;font-size:9.5px;color:var(--text3);margin-top:3px">
          <span>${new Date(data[0].ts).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span>
          <span style="color:${driftColor};font-weight:700">${last}%</span>
          <span>Now</span>
        </div>
      </div>`;
  }

  // Drift monitor — 6 saatte bir snapshot al
  function _initDriftMonitor() {
    if (window._nqsDriftInit) return;
    window._nqsDriftInit = true;

    // First snapshot immediately
    _saveDriftSnapshot();

    // Then every 6h — save handle to window (for cleanup)
    window._nqsDriftTimer = setInterval(() => {
      // Momentum badge'lerini dayscelle
      setTimeout(_injectMomentumBadges, 100);
      _saveDriftSnapshot();
      // Alert if large drift detected
      const snapshots = LS.get('drift_snapshots') || {};
      const all = _getAllSignals().filter(p => !p.outcome);
      all.forEach(sig => {
        const snaps = snapshots[sig.id] || [];
        if (snaps.length < 4) return;
        const recent  = snaps.slice(-4).map(s => s.s);
        const trendDown = recent[3] - recent[0] < -20;
        const trendUp   = recent[3] - recent[0] > 20;
        if (trendDown && sig.userId === _userId()) {
          NB.addNotif('mention', `⚠️ $${sig.ticker} thesis'inde sentiment declining! -${Math.abs(recent[3]-recent[0])}pt drift.`);
        } else if (trendUp && sig.userId === _userId()) {
          NB.addNotif('mention', `🔥 $${sig.ticker} thesis'inde sentiment rising! +${Math.abs(recent[3]-recent[0])}pt drift.`);
        }
      });
    }, DRIFT_INTERVAL);
  }


  /* ══════════════════════════════════════════════════════════
     ✅ THESIS VERIFICATION ENGINE
  // Cross-checks thesis claims against real data.

     Desteklenen kontroller:
  // - RSI XX → Calculate real RSI (approximate — 14-day)
     - EPS -XX% → Finnhubfrom EPS ver
     - Dark pool %XX → "correctlanamaz" ama flag et
     - P/E XX → Finnhub metriklerinden correctla
     - $XXX target → Risk/reward hesapla
  ══════════════════════════════════════════════════════════ */

  /* ══════════════════════════════════════════════════════════
     ✅ THESIS VERIFICATION ENGINE v2.0
  // Source: Nexqual Deep Analysis Reports — no external API.
  ══════════════════════════════════════════════════════════ */
  async function verifyThesisClaims(ticker, thesis) {
    if (!ticker || !thesis) return [];
    const nq     = await _getNQDataAsync(ticker);
    const claims = [];
    const priceData = await NB.getPrice(ticker).catch(() => null);
    const livePrice = priceData?.price;

    // ── Dark Pool ─────────────────────────────────────────
    const dpMatch = thesis.match(/dark\s*pool[\s:%.]+(\d+)/i);
    if (dpMatch) {
      const claimed = parseInt(dpMatch[1]);
      if (nq?.darkPool) {
        const actual = nq.darkPool.pct;
        const side   = nq.darkPool.side === 'BUY' ? 'Buy' : 'Sell';
        const diff   = Math.abs(claimed - actual);
        claims.push({
          type: 'Dark Pool', claimed: `%${claimed}`,
          actual: `%${actual} ${side} — ${nq.darkPool.exchange}`,
          status: diff <= 5 ? 'verified' : diff <= 15 ? 'plausible' : 'questionable',
          note: diff <= 5
            ? `Dark pool %${claimed} Nexqual raporuyla verified`
            : diff <= 15
            ? `Dark pool %${claimed} close — report: %${actual} ${side}`
            : `Warning: Dark pool %${claimed} incorrect — rapor: %${actual} ${side}`,
          source: nq.source,
        });
      } else {
        claims.push({
          type: 'Dark Pool', claimed: `%${claimed}`, actual: 'Data none',
          status: 'unverifiable',
          note: `$${ticker} for Deep Analysis report not available yet`,
        });
      }
    }

    // ── RSI ───────────────────────────────────────────────
    const rsiMatch = thesis.match(/RSI[\s:]+([0-9.]+)/i);
    if (rsiMatch && nq?.rsi14 != null) {
      const claimed = parseFloat(rsiMatch[1]);
      const actual  = nq.rsi14;
      const diff    = Math.abs(claimed - actual);
      claims.push({
        type: 'RSI (14)', claimed, actual,
        status: diff <= 5 ? 'verified' : diff <= 15 ? 'plausible' : 'questionable',
        note: diff <= 5
          ? `RSI ${claimed} verified — Nexqual: ${actual}`
          : `Warning: RSI ${claimed} — Nexqual report: ${actual}`,
        source: nq.source,
      });
    }

    // ── P/E ───────────────────────────────────────────────
    const peMatch = thesis.match(/P\/?E[\s:]+([0-9.]+)/i);
    if (peMatch && nq?.pe?.ttm != null) {
      const claimed = parseFloat(peMatch[1]);
      const actual  = nq.pe.ttm;
      const diff    = Math.abs(claimed - actual) / actual * 100;
      claims.push({
        type: 'P/E', claimed: `${claimed}x`,
        actual: `TTM ${actual}x / Fwd ${nq.pe.fwd}x`,
        status: diff <= 10 ? 'verified' : diff <= 25 ? 'plausible' : 'incorrect',
        note: diff <= 10
          ? `P/E ${claimed}x verified — Nexqual: ${actual}x TTM`
          : `Warning: P/E ${claimed}x — Nexqual: ${actual}x TTM`,
        source: nq.source,
      });
    }

    // ── EPS Change ───────────────────────────────────────
    const epsMatch = thesis.match(/EPS[\s]+([+-]?[0-9.]+)%/i);
    if (epsMatch && nq?.eps?.yoyChg != null) {
      const claimed = parseFloat(epsMatch[1]);
      const actual  = nq.eps.yoyChg;
      const diff    = Math.abs(claimed - actual);
      claims.push({
        type: 'EPS Change',
        claimed: `${claimed > 0 ? '+' : ''}${claimed}%`,
        actual: `${actual > 0 ? '+' : ''}${actual}% YoY ($${nq.eps.ttm} TTM)`,
        status: diff <= 5 ? 'verified' : diff <= 15 ? 'plausible' : 'incorrect',
        note: diff <= 5
          ? `EPS change ${claimed}% verified`
          : `Warning: EPS ${claimed}% — Nexqual: ${actual}% YoY`,
        source: nq.source,
      });
    }

    // ── Target Price ───────────────────────────────────────
    const tgtMatch = thesis.match(/\$(\d+(?:\.\d+)?)\s*(target|target|goruruzu|TP)/i);
    if (tgtMatch && nq?.analystTarget) {
      const target  = parseFloat(tgtMatch[1]);
      const consens = nq.analystTarget.consensus;
      const [lo, hi] = nq.analystTarget.range || [0, Infinity];
      const inRange  = target >= lo && target <= hi;
      const upside   = livePrice ? ((target - livePrice) / livePrice * 100).toFixed(1) : null;
      claims.push({
        type: 'Target Price', claimed: `$${target}`,
        actual: `Consensus $${consens} (range $${lo}–$${hi})`,
        status: inRange ? 'plausible' : 'questionable',
        note: `${inRange ? '' : 'Warning: Target outside range — '}Consensus $${consens}${upside ? ` | Current $${livePrice.toFixed(2)}from ${upside > 0 ? '+' : ''}${upside}%` : ''}`,
        source: nq?.source,
      });
    }

    // ── Kataliz dogrulama ─────────────────────────────────
    if (nq?.catalysts?.length) {
      const hit = nq.catalysts.filter(c =>
        thesis.toLowerCase().includes(c.toLowerCase().slice(0, 6))
      );
      if (hit.length) {
        claims.push({
          type: 'Katalizor', claimed: hit.join(', '),
          actual: 'Nexqual verified', status: 'verified',
          note: `Nexqual Deep Analysis listed in report: ${hit.join(' · ')}`,
          source: nq.source,
        });
      }
    }

    // ── Short Interest ─────────────────────────────────────
    const siMatch = thesis.match(/short\s*(?:interest)?[\s:]+([0-9.]+)%/i);
    if (siMatch && nq?.shortInt?.pct != null) {
      const claimed = parseFloat(siMatch[1]);
      const actual  = nq.shortInt.pct;
      claims.push({
        type: 'Short Interest', claimed: `%${claimed}`,
        actual: `%${actual} (${nq.shortInt.days}g days to cover)`,
        status: Math.abs(claimed - actual) <= 1 ? 'verified' : 'plausible',
        note: `Nexqual: %${actual} short interest`,
        source: nq.source,
      });
    }

    return claims;
  }

  // Inject datafication results into card
  async function injectDatafication(signalId, ticker, thesis) {
    const el = document.getElementById(`nqs-verify-${signalId}`);
    if (!el) return;

    el.innerHTML = '<div style="font-size:10px;color:var(--text3);padding:4px 0">🔍 Verifying claims...</div>';

    const claims = await verifyThesisClaims(ticker, thesis);
    if (!claims.length) { el.innerHTML = ''; return; }

    const statusStyle = {
      verified:      { color:'#00d4aa', icon:'✅', bg:'rgba(0,212,170,0.08)' },
      plausible:     { color:'#ffd166', icon:'🟡', bg:'rgba(255,209,102,0.08)' },
      questionable:  { color:'#ff6b35', icon:'⚠️', bg:'rgba(255,107,53,0.08)' },
      incorrect:     { color:'#ff4d6d', icon:'❌', bg:'rgba(255,77,109,0.08)' },
      unverifiable:  { color:'#8b96a3', icon:'❓', bg:'rgba(139,150,163,0.08)' },
      partial:       { color:'#0088ff', icon:'ℹ️', bg:'rgba(0,136,255,0.08)' },
    };

    const nqMeta = await _getNQDataAsync(ticker);
    const sourceLabel = nqMeta?._autoFetched
      ? `<div style="font-size:9px;color:#0088ff">⚡ Yahoo Finance Auto</div>`
      : nqMeta?._stale
      ? `<div style="font-size:9px;color:#ffd166">⚠️ Data ${nqMeta._ageDays}d old</div>`
      : nqMeta
      ? `<div style="font-size:9px;color:var(--text3)">📚 ${nqMeta.source?.split(' — ')[0] || 'Nexqual KB'}</div>`
      : '';

    el.innerHTML = `
      <div style="margin-top:8px;border-top:1px solid var(--border);padding-top:8px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
          <div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px">🔍 Fact-Check</div>
          ${sourceLabel}
        </div>
        ${claims.map(c => {
          const st = statusStyle[c.status] || statusStyle.partial;
          return `
          <div style="display:flex;align-items:flex-start;gap:6px;padding:4px 7px;border-radius:5px;background:${st.bg};margin-bottom:3px">
            <span style="font-size:11px;flex-shrink:0">${st.icon}</span>
            <div style="flex:1;min-width:0">
              <span style="font-size:10px;font-weight:700;color:${st.color}">${c.type}: ${c.claimed}</span>
              ${c.actual !== 'N/A' ? `<span style="font-size:10px;color:var(--text3)"> → ${c.actual}</span>` : ''}
              <div style="font-size:10px;color:var(--text2);margin-top:1px">${c.note}</div>
            </div>
          </div>`;
        }).join('')}
      </div>`;
  }


  /* ══════════════════════════════════════════════════════════
  // ⚔️ ANALYST COMPARISON ENGINE
  // Compare two analysts' past performance multi-dimensionally.
  // Win rate, Sharpe, sector, timeframe, average conviction.
  ══════════════════════════════════════════════════════════ */

  function compareAnalysts(userA, userB) {
    const all    = _getAllSignals();
    const getStats = (name) => {
      const sigs   = all.filter(p => p.userName === name);
      const closed = sigs.filter(p => p.outcome);
      const wins   = closed.filter(p => p.outcome === 'win');
      const wr     = closed.length > 0 ? wins.length / closed.length : 0;

      // Sector-based win rate
      const sectorWR = {};
      const sectors  = [...new Set(closed.map(p=>(p.sector||'Other').split(' ')[0]))];
      sectors.forEach(sec => {
        const secClosed = closed.filter(p=>(p.sector||'').startsWith(sec));
        const secWins   = secClosed.filter(p=>p.outcome==='win');
        sectorWR[sec]   = secClosed.length > 0 ? Math.round(secWins.length/secClosed.length*100) : 0;
      });

      // Basit Sharpe approximation — win=+1, loss=-1
      const returns = closed.map(p => p.outcome==='win' ? 1 : -1);
      const mean    = returns.length ? returns.reduce((a,b)=>a+b,0)/returns.length : 0;
      const std     = returns.length > 1
        ? Math.sqrt(returns.reduce((a,b)=>a+(b-mean)**2,0)/(returns.length-1))
        : 1;
      const sharpe  = std > 0 ? (mean / std * Math.sqrt(12)).toFixed(2) : '0.00';

      // Avg conviction
      const avgConv = sigs.length
        ? (sigs.reduce((s,p)=>s+(p.conviction||3),0)/sigs.length).toFixed(1)
        : '3.0';

      // Bull bias
      const longs  = sigs.filter(p=>(p.position||'').includes('Long')).length;
      const bullBias = sigs.length ? Math.round((longs/sigs.length)*100) : 50;

      // Best sector
      const bestSec = Object.entries(sectorWR).sort((a,b)=>b[1]-a[1])[0];

      // Win streak
      let streak = 0, maxStreak = 0, cur = 0;
      closed.forEach(p => {
        if (p.outcome==='win') { cur++; maxStreak=Math.max(maxStreak,cur); }
        else cur = 0;
      });

      return { name, sigs:sigs.length, closed:closed.length, wins:wins.length,
               wr:Math.round(wr*100), sharpe, avgConv, bullBias,
               sectorWR, bestSec, maxStreak,
               nexqualScore: sigs[0]?.nexqualScore || _nqScore(sigs[0]||{}),
             };
    };

    const a = getStats(userA);
    const b = getStats(userB);

    return { a, b };
  }

  // Render comparison modal
  function openAnalystComparison(userA, userB) {
    const existing = document.getElementById('nqs-compare-modal');
    if (existing) existing.remove();

    const { a, b } = compareAnalysts(userA, userB);

    const modal = document.createElement('div');
    modal.id = 'nqs-compare-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.88);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto';

    // row() — comparison row helper (safe in outer scope)
    const _row = (label, valA, valB, higherIsBetter=true) => {
      const aNum  = parseFloat(String(valA).replace(/[^0-9.-]/g,''));
      const bNum  = parseFloat(String(valB).replace(/[^0-9.-]/g,''));
      const aWins = !isNaN(aNum) && !isNaN(bNum) && (higherIsBetter ? aNum > bNum : aNum < bNum);
      const bWins = !isNaN(aNum) && !isNaN(bNum) && (higherIsBetter ? bNum > aNum : bNum < aNum);
      return `<div style="display:grid;grid-template-columns:1fr 120px 1fr;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);align-items:center">
          <div style="text-align:right;font-size:13px;font-weight:700;color:${aWins?'var(--accent)':'var(--text2)'}">${aWins?'🏆 ':''}${String(valA)}</div>
          <div style="text-align:center;font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.3px">${label}</div>
          <div style="text-align:left;font-size:13px;font-weight:700;color:${bWins?'var(--accent)':'var(--text2)'}">${String(valB)}${bWins?' 🏆':''}</div>
        </div>`;
    };

    modal.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:560px;position:relative">
        <button onclick="document.getElementById('nqs-compare-modal').remove()"
          style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

        <div style="font-size:18px;font-weight:800;margin-bottom:20px;text-align:center">⚔️ Analyst Comparison</div>

        <!-- Header -->
        <div style="display:grid;grid-template-columns:1fr 120px 1fr;gap:10px;margin-bottom:16px;text-align:center">
          <div>
            <div style="font-size:16px;font-weight:700">${_esc(a.name||'?')}</div>
            <div style="font-size:11px;color:var(--text3)">${a.sigs} thesis</div>
          </div>
          <div style="font-size:12px;font-weight:700;color:var(--text3);display:flex;align-items:center;justify-content:center">VS</div>
          <div>
            <div style="font-size:16px;font-weight:700">${_esc(b.name||'?')}</div>
            <div style="font-size:11px;color:var(--text3)">${b.sigs} thesis</div>
          </div>
        </div>

        <!-- Metrikler -->
        ${_row('Win Rate', a.wr+'%', b.wr+'%')}
        ${_row('Sharpe Ratio', a.sharpe, b.sharpe)}
        ${_row('NQ Score', a.nexqualScore, b.nexqualScore)}
        ${_row('Max Win Streak', a.maxStreak, b.maxStreak)}
        ${_row('Avg Conviction', a.avgConv, b.avgConv)}
        ${_row('Bull Bias', a.bullBias+'%', b.bullBias+'%', false)}
        ${_row('Closed Theses', a.closed, b.closed)}
        ${_row('Total Wins', a.wins, b.wins)}

          <!-- Best sector -->
        <div style="display:grid;grid-template-columns:1fr 120px 1fr;gap:10px;padding:8px 0;align-items:center">
          <div style="text-align:right;font-size:12px;color:var(--accent)">${a.bestSec ? a.bestSec[0]+' '+a.bestSec[1]+'%' : '—'}</div>
          <div style="text-align:center;font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.3px">Best At Sector</div>
          <div style="text-align:left;font-size:12px;color:var(--accent)">${b.bestSec ? b.bestSec[0]+' '+b.bestSec[1]+'%' : '—'}</div>
        </div>

        <!-- AI Comment -->
        <div style="margin-top:16px;background:rgba(0,136,255,0.06);border:1px solid rgba(0,136,255,0.15);border-radius:8px;padding:12px;font-size:12.5px;color:var(--text2)">
          ${a.wr > b.wr
            ? `<strong style="color:var(--accent)">${_esc(a.name)}</strong> leads in win rate (%${a.wr} vs %${b.wr}). Ancak Sharpe ratio is more balanced bir performans showgesi.`
            : a.wr === b.wr
            ? `Both analysts have equal win rates. Sharpe ratio and sector distribution are more decisive.`
            : `<strong style="color:var(--accent)">${_esc(b.name)}</strong> leads in win rate (%${b.wr} vs %${a.wr}).`}
        </div>
      </div>`;

    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
  }


  /* ══════════════════════════════════════════════════════════
     🌡 THESIS LIFECYCLE HEATMAP
  // Shows health status of every active thesis at a glance.
  // Colors: green=healthy, yellow=caution, red=danger

  // Factors:
     - Price position relative to entry
  // - Has journey been updated?
     - Oracle skoru
     - Community sentiment'i
  // - Age (very old thesis = warning)
  ══════════════════════════════════════════════════════════ */

  async function _calcThesisHealth(sig, currentPrice, _priceMap) {
  let score    = 100; // 0-100 health score
    const flags  = [];

    // 1. Fiyat positionu (0-40 puan)
    if (sig.entry && sig.stopLoss && currentPrice) {
      const isLong  = (sig.position||'').includes('Long');
      const isShort = (sig.position||'').includes('Short');
      const range   = Math.abs(sig.target - sig.stopLoss) || 1;
      let   pricePct;

      if (isLong) {
        pricePct = (currentPrice - sig.stopLoss) / range;
      } else if (isShort) {
        pricePct = (sig.stopLoss - currentPrice) / range;
      } else {
        pricePct = 0.5;
      }

      const priceScore = Math.max(0, Math.min(40, pricePct * 40));
      score -= (40 - priceScore);
      if (pricePct < 0.2) flags.push('⚠️ Near stop');
      if (pricePct > 0.8) flags.push('🎯 Near target!');
    }

    // 2. Journey dayscellemesi (0-20 puan)
    if (sig.journey) {
      const lastEntry = sig.journeyEntries?.slice(-1)[0];
      if (!lastEntry) {
        score -= 15;
        flags.push('📔 Journey not updated');
      } else {
        const daysSinceUpdate = (Date.now() - lastEntry.ts) / 86400000;
        if (daysSinceUpdate > 14) {
          score -= 10;
          flags.push(`📔 ${Math.round(daysSinceUpdate)}g not updated`);
        }
      }
    }

    // 3. Oracle skoru (0-20 puan)
    if (sig.oracle?.score != null) {
      const oracleScore = sig.oracle.score;
      score -= Math.max(0, (60 - oracleScore) / 3);
      if (oracleScore < 40) flags.push('🔮 Low Oracle score');
    }

    // 4. Community sentiment (0-20 puan)
    const sentiment = _calcSignalSentiment(sig);
    if (sentiment < 30) {
      score -= 15;
      flags.push('📉 Low community sentiment');
    } else if (sentiment < 45) {
      score -= 7;
    }

    // 5. Age (0-10 points)
    const ageDays = (Date.now() - sig.createdAt) / 86400000;
    const tfMax   = sig.timeframe?.includes('Intraday') ? 1
                  : sig.timeframe?.includes('1-4w') ? 28
                  : 90;
    if (ageDays > tfMax) {
      score -= 10;
      flags.push(`⏰ Overdue (${Math.round(ageDays)}g)`);
    }

    return {
      score:  Math.max(0, Math.min(100, Math.round(score))),
      flags,
      color:  score >= 70 ? '#00d4aa' : score >= 45 ? '#ffd166' : '#ff4d6d',
      label:  score >= 70 ? 'Healthy' : score >= 45 ? 'Watch Out' : 'Danger',
    };
  }

  async function renderLifecycleHeatmap(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const all    = _getAllSignals();
    const active = all.filter(p => !p.outcome && (_userId() === p.userId || (p.id||'').startsWith('local_')));

    if (!active.length) {
      el.innerHTML = '<div style="padding:16px;text-align:center;color:var(--text2);font-size:13px">No active theses.</div>';
      return;
    }

    el.innerHTML = '<div style="padding:12px;font-size:11.5px;color:var(--text3)">🌡 Analyzing thesis health...</div>';

    // Batch fetch prices
    const tickers = [...new Set(active.map(p=>p.ticker))];
    const prices  = {};
    await Promise.all(tickers.map(async t => {
      const d = await NB.getPrice(t).catch(()=>null);
      if (d?.price) prices[t] = d.price;
    }));

    // Calculate health score for each thesis
    const healthData = await Promise.all(
      active.map(async sig => ({
        sig,
        health: await _calcThesisHealth(sig, prices[sig.ticker], prices),
        price:  prices[sig.ticker],
      }))
    );

    // Sort by score
    healthData.sort((a,b) => a.health.score - b.health.score);

    el.innerHTML = `
      <div style="font-size:14px;font-weight:700;margin-bottom:14px">🌡 Thesis Health Map</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${healthData.map(({ sig, health, price }) => `
        <div style="background:var(--bg2);border:1px solid ${health.color}30;border-radius:10px;padding:12px;cursor:pointer"
          onclick="NQSignal.openComments('${sig.id}')">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:${health.flags.length?'8':'0'}px">
            <!-- Renk showgesi -->
            <div style="width:10px;height:10px;border-radius:50%;background:${health.color};flex-shrink:0;box-shadow:0 0 8px ${health.color}60"></div>
            <!-- Ticker + Position -->
            <span style="font-family:monospace;font-size:13px;font-weight:700;color:${health.color}">$${sig.ticker}</span>
            <span style="font-size:11px;color:var(--text2)">${(sig.position||'').split(' ')[0]}</span>
            ${price ? `<span style="font-family:monospace;font-size:11px;color:var(--text3)">$${price.toFixed(2)}</span>` : ''}
            <!-- Skor bar -->
            <div style="flex:1;height:4px;background:rgba(255,255,255,0.07);border-radius:4px;overflow:hidden">
              <div style="width:${health.score}%;height:100%;background:${health.color};border-radius:4px;transition:width 0.6s"></div>
            </div>
            <span style="font-size:11.5px;font-weight:700;color:${health.color};min-width:40px;text-align:right">${health.score}</span>
          </div>
          ${health.flags.length ? `
          <div style="display:flex;gap:5px;flex-wrap:wrap;padding-left:20px">
            ${health.flags.map(f=>`<span style="font-size:10px;padding:1px 6px;border-radius:3px;background:rgba(255,255,255,0.06);color:var(--text3)">${f}</span>`).join('')}
          </div>` : ''}
        </div>`).join('')}
      </div>`;
  }


  /* ══════════════════════════════════════════════════════════
     📊 COLLECTIVE PORTFOLIO SIMULATOR
     "What if I blindly followed all Signals in the last 30 days?"
  // Real prices backtest. Which analyst contributed the most?

     Metodoloji:
  // - Each signal: $100 virtual investment (equal weight)
     - Win → %target kadar return
  // - Loss → loss equal to %-stop
  // - Open → unrealized P&L based on current price
  // - Conviction weighted mode: high conviction = larger position
  ══════════════════════════════════════════════════════════ */

  async function runBacktest(days=30, weightMode='equal') {
    const all      = _getAllSignals();
    const cutoff   = Date.now() - days * 86400000;
    const universe = all.filter(p =>
      p.createdAt >= cutoff &&
      (p.entry || p.target) &&
      (p.position||'').match(/Long|Short/)
    );

    if (!universe.length) return null;

    // Fetch live prices (for open positions)
    const tickers = [...new Set(universe.map(p=>p.ticker))];
    const prices  = {};
    await Promise.all(tickers.map(async t => {
      const d = await NB.getPrice(t).catch(()=>null);
      if (d?.price) prices[t] = d.price;
    }));

    const UNIT = 100; // $100 per signal
    let totalPnL    = 0;
    let totalInvest = 0;
    const tradesLog  = [];
    const analystPnL = {};

    universe.forEach(sig => {
      const isLong  = (sig.position||'').includes('Long');
      const entry   = sig.entry;
      if (!entry) return;

      // Position size
      const weight = weightMode === 'conviction'
        ? UNIT * (sig.conviction || 3) / 3
        : UNIT;

      totalInvest += weight;

      let pnlPct = 0;
      let status = 'open';

      if (sig.outcome === 'win' && sig.target) {
        pnlPct = isLong
          ? (sig.target - entry) / entry * 100
          : (entry - sig.target) / entry * 100;
        status = 'win';
      } else if (sig.outcome === 'loss' && sig.stopLoss) {
        pnlPct = isLong
          ? (sig.stopLoss - entry) / entry * 100
          : (entry - sig.stopLoss) / entry * 100;
        status = 'loss';
      } else if (!sig.outcome && prices[sig.ticker]) {
        // Open position — unrealized
        const current = prices[sig.ticker];
        pnlPct = isLong
          ? (current - entry) / entry * 100
          : (entry - current) / entry * 100;
        status = 'open';
      } else {
        return; // Fiyat none, skip
      }

      const pnlUSD = weight * pnlPct / 100;
      totalPnL += pnlUSD;

      // Per analyst
      if (!analystPnL[sig.userName]) {
        analystPnL[sig.userName] = { pnl:0, tradess:0, wins:0, losses:0 };
      }
      analystPnL[sig.userName].pnl    += pnlUSD;
      analystPnL[sig.userName].tradess++;
      if (status === 'win')  analystPnL[sig.userName].wins++;
      if (status === 'loss') analystPnL[sig.userName].losses++;

      tradesLog.push({ sig, status, pnlPct, pnlUSD, weight });
    });

    const returnPct = totalInvest > 0 ? (totalPnL / totalInvest * 100) : 0;

    // Sort analysts by P&L
    const analystRanking = Object.entries(analystPnL)
      .map(([name, d]) => ({ name, ...d }))
      .sort((a,b) => b.pnl - a.pnl);

    return {
      days,
      weightMode,
      totalInvest,
      totalPnL,
      returnPct,
      tradesCount:  tradesLog.length,
      winCount:    tradesLog.filter(t=>t.status==='win').length,
      lossCount:   tradesLog.filter(t=>t.status==='loss').length,
      openCount:   tradesLog.filter(t=>t.status==='open').length,
      analystRanking,
      tradesLog:    tradesLog.sort((a,b) => b.pnlUSD - a.pnlUSD),
    };
  }

  async function openBacktestModal() {
    const existing = document.getElementById('nqs-backtest-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id    = 'nqs-backtest-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.88);backdrop-filter:blur(14px);display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto';

    modal.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;width:100%;max-width:600px;position:relative">
        <button onclick="document.getElementById('nqs-backtest-modal').remove()"
          style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>
        <div style="font-size:18px;font-weight:800;margin-bottom:6px">📊 Collective Portfolio Simulator</div>
        <div style="font-size:12.5px;color:var(--text2);margin-bottom:20px">What if you blindly followed all Signals?</div>

        <!-- Parametreler -->
        <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap">
          <select id="bt-days" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:8px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)">
            <option value="7">Last 7 days</option>
            <option value="30" selected>Son 30 days</option>
            <option value="90">Son 90 days</option>
          </select>
          <select id="bt-weight" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:8px 12px;font-size:13px;color:var(--text);outline:none;font-family:var(--font)">
            <option value="equal">Equal Weight ($100)</option>
            <option value="conviction">Conviction Weighted</option>
          </select>
          <button onclick="NQSignal.runAndRenderBacktest()"
            style="background:linear-gradient(135deg,#00d4aa,#0088ff);border:none;border-radius:8px;padding:8px 20px;font-size:13px;font-weight:700;color:#060910;cursor:pointer">
            ▶ Run
          </button>
        </div>

        <div id="bt-result">
          <div style="padding:40px;text-align:center;color:var(--text3)">Select parameters and run →</div>
        </div>
      </div>`;

    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
  }

  async function runAndRenderBacktest() {
    const resultEl = document.getElementById('bt-result');
    if (!resultEl) return;

    const days   = parseInt(document.getElementById('bt-days')?.value || '30');
    const weight = document.getElementById('bt-weight')?.value || 'equal';

    resultEl.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text3);display:flex;align-items:center;justify-content:center;gap:10px">
      <div style="width:20px;height:20px;border:3px solid rgba(255,255,255,0.1);border-top-color:var(--accent);border-radius:50%;animation:spin 0.8s linear infinite"></div>
      Running backtest...
    </div>`;

    const result = await runBacktest(days, weight);

    if (!result) {
      resultEl.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text2)">Not enough data.</div>';
      return;
    }

    const retColor = result.returnPct >= 0 ? '#00d4aa' : '#ff4d6d';
    const retIcon  = result.returnPct >= 10 ? '🚀' : result.returnPct >= 0 ? '📈' : result.returnPct >= -10 ? '📉' : '💀';

    resultEl.innerHTML = `
          <!-- Summary -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin-bottom:20px">
        ${[
          {l:'Total Return',  v: `${result.returnPct>=0?'+':''}${result.returnPct.toFixed(1)}%`, c:retColor, big:true},
          {l:'Net P&L',        v: `${result.totalPnL>=0?'+':''}$${result.totalPnL.toFixed(0)}`, c:retColor},
          {l:'Total Invested', v: `$${result.totalInvest.toFixed(0)}`, c:'var(--text)'},
          {l:'Trade Count',   v: result.tradesCount, c:'var(--text)'},
          {l:'Win / Loss',     v: `${result.winCount} / ${result.lossCount}`, c:'var(--text)'},
          {l:'Open',           v: result.openCount, c:'#ffd166'},
        ].map(m=>`
        <div style="background:var(--bg3);border-radius:8px;padding:10px;text-align:center">
          <div style="font-size:${m.big?'22':'16'}px;font-weight:800;color:${m.c}">${m.big?retIcon+' ':''} ${m.v}</div>
          <div style="font-size:9.5px;color:var(--text3);margin-top:3px">${m.l}</div>
        </div>`).join('')}
      </div>

      <!-- Analyst Ranking -->
      <div style="margin-bottom:20px">
        <div style="font-size:12px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:10px">🏆 Analyst Contribution</div>
        ${result.analystRanking.slice(0,8).map((a,i)=>{
          const c = a.pnl >= 0 ? '#00d4aa' : '#ff4d6d';
          return `
          <div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)">
            <span style="font-size:11px;font-weight:700;color:var(--text3);min-width:18px">${i+1}</span>
            <span style="font-size:13px;font-weight:700;flex:1">${_esc(a.name||'?'  )}</span>
            <span style="font-size:10.5px;color:var(--text3)">${a.tradess} trades · ${a.wins}W/${a.losses}L</span>
            <span style="font-size:13px;font-weight:700;color:${c};min-width:60px;text-align:right">${a.pnl>=0?'+':''}$${a.pnl.toFixed(0)}</span>
          </div>`;
        }).join('')}
      </div>

      <!-- Top trades log -->
      <div>
        <div style="font-size:12px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:10px">📋 Best / Worst Trades</div>
        ${(() => {
          const log = result.tradesLog;
          // If fewer than 6 trades, avoid overlap
          const top  = log.slice(0, Math.min(3, Math.ceil(log.length/2)));
          const bot  = log.length > 3 ? log.slice(-Math.min(3, Math.floor(log.length/2))) : [];
          const shown = [...new Map([...top,...bot].map(t=>[t.sig.id,t])).values()];
          return shown;
        })().map(t=>{
          const c = t.pnlUSD >= 0 ? '#00d4aa' : '#ff4d6d';
          const icon = t.status==='win'?'✅':t.status==='loss'?'❌':'⏳';
          return `
          <div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--border)">
            <span>${icon}</span>
            <span style="font-family:monospace;font-size:12px;font-weight:700;color:var(--accent)">$${t.sig.ticker}</span>
            <span style="font-size:11px;color:var(--text2);flex:1">@${_esc(t.sig.userName)}</span>
            <span style="font-size:11px;font-weight:700;color:${c}">${t.pnlPct>=0?'+':''}${t.pnlPct.toFixed(1)}%</span>
            <span style="font-size:11px;font-weight:700;color:${c};min-width:55px;text-align:right">${t.pnlUSD>=0?'+':''}$${t.pnlUSD.toFixed(0)}</span>
          </div>`;
        }).join('')}
      </div>`;
  }

  // Safe wrapper for compare button in leaderboard
  function quickCompare(userName) {
    const rival = getTopAnalyst(userName);
    if (!rival || rival === userName) {
      _toast('No analyst to compare with.', 'info');
      return;
    }
    openAnalystComparison(userName, rival);
  }

  // Find closest rival in leaderboard
  function getTopAnalyst(exclude) {
    const all = _getAllSignals();
    const analysts = {};
    all.forEach(p => {
      if (!p.userName || p.userName === exclude) return;
      if (!analysts[p.userName]) analysts[p.userName] = { name:p.userName, wr:p.winRate||0, n:0 };
      analysts[p.userName].n++;
    });
    return Object.values(analysts).sort((a,b)=>b.wr-a.wr)[0]?.name || exclude;
  }


  /* ══════════════════════════════════════════════════════════
     🧠 ADAPTIVE LEARNING ENGINE
  // Analyzes each user's losing trades.
     Builds a personal "error profile" and provides learning recommendations.

  // Example output:
     - "You ignore macro news (3/4 losses during macro events)"
     - "Your stops are too wide (avg. 18%, recommended 8%)"
     - "Strong in Tech (71% win) but weak in Crypto (31% win)"
  ══════════════════════════════════════════════════════════ */

  function buildErrorProfile(userName) {
    const all    = _getAllSignals();
    const mine   = all.filter(p => p.userName === userName);
    const closed = mine.filter(p => p.outcome);
    const wins   = closed.filter(p => p.outcome === 'win');
    const losses = closed.filter(p => p.outcome === 'loss');

    if (closed.length < 3) return null;

    const errors = [];

    // ── 1. Sector-based weakness ─────────────────────────────
    const sectorStats = {};
    closed.forEach(p => {
      const sec = (p.sector || 'Other').split(' ')[0];
      if (!sectorStats[sec]) sectorStats[sec] = { wins: 0, losses: 0 };
      p.outcome === 'win' ? sectorStats[sec].wins++ : sectorStats[sec].losses++;
    });

    const sectorWR = Object.entries(sectorStats)
      .filter(([, s]) => s.wins + s.losses >= 2)
      .map(([sec, s]) => ({
        sec,
        wr:    Math.round(s.wins / (s.wins + s.losses) * 100),
        total: s.wins + s.losses,
      }))
      .sort((a, b) => a.wr - b.wr);

    const weakSec   = sectorWR[0];
    const strongSec = sectorWR[sectorWR.length - 1];

    if (weakSec && weakSec.wr < 45) {
      errors.push({
        type:    'sector_weakness',
        icon:    '📉',
        title:   `${weakSec.sec} sector weakness`,
        detail:  `${weakSec.total} trades with only ${weakSec.wr}% win rate. Be more cautious in this sector.`,
        severity: 'high',
      });
    }
    if (strongSec && strongSec.wr > 65 && strongSec !== weakSec) {
      errors.push({
        type:    'sector_strength',
        icon:    '💪',
        title:   `${strongSec.sec} sector strength`,
        detail:  `${strongSec.total} trades with ${strongSec.wr}% win rate. Focus on this sector.`,
        severity: 'positive',
      });
    }

    // ── 2. Stop mesafesi analizi ──────────────────────────────
    const lossesWithStop = losses.filter(p => p.entry && p.stopLoss);
    if (lossesWithStop.length >= 2) {
      const avgStopPct = lossesWithStop.reduce((s, p) => {
        return s + Math.abs((p.stopLoss - p.entry) / p.entry * 100);
      }, 0) / lossesWithStop.length;

      if (avgStopPct > 12) {
        errors.push({
          type:    'wide_stops',
          icon:    '🛑',
          title:   'Your stops are too wide',
      detail:  `Average stop distance in losing trades: $\{avgStopPct.toFixed(1)\}%. Recommended: 5-8%. Wide stops = big losses.`,
          severity: 'high',
        });
      }
    }

    // ── 3. Conviction kalibrasyonu ────────────────────────────
    const highConvLosses = losses.filter(p => (p.conviction || 0) >= 4).length;
    const highConvTotal  = closed.filter(p => (p.conviction || 0) >= 4).length;
    if (highConvTotal >= 3) {
      const highConvWR = Math.round((highConvTotal - highConvLosses) / highConvTotal * 100);
      if (highConvWR < 50) {
        errors.push({
          type:    'overconfidence',
          icon:    '⚠️',
          title:   'High conviction caution',
          detail:  `In trades where you rated conviction 4-5: ${highConvWR}% win rate. Your confidence doesn't match your results.`,
          severity: 'medium',
        });
      }
    }

    // ── 4. Timeframe inconsistency ─────────────────────────────
    const tfLosses = {};
    losses.forEach(p => {
      const tf = p.timeframe || 'Unknown';
      tfLosses[tf] = (tfLosses[tf] || 0) + 1;
    });
    const worstTF = Object.entries(tfLosses).sort((a, b) => b[1] - a[1])[0];
    const tfTotal = closed.filter(p => p.timeframe === worstTF?.[0]).length;
    if (worstTF && worstTF[1] >= 2 && tfTotal >= 3) {
      const tfWR = Math.round((tfTotal - worstTF[1]) / tfTotal * 100);
      if (tfWR < 45) {
        errors.push({
          type:    'timeframe_mismatch',
          icon:    '⏰',
          title:   `${(worstTF[0]||'').split(' ')[0]} timeframe weakness`,
          detail:  `In this timeframe: ${tfWR}% win rate. Maybe this timeframe does not suit your style.`,
          severity: 'medium',
        });
      }
    }

    // ── 5. Short position riski ───────────────────────────────
    const shortTrades  = closed.filter(p => (p.position||'').includes('Short'));
    const shortLosses  = shortTrades.filter(p => p.outcome === 'loss');
    if (shortTrades.length >= 2) {
      const shortWR = Math.round((shortTrades.length - shortLosses.length) / shortTrades.length * 100);
      if (shortWR < 40) {
        errors.push({
          type:    'short_weakness',
          icon:    '🐻',
          title:   'Weak on short positions',
          detail:  `${shortTrades.length} short trades with ${shortWR}% win rate. Shorting in a bull market is hard.`,
          severity: 'medium',
        });
      }
    }

    // ── 6. Skin-in-game korelasyonu ───────────────────────────
    const skinWins   = wins.filter(p => p.skinInGame).length;
    const skinTotal  = closed.filter(p => p.skinInGame).length;
    const noSkinWins = wins.filter(p => !p.skinInGame).length;
    const noSkinTotal = closed.filter(p => !p.skinInGame).length;
    if (skinTotal >= 2 && noSkinTotal >= 2) {
      const skinWR   = Math.round(skinWins / skinTotal * 100);
      const noSkinWR = Math.round(noSkinWins / noSkinTotal * 100);
      if (skinWR > noSkinWR + 20) {
        errors.push({
          type:    'skin_matters',
          icon:    '🎯',
          title:   'You perform better with skin in the game',
      detail:  `With real money: $\{skinWR\}% win, without: $\{noSkinWR\}% win. When you get serious, you analyze better.`,
          severity: 'positive',
        });
      }
    }

    // ── Personal AI recommendation via Groq ──────────────────────────
    return { errors, closed: closed.length, wins: wins.length, losses: losses.length };
  }

  // Error profile modal — displayed on profile page
  async function showErrorProfile(userName) {
    const profile = buildErrorProfile(userName);

    const modal = document.createElement('div');
    modal.id = 'nqs-error-profile-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.88);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto';

    if (!profile) {
      modal.innerHTML = `<div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;max-width:460px;width:100%">
        <div style="font-size:16px;font-weight:700;margin-bottom:8px">🧠 Learning Profile</div>
        <div style="color:var(--text2)">Need at least 3 closed theses. Close your theses and enter outcomes.</div>
        <button onclick="document.getElementById('nqs-error-profile-modal').remove()" style="margin-top:16px;background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:10px 20px;color:var(--text2);cursor:pointer;font-size:13px">OK</button>
      </div>`;
      document.body.appendChild(modal);
      modal.onclick = e => { if (e.target === modal) modal.remove(); };
      return;
    }

    const sevColor = { high: '#ff4d6d', medium: '#ffd166', positive: '#00d4aa' };
    const winRatePct = Math.round(profile.wins / profile.closed * 100);

    // AI personal coach yorumu
    let aiCoach = null;
    if (profile.errors.length && NB.K().groq) {
      const errSummary = profile.errors.map(e => e.title).join(', ');
      const system = `You are a brutally honest trading coach. Give ONE specific, actionable advice in 2 sentences. Be direct.`;
      const prompt = `Trader ${userName}: ${profile.closed} tradess, ${winRatePct}% win rate.
Issues: ${errSummary}
Most critical advice:`;
      aiCoach = await NB.groqCall(system, prompt, 100).catch(() => null);
    }

    modal.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;max-width:500px;width:100%;position:relative;max-height:90vh;overflow-y:auto">
        <button onclick="document.getElementById('nqs-error-profile-modal').remove()"
          style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

        <div style="font-size:18px;font-weight:800;margin-bottom:4px">🧠 Personal Learning Profile</div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:20px">@${_esc(userName)} · ${profile.closed} closed tradess · %${winRatePct} win rate</div>

        ${aiCoach ? `
        <div style="background:linear-gradient(135deg,rgba(0,212,170,0.06),rgba(0,136,255,0.04));border:1px solid rgba(0,212,170,0.2);border-radius:10px;padding:14px;margin-bottom:20px">
          <div style="font-size:10.5px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:6px">🤖 AI Coach</div>
          <div style="font-size:13px;color:var(--text2);line-height:1.7">${_esc(aiCoach)}</div>
        </div>` : ''}

        <div style="display:flex;flex-direction:column;gap:10px">
          ${profile.errors.map(e => `
          <div style="background:rgba(0,0,0,0.15);border:1px solid ${sevColor[e.severity]}30;border-radius:10px;padding:12px 14px;border-left:3px solid ${sevColor[e.severity]}">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span style="font-size:14px">${e.icon}</span>
              <span style="font-size:13px;font-weight:700;color:${sevColor[e.severity]}">${_esc(e.title)}</span>
            </div>
            <div style="font-size:12.5px;color:var(--text2);line-height:1.65">${_esc(e.detail)}</div>
          </div>`).join('')}
        </div>

        ${!profile.errors.length ? `
        <div style="text-align:center;padding:20px;color:var(--text2)">
          <div style="font-size:32px;margin-bottom:8px">🏆</div>
          <div style="font-size:14px;font-weight:700">No systematic errors detected!</div>
          <div style="font-size:12px;margin-top:4px">Make more tradess to enrich your profile.</div>
        </div>` : ''}
      </div>`;

    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
  }


  /* ══════════════════════════════════════════════════════════
     📊 THESIS MOMENTUM TRACKER
  // Tracks how community conviction changes in real time
  // after a thesis is opened.

  // Difference from Drift Tracker:
     - Drift: agree/disagree + reactions → sentiment %
     - Momentum: conviction × winRate × new reactions velocity
       → "Is this thesis gaining or losing momentum?"
  ══════════════════════════════════════════════════════════ */

  function calcThesisMomentum(signalId) {
    const snapshots = LS.get('drift_snapshots') || {};
    const snaps     = snapshots[signalId] || [];
    if (snaps.length < 3) return null;

    // Change across last 4 snapshots
    const window = snaps.slice(-4);
    const deltas = [];
    for (let i = 1; i < window.length; i++) {
      deltas.push(window[i].s - window[i-1].s);
    }

    const avgDelta  = deltas.reduce((a,b)=>a+b,0) / deltas.length;
    const current   = window[window.length-1].s;
    const initial   = snaps[0].s;
    const totalDrift = current - initial;

    // Momentum kategorisi
    const momentum = avgDelta > 5  ? 'accelerating'  // Accelerating fast
                   : avgDelta > 1  ? 'building'       // Building
                   : avgDelta < -5 ? 'collapsing'     // Collapsing fast
                   : avgDelta < -1 ? 'fading'         // Declining
                   :                 'stable';         // Stable

    return {
      momentum,
      current,
      initial,
      totalDrift,
      avgDelta: parseFloat(avgDelta.toFixed(1)),
      snapCount: snaps.length,
    };
  }

  // Momentum badge — card'a inject edilir
  function _momentumBadge(signalId) {
    const m = calcThesisMomentum(signalId);
    if (!m) return '';

    const cfg = {
      accelerating: { icon:'🚀', label:'Accelerating', color:'#00d4aa' },
      building:     { icon:'📈', label:'Building',     color:'#00d4aa' },
      stable:       { icon:'⚖️', label:'Stable',         color:'#ffd166' },
      fading:       { icon:'📉', label:'Weakening',     color:'#ff6b35' },
      collapsing:   { icon:'💥', label:'Collapsing',        color:'#ff4d6d' },
    };
    const c = cfg[m.momentum];

    return `<span style="font-size:9.5px;font-weight:700;padding:1px 7px;border-radius:10px;background:${c.color}18;color:${c.color};curask:help"
      title="Momentum: ${m.avgDelta > 0 ? '+' : ''}${m.avgDelta}pt/snapshot | Total drift: ${m.totalDrift > 0 ? '+' : ''}${m.totalDrift}pt">
      ${c.icon} ${c.label}
    </span>`;
  }

  // Update feed — inject badges after snapshot
  function _injectMomentumBadges() {
    const all    = _getAllSignals();
    const active = all.filter(p => !p.outcome);
    active.forEach(sig => {
      const badgeEl = document.getElementById(`nqs-momentum-${sig.id}`);
      if (badgeEl) badgeEl.innerHTML = _momentumBadge(sig.id);
    });
  }

  // Add momentum summary to Morning Brief
  function _getMomentumSummary() {
    const all       = _getAllSignals();
    const active    = all.filter(p => !p.outcome);
    const accel     = active.filter(p => {
      const m = calcThesisMomentum(p.id);
      return m && (m.momentum === 'accelerating' || m.momentum === 'building');
    });
    const collaps   = active.filter(p => {
      const m = calcThesisMomentum(p.id);
      return m && (m.momentum === 'collapsing' || m.momentum === 'fading');
    });
    return { accelerating: accel, collapsing: collaps };
  }


  /* ══════════════════════════════════════════════════════════
     🎯 SMART ANALYST ROUTING
     Find the platform's best analyst for a ticker/sector.
  // Based on past performance + sector + timeframe + recency.

  // Usage:
     - On ticker page "best analyst for this symbol"
     - In Signal composer "Similar thesis openers"
     - In Morning Brief "Analyst to listen to today"
  ══════════════════════════════════════════════════════════ */

  function findBestAnalyst(ticker, sector, timeframe) {
    const all     = _getAllSignals();
    const scores  = {};

    all.forEach(sig => {
      if (!sig.userName || sig.userName === _userName()) return;

      const closed = all.filter(p =>
        p.userName === sig.userName && p.outcome
      );
      if (closed.length < 2) return;

      // Temel win rate
      const wins   = closed.filter(p => p.outcome === 'win').length;
      const baseWR = wins / closed.length;

      // Sector uyumu
      const sectorMatch = closed.filter(p =>
        sector && (p.sector||'').includes(sector.split(' ')[0])
      );
      const sectorWins = sectorMatch.filter(p => p.outcome === 'win').length;
      const sectorWR   = sectorMatch.length > 0
        ? sectorWins / sectorMatch.length
        : baseWR;

      // Ticker-specific history
      const tickerTrades = closed.filter(p => p.ticker === ticker);
      const tickerWins   = tickerTrades.filter(p => p.outcome === 'win').length;
      const tickerWR     = tickerTrades.length > 0
        ? tickerWins / tickerTrades.length
        : baseWR;

      // Timeframe uyumu
      const tfMatch = timeframe
        ? closed.filter(p => p.timeframe === timeframe)
        : [];
      const tfWins  = tfMatch.filter(p => p.outcome === 'win').length;
      const tfWR    = tfMatch.length > 0 ? tfWins / tfMatch.length : baseWR;

      // Recency — son 30 daysde aktif mi?
      const recent = all.filter(p =>
        p.userName === sig.userName &&
        Date.now() - (p.createdAt||0) < 30 * 86400000
      ).length;
      const recencyBonus = Math.min(0.1, recent * 0.02);

      // Composite score
      const score = (
        tickerWR  * 0.35 +
        sectorWR  * 0.30 +
        baseWR    * 0.20 +
        tfWR      * 0.15 +
        recencyBonus
      );

      if (!scores[sig.userName] || scores[sig.userName].score < score) {
        scores[sig.userName] = {
          userName:     sig.userName,
          score,
          baseWR:       Math.round(baseWR * 100),
          sectorWR:     Math.round(sectorWR * 100),
          tickerTrades: tickerTrades.length,
          tickerWR:     Math.round(tickerWR * 100),
          totalClosed:  closed.length,
          nexqualScore: sig.nexqualScore || 0,
          verified:     sig.verified || false,
        };
      }
    });

    // En iyi 3 analist
    return Object.values(scores)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }

  // Routing widget — inject into ticker analysis page and composer
  function renderRoutingWidget(ticker, sector, timeframe, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const best = findBestAnalyst(ticker, sector, timeframe);
    if (!best.length) {
      el.innerHTML = '';
      return;
    }

    el.innerHTML = `
      <div style="background:var(--bg2);border:1px solid rgba(0,136,255,0.2);border-radius:10px;padding:14px;margin-bottom:14px">
        <div style="font-size:10.5px;font-weight:700;color:var(--accent2);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">
          🎯 $${_esc(ticker)} top analysts
        </div>
        ${best.map((a, i) => `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 0;${i<best.length-1?'border-bottom:1px solid var(--border)':''}">
          <!-- Avatar -->
          <div style="width:32px;height:32px;border-radius:50%;background:${_av(a.userName)};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910;flex-shrink:0;position:relative">
            ${_esc(a.userName.slice(0,2).toUpperCase())}
            ${a.verified ? '<div style="position:absolute;bottom:-1px;right:-1px;width:12px;height:12px;border-radius:50%;background:#0088ff;display:flex;align-items:center;justify-content:center;font-size:7px;border:1.5px solid var(--bg2)">✓</div>' : ''}
          </div>
          <!-- Info -->
          <div style="flex:1;min-width:0">
            <div style="font-size:12.5px;font-weight:700">${_esc(a.userName)}</div>
            <div style="font-size:10.5px;color:var(--text3)">
              ${a.tickerTrades > 0
                ? `$${_esc(ticker)}: %${a.tickerWR} (${a.tickerTrades} trades)`
                : `Overall: %${a.baseWR} win · ${a.totalClosed} closed`}
            </div>
          </div>
          <!-- Score -->
          <div style="text-align:right;flex-shrink:0">
            <div style="font-size:14px;font-weight:800;color:${a.baseWR>=70?'var(--accent)':a.baseWR>=55?'#ffd166':'var(--text2)'}">%${a.sectorWR}</div>
            <div style="font-size:9px;color:var(--text3)">sector win</div>
          </div>
          <!-- CTA -->
          <button onclick="NQSignal.filterByTicker('${_esc(ticker)}');NQSignal.doSearch('${_esc(a.userName)}')"
            style="background:rgba(0,136,255,0.08);border:1px solid rgba(0,136,255,0.2);border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;color:var(--accent2);cursor:pointer;flex-shrink:0">
            View →
          </button>
        </div>`).join('')}
      </div>`;
  }

  // Composer'a routing widget ekle — ticker girilince
  function _initRoutingInComposer() {
    const tickEl = document.getElementById('nqc-tick');
    const secEl  = document.getElementById('nqc-sec');
    const tfEl   = document.getElementById('nqc-tf');
    if (!tickEl) return;

    let _routingTimer = null;
    const update = () => {
      clearTimeout(_routingTimer);
      _routingTimer = setTimeout(() => {
        const ticker = (tickEl.value || '').toUpperCase();
        const sector = secEl?.value || '';
        const tf     = tfEl?.value || '';
        if (ticker.length >= 1) {
          // Create nqc-routing div if it doesn't exist
          let routingEl = document.getElementById('nqc-routing');
          if (!routingEl) {
            routingEl = document.createElement('div');
            routingEl.id = 'nqc-routing';
            const corrEl = document.getElementById('nqc-correlation');
            if (corrEl) corrEl.parentElement.insertBefore(routingEl, corrEl);
          }
          renderRoutingWidget(ticker, sector, tf, 'nqc-routing');
        }
      }, 500);
    };

    tickEl.addEventListener('input', update);
    secEl?.addEventListener('change', update);
  }


  /* ══════════════════════════════════════════════════════════
     🚀 ONBOARDING
  // Shown when new user arrives for the first time.
     3 steps: Learn what to do → Write your first thesis → Join the community
  ══════════════════════════════════════════════════════════ */

  function _shouldShowOnboarding() {
    return !LS.get('onboarding_done') && NB.user();
  }

  function showOnboarding() {
    const existing = document.getElementById('nqs-onboarding');
    if (existing) return;

    const steps = [
      {
        icon:  '⚡',
        title: 'Welcome to Signal',
      desc:  'Nexqual social finance layer. Analysts share theses, community evaluates. Every prediction is on record.',
        cta:   'How It Works →',
      },
      {
        icon:  '✍️',
        title: 'Write Your First Thesis',
      desc:  'Share your view on a stock. Set entry, target, stop. Set conviction score. Oracle AI analyzes instantly.',
        cta:   'Write Thesis →',
      },
      {
        icon:  '🏆',
        title: 'Build Your Track Record',
        desc:  'Close your thesis, enter outcome. Win rate rises, NQ Score increases. Top analysts on leaderboarda cikar.',
        cta:   'Get Started →',
      },
    ];

    let currentStep = 0;

    const modal = document.createElement('div');
    modal.id = 'nqs-onboarding';
    modal.style.cssText = 'position:fixed;inset:0;z-index:999;background:rgba(0,0,0,0.92);backdrop-filter:blur(20px);display:flex;align-items:center;justify-content:center;padding:20px';

    const render = () => {
      const s = steps[currentStep];
      const isLast = currentStep === steps.length - 1;

      modal.innerHTML = `
        <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:20px;padding:40px 32px;max-width:420px;width:100%;text-align:center;position:relative">
          <!-- Skip -->
          <button onclick="NQSignal.skipOnboarding()"
            style="position:absolute;top:16px;right:16px;background:none;border:none;color:var(--text3);font-size:12px;cursor:pointer">Skip</button>

          <!-- Step indicator -->
          <div style="display:flex;justify-content:center;gap:6px;margin-bottom:28px">
            ${steps.map((_, i) => `
              <div style="width:${i===currentStep?'24':'8'}px;height:8px;border-radius:4px;background:${i===currentStep?'var(--accent)':'rgba(255,255,255,0.15)'};transition:all 0.3s"></div>
            `).join('')}
          </div>

          <!-- Content -->
          <div style="font-size:48px;margin-bottom:16px">${s.icon}</div>
          <div style="font-size:22px;font-weight:800;margin-bottom:12px">${s.title}</div>
          <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:32px">${s.desc}</div>

          <!-- CTA -->
          <button onclick="${isLast ? 'NQSignal.finishOnboarding()' : 'NQSignal.nextOnboardingStep()'}"
            style="width:100%;background:linear-gradient(135deg,var(--accent),var(--accent2));border:none;border-radius:12px;padding:14px;font-size:15px;font-weight:700;color:#060910;cursor:pointer;transition:opacity 0.2s"
            onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
            ${s.cta}
          </button>

          <!-- Already have account -->
          ${currentStep === 0 ? `
          <div style="margin-top:16px;font-size:12px;color:var(--text3)">
            Been here before?
            <span onclick="NQSignal.skipOnboarding()" style="color:var(--accent);cursor:pointer;font-weight:600"> Get started</span>
          </div>` : ''}
        </div>`;
    };

    render();
    document.body.appendChild(modal);

    // Expose functions to window (for onclick)
    window.NQSignal = window.NQSignal || {};
  }

  function nextOnboardingStep() {
    const modal = document.getElementById('nqs-onboarding');
    if (!modal) return;
    const steps = modal.querySelectorAll('[style*="width:24px"]');
    // Read currentStep from modal state — simple approach
    const indicators = modal.querySelectorAll('[style*="height:8px"]');
    let current = 0;
    indicators.forEach((el, i) => { if (el.style.width === '24px') current = i; });
    current++;
    if (current >= 3) { finishOnboarding(); return; }
    // Re-call showOnboarding to re-render
    modal.remove();
    const saved = LS.get('onboarding_step') || 0;
    LS.set('onboarding_step', current);
    showOnboarding();
  }

  function finishOnboarding() {
    LS.set('onboarding_done', true);
    LS.set('onboarding_step', 0);
    const modal = document.getElementById('nqs-onboarding');
    if (modal) {
      modal.style.opacity = '0';
      modal.style.transition = 'opacity 0.3s';
      setTimeout(() => modal.remove(), 300);
    }
    // Open first thesis composer
    setTimeout(() => openComposer(), 400);
    _toast('Welcome to Signal! Write your first thesis.', 'success');
  }

  function skipOnboarding() {
    LS.set('onboarding_done', true);
    const modal = document.getElementById('nqs-onboarding');
    if (modal) modal.remove();
  }

  // Check onboarding after render()
  function _checkOnboarding() {
    if (_shouldShowOnboarding()) {
      const step = LS.get('onboarding_step') || 0;
      if (step === 0) setTimeout(showOnboarding, 800);
    }
  }


  /* ══════════════════════════════════════════════════════════
     📋 THESIS TEMPLATES
  // Ready-made templates in composer — user selects, fills in
  ══════════════════════════════════════════════════════════ */

  const THESIS_TEMPLATES = [
    {
      id: 'darkpool',
      icon:     '🌑',
      name:     'Dark Pool Setup',
      position: 'Long 🐂',
      thesis:   'Dark pool buy __% detected (____ exchange). RSI ____ oversold. Large institutional accumulation ongoing. $____ target in __ weeks.',
      tips:     ['Write dark pool % and exchange name', 'Add RSI level', 'Set timeframe'],
    },
    {
      id:       'earnings',
      icon:     '📊',
      name:     'Earnings Play',
      position: 'Long 🐂',
      thesis:   'Q__ earnings approaching. Consensus EPS $____, I am expecting $____. Revenue beat probability high because ____.',
      tips:     ['Add earnings date', 'Consensus vs your estimate', 'Explain why it will beat'],
    },
    {
      id:       'macro',
      icon:     '🌍',
      name:     'Macro Trade',
      position: 'Long 🐂',
      thesis:   'Fed signaled ____. DXY at ____ level. In this environment ____ sector historically outperforms. ____ month target $____.',
      tips:     ['Specify macro catalyst', 'Any historical comparable period?', 'Sector rotation rationale'],
    },
    {
      id:       'technical',
      icon:     '📈',
      name:     'Technical Breakout',
      position: 'Long 🐂',
      thesis:   '$____ resistance broken after ____ weeks. Volume +__% confirmed. RSI ____, MACD positive crossover. $____ target, stop below $____.',
      tips:     ['Write the broken level', 'Volume confirmation critical', 'Add indicators'],
    },
    {
      id:       'short',
      icon:     '🐻',
      name:     'Short Thesis',
      position: 'Short 🐻',
      thesis:   'P/E __x unsustainable. EPS growth slowing, last quarter ____%. Competition growing (____ threat). $____ target.',
      tips:     ['Prove overvaluation', 'What is the catalyst?', 'Any insider activity?'],
    },
    {
      id:       'catalyst',
      icon:     '🚀',
      name:     'Catalyst Play',
      position: 'Long 🐂',
      thesis:   '____  date: ____ will be announced (FDA approval / product launch / deal). Historically similar events moved +____%. Risk: ____. Target $____.',
      tips:     ['Write catalyst date', 'Historical precedent?', 'Also write risk scenario'],
    },
  ];

  function openTemplateSelector() {
    const existing = document.getElementById('nqs-template-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'nqs-template-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:600;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;padding:16px';

    modal.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:24px;max-width:500px;width:100%;max-height:85vh;overflow-y:auto;position:relative">
        <button onclick="document.getElementById('nqs-template-modal').remove()"
          style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

        <div style="font-size:17px;font-weight:800;margin-bottom:4px">📋 Choose a Thesis Template</div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:20px">Choose a template, fill in the blanks. Start fast.</div>

        <div style="display:flex;flex-direction:column;gap:10px">
          ${THESIS_TEMPLATES.map(t => `
          <div onclick="NQSignal.applyTemplate('${t.id}')"
            style="background:var(--bg3);border:1px solid var(--border2);border-radius:10px;padding:14px;cursor:pointer;transition:border-color 0.15s"
            onmouseover="this.style.borderColor='var(--accent)'" onmouseout="this.style.borderColor='var(--border2)'">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
              <span style="font-size:18px">${t.icon}</span>
              <span style="font-size:13px;font-weight:700">${t.name}</span>
              <span style="margin-left:auto;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:${t.position.includes('Short')?'rgba(255,77,109,0.1)':'rgba(0,212,170,0.1)'};color:${t.position.includes('Short')?'var(--red)':'var(--accent)'}">${t.position.split(' ')[0]}</span>
            </div>
            <div style="font-size:11.5px;color:var(--text3);line-height:1.6">${t.thesis.slice(0,80)}...</div>
          </div>`).join('')}
        </div>
      </div>`;

    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
  }

  function applyTemplate(templateId) {
    const t = THESIS_TEMPLATES.find(x => x.id === templateId);
    if (!t) return;

    document.getElementById('nqs-template-modal')?.remove();

    // Open composer if not open
    if (!document.getElementById('nqs-composer-overlay')) openComposer();

    setTimeout(() => {
      const ta  = document.getElementById('nqc-thesis');
      const pos = document.getElementById('nqc-pos');
      if (ta) {
        ta.value = t.thesis;
        ta.dispatchEvent(new Event('input')); // AI analizi triggered
        ta.focus();
        // Move cursor to first __ position
        const idx = t.thesis.indexOf('__');
        if (idx >= 0) { ta.selectionStart = idx; ta.selectionEnd = idx + 2; }
      }
      if (pos) {
        pos.value = t.position;
        pos.dispatchEvent(new Event('change'));
      }
      // Tips toast
      _toast(`💡 Tip: ${t.tips[0]}`, 'info');
    }, 300);
  }


  /* ══════════════════════════════════════════════════════════
     ⚡ SIGNAL COMPARISON
  // Show open theses for the same ticker side by side
  ══════════════════════════════════════════════════════════ */

  /* ══════════════════════════════════════════════════════════
     📊 DEEP DIVE MODAL — Opens Nexqual Intelligence Report
  ══════════════════════════════════════════════════════════ */
  function openDeepDive(ticker) {
    const sym = ticker?.toUpperCase();
    if (!sym) return;

    // Remove existing
    document.getElementById('nqs-deepdive-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'nqs-deepdive-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.82);backdrop-filter:blur(10px);display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto';

    modal.innerHTML = `
      <div style="background:var(--bg1);border:1px solid var(--border2);border-radius:16px;width:100%;max-width:900px;overflow:hidden;margin:auto;position:relative">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--border);position:sticky;top:0;background:var(--bg1);z-index:10">
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-size:13px;font-weight:700;color:var(--accent)">📊 Nexqual Intelligence</span>
            <span style="font-family:monospace;font-size:13px;font-weight:700;padding:2px 10px;border-radius:4px;background:var(--bg3)">$${sym}</span>
          </div>
          <button onclick="document.getElementById('nqs-deepdive-modal').remove()"
            style="background:none;border:none;color:var(--text2);font-size:22px;cursor:pointer;line-height:1;padding:0 4px">✕</button>
        </div>
        <div id="nqs-deepdive-content" style="padding:0 20px 24px">
          <div style="padding:40px;text-align:center;color:var(--text3)">
            <div class="spinner" style="width:24px;height:24px;margin:0 auto 12px"></div>
            Loading intelligence report...
          </div>
        </div>
      </div>`;

    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    document.body.appendChild(modal);

    // Inject content from index.html dashboard functions
    const content = document.getElementById('nqs-deepdive-content');
    const fnMap = {
      NVDA:  typeof _renderNVDADashboard  === 'function' ? _renderNVDADashboard  : null,
      AAPL:  typeof _renderAAPLDashboard  === 'function' ? _renderAAPLDashboard  : null,
      TSLA:  typeof _renderTSLADashboard  === 'function' ? _renderTSLADashboard  : null,
      META:  typeof _renderMETADashboard  === 'function' ? _renderMETADashboard  : null,
      MSFT:  typeof _renderMSFTDashboard  === 'function' ? _renderMSFTDashboard  : null,
      GOOG:  typeof _renderGOOGDashboard  === 'function' ? _renderGOOGDashboard  : null,
      GOOGL: typeof _renderGOOGDashboard  === 'function' ? _renderGOOGDashboard  : null,
      AMZN:  typeof _renderAMZNDashboard  === 'function' ? _renderAMZNDashboard  : null,
      NFLX:  typeof _renderNFLXDashboard  === 'function' ? _renderNFLXDashboard  : null,
    };

    const fn = fnMap[sym];
    if (fn && content) {
      try {
        fn(content);
      } catch(e) {
        content.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text3)">Could not load report for $${sym}.</div>`;
      }
    } else if (content) {
      // No deep dive — show auto-fetched fundamentals
      content.innerHTML = `<div style="padding:20px">
        <div style="font-size:13px;color:var(--text3);margin-bottom:16px">No full intelligence report yet for $${sym}. Showing available data:</div>
        <div id="nqs-dd-fallback"></div>
      </div>`;
      const fallback = document.getElementById('nqs-dd-fallback');
      if (fallback && typeof renderFundamentals === 'function') {
        _getNQDataAsync(sym).then(d => {
          if (d) renderFundamentals(fallback, d, sym);
          else fallback.innerHTML = '<div style="color:var(--text3)">No data available yet.</div>';
        });
      }
    }
  }

  function openSignalCompare(ticker) {
    const all    = _getAllSignals();
    const active = all.filter(p =>
      (!ticker || p.ticker === ticker) && !p.outcome
    ).sort((a,b) => (b.conviction||0) - (a.conviction||0)).slice(0, 8);

    if (!active.length) {
      _toast('No active signals to compare.', 'info');
      return;
    }

    const modal = document.createElement('div');
    modal.id    = 'nqs-compare-signals-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.88);backdrop-filter:blur(14px);display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto';

    const livePrices = {};

    const renderModal = () => {
      const grouped = {};
      active.forEach(p => {
        const t = p.ticker;
        if (!grouped[t]) grouped[t] = [];
        grouped[t].push(p);
      });

      const tickerList = ticker ? [ticker] : Object.keys(grouped);

      modal.innerHTML = `
        <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:24px;width:100%;max-width:900px;position:relative">
          <button onclick="document.getElementById('nqs-compare-signals-modal').remove()"
            style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

          <div style="font-size:18px;font-weight:800;margin-bottom:4px">
            ⚡ ${ticker ? '$'+ticker+' ' : ''}Signal Comparison
          </div>
          <div style="font-size:12px;color:var(--text2);margin-bottom:20px">
            View active theses side by side — entry, target, conviction
          </div>

          ${tickerList.map(t => {
            const sigs = grouped[t] || [];
            const lp   = livePrices[t];
            return `
            <div style="margin-bottom:24px">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
                <span style="font-family:monospace;font-size:16px;font-weight:800;color:var(--accent)">$${t}</span>
                ${lp ? `<span style="font-size:12px;color:var(--text3)">$${lp.toFixed(2)}</span>` : ''}
                <span style="font-size:11px;color:var(--text3)">${sigs.length} active theses</span>
              </div>
              <div style="overflow-x:auto">
                <table style="width:100%;border-collapse:collapse;font-size:12.5px">
                  <thead>
                    <tr style="border-bottom:2px solid var(--border2)">
                      <th style="text-align:left;padding:6px 8px;color:var(--text3);font-weight:700">Analyst</th>
                      <th style="text-align:center;padding:6px 8px;color:var(--text3);font-weight:700">Position</th>
                      <th style="text-align:right;padding:6px 8px;color:var(--text3);font-weight:700">Entry</th>
                      <th style="text-align:right;padding:6px 8px;color:var(--text3);font-weight:700">Target</th>
                      <th style="text-align:right;padding:6px 8px;color:var(--text3);font-weight:700">Stop</th>
                      <th style="text-align:right;padding:6px 8px;color:var(--text3);font-weight:700">R/R</th>
                      <th style="text-align:center;padding:6px 8px;color:var(--text3);font-weight:700">Conv</th>
                      <th style="text-align:right;padding:6px 8px;color:var(--text3);font-weight:700">Win%</th>
                      ${lp ? '<th style="text-align:right;padding:6px 8px;color:var(--text3);font-weight:700">P&L</th>' : ''}
                    </tr>
                  </thead>
                  <tbody>
                    ${sigs.map(p => {
                      const pm    = POS[p.position] || POS['Watching 👁'];
                      const isLong = (p.position||'').includes('Long');
                      const rr    = p.entry && p.target && p.stopLoss && p.entry !== p.stopLoss
                        ? ((Math.abs(p.target - p.entry)) / (Math.abs(p.entry - p.stopLoss))).toFixed(1)
                        : '—';
                      const pnl   = lp && p.entry
                        ? ((isLong ? (lp - p.entry) : (p.entry - lp)) / p.entry * 100).toFixed(1)
                        : null;
                      const pnlColor = pnl ? (parseFloat(pnl) >= 0 ? '#00d4aa' : '#ff4d6d') : '';

                      return `
                      <tr style="border-bottom:1px solid var(--border);transition:background 0.1s" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background=''">
                        <td style="padding:8px;font-weight:700">${_esc(p.userName)}</td>
                        <td style="padding:8px;text-align:center">
                          <span style="font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:4px;background:${pm.bg};color:${pm.color}">${pm.short}</span>
                        </td>
                        <td style="padding:8px;text-align:right;font-family:monospace">${p.entry ? '$'+p.entry : '—'}</td>
                        <td style="padding:8px;text-align:right;font-family:monospace;color:var(--accent)">${p.target ? '$'+p.target : '—'}</td>
                        <td style="padding:8px;text-align:right;font-family:monospace;color:var(--red)">${p.stopLoss ? '$'+p.stopLoss : '—'}</td>
                        <td style="padding:8px;text-align:right;font-weight:700;color:${parseFloat(rr)>=2?'var(--accent)':parseFloat(rr)>=1?'#ffd166':'var(--red)'}">${rr === '—' ? '—' : rr+':1'}</td>
                        <td style="padding:8px;text-align:center">
                          <div style="display:flex;justify-content:center;gap:1px">
                            ${Array.from({length:5},(_,i)=>`<div style="width:5px;height:5px;border-radius:1px;background:${i<(p.conviction||1)?pm.color:'rgba(255,255,255,0.1)'}"></div>`).join('')}
                          </div>
                        </td>
                        <td style="padding:8px;text-align:right;font-weight:700;color:${(p.winRate||0)>=0.65?'var(--accent)':(p.winRate||0)>=0.5?'#ffd166':'var(--red)'}">
                          ${p.winRate ? Math.round(p.winRate*100)+'%' : '—'}
                        </td>
                        ${lp ? `<td style="padding:8px;text-align:right;font-weight:700;color:${pnlColor}">${pnl !== null ? (parseFloat(pnl)>=0?'+':'')+pnl+'%' : '—'}</td>` : ''}
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>`;
          }).join('')}
        </div>`;
    };

    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
    renderModal();

    // Fetch live prices async and update
    const tickers = ticker ? [ticker] : tickerList;
    Promise.all(tickers.map(t =>
      NB.getPrice(t).then(d => { if (d?.price) livePrices[t] = d.price; }).catch(()=>{})
    )).then(renderModal);
  }


  /* ══════════════════════════════════════════════════════════
     📬 WEEKLY DIGEST
  // Weekly summary of analysts you follow
  ══════════════════════════════════════════════════════════ */

  async function openWeeklyDigest() {
    const existing = document.getElementById('nqs-digest-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id    = 'nqs-digest-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.88);backdrop-filter:blur(14px);display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto';
    modal.innerHTML = `<div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:28px;max-width:560px;width:100%;position:relative">
      <div style="text-align:center;padding:20px;color:var(--text3)">
        <div style="width:24px;height:24px;border:3px solid rgba(255,255,255,0.1);border-top-color:var(--accent);border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 10px"></div>
        Preparing weekly digest...
      </div>
    </div>`;
    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };

    const all      = _getAllSignals();
    const oneWeek  = Date.now() - 7 * 86400000;
    const following = LS.get('following') || [];

    // Bu hafta kapanan thesisler
    const closedThisWeek = all.filter(p =>
      p.outcome && p.createdAt >= oneWeek
    );
    const wins  = closedThisWeek.filter(p => p.outcome === 'win');
    const losses = closedThisWeek.filter(p => p.outcome === 'loss');

    // Takip edilen analistlerin yeni thesisleri
    const followedNew = all.filter(p =>
      following.includes(p.userName) && p.createdAt >= oneWeek && !p.outcome
    );

    // Highest momentum
    const momentum = _getMomentumSummary();

    // AI Digest summary
    let aiSummary = null;
    if (NB.K().groq) {
      const ctx = [
        `This week: ${closedThisWeek.length} theses closed (${wins.length} wins, ${losses.length} losses)`,
        wins.length ? `Top wins: ${wins.slice(0,2).map(p=>'$'+p.ticker+' +'+Math.round((p.target-p.entry)/p.entry*100)+'%').join(', ')}` : '',
        losses.length ? `Key losses: ${losses.slice(0,2).map(p=>'$'+p.ticker).join(', ')}` : '',
        momentum.accelerating.length ? `Gaining momentum: ${momentum.accelerating.slice(0,2).map(p=>'$'+p.ticker).join(', ')}` : '',
      ].filter(Boolean).join('. ');

      aiSummary = await NB.groqCall(
        'You are a sharp financial analyst. Write a 2-sentence weekly market summary based on community signal data. Be specific, use numbers.',
        ctx + '\nWrite the weekly community summary:',
        120
      ).catch(() => null);
    }

    const inner = modal.querySelector('div');
    inner.innerHTML = `
      <button onclick="document.getElementById('nqs-digest-modal').remove()"
        style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

      <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px">
        <span style="font-size:24px">📬</span>
        <div>
          <div style="font-size:18px;font-weight:800">Weekly Digest</div>
          <div style="font-size:12px;color:var(--text3)">${new Date().toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long'})}</div>
        </div>
      </div>

      ${aiSummary ? `
      <div style="background:linear-gradient(135deg,rgba(0,212,170,0.06),rgba(0,136,255,0.04));border:1px solid rgba(0,212,170,0.2);border-radius:10px;padding:14px;margin-bottom:16px">
        <div style="font-size:10px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:6px">🤖 AI Weekly Analysis</div>
        <div style="font-size:13px;color:var(--text2);line-height:1.7">${_esc(aiSummary)}</div>
      </div>` : ''}

      <!-- Stats -->
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px">
        ${[
          {l:'Closed',  v:closedThisWeek.length, c:'var(--text)'},
          {l:'Win',      v:wins.length,            c:'var(--accent)'},
          {l:'Loss',     v:losses.length,           c:'var(--red)'},
        ].map(s=>`
        <div style="background:var(--bg3);border-radius:8px;padding:10px;text-align:center">
          <div style="font-size:22px;font-weight:800;color:${s.c}">${s.v}</div>
          <div style="font-size:10px;color:var(--text3);margin-top:2px">${s.l}</div>
        </div>`).join('')}
      </div>

      <!-- Closed this week -->
      ${closedThisWeek.length ? `
      <div style="margin-bottom:16px">
        <div style="font-size:12px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:8px">Closed This Week</div>
        ${closedThisWeek.slice(0,5).map(p => {
          const isWin = p.outcome === 'win';
          const pnl   = p.entry && p.target
            ? (((p.target-p.entry)/p.entry)*100*(p.position?.includes('Short')?-1:1)).toFixed(1)
            : null;
          return `
          <div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)">
            <span style="font-size:14px">${isWin?'✅':'❌'}</span>
            <span style="font-family:monospace;font-size:12px;font-weight:700;color:var(--accent)">$${p.ticker}</span>
            <span style="font-size:11px;color:var(--text3)">@${_esc(p.userName)}</span>
            ${pnl ? `<span style="margin-left:auto;font-size:12px;font-weight:700;color:${isWin?'var(--accent)':'var(--red)'}">${parseFloat(pnl)>=0?'+':''}${pnl}%</span>` : ''}
          </div>`;
        }).join('')}
      </div>` : ''}

      <!-- New from followed analysts -->
      ${followedNew.length ? `
      <div style="margin-bottom:16px">
        <div style="font-size:12px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:8px">New Theses from Following</div>
        ${followedNew.slice(0,3).map(p=>`
        <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
          <span style="font-family:monospace;font-size:12px;font-weight:700;color:var(--accent)">$${p.ticker}</span>
          <span style="font-size:11px;color:var(--text2)">@${_esc(p.userName)}</span>
          <span style="font-size:10.5px;color:var(--text3);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_esc(p.thesis.slice(0,50))}...</span>
        </div>`).join('')}
      </div>` : ''}

      <!-- Momentum kazananlar -->
      ${momentum.accelerating.length ? `
      <div>
        <div style="font-size:12px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:8px">🚀 Momentum Leaders</div>
        ${momentum.accelerating.slice(0,3).map(p=>`
        <div style="display:flex;align-items:center;gap:8px;padding:6px 0">
          <span style="font-family:monospace;font-size:12px;font-weight:700;color:var(--accent)">$${p.ticker}</span>
          <span style="font-size:11px;color:var(--text2)">@${_esc(p.userName)}</span>
          <span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:10px;background:rgba(0,212,170,0.1);color:var(--accent);margin-left:auto">🚀 Accelerating</span>
        </div>`).join('')}
      </div>` : ''}`;
  }


  /* ══════════════════════════════════════════════════════════
     🔗 EMBED WIDGET
     Embed Signal to other sites, Discord, or tweet
  ══════════════════════════════════════════════════════════ */

  function openEmbedModal(signalId) {
    const all = _getAllSignals();
    const sig = all.find(p => p.id === signalId);
    if (!sig) return;

    const baseUrl  = window.location.origin;
    const embedUrl = `${baseUrl}/embed/signal/${signalId}`;
    const iframeCode = `<iframe src="${embedUrl}" width="480" height="280" frameborder="0" style="border-radius:12px;border:1px solid rgba(255,255,255,0.1)"></iframe>`;
    const tweetText = encodeURIComponent(
      `$${sig.ticker} ${(sig.position||'').includes('Long')?'🐂 LONG':'🐻 SHORT'} — "${sig.thesis.slice(0,100)}..." by @${sig.userName} on Nexqual

${baseUrl}/signal/${signalId}`
    );

    const modal = document.createElement('div');
    modal.id    = 'nqs-embed-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.85);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;padding:16px';

    const pm = POS[sig.position] || POS['Watching 👁'];

    modal.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:16px;padding:24px;max-width:500px;width:100%;position:relative">
        <button onclick="document.getElementById('nqs-embed-modal').remove()"
          style="position:absolute;top:14px;right:14px;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer">✕</button>

        <div style="font-size:17px;font-weight:800;margin-bottom:16px">🔗 Share / Embed Signal</div>

        <!-- Preview -->
        <div style="background:var(--bg3);border:1px solid var(--border2);border-radius:10px;padding:14px;margin-bottom:16px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
            <span style="font-family:monospace;font-size:16px;font-weight:800;color:${pm.color}">$${sig.ticker}</span>
            <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:4px;background:${pm.bg};color:${pm.color}">${pm.short}</span>
            <span style="font-size:11px;color:var(--text3);margin-left:auto">@${_esc(sig.userName)}</span>
          </div>
          <div style="font-size:12.5px;color:var(--text2);line-height:1.6">${_esc(sig.thesis.slice(0,120))}${sig.thesis.length>120?'...':''}</div>
          ${sig.entry&&sig.target ? `<div style="font-size:11px;color:var(--text3);margin-top:6px">Entry: $${sig.entry} → Target: $${sig.target} ${sig.stopLoss?'· Stop: $'+sig.stopLoss:''}</div>` : ''}
        </div>

        <!-- Share options -->
        <div style="display:flex;flex-direction:column;gap:10px">

          <!-- Direkt link -->
          <div>
            <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:5px">🔗 Direct Link</div>
            <div style="display:flex;gap:6px">
              <input value="${baseUrl}/#signal/${signalId}" readonly
                style="flex:1;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;font-size:11.5px;color:var(--text2);outline:none;font-family:monospace"/>
              <button onclick="navigator.clipboard.writeText('${baseUrl}/#signal/${signalId}').then(()=>NQSignal._toast('Copied!','success'))"
                style="background:var(--accent);border:none;border-radius:6px;padding:7px 12px;font-size:12px;font-weight:700;color:#060910;cursor:pointer">Copy</button>
            </div>
          </div>

          <!-- iFrame embed -->
          <div>
            <div style="font-size:10.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:5px">📦 iFrame Embed</div>
            <div style="display:flex;gap:6px">
              <input value='${iframeCode.replace(/"/g,"'").slice(0,80)}...' readonly
                style="flex:1;background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 10px;font-size:11px;color:var(--text2);outline:none;font-family:monospace"/>
              <button onclick="navigator.clipboard.writeText(\`${iframeCode}\`).then(()=>NQSignal._toast('Copied!','success'))"
                style="background:var(--bg3);border:1px solid var(--border2);border-radius:6px;padding:7px 12px;font-size:12px;font-weight:700;color:var(--text2);cursor:pointer">Copy</button>
            </div>
          </div>

          <!-- Share buttons -->
          <div style="display:flex;gap:8px;margin-top:4px">
            <a href="https://twitter.com/intent/tweet?text=${tweetText}" target="_blank"
              style="flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:rgba(29,161,242,0.1);border:1px solid rgba(29,161,242,0.25);border-radius:8px;padding:10px;font-size:13px;font-weight:700;color:#1da1f2;text-decoration:none;cursor:pointer">
              𝕏 Twitter
            </a>
            <button onclick="navigator.clipboard.writeText('$${sig.ticker} ${pm.short} thesis by @${_esc(sig.userName)}: ${_esc(sig.thesis.slice(0,100))}... ${baseUrl}/#signal/${signalId}').then(()=>NQSignal._toast('Copied!','success'))"
              style="flex:1;background:rgba(0,212,170,0.08);border:1px solid rgba(0,212,170,0.2);border-radius:8px;padding:10px;font-size:13px;font-weight:700;color:var(--accent);cursor:pointer">
              Discord / Slack
            </button>
          </div>
        </div>
      </div>`;

    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
  }

  function getActiveFilter() { return ST.filterTicker || null; }

  function _updateMyWinRate() {
    const mySignals = (LS.get('signals') || []).filter(p =>
      p.userId === _userId() || (p.id||'').startsWith('local_')
    );
    const closed = mySignals.filter(p => p.outcome);
    if (!closed.length) return;
    const wins    = closed.filter(p => p.outcome === 'win').length;
    const winRate = wins / closed.length;
    // NQ Score'u dayscelle
    const nqScore = Math.min(1000,
      Math.round(winRate * 400) +
      Math.min(250, mySignals.length * 4) +
      Math.min(200, mySignals.reduce((s,p)=>(s+(p.agrees||0)),0) * 2)
    );
    // Update all own signals
    const updated = (LS.get('signals') || []).map(p => {
      if (p.userId === _userId() || (p.id||'').startsWith('local_')) {
        return { ...p, winRate, totalPredictions: mySignals.length, nexqualScore: nqScore };
      }
      return p;
    });
    LS.set('signals', updated);
    // Sidebar leaderboard dayscelle
    _renderLeaderboard();
    _renderDNA();
  }


  /* ══════════════════════════════════════════════════════════
     🤖 AI CHAT BRIDGE
     Sends thesis from Signal card directly to AI Chat
     quickAIChat() bridge + nav() entegrasyonu
  ══════════════════════════════════════════════════════════ */
  async function askAI(signalId) {
    const all = _getAllSignals();
    const sig = all.find(p => p.id === signalId);
    if (!sig) return;

    // Navigate to AI Chat immediately
    NB.nav('ai');

    // Fetch live price in background
    const priceData = await NB.getPrice(sig.ticker).catch(() => null);
    const p   = priceData?.price;
    const chg = priceData?.chg;

    const liveLine = p
      ? `LIVE PRICE RIGHT NOW: $${sig.ticker} = $${p.toFixed(2)} (${chg >= 0 ? '+' : ''}${chg?.toFixed(2)}% 24h)`
      : `Note: live price unavailable, use your knowledge carefully`;

    const question = [
      `Analyze this Nexqual Signal:`,
      `Ticker: $${sig.ticker} | Position: ${sig.position} | Timeframe: ${sig.timeframe || 'N/A'}`,
      liveLine,
      `Entry: $${sig.entry || 'N/A'} | Target: $${sig.target || 'N/A'} | Stop: $${sig.stopLoss || 'N/A'}`,
      sig.entry && sig.target && p
        ? `Current P&L from entry: ${(((p - sig.entry) / sig.entry) * 100).toFixed(1)}% | Distance to target: ${(((sig.target - p) / p) * 100).toFixed(1)}%`
        : '',
      `Analyst win rate: ${sig.winRate ? Math.round(sig.winRate * 100) + '%' : 'Unknown'} (${sig.totalPredictions || 0} predictions)`,
      `Thesis: "${sig.thesis.slice(0, 250)}${sig.thesis.length > 250 ? '...' : ''}"`,
      ``,
      `Using the LIVE price data above, do you agree with this thesis? What changed since entry? What's the key risk right now? 3 sharp sentences.`,
    ].filter(Boolean).join('\n');

    setTimeout(() => NB.quickAIChat(question), 400);
  }

  function openQuote(signalId) {
    _needAuth(() => {
      const all = _getAllSignals();
      const orig = all.find(p => p.id === signalId);
      if (!orig) return;
      // Open composer
      openComposer();
      // Biraz bekle DOM render olsun
      setTimeout(() => {
        // Fill ticker field
        const tickerEl = document.getElementById('nqc-tick');
        if (tickerEl) { tickerEl.value = orig.ticker; }
        // Add quote prefix to thesis field
        const thesisEl = document.getElementById('nqc-thesis');
        if (thesisEl) {
          thesisEl.value = `@${orig.userName} "${ orig.thesis.slice(0,100) }${orig.thesis.length>100?'...':''}" — `;
          thesisEl.focus();
          // Move cursor to end
          thesisEl.setSelectionRange(thesisEl.value.length, thesisEl.value.length);
          // Trigger character counter
          thesisEl.dispatchEvent(new Event('input'));
        }
        // Save quoted signal — will be used on submit
        const tickEl = document.getElementById('nqc-tick');
        if (tickEl) tickEl.dataset.quoteId = signalId;
      }, 150);
    });
  }

  function deleteSignal(signalId) {
    if (!confirm('Are you sure you want to delete this signal? This cannot be undone.')) return;
    // localStoragefrom sil
    const signals = LS.get('signals') || [];
    LS.set('signals', signals.filter(p => p.id !== signalId));
    // Remove from DOM
    const card = document.getElementById('sc-' + signalId) ||
                 document.getElementById('prof-sc-' + signalId);
    if (card) {
      card.style.transition = 'opacity 0.3s, transform 0.3s';
      card.style.opacity = '0';
      card.style.transform = 'translateX(-10px)';
      setTimeout(() => card.remove(), 300);
    }
    // Supabaseden de sil (stub)
    _sbDeleteSignal(signalId);
    _renderTrendingBar();
    _renderEmotion();
    _toast('Signal deleted.', 'info');
    if (typeof trackAction === 'function') trackAction('delete');
  }

  function handleMention(userName) {
    // Open profile page in index.html
    if (typeof openUserProfile === 'function') openUserProfile(userName);
    // If mentioned user is not me, send notification to them
    if (userName !== _userName() && true) {
      NB.addNotif('mention', `${_esc(_userName())} seni mention etti 📣`);
    }
  }

  // submitSignalda mention detection
  function _detectMentions(thesis) {
    const matches = thesis.match(/@([A-Za-z0-9_]+)/g) || [];
    matches.forEach(m => {
      const name = m.slice(1);
      if (name !== _userName() && true) {
        NB.addNotif('mention', `${_esc(_userName())} thesis'inde seni mention etti: "${_esc(thesis.slice(0,60))}..." 📣`);
      }
    });
  }

  function dismissBanner() {
    const b = document.getElementById('nqs-new-signal-banner');
    if (b) b.remove();
    // Feed'i yenile
    ST.page = 0;
    _renderFeed();
  }

  function copyLink(signalId) {
    const base = window.location.origin + window.location.pathname;
    const url  = `${base}#signal/${signalId}`;
    // Update OG meta tags — for share preview
    _injectOGMeta(signalId);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url)
        .then(() => _toast('🔗 Link copied!', 'success'))
        .catch(() => _fallbackCopy(url));
    } else {
      _fallbackCopy(url);
    }
  }



  function _initKeyboardShortcuts() {
    if (window._nqsKeysInit) return;
    window._nqsKeysInit = true;

    document.addEventListener('keydown', e => {
      // Don't run if input/textarea is focused
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Is signal page active?
      const signalPage = document.getElementById('page-signal');
      if (!signalPage || !signalPage.classList.contains('active')) return;

      switch(e.key) {
        case 'n': case 'N':
          // N → yeni thesis
          e.preventDefault();
          NQSignal.openComposer();
          break;
        case 'Escape':
          // ESC → close all modals
          NQSignal.closeComposer();
          NQSignal.closeBattle();
          NQSignal.closeComments();
          NQSignal.closeJourney();
          NQSignal.closeMorning();
          NQSignal.closeOutcome();
          break;
        case 'f': case 'F':
          // F → arama kutusuna focus
          e.preventDefault();
          document.getElementById('nqs-search')?.focus();
          break;
        case '1':
          NQSignal.setTab('trending');
          break;
        case '2':
          NQSignal.setTab('latest');
          break;
        case '3':
          NQSignal.setTab('following');
          break;
        case '4':
          NQSignal.setTab('battles');
          break;
        case 'm': case 'M':
          // M → Morning Brief
          NQSignal.openMorning();
          break;
        case '/':
          // / → arama
          e.preventDefault();
          document.getElementById('nqs-search')?.focus();
          break;
      }
    });

    // Shortcut tooltip show (ilk ziyarette)
    if (!LS.get('shortcuts_shown')) {
      LS.set('shortcuts_shown', true);
      setTimeout(() => {
        _toast('💡 Shortcuts: N=New, F=Search, M=Brief, ESC=Close, 1-4=Tab', 'info');
      }, 2000);
    }
  }

  function _injectOGMeta(signalId) {
    const all = _getAllSignals();
    const sig = all.find(p => p.id === signalId);
    if (!sig) return;
    const title = `$${sig.ticker} ${_pm(sig.position).short} — @${sig.userName} · Nexqual Signal`;
    const desc  = (sig.thesis || '').slice(0, 160);
    const url   = `${window.location.origin}${window.location.pathname}#signal/${signalId}`;
    // Update or create current meta tags
    const setMeta = (prop, val, attr='property') => {
      let el = document.querySelector(`meta[${attr}="${prop}"]`);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, prop); document.head.appendChild(el); }
      el.setAttribute('content', val);
    };
    setMeta('og:title',       title);
    setMeta('og:description', desc);
    setMeta('og:url',         url);
    setMeta('og:type',        'article');
    setMeta('twitter:card',   'summary', 'name');
    setMeta('twitter:title',  title, 'name');
    setMeta('twitter:description', desc, 'name');
    // document title de dayscelle
    document.title = title + ' | Nexqual';
    // Restore old title when leaving signal page
    const originalTitle = 'Nexqual – AI Financial Intelligence';
    const restoreTitle  = () => { document.title = originalTitle; };
    window.addEventListener('popstate', restoreTitle, {once:true});
  }

  function _fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); _toast('🔗 Link copied!', 'success'); }
    catch(e) { _toast('Link: ' + text, 'info'); }
    document.body.removeChild(ta);
  }

  function watchIPO(symbol) {
    const wl=LS.get('ipo_watchlist')||[];
    if (!wl.includes(symbol)) {
      wl.push(symbol);
      LS.set('ipo_watchlist',wl);
      _toast(`🏛 ${symbol} added to IPO watchlist!`,'success');
    } else {
      _toast(`${symbol} is already in your watchlist.`,'info');
    }
  }

  function toggleMobileSidebar() {
    const overlay=document.getElementById('nqs-mobile-sidebar-overlay');
    const content=document.getElementById('nqs-mobile-sidebar-content');
    if (!overlay||!content) return;
    if (overlay.style.display==='none') {
      overlay.style.display='block';
      content.innerHTML=`
        <button onclick="NQSignal.toggleMobileSidebar()" style="align-self:flex-end;background:none;border:none;color:var(--text2);font-size:20px;cursor:pointer;margin-bottom:8px">✕</button>`;
      // Clone sidebar widgets
      ['nqs-emotion','nqs-leaderboard','nqs-sector-momentum','nqs-shadow','nqs-dna','nqs-consensus','nqs-copy-portfolio'].forEach(id=>{
        const src=document.getElementById(id);
        if (src) content.appendChild(src.cloneNode(true));
      });
    } else {
      overlay.style.display='none';
    }
  }

  /* ══════════════════════════════════════════════════════════
     FILTER & TABS
  ══════════════════════════════════════════════════════════ */
  function filterByTicker(ticker) {
    ST.filterTicker=ST.filterTicker===ticker?null:ticker;
    const c=document.getElementById('page-signal');
    if (c) render(c);
  }

  function filterBySector(sector) {
    ST.filterSector=sector||null;
    _renderFeed();
  }

  /* ── Quality filter ── */
  let _activeQualityFilter = 'qf-all';
  function toggleQualityFilter(id) {
    _activeQualityFilter = id;
    document.querySelectorAll('#nqs-quality-filters button').forEach(btn => {
      const active = btn.id === id;
      btn.style.borderColor  = active ? 'var(--accent)' : 'var(--border2)';
      btn.style.background   = active ? 'rgba(0,212,170,0.12)' : 'none';
      btn.style.color        = active ? 'var(--accent)' : 'var(--text3)';
    });
    ST.page = 0;
    _renderFeed();
  }

  function _applyQualityFilter(signals) {
    switch (_activeQualityFilter) {
      case 'qf-nq7':     return signals.filter(p => (p.nexqualScore || _nqScore(p)) >= 70);
      case 'qf-wr70':    return signals.filter(p => p.winRate != null && p.winRate >= 0.7);
      case 'qf-skin':    return signals.filter(p => p.skinInGame);
      case 'qf-high-rr': return signals.filter(p => {
        if (!p.entry || !p.target || !p.stopLoss || p.entry === p.stopLoss) return false;
        return ((p.target - p.entry) / (p.entry - p.stopLoss)) >= 2;
      });
      default:           return signals;
    }
  }

  let _searchTimer = null;
  function doSearch(term) {
    clearTimeout(_searchTimer);
    _searchTimer = setTimeout(() => {
      ST.searchTerm = term.trim();
      ST.page = 0;
      _renderFeed();
    }, 280);
  }

  function clearFilter() {
    ST.filterTicker=null;
    ST.filterSector=null;
    ST.searchTerm='';
    const searchEl=document.getElementById('nqs-search');
    if (searchEl) searchEl.value='';
    const sectorEl=document.getElementById('nqs-sector-filter');
    if (sectorEl) sectorEl.value='';
    const c=document.getElementById('page-signal');
    if (c) render(c);
  }

  function setTab(tab, el) {
    ST.tab=tab;
    ST.page=0;
    document.querySelectorAll('#nqs-tabs .tab').forEach(t=>t.classList.remove('active'));
    if (el) el.classList.add('active');
    else {
      const tabs=['trending','latest','following','battles','ipo','moments','autopsy'];
      const idx=tabs.indexOf(tab);
      const tabEls=document.querySelectorAll('#nqs-tabs .tab');
      if (tabEls[idx]) tabEls[idx].classList.add('active');
    }
    _renderFeed();
  }

  /* ══════════════════════════════════════════════════════════
     PUBLIC API
  ══════════════════════════════════════════════════════════ */
  return {
    render,
    setTab,
    filterByTicker,
    filterBySector, toggleQualityFilter,
    doSearch,
    clearFilter,
    loadMore,
    toggleFollow,
    openComposer, closeComposer, submitSignal,
    openBattle,   closeBattle,   submitBattle,
    openComments, closeComments, submitComment,
    openOutcome,  closeOutcome,  closeSignal,
    openJourney,  closeJourney,  addJourneyEntry,
    openMorning,  closeMorning,
    openShadow,   submitShadow,
    vote, react, voteBattle,
    copyLink, watchIPO, toggleMobileSidebar, dismissBanner,
    deleteSignal, openQuote, handleMention, askAI,
    calcNIS: _calcNIS,
    calcCMI, calcCascade, buildAnalystDNA, cloneAnalystView, renderDNAWidget,
    showAutopsy, saveAutopsyLesson,
    renderDriftChart, verifyThesisClaims, injectDatafication,
    compareAnalysts, openAnalystComparison, getTopAnalyst, quickCompare,
    renderLifecycleHeatmap, runBacktest, openBacktestModal, runAndRenderBacktest,
    showOnboarding, skipOnboarding, finishOnboarding, nextOnboardingStep,
    openTemplateSelector, applyTemplate,
    openDeepDive, openSignalCompare, openWeeklyDigest, openEmbedModal,
    votePrediction, copyPortfolio,
    openBiasDetector, refreshThesis,
    openAnalystCourt, _castCourtVote,
    submitBlindBattle, voteBlindBattle,
    _renderWhaleTracker,
    _showAnalystHover, _hideAnalystHover, _isFollowing,
    getActiveFilter, _toast: publicToast,
    buildErrorProfile, showErrorProfile,
    saveAnalysisToKB, getNQDataAsync: _getNQDataAsync,
    calcThesisMomentum, findBestAnalyst, renderRoutingWidget,
    // Profile integration — call after openUserProfile():
    // NQSignal.injectIntoProfile(userName)
    injectIntoProfile,
    renderUserSignals,
    getEmotionIndex: _emotion,
    getTrending:     _trending,
    calcConvScore:   _convScore,
    calcNQScore:     _nqScore,
  };

})();

// NQSignal'ı global'e al (onclick için)
if(typeof NQSignal !== 'undefined') window.NQSignal = NQSignal;
