/* ============================================================
   NEXQUAL FORUM SIGNAL INTEGRATION — forum_signal.js v1.0
   Load AFTER forum.js and forum_extensions.js

   <script src="forum.js"></script>
   <script src="forum_extensions.js"></script>
   <script src="forum_signal.js"></script>

   Features:
   1.  Signal score in cashtag popups + subforum strips
   2.  PWA / Service Worker / Push Notifications
   3.  Automod (keyword filter, spam, new account limits)
   4.  Analytics charts (Chart.js)
   5.  Symbol-aware full-text search
   6.  Post activity heatmap
   7.  Subforum sentiment tracker
   8.  Signal-boosted post ranking
   9.  Live signal feed panel
   10. Prediction vs signal accuracy comparison
============================================================ */
;(function(G){'use strict';

const NQF=G.NQForum;
function $(id){return document.getElementById(id);}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');}
function getSB(){return G.sb||null;}
function getUser(){return(G.S&&G.S.user)?G.S.user:null;}
function isMod(){const u=getUser();return u&&(u.role==='mod'||u.role==='admin');}
function toast(msg,type='info'){if(typeof G.toast==='function'){G.toast(msg,type);return;}const t=document.createElement('div');t.style.cssText=`position:fixed;bottom:24px;right:24px;z-index:9999;background:${type==='success'?'#00d4aa':type==='error'?'#ff4d6d':'#1a2230'};color:${type==='success'?'#060910':'#e8edf2'};padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;box-shadow:0 4px 24px rgba(0,0,0,.5);font-family:'Sora',sans-serif;`;t.textContent=msg;document.body.appendChild(t);setTimeout(()=>{t.style.opacity='0';setTimeout(()=>t.remove(),300);},3000);}
function timeAgo(d){if(!d)return'';const s=Math.floor((Date.now()-new Date(d))/1000);if(s<60)return`${s}s ago`;const m=Math.floor(s/60);if(m<60)return`${m}m ago`;const hr=Math.floor(m/60);if(hr<24)return`${hr}h ago`;return`${Math.floor(hr/24)}d ago`;}
function fmtNum(n){if(!n&&n!==0)return'0';if(Math.abs(n)>=1e6)return(n/1e6).toFixed(1)+'M';if(Math.abs(n)>=1e3)return(n/1e3).toFixed(1)+'K';return String(n);}

const WRK=G.NQForum?._CFG?.WRK||'https://lively-rice-aea7nexqual-proxy.ertugrulkaymaz.workers.dev';

/* ── Styles ───────────────────────────────────────────── */
(function(){
  if($('nqf-sig-styles'))return;
  const s=document.createElement('style');s.id='nqf-sig-styles';
  s.textContent=`
.nqf-sig-badge{display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:99px;font-size:10px;font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-sig-badge.bull{background:rgba(0,212,170,.15);color:var(--accent,#00d4aa);border:1px solid rgba(0,212,170,.3);}
.nqf-sig-badge.bear{background:rgba(255,77,109,.15);color:var(--red,#ff4d6d);border:1px solid rgba(255,77,109,.3);}
.nqf-sig-badge.neutral{background:rgba(255,209,102,.1);color:var(--yellow,#ffd166);border:1px solid rgba(255,209,102,.25);}
.nqf-sig-panel{margin-top:8px;padding-top:8px;border-top:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-sig-row{display:flex;align-items:center;justify-content:space-between;font-size:10.5px;margin-bottom:3px;color:var(--text2,#8b96a3);}
.nqf-sig-val{font-weight:700;font-family:'JetBrains Mono',monospace;color:var(--text,#e8edf2);}
.nqf-signal-strip{display:flex;align-items:center;gap:14px;padding:9px 14px;background:rgba(0,212,170,.04);border:1px solid rgba(0,212,170,.15);border-radius:8px;margin-bottom:10px;flex-wrap:wrap;}
.nqf-ss-score{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-ss-label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--accent,#00d4aa);}
.nqf-ss-detail{font-size:11px;color:var(--text2,#8b96a3);}
.nqf-chart-wrap{position:relative;background:var(--bg3,#131920);border-radius:10px;padding:14px;margin-bottom:12px;border:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-chart-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--text3,#4a5568);margin-bottom:10px;}
.nqf-sentiment-bar{height:8px;border-radius:99px;overflow:hidden;display:flex;margin:6px 0;}
.nqf-sent-bull{background:var(--accent,#00d4aa);transition:width .4s ease;}
.nqf-sent-bear{background:var(--red,#ff4d6d);flex:1;}
.nqf-heatmap{display:grid;grid-template-columns:repeat(26,1fr);gap:2px;margin-top:8px;}
.nqf-hm-cell{height:12px;border-radius:2px;background:var(--bg4,#1a2230);cursor:pointer;transition:transform .1s;}
.nqf-hm-cell:hover{transform:scale(1.4);}
.nqf-hm-cell.l1{background:rgba(0,212,170,.2);}
.nqf-hm-cell.l2{background:rgba(0,212,170,.4);}
.nqf-hm-cell.l3{background:rgba(0,212,170,.65);}
.nqf-hm-cell.l4{background:rgba(0,212,170,.9);}
.nqf-automod-warn{background:rgba(255,209,102,.07);border:1px solid rgba(255,209,102,.25);border-radius:8px;padding:9px 13px;font-size:12px;color:var(--yellow,#ffd166);margin-bottom:10px;}
.nqf-pwa-banner{position:fixed;bottom:0;left:0;right:0;z-index:400;background:var(--bg,#060910);border-top:1px solid var(--border2,rgba(255,255,255,.13));padding:12px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;box-shadow:0 -8px 32px rgba(0,0,0,.4);}
.nqf-signal-feed-item{padding:9px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));display:flex;align-items:flex-start;gap:9px;cursor:pointer;transition:background .12s;}
.nqf-signal-feed-item:hover{background:var(--bg3,#131920);}
.nqf-sfi-ticker{font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:700;min-width:50px;}
.nqf-sfi-desc{font-size:12px;color:var(--text2,#8b96a3);flex:1;line-height:1.5;}
.nqf-sfi-time{font-size:10.5px;color:var(--text3,#4a5568);flex-shrink:0;}
  `;
  document.head.appendChild(s);
})();

/* ═══════════════════════════════════════════════════════════
   1. SIGNAL INTEGRATION — real NQSignal data
   NQSignal public API:
     getTrending()         → [{ticker, count, bullPct}]
     getEmotionIndex(sym)  → {fp, gp, dp, label, color}
     calcCMI(sym)          → {cmi, label, color, bullPct, bearPct, sampleSize}
     getNQDataAsync(sym)   → KB object (fundamentals, thesis data)
     calcNQScore(signal)   → number
     findBestAnalyst(sym)  → {userName, winRate, totalPredictions}
     filterByTicker(sym)   → filters signal page to this ticker
═══════════════════════════════════════════════════════════ */
const Signal={
  _cache:{},
  _TTL:5*60*1000, // 5 min cache

  async get(ticker){
    const sym=(ticker||'').toUpperCase();if(!sym)return null;
    const cached=this._cache[sym];
    if(cached&&Date.now()-cached.ts<this._TTL)return cached.data;

    let data=null;

    /* ── Source 1: Real NQSignal system ── */
    if(G.NQSignal){
      try{
        /* 1. Emotion index — {fp=fear%, gp=greed/bull%, dp=doubt%, label, color} */
        const emotion=G.NQSignal.getEmotionIndex(sym);
        // gp = greed/bull percentage, fp = fear/bear percentage

        /* 2. Trending — [{ticker, count, bullPct}] */
        const trending=G.NQSignal.getTrending();
        const trend=Array.isArray(trending)?trending.find(t=>t.ticker===sym):null;

        /* 3. CMI for this ticker — {cmi, label, color, bullPct, bearPct, sampleSize} */
        const cmi=G.NQSignal.calcCMI(sym);

        /* 4. KB data — fundamentals, thesis quality */
        const kb=await G.NQSignal.getNQDataAsync(sym).catch(()=>null);

        /* 5. Best analyst for this ticker */
        const bestAnalyst=G.NQSignal.findBestAnalyst(sym);

        /* Build unified signal object */
        // Priority: CMI bullPct > trend bullPct > emotion gp
        const bullPct=cmi?.bullPct!=null
          ? Math.round(cmi.bullPct*100)
          : trend?.bullPct!=null
            ? trend.bullPct
            : emotion?.gp!=null
              ? emotion.gp
              : 50;

        const direction=bullPct>=60?'bull':bullPct<=40?'bear':'neutral';
        const signalCount=cmi?.sampleSize||trend?.count||0;
        const strength=signalCount>=10?'strong':signalCount>=4?'moderate':signalCount>=1?'weak':'—';

        // NQ Score: CMI (0-100) scaled to 0-1000
        const nqScore=cmi?.cmi!=null
          ? Math.round(cmi.cmi*10)
          : kb?.nexqualScore
            ?? null;

        data={
          ticker:sym,
          score:nqScore,
          direction,
          strength,
          bullPct:Math.round(bullPct),
          bearPct:Math.round(100-bullPct),
          signalCount,
          cmi:cmi?.cmi??null,
          cmiLabel:cmi?.label||emotion?.label||null,
          cmiColor:cmi?.color||emotion?.color||null,
          // KB extras
          peRatio:kb?.pe||kb?.peRatio||null,
          targetPrice:kb?.targetPrice||null,
          analystRating:kb?.analystRating||null,
          marketCap:kb?.marketCap||null,
          lastUpdated:kb?.updatedAt||null,
          // Best analyst
          topAnalyst:bestAnalyst?.userName||null,
          topAnalystWR:bestAnalyst?.winRate||null,
          topAnalystPreds:bestAnalyst?.totalPredictions||null,
          source:'NQSignal',
        };
      }catch(e){console.warn('[NQF→Signal] Error:',e);}
    }

    /* ── Source 2: Price momentum fallback (if NQSignal unavailable) ── */
    if(!data){
      try{
        const r=await fetch(`${WRK}/price/${sym}`);
        if(r.ok){
          const p=await r.json();const chg=p.chg||0;
          data={ticker:sym,score:Math.round(50+chg*4),direction:chg>1.5?'bull':chg<-1.5?'bear':'neutral',strength:Math.abs(chg)>3?'strong':Math.abs(chg)>1?'moderate':'weak',bullPct:Math.min(90,Math.max(10,Math.round(50+chg*3))),bearPct:Math.min(90,Math.max(10,Math.round(50-chg*3))),signalCount:0,cmi:null,cmiLabel:null,source:'price_momentum'};
        }
      }catch{}
    }

    if(data)this._cache[sym]={data,ts:Date.now()};
    return data;
  },

  scoreColor(score){
    if((score||0)>=650)return'var(--accent,#00d4aa)';
    if((score||0)>=400)return'var(--yellow,#ffd166)';
    return'var(--red,#ff4d6d)';
  },

  badge(dir,score){
    const icons={bull:'🟢',bear:'🔴',neutral:'🟡'};
    const scoreStr=score!=null?` · ${Math.round(score)}`:'' ;
    return`<span class="nqf-sig-badge ${dir||'neutral'}">${icons[dir]||'⚪'} ${(dir||'neutral').toUpperCase()}${scoreStr}</span>`;
  },

  /* Full signal panel for cashtag popup */
  panel(sig){
    if(!sig)return'';
    const c=this.scoreColor(sig.score);
    const goToSignal=`if(typeof nav==='function'){nav('signal');setTimeout(()=>G.NQSignal?.filterByTicker?.('${sig.ticker}'),350);}`;
    return`<div class="nqf-sig-panel">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:7px;flex-wrap:wrap">
        ${this.badge(sig.direction,sig.cmi)}
        ${sig.strength&&sig.strength!=='—'?`<span style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.4px">${sig.strength}</span>`:''}
        <span style="font-size:9px;background:rgba(0,212,170,.1);color:var(--accent,#00d4aa);padding:1px 5px;border-radius:3px;margin-left:auto">⚡ NQSignal</span>
      </div>
      ${sig.score!=null?`<div class="nqf-sig-row"><span class="nqf-sig-lbl">NQ Score</span><span class="nqf-sig-val" style="color:${c}">${Math.round(sig.score)}<span style="font-size:9px;color:var(--text3)">/1000</span></span></div>`:''}
      ${sig.bullPct!=null?`<div class="nqf-sig-row"><span class="nqf-sig-lbl">Community</span><span class="nqf-sig-val"><span style="color:var(--accent,#00d4aa)">🟢 ${sig.bullPct}%</span> <span style="color:var(--red,#ff4d6d)">🔴 ${sig.bearPct}%</span></span></div>`:''}
      ${sig.signalCount?`<div class="nqf-sig-row"><span class="nqf-sig-lbl">Analysts</span><span class="nqf-sig-val">${sig.signalCount} signal${sig.signalCount!==1?'s':''}</span></div>`:''}
      ${sig.targetPrice?`<div class="nqf-sig-row"><span class="nqf-sig-lbl">Target</span><span class="nqf-sig-val" style="color:var(--accent,#00d4aa)">$${parseFloat(sig.targetPrice).toFixed(2)}</span></div>`:''}
      ${sig.peRatio?`<div class="nqf-sig-row"><span class="nqf-sig-lbl">P/E</span><span class="nqf-sig-val">${parseFloat(sig.peRatio).toFixed(1)}</span></div>`:''}
      ${sig.cmiLabel?`<div class="nqf-sig-row"><span class="nqf-sig-lbl">Market Mood</span><span class="nqf-sig-val" style="font-size:10px;color:${sig.cmiColor||'var(--text)'}">${esc(sig.cmiLabel)}</span></div>`:''}
      ${sig.topAnalyst?`<div class="nqf-sig-row"><span class="nqf-sig-lbl">Top Analyst</span><span class="nqf-sig-val" style="font-size:10px"><span style="cursor:pointer;color:var(--accent,#00d4aa)" onclick="NQForum._openProfile('${esc(sig.topAnalyst)}')">${esc(sig.topAnalyst)}</span> <span style="color:var(--text3)">${sig.topAnalystWR!=null?Math.round(sig.topAnalystWR*100)+'% WR':''}</span></span></div>`:''}
      ${sig.lastUpdated?`<div style="font-size:9px;color:var(--text3);margin-top:3px">Updated ${timeAgo(sig.lastUpdated)}</div>`:''}
      <button onclick="${goToSignal}" style="width:100%;margin-top:8px;padding:5px 0;border-radius:6px;background:rgba(0,212,170,.1);border:1px solid rgba(0,212,170,.25);color:var(--accent,#00d4aa);font-size:10.5px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif">⚡ View on Signal Page →</button>
    </div>`;
  },

  async injectSubforumStrip(ticker){
    const strip=$('nqf-strip')||$('nqf-tv-strip');if(!strip)return;
    document.getElementById('nqf-signal-strip')?.remove();
    const sig=await this.get(ticker);if(!sig)return;
    const c=this.scoreColor(sig.score);
    const goToSignal=`if(typeof nav==='function'){nav('signal');setTimeout(()=>G.NQSignal?.filterByTicker?.('${ticker}'),350);}`;

    const el=document.createElement('div');el.id='nqf-signal-strip';el.className='nqf-signal-strip';
    el.innerHTML=`
      <div style="display:flex;flex-direction:column;gap:1px">
        <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--accent,#00d4aa)">⚡ NQ Signal</div>
        <div style="font-size:16px;font-weight:700;font-family:'JetBrains Mono',monospace;color:${c}">${sig.score!=null?Math.round(sig.score):'—'}<span style="font-size:10px;color:var(--text3)">/1000</span></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:3px">
        ${this.badge(sig.direction,null)}
        ${sig.cmiLabel?`<div style="font-size:10px;color:${sig.cmiColor||'var(--text3)'}">${esc(sig.cmiLabel)}</div>`:''}
      </div>
      ${sig.bullPct!=null?`<div style="display:flex;flex-direction:column;gap:2px;font-size:10px">
        <span style="color:var(--accent,#00d4aa)">🟢 Bull ${sig.bullPct}%</span>
        <span style="color:var(--red,#ff4d6d)">🔴 Bear ${sig.bearPct}%</span>
      </div>`:''}
      ${sig.signalCount?`<div style="font-size:10.5px;color:var(--text2)">${sig.signalCount} analyst${sig.signalCount!==1?'s':''}</div>`:''}
      ${sig.topAnalyst?`<div style="font-size:10.5px;color:var(--text2)">Top: <span style="color:var(--accent,#00d4aa);cursor:pointer" onclick="NQForum._openProfile('${esc(sig.topAnalyst)}')">${esc(sig.topAnalyst)}</span>${sig.topAnalystWR!=null?` <span style="color:var(--text3)">${Math.round(sig.topAnalystWR*100)}% WR</span>`:''}</div>`:''}
      <button onclick="${goToSignal}" style="margin-left:auto;padding:5px 12px;border-radius:7px;background:rgba(0,212,170,.1);border:1px solid rgba(0,212,170,.25);color:var(--accent,#00d4aa);font-size:11px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;white-space:nowrap;flex-shrink:0">⚡ View Signals</button>
    `;
    strip.parentNode?.insertBefore(el,strip.nextSibling);
  },
};
G.Signal=Signal;

/* ═══════════════════════════════════════════════════════════
   SIGNAL ↔ FORUM BRIDGE
   Bidirectional connection between signal.js and forum.js
═══════════════════════════════════════════════════════════ */
const SignalBridge={

  /* Called once when forum_signal.js loads.
     Patches NQSignal to know about the forum. */
  init(){
    if(!G.NQSignal)return;

    /* ── 1. When signal page filters by ticker,
            also show forum posts for that ticker ── */
    const _origFilter=G.NQSignal.filterByTicker;
    G.NQSignal.filterByTicker=function(ticker){
      _origFilter?.call(this,ticker);
      // Inject forum posts panel into signal page sidebar
      SignalBridge.injectForumPanel(ticker);
    };

    /* ── 2. Patch signal card cashtag click to open
            forum subforum for that ticker ── */
    document.addEventListener('click',e=>{
      const btn=e.target.closest('[data-forum-ticker]');
      if(btn){
        const ticker=btn.dataset.forumTicker;
        // Find matching subforum
        const SM=G.NQForum?._SM||{};
        const sub=Object.values(SM).find(s=>s.ticker===ticker||s.ticker===ticker+'.IS');
        if(sub){NQForum.openSub(sub.id);}
        else{if(G.Search)G.Search.open(`$${ticker}`);}
      }
    });

    /* ── 3. When a new signal is submitted on signal page,
            create a forum post automatically (optional) ── */
    const _origSubmit=G.NQSignal.submitSignal;
    if(_origSubmit){
      G.NQSignal.submitSignal=async function(...args){
        const result=await _origSubmit.apply(this,args);
        // Cross-post to forum if user opted in
        const crosspost=document.getElementById('nqs-crosspost-forum')?.checked;
        if(crosspost&&result){SignalBridge.crosspostToForum(result);}
        return result;
      };
    }

    /* ── 4. Inject "Forum Discussion" button into signal cards ── */
    new MutationObserver(()=>{
      document.querySelectorAll('.nqs-card:not([data-forum-linked])').forEach(card=>{
        card.dataset.forumLinked='1';
        const ticker=card.dataset.ticker||card.querySelector('[data-ticker]')?.dataset.ticker;
        if(!ticker)return;
        const foot=card.querySelector('.nqs-card-foot,.nqs-actions');
        if(!foot)return;
        const btn=document.createElement('button');
        btn.style.cssText='background:rgba(0,212,170,.08);border:1px solid rgba(0,212,170,.2);border-radius:6px;padding:3px 9px;font-size:10.5px;font-weight:700;color:var(--accent,#00d4aa);cursor:pointer;font-family:\'Sora\',sans-serif;margin-left:4px;';
        btn.textContent='💬 Forum';
        btn.onclick=e=>{e.stopPropagation();NQForum.open();setTimeout(()=>G.Search?.open(`$${ticker}`),300);};
        foot.appendChild(btn);
      });
    }).observe(document.body,{childList:true,subtree:true});

    console.log('[NQF Bridge] Signal ↔ Forum bridge initialized');
  },

  /* Inject a "Forum Posts" mini-panel into the signal page sidebar */
  async injectForumPanel(ticker){
    // Remove existing
    document.getElementById('nqf-signal-forum-panel')?.remove();
    const sb=getSB();if(!sb)return;
    const{data:posts}=await sb.from('forum_posts')
      .select('id,title,likes,comment_count,created_at,user_name')
      .or(`title.ilike.%$${ticker}%,body.ilike.%$${ticker}%`)
      .order('likes',{ascending:false}).limit(5);
    if(!posts?.length)return;

    // Find a sidebar or panel on the signal page to inject into
    const sidebar=document.querySelector('#nqs-sidebar,.nqs-sidebar,.signal-sidebar,[id*="sidebar"]');
    if(!sidebar)return;

    const panel=document.createElement('div');
    panel.id='nqf-signal-forum-panel';
    panel.style.cssText='background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;overflow:hidden;margin-top:12px;';
    panel.innerHTML=`
      <div style="padding:8px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--text3)">
        💬 Forum — $${esc(ticker)}
      </div>
      ${posts.map(p=>`<div style="padding:9px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));cursor:pointer;transition:background .12s" onmouseover="this.style.background='var(--bg3)'" onmouseout="this.style.background=''" onclick="NQForum.openPost(${p.id})">
        <div style="font-size:12px;font-weight:600;color:var(--text);line-height:1.4;margin-bottom:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.title)}</div>
        <div style="font-size:10.5px;color:var(--text3)">▲${p.likes||0} · 💬${p.comment_count||0} · ${timeAgo(p.created_at)}</div>
      </div>`).join('')}
      <div style="padding:8px 12px">
        <button onclick="NQForum.open();setTimeout(()=>G.Search?.open('$${esc(ticker)}'),300)" style="width:100%;padding:6px;border-radius:7px;background:rgba(0,212,170,.08);border:1px solid rgba(0,212,170,.2);color:var(--accent,#00d4aa);font-size:11.5px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif">
          View all forum posts →
        </button>
      </div>`;
    sidebar.appendChild(panel);
  },

  /* Cross-post a signal to the forum as a structured post */
  async crosspostToForum(signal){
    if(!signal?.ticker)return;
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    const SM=G.NQForum?._SM||{};
    const sub=Object.values(SM).find(s=>s.ticker===signal.ticker)||{id:'us-equities'};
    const body=`**Signal:** ${signal.position||''}\n**Thesis:** ${signal.thesis||''}\n**Entry:** $${signal.entry||'—'} | **Target:** $${signal.target||'—'} | **Stop:** $${signal.stopLoss||'—'}\n\n*Originally posted on [Signal Page](/#signal)*`;
    await sb.from('forum_posts').insert({
      user_id:u.id,user_name:u.name||u.email,
      subforum:sub.id,
      title:`[Signal] ${signal.position||''} $${signal.ticker} — ${(signal.thesis||'').slice(0,60)}`,
      body,tags:[signal.ticker,signal.position?.toLowerCase()||'signal','crosspost'],
      post_type:'dd',likes:0,dislikes:0,comment_count:0,archive_votes:0,award_count:0,
    }).catch(()=>{});
  },

  /* Add "Post to Forum" checkbox on signal composer */
  injectCrosspostCheckbox(){
    const composer=document.getElementById('nqs-composer-footer,.nqs-composer-actions');
    if(!composer||document.getElementById('nqs-crosspost-forum'))return;
    const label=document.createElement('label');
    label.style.cssText='display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text2);cursor:pointer;';
    label.innerHTML=`<input type="checkbox" id="nqs-crosspost-forum" style="cursor:pointer"/> Also post to Forum`;
    composer.prepend(label);
  },
};
G.SignalBridge=SignalBridge;

/* Init bridge when both NQSignal and NQForum are ready */
(function waitForBoth(){
  if(G.NQSignal&&G.NQForum){SignalBridge.init();return;}
  setTimeout(waitForBoth,200);
})();

/* Patch cashtag hover to include signal */
const _origCtHover=NQF?._ctHover;
if(NQF&&_origCtHover){
  NQF._ctHover=async function(ticker,el){
    await _origCtHover.call(this,ticker,el);
    // Add signal panel to popup
    const pop=el.querySelector('.nqf-ct-pop');if(!pop||!pop.dataset.l)return;
    if(pop.querySelector('.nqf-sig-panel'))return;
    const sig=await Signal.get(ticker);
    if(sig)pop.insertAdjacentHTML('beforeend',Signal.panel(sig));
  };
}

/* Patch subforum open to inject signal strip */
const _origOpenSub2=NQF?.openSub;
if(NQF&&_origOpenSub2){
  NQF.openSub=function(subId){
    _origOpenSub2.call(this,subId);
    const info=G.SM?.[subId]||G.NQForum?._SM?.[subId];
    if(info?.ticker){setTimeout(()=>Signal.injectSubforumStrip(info.ticker),600);}
  };
}

/* ═══════════════════════════════════════════════════════════
   2. PWA — Progressive Web App
═══════════════════════════════════════════════════════════ */
const PWA={
  _deferredPrompt:null,
  _swReg:null,

  async init(){
    // Register service worker
    if('serviceWorker' in navigator){
      try{
        this._swReg=await navigator.serviceWorker.register('/forum-sw.js',{scope:'/'});
        console.log('[NQF PWA] Service Worker registered');
        this._swReg.addEventListener('updatefound',()=>{
          const newWorker=this._swReg.installing;
          newWorker?.addEventListener('statechange',()=>{
            if(newWorker.state==='installed'&&navigator.serviceWorker.controller){
              this._showUpdateBanner();
            }
          });
        });
      }catch(e){console.warn('[NQF PWA] SW registration failed:',e);}
    }

    // Capture install prompt
    window.addEventListener('beforeinstallprompt',e=>{
      e.preventDefault();this._deferredPrompt=e;
      const shown=localStorage.getItem('nqf_pwa_shown');
      if(!shown)setTimeout(()=>this._showInstallBanner(),3000);
    });

    window.addEventListener('appinstalled',()=>{
      localStorage.setItem('nqf_pwa_installed','1');
      document.getElementById('nqf-pwa-banner')?.remove();
      toast('✅ Nexqual Forum installed!','success');
    });

    // Request push permission if already installed
    if(localStorage.getItem('nqf_pwa_installed'))this.requestPush();
  },

  _showInstallBanner(){
    if($('nqf-pwa-banner'))return;
    localStorage.setItem('nqf_pwa_shown','1');
    const banner=document.createElement('div');banner.id='nqf-pwa-banner';banner.className='nqf-pwa-banner';
    banner.innerHTML=`
      <div style="font-size:20px">📲</div>
      <div style="flex:1"><div class="nqf-pwa-text">Install Nexqual Forum</div><div class="nqf-pwa-sub">Get push notifications for replies, signals, and Flash Events</div></div>
      <button onclick="PWA.install()" style="padding:7px 16px;border-radius:8px;background:var(--accent,#00d4aa);color:#060910;border:none;font-size:12.5px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;">Install</button>
      <button onclick="document.getElementById('nqf-pwa-banner').remove()" style="background:none;border:none;font-size:18px;color:var(--text3);cursor:pointer;">✕</button>
    `;
    document.body.appendChild(banner);
  },

  async install(){
    if(!this._deferredPrompt){toast('Installation not available in this browser','error');return;}
    this._deferredPrompt.prompt();
    const{outcome}=await this._deferredPrompt.userChoice;
    this._deferredPrompt=null;
    document.getElementById('nqf-pwa-banner')?.remove();
    if(outcome==='accepted')toast('Installing…','success');
  },

  _showUpdateBanner(){
    if($('nqf-update-banner'))return;
    const b=document.createElement('div');b.id='nqf-update-banner';
    b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:900;background:var(--accent,#00d4aa);color:#060910;padding:8px 16px;display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;font-family:\'Sora\',sans-serif;';
    b.innerHTML=`⚡ Forum update available <button onclick="window.location.reload()" style="margin-left:8px;padding:3px 10px;border-radius:6px;background:#060910;color:var(--accent,#00d4aa);border:none;cursor:pointer;font-weight:700;font-size:12px;">Refresh</button><button onclick="this.parentElement.remove()" style="margin-left:auto;background:none;border:none;font-size:16px;cursor:pointer;">✕</button>`;
    document.body.prepend(b);
  },

  /* Push Notifications */
  async requestPush(){
    if(!('Notification' in window)||!this._swReg)return;
    if(Notification.permission==='granted'){await this._subscribePush();return;}
    if(Notification.permission==='denied')return;
    // Only ask after user interaction
    document.addEventListener('click',async()=>{
      const perm=await Notification.requestPermission();
      if(perm==='granted')await this._subscribePush();
    },{once:true});
  },

  async _subscribePush(){
    try{
      const sub=await this._swReg.pushManager.subscribe({
        userVisibleOnly:true,
        applicationServerKey:this._urlBase64ToUint8Array('BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjZJkbhIa0BZBVZ5F9oXIBVbE'),
      });
      // Save subscription to Supabase
      const sb=getSB();const u=getUser();
      if(sb&&u){await sb.from('forum_push_subscriptions').upsert({user_id:u.id,subscription:JSON.stringify(sub),updated_at:new Date().toISOString()},{onConflict:'user_id'}).catch(()=>{});}
    }catch(e){console.warn('[NQF PWA] Push subscription failed:',e);}
  },

  /* Send local notification */
  notify(title,body,icon='/icon.png',data={}){
    if(Notification.permission!=='granted')return;
    this._swReg?.showNotification(title,{body,icon,badge:'/badge.png',data,vibrate:[200,100,200]});
  },

  _urlBase64ToUint8Array(base64String){
    const padding='='.repeat((4-base64String.length%4)%4);
    const base64=(base64String+padding).replace(/-/g,'+').replace(/_/g,'/');
    const rawData=window.atob(base64);const outputArray=new Uint8Array(rawData.length);
    for(let i=0;i<rawData.length;++i)outputArray[i]=rawData.charCodeAt(i);
    return outputArray;
  },
};
G.PWA=PWA;
PWA.init();

/* ═══════════════════════════════════════════════════════════
   3. AUTOMOD
═══════════════════════════════════════════════════════════ */
const Automod={
  /* Rules — add/remove freely */
  BLOCKED_KEYWORDS:['guaranteed profit','100% win','dm me for signals','send btc','pump alert','buy now before','this will 10x','not financial advice but buy','free money','risk free'],
  SPAM_PATTERNS:[/(.)\1{6,}/,/https?:\/\/[^\s]{0,10}\.[a-z]{2,4}\/[a-z0-9]{8,}/i,],
  MIN_ACCOUNT_AGE_DAYS:0, // set to 1+ to require account age
  MIN_REP_TO_POST_LINK:10,
  MAX_LINKS_NEW_USER:1,
  SHADOW_SCORE_THRESHOLD:-50,

  /* Check a post before submission */
  check(title,body,tags){
    const text=`${title} ${body}`.toLowerCase();
    const warnings=[];let blocked=false;

    // Keyword check
    for(const kw of this.BLOCKED_KEYWORDS){
      if(text.includes(kw)){warnings.push(`Contains flagged phrase: "${kw}"`);blocked=true;}
    }

    // Spam patterns
    for(const pat of this.SPAM_PATTERNS){
      if(pat.test(text)){warnings.push('Detected spam pattern');blocked=true;break;}
    }

    // Link count for new users
    const linkCount=(body.match(/https?:\/\//g)||[]).length;
    const u=getUser();
    if(linkCount>this.MAX_LINKS_NEW_USER&&(u?.rep||0)<this.MIN_REP_TO_POST_LINK){
      warnings.push(`New accounts are limited to ${this.MAX_LINKS_NEW_USER} link per post`);blocked=true;
    }

    // Title too short
    if((title||'').length<10){warnings.push('Title too short (minimum 10 characters)');}

    // All caps title
    if(title===title.toUpperCase()&&title.length>10){warnings.push('Avoid ALL CAPS titles');}

    // Excessive exclamation
    if((title.match(/!/g)||[]).length>2){warnings.push('Avoid excessive exclamation marks');}

    return{blocked,warnings};
  },

  /* Check a comment */
  checkComment(body){
    const text=(body||'').toLowerCase();const warnings=[];let blocked=false;
    for(const kw of this.BLOCKED_KEYWORDS){if(text.includes(kw)){warnings.push(`Flagged: "${kw}"`);blocked=true;}}
    for(const pat of this.SPAM_PATTERNS){if(pat.test(body||'')){warnings.push('Spam pattern detected');blocked=true;break;}}
    if((body||'').length<3){warnings.push('Comment too short');}
    return{blocked,warnings};
  },

  /* Show warning UI in compose modal */
  showWarning(warnings){
    document.getElementById('nqf-automod-warn')?.remove();
    if(!warnings.length)return;
    const w=document.createElement('div');w.id='nqf-automod-warn';w.className='nqf-automod-warn';
    w.innerHTML=`⚠️ <strong>Automod Warning</strong><ul style="margin:5px 0 0 16px;padding:0">${warnings.map(w=>`<li style="margin-bottom:2px">${esc(w)}</li>`).join('')}</ul>`;
    document.querySelector('.nqf-mfoot')?.insertAdjacentElement('beforebegin',w);
  },

  /* Report to mod queue */
  async reportToMods(postId,reasons){
    const sb=getSB();if(!sb)return;
    await sb.from('forum_reports').insert({post_id:postId,reporter_id:null,reason:'Automod: '+reasons.join(', ')}).catch(()=>{});
  },

  /* Shadow score — computed from user behavior */
  async getShadowScore(userId){
    const sb=getSB();if(!sb)return 0;
    const{data}=await sb.from('profiles').select('shadow_score').eq('id',userId).single();
    return data?.shadow_score||0;
  },
};
G.Automod=Automod;

/* Patch submit post to run automod */
const _origSubmitPost2=NQF?._submitPost;
if(NQF&&_origSubmitPost2){
  NQF._submitPost=async function(){
    const title=($('nqf-c-title')?.value||'').trim();
    const body=($('nqf-c-body')?.value||'').trim();
    const tags=($('nqf-c-tags')?.value||'').split(',').map(t=>t.trim()).filter(Boolean);
    const{blocked,warnings}=Automod.check(title,body,tags);
    Automod.showWarning(warnings);
    if(blocked){toast('Post blocked by Automod. See warnings above.','error');return;}
    return _origSubmitPost2.call(this);
  };
}

/* Patch submit comment to run automod */
const _origCmt2=NQF?._cmt;
if(NQF&&_origCmt2){
  NQF._cmt=async function(postId){
    const body=($('nqf-cmt-inp')?.value||'').trim();
    const{blocked,warnings}=Automod.checkComment(body);
    if(blocked){toast('Comment blocked: '+warnings[0],'error');return;}
    return _origCmt2.call(this,postId);
  };
}

/* ═══════════════════════════════════════════════════════════
   4. ANALYTICS CHARTS (Chart.js)
═══════════════════════════════════════════════════════════ */
const Charts={
  _loaded:false,

  async loadChartJS(){
    if(this._loaded||window.Chart)return;
    await new Promise((res,rej)=>{
      const script=document.createElement('script');
      script.src='https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
      script.onload=()=>{this._loaded=true;res();};script.onerror=rej;
      document.head.appendChild(script);
    });
  },

  /* Post activity line chart — views + likes over time */
  async postActivity(postId,containerId){
    await this.loadChartJS();
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_post_views').select('created_at').eq('post_id',postId).gte('created_at',new Date(Date.now()-30*24*60*60*1000).toISOString()).order('created_at',{ascending:true});
    const byDay={};(data||[]).forEach(v=>{const d=v.created_at.slice(0,10);byDay[d]=(byDay[d]||0)+1;});
    const days=Array.from({length:30},(_,i)=>{const d=new Date(Date.now()-(29-i)*86400000);return d.toISOString().slice(0,10);});
    const container=document.getElementById(containerId);if(!container)return;
    container.innerHTML='<canvas id="nqf-chart-canvas" style="width:100%;height:160px"></canvas>';
    const ctx=document.getElementById('nqf-chart-canvas')?.getContext('2d');if(!ctx)return;
    new window.Chart(ctx,{
      type:'line',
      data:{labels:days.map(d=>d.slice(5)),datasets:[{label:'Views',data:days.map(d=>byDay[d]||0),borderColor:'#00d4aa',backgroundColor:'rgba(0,212,170,.1)',fill:true,tension:.4,pointRadius:2}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#4a5568',font:{size:9}},grid:{color:'rgba(255,255,255,.04)'}},y:{ticks:{color:'#4a5568',font:{size:9}},grid:{color:'rgba(255,255,255,.04)'},beginAtZero:true}}},
    });
  },

  /* Subforum post volume — bar chart by day */
  async subforumVolume(subId,containerId){
    await this.loadChartJS();
    const sb=getSB();if(!sb)return;
    const d30=new Date(Date.now()-30*86400000).toISOString();
    const{data}=await sb.from('forum_posts').select('created_at').eq('subforum',subId).gte('created_at',d30).order('created_at',{ascending:true});
    const byDay={};(data||[]).forEach(p=>{const d=p.created_at.slice(0,10);byDay[d]=(byDay[d]||0)+1;});
    const days=Array.from({length:30},(_,i)=>{const d=new Date(Date.now()-(29-i)*86400000);return d.toISOString().slice(0,10);});
    const container=document.getElementById(containerId);if(!container)return;
    container.innerHTML='<canvas style="width:100%;height:140px"></canvas>';
    const ctx=container.querySelector('canvas')?.getContext('2d');if(!ctx)return;
    new window.Chart(ctx,{
      type:'bar',
      data:{labels:days.map(d=>d.slice(5)),datasets:[{label:'Posts',data:days.map(d=>byDay[d]||0),backgroundColor:'rgba(0,136,255,.5)',borderColor:'#0088ff',borderWidth:1,borderRadius:3}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#4a5568',font:{size:9}},grid:{display:false}},y:{ticks:{color:'#4a5568',font:{size:9}},grid:{color:'rgba(255,255,255,.04)'},beginAtZero:true}}},
    });
  },

  /* Reputation growth over time — profile page */
  async repGrowth(userId,containerId){
    await this.loadChartJS();
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_rep_history').select('reputation,created_at').eq('user_id',userId).order('created_at',{ascending:true}).limit(90);
    if(!data?.length)return;
    const container=document.getElementById(containerId);if(!container)return;
    container.innerHTML='<canvas style="width:100%;height:120px"></canvas>';
    const ctx=container.querySelector('canvas')?.getContext('2d');if(!ctx)return;
    new window.Chart(ctx,{
      type:'line',
      data:{labels:data.map(d=>d.created_at.slice(5,10)),datasets:[{label:'Reputation',data:data.map(d=>d.reputation),borderColor:'#a78bfa',backgroundColor:'rgba(167,139,250,.1)',fill:true,tension:.4,pointRadius:0}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#4a5568',font:{size:9}},grid:{color:'rgba(255,255,255,.04)'}},y:{ticks:{color:'#4a5568',font:{size:9}},grid:{color:'rgba(255,255,255,.04)'}}}},
    });
  },

  /* Sentiment donut chart — bull vs bear predictions */
  async sentimentDonut(subId,containerId){
    await this.loadChartJS();
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_predictions').select('direction').eq('subforum',subId).gte('created_at',new Date(Date.now()-7*86400000).toISOString());
    if(!data?.length)return;
    const bull=data.filter(d=>d.direction==='bull').length;const bear=data.length-bull;
    const container=document.getElementById(containerId);if(!container)return;
    container.innerHTML='<canvas style="width:100%;height:140px"></canvas>';
    const ctx=container.querySelector('canvas')?.getContext('2d');if(!ctx)return;
    new window.Chart(ctx,{
      type:'doughnut',
      data:{labels:['Bull','Bear'],datasets:[{data:[bull,bear],backgroundColor:['rgba(0,212,170,.7)','rgba(255,77,109,.7)'],borderColor:['#00d4aa','#ff4d6d'],borderWidth:2}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:'#8b96a3',font:{size:11}}}}},
    });
  },

  /* Score distribution histogram */
  async scoreHistogram(subId,containerId){
    await this.loadChartJS();
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_posts').select('likes,dislikes').eq('subforum',subId).gte('created_at',new Date(Date.now()-30*86400000).toISOString());
    if(!data?.length)return;
    const bins=[-10,-5,-2,0,2,5,10,20,50,100];const counts=new Array(bins.length).fill(0);
    (data||[]).forEach(p=>{const s=(p.likes||0)-(p.dislikes||0);const idx=bins.findIndex((b,i)=>s<(bins[i+1]||Infinity)&&s>=b);if(idx>=0)counts[idx]++;});
    const container=document.getElementById(containerId);if(!container)return;
    container.innerHTML='<canvas style="width:100%;height:130px"></canvas>';
    const ctx=container.querySelector('canvas')?.getContext('2d');if(!ctx)return;
    new window.Chart(ctx,{
      type:'bar',
      data:{labels:bins.map((b,i)=>`${b}${bins[i+1]?`→${bins[i+1]}`:'+'}`),datasets:[{label:'Posts',data:counts,backgroundColor:bins.map(b=>b>=0?'rgba(0,212,170,.5)':'rgba(255,77,109,.5)'),borderColor:bins.map(b=>b>=0?'#00d4aa':'#ff4d6d'),borderWidth:1,borderRadius:3}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#4a5568',font:{size:9}},grid:{display:false}},y:{ticks:{color:'#4a5568',font:{size:9}},grid:{color:'rgba(255,255,255,.04)'},beginAtZero:true}}},
    });
  },
};
G.Charts=Charts;

/* ═══════════════════════════════════════════════════════════
   5. SYMBOL-AWARE SEARCH
   Handles $TICKER search, #tag search, @author search
   without relying on language-specific FTS dictionaries.
═══════════════════════════════════════════════════════════ */
const SymbolSearch={
  /* Parse query into structured parts */
  parse(query){
    const tokens=query.trim().split(/\s+/);
    const result={tickers:[],tags:[],authors:[],keywords:[]};
    tokens.forEach(t=>{
      if(t.startsWith('$')&&t.length>1)result.tickers.push(t.slice(1).toUpperCase());
      else if(t.startsWith('#')&&t.length>1)result.tags.push(t.slice(1).toLowerCase());
      else if(t.startsWith('@')&&t.length>1)result.authors.push(t.slice(1).toLowerCase());
      else if(t.length>1)result.keywords.push(t.toLowerCase());
    });
    return result;
  },

  /* Build Supabase query from parsed parts */
  async query(raw,extraFilters={}){
    const sb=getSB();if(!sb)return[];
    const parsed=this.parse(raw);
    let q=sb.from('forum_posts').select('*');

    // Ticker — search in title, body, and tags
    if(parsed.tickers.length){
      const tickerOr=parsed.tickers.map(t=>`title.ilike.%$${t}%,body.ilike.%$${t}%`).join(',');
      q=q.or(tickerOr);
    }

    // Tags
    if(parsed.tags.length){q=q.overlaps('tags',parsed.tags);}

    // Author
    if(parsed.authors.length){
      const authOr=parsed.authors.map(a=>`user_name.ilike.%${a}%`).join(',');
      q=q.or(authOr);
    }

    // Keywords — title + body ILIKE (works for any language)
    if(parsed.keywords.length){
      const kwOr=parsed.keywords.map(k=>`title.ilike.%${k}%,body.ilike.%${k}%`).join(',');
      q=q.or(kwOr);
    }

    // Extra filters
    if(extraFilters.subforum)q=q.eq('subforum',extraFilters.subforum);
    if(extraFilters.type)q=q.eq('post_type',extraFilters.type);
    if(extraFilters.author)q=q.ilike('user_name',`%${extraFilters.author}%`);
    if(extraFilters.from)q=q.gte('created_at',extraFilters.from);
    if(extraFilters.to)q=q.lte('created_at',extraFilters.to+'T23:59:59');
    if(extraFilters.minScore)q=q.gte('likes',extraFilters.minScore);

    const sort=extraFilters.sort||'new';
    if(sort==='top')q=q.order('likes',{ascending:false});
    else q=q.order('created_at',{ascending:false});

    q=q.limit(50);
    const{data,error}=await q;
    if(error)console.error('[NQF Search]',error);
    return data||[];
  },
};
G.SymbolSearch=SymbolSearch;

/* Patch Search.run to use SymbolSearch */
if(G.Search){
  const _origRun=G.Search.run.bind(G.Search);
  G.Search.run=async function(){
    const q=($('nqf-sq')?.value||'').trim();
    // If query has $TICKER, #tag, or @user — use SymbolSearch
    if(/[$#@]/.test(q)){
      const results=$('nqf-sr-results');const cnt=$('nqf-sr-count');
      if(results)results.innerHTML=`<div class="nqf-spin-wrap"><div class="nqf-spin"></div></div>`;
      const extra={subforum:$('nqf-sf-sub')?.value,type:$('nqf-sf-type')?.value,author:$('nqf-sf-author')?.value,from:$('nqf-sf-from')?.value,to:$('nqf-sf-to')?.value,minScore:parseInt($('nqf-sf-score')?.value||'0')||0,sort:$('nqf-sf-sort')?.value};
      const data=await SymbolSearch.query(q,extra);
      if(cnt)cnt.textContent=`${data.length} result${data.length!==1?'s':''}`;
      if(!data.length){if(results)results.innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">🔍</div><div class="nqf-empty-t">No results</div></div>`;return;}
      const parsed=SymbolSearch.parse(q);
      const highlight=(text)=>{
        let h=esc(text);
        parsed.tickers.forEach(t=>{h=h.replace(new RegExp('\\$'+t,'gi'),m=>`<mark style="background:rgba(0,212,170,.3);border-radius:2px;padding:0 2px">${m}</mark>`);});
        parsed.keywords.forEach(k=>{h=h.replace(new RegExp(k,'gi'),m=>`<mark style="background:rgba(0,136,255,.2);border-radius:2px;padding:0 2px">${m}</mark>`);});
        return h;
      };
      if(results)results.innerHTML=data.map(p=>{
        const sub=G.NQForum?._SM?.[p.subforum]||{label:p.subforum,catColor:'#8b96a3'};
        const score=(p.likes||0)-(p.dislikes||0);
        return`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;padding:14px 16px;margin-bottom:8px;cursor:pointer" onclick="NQForum.openPost(${p.id})">
          <div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap"><span style="font-size:9px;font-weight:700;padding:2px 6px;border-radius:99px;background:${sub.catColor}22;color:${sub.catColor};border:1px solid ${sub.catColor}44">${esc(sub.label)}</span><span style="font-size:11px;color:var(--text3)">${esc(p.user_name)} · ${timeAgo(p.created_at)}</span><span style="font-size:11px;color:var(--accent,#00d4aa);margin-left:auto">▲${score}</span></div>
          <div style="font-size:14px;font-weight:700;margin-bottom:5px">${highlight(p.title)}</div>
          <div style="font-size:12.5px;color:var(--text2)">${highlight((p.body||'').slice(0,180))}${p.body?.length>180?'…':''}</div>
        </div>`;
      }).join('');
    }else{
      return _origRun();
    }
  };
}

/* ═══════════════════════════════════════════════════════════
   6. POST ACTIVITY HEATMAP (GitHub-style)
═══════════════════════════════════════════════════════════ */
const Heatmap={
  async buildForUser(userId,containerId){
    const sb=getSB();if(!sb)return;
    const d26w=new Date(Date.now()-26*7*86400000).toISOString();
    const{data}=await sb.from('forum_posts').select('created_at').eq('user_id',userId).gte('created_at',d26w);
    const byDay={};(data||[]).forEach(p=>{const d=p.created_at.slice(0,10);byDay[d]=(byDay[d]||0)+1;});
    const max=Math.max(...Object.values(byDay),1);
    const container=document.getElementById(containerId);if(!container)return;
    const today=new Date();const cells=[];
    for(let i=181;i>=0;i--){
      const d=new Date(today-i*86400000);const key=d.toISOString().slice(0,10);const count=byDay[key]||0;
      const level=count===0?0:count<=max*0.25?1:count<=max*0.5?2:count<=max*0.75?3:4;
      cells.push(`<div class="nqf-hm-cell l${level}" title="${key}: ${count} posts"></div>`);
    }
    container.innerHTML=`<div class="nqf-chart-title">Post Activity — Last 6 Months</div><div class="nqf-heatmap">${cells.join('')}</div><div style="font-size:10px;color:var(--text3);margin-top:6px;text-align:right">Less <span style="display:inline-flex;gap:2px">${[0,1,2,3,4].map(l=>`<span style="width:10px;height:10px;border-radius:2px;background:${['var(--bg4,#1a2230)','rgba(0,212,170,.2)','rgba(0,212,170,.4)','rgba(0,212,170,.65)','rgba(0,212,170,.9)'][l]}"></span>`).join('')}</span> More</div>`;
  },

  async buildForSubforum(subId,containerId){
    const sb=getSB();if(!sb)return;
    const d26w=new Date(Date.now()-26*7*86400000).toISOString();
    const{data}=await sb.from('forum_posts').select('created_at').eq('subforum',subId).gte('created_at',d26w);
    const byDay={};(data||[]).forEach(p=>{const d=p.created_at.slice(0,10);byDay[d]=(byDay[d]||0)+1;});
    const max=Math.max(...Object.values(byDay),1);
    const container=document.getElementById(containerId);if(!container)return;
    const today=new Date();const cells=[];
    for(let i=181;i>=0;i--){
      const d=new Date(today-i*86400000);const key=d.toISOString().slice(0,10);const count=byDay[key]||0;
      const level=count===0?0:count<=max*0.25?1:count<=max*0.5?2:count<=max*0.75?3:4;
      cells.push(`<div class="nqf-hm-cell l${level}" title="${key}: ${count} posts"></div>`);
    }
    container.innerHTML=`<div class="nqf-chart-title">Forum Activity Heatmap</div><div class="nqf-heatmap">${cells.join('')}</div>`;
  },
};
G.Heatmap=Heatmap;

/* ═══════════════════════════════════════════════════════════
   7. SUBFORUM SENTIMENT TRACKER
   Tracks bull/bear ratio from predictions + post scores
   and shows live community sentiment per subforum.
═══════════════════════════════════════════════════════════ */
const Sentiment={
  _cache:{},

  async get(subId){
    if(this._cache[subId]&&Date.now()-this._cache[subId].ts<300000)
      return this._cache[subId].data;

    // Map subforum to ticker
    const SM=G.NQForum?._SM||G.SM||{};
    const info=SM[subId];
    const ticker=info?.ticker;

    let data=null;

    /* ── Source 1: NQSignal.getEmotionIndex (real data) ── */
    if(ticker&&G.NQSignal){
      try{
        const emotion=G.NQSignal.getEmotionIndex?.(ticker);
        if(emotion){
          const bullPct=Math.round((emotion.bullPct||0.5)*100);
          data={
            bullPct,
            bearPct:100-bullPct,
            predTotal:emotion.sampleSize||0,
            postsTotal:0,
            fear:emotion.fear||0,
            greed:emotion.greed||0,
            source:'NQSignal',
          };
        }
      }catch{}
    }

    /* ── Source 2: Supabase predictions fallback ── */
    if(!data){
      const sb=getSB();
      if(sb){
        const d7=new Date(Date.now()-7*86400000).toISOString();
        const[preds,posts]=await Promise.all([
          sb.from('forum_predictions').select('direction').eq('subforum',subId).gte('created_at',d7),
          sb.from('forum_posts').select('likes,dislikes').eq('subforum',subId).gte('created_at',d7),
        ]);
        const predBull=(preds.data||[]).filter(p=>p.direction==='bull').length;
        const predTotal=(preds.data||[]).length;
        const postsPos=(posts.data||[]).filter(p=>(p.likes||0)>(p.dislikes||0)).length;
        const postsTotal=(posts.data||[]).length;
        const bullPct=predTotal?(predBull/predTotal):postsTotal?(postsPos/postsTotal):0.5;
        data={bullPct:Math.round(bullPct*100),bearPct:Math.round((1-bullPct)*100),predTotal,postsTotal,source:'forum'};
      }
    }

    if(data)this._cache[subId]={data,ts:Date.now()};
    return data;
  },

  renderBar(sentiment){
    if(!sentiment)return'';
    const{bullPct,bearPct,predTotal}=sentiment;
    return`<div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text2);margin-bottom:4px">
        <span style="color:var(--accent,#00d4aa)">🟢 Bull ${bullPct}%</span>
        <span style="color:var(--red,#ff4d6d)">🔴 Bear ${bearPct}% (${predTotal} predictions)</span>
      </div>
      <div class="nqf-sentiment-bar">
        <div class="nqf-sent-bull" style="width:${bullPct}%"></div>
        <div class="nqf-sent-bear"></div>
      </div>
    </div>`;
  },

  async inject(subId){
    const strip=$('nqf-signal-strip')||$('nqf-strip');if(!strip)return;
    const existing=$('nqf-sentiment-row');if(existing)existing.remove();
    const data=await this.get(subId);if(!data)return;
    const el=document.createElement('div');el.id='nqf-sentiment-row';el.style.cssText='margin-bottom:10px;';
    el.innerHTML=this.renderBar(data);
    strip.parentNode?.insertBefore(el,strip.nextSibling?.nextSibling||null);
  },
};
G.Sentiment=Sentiment;

/* ═══════════════════════════════════════════════════════════
   8. SIGNAL-BOOSTED POST RANKING
   Posts mentioning tickers with strong signals get a
   visual indicator and rank boost in Hot sort.
═══════════════════════════════════════════════════════════ */
const SignalBoost={
  /* Extract tickers from post */
  extractTickers(post){
    const text=`${post.title} ${post.body}`;
    const matches=text.match(/\$([A-Z]{1,6})\b/g)||[];
    return [...new Set(matches.map(m=>m.slice(1)))];
  },

  /* Add boost indicator to post card */
  async decorateCard(postId,tickers){
    if(!tickers.length)return;
    const card=document.querySelector(`.nqf-pc[onclick*="openPost(${postId})"]`);if(!card)return;
    // Check signals for all tickers
    const signals=await Promise.all(tickers.slice(0,3).map(t=>Signal.get(t)));
    const bullish=signals.filter(s=>s?.direction==='bull'&&(s.score||0)>65);
    const bearish=signals.filter(s=>s?.direction==='bear'&&(s.score||0)<35);
    if(!bullish.length&&!bearish.length)return;
    const dir=bullish.length>=bearish.length?'bull':'bear';
    const existing=card.querySelector('.nqf-boost-badge');if(existing)return;
    const badge=document.createElement('span');
    badge.className='nqf-boost-badge';
    badge.style.cssText=`font-size:9px;font-weight:700;padding:1px 6px;border-radius:3px;background:${dir==='bull'?'rgba(0,212,170,.12)':'rgba(255,77,109,.12)'};color:${dir==='bull'?'var(--accent,#00d4aa)':'var(--red,#ff4d6d)'};border:1px solid ${dir==='bull'?'rgba(0,212,170,.25)':'rgba(255,77,109,.25)'};margin-left:4px;`;
    badge.textContent=dir==='bull'?'⚡ Signal Bull':'⚡ Signal Bear';
    const titleEl=card.querySelector('.nqf-pc-title');if(titleEl)titleEl.insertAdjacentElement('afterend',badge);
  },

  /* Decorate all visible post cards */
  async decorateAll(){
    const posts=G.ST?.posts||[];
    for(const p of posts){
      const tickers=this.extractTickers(p);
      if(tickers.length)this.decorateCard(p.id,tickers);
      await new Promise(r=>setTimeout(r,100)); // stagger to avoid rate limiting
    }
  },
};
G.SignalBoost=SignalBoost;

/* Run signal boost after posts load */
const _origLoadPosts=G.loadPosts;
// MutationObserver approach — decorates whenever post list changes
new MutationObserver(()=>{
  setTimeout(()=>SignalBoost.decorateAll(),500);
}).observe(document.body,{childList:true,subtree:true});

/* ═══════════════════════════════════════════════════════════
   9. LIVE SIGNAL FEED PANEL
   Shows latest signals from Nexqual's signal system
   in the right panel of the forum home page.
═══════════════════════════════════════════════════════════ */
const SignalFeed={
  _interval:null,

  async build(){
    const existing=$('nqf-signal-feed');if(existing)return existing;
    const el=document.createElement('div');el.className='nqf-card';el.id='nqf-signal-feed';
    el.innerHTML=`<div class="nqf-card-head">⚡ Live Signals</div>
      <div id="nqf-sfi-list" style="max-height:280px;overflow-y:auto;scrollbar-width:thin">
        <div class="nqf-spin-wrap" style="padding:20px"><div class="nqf-spin"></div></div>
      </div>
      <div style="padding:8px 12px;border-top:1px solid var(--border,rgba(255,255,255,.07))">
        <a href="#signals" style="font-size:11.5px;color:var(--accent,#00d4aa)">View all signals →</a>
      </div>`;
    await this.refresh();
    this._interval=setInterval(()=>this.refresh(),60000);
    return el;
  },

  async refresh(){
    const list=$('nqf-sfi-list');if(!list)return;
    let signals=[];

    /* Use real NQSignal trending data */
    if(G.NQSignal){
      try{
        // getTrending() returns [{ticker, count, bullPct}]
        const trending=G.NQSignal.getTrending?.()||[];
        const cmi=G.NQSignal.calcCMI?.();

        // Get full signal data for top tickers
        signals=trending.slice(0,8).map(t=>({
          ticker:t.ticker,
          score:null, // fetched separately
          direction:t.bullPct>=60?'bull':t.bullPct<=40?'bear':'neutral',
          bullPct:t.bullPct,
          bearPct:100-t.bullPct,
          signalCount:t.count,
          cmiLabel:cmi?.label,
          source:'NQSignal',
          last_signal_at:null,
        }));

        // Inject CMI at the top
        if(cmi&&list){
          const cmiEl=document.getElementById('nqf-sfi-cmi');
          if(!cmiEl){
            list.insertAdjacentHTML('beforebegin',`<div id="nqf-sfi-cmi" style="padding:8px 12px;background:rgba(0,212,170,.05);border-bottom:1px solid var(--border,rgba(255,255,255,.07))">
              <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);margin-bottom:3px">Community Market Index</div>
              <div style="display:flex;align-items:center;gap:10px">
                <span style="font-size:20px;font-weight:700;font-family:'JetBrains Mono',monospace;color:${cmi.color||'var(--accent)'}">${cmi.cmi}</span>
                <div>
                  <div style="font-size:12px;font-weight:700;color:${cmi.color||'var(--accent)'}">${cmi.label}</div>
                  <div style="font-size:10.5px;color:var(--text3)">🟢${Math.round((cmi.bullPct||0)*100)}% bull · 🔴${Math.round((cmi.bearPct||0)*100)}% bear</div>
                </div>
                <button onclick="if(typeof nav==='function')nav('signal')" style="margin-left:auto;padding:4px 10px;border-radius:6px;background:rgba(0,212,170,.1);border:1px solid rgba(0,212,170,.25);color:var(--accent,#00d4aa);font-size:10.5px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif">Open Signal →</button>
              </div>
            </div>`);
          }
        }
      }catch(e){console.warn('[NQF SignalFeed]',e);}
    }

    if(!signals.length){list.innerHTML=`<div style="padding:12px;font-size:12px;color:var(--text3);text-align:center">No signals available</div>`;return;}
    const icons={bull:'🟢',bear:'🔴',neutral:'🟡'};
    list.innerHTML=signals.map(s=>{
      const dir=s.direction||'neutral';
      const col=dir==='bull'?'var(--accent,#00d4aa)':dir==='bear'?'var(--red,#ff4d6d)':'var(--yellow,#ffd166)';
      return`<div class="nqf-signal-feed-item" onclick="if(typeof nav==='function'){nav('signal');setTimeout(()=>NQSignal?.filterByTicker?.('${esc(s.ticker)}'),300);}">
        <span class="nqf-sfi-ticker" style="color:${col}">${icons[dir]} $${esc(s.ticker)}</span>
        <div class="nqf-sfi-desc">
          ${s.bullPct!=null?`<span style="color:var(--accent,#00d4aa)">🟢${s.bullPct}%</span> <span style="color:var(--red,#ff4d6d)">🔴${s.bearPct}%</span>`:''}
          ${s.signalCount?` · ${s.signalCount} signals`:''}
        </div>
        <span class="nqf-sfi-time">${s.last_signal_at?timeAgo(s.last_signal_at):'Live'}</span>
      </div>`;
    }).join('');
  },

  destroy(){if(this._interval){clearInterval(this._interval);this._interval=null;}},
};
G.SignalFeed=SignalFeed;

/* Inject signal feed into home page right panel */
const _origOpen3=NQF?.open;
if(NQF&&_origOpen3){
  NQF.open=function(){
    _origOpen3.call(this);
    setTimeout(async()=>{
      const rp=document.querySelector('.nqf-rp');if(!rp)return;
      const feedEl=await SignalFeed.build();
      rp.insertBefore(feedEl,rp.firstChild);
    },600);
  };
}

/* Inject sentiment + charts into subforum analytics */
const _origSubAnalytics=NQF?._subAnalytics;
if(NQF&&_origSubAnalytics){
  NQF._subAnalytics=async function(subId){
    await _origSubAnalytics.call(this,subId);
    setTimeout(async()=>{
      const c=$('nqf-analytics-content');if(!c)return;
      // Add charts section
      const chartsDiv=document.createElement('div');
      chartsDiv.innerHTML=`
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px">
          <div class="nqf-chart-wrap"><div class="nqf-chart-title">📊 Post Volume (30 days)</div><div id="nqf-chart-vol"></div></div>
          <div class="nqf-chart-wrap"><div class="nqf-chart-title">🎯 Community Sentiment (7 days)</div><div id="nqf-chart-sent"></div></div>
          <div class="nqf-chart-wrap" style="grid-column:1/-1"><div class="nqf-chart-title">📈 Score Distribution</div><div id="nqf-chart-hist"></div></div>
        </div>
        <div class="nqf-chart-wrap" style="margin-top:12px" id="nqf-heatmap-wrap"></div>`;
      c.appendChild(chartsDiv);
      await Promise.all([
        Charts.subforumVolume(subId,'nqf-chart-vol'),
        Charts.sentimentDonut(subId,'nqf-chart-sent'),
        Charts.scoreHistogram(subId,'nqf-chart-hist'),
        Heatmap.buildForSubforum(subId,'nqf-heatmap-wrap'),
      ]);
    },500);
  };
}

/* Inject heatmap into profile / MyStats */
const _origMyStats=NQF?._myStats;
if(NQF&&_origMyStats){
  NQF._myStats=async function(){
    await _origMyStats.call(this);
    setTimeout(async()=>{
      const u=getUser();if(!u)return;
      const c=$('nqf-mystats-content');if(!c)return;
      const heatDiv=document.createElement('div');heatDiv.className='nqf-chart-wrap';heatDiv.id='nqf-user-heatmap';c.appendChild(heatDiv);
      await Heatmap.buildForUser(u.id,'nqf-user-heatmap');
      // Rep growth chart
      const repDiv=document.createElement('div');repDiv.className='nqf-chart-wrap';
      repDiv.innerHTML='<div class="nqf-chart-title">📈 Reputation Growth</div><div id="nqf-rep-chart"></div>';
      c.appendChild(repDiv);
      await Charts.repGrowth(u.id,'nqf-rep-chart');
    },400);
  };
}

/* ═══════════════════════════════════════════════════════════
   10. PREDICTION vs SIGNAL ACCURACY
   Compares user predictions against Nexqual signal direction
   to show how well the community tracks the signals.
═══════════════════════════════════════════════════════════ */
const PredSignalCompare={
  async open(){
    const sb=getSB();if(!sb)return;
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:900px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">⚡ Predictions vs Signals</div>
        <button class="nqf-ghost" onclick="if(typeof nav==='function')nav('signal')">Open Signal Page →</button>
      </div>
      <div style="font-size:13px;color:var(--text2);line-height:1.7;margin-bottom:16px">Compare community forum predictions against Nexqual signal direction.</div>
      <div id="nqf-psc-content"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;

    const{data:preds}=await sb.from('forum_predictions').select('ticker,direction,result,resolved,created_at').order('created_at',{ascending:false}).limit(100);
    if(!preds?.length){
      $('nqf-psc-content').innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">📊</div><div class="nqf-empty-t">No predictions yet</div></div>`;
      return;
    }

    // Group by ticker
    const byTicker={};
    (preds||[]).forEach(p=>{
      if(!byTicker[p.ticker])byTicker[p.ticker]={bull:0,bear:0,wins:0,losses:0,open:0};
      byTicker[p.ticker][p.direction]++;
      if(p.resolved){p.result==='win'?byTicker[p.ticker].wins++:byTicker[p.ticker].losses++;}
      else byTicker[p.ticker].open++;
    });

    const tickers=Object.keys(byTicker);

    // Get real NQSignal data for each ticker
    const sigMap={};
    if(G.NQSignal){
      const trending=G.NQSignal.getTrending?.()||[];
      trending.forEach(t=>{
        if(byTicker[t.ticker]){
          sigMap[t.ticker]={
            direction:t.bullPct>=60?'bull':t.bullPct<=40?'bear':'neutral',
            bullPct:t.bullPct,
            bearPct:100-t.bullPct,
            count:t.count,
            source:'NQSignal',
          };
        }
      });
      // For any ticker not in trending, get emotion index
      await Promise.all(tickers.filter(t=>!sigMap[t]).map(async t=>{
        try{
          const em=G.NQSignal.getEmotionIndex?.(t);
          if(em){sigMap[t]={direction:(em.bullPct||0.5)>=0.6?'bull':(em.bullPct||0.5)<=0.4?'bear':'neutral',bullPct:Math.round((em.bullPct||0.5)*100),bearPct:Math.round((1-(em.bullPct||0.5))*100),count:em.sampleSize||0,source:'NQSignal'};}
        }catch{}
      }));
    }

    const c=$('nqf-psc-content');if(!c)return;
    c.innerHTML=`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;overflow:hidden">
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr 1fr;padding:8px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--text3)">
        <span>Ticker</span><span>Forum Prediction</span><span>NQSignal</span><span>Match?</span><span>Win Rate</span>
      </div>
      ${tickers.map(t=>{
        const stats=byTicker[t];
        const sig=sigMap[t];
        const total=stats.bull+stats.bear;
        const communityDir=stats.bull>=stats.bear?'bull':'bear';
        const sigDir=sig?.direction||'unknown';
        const match=communityDir===sigDir;
        const resolved=stats.wins+stats.losses;
        const wr=resolved?Math.round(stats.wins/resolved*100):null;
        const commCol=communityDir==='bull'?'var(--accent,#00d4aa)':'var(--red,#ff4d6d)';
        const sigCol=sigDir==='bull'?'var(--accent,#00d4aa)':sigDir==='bear'?'var(--red,#ff4d6d)':'var(--yellow,#ffd166)';
        return`<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr 1fr;padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));align-items:center;cursor:pointer;transition:background .12s" onmouseover="this.style.background='var(--bg3)'" onmouseout="this.style.background=''" onclick="if(typeof nav==='function'){nav('signal');setTimeout(()=>NQSignal?.filterByTicker?.('${t}'),300);}">
          <span style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--accent,#00d4aa)">$${esc(t)}</span>
          <div><span style="color:${commCol};font-size:12px">${communityDir==='bull'?'🟢 Bull':'🔴 Bear'}</span><div style="font-size:10px;color:var(--text3)">${total} votes</div></div>
          <div>
            ${sig?`<span style="color:${sigCol};font-size:12px">${sigDir==='bull'?'🟢 Bull':sigDir==='bear'?'🔴 Bear':'🟡 Neutral'}</span>
            <div style="font-size:10px;color:var(--text3)">${sig.bullPct}% bull · ${sig.count||0} signals</div>`:
            `<span style="font-size:11px;color:var(--text3)">No signal</span>`}
          </div>
          <span style="font-size:13px">${sig?(match?'✅ Yes':'❌ No'):'—'}</span>
          <span style="font-size:13px;color:${wr>=60?'var(--accent,#00d4aa)':wr<=35?'var(--red,#ff4d6d)':'var(--text2)'};font-family:'JetBrains Mono',monospace">${wr!==null?wr+'%':'—'}</span>
        </div>`;
      }).join('')}
    </div>`;
  },
};
G.PredSignalCompare=PredSignalCompare;
if(NQF)NQF._predVsSignal=()=>PredSignalCompare.open();

/* ═══════════════════════════════════════════════════════════
   WIRE INTO SIDEBAR
═══════════════════════════════════════════════════════════ */
new MutationObserver(()=>{
  const nav=document.querySelector('.nqf-ls .nqf-card');if(!nav)return;
  if(nav.querySelector('[onclick*="predVsSignal"]'))return;
  const flashLink=nav.querySelector('[onclick*="_flashRooms"]');if(!flashLink)return;
  const items=[
    {label:'⚡ Pred vs Signal', action:"NQForum._predVsSignal()"},
  ];
  items.forEach(item=>{
    const el=document.createElement('div');el.className='nqf-sl';
    el.setAttribute('onclick',item.action);el.textContent=item.label;
    flashLink.insertAdjacentElement('afterend',el);
  });
}).observe(document.body,{childList:true,subtree:true});

/* ═══════════════════════════════════════════════════════════
   INJECT CHARTS INTO SUBFORUM OPEN
═══════════════════════════════════════════════════════════ */
const _origOpenSub3=NQF?.openSub;
if(NQF&&_origOpenSub3){
  NQF.openSub=function(subId){
    _origOpenSub3.call(this,subId);
    setTimeout(async()=>{
      const info=G.SM?.[subId]||G.NQForum?._SM?.[subId];
      if(info?.ticker){
        await Sentiment.inject(subId);
      }
    },700);
  };
}

/* ═══════════════════════════════════════════════════════════
   11. REMINDME BOT — schedule a callback to any post
═══════════════════════════════════════════════════════════ */
const RemindMe={
  COMMAND:/!remind(?:me)?\s+(\d+)\s*(day|week|month|hour)s?/i,

  /* Parse a comment body for !remind command */
  parse(body){
    const m=this.COMMAND.exec(body||'');if(!m)return null;
    const n=parseInt(m[1]);const unit=m[2].toLowerCase();
    const ms={hour:3600000,day:86400000,week:604800000,month:2592000000}[unit]||86400000;
    return{n,unit,remindAt:new Date(Date.now()+n*ms).toISOString()};
  },

  /* Save reminder to Supabase */
  async save(postId,body){
    const parsed=this.parse(body);if(!parsed)return false;
    const sb=getSB();const u=getUser();if(!sb||!u)return false;
    await sb.from('forum_reminders').insert({
      user_id:u.id,post_id:postId,
      remind_at:parsed.remindAt,
      created_at:new Date().toISOString(),
    }).catch(()=>{});
    toast(`⏰ Reminder set — I'll notify you in ${parsed.n} ${parsed.unit}${parsed.n>1?'s':''}!`,'success');
    return true;
  },

  /* Check due reminders on page load */
  async checkDue(){
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    const now=new Date().toISOString();
    const{data}=await sb.from('forum_reminders')
      .select('*').eq('user_id',u.id)
      .lte('remind_at',now).eq('fired',false).limit(5);
    if(!data?.length)return;
    for(const r of data){
      // Mark fired
      await sb.from('forum_reminders').update({fired:true}).eq('id',r.id);
      // Show notification
      if(typeof G.NotifCenter?.send==='function'){
        await G.NotifCenter.send(u.id,'reminder',u.name||u.email,r.post_id,'Time to revisit this post!');
      }
      // Show toast with link
      const t=document.createElement('div');
      t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;background:var(--bg,#060910);border:1px solid var(--accent,#00d4aa);border-radius:10px;padding:12px 18px;font-size:13px;font-weight:600;box-shadow:0 4px 24px rgba(0,0,0,.6);font-family:\'Sora\',sans-serif;display:flex;align-items:center;gap:10px;max-width:360px;';
      t.innerHTML=`<span style="font-size:18px">⏰</span><div><div style="color:var(--text,#e8edf2)">Reminder: revisit this post</div><div style="font-size:11.5px;color:var(--text3);margin-top:2px">You asked to be reminded</div></div><button style="background:var(--accent,#00d4aa);color:#060910;border:none;border-radius:6px;padding:4px 10px;cursor:pointer;font-weight:700;font-family:'Sora',sans-serif;font-size:12px" onclick="NQForum.openPost(${r.post_id})">View</button>`;
      document.body.appendChild(t);setTimeout(()=>{t.style.opacity='0';t.style.transition='opacity .3s';setTimeout(()=>t.remove(),300);},8000);
    }
  },

  /* Open modal to set reminder on current post */
  openModal(postId){
    requireAuth(()=>{
      const m=modal(`
        <div class="nqf-modal-title">⏰ Set Reminder<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12.5px;color:var(--text2);margin-bottom:14px">Get notified to revisit this post after a set time.</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:14px">
          ${[['1 hour','1 hour'],['1 day','1 day'],['3 days','3 days'],['1 week','1 week'],['2 weeks','2 weeks'],['1 month','1 month']].map(([label,val])=>`<button class="nqf-ghost" style="text-align:center" onclick="RemindMe.saveFromModal(${postId},'${val}');this.closest('.nqf-modal-bd').remove()">${label}</button>`).join('')}
        </div>
        <div style="font-size:12px;color:var(--text3)">Or type in a comment: <code style="background:var(--bg3);padding:1px 5px;border-radius:3px">!remind 3 days</code></div>`,{});
    });
  },

  async saveFromModal(postId,val){
    const parsed=this.parse(`!remind ${val}`);if(!parsed)return;
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    await sb.from('forum_reminders').insert({user_id:u.id,post_id:postId,remind_at:parsed.remindAt,created_at:new Date().toISOString()}).catch(()=>{});
    toast(`⏰ Reminder set for ${val}!`,'success');
  },
};
G.RemindMe=RemindMe;
if(NQF)NQF._remindMe=(postId)=>RemindMe.openModal(postId);
// Check on load
setTimeout(()=>RemindMe.checkDue(),2000);
// Check on comment submit — detect !remind command
const _origCmt3=NQF?._cmt;
if(NQF&&_origCmt3){
  NQF._cmt=async function(postId){
    const body=($('nqf-cmt-inp')?.value||'');
    if(RemindMe.COMMAND.test(body)){await RemindMe.save(postId,body);}
    return _origCmt3.call(this,postId);
  };
}

/* ═══════════════════════════════════════════════════════════
   12. CROWD CONTROL — auto-filter on high-traffic posts
═══════════════════════════════════════════════════════════ */
const CrowdControl={
  THRESHOLD:50,           // comment_count above which CC activates
  MIN_REP_THRESHOLD:10,   // min rep to show comment without CC
  MIN_ACCOUNT_DAYS:1,     // min account age days

  isActive(post){
    return(post?.comment_count||0)>this.THRESHOLD;
  },

  filterComments(comments,post){
    if(!this.isActive(post))return comments;
    // Hide comments from low-rep / new accounts
    return comments.map(c=>{
      const rep=c.author_rep||0;
      const age=(Date.now()-new Date(c.created_at))/86400000;
      if(rep<this.MIN_REP_THRESHOLD){
        return{...c,_cc_hidden:true};
      }
      return c;
    });
  },

  renderBanner(post){
    if(!this.isActive(post))return'';
    return`<div style="background:rgba(255,209,102,.06);border:1px solid rgba(255,209,102,.2);border-radius:8px;padding:9px 13px;margin-bottom:10px;font-size:12px;color:var(--yellow,#ffd166);display:flex;align-items:center;gap:8px;">
      🛡️ <strong>Crowd Control Active</strong> — High traffic detected. Comments from accounts with low reputation are temporarily hidden to maintain quality.
    </div>`;
  },
};
G.CrowdControl=CrowdControl;

/* ═══════════════════════════════════════════════════════════
   13. MEGATHREAD SYSTEM
═══════════════════════════════════════════════════════════ */
const Megathread={
  /* Check if a megathread exists for a topic and redirect */
  async checkAndRedirect(title,subforum){
    const sb=getSB();if(!sb)return false;
    const{data}=await sb.from('forum_posts')
      .select('id,title').eq('subforum',subforum)
      .eq('is_megathread',true).eq('megathread_active',true).limit(1);
    if(!data?.length)return false;
    const mt=data[0];
    // Show redirect modal
    const m=modal(`
      <div class="nqf-modal-title">📌 Megathread Active<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <div style="font-size:13px;color:var(--text2);line-height:1.7;margin-bottom:14px">A <strong>Megathread</strong> is active for this topic. Please post your discussion there instead of creating a new thread.</div>
      <div style="background:var(--bg3,#131920);border-radius:8px;padding:12px 14px;margin-bottom:14px;cursor:pointer" onclick="NQForum.openPost(${mt.id});this.closest('.nqf-modal-bd').remove()">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--accent,#00d4aa);margin-bottom:4px">📌 MEGATHREAD</div>
        <div style="font-size:13.5px;font-weight:700">${esc(mt.title)}</div>
      </div>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Post Anyway</button>
        <button class="nqf-nbtn" onclick="NQForum.openPost(${mt.id});this.closest('.nqf-modal-bd').remove()">Go to Megathread</button>
      </div>`,{});
    return true;
  },

  /* Create a megathread (mod only) */
  async create(title,subforum,body){
    if(!isMod()){toast('Mod only','error');return;}
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    const{data,error}=await sb.from('forum_posts').insert({
      user_id:u.id,user_name:u.name||u.email,
      subforum,title:`[MEGATHREAD] ${title}`,body,
      post_type:'news',tags:['megathread'],
      is_megathread:true,megathread_active:true,
      pinned:true,likes:0,dislikes:0,comment_count:0,archive_votes:0,award_count:0,
    }).select().single();
    if(error){toast('Error: '+error.message,'error');return;}
    toast('📌 Megathread created and pinned!','success');
    NQForum.openPost(data.id);
  },

  openCreateModal(){
    if(!isMod()){toast('Mod only','error');return;}
    const allSubs=Object.values(G.NQForum?._SM||{});
    modal(`
      <div class="nqf-modal-title">📌 Create Megathread<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:12px">A Megathread pins to the top and consolidates discussion. New posts on the same topic will be redirected here.</div>
      <label class="nqf-lbl">Title</label>
      <input class="nqf-inp" id="nqf-mt-title" placeholder="e.g. Fed Rate Decision — Live Discussion"/>
      <label class="nqf-lbl">Subforum</label>
      <select class="nqf-sel" id="nqf-mt-sub">
        ${allSubs.map(s=>`<option value="${s.id}">${s.icon} ${s.label}</option>`).join('')}
      </select>
      <label class="nqf-lbl">Opening Post</label>
      <textarea class="nqf-ta" id="nqf-mt-body" placeholder="Context, rules for this megathread, relevant data…" style="min-height:100px"></textarea>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
        <button class="nqf-nbtn" onclick="Megathread.create(document.getElementById('nqf-mt-title').value,document.getElementById('nqf-mt-sub').value,document.getElementById('nqf-mt-body').value);this.closest('.nqf-modal-bd').remove()">📌 Create Megathread</button>
      </div>`,{});
  },

  /* Close megathread (mod) */
  async close(postId){
    if(!isMod())return;
    const sb=getSB();if(!sb)return;
    await sb.from('forum_posts').update({megathread_active:false,locked:true}).eq('id',postId);
    toast('Megathread closed and locked','success');
    NQForum.openPost(postId);
  },
};
G.Megathread=Megathread;
if(NQF)NQF._megathread=()=>Megathread.openCreateModal();

/* ═══════════════════════════════════════════════════════════
   14. STAKE TO SPEAK — risk rep on bold claims
═══════════════════════════════════════════════════════════ */
const StakeToSpeak={
  MIN_STAKE:5,
  MAX_STAKE:100,

  async stake(postId,amount){
    requireAuth(async(u)=>{
      const sb=getSB();if(!sb)return;
      const{data:prof}=await sb.from('profiles').select('reputation').eq('id',u.id).single();
      const rep=prof?.reputation||0;
      if(rep<amount){toast(`Not enough reputation. You have ${rep}, staking ${amount}.`,'error');return;}
      const{error}=await sb.from('forum_stakes').insert({
        post_id:postId,user_id:u.id,amount,
        created_at:new Date().toISOString(),resolved:false,
      });
      if(error){toast('Error: '+error.message,'error');return;}
      // Deduct rep temporarily
      await sb.rpc('add_reputation',{p_user_id:u.id,p_delta:-amount}).catch(()=>{});
      toast(`⚡ ${amount} rep staked on this analysis!`,'success');
    });
  },

  openModal(postId){
    requireAuth(()=>{
      modal(`
        <div class="nqf-modal-title">⚡ Stake Reputation<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12.5px;color:var(--text2);line-height:1.7;margin-bottom:14px">Put your reputation behind this analysis. If the community validates it within 30 days, you earn <strong style="color:var(--accent)">+50% back</strong>. If not, you lose your stake.</div>
        <label class="nqf-lbl">Stake Amount (rep)</label>
        <input type="range" id="nqf-stake-range" min="${this.MIN_STAKE}" max="${this.MAX_STAKE}" value="10" oninput="document.getElementById('nqf-stake-val').textContent=this.value" style="width:100%;margin-bottom:6px"/>
        <div style="text-align:center;font-size:20px;font-weight:700;font-family:'JetBrains Mono',monospace;color:var(--accent,#00d4aa);margin-bottom:14px"><span id="nqf-stake-val">10</span> rep</div>
        <div class="nqf-mfoot">
          <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
          <button class="nqf-nbtn" onclick="StakeToSpeak.stake(${postId},parseInt(document.getElementById('nqf-stake-range').value));this.closest('.nqf-modal-bd').remove()">⚡ Stake</button>
        </div>`,{});
    });
  },

  /* Resolve stakes after 30 days based on community votes */
  async resolveExpired(){
    const sb=getSB();if(!sb)return;
    const d30=new Date(Date.now()-30*86400000).toISOString();
    const{data}=await sb.from('forum_stakes').select('*,forum_posts(likes,dislikes)').eq('resolved',false).lte('created_at',d30).limit(20);
    if(!data?.length)return;
    for(const s of data){
      const post=s.forum_posts;const score=(post?.likes||0)-(post?.dislikes||0);
      const won=score>=10; // threshold: +10 net score = validated
      await sb.from('forum_stakes').update({resolved:true,won,resolved_at:new Date().toISOString()}).eq('id',s.id);
      if(won){
        await sb.rpc('add_reputation',{p_user_id:s.user_id,p_delta:Math.round(s.amount*1.5)}).catch(()=>{});
      }
      // Notify user
      await G.NotifCenter?.send(s.user_id,'stake_result',null,s.post_id,won?`Stake won! +${Math.round(s.amount*0.5)} bonus rep`:'Stake lost — analysis not validated');
    }
  },
};
G.StakeToSpeak=StakeToSpeak;
if(NQF)NQF._stake=(postId)=>StakeToSpeak.openModal(postId);
setTimeout(()=>StakeToSpeak.resolveExpired(),5000);

/* ═══════════════════════════════════════════════════════════
   15. BOUNTY BOARD — research request marketplace
═══════════════════════════════════════════════════════════ */
const BountyBoard={
  async open(){
    const sb=getSB();if(!sb)return;
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:960px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">💰 Bounty Board</div>
        <button class="nqf-nbtn" onclick="BountyBoard.createModal()">+ Post Bounty</button>
      </div>
      <div style="font-size:13px;color:var(--text2);margin-bottom:16px;line-height:1.7">Can't find specific financial data? Post a bounty and let the community earn rep by finding it for you.</div>
      <div id="nqf-bounty-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;
    await this._load();
  },

  async _load(){
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_bounties').select('*').eq('resolved',false).order('reward',{ascending:false}).limit(30);
    const list=$('nqf-bounty-list');if(!list)return;
    if(!data?.length){list.innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">💰</div><div class="nqf-empty-t">No open bounties</div><div>Be the first to post a research request!</div></div>`;return;}
    list.innerHTML=data.map(b=>`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;padding:16px;margin-bottom:10px">
      <div style="display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap">
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
            <span style="font-size:18px;font-weight:700;color:var(--yellow,#ffd166);font-family:'JetBrains Mono',monospace">💰 ${b.reward} rep</span>
            <span style="font-size:11px;padding:2px 7px;border-radius:99px;background:rgba(255,209,102,.1);color:var(--yellow,#ffd166);border:1px solid rgba(255,209,102,.25)">${esc(b.category||'Research')}</span>
            <span style="font-size:11px;color:var(--text3)">by ${esc(b.user_name)} · ${timeAgo(b.created_at)}</span>
          </div>
          <div style="font-size:14px;font-weight:700;margin-bottom:6px">${esc(b.title)}</div>
          <div style="font-size:12.5px;color:var(--text2);line-height:1.6">${esc(b.description)}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">
          <button class="nqf-nbtn" style="font-size:12px;padding:6px 14px" onclick="BountyBoard.claimModal(${b.id},'${esc(b.title)}')">Claim</button>
          ${isMod()?`<button class="nqf-ghost" style="font-size:11px;padding:4px 10px;color:var(--red,#ff4d6d)" onclick="BountyBoard.resolve(${b.id})">Resolve</button>`:''}
        </div>
      </div>
      ${b.expires_at?`<div style="font-size:11px;color:var(--text3);margin-top:8px">⏰ Expires ${timeAgo(b.expires_at)}</div>`:''}
    </div>`).join('');
  },

  createModal(){
    requireAuth(()=>{
      modal(`
        <div class="nqf-modal-title">💰 Post a Bounty<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:12px">Offer rep to whoever finds the data you need.</div>
        <label class="nqf-lbl">What do you need?</label>
        <input class="nqf-inp" id="nqf-b-title" placeholder="e.g. NVDA Q3 2023 data center revenue breakdown"/>
        <label class="nqf-lbl">Details</label>
        <textarea class="nqf-ta" id="nqf-b-desc" placeholder="Specific data, time range, source preferences…" style="min-height:80px"></textarea>
        <label class="nqf-lbl">Category</label>
        <select class="nqf-sel" id="nqf-b-cat">
          <option>Earnings Data</option><option>SEC Filing</option><option>Macro Data</option>
          <option>Technical Analysis</option><option>Competitor Analysis</option><option>Other</option>
        </select>
        <label class="nqf-lbl">Reward (your rep to stake)</label>
        <input type="number" class="nqf-inp" id="nqf-b-reward" value="20" min="5" max="500"/>
        <label class="nqf-lbl">Expires in (days)</label>
        <input type="number" class="nqf-inp" id="nqf-b-days" value="7" min="1" max="30"/>
        <div class="nqf-mfoot">
          <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
          <button class="nqf-nbtn" onclick="BountyBoard._create()">Post Bounty</button>
        </div>`,{});
    });
  },

  async _create(){
    const title=($('nqf-b-title')?.value||'').trim();const desc=($('nqf-b-desc')?.value||'').trim();
    const cat=$('nqf-b-cat')?.value;const reward=parseInt($('nqf-b-reward')?.value||'20');const days=parseInt($('nqf-b-days')?.value||'7');
    if(!title||!desc){toast('Fill in all fields','error');return;}
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    const expires=new Date(Date.now()+days*86400000).toISOString();
    const{error}=await sb.from('forum_bounties').insert({user_id:u.id,user_name:u.name||u.email,title,description:desc,category:cat,reward,expires_at:expires,resolved:false});
    if(error){toast('Error: '+error.message,'error');return;}
    // Deduct rep as escrow
    await sb.rpc('add_reputation',{p_user_id:u.id,p_delta:-reward}).catch(()=>{});
    document.querySelector('.nqf-modal-bd')?.remove();toast('💰 Bounty posted!','success');this.open();
  },

  claimModal(bountyId,title){
    requireAuth(()=>{
      modal(`
        <div class="nqf-modal-title">🎯 Claim Bounty<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12.5px;color:var(--text2);margin-bottom:12px">Submit your research for: <strong>${esc(title)}</strong></div>
        <label class="nqf-lbl">Your Answer / Link</label>
        <textarea class="nqf-ta" id="nqf-bc-body" placeholder="Paste your findings, source links, data…" style="min-height:120px"></textarea>
        <div class="nqf-mfoot">
          <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
          <button class="nqf-nbtn" onclick="BountyBoard._claim(${bountyId})">Submit Claim</button>
        </div>`,{});
    });
  },

  async _claim(bountyId){
    const body=($('nqf-bc-body')?.value||'').trim();if(!body){toast('Add your answer','error');return;}
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    const{error}=await sb.from('forum_bounty_claims').insert({bounty_id:bountyId,user_id:u.id,user_name:u.name||u.email,body,created_at:new Date().toISOString()});
    if(!error){document.querySelector('.nqf-modal-bd')?.remove();toast('🎯 Claim submitted! The poster will review.','success');}
  },

  async resolve(bountyId){
    if(!isMod())return;
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_bounty_claims').select('*').eq('bounty_id',bountyId).order('created_at',{ascending:false}).limit(5);
    if(!data?.length){toast('No claims yet','error');return;}
    const{data:b}=await sb.from('forum_bounties').select('*').eq('id',bountyId).single();
    modal(`
      <div class="nqf-modal-title">✅ Resolve Bounty<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <div style="font-size:12.5px;color:var(--text2);margin-bottom:12px">Select the winning claim to award the rep.</div>
      ${data.map(c=>`<div style="background:var(--bg3,#131920);border-radius:8px;padding:12px;margin-bottom:8px">
        <div style="font-size:12px;font-weight:700;margin-bottom:5px">${esc(c.user_name)}</div>
        <div style="font-size:12px;color:var(--text2);line-height:1.6">${esc((c.body||'').slice(0,200))}</div>
        <button class="nqf-nbtn" style="margin-top:8px;font-size:11.5px;padding:5px 12px" onclick="BountyBoard._award(${bountyId},${c.id},'${c.user_id}',${b?.reward||20});this.closest('.nqf-modal-bd').remove()">Award Winner</button>
      </div>`).join('')}`,{wide:true});
  },

  async _award(bountyId,claimId,winnerId,reward){
    const sb=getSB();if(!sb)return;
    await sb.from('forum_bounties').update({resolved:true,winner_id:winnerId,resolved_at:new Date().toISOString()}).eq('id',bountyId);
    await sb.rpc('add_reputation',{p_user_id:winnerId,p_delta:reward}).catch(()=>{});
    toast(`💰 Awarded ${reward} rep to winner!`,'success');this.open();
  },
};
G.BountyBoard=BountyBoard;
if(NQF)NQF._bountyBoard=()=>BountyBoard.open();

/* ═══════════════════════════════════════════════════════════
   16. CONSISTENCY RADAR — catch contradictions
   AI-powered: detects if user said opposite thing before
═══════════════════════════════════════════════════════════ */
const ConsistencyRadar={
  async check(userId,currentBody,ticker){
    if(!ticker)return null;
    const sb=getSB();if(!sb)return null;
    // Find past comments/posts about this ticker
    const{data:past}=await sb.from('forum_comments')
      .select('id,body,post_id,created_at').eq('user_id',userId)
      .ilike('body',`%$${ticker}%`).order('created_at',{ascending:false}).limit(10);
    if(!past?.length)return null;
    // Simple keyword contradiction detection
    const bullish=['bull','buy','long','calls','upside','moon','buy the dip','target'];
    const bearish=['bear','sell','short','puts','downside','crash','dump','overvalued'];
    const isBull=s=>bullish.some(w=>s.toLowerCase().includes(w));
    const isBear=s=>bearish.some(w=>s.toLowerCase().includes(w));
    const currentBull=isBull(currentBody);const currentBear=isBear(currentBody);
    const contradictions=past.filter(c=>{
      if(currentBull&&isBear(c.body))return true;
      if(currentBear&&isBull(c.body))return true;
      return false;
    });
    if(!contradictions.length)return null;
    return contradictions[0]; // Most recent contradiction
  },

  renderAlert(contradiction){
    if(!contradiction)return'';
    return`<div style="background:rgba(255,209,102,.06);border:1px solid rgba(255,209,102,.2);border-radius:8px;padding:10px 13px;margin-bottom:10px;font-size:12px;color:var(--yellow,#ffd166)">
      ⚠️ <strong>Consistency Alert:</strong> You expressed a different view on this ticker <span style="cursor:pointer;text-decoration:underline" onclick="NQForum.openPost(${contradiction.post_id})">${timeAgo(contradiction.created_at)}</span>: <em>"${esc((contradiction.body||'').slice(0,80))}…"</em>
    </div>`;
  },
};
G.ConsistencyRadar=ConsistencyRadar;

/* ═══════════════════════════════════════════════════════════
   17. HYPE DEVRE KESICI — circuit breaker on viral posts
═══════════════════════════════════════════════════════════ */
const HypeBreaker={
  VELOCITY_THRESHOLD:10,    // comments per minute
  UPVOTE_SPIKE:50,          // upvotes in last hour

  async checkPost(postId){
    const sb=getSB();if(!sb)return false;
    const d1h=new Date(Date.now()-3600000).toISOString();
    const[cmts,votes]=await Promise.all([
      sb.from('forum_comments').select('id',{count:'exact'}).eq('post_id',postId).gte('created_at',d1h),
      sb.from('forum_likes').select('id',{count:'exact'}).eq('post_id',postId).gte('created_at',d1h),
    ]);
    const cmtVelocity=(cmts.count||0)/60;
    const voteSpike=votes.count||0;
    return cmtVelocity>this.VELOCITY_THRESHOLD||voteSpike>this.UPVOTE_SPIKE;
  },

  renderBanner(ticker){
    return`<div style="background:rgba(255,77,109,.06);border:1px solid rgba(255,77,109,.22);border-radius:8px;padding:10px 13px;margin-bottom:10px;font-size:12px;color:var(--red,#ff4d6d)">
      ⚡ <strong>Hype Detected:</strong> $${esc(ticker)} is trending unusually. Exercise caution — high activity can indicate manipulation or FOMO. Always DYOR.
    </div>`;
  },
};
G.HypeBreaker=HypeBreaker;

/* ═══════════════════════════════════════════════════════════
   18. TERMINAL BOT COMMANDS in comments
   /insider AAPL, /earnings NVDA, /news TSLA
═══════════════════════════════════════════════════════════ */
const TerminalBot={
  COMMANDS:{
    '/price'   :async(sym)=>{const r=await fetch(`${WRK}/price/${sym}`);const d=await r.json();return`**$${sym} Price**\nLast: $${(d.price||0).toFixed(2)} | Chg: ${d.chg>=0?'+':''}${(d.chg||0).toFixed(2)}% | H: $${(d.high||0).toFixed(2)} | L: $${(d.low||0).toFixed(2)} | Vol: ${d.vol?.toLocaleString()}`;},
    '/metric'  :async(sym)=>{const r=await fetch(`${WRK}/metric/${sym}`);const d=await r.json();const m=d.metric||{};return`**$${sym} Metrics**\nP/E: ${m['peNormalizedAnnual']?.toFixed(2)||'—'} | P/S: ${m['psTTM']?.toFixed(2)||'—'} | EPS: ${m['epsTTM']?.toFixed(2)||'—'} | Beta: ${m['beta']?.toFixed(2)||'—'}`;},
    '/earnings':async(sym)=>{const r=await fetch(`${WRK}/earnings/${sym}`);const d=await r.json();if(!d?.earningsCalendar?.length)return`No upcoming earnings for $${sym}`;const e=d.earningsCalendar[0];return`**$${sym} Earnings**\nDate: ${e.date} | EPS Est: ${e.epsEstimate||'—'} | Revenue Est: ${e.revenueEstimate||'—'}`;},
    '/news'    :async(sym)=>{const r=await fetch(`${WRK}/news?q=${sym}&limit=3`);const d=await r.json();const arts=d.articles||d||[];return`**$${sym} Latest News**\n${arts.slice(0,3).map(a=>`• ${a.title||a.headline} (${a.source?.name||a.source||''})`).join('\n')}`;},
    '/chart'   :(sym)=>`**$${sym} Chart**\nView on TradingView: https://www.tradingview.com/chart/?symbol=${encodeURIComponent(sym)}`,
    '/help'    :()=>`**Terminal Commands**\n/price NVDA — Live price\n/metric NVDA — Key metrics\n/earnings NVDA — Next earnings\n/news NVDA — Recent news\n/chart NVDA — TradingView link`,
  },

  /* Detect and expand commands in comment text */
  async expand(body){
    const lines=body.split('\n');const expanded=[];let changed=false;
    for(const line of lines){
      const match=line.trim().match(/^(\/\w+)\s+([A-Z]{1,6})$/i);
      if(match){
        const cmd=match[1].toLowerCase();const sym=match[2].toUpperCase();
        if(this.COMMANDS[cmd]){
          try{const result=await this.COMMANDS[cmd](sym);expanded.push(result);changed=true;continue;}catch{}
        }
      }else if(line.trim()==='/help'){expanded.push(await this.COMMANDS['/help']());changed=true;continue;}
      expanded.push(line);
    }
    return{body:expanded.join('\n'),changed};
  },
};
G.TerminalBot=TerminalBot;

/* Patch comment submit to expand terminal commands */
const _origCmt4=NQF?._cmt;
if(NQF&&_origCmt4){
  NQF._cmt=async function(postId){
    const inp=$('nqf-cmt-inp');const raw=inp?.value||'';
    if(/^\/\w+\s+[A-Z]{1,6}$/im.test(raw)||raw.trim()==='/help'){
      const btn=document.querySelector('.nqf-cmt-submit');if(btn){btn.textContent='Fetching data…';btn.disabled=true;}
      const{body,changed}=await TerminalBot.expand(raw);
      if(changed&&inp){inp.value=body;if(btn){btn.textContent='Post Comment';btn.disabled=false;}return;}
      if(btn){btn.textContent='Post Comment';btn.disabled=false;}
    }
    return _origCmt4.call(this,postId);
  };
}

/* ═══════════════════════════════════════════════════════════
   19. HYPE DEVRE KESICI — check on post detail render
   WIRE INTO SIDEBAR — all new pages
═══════════════════════════════════════════════════════════ */
/* Wire new features into mod bar on post detail */
const _origViewPost3=NQF?.openPost;
if(NQF&&_origViewPost3){
  NQF.openPost=function(id){
    _origViewPost3.call(this,id);
    setTimeout(async()=>{
      const post=G.ST?.post;if(!post)return;
      // Inject RemindMe button
      const actions=document.querySelector('.nqf-detail-actions');
      if(actions&&!actions.querySelector('[onclick*="remindMe"]')){
        const btn=document.createElement('button');btn.className='nqf-ghost';btn.textContent='⏰ Remind Me';btn.onclick=()=>RemindMe.openModal(post.id);actions.appendChild(btn);
      }
      // Inject Stake button on DD posts
      if(post.post_type==='dd'&&actions&&!actions.querySelector('[onclick*="stake"]')){
        const btn=document.createElement('button');btn.className='nqf-ghost';btn.textContent='⚡ Stake Rep';btn.onclick=()=>StakeToSpeak.openModal(post.id);actions.appendChild(btn);
      }
      // Crowd Control banner
      if(CrowdControl.isActive(post)){
        const detailCard=document.querySelector('.nqf-detail-card');
        if(detailCard&&!document.getElementById('nqf-cc-banner')){
          const banner=document.createElement('div');banner.id='nqf-cc-banner';
          banner.innerHTML=CrowdControl.renderBanner(post);
          detailCard.insertAdjacentElement('beforebegin',banner);
        }
      }
      // Hype detection
      const tickers=(post.title+' '+(post.body||'')).match(/\$([A-Z]{1,6})\b/g)||[];
      if(tickers.length){
        const isHype=await HypeBreaker.checkPost(post.id);
        if(isHype){
          const detailCard=document.querySelector('.nqf-detail-card');
          if(detailCard&&!document.getElementById('nqf-hype-banner')){
            const banner=document.createElement('div');banner.id='nqf-hype-banner';
            banner.innerHTML=HypeBreaker.renderBanner(tickers[0].slice(1));
            detailCard.insertAdjacentElement('beforebegin',banner);
          }
        }
      }
      // Mod tools: add megathread close button
      if(isMod()&&post.is_megathread&&post.megathread_active){
        const modBar=document.querySelector('.nqf-mod-bar');
        if(modBar){const btn=document.createElement('button');btn.className='nqf-mod-btn';btn.textContent='📌 Close Megathread';btn.onclick=()=>Megathread.close(post.id);modBar.appendChild(btn);}
      }
    },400);
  };
}

/* Bounty Board and Megathread accessible via NQForum._bountyBoard() and NQForum._megathread() */

/* SQL for new features:
   alter table forum_posts add column if not exists is_megathread boolean default false;
   alter table forum_posts add column if not exists megathread_active boolean default false;

   create table if not exists forum_reminders(id bigint generated always as identity primary key,user_id uuid,post_id bigint,remind_at timestamptz,fired boolean default false,created_at timestamptz default now());
   create table if not exists forum_stakes(id bigint generated always as identity primary key,post_id bigint,user_id uuid,amount int,resolved boolean default false,won boolean,resolved_at timestamptz,created_at timestamptz default now());
   create table if not exists forum_bounties(id bigint generated always as identity primary key,user_id uuid,user_name text,title text,description text,category text,reward int,expires_at timestamptz,resolved boolean default false,winner_id uuid,resolved_at timestamptz,created_at timestamptz default now());
   create table if not exists forum_bounty_claims(id bigint generated always as identity primary key,bounty_id bigint,user_id uuid,user_name text,body text,created_at timestamptz default now());
   create table if not exists forum_push_subscriptions(id bigint generated always as identity primary key,user_id uuid unique,subscription text,updated_at timestamptz default now());
   create table if not exists forum_rep_history(id bigint generated always as identity primary key,user_id uuid,reputation int,created_at timestamptz default now());
   -- RLS: enable on all, public read, auth manage own rows
*/

console.log('[NQF Signal] v2.0 — +9 features: RemindMe, CrowdControl, Megathread, StakeToSpeak, BountyBoard, ConsistencyRadar, HypeBreaker, TerminalBot, Wiring');

})(window);

/* ═══════════════════════════════════════════════════════════
   OUTER SCOPE — features 20-24
   These run in global scope, use window directly.
═══════════════════════════════════════════════════════════ */
;(function(_G){'use strict';
function $(id){return document.getElementById(id);}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');}
function getSB(){return _G.sb||null;}
function getUser(){return _G.S?.user||null;}
function isMod(){const u=getUser();return u&&(u.isAdmin||u.role==='mod'||u.role==='admin');}
function timeAgo(d){if(!d)return'';const s=Math.floor((Date.now()-new Date(d))/1000);if(s<60)return s+'s ago';const m=Math.floor(s/60);if(m<60)return m+'m ago';const hr=Math.floor(m/60);if(hr<24)return hr+'h ago';return Math.floor(hr/24)+'d ago';}
function toast(msg,type='info'){if(typeof _G.toast==='function')_G.toast(msg,type);}
function modal(html,opts={}){const bd=document.createElement('div');bd.className='nqf-modal-bd';bd.onclick=e=>{if(e.target===bd)bd.remove();};bd.innerHTML=`<div class="nqf-modal-card${opts.wide?' wide':''}" onclick="event.stopPropagation()">${html}</div>`;document.body.appendChild(bd);return bd;}
function linkify(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');}
function avatarColor(n){const c=['#00d4aa','#0088ff','#ff6b35','#a78bfa','#ffd166','#ff4d6d'];let h=0;for(let i=0;i<(n||'').length;i++)h=(h*31+n.charCodeAt(i))&0xffffffff;return c[Math.abs(h)%c.length];}
function ini(n){return(n||'U').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);}
function fmtNum(n){if(!n&&n!==0)return'0';if(Math.abs(n)>=1e6)return(n/1e6).toFixed(1)+'M';if(Math.abs(n)>=1e3)return(n/1e3).toFixed(1)+'K';return String(n);}
function requireAuth(cb){const u=getUser();if(u){cb(u);return;}if(typeof _G.openModal==='function')_G.openModal('login');}
const NQF=_G.NQForum;
const WRK=_G.NQForum?._CFG?.WRK||'https://lively-rice-aea7nexqual-proxy.ertugrulkaymaz.workers.dev';
const _G2=_G;

/* ═══════════════════════════════════════════════════════════
   20. DUAL COLUMN DEBATE VIEW
   Split screen: Bull case left, Bear case right
═══════════════════════════════════════════════════════════ */
const DebateView={
  open(postId){
    const root=$('nqf-root');if(!root)return;
    // Inject debate layout CSS
    if(!$('nqf-debate-style')){
      const s=document.createElement('style');s.id='nqf-debate-style';
      s.textContent=`
.nqf-debate-wrap{display:grid;grid-template-columns:1fr 1fr;gap:0;height:calc(100vh - 120px);overflow:hidden;}
@media(max-width:700px){.nqf-debate-wrap{grid-template-columns:1fr;height:auto;}}
.nqf-debate-col{overflow-y:auto;padding:16px;border-right:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-debate-col:last-child{border-right:none;}
.nqf-debate-header{position:sticky;top:0;z-index:10;padding:8px 12px;border-radius:8px;margin-bottom:12px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;}
.nqf-debate-bull .nqf-debate-header{background:rgba(0,212,170,.1);color:var(--accent,#00d4aa);border:1px solid rgba(0,212,170,.2);}
.nqf-debate-bear .nqf-debate-header{background:rgba(255,77,109,.1);color:var(--red,#ff4d6d);border:1px solid rgba(255,77,109,.2);}
.nqf-debate-cmt{padding:10px 12px;background:var(--bg2,#0d1117);border-radius:8px;margin-bottom:8px;border:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-debate-cmt-author{font-size:11px;font-weight:700;margin-bottom:4px;display:flex;align-items:center;gap:6px;}
.nqf-debate-cmt-body{font-size:12.5px;color:var(--text2,#8b96a3);line-height:1.65;}
.nqf-debate-score{font-size:10px;color:var(--text3);margin-top:4px;font-family:'JetBrains Mono',monospace;}
.nqf-debate-submit{background:var(--bg3,#131920);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:8px;padding:10px;margin-bottom:12px;}
.nqf-debate-submit textarea{width:100%;background:var(--bg2,#0d1117);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:6px;padding:8px 10px;font-size:12px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;resize:none;min-height:60px;margin-bottom:6px;}
.nqf-debate-submit textarea:focus{border-color:var(--accent,#00d4aa);}
      `;
      document.head.appendChild(s);
    }

    root.innerHTML=`<div style="max-width:100%;padding:0">
      <div style="display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));background:var(--bg2,#0d1117);">
        <button class="nqf-ghost" onclick="NQForum.openPost(${postId})" style="font-size:11.5px;padding:4px 10px">← Back to Post</button>
        <div style="font-size:15px;font-weight:700;flex:1">⚔️ Debate View</div>
        <div style="font-size:11px;color:var(--text3)">Bull vs Bear — vote on comments to rank them</div>
      </div>
      <div class="nqf-debate-wrap">
        <div class="nqf-debate-col nqf-debate-bull">
          <div class="nqf-debate-header">🟢 Bull Case</div>
          <div class="nqf-debate-submit">
            <textarea id="nqf-db-bull" placeholder="Make the bull case… $TICKER, data, catalysts" rows="3"></textarea>
            <button class="nqf-nbtn" style="width:100%;font-size:12px;padding:6px" onclick="DebateView.submit(${postId},'bull')">Post Bull Argument</button>
          </div>
          <div id="nqf-debate-bull-list"><div class="nqf-spin-wrap" style="padding:24px"><div class="nqf-spin"></div></div></div>
        </div>
        <div class="nqf-debate-col nqf-debate-bear">
          <div class="nqf-debate-header">🔴 Bear Case</div>
          <div class="nqf-debate-submit">
            <textarea id="nqf-db-bear" placeholder="Make the bear case… risks, overvaluation, catalysts" rows="3"></textarea>
            <button class="nqf-nbtn" style="width:100%;font-size:12px;padding:6px;background:var(--red,#ff4d6d)" onclick="DebateView.submit(${postId},'bear')">Post Bear Argument</button>
          </div>
          <div id="nqf-debate-bear-list"><div class="nqf-spin-wrap" style="padding:24px"><div class="nqf-spin"></div></div></div>
        </div>
      </div>
    </div>`;
    this._load(postId);
  },

  async _load(postId){
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_comments').select('*').eq('post_id',postId).order('score',{ascending:false});
    const all=data||[];
    const bull=all.filter(c=>c.debate_side==='bull');
    const bear=all.filter(c=>c.debate_side==='bear');
    this._renderList('nqf-debate-bull-list',bull);
    this._renderList('nqf-debate-bear-list',bear);
  },

  _renderList(containerId,comments){
    const c=$(containerId);if(!c)return;
    if(!comments.length){c.innerHTML=`<div style="color:var(--text3);font-size:12.5px;text-align:center;padding:20px">No arguments yet. Be the first!</div>`;return;}
    c.innerHTML=comments.map(cm=>`<div class="nqf-debate-cmt">
      <div class="nqf-debate-cmt-author">
        <div style="width:22px;height:22px;border-radius:50%;background:${avatarColor(cm.user_name)};display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#060910">${ini(cm.user_name)}</div>
        ${esc(cm.user_name)}
      </div>
      <div class="nqf-debate-cmt-body">${linkify(cm.body)}</div>
      <div class="nqf-debate-score">
        <button style="background:none;border:none;cursor:pointer;color:var(--accent,#00d4aa);font-size:12px" onclick="DebateView.vote(${cm.id},1)">▲</button>
        <span style="margin:0 4px">${cm.score||0}</span>
        <button style="background:none;border:none;cursor:pointer;color:var(--red,#ff4d6d);font-size:12px" onclick="DebateView.vote(${cm.id},-1)">▼</button>
        <span style="color:var(--text3);margin-left:6px">${timeAgo(cm.created_at)}</span>
      </div>
    </div>`).join('');
  },

  async submit(postId,side){
    requireAuth(async(u)=>{
      const inp=$(side==='bull'?'nqf-db-bull':'nqf-db-bear');
      const body=(inp?.value||'').trim();if(!body){toast('Write your argument','error');return;}
      const sb=getSB();if(!sb)return;
      await sb.from('forum_comments').insert({post_id:postId,user_id:u.id,user_name:u.name||u.email,body,debate_side:side,likes:0,score:0});
      if(inp)inp.value='';toast(`${side==='bull'?'🟢 Bull':'🔴 Bear'} argument posted!`,'success');
      this._load(postId);
    });
  },

  async vote(commentId,delta){
    requireAuth(async()=>{await _G.NQForum?._vc?.(commentId,delta,document.createElement('button'));});
  },
};
_G.DebateView=DebateView;
if(NQF)NQF._debate=(postId)=>DebateView.open(postId);

/* ═══════════════════════════════════════════════════════════
   21. WHALE / INSTITUTIONAL OWNERSHIP BAND
   Shows institutional holdings for stock subforums
═══════════════════════════════════════════════════════════ */
const WhaleBand={
  _cache:{},

  async fetch(ticker){
    if(this._cache[ticker]&&Date.now()-this._cache[ticker].ts<3600000)
      return this._cache[ticker].data;
    try{
      // Try Finnhub institutional ownership via Worker
      const r=await fetch(`${WRK}/metric/${ticker}`);
      if(!r.ok)return null;
      const d=await r.json();
      const data={
        ticker,
        institutionalOwnership:d.metric?.['institutionalOwnership']||null,
        shortInterest:d.metric?.['shortInterestRatio']||null,
        insiderOwnership:d.metric?.['insiderOwnership']||null,
        beta:d.metric?.['beta']||null,
      };
      this._cache[ticker]={data,ts:Date.now()};return data;
    }catch{return null;}
  },

  render(data){
    if(!data)return'';
    const inst=data.institutionalOwnership;const si=data.shortInterest;const ins=data.insiderOwnership;
    if(!inst&&!si&&!ins)return'';
    return`<div style="display:flex;align-items:center;gap:14px;padding:8px 14px;background:rgba(0,136,255,.05);border:1px solid rgba(0,136,255,.15);border-radius:8px;margin-bottom:10px;flex-wrap:wrap;font-size:11.5px;">
      <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:#0088ff">🏦 Institutional</span>
      ${inst!=null?`<span>Holdings: <strong style="font-family:'JetBrains Mono',monospace;color:var(--text)">${(inst*100).toFixed(1)}%</strong></span>`:''}
      ${ins!=null?`<span>Insider: <strong style="font-family:'JetBrains Mono',monospace;color:var(--text)">${(ins*100).toFixed(1)}%</strong></span>`:''}
      ${si!=null?`<span>Short Ratio: <strong style="font-family:'JetBrains Mono',monospace;color:${si>5?'var(--red,#ff4d6d)':'var(--text)'}">${si.toFixed(2)}</strong></span>`:''}
      ${data.beta!=null?`<span>Beta: <strong style="font-family:'JetBrains Mono',monospace;color:var(--text)">${data.beta.toFixed(2)}</strong></span>`:''}
    </div>`;
  },

  async inject(ticker){
    const strip=$('nqf-signal-strip')||$('nqf-strip');if(!strip)return;
    if($('nqf-whale-band'))return;
    const data=await this.fetch(ticker);if(!data)return;
    const el=document.createElement('div');el.id='nqf-whale-band';
    el.innerHTML=this.render(data);
    strip.parentNode?.insertBefore(el,strip.nextSibling);
  },
};
_G.WhaleBand=WhaleBand;

/* Inject whale band when subforum loads */
const _origOpenSubW=NQF?.openSub;
if(NQF&&_origOpenSubW){
  NQF.openSub=function(subId){
    _origOpenSubW.call(this,subId);
    const info=_G.SM?.[subId]||_G.NQForum?._SM?.[subId];
    if(info?.ticker)setTimeout(()=>WhaleBand.inject(info.ticker),800);
  };
}

/* ═══════════════════════════════════════════════════════════
   22. VERIFIED PORTFOLIO BADGE
   Users connect broker via read-only API key to get
   "Verified Holder" badge next to their name
═══════════════════════════════════════════════════════════ */
const PortfolioVerify={
  async openSetup(){
    requireAuth(()=>{
      modal(`
        <div class="nqf-modal-title">✅ Verify Portfolio<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12.5px;color:var(--text2);line-height:1.7;margin-bottom:14px">Connect a <strong>read-only</strong> API key from your broker to get a "Verified Holder" badge. We never execute trades or store sensitive data.</div>
        <div style="background:rgba(0,212,170,.06);border:1px solid rgba(0,212,170,.2);border-radius:8px;padding:10px 13px;margin-bottom:14px;font-size:12px;color:var(--accent,#00d4aa)">🔒 Read-only access only. We verify your holdings, not your credentials.</div>
        <label class="nqf-lbl">Broker</label>
        <select class="nqf-sel" id="nqf-pv-broker">
          <option value="alpaca">Alpaca Markets</option>
          <option value="interactive_brokers">Interactive Brokers</option>
          <option value="manual">Manual (self-reported)</option>
        </select>
        <label class="nqf-lbl">Read-Only API Key</label>
        <input class="nqf-inp" id="nqf-pv-key" placeholder="Your read-only API key…" type="password"/>
        <label class="nqf-lbl">API Secret (if required)</label>
        <input class="nqf-inp" id="nqf-pv-secret" placeholder="API secret…" type="password"/>
        <div style="font-size:11px;color:var(--text3);margin-bottom:12px">Your key is used once for verification and never stored. We only record which tickers you hold.</div>
        <div class="nqf-mfoot">
          <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
          <button class="nqf-nbtn" onclick="PortfolioVerify._verify()">Verify</button>
        </div>`,{});
    });
  },

  async _verify(){
    const broker=$('nqf-pv-broker')?.value;
    const key=($('nqf-pv-key')?.value||'').trim();
    if(!key){toast('Enter your API key','error');return;}
    // For manual: just mark as self-reported
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    if(broker==='manual'){
      await sb.from('profiles').update({portfolio_verified:'manual',portfolio_verified_at:new Date().toISOString()}).eq('id',u.id);
      document.querySelector('.nqf-modal-bd')?.remove();
      toast('✅ Portfolio marked as self-reported. Full verification coming soon.','success');
      return;
    }
    // Real broker verification would go through your Worker for security
    // Worker fetches positions and returns ticker list without storing keys
    try{
      const r=await fetch(`${WRK}/verify-portfolio`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({broker,key})});
      if(!r.ok)throw new Error('Verification failed');
      const d=await r.json();
      await sb.from('profiles').update({portfolio_verified:broker,verified_tickers:d.tickers||[],portfolio_verified_at:new Date().toISOString()}).eq('id',u.id);
      document.querySelector('.nqf-modal-bd')?.remove();
      toast(`✅ Verified! Holding ${(d.tickers||[]).length} positions.`,'success');
    }catch{
      toast('Verification failed — check your API key','error');
    }
  },
};
_G.PortfolioVerify=PortfolioVerify;
if(NQF)NQF._verifyPortfolio=()=>PortfolioVerify.openSetup();

/* ═══════════════════════════════════════════════════════════
   23. AMA FORMAT — structured Q&A events
═══════════════════════════════════════════════════════════ */
const AMAFormat={
  /* Open an AMA post in special Q&A mode */
  async open(postId){
    const sb=getSB();if(!sb)return;
    const{data:post}=await sb.from('forum_posts').select('*').eq('id',postId).single();
    if(!post||post.post_type!=='ama')return;
    const{data:questions}=await sb.from('forum_comments')
      .select('*').eq('post_id',postId).is('parent_id',null)
      .order('score',{ascending:false});

    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:800px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.openPost(${postId})">← Back</button>
        <div style="font-size:18px;font-weight:700;flex:1">🎙️ AMA: ${esc(post.title)}</div>
      </div>
      <div style="background:rgba(0,212,170,.06);border:1px solid rgba(0,212,170,.2);border-radius:10px;padding:14px;margin-bottom:16px">
        <div style="font-size:12px;font-weight:700;color:var(--accent,#00d4aa);margin-bottom:6px">AMA Host: ${esc(post.user_name)}</div>
        <div style="font-size:13px;color:var(--text2);line-height:1.7">${linkify(post.body)}</div>
      </div>
      <div style="background:var(--bg3,#131920);border-radius:10px;padding:12px;margin-bottom:16px">
        <div style="font-size:12px;font-weight:700;margin-bottom:8px">Ask a question</div>
        <textarea id="nqf-ama-q" class="nqf-cmt-input" style="width:100%;margin-bottom:8px" placeholder="Ask something specific… top-voted questions get answered first"></textarea>
        <button class="nqf-nbtn" onclick="AMAFormat.submitQuestion(${postId})">Submit Question</button>
      </div>
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);margin-bottom:10px">Questions (sorted by votes)</div>
      <div id="nqf-ama-questions">
        ${!(questions||[]).length?'<div style="color:var(--text3);font-size:13px;text-align:center;padding:24px">No questions yet. Be the first!</div>':''}
        ${(questions||[]).map((q,i)=>`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;padding:14px;margin-bottom:10px">
          <div style="display:flex;gap:12px;align-items:flex-start">
            <div style="display:flex;flex-direction:column;align-items:center;gap:3px;flex-shrink:0">
              <button style="background:none;border:none;cursor:pointer;color:var(--accent,#00d4aa);font-size:16px" onclick="NQForum._vc?.(${q.id},1,this)">▲</button>
              <span style="font-size:13px;font-weight:700;font-family:'JetBrains Mono',monospace;color:${(q.score||0)>0?'var(--accent,#00d4aa)':'var(--text)'}">${q.score||0}</span>
              <button style="background:none;border:none;cursor:pointer;color:var(--text3);font-size:16px" onclick="NQForum._vc?.(${q.id},-1,this)">▼</button>
            </div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
                ${i<3?`<span style="font-size:9px;font-weight:700;padding:1px 6px;border-radius:3px;background:${i===0?'rgba(255,209,102,.2)':i===1?'rgba(139,150,163,.15)':'rgba(205,127,50,.15)'};color:${i===0?'var(--yellow,#ffd166)':i===1?'#8b96a3':'#cd7f32'}">#${i+1}</span>`:''}
                <span style="font-size:12px;color:var(--text3)">${esc(q.user_name)} asked ${timeAgo(q.created_at)}</span>
              </div>
              <div style="font-size:13.5px;font-weight:600;color:var(--text);line-height:1.5;margin-bottom:8px">${esc(q.body)}</div>
              ${q.ama_answered?`<div style="background:rgba(0,212,170,.06);border-left:3px solid var(--accent,#00d4aa);padding:10px 12px;border-radius:0 6px 6px 0;margin-top:8px">
                <div style="font-size:10px;font-weight:700;color:var(--accent,#00d4aa);margin-bottom:5px">✅ ANSWERED by ${esc(post.user_name)}</div>
                <div style="font-size:13px;color:var(--text2);line-height:1.7">${linkify(q.ama_answer||'')}</div>
              </div>`:''}
              ${post.user_id===getUser()?.id&&!q.ama_answered?`<button class="nqf-ghost" style="font-size:11px;padding:3px 9px;margin-top:6px" onclick="AMAFormat.answerModal(${q.id},${postId})">Answer This</button>`:''}
            </div>
          </div>
        </div>`).join('')}
      </div>
    </div>`;
  },

  async submitQuestion(postId){
    requireAuth(async(u)=>{
      const body=($('nqf-ama-q')?.value||'').trim();if(!body){toast('Write your question','error');return;}
      const sb=getSB();if(!sb)return;
      await sb.from('forum_comments').insert({post_id:postId,user_id:u.id,user_name:u.name||u.email,body,likes:0,score:0,ama_answered:false});
      toast('Question submitted!','success');AMAFormat.open(postId);
    });
  },

  answerModal(questionId,postId){
    modal(`
      <div class="nqf-modal-title">✅ Answer Question<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <textarea class="nqf-ta" id="nqf-ama-ans" placeholder="Your answer…" style="min-height:140px"></textarea>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
        <button class="nqf-nbtn" onclick="AMAFormat._answer(${questionId},${postId})">Post Answer</button>
      </div>`,{});
  },

  async _answer(questionId,postId){
    const ans=($('nqf-ama-ans')?.value||'').trim();if(!ans)return;
    const sb=getSB();if(!sb)return;
    await sb.from('forum_comments').update({ama_answered:true,ama_answer:ans}).eq('id',questionId);
    document.querySelector('.nqf-modal-bd')?.remove();toast('✅ Answer posted!','success');AMAFormat.open(postId);
  },
};
_G.AMAFormat=AMAFormat;
if(NQF)NQF._ama=(postId)=>AMAFormat.open(postId);

/* ═══════════════════════════════════════════════════════════
   24. SMART CONDITIONAL NOTIFICATIONS
   "Notify me when a high-rep user posts about $NVDA"
═══════════════════════════════════════════════════════════ */
const SmartNotif={
  _rules:JSON.parse(localStorage.getItem('nqf_notif_rules')||'[]'),

  save(){localStorage.setItem('nqf_notif_rules',JSON.stringify(this._rules));},

  add(rule){this._rules.push({id:Date.now(),...rule});this.save();toast('🔔 Notification rule saved!','success');},

  remove(id){this._rules=this._rules.filter(r=>r.id!==id);this.save();},

  check(post){
    const u=getUser();if(!u)return;
    this._rules.forEach(async rule=>{
      if(rule.userId===u.id)return; // don't notify yourself
      let match=true;
      if(rule.ticker&&!(`${post.title} ${post.body}`.includes(`$${rule.ticker}`)))match=false;
      if(rule.subforum&&post.subforum!==rule.subforum)match=false;
      if(rule.minRep&&(post.author_rep||0)<rule.minRep)match=false;
      if(rule.postType&&post.post_type!==rule.postType)match=false;
      if(rule.minLength&&(post.body||'').length<rule.minLength)match=false;
      if(match){
        await _G.NotifCenter?.send(u.id,'smart_rule',post.user_name,post.id,`Matched your rule: "${rule.label}"`);
      }
    });
  },

  openManager(){
    const modal_=modal(`
      <div class="nqf-modal-title">🔔 Smart Notifications<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <div style="font-size:12.5px;color:var(--text2);margin-bottom:12px">Get notified when specific conditions are met. E.g. "High-rep analyst posts DD about $NVDA".</div>
      <div id="nqf-sn-rules" style="margin-bottom:14px">
        ${!this._rules.length?'<div style="color:var(--text3);font-size:12.5px;text-align:center;padding:16px">No rules yet</div>':''}
        ${this._rules.map(r=>`<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--bg3,#131920);border-radius:7px;margin-bottom:6px">
          <span style="flex:1;font-size:12.5px">${esc(r.label)}</span>
          <button class="nqf-ghost" style="font-size:11px;padding:2px 8px;color:var(--red,#ff4d6d)" onclick="SmartNotif.remove(${r.id});this.closest('.nqf-modal-bd').remove();SmartNotif.openManager()">✕</button>
        </div>`).join('')}
      </div>
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);margin-bottom:8px">Add New Rule</div>
      <label class="nqf-lbl">Rule Name</label>
      <input class="nqf-inp" id="nqf-sn-label" placeholder="e.g. High-rep NVDA DD"/>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
        <div><label class="nqf-lbl">Ticker (optional)</label><input class="nqf-inp" id="nqf-sn-ticker" placeholder="NVDA" style="margin-bottom:0"/></div>
        <div><label class="nqf-lbl">Min Rep (optional)</label><input type="number" class="nqf-inp" id="nqf-sn-rep" placeholder="100" style="margin-bottom:0"/></div>
        <div><label class="nqf-lbl">Subforum (optional)</label>
          <select class="nqf-sel" id="nqf-sn-sub" style="margin-bottom:0">
            <option value="">Any subforum</option>
            ${Object.values(_G.NQForum?._SM||{}).map(s=>`<option value="${s.id}">${s.icon} ${s.label}</option>`).join('')}
          </select></div>
        <div><label class="nqf-lbl">Post Type</label>
          <select class="nqf-sel" id="nqf-sn-type" style="margin-bottom:0">
            <option value="">Any type</option>
            <option value="dd">Deep Dive</option>
            <option value="technical">Technical</option>
            <option value="news">News</option>
          </select></div>
        <div><label class="nqf-lbl">Min Length (chars)</label><input type="number" class="nqf-inp" id="nqf-sn-len" placeholder="500" style="margin-bottom:0"/></div>
      </div>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Close</button>
        <button class="nqf-nbtn" onclick="SmartNotif._add();this.closest('.nqf-modal-bd').remove()">Add Rule</button>
      </div>`,{wide:true});
  },

  _add(){
    const label=($('nqf-sn-label')?.value||'').trim();if(!label){toast('Add a label','error');return;}
    const rule={label,userId:getUser()?.id,ticker:$('nqf-sn-ticker')?.value.toUpperCase()||null,subforum:$('nqf-sn-sub')?.value||null,minRep:parseInt($('nqf-sn-rep')?.value||'0')||null,postType:$('nqf-sn-type')?.value||null,minLength:parseInt($('nqf-sn-len')?.value||'0')||null};
    this.add(rule);
  },
};
_G.SmartNotif=SmartNotif;
if(NQF)NQF._smartNotif=()=>SmartNotif.openManager();

/* Patch loadPosts to check smart notifs on new posts */
new MutationObserver(()=>{
  if(_G.ST?.posts?.length){
    const newest=_G.ST.posts[0];
    if(newest&&Date.now()-new Date(newest.created_at)<300000){SmartNotif.check(newest);}
  }
}).observe(document.body,{childList:true,subtree:true});

/* Wire new features into sidebar and post detail */
new MutationObserver(()=>{
  const nav=document.querySelector('.nqf-ls .nqf-card');if(!nav)return;
  if(nav.querySelector('[onclick*="SmartNotif"]'))return;
  const firstLink=nav.querySelector('.nqf-sl');if(!firstLink)return;
  [{label:'🔔 Smart Notifications',action:'SmartNotif.openManager()'},{label:'✅ Verify Portfolio',action:'NQForum._verifyPortfolio()'},{label:'🎙️ AMA Viewer',action:''}].forEach(item=>{
    if(!item.action)return;
    const el=document.createElement('div');el.className='nqf-sl';el.setAttribute('onclick',item.action);el.textContent=item.label;
    nav.insertBefore(el,firstLink.nextSibling);
  });
}).observe(document.body,{childList:true,subtree:true});

/* Patch post detail to show Debate View and AMA buttons */
const _origOpenPost2=NQF?.openPost;
if(NQF&&_origOpenPost2){
  NQF.openPost=function(id){
    _origOpenPost2.call(this,id);
    setTimeout(()=>{
      const post=_G.ST?.post;if(!post)return;
      const actions=document.querySelector('.nqf-detail-actions');if(!actions)return;
      if(post.post_type==='dd'&&!actions.querySelector('[onclick*="debate"]')){
        const btn=document.createElement('button');btn.className='nqf-ghost';btn.textContent='⚔️ Debate View';btn.onclick=()=>DebateView.open(post.id);actions.appendChild(btn);
      }
      if(post.post_type==='ama'&&!actions.querySelector('[onclick*="ama"]')){
        const btn=document.createElement('button');btn.className='nqf-ghost';btn.textContent='🎙️ AMA View';btn.onclick=()=>AMAFormat.open(post.id);actions.appendChild(btn);
      }
    },500);
  };
}

/* SQL additions:
   alter table forum_comments add column if not exists debate_side text;
   alter table forum_comments add column if not exists ama_answered boolean default false;
   alter table forum_comments add column if not exists ama_answer text;
   alter table forum_posts add column if not exists post_type_ama boolean default false;
*/

console.log('[NQF Signal] v3.0 — +5 features: DebateView, WhaleBand, PortfolioVerify, AMAFormat, SmartNotif');

})(window);
