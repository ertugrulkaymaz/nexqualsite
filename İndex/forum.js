/* ============================================================
   NEXQUAL FORUM — forum.js v4.0
   Complete Reddit-clone for financial community.

   LOAD ORDER:
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
     <script src="forum.js"></script>
     <script src="forum_chat.js"></script>  (Flash Rooms)

   MOUNT: <div id="nqf-root"></div>
   NAV:   onclick="NQForum.open()"
   DB:    run forum_setup_v3.sql first
============================================================ */
;(function(G){'use strict';

/* ═══════ CONFIG ═══════════════════════════════════════════ */
const C={
  SB_URL :'https://ewpgbfwlkvtoxzrxooao.supabase.co',
  SB_KEY :'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV3cGdiZndsa3Z0b3h6cnhvb2FvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2MDM5MjMsImV4cCI6MjA5MDE3OTkyM30.j0owHyLvzp2cif9xliJnbDKm61qVIgZm9pFEeznGerE',
  WRK    : G.NQF_WORKER_URL||'https://lively-rice-aea7nexqual-proxy.ertugrulkaymaz.workers.dev',
  PAGE   : 25,
  COLLAPSE: -3,
  ARCHIVE : 15,
  CHAT_REP: 0,
  MAX_NEST: 6,
  EDIT_WIN: 10,   // minutes user can edit own post/comment
};

/* ═══════ POST TYPES ════════════════════════════════════════ */
const PT={
  dd       :{id:'dd',       label:'Deep Dive',          icon:'🔬',color:'#00d4aa',desc:'Full research: thesis, catalysts, risks',
             fields:[{id:'thesis',label:'Thesis',ph:'Core investment thesis',req:1},{id:'catalysts',label:'Catalysts',ph:'Events that will validate this',req:1},{id:'risks',label:'Risks',ph:'What could invalidate the thesis?',req:1},{id:'valuation',label:'Valuation / Target',ph:'Price target, DCF, multiples…',req:0},{id:'tldr',label:'TL;DR',ph:'One sentence summary',req:0}]},
  question :{id:'question', label:'Question',            icon:'❓',color:'#0088ff',desc:'Ask the community',
             fields:[{id:'question',label:'Question',ph:'Be specific',req:1},{id:'context',label:'Context',ph:'What have you researched?',req:0}]},
  news     :{id:'news',     label:'News / Filing',       icon:'📰',color:'#ff6b35',desc:'SEC, KAP, breaking news',
             fields:[{id:'headline',label:'Headline',ph:'One-line summary',req:1},{id:'source',label:'Source URL',ph:'https://…',req:1},{id:'impact',label:'Market Impact',ph:'Bullish / Bearish?',req:0}]},
  link     :{id:'link',     label:'Link Post',           icon:'🔗',color:'#06d6a0',desc:'Share a URL with discussion',
             fields:[{id:'url',label:'URL',ph:'https://…',req:1},{id:'desc',label:'Why it matters',ph:'Brief comment on this link',req:0}]},
  rumour   :{id:'rumour',   label:'Rumour',              icon:'🔮',color:'#a78bfa',desc:'Unconfirmed — marked as speculation',
             fields:[{id:'claim',label:'The Claim',ph:'What are you hearing?',req:1},{id:'source',label:'Source Quality',ph:'Anonymous / insider / Twitter?',req:1},{id:'verdict',label:'Your Assessment',ph:'How credible?',req:0}]},
  technical:{id:'technical',label:'Technical Analysis',  icon:'📈',color:'#ffd166',desc:'Charts, patterns, price action',
             fields:[{id:'setup',label:'Setup / Pattern',ph:'What are you seeing?',req:1},{id:'levels',label:'Key Levels',ph:'Support, resistance, targets',req:1},{id:'timeframe',label:'Timeframe',ph:'1H / 4H / Daily / Weekly?',req:0},{id:'chart',label:'Chart Link',ph:'TradingView URL or image',req:0}]},
  poll     :{id:'poll',     label:'Poll',                icon:'📊',color:'#06d6a0',desc:'Community vote',
             fields:[{id:'question',label:'Poll Question',ph:'What do you want to vote on?',req:1},{id:'opt1',label:'Option A',ph:'e.g. Bullish',req:1},{id:'opt2',label:'Option B',ph:'e.g. Bearish',req:1},{id:'opt3',label:'Option C',ph:'',req:0},{id:'opt4',label:'Option D',ph:'',req:0}]},
  gallery  :{id:'gallery',  label:'Gallery',             icon:'🖼️',color:'#ff6b35',desc:'Multiple images / charts',
             fields:[{id:'imgs',label:'Image URLs',ph:'One URL per line',req:1},{id:'desc',label:'Description',ph:'Caption for this gallery',req:0}]},
};

/* ═══════ SUBFORUMS ════════════════════════════════════════ */
const SF=[
  {id:'global',label:'Global Markets',icon:'🌍',color:'#0088ff',desc:'US equities, big tech, and global macro',subs:[
    {id:'us-equities', label:'US Equities',      icon:'🇺🇸',ticker:'SPY', rules:['No pump & dump','DD required for price targets','Source all claims']},
    {id:'nvidia',      label:'Nvidia (NVDA)',     icon:'🟢',ticker:'NVDA',rules:['NVDA-related content only','No baseless speculation']},
    {id:'tesla',       label:'Tesla (TSLA)',      icon:'⚡',ticker:'TSLA',rules:['TSLA-related content only']},
    {id:'apple',       label:'Apple (AAPL)',      icon:'🍎',ticker:'AAPL',rules:[]},
    {id:'microsoft',   label:'Microsoft (MSFT)', icon:'🪟',ticker:'MSFT',rules:[]},
    {id:'meta',        label:'Meta (META)',       icon:'👓',ticker:'META', rules:[]},
    {id:'rxrx',        label:'Recursion (RXRX)', icon:'🧬',ticker:'RXRX',rules:[]},
    {id:'options-flow',label:'Options & Flow',   icon:'🌊',ticker:null,  rules:['Greeks required in TA posts','No YOLO without context']},
  ]},
  {id:'local',label:'Commodities & Crypto',icon:'🏦',color:'#ff6b35',desc:'Commodities, crypto and FX',subs:[
    {id:'gold',    label:'Gold & Silver',   icon:'🥇',ticker:'GLD',      rules:[]},
    {id:'bitcoin', label:'Bitcoin',         icon:'₿',  ticker:'BTC',      rules:['No altcoin shilling here']},
    {id:'altcoins',label:'Altcoins & DeFi',icon:'🔮',ticker:null,        rules:['DYOR — no financial advice']},
    {id:'forex',   label:'FX & Macro',     icon:'💱',ticker:'DXY',      rules:[]},
  ]},
  {id:'education',label:'Education',icon:'📚',color:'#a78bfa',desc:'Learn to invest and trade',subs:[
    {id:'fundamental', label:'Fundamental Analysis',icon:'📊',ticker:null,rules:['Educational content only']},
    {id:'technical-ed',label:'Technical Analysis',  icon:'📈',ticker:null,rules:['Include chart links when possible']},
    {id:'beginners',   label:"Beginner's Corner",   icon:'🌱',ticker:null,rules:['No question is too basic','Be kind to newcomers']},
    {id:'strategies',  label:'Trading Strategies',  icon:'♟️',ticker:null,rules:[]},
  ]},
  {id:'general',label:'General',icon:'💬',color:'#00d4aa',desc:'Everything else',subs:[
    {id:'off-topic', label:'Off-Topic',        icon:'🎲',ticker:null,rules:[]},
    {id:'portfolio', label:'Portfolio Sharing',icon:'💼',ticker:null,rules:['No solicitation','Include time horizon']},
    {id:'ama',       label:'AMA / Interviews', icon:'🎙️',ticker:null,rules:['AMA host must verify identity with mods first']},
  ]},
];
const SM={};SF.forEach(c=>c.subs.forEach(s=>{SM[s.id]={...s,catId:c.id,catLabel:c.label,catColor:c.color};}));

/* ═══════ AWARDS ════════════════════════════════════════════ */
const AW=[
  {id:'helpful',   icon:'💡',label:'Helpful',   rep:1, color:'#ffd166'},
  {id:'insightful',icon:'🔭',label:'Insightful',rep:3, color:'#0088ff'},
  {id:'silver',    icon:'🥈',label:'Silver',    rep:5, color:'#8b96a3'},
  {id:'gold',      icon:'🥇',label:'Gold',      rep:10,color:'#ffd166'},
  {id:'diamond',   icon:'💎',label:'Diamond',   rep:25,color:'#00d4aa'},
  {id:'wsb',       icon:'🦍',label:'🦍 Mode',   rep:2, color:'#ff6b35'},
];

/* ═══════ REP LEVELS ════════════════════════════════════════ */
const RL=[
  {min:0,   label:'Lurker',   icon:'👁️',color:'#4a5568'},
  {min:10,  label:'Newcomer', icon:'🌱',color:'#8b96a3'},
  {min:50,  label:'Analyst',  icon:'📊',color:'#0088ff'},
  {min:150, label:'Senior',   icon:'⭐',color:'#ffd166'},
  {min:350, label:'Expert',   icon:'🏆',color:'#ff6b35'},
  {min:700, label:'Oracle',   icon:'🔮',color:'#a78bfa'},
  {min:1500,label:'Legend',   icon:'🦁',color:'#00d4aa'},
];
function repLvl(r){for(let i=RL.length-1;i>=0;i--)if((r||0)>=RL[i].min)return RL[i];return RL[0];}

/* ═══════ FLASH EVENTS ══════════════════════════════════════ */
const FE=[
  {id:'fed',    label:'Fed Meeting',         icon:'🏦',subforum:'forex',  ticker:'DXY' },
  {id:'nvda-q', label:'NVDA Earnings',       icon:'🟢',subforum:'nvidia', ticker:'NVDA'},
  {id:'cpi',    label:'CPI Release',         icon:'📊',subforum:'forex',  ticker:'GLD' },
  {id:'btc-h',  label:'BTC Halving Watch',   icon:'₿', subforum:'bitcoin',ticker:'BTC' },
  {id:'spx',    label:'SPX Options Expiry',  icon:'📈',subforum:'us-equities',ticker:'SPY'},
];

/* ═══════ KEYBOARD SHORTCUTS ════════════════════════════════ */
const KB={
  j:'_navNext',k:'_navPrev',u:'_voteSelected',d:'_downvoteSelected',
  s:'_saveSelected',c:'_openCompose','/':'_focusSearch',
  '?':'_showShortcuts','h':'_goHome','b':'_goBack',
};

/* ═══════ STATE ═════════════════════════════════════════════ */
const ST={
  view:'home',sub:null,post:null,
  posts:[],comments:[],
  liked:new Set(),disliked:new Set(),bookmarked:new Set(),archived:new Set(),
  followed:new Set(),blocked:new Set(),
  pollVotes:{},
  sort:'hot',filter:'all',page:0,hasMore:true,loading:false,
  search:'',replyTo:null,editingComment:null,editingPost:null,
  priceCache:{},notifCount:0,
  selectedPostIdx:-1,
  viewMode:localStorage.getItem('nqf_view')||'card', // 'card'|'compact'|'classic'
  seenPosts:new Set(JSON.parse(localStorage.getItem('nqf_seen')||'[]')),
};

/* ═══════ SUPABASE ══════════════════════════════════════════ */
let _sb=null;
function getSB(){
  if(_sb)return _sb;
  // Try window.sb first (shared from index.html)
  if(G.sb){_sb=G.sb;return _sb;}
  // Try creating our own client
  if(G.supabase){
    _sb=G.supabase.createClient(C.SB_URL,C.SB_KEY,{
      global:{headers:{'apikey':C.SB_KEY,'Authorization':'Bearer '+C.SB_KEY}},
      auth:{storageKey:'nq-auth',autoRefreshToken:true,persistSession:true},
    });
    return _sb;
  }
  return null;
}
function getUser(){return(G.S&&G.S.user)?G.S.user:null;}
function isMod(){const u=getUser();return u&&(u.role==='mod'||u.role==='admin');}

/* ═══════ HELPERS ═══════════════════════════════════════════ */
function $(id){return document.getElementById(id);}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');}

/* Reddit hot score formula */
function hotScore(likes,dislikes,created){
  const score=likes-dislikes;const order=Math.log10(Math.max(Math.abs(score),1));const sign=score>0?1:score<0?-1:0;const epoch=new Date(created).getTime()/1000;return sign*order+(epoch-1134028003)/45000;}

function linkify(text){
  if(!text)return'';let h=esc(text);
  // Cashtags
  h=h.replace(/\$([A-Z]{1,6})\b/g,'<span class="nqf-ct" onmouseenter="NQForum._ctHover(\'$1\',this)" onclick="event.stopPropagation();NQForum._ctClick(\'$1\',this)">$$$1<span class="nqf-ct-pop"></span></span>');
  // URLs
  h=h.replace(/\b(https?:\/\/[^\s<&"]{4,})/g,(_,url)=>{if(/^javascript:|^data:/i.test(url))return esc(url);const safe=url.replace(/"/g,'%22');return`<a href="${safe}" target="_blank" rel="noopener noreferrer nofollow" class="nqf-link">${url.length>55?url.slice(0,55)+'…':url}</a>`;});
  h=h.replace(/\*\*(.{1,400}?)\*\*/g,'<strong>$1</strong>');
  h=h.replace(/\*(.{1,400}?)\*/g,'<em>$1</em>');
  h=h.replace(/~~(.{1,400}?)~~/g,'<s>$1</s>');
  h=h.replace(/`([^`]{1,400})`/g,'<code class="nqf-code">$1</code>');
  h=h.replace(/^>\s(.+)/gm,'<blockquote class="nqf-bq">$1</blockquote>');
  h=h.replace(/^---$/gm,'<hr style="border:none;border-top:1px solid var(--border,rgba(255,255,255,.07));margin:12px 0">');
  h=h.replace(/@([a-zA-Z0-9_]{2,30})/g,'<span class="nqf-mention" onclick="NQForum._openProfile(\'$1\')">@$1</span>');
  h=h.replace(/\n/g,'<br>');
  return h;
}

function timeAgo(d){
  if(!d)return'just now';const s=Math.floor((Date.now()-new Date(d))/1000);
  if(s<60)return`${s}s ago`;const m=Math.floor(s/60);if(m<60)return`${m}m ago`;
  const hr=Math.floor(m/60);if(hr<24)return`${hr}h ago`;
  const dy=Math.floor(hr/24);if(dy<30)return`${dy}d ago`;
  return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
}
function avatarColor(n){const c=['#00d4aa','#0088ff','#ff6b35','#a78bfa','#ffd166','#ff4d6d','#06d6a0','#118ab2'];let h=0;for(let i=0;i<(n||'').length;i++)h=(h*31+n.charCodeAt(i))&0xffffffff;return c[Math.abs(h)%c.length];}
function ini(n){return(n||'U').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);}
function fmt(n){if(!n&&n!==0)return'—';if(Math.abs(n)>=1e9)return(n/1e9).toFixed(2)+'B';if(Math.abs(n)>=1e6)return(n/1e6).toFixed(2)+'M';if(Math.abs(n)>=1e3)return(n/1e3).toFixed(1)+'K';return n.toFixed(2);}
function fmtScore(n){if(!n)return'0';if(n>=1000)return(n/1000).toFixed(1)+'k';return String(n);}

function toast(msg,type='info'){
  if(typeof G.toast==='function'){G.toast(msg,type);return;}
  const t=document.createElement('div');
  t.style.cssText=`position:fixed;bottom:24px;right:24px;z-index:9999;background:${type==='success'?'#00d4aa':type==='error'?'#ff4d6d':'#1a2230'};color:${type==='success'?'#060910':'#e8edf2'};padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;box-shadow:0 4px 24px rgba(0,0,0,.5);font-family:'Sora',sans-serif;transition:opacity .3s;`;
  t.textContent=msg;document.body.appendChild(t);
  setTimeout(()=>{t.style.opacity='0';setTimeout(()=>t.remove(),300);},3000);
}

function requireAuth(cb){
  const u=getUser();if(u){cb(u);return;}
  if(typeof G.openModal==='function'){G.openModal('login');return;}
  toast('Please sign in to continue','error');
}

function modal(html,opts={}){
  const bd=document.createElement('div');bd.className='nqf-modal-bd';
  bd.onclick=e=>{if(e.target===bd){bd.remove();opts.onClose&&opts.onClose();}};
  bd.innerHTML=`<div class="nqf-modal-card${opts.wide?' wide':''}" onclick="event.stopPropagation()">${html}</div>`;
  document.body.appendChild(bd);return bd;
}

function markSeen(postId){
  ST.seenPosts.add(postId);
  const arr=[...ST.seenPosts].slice(-200);
  localStorage.setItem('nqf_seen',JSON.stringify(arr));
}

/* ═══════ PRICE ════════════════════════════════════════════ */
async function fetchPrice(ticker){
  const cached=ST.priceCache[ticker];if(cached&&Date.now()-cached.ts<60000)return cached.data;
  try{const r=await fetch(`${C.WRK}/price/${ticker}`);if(!r.ok)throw 0;const d=await r.json();ST.priceCache[ticker]={data:d,ts:Date.now()};return d;}
  catch{try{const r2=await fetch(`${C.WRK}/quote/${ticker}`);const d2=await r2.json();ST.priceCache[ticker]={data:d2,ts:Date.now()};return d2;}catch{return null;}}
}

/* ── Real-time price refresh ──────────────────────────────
   Refreshes every 30 seconds while the user is on a
   subforum page. Updates: price strip, chat room header,
   Flash Room price badge, cashtag popups.
──────────────────────────────────────────────────────── */
let _priceInterval=null;
function startPriceRefresh(ticker){
  if(_priceInterval)clearInterval(_priceInterval);
  // Force-clear cache so we always get fresh data
  delete ST.priceCache[ticker];

  const doUpdate=async()=>{
    delete ST.priceCache[ticker]; // bypass cache on every tick
    const d=await fetchPrice(ticker);if(!d)return;
    const price=(d.price||0);
    const chg=(d.chg||0);
    const chgPct=chg.toFixed(2);
    const hi=(d.high||0).toFixed(2);
    const lo=(d.low||0).toFixed(2);
    const vol=fmt(d.vol);
    const dir=chg>=0?'up':'dn';
    const col=chg>=0?'var(--green,#00d4aa)':'var(--red,#ff4d6d)';
    const sign=chg>=0?'+':'';

    // 1. Price strip (top of subforum page)
    const pp=$('nqf-strip-px');const pc=$('nqf-strip-chg');
    const ph=$('nqf-strip-hi');const pl=$('nqf-strip-lo');const pv=$('nqf-strip-vol');
    if(pp)pp.textContent=`$${price.toFixed(2)}`;
    if(pc){pc.textContent=`${sign}${chgPct}%`;pc.className=`nqf-strip-chg ${dir}`;}
    if(ph)ph.textContent=`H: $${hi}`;
    if(pl)pl.textContent=`L: $${lo}`;
    if(pv)pv.textContent=`Vol: ${vol}`;

    // 2. Ticker Room header price (in right panel chat)
    const trPrice=$('nqf-tr-price-'+ticker);
    if(trPrice){trPrice.textContent=`$${price.toFixed(2)} ${sign}${chgPct}%`;trPrice.style.color=col;}

    // 3. Flash Room header price
    const frPrice=$('nqf-fr-price');
    if(frPrice){frPrice.textContent=`$${ticker} ${sign}${chgPct}%`;frPrice.className=`nqf-fr-price ${dir}`;}

    // 4. Page title (browser tab)
    const origTitle=document.title.replace(/^\$[\w.]+ .* \| /,'');
    document.title=`$${ticker} $${price.toFixed(2)} ${sign}${chgPct}% | ${origTitle}`;

    // 5. All cashtag popups currently open for this ticker
    document.querySelectorAll(`#nqf-ct-${ticker}`).forEach(pop=>{
      if(!pop.dataset.l)return;
      pop.innerHTML=`<div style="font-weight:700;font-size:13px;margin-bottom:4px">$${ticker}</div>
        <div style="font-size:15px;font-weight:700;font-family:'JetBrains Mono',monospace">$${price.toFixed(2)}</div>
        <div style="font-size:12px;font-weight:700;color:${col}">${sign}${chgPct}%</div>
        <div style="font-size:10.5px;color:var(--text3);margin-top:5px">H: $${hi} · L: $${lo}</div>
        <div style="font-size:10.5px;color:var(--text3)">Vol: ${vol}</div>`;
    });
  };

  doUpdate(); // immediate first call
  _priceInterval=setInterval(doUpdate,30000); // then every 30s
}

function stopPriceRefresh(){
  if(_priceInterval){clearInterval(_priceInterval);_priceInterval=null;}
  document.title=document.title.replace(/^\$[\w.]+ .* \| /,'');
}

async function fetchNews(q){
  try{const r=await fetch(`${C.WRK}/news?q=${encodeURIComponent(q||'markets')}`);if(!r.ok)return[];const d=await r.json();return d.articles||d.results||d||[];}catch{return[];}
}

/* ═══════ DB LAYER ═════════════════════════════════════════ */
async function dbPosts(sub,sort,page,type,feedIds){
  const sb=getSB();if(!sb)return[];
  const from=page*C.PAGE,to=from+C.PAGE-1;
  let q=sb.from('forum_posts').select('*').range(from,to);
  if(feedIds&&feedIds.length)q=q.in('subforum',feedIds);
  else if(sub)q=q.eq('subforum',sub);
  if(type&&type!=='all')q=q.eq('post_type',type);
  // Pinned always first
  if(sort==='new')q=q.order('pinned',{ascending:false}).order('created_at',{ascending:false});
  else if(sort==='top')q=q.order('pinned',{ascending:false}).order('likes',{ascending:false});
  else if(sort==='controversial')q=q.order('pinned',{ascending:false}).order('comment_count',{ascending:false});
  else if(sort==='gilded')q=q.gt('award_count',0).order('award_count',{ascending:false});
  else if(sort==='rising')q=q.order('created_at',{ascending:false}).limit(100); // client-side filter
  else q=q.order('pinned',{ascending:false}).order('created_at',{ascending:false});
  const{data,error}=await q;if(error){console.error('[NQF]',error);return[];}
  let posts=data||[];
  if(sort==='hot')posts=posts.sort((a,b)=>hotScore(b.likes,b.dislikes,b.created_at)-hotScore(a.likes,a.dislikes,a.created_at));
  if(sort==='rising')posts=posts.filter(p=>{const age=(Date.now()-new Date(p.created_at))/3600000;return age<24&&p.likes>2;}).sort((a,b)=>(b.likes/Math.max(1,(Date.now()-new Date(b.created_at))/3600000))-(a.likes/Math.max(1,(Date.now()-new Date(a.created_at))/3600000)));
  return posts;
}
async function dbPost(id){const sb=getSB();if(!sb)return null;const{data}=await sb.from('forum_posts').select('*').eq('id',id).single();return data;}
async function dbComments(postId){const sb=getSB();if(!sb)return[];const{data}=await sb.from('forum_comments').select('*').eq('post_id',postId).order('created_at',{ascending:true});return data||[];}
async function dbUserSets(uid){
  const sb=getSB();if(!sb||!uid)return;
  const[l,dl,b,a,pv,fol]=await Promise.all([
    sb.from('forum_likes').select('post_id').eq('user_id',uid),
    sb.from('forum_dislikes').select('post_id').eq('user_id',uid),
    sb.from('forum_bookmarks').select('post_id').eq('user_id',uid),
    sb.from('forum_archives').select('post_id').eq('user_id',uid),
    sb.from('forum_poll_votes').select('post_id,option_id').eq('user_id',uid),
    sb.from('forum_follows').select('following_id').eq('follower_id',uid),
  ]);
  ST.liked     =new Set((l.data||[]).map(r=>r.post_id));
  ST.disliked  =new Set((dl.data||[]).map(r=>r.post_id));
  ST.bookmarked=new Set((b.data||[]).map(r=>r.post_id));
  ST.archived  =new Set((a.data||[]).map(r=>r.post_id));
  ST.pollVotes =Object.fromEntries((pv.data||[]).map(r=>[r.post_id,r.option_id]));
  ST.followed  =new Set((fol.data||[]).map(r=>r.following_id));
}
async function dbProfile(username){const sb=getSB();if(!sb)return null;const{data}=await sb.from('profiles').select('*').eq('username',username).single();return data;}
async function dbNotifications(uid){
  const sb=getSB();if(!sb||!uid)return[];
  const{data}=await sb.from('forum_notifications').select('*').eq('user_id',uid).eq('read',false).order('created_at',{ascending:false}).limit(20);
  return data||[];
}

async function dbVote(postId,dir){
  const sb=getSB();const u=getUser();if(!sb||!u)return;
  const wasLiked=ST.liked.has(postId),wasDisliked=ST.disliked.has(postId);
  if(dir==='up'){
    if(wasLiked){ST.liked.delete(postId);await sb.from('forum_likes').delete().eq('user_id',u.id).eq('post_id',postId);await sb.rpc('decrement_post_likes',{p_id:postId}).catch(()=>{});}
    else{
      ST.liked.add(postId);await sb.from('forum_likes').insert({user_id:u.id,post_id:postId}).catch(()=>{});await sb.rpc('increment_post_likes',{p_id:postId}).catch(()=>{});
      if(wasDisliked){ST.disliked.delete(postId);await sb.from('forum_dislikes').delete().eq('user_id',u.id).eq('post_id',postId);await sb.rpc('decrement_post_dislikes',{p_id:postId}).catch(()=>{});}
      const p=ST.posts.find(x=>x.id===postId)||ST.post;if(p?.user_id&&p.user_id!==u.id)await sb.rpc('add_reputation',{p_user_id:p.user_id,p_delta:2}).catch(()=>{});
    }
  }else{
    if(wasDisliked){ST.disliked.delete(postId);await sb.from('forum_dislikes').delete().eq('user_id',u.id).eq('post_id',postId);await sb.rpc('decrement_post_dislikes',{p_id:postId}).catch(()=>{});}
    else{
      ST.disliked.add(postId);await sb.from('forum_dislikes').insert({user_id:u.id,post_id:postId}).catch(()=>{});await sb.rpc('increment_post_dislikes',{p_id:postId}).catch(()=>{});
      if(wasLiked){ST.liked.delete(postId);await sb.from('forum_likes').delete().eq('user_id',u.id).eq('post_id',postId);await sb.rpc('decrement_post_likes',{p_id:postId}).catch(()=>{});}
    }
  }
}
async function dbBm(postId){const sb=getSB();const u=getUser();if(!sb||!u)return;if(ST.bookmarked.has(postId)){ST.bookmarked.delete(postId);await sb.from('forum_bookmarks').delete().eq('user_id',u.id).eq('post_id',postId);}else{ST.bookmarked.add(postId);await sb.from('forum_bookmarks').insert({user_id:u.id,post_id:postId});}}
async function dbArchive(postId){const sb=getSB();const u=getUser();if(!sb||!u)return;if(ST.archived.has(postId)){ST.archived.delete(postId);await sb.from('forum_archives').delete().eq('user_id',u.id).eq('post_id',postId);await sb.rpc('decrement_archive_votes',{p_id:postId}).catch(()=>{});}else{ST.archived.add(postId);await sb.from('forum_archives').insert({user_id:u.id,post_id:postId});await sb.rpc('increment_archive_votes',{p_id:postId}).catch(()=>{});}}
async function dbVoteComment(cId,delta){const sb=getSB();const u=getUser();if(!sb||!u)return;await sb.rpc('vote_comment',{p_comment_id:cId,p_user_id:u.id,p_delta:delta}).catch(()=>{});const c=ST.comments.find(x=>x.id===cId);if(c?.user_id&&c.user_id!==u.id)await sb.rpc('add_reputation',{p_user_id:c.user_id,p_delta:delta}).catch(()=>{});}
async function dbAward(postId,awardId){const sb=getSB();const u=getUser();if(!sb||!u)return false;const{error}=await sb.from('forum_awards').insert({post_id:postId,user_id:u.id,award_id:awardId});if(error)return false;const aw=AW.find(a=>a.id===awardId);const p=ST.posts.find(x=>x.id===postId)||ST.post;if(aw&&p?.user_id&&p.user_id!==u.id)await sb.rpc('add_reputation',{p_user_id:p.user_id,p_delta:aw.rep}).catch(()=>{});await sb.rpc('increment_award_count',{p_id:postId}).catch(()=>{});return true;}
async function dbFollow(userId,username){const sb=getSB();const u=getUser();if(!sb||!u)return;if(ST.followed.has(userId)){ST.followed.delete(userId);await sb.from('forum_follows').delete().eq('follower_id',u.id).eq('following_id',userId);}else{ST.followed.add(userId);await sb.from('forum_follows').insert({follower_id:u.id,following_id:userId});}}
async function dbSubscribe(subId){const sb=getSB();const u=getUser();if(!sb||!u)return;const feed=JSON.parse(localStorage.getItem('nqf_feed')||'[]');const idx=feed.indexOf(subId);if(idx>-1)feed.splice(idx,1);else feed.push(subId);localStorage.setItem('nqf_feed',JSON.stringify(feed));}
async function dbVotePoll(postId,optId){const sb=getSB();const u=getUser();if(!sb||!u)return false;if(ST.pollVotes[postId]){toast('Already voted','error');return false;}const{error}=await sb.from('forum_poll_votes').insert({post_id:postId,user_id:u.id,option_id:optId});if(error)return false;ST.pollVotes[postId]=optId;await sb.rpc('increment_poll_option',{p_post_id:postId,p_option_id:optId}).catch(()=>{});return true;}
async function dbCrosspost(postId,targetSub){const sb=getSB();const u=getUser();if(!sb||!u)return false;const orig=await dbPost(postId);if(!orig)return false;const{error}=await sb.from('forum_posts').insert({user_id:u.id,user_name:u.name||u.email,subforum:targetSub,title:`[Crosspost] ${orig.title}`,body:orig.body,tags:orig.tags,post_type:orig.post_type,structured:orig.structured,crosspost_from:postId,likes:0,dislikes:0,comment_count:0,archive_votes:0,award_count:0});if(error){toast('Error: '+error.message,'error');return false;}await sb.rpc('add_reputation',{p_user_id:u.id,p_delta:2}).catch(()=>{});return true;}
async function dbSubmitPost(payload){const sb=getSB();const u=getUser();if(!sb||!u)return false;const{error}=await sb.from('forum_posts').insert({user_id:u.id,user_name:u.name||u.email,...payload,likes:0,dislikes:0,comment_count:0,archive_votes:0,award_count:0});if(error){toast('Error: '+error.message,'error');return false;}await sb.rpc('add_reputation',{p_user_id:u.id,p_delta:5}).catch(()=>{});return true;}
async function dbSubmitComment(payload){const sb=getSB();const u=getUser();if(!sb||!u)return false;const{error}=await sb.from('forum_comments').insert({user_id:u.id,user_name:u.name||u.email,...payload,likes:0,score:0});if(error){toast('Error: '+error.message,'error');return false;}await sb.rpc('add_reputation',{p_user_id:u.id,p_delta:2}).catch(()=>{});return true;}
async function dbEditPost(postId,title,body){const sb=getSB();const u=getUser();if(!sb||!u)return false;const{error}=await sb.from('forum_posts').update({title,body,edited:true,edited_at:new Date().toISOString()}).eq('id',postId).eq('user_id',u.id);return!error;}
async function dbEditComment(cId,body){const sb=getSB();const u=getUser();if(!sb||!u)return false;const{error}=await sb.from('forum_comments').update({body,edited:true,edited_at:new Date().toISOString()}).eq('id',cId).eq('user_id',u.id);return!error;}
async function dbMod(action,postId,value){const sb=getSB();if(!sb||!isMod())return;const updates={pin:{pinned:value},lock:{locked:value},flair:{flair:value},remove:{removed:true,removed_by:getUser()?.name},spoiler:{spoiler:value},nsfw:{nsfw:value},oc_verify:{oc_verified:true},sticky:{stickied_comment:value}};await sb.from('forum_posts').update(updates[action]||{}).eq('id',postId);}
async function dbStickyComment(cId,postId){const sb=getSB();if(!sb||!isMod())return;await sb.from('forum_comments').update({stickied:true}).eq('id',cId);await sb.from('forum_posts').update({stickied_comment_id:cId}).eq('id',postId);}
async function dbReport(type,id,reason){const sb=getSB();const u=getUser();if(!sb||!u)return;await sb.from('forum_reports').insert({[type+'_id']:id,reporter_id:u.id,reason}).catch(()=>{});}
async function dbMarkNotifRead(){const sb=getSB();const u=getUser();if(!sb||!u)return;await sb.from('forum_notifications').update({read:true}).eq('user_id',u.id);}

/* ═══════ STYLES ════════════════════════════════════════════ */
function injectStyles(){
  if($('nqf-styles'))return;
  const s=document.createElement('style');s.id='nqf-styles';
  s.textContent=`
/* ═══════════════════════════════════════════
   NEXQUAL FORUM — Reddit-style Design System
═══════════════════════════════════════════ */
#nqf-root{font-family:'Sora',sans-serif;color:var(--text,#e8edf2);background:var(--bg,#060910);}
#nqf-root *,#nqf-root *::before,#nqf-root *::after{box-sizing:border-box;}

/* ── SCROLL PROGRESS ── */
#nqf-scroll-bar{position:fixed;top:0;left:0;height:3px;background:linear-gradient(90deg,#00d4aa,#0088ff);width:0%;z-index:9999;pointer-events:none;box-shadow:0 0 6px rgba(0,212,170,.6);}

/* ── LAYOUT — Reddit 3-col ── */
.nqf-wrap{max-width:100%;margin:0 auto;padding:0 16px 80px;display:grid;grid-template-columns:240px 1fr 312px;gap:16px;width:100%;box-sizing:border-box;overflow:hidden;}
.nqf-wrap.two{grid-template-columns:240px 1fr;}
.nqf-wrap.one{grid-template-columns:1fr;max-width:740px;margin:0 auto;}
#nqf-root{overflow-x:hidden;width:100%;max-width:100vw;box-sizing:border-box;}

@media(max-width:1100px){
  .nqf-wrap,.nqf-wrap.two{grid-template-columns:200px 1fr;}
  .nqf-rp{display:none!important;}
}
@media(max-width:800px){
  .nqf-wrap,.nqf-wrap.two,.nqf-wrap.one{grid-template-columns:1fr;padding:8px 10px 80px;}
  .nqf-ls{display:none!important;}
  .nqf-rp{display:none!important;}
  .nqf-topbar-title{font-size:16px;}
  .nqf-detail-title{font-size:18px;}
  .nqf-modal-card{padding:16px;border-radius:12px 12px 0 0;max-height:95vh;margin:0;width:100%;max-width:100%;}
  .nqf-modal-bd{align-items:flex-end;padding:0;}
  .nqf-modal-card.wide{max-width:100%;}
}
@media(max-width:600px){
  .nqf-wrap,.nqf-wrap.two,.nqf-wrap.one{padding:4px 0 72px;}
  .nqf-pc{border-radius:0;border-left:none;border-right:none;margin-bottom:1px;}
  .nqf-pc-title{font-size:14px;line-height:1.3;}
  .nqf-pc-preview{-webkit-line-clamp:2;font-size:13px;}
  .nqf-vote-col{min-width:36px;padding:6px 3px;}
  .nqf-arr{font-size:16px;}
  .nqf-act-btn{padding:4px 6px;font-size:11px;}
  .nqf-pc-body{padding:6px 8px 6px 0;}
  .nqf-detail-card{padding:12px;border-radius:0;border-left:none;border-right:none;}
  .nqf-detail-title{font-size:16px;}
  .nqf-cmts{padding:12px;border-radius:0;border-left:none;border-right:none;}
  .nqf-cmt-input{min-height:70px;}
  .nqf-cat-grid{grid-template-columns:1fr 1fr;gap:6px;}
  .nqf-cat-card{padding:10px;}
  .nqf-nbtn{padding:6px 12px;font-size:12px;border-radius:20px;}
  .nqf-strip{padding:7px 10px;}
  .nqf-strip-px{font-size:15px;}
  .nqf-tf{padding:4px 6px;}
  .nqf-tfb{padding:4px 9px;font-size:11px;}
  .nqf-ctrl{padding:4px 8px;}
  .nqf-ci.nested{margin-left:10px;padding-left:8px;}
  .nqf-flash-strip{padding:0 8px;}
  #nqf-fab{width:48px;height:48px;font-size:20px;bottom:64px;right:12px;}
  #nqf-top-btn{display:none!important;}
  .nqf-disclaimer{margin:8px 8px 8px;border-radius:4px;}
  .nqf-bc{padding:0 8px;}
  .nqf-topbar{padding:0 8px;}
  .nqf-ctrl{margin:0 8px 8px;}
  .nqf-tf{margin:0 8px 6px;}
  .nqf-srch{margin:0 8px 6px;}
}
@media(max-width:380px){
  .nqf-pc-title{font-size:13px;}
  .nqf-act-btn{font-size:10px;padding:3px 5px;}
  .nqf-cat-grid{grid-template-columns:1fr;}
  .nqf-sb{padding:4px 8px;font-size:11px;}
  .nqf-topbar-title{font-size:14px;}
}
@media(hover:none) and (pointer:coarse){
  .nqf-arr{min-width:36px;min-height:36px;display:flex;align-items:center;justify-content:center;}
  .nqf-act-btn{min-height:36px;}
  .nqf-ghost{min-height:36px;}
  .nqf-nbtn{min-height:40px;}
  .nqf-cmt-submit{min-height:40px;}
  .nqf-tr-send{width:40px;height:40px;}
  .nqf-inp,.nqf-ta,.nqf-sel,.nqf-cmt-input,.nqf-srch,.nqf-tr-input{font-size:16px!important;}
}

/* ── MOBILE BOTTOM NAV ── */
#nqf-mobile-bottom-nav{display:none;}
@media(max-width:800px){
  #nqf-mobile-bottom-nav{
    display:flex;position:fixed;bottom:0;left:0;right:0;z-index:300;
    background:rgba(13,17,23,.97);border-top:1px solid rgba(255,255,255,.08);
    backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
    padding-bottom:max(8px,env(safe-area-inset-bottom));
  }
  .nqf-mbn-item{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;padding:8px 0;color:rgba(255,255,255,.4);transition:color .15s;border:none;background:none;font-family:'Sora',sans-serif;}
  .nqf-mbn-item.active,.nqf-mbn-item:hover{color:#ff4500;}
  .nqf-mbn-icon{font-size:22px;line-height:1;}
  .nqf-mbn-label{font-size:9px;font-weight:600;letter-spacing:.3px;text-transform:uppercase;}
}

/* ── SAFE AREA (iPhone notch/home bar) ── */
@supports(padding-bottom: env(safe-area-inset-bottom)){
  #nqf-mobile-bottom-nav{padding-bottom:env(safe-area-inset-bottom);}
  @media(max-width:800px){.nqf-wrap{padding-bottom:calc(72px + env(safe-area-inset-bottom));}}}


/* ── LEFT SIDEBAR ── */
.nqf-ls{position:sticky;top:var(--nav-h,56px);align-self:start;max-height:calc(100vh - var(--nav-h,56px));overflow-y:auto;scrollbar-width:none;}
.nqf-ls::-webkit-scrollbar{display:none;}
.nqf-rp{position:sticky;top:var(--nav-h,56px);align-self:start;max-height:calc(100vh - var(--nav-h,56px));overflow-y:auto;scrollbar-width:none;}
.nqf-rp::-webkit-scrollbar{display:none;}

/* ── CARDS ── */
.nqf-card{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;overflow:hidden;margin-bottom:8px;}
.nqf-card-head{padding:8px 12px;font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3,#4a5568);border-bottom:1px solid var(--border,rgba(255,255,255,.07));}

/* ── SIDEBAR LINKS ── */
.nqf-sl{display:flex;align-items:center;gap:8px;padding:7px 12px;cursor:pointer;font-size:13px;color:var(--text2,#8b96a3);transition:background .1s,color .1s;user-select:none;border-radius:2px;}
.nqf-sl:hover{background:rgba(255,255,255,.06);color:var(--text,#e8edf2);}
.nqf-sl.active{background:rgba(0,212,170,.1);color:var(--accent,#00d4aa);font-weight:600;}
.nqf-sl-ico{font-size:16px;width:20px;text-align:center;flex-shrink:0;}
.nqf-scat{padding:10px 12px 3px;font-size:10px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--text3,#4a5568);}

/* ── TOPBAR ── */
.nqf-topbar{display:flex;align-items:center;gap:10px;margin-bottom:12px;}
.nqf-topbar-title{font-size:18px;font-weight:700;letter-spacing:-.4px;flex:1;display:flex;align-items:center;gap:8px;}
.nqf-nbtn{padding:7px 16px;border-radius:20px;background:var(--accent,#00d4aa);color:#060910;font-size:13px;font-weight:700;border:none;cursor:pointer;font-family:'Sora',sans-serif;white-space:nowrap;transition:filter .15s;}
.nqf-nbtn:hover{filter:brightness(1.1);}
.nqf-bc{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--text3,#4a5568);margin-bottom:10px;}
.nqf-bc span{cursor:pointer;transition:color .1s;}.nqf-bc span:hover{color:var(--accent,#00d4aa);}
.nqf-bc .sep{opacity:.3;}

/* ── DISCLAIMER ── */
.nqf-disclaimer{background:rgba(255,77,109,.04);border:1px solid rgba(255,77,109,.15);border-radius:4px;padding:8px 12px;font-size:11px;color:var(--text3,#4a5568);line-height:1.6;margin-bottom:10px;}

/* ── SORT CONTROLS — Reddit style ── */
.nqf-ctrl{display:flex;align-items:center;gap:4px;margin-bottom:8px;background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;padding:6px 8px;flex-wrap:wrap;}
.nqf-sb{display:flex;align-items:center;gap:5px;padding:6px 12px;border-radius:20px;font-size:13px;font-weight:700;cursor:pointer;border:none;background:transparent;color:var(--text2,#8b96a3);font-family:'Sora',sans-serif;transition:all .1s;white-space:nowrap;}
.nqf-sb:hover{background:rgba(255,255,255,.07);color:var(--text,#e8edf2);}
.nqf-sb.on{background:rgba(255,255,255,.1);color:var(--text,#e8edf2);}
.nqf-tf{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;padding:6px 8px;margin-bottom:6px;}
.nqf-tf::-webkit-scrollbar{display:none;}
.nqf-tfb{padding:5px 12px;border-radius:20px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid transparent;background:transparent;color:var(--text3,#4a5568);font-family:'Sora',sans-serif;white-space:nowrap;transition:all .1s;flex-shrink:0;}
.nqf-tfb:hover{color:var(--text2,#8b96a3);}
.nqf-tfb.on{background:rgba(255,255,255,.1);color:var(--text,#e8edf2);}
.nqf-srch{flex:1;min-width:120px;background:rgba(255,255,255,.06);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:20px;padding:6px 14px;font-size:13px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;transition:border-color .15s;}
.nqf-srch:focus{border-color:var(--accent,#00d4aa);}
.nqf-srch::placeholder{color:var(--text3,#4a5568);}
.nqf-view-toggle{display:flex;gap:2px;margin-left:auto;flex-shrink:0;}
.nqf-vtb{width:32px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:4px;border:none;background:transparent;cursor:pointer;font-size:16px;color:var(--text3,#4a5568);transition:all .1s;}
.nqf-vtb:hover{background:rgba(255,255,255,.07);color:var(--text,#e8edf2);}
.nqf-vtb.on{background:rgba(255,255,255,.1);color:var(--accent,#00d4aa);}

/* ── PRICE STRIP ── */
.nqf-strip{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;padding:10px 14px;display:flex;align-items:center;gap:14px;margin-bottom:8px;flex-wrap:wrap;}
.nqf-strip-sym{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:12px;color:var(--text3,#4a5568);}
.nqf-strip-px{font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:700;}
.nqf-strip-chg{font-family:'JetBrains Mono',monospace;font-size:13px;font-weight:700;padding:3px 10px;border-radius:4px;}
.nqf-strip-chg.up{background:rgba(0,212,170,.15);color:#00d4aa;}
.nqf-strip-chg.dn{background:rgba(255,77,109,.15);color:#ff4d6d;}

/* ── POST CARD — Reddit style ── */
.nqf-pc{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;margin-bottom:8px;display:flex;position:relative;cursor:pointer;transition:border-color .1s;}
.nqf-pc:hover{border-color:rgba(255,255,255,.2);}
.nqf-pc.pinned{border-color:rgba(0,212,170,.3);}
.nqf-pc.removed{opacity:.3;pointer-events:none;}

/* Vote column */
.nqf-vote-col{display:flex;flex-direction:column;align-items:center;padding:8px 4px;gap:2px;min-width:40px;background:rgba(0,0,0,.2);border-radius:4px 0 0 4px;flex-shrink:0;}
.nqf-arr{background:none;border:none;cursor:pointer;font-size:18px;color:var(--text3,#4a5568);padding:2px;border-radius:2px;transition:color .1s;line-height:1;}
.nqf-arr:hover,.nqf-arr.up{color:#ff4500;}
.nqf-arr.dn,.nqf-arr.dn:hover{color:#7193ff;}
.nqf-vote-score{font-size:12px;font-weight:700;font-family:'JetBrains Mono',monospace;color:var(--text,#e8edf2);min-width:24px;text-align:center;}
.nqf-vote-score.pos{color:#ff4500;}
.nqf-vote-score.neg{color:#7193ff;}

/* Post body */
.nqf-pc-body{flex:1;min-width:0;padding:8px 10px;}
.nqf-pc-head{display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;}
.nqf-av{border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;color:#060910;flex-shrink:0;}
.nqf-pc-meta{flex:1;font-size:12px;color:var(--text3,#4a5568);}
.nqf-pc-sub{font-weight:700;color:var(--text,#e8edf2);cursor:pointer;font-size:12px;}
.nqf-pc-sub:hover{text-decoration:underline;}
.nqf-pc-author-lbl{font-size:12px;color:var(--text3,#4a5568);}
.nqf-pc-author{color:var(--text2,#8b96a3);cursor:pointer;font-size:12px;}
.nqf-pc-author:hover{text-decoration:underline;}
.nqf-pc-time{font-size:12px;color:var(--text3,#4a5568);}
.nqf-type-bdg{font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;flex-shrink:0;}
.nqf-sub-bdg{font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;flex-shrink:0;}
.nqf-pc-title{font-size:18px;font-weight:700;line-height:1.3;margin-bottom:6px;letter-spacing:-.3px;color:var(--text,#e8edf2);}
.nqf-pc-preview{font-size:14px;color:var(--text2,#8b96a3);line-height:1.65;margin-bottom:8px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}

/* Post footer */
.nqf-pc-foot{display:flex;align-items:center;gap:2px;flex-wrap:wrap;}
.nqf-act-btn{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--text3,#4a5568);background:none;border:none;cursor:pointer;font-family:'Sora',sans-serif;padding:6px 8px;border-radius:2px;transition:all .1s;white-space:nowrap;}
.nqf-act-btn:hover{background:rgba(255,255,255,.07);color:var(--text2,#8b96a3);}
.nqf-act-btn.on{color:#ff4500;}
.nqf-act-btn.bm{color:#ffd166;}
.nqf-tag{font-size:11px;padding:2px 7px;border-radius:2px;background:rgba(255,255,255,.05);border:none;color:var(--text3,#4a5568);cursor:pointer;transition:all .1s;font-weight:600;}
.nqf-tag:hover{background:rgba(255,255,255,.1);color:var(--accent,#00d4aa);}
.nqf-aw-chip{font-size:12px;display:flex;align-items:center;gap:2px;padding:2px 7px;border-radius:2px;background:rgba(255,255,255,.05);}
.nqf-pin-lbl{font-size:10px;font-weight:700;color:#00d4aa;position:absolute;top:8px;right:10px;}

/* ── DD BLOCK ── */
.nqf-dd{background:rgba(255,255,255,.04);border-radius:4px;padding:10px 14px;margin:4px 0 8px;border-left:3px solid var(--accent,#00d4aa);}
.nqf-dd-lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--text3,#4a5568);margin-bottom:2px;}
.nqf-dd-val{font-size:13px;color:var(--text2,#8b96a3);line-height:1.6;}

/* ── POLL ── */
.nqf-poll{background:rgba(255,255,255,.03);border-radius:4px;padding:14px;margin:4px 0 8px;border:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-poll-q{font-size:14px;font-weight:600;margin-bottom:10px;}
.nqf-poll-opt{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:4px;border:1px solid var(--border,rgba(255,255,255,.1));margin-bottom:6px;cursor:pointer;transition:all .1s;position:relative;overflow:hidden;}
.nqf-poll-opt:hover{border-color:rgba(255,255,255,.2);}
.nqf-poll-opt.voted{border-color:#ff4500;}
.nqf-poll-bar{position:absolute;left:0;top:0;height:100%;background:rgba(255,69,0,.08);pointer-events:none;}
.nqf-poll-lbl{font-size:13px;font-weight:600;position:relative;z-index:1;}
.nqf-poll-pct{font-size:12px;color:var(--text3,#4a5568);margin-left:auto;position:relative;z-index:1;font-family:'JetBrains Mono',monospace;}

/* ── SPINNER & EMPTY ── */
.nqf-spin-wrap{display:flex;align-items:center;justify-content:center;padding:40px;}
.nqf-spin{width:24px;height:24px;border:2px solid rgba(255,255,255,.1);border-top-color:#00d4aa;border-radius:50%;animation:nqf-spin .7s linear infinite;}
@keyframes nqf-spin{to{transform:rotate(360deg);}}
.nqf-empty{padding:48px 20px;text-align:center;}
.nqf-empty-ico{font-size:40px;margin-bottom:12px;}
.nqf-empty-t{font-size:18px;font-weight:700;color:var(--text,#e8edf2);margin-bottom:6px;}
.nqf-load-more{width:100%;padding:10px;margin-top:4px;border-radius:4px;background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));color:var(--text2,#8b96a3);font-size:13px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;transition:all .1s;}
.nqf-load-more:hover{border-color:rgba(255,255,255,.2);color:var(--text,#e8edf2);}
.nqf-sentinel{height:1px;}

/* ── HOME CATEGORY GRID ── */
.nqf-cat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;}
@media(max-width:500px){.nqf-cat-grid{grid-template-columns:1fr;}}
.nqf-cat-card{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;padding:14px;cursor:pointer;transition:border-color .1s;}
.nqf-cat-card:hover{border-color:rgba(255,255,255,.2);}
.nqf-cat-icon{font-size:22px;margin-bottom:6px;}
.nqf-cat-label{font-size:14px;font-weight:700;margin-bottom:2px;}
.nqf-cat-desc{font-size:12px;color:var(--text3,#4a5568);margin-bottom:8px;}
.nqf-cat-pills{display:flex;flex-wrap:wrap;gap:4px;}
.nqf-cat-pill{padding:2px 8px;border-radius:2px;font-size:11px;background:rgba(255,255,255,.07);color:var(--text2,#8b96a3);cursor:pointer;font-weight:600;transition:all .1s;}
.nqf-cat-pill:hover{background:rgba(255,255,255,.12);color:var(--text,#e8edf2);}

/* ── FLASH STRIP ── */
.nqf-flash-strip{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:12px;}
.nqf-flash-strip::-webkit-scrollbar{display:none;}
.nqf-fc{background:var(--bg2,#0d1117);border:1px solid rgba(255,77,109,.2);border-radius:4px;padding:10px 14px;cursor:pointer;transition:border-color .1s;white-space:nowrap;flex-shrink:0;}
.nqf-fc:hover{border-color:rgba(255,77,109,.4);}
.nqf-fc-icon{font-size:16px;margin-bottom:3px;}
.nqf-fc-label{font-size:12px;font-weight:700;color:#ff4d6d;}
.nqf-fc-sub{font-size:10px;color:var(--text3,#4a5568);margin-top:2px;}

/* ── DETAIL PAGE ── */
.nqf-detail-card{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;padding:20px;margin-bottom:8px;}
.nqf-detail-title{font-size:22px;font-weight:700;line-height:1.3;letter-spacing:-.4px;margin-bottom:12px;}
.nqf-detail-body{font-size:14px;color:var(--text2,#8b96a3);line-height:1.85;margin-bottom:16px;}
.nqf-detail-actions{display:flex;align-items:center;gap:4px;padding-top:12px;border-top:1px solid var(--border,rgba(255,255,255,.07));flex-wrap:wrap;}
.nqf-ghost{padding:6px 12px;border-radius:2px;background:transparent;border:1px solid var(--border,rgba(255,255,255,.1));color:var(--text2,#8b96a3);font-size:12px;font-weight:600;cursor:pointer;font-family:'Sora',sans-serif;transition:all .1s;}
.nqf-ghost:hover{border-color:rgba(255,255,255,.2);color:var(--text,#e8edf2);}
.nqf-ghost.liked{color:#ff4500;border-color:rgba(255,69,0,.3);}
.nqf-ghost.bm{color:#ffd166;border-color:rgba(255,209,102,.3);}
.nqf-ghost.arc{color:#a78bfa;border-color:rgba(167,139,250,.3);}
.nqf-tv-embed{border-radius:4px;overflow:hidden;margin:8px 0 14px;border:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-tv-embed iframe{width:100%;height:360px;border:none;display:block;}
.nqf-archive-bar{background:rgba(167,139,250,.06);border:1px solid rgba(167,139,250,.2);border-radius:4px;padding:8px 12px;font-size:12px;color:#a78bfa;margin-bottom:10px;}

/* ── COMMENTS ── */
.nqf-cmts{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;padding:16px;}
.nqf-cmts-head{display:flex;align-items:center;gap:8px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));flex-wrap:wrap;}
.nqf-cmts-title{font-size:14px;font-weight:700;flex:1;}
.nqf-cmt-sort-btn{padding:4px 10px;border-radius:20px;font-size:12px;font-weight:600;cursor:pointer;border:none;background:transparent;color:var(--text3,#4a5568);font-family:'Sora',sans-serif;transition:all .1s;}
.nqf-cmt-sort-btn:hover{color:var(--text2,#8b96a3);}
.nqf-cmt-sort-btn.on{background:rgba(255,255,255,.1);color:var(--text,#e8edf2);}
.nqf-reply-label{font-size:12px;color:#00d4aa;margin-bottom:5px;font-weight:600;}
.nqf-cmt-input{width:100%;background:rgba(255,255,255,.04);border:1px solid var(--border,rgba(255,255,255,.1));border-radius:4px;padding:10px 14px;font-size:13px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;resize:vertical;min-height:80px;transition:border-color .1s;margin-bottom:8px;line-height:1.6;}
.nqf-cmt-input:focus{border-color:rgba(255,255,255,.3);}
.nqf-cmt-input::placeholder{color:var(--text3,#4a5568);}
.nqf-cmt-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-bottom:16px;}
.nqf-cmt-chars{font-size:11px;color:var(--text3,#4a5568);margin-right:auto;}
.nqf-cmt-submit{padding:7px 16px;border-radius:20px;background:#00d4aa;color:#060910;font-size:13px;font-weight:700;border:none;cursor:pointer;font-family:'Sora',sans-serif;transition:filter .15s;}
.nqf-cmt-submit:hover{filter:brightness(1.1);}

/* Comment item — Reddit nested */
.nqf-ci{padding:8px 0;border-bottom:1px solid rgba(255,255,255,.04);}
.nqf-ci:last-child{border-bottom:none;}
.nqf-ci-head{display:flex;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;}
.nqf-ci-author{font-size:12px;font-weight:700;cursor:pointer;color:var(--text,#e8edf2);}
.nqf-ci-author:hover{text-decoration:underline;}
.nqf-ci-time{font-size:11px;color:var(--text3,#4a5568);}
.nqf-ci-body{font-size:14px;color:var(--text2,#8b96a3);line-height:1.75;padding-left:0;}
.nqf-ci-edit-form{margin-top:6px;}
.nqf-ci-edit-input{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.15);border-radius:4px;padding:8px 12px;font-size:13px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;resize:vertical;min-height:60px;}
.nqf-ci-foot{display:flex;align-items:center;gap:0;margin-top:4px;flex-wrap:wrap;}
.nqf-vb{font-size:12px;font-weight:700;color:var(--text3,#4a5568);background:none;border:none;cursor:pointer;font-family:'Sora',sans-serif;padding:4px 6px;border-radius:2px;transition:all .1s;}
.nqf-vb:hover,.nqf-vb.up{color:#ff4500;}
.nqf-vb.dn{color:#7193ff;}
.nqf-vscore{font-size:12px;font-weight:700;color:var(--text3,#4a5568);min-width:20px;text-align:center;font-family:'JetBrains Mono',monospace;}
.nqf-vscore.pos{color:#ff4500;}.nqf-vscore.neg{color:#7193ff;}
/* ── HOME COMPOSE BAR — Twitter style ── */
.nqf-compose-bar{display:flex;gap:12px;padding:14px 16px;background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;margin-bottom:2px;}
.nqf-cb-av{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#060910;flex-shrink:0;background:rgba(255,255,255,.2);}
.nqf-cb-right{flex:1;min-width:0;}
.nqf-cb-input{padding:10px 0;font-size:17px;color:var(--text3,#4a5568);cursor:pointer;border-bottom:1px solid var(--border,rgba(255,255,255,.07));margin-bottom:10px;transition:color .1s;}
.nqf-cb-input:hover{color:var(--text2,#8b96a3);}
.nqf-cb-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.nqf-cb-btn{padding:5px 12px;border-radius:20px;background:transparent;border:1px solid var(--border,rgba(255,255,255,.1));color:var(--text2,#8b96a3);font-size:12px;font-weight:600;cursor:pointer;font-family:'Sora',sans-serif;transition:all .1s;}
.nqf-cb-btn:hover{border-color:rgba(255,255,255,.25);color:var(--text,#e8edf2);}
.nqf-cb-post{margin-left:auto;padding:7px 20px;border-radius:20px;background:#ff4500;border:none;color:#fff;font-size:13px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;transition:filter .15s;}
.nqf-cb-post:hover{filter:brightness(1.1);}
/* ── FEED TABS ── */
.nqf-feed-tabs{display:flex;align-items:center;background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;margin-bottom:8px;overflow:hidden;position:relative;}
.nqf-ft{flex:1;padding:12px 8px;border:none;background:transparent;color:var(--text3,#4a5568);font-size:14px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;transition:color .15s;border-bottom:2px solid transparent;}
.nqf-ft:hover{color:var(--text2,#8b96a3);background:rgba(255,255,255,.03);}
.nqf-ft.on{color:var(--text,#e8edf2);border-bottom-color:#ff4500;}
/* ── QUICK COMPOSE TYPE PILLS ── */
.nqf-type-pill{padding:5px 12px;border-radius:20px;background:transparent;border:1px solid var(--border,rgba(255,255,255,.1));color:var(--text2,#8b96a3);font-size:12px;font-weight:600;cursor:pointer;font-family:'Sora',sans-serif;transition:all .1s;}
.nqf-type-pill:hover{border-color:rgba(255,255,255,.25);color:var(--text,#e8edf2);}
.nqf-type-pill.on{background:rgba(255,69,0,.1);border-color:#ff4500;color:#ff4500;}

/* ── COMMENT REACTIONS ── */
.nqf-emoji-btn{background:none;border:none;cursor:pointer;font-size:14px;padding:2px 4px;border-radius:4px;transition:all .1s;opacity:.4;line-height:1;}
.nqf-emoji-btn:hover{opacity:1;background:rgba(255,255,255,.08);transform:scale(1.2);}
.nqf-emoji-btn.on{opacity:1;background:rgba(255,255,255,.1);}
.nqf-ci-sep{width:1px;height:12px;background:rgba(255,255,255,.1);margin:0 4px;flex-shrink:0;}
.nqf-rb{font-size:12px;font-weight:700;color:var(--text3,#4a5568);background:none;border:none;cursor:pointer;font-family:'Sora',sans-serif;padding:4px 6px;border-radius:2px;transition:color .1s;}
.nqf-rb:hover{color:var(--text,#e8edf2);}
.nqf-ci-collapsed{padding:4px 0;border-bottom:1px solid rgba(255,255,255,.04);}
.nqf-ci-collapsed-lbl{font-size:12px;color:var(--text3,#4a5568);cursor:pointer;padding:2px 6px;border-radius:2px;}
.nqf-ci-collapsed-lbl:hover{background:rgba(255,255,255,.06);}
.nqf-ci.nested{margin-left:16px;padding-left:12px;border-left:2px solid rgba(255,255,255,.07);}
.nqf-ci.nested:hover{border-left-color:rgba(255,255,255,.2);}
.nqf-ci.stickied{border-left:3px solid #00d4aa!important;padding-left:10px;}
.nqf-mod-bdg{font-size:10px;font-weight:700;padding:1px 5px;border-radius:2px;background:rgba(0,212,170,.15);color:#00d4aa;}
.nqf-admin-bdg{font-size:10px;font-weight:700;padding:1px 5px;border-radius:2px;background:rgba(255,77,109,.15);color:#ff4d6d;}
.nqf-continue-thread{font-size:12px;font-weight:700;color:#00d4aa;cursor:pointer;padding:4px 0 4px 12px;}
.nqf-continue-thread:hover{text-decoration:underline;}

/* ── CASHTAG ── */
.nqf-ct{color:#00d4aa;font-weight:700;cursor:pointer;position:relative;display:inline-block;}
.nqf-ct-pop{display:none;position:absolute;left:0;top:calc(100% + 4px);z-index:500;background:#0d1117;border:1px solid rgba(255,255,255,.15);border-radius:4px;padding:12px 14px;min-width:200px;box-shadow:0 8px 32px rgba(0,0,0,.6);font-size:12px;color:var(--text,#e8edf2);white-space:normal;pointer-events:none;}
.nqf-ct:hover .nqf-ct-pop{display:block;}
.nqf-link{color:#0088ff;text-decoration:underline;word-break:break-all;}
.nqf-code{background:rgba(255,255,255,.08);padding:2px 5px;border-radius:3px;font-family:'JetBrains Mono',monospace;font-size:12px;}
.nqf-bq{border-left:3px solid rgba(255,255,255,.2);padding-left:10px;margin:4px 0;color:var(--text3,#4a5568);font-style:italic;}
.nqf-mention{color:#0088ff;font-weight:700;cursor:pointer;}

/* ── MODAL ── */
.nqf-modal-bd{position:fixed;inset:0;z-index:600;background:rgba(0,0,0,.8);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;}
.nqf-modal-card{background:#0d1117;border:1px solid rgba(255,255,255,.12);border-radius:4px;padding:20px;width:100%;max-width:640px;max-height:92vh;overflow-y:auto;}
.nqf-modal-card.wide{max-width:780px;}
.nqf-modal-title{font-size:16px;font-weight:700;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;}
.nqf-close{background:none;border:none;font-size:20px;color:var(--text3,#4a5568);cursor:pointer;line-height:1;border-radius:2px;transition:color .1s;}
.nqf-close:hover{color:var(--text,#e8edf2);}
.nqf-lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--text3,#4a5568);margin-bottom:5px;display:block;}
.nqf-inp{width:100%;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:4px;padding:10px 14px;font-size:14px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;margin-bottom:12px;transition:border-color .1s;}
.nqf-inp:focus{border-color:rgba(255,255,255,.3);}
.nqf-ta{width:100%;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:4px;padding:10px 14px;font-size:13px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;resize:vertical;min-height:100px;margin-bottom:12px;transition:border-color .1s;line-height:1.7;}
.nqf-ta:focus{border-color:rgba(255,255,255,.3);}
.nqf-ta::placeholder,.nqf-inp::placeholder{color:var(--text3,#4a5568);}
.nqf-sel{width:100%;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:4px;padding:10px 14px;font-size:13px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;margin-bottom:12px;cursor:pointer;}
.nqf-mfoot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-top:12px;border-top:1px solid rgba(255,255,255,.07);}

/* Post type grid */
.nqf-type-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px;margin-bottom:12px;}
.nqf-type-card{padding:10px;border-radius:4px;border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:all .1s;}
.nqf-type-card:hover{border-color:rgba(255,255,255,.2);}
.nqf-type-card.on{border-color:#ff4500;background:rgba(255,69,0,.06);}
.nqf-tc-icon{font-size:18px;margin-bottom:4px;}
.nqf-tc-label{font-size:12px;font-weight:700;margin-bottom:2px;}
.nqf-tc-desc{font-size:10px;color:var(--text3,#4a5568);line-height:1.4;}

/* ── SUBFORUM STATS ── */
.nqf-sub-stats{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 12px;background:var(--bg2,#0d1117);border-radius:4px;margin-bottom:8px;border:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-sub-stat{text-align:center;}
.nqf-sub-stat-num{font-size:14px;font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-sub-stat-lbl{font-size:10px;color:var(--text3,#4a5568);}

/* ── NOTIF ── */
.nqf-notif-badge{position:absolute;top:-4px;right:-4px;min-width:16px;height:16px;border-radius:99px;background:#ff4d6d;color:#fff;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 3px;}
.nqf-notif-item{padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.06);cursor:pointer;transition:background .1s;}
.nqf-notif-item:hover{background:rgba(255,255,255,.04);}
.nqf-notif-item.unread{border-left:3px solid #00d4aa;}

/* ── RIGHT PANEL ── */
.nqf-card p,.nqf-card div{font-size:13px;}
.nqf-rule-item{display:flex;gap:8px;padding:6px 12px;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px;color:var(--text2,#8b96a3);}
.nqf-rule-num{width:20px;height:20px;border-radius:2px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;flex-shrink:0;}
.nqf-sub-btn{padding:6px 14px;border-radius:20px;font-size:12px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;transition:all .15s;width:100%;}
.nqf-sub-btn.subbed{background:transparent;border:1px solid rgba(255,255,255,.2);color:var(--text2,#8b96a3);}
.nqf-sub-btn.unsubbed{background:#ff4500;border:1px solid #ff4500;color:#fff;}
.nqf-news-item{padding:8px 12px;border-bottom:1px solid rgba(255,255,255,.06);cursor:pointer;}
.nqf-news-item:hover{background:rgba(255,255,255,.03);}
.nqf-news-hl{font-size:13px;font-weight:600;line-height:1.4;margin-bottom:3px;}
.nqf-news-src{font-size:11px;color:var(--text3,#4a5568);}

/* ── PROFILE ── */
.nqf-profile-av{width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;color:#060910;margin-bottom:10px;}
.nqf-profile-stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0;}
.nqf-ps{text-align:center;padding:10px;background:rgba(255,255,255,.04);border-radius:4px;}
.nqf-ps-num{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-ps-lbl{font-size:10px;color:var(--text3,#4a5568);margin-top:2px;}

/* ── TICKER ROOM ── */
.nqf-ticker-room{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:4px;display:flex;flex-direction:column;height:400px;overflow:hidden;}
.nqf-tr-head{padding:8px 12px;border-bottom:1px solid rgba(255,255,255,.07);display:flex;align-items:center;gap:8px;flex-shrink:0;}
.nqf-tr-live{width:6px;height:6px;border-radius:50%;background:#ff4d6d;animation:nqf-pulse 1.2s ease-in-out infinite;flex-shrink:0;}
@keyframes nqf-pulse{0%,100%{opacity:1;}50%{opacity:.4;}}
.nqf-tr-title{font-size:12px;font-weight:700;flex:1;}
.nqf-tr-zen{font-size:10px;cursor:pointer;color:var(--text3,#4a5568);padding:2px 6px;border-radius:2px;border:1px solid rgba(255,255,255,.07);transition:all .1s;}
.nqf-tr-zen.on{background:rgba(0,212,170,.1);color:#00d4aa;border-color:rgba(0,212,170,.3);}
.nqf-tr-count{font-size:10px;color:var(--text3,#4a5568);}
.nqf-tr-msgs{flex:1;overflow-y:auto;padding:8px 12px;scrollbar-width:thin;}
.nqf-tr-msgs::-webkit-scrollbar{width:3px;}.nqf-tr-msgs::-webkit-scrollbar-thumb{background:rgba(255,255,255,.1);}
.nqf-tr-msg{display:flex;align-items:flex-start;gap:6px;margin-bottom:8px;}
.nqf-tr-msg.zen-hidden{display:none;}
.nqf-tr-av{width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#060910;flex-shrink:0;}
.nqf-tr-msg-body{flex:1;min-width:0;}
.nqf-tr-msg-head{display:flex;align-items:center;gap:4px;margin-bottom:2px;flex-wrap:wrap;}
.nqf-tr-author{font-size:11px;font-weight:700;cursor:pointer;}
.nqf-tr-author:hover{text-decoration:underline;}
.nqf-tr-rep,.nqf-tr-time{font-size:9px;color:var(--text3,#4a5568);}
.nqf-tr-perf{font-size:9px;font-weight:700;padding:0 3px;border-radius:2px;}
.nqf-tr-perf.good{background:rgba(0,212,170,.15);color:#00d4aa;}
.nqf-tr-perf.bad{background:rgba(255,77,109,.15);color:#ff4d6d;}
.nqf-tr-text{font-size:12px;color:var(--text2,#8b96a3);line-height:1.5;word-break:break-word;}
.nqf-tr-msg.own .nqf-tr-text{color:var(--text,#e8edf2);}
.nqf-tr-msg.mod-msg .nqf-tr-text{border-left:2px solid #00d4aa;padding-left:6px;}
.nqf-tr-sys{font-size:10px;color:var(--text3,#4a5568);text-align:center;padding:4px 0;font-style:italic;}
.nqf-tr-footer{padding:8px 10px;border-top:1px solid rgba(255,255,255,.07);flex-shrink:0;}
.nqf-tr-input-wrap{display:flex;gap:5px;align-items:flex-end;}
.nqf-tr-input{flex:1;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:7px 12px;font-size:12px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;resize:none;max-height:60px;min-height:32px;line-height:1.4;transition:border-color .1s;}
.nqf-tr-input:focus{border-color:rgba(255,255,255,.25);}
.nqf-tr-send{width:32px;height:32px;border-radius:50%;background:#ff4500;color:#fff;border:none;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:filter .15s;}
.nqf-tr-send:hover{filter:brightness(1.1);}
.nqf-tr-gate{padding:12px;text-align:center;font-size:12px;color:var(--text3,#4a5568);}
.nqf-tr-pred-bar{padding:6px 10px;border-top:1px solid rgba(255,255,255,.07);display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.nqf-tr-pred-btn{padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;cursor:pointer;border:none;font-family:'Sora',sans-serif;}
.nqf-tr-pred-btn.bull{background:rgba(0,212,170,.15);color:#00d4aa;}
.nqf-tr-pred-btn.bear{background:rgba(255,77,109,.15);color:#ff4d6d;}
.nqf-tr-pred-label{font-size:10px;color:var(--text3,#4a5568);}

/* ── FLASH ROOM ── */
.nqf-flash-overlay{position:fixed;inset:0;z-index:700;background:rgba(0,0,0,.8);backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:flex-end;padding:16px;}
@media(max-width:600px){.nqf-flash-overlay{padding:0;}}
.nqf-flash-room{background:#0d1117;border:1px solid rgba(255,255,255,.12);border-radius:4px;width:380px;height:76vh;max-height:560px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.7);}
@media(max-width:600px){.nqf-flash-room{width:100%;border-radius:4px 4px 0 0;height:72vh;max-height:none;}}
.nqf-fr-head{padding:12px 14px;display:flex;align-items:center;gap:8px;border-bottom:1px solid rgba(255,255,255,.07);flex-shrink:0;}
.nqf-fr-title{font-size:14px;font-weight:700;flex:1;}
.nqf-fr-timer{font-size:11px;color:#ff4d6d;font-family:'JetBrains Mono',monospace;font-weight:700;}
.nqf-fr-close{background:none;border:none;font-size:18px;color:var(--text2,#8b96a3);cursor:pointer;}
.nqf-fr-price{font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:700;}
.nqf-fr-price.up{color:#00d4aa;}.nqf-fr-price.dn{color:#ff4d6d;}
.nqf-fr-msgs{flex:1;overflow-y:auto;padding:8px 12px;scrollbar-width:thin;}
.nqf-fr-sys{font-size:10px;color:var(--text3,#4a5568);text-align:center;padding:4px 0;font-style:italic;}
.nqf-fr-footer{padding:8px 10px;border-top:1px solid rgba(255,255,255,.07);flex-shrink:0;}
.nqf-fr-tabs{display:flex;gap:4px;padding:6px 12px;border-bottom:1px solid rgba(255,255,255,.07);flex-shrink:0;}
.nqf-fr-tab{padding:4px 10px;border-radius:20px;font-size:11px;font-weight:600;cursor:pointer;border:1px solid rgba(255,255,255,.1);background:transparent;color:var(--text2,#8b96a3);font-family:'Sora',sans-serif;transition:all .1s;}
.nqf-fr-tab.on{background:#ff4500;color:#fff;border-color:#ff4500;}

/* ── FAB ── */
#nqf-fab{display:none;position:fixed;bottom:20px;right:16px;z-index:250;width:52px;height:52px;border-radius:50%;background:#ff4500;color:#fff;border:none;font-size:24px;cursor:pointer;box-shadow:0 4px 20px rgba(255,69,0,.5);align-items:center;justify-content:center;font-weight:700;transition:filter .15s;}
#nqf-fab:hover{filter:brightness(1.1);}
@media(max-width:800px){#nqf-fab{display:flex;}}
#nqf-top-btn{position:fixed;bottom:82px;right:16px;z-index:240;width:40px;height:40px;border-radius:50%;background:var(--bg2,#0d1117);border:1px solid rgba(255,255,255,.15);color:var(--text2,#8b96a3);font-size:16px;cursor:pointer;display:none;align-items:center;justify-content:center;transition:all .1s;box-shadow:0 2px 12px rgba(0,0,0,.4);}
#nqf-top-btn:hover{color:#ff4500;border-color:#ff4500;}

/* ── SIGNAL ── */
.nqf-sig-badge{display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:2px;font-size:10px;font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-sig-badge.bull{background:rgba(0,212,170,.12);color:#00d4aa;}
.nqf-sig-badge.bear{background:rgba(255,77,109,.12);color:#ff4d6d;}
.nqf-sig-badge.neutral{background:rgba(255,209,102,.08);color:#ffd166;}
.nqf-sig-panel{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.07);}
.nqf-sig-row{display:flex;align-items:center;justify-content:space-between;font-size:11px;margin-bottom:3px;color:var(--text2,#8b96a3);}
.nqf-sig-val{font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-signal-strip{display:flex;align-items:center;gap:12px;padding:8px 14px;background:rgba(0,212,170,.04);border:1px solid rgba(0,212,170,.15);border-radius:4px;margin-bottom:8px;flex-wrap:wrap;}
.nqf-ss-label{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#00d4aa;}
.nqf-ss-score{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-ss-detail{font-size:11px;color:var(--text2,#8b96a3);}

/* ── MOD BAR ── */
.nqf-mod-bar{background:rgba(255,77,109,.04);border:1px solid rgba(255,77,109,.15);border-radius:4px;padding:6px 10px;display:flex;align-items:center;gap:6px;margin-bottom:10px;flex-wrap:wrap;}
.nqf-mod-btn{padding:3px 8px;border-radius:2px;font-size:11px;font-weight:600;cursor:pointer;border:1px solid rgba(255,255,255,.1);background:transparent;color:var(--text2,#8b96a3);font-family:'Sora',sans-serif;transition:all .1s;}
.nqf-mod-btn:hover{color:var(--text,#e8edf2);}
.nqf-mod-bdg{font-size:9px;font-weight:700;padding:1px 4px;border-radius:2px;background:rgba(0,212,170,.12);color:#00d4aa;}
.nqf-admin-bdg{font-size:9px;font-weight:700;padding:1px 4px;border-radius:2px;background:rgba(255,77,109,.12);color:#ff4d6d;}
.nqf-edited-lbl{font-size:10px;color:var(--text3,#4a5568);margin-left:4px;}

/* ── ANTI-THESIS ── */
.nqf-antithesis{background:rgba(255,77,109,.04);border:1px solid rgba(255,77,109,.18);border-radius:4px;padding:12px;margin-bottom:12px;}
.nqf-antithesis-head{display:flex;align-items:center;gap:6px;margin-bottom:6px;}
.nqf-antithesis-lbl{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#ff4d6d;background:rgba(255,77,109,.12);padding:1px 6px;border-radius:2px;}
.nqf-antithesis-body{font-size:13px;color:var(--text2,#8b96a3);line-height:1.7;}
.nqf-antithesis-submit{margin-top:8px;padding:5px 12px;border-radius:2px;background:rgba(255,77,109,.12);border:1px solid rgba(255,77,109,.25);color:#ff4d6d;font-size:12px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;}

/* ── LIGHT MODE ── */
.light-mode #nqf-root{background:var(--bg,#f8fafc);}
.light-mode .nqf-pc,.light-mode .nqf-card,.light-mode .nqf-cat-card,.light-mode .nqf-detail-card,.light-mode .nqf-cmts{background:#fff;border-color:rgba(0,0,0,.08);}
.light-mode .nqf-vote-col{background:rgba(0,0,0,.04);}
.light-mode .nqf-srch,.light-mode .nqf-cmt-input,.light-mode .nqf-inp,.light-mode .nqf-ta,.light-mode .nqf-sel,.light-mode .nqf-tr-input{background:rgba(0,0,0,.04);color:#0f172a;border-color:rgba(0,0,0,.1);}
.light-mode .nqf-modal-card{background:#fff;}
.light-mode .nqf-strip,.light-mode .nqf-dd,.light-mode .nqf-poll,.light-mode .nqf-ticker-room{background:#f1f5f9;}
.light-mode .nqf-pc-title,.light-mode .nqf-detail-title{color:#0f172a;}
.light-mode .nqf-pc-preview,.light-mode .nqf-detail-body,.light-mode .nqf-ci-body,.light-mode .nqf-tr-text{color:#475569;}

/* ── PERF TRACKER ── */
.nqf-perf-row{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(255,255,255,.06);}
.nqf-perf-ticker{font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:700;min-width:50px;}
.nqf-perf-dir{font-size:11px;font-weight:700;min-width:40px;}
.nqf-perf-dir.bull{color:#00d4aa;}.nqf-perf-dir.bear{color:#ff4d6d;}
.nqf-perf-result{font-size:11px;font-weight:700;padding:1px 6px;border-radius:2px;}
.nqf-perf-result.win{background:rgba(0,212,170,.15);color:#00d4aa;}
.nqf-perf-result.loss{background:rgba(255,77,109,.15);color:#ff4d6d;}
.nqf-perf-result.open{background:rgba(255,209,102,.1);color:#ffd166;}
.nqf-perf-date{font-size:10px;color:var(--text3,#4a5568);margin-left:auto;}
`;


  document.head.appendChild(s);
}

/* ═══════ DISCLAIMER ════════════════════════════════════════ */
const DISC=`<div class="nqf-disclaimer"><strong style="color:var(--red,#ff4d6d)">⚠️ Disclaimer:</strong> All posts, comments and analyses are for <strong>informational purposes only</strong> and do not constitute investment advice. Always consult a licensed financial advisor before making investment decisions.</div>`;

/* ═══════ SCROLL PROGRESS BAR ═══════════════════════════════ */
function initScrollBar(){
  let bar=document.getElementById('nqf-scroll-bar');
  if(!bar){bar=document.createElement('div');bar.id='nqf-scroll-bar';document.body.appendChild(bar);}
  const update=()=>{
    const root=$('nqf-root');if(!root)return;
    const scrollEl=document.scrollingElement||document.documentElement;
    const scrollTop=scrollEl.scrollTop;
    const scrollHeight=scrollEl.scrollHeight-scrollEl.clientHeight;
    bar.style.width=scrollHeight>0?Math.min(100,(scrollTop/scrollHeight)*100)+'%':'0%';
  };
  window.removeEventListener('scroll',update);
  window.addEventListener('scroll',update,{passive:true});
  update();
}

/* ═══════ SIDEBAR ═══════════════════════════════════════════ */
function sidebar(activeSub){
  return`<div class="nqf-card">
    <div class="nqf-card-head">Forum</div>
    <div class="nqf-sl${!activeSub?' active':''}" onclick="NQForum.open()">Home</div>
    <div class="nqf-sl" onclick="NQForum._popular()">Popular</div>
    <div class="nqf-sl" onclick="NQForum._myFeed()">My Feed</div>
    <div class="nqf-sl" onclick="NQForum._bookmarks()">Saved</div>
    <div class="nqf-sl" onclick="NQForum._library()">Library</div>
    <div class="nqf-sl" onclick="NQForum._notifications()" style="position:relative">Notifications${ST.notifCount>0?`<span class="nqf-notif-badge" style="position:static;margin-left:6px">${ST.notifCount}</span>`:''}</div>
    ${isMod()?`<div class="nqf-sl" onclick="NQForum._modQueue()" style="color:var(--red,#ff4d6d)">Mod Queue</div>`:''}
    ${SF.map(cat=>`
      <div class="nqf-scat" style="color:${cat.color}">${cat.label}</div>
      ${cat.subs.map(s=>`<div class="nqf-sl${activeSub===s.id?' active':''}" onclick="NQForum.openSub('${s.id}')">${s.label}</div>`).join('')}
    `).join('')}
  </div>`;
}

/* ═══════ RIGHT PANEL ═══════════════════════════════════════ */
async function rightPanel(sub){
  const info=sub?SM[sub]:null;
  const ticker=info?.ticker;
  const newsQ=ticker?ticker+' stock news':'markets finance';
  const newsId='nqf-news-'+Date.now();

  const el=document.createElement('div');el.className='nqf-rp';
  el.innerHTML=`
    ${sub&&info?`<div class="nqf-card">
      <div class="nqf-card-head">${info.icon} About ${info.label}</div>
      <div style="padding:10px 12px">
        <div style="font-size:12px;color:var(--text2);line-height:1.6;margin-bottom:8px">${esc(SM[sub]?.catLabel||'')} · ${info.ticker?`<span style="font-family:'JetBrains Mono',monospace;font-size:11.5px;color:var(--accent)">$${info.ticker}</span>`:'No ticker'}</div>
        ${(info.rules||[]).length?`
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--text3);margin-bottom:6px">Rules</div>
          ${info.rules.map((r,i)=>`<div class="nqf-rule-item"><div class="nqf-rule-num">${i+1}</div><div>${esc(r)}</div></div>`).join('')}`:''}
        <button class="nqf-sub-btn${ST.feed?.includes(sub)?'subbed':'unsubbed'} nqf-sub-tog" style="margin-top:10px;width:100%" onclick="NQForum._subscribe('${sub}',this)">${(JSON.parse(localStorage.getItem('nqf_feed')||'[]')).includes(sub)?'✓ Following':'+ Follow'}</button>
      </div>
    </div>`:''}
    <div class="nqf-card">
      <div class="nqf-card-head">⚡ Flash Events</div>
      ${FE.map(e=>`<div class="nqf-sl" onclick="NQForum._flashRoom('${e.id}')">${e.label}</div>`).join('')}
    </div>
    <div class="nqf-card">
      <div class="nqf-card-head">📰 Market News</div>
      <div id="${newsId}" style="padding:8px 10px"><div class="nqf-spin-wrap" style="padding:16px"><div class="nqf-spin"></div></div></div>
    </div>`;

  // Auto-refreshing news (every 5 min)
  startNewsRefresh(ticker||null, newsId);

  // Ticker Room (inline, no patch needed)
  if(sub&&info?.ticker&&typeof TR!=='undefined'){
    const tr=TR.build(sub);
    if(tr)el.insertBefore(tr,el.firstChild);
  }

  return el;
}

/* ═══════ HOME ══════════════════════════════════════════════ */
async function viewHome(){
  ST.view='home';ST.sub=null;
  const root=$('nqf-root');if(!root)return;
  root.innerHTML='';
  const wrap=document.createElement('div');wrap.className='nqf-wrap';
  wrap.innerHTML=`
    <aside class="nqf-ls">${sidebar()}</aside>
    <main id="nqf-main">

      <!-- COMPOSE BAR — Twitter style -->
      <div class="nqf-compose-bar" id="nqf-home-compose">
        <div class="nqf-cb-av" id="nqf-cb-av">?</div>
        <div class="nqf-cb-right">
          <div class="nqf-cb-input" onclick="NQForum._quickCompose()" id="nqf-cb-trigger">
            What's your trade idea?
          </div>
          <div class="nqf-cb-actions">
            <button class="nqf-cb-btn" onclick="NQForum._quickCompose('dd')">📊 Deep Dive</button>
            <button class="nqf-cb-btn" onclick="NQForum._quickCompose('question')">❓ Question</button>
            <button class="nqf-cb-btn" onclick="NQForum._quickCompose('technical')">📈 TA</button>
            <button class="nqf-cb-post" onclick="NQForum._quickCompose()">Post</button>
          </div>
        </div>
      </div>

      <!-- LIVE FEED TABS -->
      <div class="nqf-feed-tabs">
        <button class="nqf-ft on" onclick="_homeTab('hot',this)">For You</button>
        <button class="nqf-ft" onclick="_homeTab('new',this)">New</button>
        <button class="nqf-ft" onclick="_homeTab('following',this)">Following</button>
        <button class="nqf-ft" onclick="_homeTab('top',this)">Top</button>
        <div class="nqf-ft-indicator"></div>
      </div>

      <!-- NEW POSTS NOTIFICATION -->
      <div id="nqf-new-posts-btn" style="display:none;text-align:center;margin-bottom:8px">
        <button onclick="NQForum._showNewPosts()" style="background:rgba(255,69,0,.1);border:1px solid rgba(255,69,0,.3);color:#ff4500;padding:6px 20px;border-radius:20px;font-size:12px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif;">
          ↑ New posts — click to refresh
        </button>
      </div>

      <!-- FLASH EVENTS strip -->
      <div class="nqf-flash-strip" style="margin-bottom:12px">
        ${FE.map(e=>`<div class="nqf-fc" onclick="NQForum._flashRoom('${e.id}')">
          <div class="nqf-fc-label">${e.label}</div>
          <div class="nqf-fc-sub">Live</div>
        </div>`).join('')}
      </div>

      <div id="nqf-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </main>

    <!-- RIGHT PANEL — Markets + Community -->
    <aside class="nqf-rp" id="nqf-home-rp">

      <!-- Quick market overview -->
      <div class="nqf-card">
        <div class="nqf-card-head">Markets</div>
        <div id="nqf-rp-markets">
          ${[{sym:'SPY',label:'S&P 500'},{sym:'NVDA',label:'Nvidia'},{sym:'BTC',label:'Bitcoin'},{sym:'GLD',label:'Gold'},{sym:'DXY',label:'Dollar'}].map(m=>`
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid rgba(255,255,255,.05);cursor:pointer" onclick="NQForum.openSub('${m.sym==='SPY'?'us-equities':m.sym==='NVDA'?'nvidia':m.sym==='BTC'?'bitcoin':m.sym==='GLD'?'gold':'forex'}')">
            <div>
              <div style="font-size:12px;font-weight:700;font-family:'JetBrains Mono',monospace">$${m.sym}</div>
              <div style="font-size:10px;color:var(--text3)">${m.label}</div>
            </div>
            <div class="nqf-rp-price" id="nqf-rp-${m.sym}" style="text-align:right">
              <div style="font-size:12px;font-weight:700;font-family:'JetBrains Mono',monospace">—</div>
              <div style="font-size:10px">—</div>
            </div>
          </div>`).join('')}
        </div>
      </div>

      <!-- Hot subforums today -->
      <div class="nqf-card">
        <div class="nqf-card-head">Active Today</div>
        <div id="nqf-rp-active"><div style="padding:10px 12px;font-size:12px;color:var(--text3)">Loading…</div></div>
      </div>

      <!-- Flash Rooms -->
      <div class="nqf-card">
        <div class="nqf-card-head">Flash Rooms</div>
        ${FE.map(e=>`<div class="nqf-sl" onclick="NQForum._flashRoom('${e.id}')" style="display:flex;align-items:center;justify-content:space-between">
          <span>${e.label}</span>
          <span style="font-size:10px;color:#ff4d6d;font-weight:700">LIVE</span>
        </div>`).join('')}
      </div>

      <!-- About -->
      <div class="nqf-card">
        <div style="padding:12px 14px">
          <div style="font-size:13px;font-weight:700;margin-bottom:6px">Nexqual Forum</div>
          <div style="font-size:12px;color:var(--text3);line-height:1.6">Financial community for investors and traders. Share ideas, analysis and market insights.</div>
          <button class="nqf-cmt-submit" onclick="NQForum.compose()" style="width:100%;margin-top:12px">+ Create Post</button>
        </div>
      </div>
    </aside>`;

  root.appendChild(wrap);
  root.insertAdjacentHTML('beforeend','<button id="nqf-fab" onclick="NQForum._quickCompose()">+</button>');

  // Set avatar
  const u=getUser();
  const avEl=$('nqf-cb-av');
  if(avEl&&u){avEl.style.background=avatarColor(u.name||u.email||'U');avEl.textContent=ini(u.name||u.email||'U');}

  setupScrollWatcher();
  setupInfScroll();
  loadPosts(null,'hot',0,'all',null);
  loadNotifs();
  _loadRightPanel();

  if(ST._newPostsTimer)clearInterval(ST._newPostsTimer);
  ST._newPostsTimer=setInterval(()=>_checkNewPosts(),30000);
}

function _homeTab(sort,el){
  document.querySelectorAll('.nqf-ft').forEach(b=>b.classList.remove('on'));
  if(el)el.classList.add('on');
  ST.page=0;
  if(sort==='following'){
    const feed=JSON.parse(localStorage.getItem('nqf_feed')||'[]');
    loadPosts(null,'new',0,'all',feed.length?feed:null);
  } else {
    loadPosts(null,sort,0,'all',null);
  }
}

async function _loadRightPanel(){
  // Load market prices
  const tickers=['SPY','NVDA','BTC','GLD','DXY'];
  tickers.forEach(async sym=>{
    try{
      const r=await fetch(`https://lively-rice-aea7nexqual-proxy.ertugrulkaymaz.workers.dev/price/${sym}`);
      if(!r.ok)return;
      const d=await r.json();
      const el=document.getElementById(`nqf-rp-${sym}`);
      if(!el)return;
      const chg=d.chg||0;const up=chg>=0;
      el.innerHTML=`
        <div style="font-size:13px;font-weight:700;font-family:'JetBrains Mono',monospace">$${(d.price||0).toLocaleString(undefined,{maximumFractionDigits:2})}</div>
        <div style="font-size:10px;font-weight:700;color:${up?'#00d4aa':'#ff4d6d'}">${up?'+':''}${chg.toFixed(2)}%</div>`;
    }catch{}
  });

  // Load active subforums
  const activeEl=document.getElementById('nqf-rp-active');
  if(!activeEl)return;
  const sb=getSB();if(!sb)return;
  const d24=new Date(Date.now()-86400000).toISOString();
  const{data}=await sb.from('forum_posts').select('subforum').gte('created_at',d24);
  const counts={};
  (data||[]).forEach(p=>{counts[p.subforum]=(counts[p.subforum]||0)+1;});
  const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6);
  if(!sorted.length){activeEl.innerHTML=`<div style="padding:10px 12px;font-size:12px;color:var(--text3)">No activity yet</div>`;return;}
  activeEl.innerHTML=sorted.map(([subId,count])=>{
    const info=SM[subId]||{label:subId,icon:'💬',catColor:'#8b96a3'};
    return`<div class="nqf-sl" onclick="NQForum.openSub('${subId}')" style="display:flex;align-items:center;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:14px">${info.icon}</span>
        <div>
          <div style="font-size:12px;font-weight:600;color:var(--text)">${info.label}</div>
          <div style="font-size:10px;color:var(--text3)">${info.catLabel||''}</div>
        </div>
      </div>
      <div style="font-size:11px;font-weight:700;color:${info.catColor||'#8b96a3'}">${count} post${count!==1?'s':''}</div>
    </div>`;
  }).join('');
}

let _lastPostId=0;
async function _checkNewPosts(){
  const sb=getSB();if(!sb||ST.view!=='home')return;
  const{data}=await sb.from('forum_posts').select('id').order('id',{ascending:false}).limit(1);
  if(!data?.length)return;
  const latest=data[0].id;
  if(_lastPostId&&latest>_lastPostId){
    const btn=$('nqf-new-posts-btn');if(btn)btn.style.display='block';
  }
  _lastPostId=latest;
}

function _showNewPosts_impl(){
  const btn=$('nqf-new-posts-btn');if(btn)btn.style.display='none';
  ST.page=0;loadPosts(null,'new',0,'all',null);
  window.scrollTo({top:0,behavior:'smooth'});
};

function _quickCompose_impl(type){
  requireAuth(()=>{
    _selType=type||null;
    const allSubs=SF.flatMap(cat=>cat.subs.map(s=>({...s,catLabel:cat.label})));
    // Quick compose modal — Twitter style
    const bd=document.createElement('div');bd.className='nqf-modal-bd';
    bd.onclick=e=>{if(e.target===bd)bd.remove();};
    bd.innerHTML=`<div class="nqf-modal-card" onclick="event.stopPropagation()" style="max-width:580px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
        <div style="width:36px;height:36px;border-radius:50%;background:${avatarColor(getUser()?.name||'U')};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#060910;flex-shrink:0">${ini(getUser()?.name||'U')}</div>
        <select class="nqf-sel" id="nqf-qc-sub" style="flex:1;margin:0">
          ${allSubs.map(s=>`<option value="${s.id}">${s.icon} ${s.label}</option>`).join('')}
        </select>
        <button onclick="this.closest('.nqf-modal-bd').remove()" style="background:none;border:none;font-size:20px;color:var(--text3);cursor:pointer">✕</button>
      </div>
      <input class="nqf-inp" id="nqf-qc-title" placeholder="Title" style="font-size:16px;font-weight:600"/>
      <textarea class="nqf-ta" id="nqf-qc-body" placeholder="What's on your mind? Use \$TICKER to tag stocks…" style="min-height:120px;font-size:14px"></textarea>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        ${Object.values(PT).map(t=>`<button class="nqf-type-pill${type===t.id?' on':''}" onclick="_qcType('${t.id}',this)">${t.icon} ${t.label}</button>`).join('')}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="font-size:12px;color:var(--text3)" id="nqf-qc-chars">0 / 10000</div>
        <button class="nqf-cmt-submit" onclick="NQForum._submitQuick()">Post</button>
      </div>
    </div>`;
    document.body.appendChild(bd);
    // Char counter
    const body=$('nqf-qc-body');
    if(body)body.addEventListener('input',()=>{const c=$('nqf-qc-chars');if(c)c.textContent=`${body.value.length} / 10000`;});
    // Auto-detect ticker tags
    if(body)body.addEventListener('blur',()=>{
      const m=(body.value.match(/\$([A-Z]{1,6})/g)||[]);
      if(m.length){const titleEl=$('nqf-qc-title');if(titleEl&&!titleEl.value)titleEl.placeholder=`Your thoughts on ${m.join(', ')}…`;}
    });
    setTimeout(()=>$('nqf-qc-body')?.focus(),100);
  });
};

function _qcType(type,btn){
  _selType=type;
  document.querySelectorAll('.nqf-type-pill').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');
}

async function _submitQuick_impl(){
  const title=($('nqf-qc-title')?.value||'').trim();
  const body=($('nqf-qc-body')?.value||'').trim();
  const subId=$('nqf-qc-sub')?.value;
  if(!title){toast('Add a title','error');return;}
  if(!body){toast('Write something','error');return;}
  // Extract ticker tags
  const tickers=(body.match(/\$([A-Z]{1,6})/g)||[]).map(t=>t.slice(1));
  const ok=await dbSubmitPost({
    subforum:subId||'off-topic',title,body,
    post_type:_selType||'general',
    tags:[...new Set(tickers)],
  });
  if(ok){
    document.querySelector('.nqf-modal-bd')?.remove();
    toast('Posted! 🚀','success');
    ST.page=0;
    if(ST.view==='home')loadPosts(null,'new',0,'all',null);
    else NQForum.open();
  }
};

/* ═══════ SUBFORUM LIST ═════════════════════════════════════ */
async function viewSub(subId){
  ST.view='list';ST.sub=subId;ST.sort='hot';ST.filter='all';ST.page=0;
  const info=SM[subId]||{label:subId,icon:'💬',catColor:'#00d4aa',catLabel:'Forum',ticker:null};
  const root=$('nqf-root');if(!root)return;
  const rp=await rightPanel(subId);
  root.innerHTML='';
  const wrap=document.createElement('div');wrap.className='nqf-wrap';
  wrap.innerHTML=`
    <aside class="nqf-ls">${sidebar(subId)}</aside>
    <main id="nqf-main">
      <div class="nqf-bc">
        <span onclick="NQForum.open()">Forum</span><span class="sep">›</span>
        <span style="color:${info.catColor}">${info.catLabel}</span><span class="sep">›</span>
        <span>${info.label}</span>
      </div>
      <div class="nqf-topbar">
        <div class="nqf-topbar-title">${info.icon} ${info.label}</div>
        <button class="nqf-nbtn" onclick="NQForum.compose('${subId}')">+ New Post</button>
      </div>
      ${info.ticker?`
      <div class="nqf-strip" id="nqf-strip">
        <span class="nqf-strip-sym">$${info.ticker}</span>
        <span class="nqf-strip-px" id="nqf-strip-px">—</span>
        <span class="nqf-strip-chg" id="nqf-strip-chg"></span>
        <span style="font-size:10px;color:var(--text3)" id="nqf-strip-hi"></span>
        <span style="font-size:10px;color:var(--text3)" id="nqf-strip-lo"></span>
        <span style="font-size:10px;color:var(--text3)" id="nqf-strip-vol"></span>
        <span style="font-size:10px;color:var(--text3);margin-left:auto;display:flex;align-items:center;gap:4px">
          <span style="width:6px;height:6px;border-radius:50%;background:#00d4aa;animation:nqf-pulse 2s infinite;display:inline-block"></span>
          Live
        </span>
      </div>
      <div id="nqf-tv-strip"></div>`:''}
      <div class="nqf-ctrl">
        <button class="nqf-sb on" onclick="NQForum._sort('hot',this)">Hot</button>
        <button class="nqf-sb" onclick="NQForum._sort('new',this)">New</button>
        <button class="nqf-sb" onclick="NQForum._sort('top',this)">Top</button>
        <button class="nqf-sb" onclick="NQForum._sort('controversial',this)">Controversial</button>
        <button class="nqf-sb" onclick="NQForum._sort('rising',this)">Rising</button>
      </div>
      <div class="nqf-ctrl" style="margin-top:-4px">
        <div class="nqf-tf">
          ${[{id:'all',label:'All'},...Object.values(PT)].map(t=>`<button class="nqf-tfb${t.id==='all'?' on':''}" onclick="NQForum._filter('${t.id}',this)">${t.label}</button>`).join('')}
        </div>
        <input class="nqf-srch" placeholder="Search posts…" oninput="NQForum._search(this.value)"/>
      </div>
      <div id="nqf-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </main>`;
  wrap.appendChild(rp);
  root.appendChild(wrap);
  root.insertAdjacentHTML('beforeend',`<button id="nqf-fab" onclick="NQForum.compose('${subId}')">+</button>`);
  setupScrollWatcher();
  setupInfScroll();
  loadPosts(subId,'hot',0,'all',null);
  if(info.ticker) startPriceRefresh(info.ticker);
  if(info.ticker) setTimeout(()=>{
    const tvDiv=$('nqf-tv-strip');
    if(tvDiv&&!tvDiv.hasChildNodes())injectTVWidget(info.ticker,'nqf-tv-strip');
  },200);
}

/* ═══════ POST DETAIL ═══════════════════════════════════════ */
async function viewPost(postId){
  ST.view='detail';
  const root=$('nqf-root');if(!root)return;
  root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar(ST.sub)}</aside>
    <main id="nqf-main">
      <div class="nqf-bc">
        <span onclick="NQForum.open()">Forum</span><span class="sep">›</span>
        ${ST.sub?`<span onclick="NQForum.openSub('${ST.sub}')">${SM[ST.sub]?.label||ST.sub}</span><span class="sep">›</span>`:''}
        <span style="color:var(--text)">Post</span>
      </div>
      <div id="nqf-detail"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </main></div>`;

  const p=await dbPost(postId);
  if(!p){$('nqf-detail').innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">😕</div><div class="nqf-empty-t">Post not found</div></div>`;return;}
  ST.post=p;markSeen(p.id);

  const user=getUser();
  if(user&&!ST.liked.size)await dbUserSets(user.id);

  const info=SM[p.subforum]||{label:p.subforum,catColor:'#8b96a3'};
  const pt=PT[p.post_type];
  const col=avatarColor(p.user_name||'U');
  const rl=repLvl(p.author_rep||0);
  const score=(p.likes||0)-(p.dislikes||0);
  const isLiked=ST.liked.has(p.id),isDisliked=ST.disliked.has(p.id);
  const isBm=ST.bookmarked.has(p.id),isArc=ST.archived.has(p.id);
  let struct=null;try{if(p.structured)struct=typeof p.structured==='string'?JSON.parse(p.structured):p.structured;}catch{}

  // Awards
  const sb=getSB();let postAws=[];
  if(sb){const{data}=await sb.from('forum_awards').select('award_id').eq('post_id',p.id);postAws=data||[];}
  const awCounts={};postAws.forEach(a=>{awCounts[a.award_id]=(awCounts[a.award_id]||0)+1;});
  const awHTML=Object.keys(awCounts).length?`<div class="nqf-awards-row">${Object.entries(awCounts).map(([id,cnt])=>{const a=AW.find(x=>x.id===id);return a?`<span class="nqf-aw-chip" title="${a.label} ×${cnt}">${a.icon}${cnt>1?` ×${cnt}`:''}</span>`:''}).join('')}</div>`:'';

  // Stickied comment
  let stickyHTML='';
  if(p.stickied_comment_id&&sb){const{data:sc}=await sb.from('forum_comments').select('*').eq('id',p.stickied_comment_id).single();if(sc)stickyHTML=`<div class="nqf-ci stickied" style="margin-bottom:8px;background:rgba(0,212,170,.04);border-radius:8px;padding:10px;"><div class="nqf-ci-head"><div class="nqf-av" style="width:24px;height:24px;font-size:9px;background:${avatarColor(sc.user_name)}">${ini(sc.user_name)}</div><span class="nqf-ci-author">${esc(sc.user_name)}</span><span class="nqf-mod-bdg">MOD</span><span class="nqf-ci-time">Stickied · ${timeAgo(sc.created_at)}</span></div><div class="nqf-ci-body" style="padding-left:32px">${linkify(sc.body)}</div></div>`;}

  // TradingView embed
  const chartUrl=struct?.chart||'';
  let tvHTML='';
  if(chartUrl){if(chartUrl.includes('tradingview.com'))tvHTML=`<div class="nqf-tv-embed"><iframe src="${chartUrl.replace('/chart/','/chart/embed/')}" allowtransparency="true" scrolling="no" allowfullscreen></iframe></div>`;else if(/\.(png|jpg|jpeg|gif|webp)(\?|$)/i.test(chartUrl))tvHTML=`<img src="${esc(chartUrl)}" style="max-width:100%;border-radius:8px;margin:8px 0" alt="Chart"/>`;}

  // Link preview
  let linkHTML='';
  if(pt?.id==='link'&&struct?.url){linkHTML=`<div class="nqf-link-preview" onclick="window.open('${esc(struct.url)}','_blank')"><div class="nqf-link-title">${esc(struct.desc||struct.url)}</div><div class="nqf-link-url">${esc(struct.url)}</div></div>`;}

  // Gallery
  let galleryHTML='';
  if(pt?.id==='gallery'&&struct?.imgs){const imgs=(struct.imgs||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,4);if(imgs.length)galleryHTML=`<div class="nqf-gallery-thumb">${imgs.map(u=>`<img src="${esc(u)}" loading="lazy" onerror="this.style.display='none'"/>`).join('')}</div>`;}

  const isSubscribed=(JSON.parse(localStorage.getItem('nqf_feed')||'[]')).includes(p.subforum);
  const modBar=isMod()?`<div class="nqf-mod-bar">
    <span style="font-size:10px;font-weight:700;color:var(--red,#ff4d6d)">🔧 Mod</span>
    <button class="nqf-mod-btn" onclick="NQForum._mod('pin',${p.id},${!p.pinned})">${p.pinned?'Unpin':'📌 Pin'}</button>
    <button class="nqf-mod-btn" onclick="NQForum._mod('lock',${p.id},${!p.locked})">${p.locked?'Unlock':'🔒 Lock'}</button>
    <button class="nqf-mod-btn" onclick="NQForum._mod('spoiler',${p.id},${!p.spoiler})">${p.spoiler?'Un-spoiler':'⚠️ Spoiler'}</button>
    <button class="nqf-mod-btn" onclick="NQForum._mod('nsfw',${p.id},${!p.nsfw})">${p.nsfw?'Un-NSFW':'🔞 NSFW'}</button>
    <button class="nqf-mod-btn" onclick="NQForum._setFlair(${p.id})">🏷️ Flair</button>
    <button class="nqf-mod-btn" onclick="NQForum._mod('oc_verify',${p.id})" title="Verify as Original Content">✅ Verify OC</button>
    <button class="nqf-mod-btn" onclick="NQForum._mod('remove',${p.id})" style="color:var(--red,#ff4d6d)">🗑️ Remove</button>
  </div>`:''

  $('nqf-detail').innerHTML=`
    ${p.removed?`<div style="background:rgba(255,77,109,.07);border:1px solid rgba(255,77,109,.2);border-radius:7px;padding:7px 12px;font-size:12px;color:var(--red,#ff4d6d);margin-bottom:10px">🗑️ Removed by moderator</div>`:''}
    ${p.locked?`<div style="background:rgba(255,209,102,.07);border:1px solid rgba(255,209,102,.2);border-radius:7px;padding:7px 12px;font-size:12px;color:var(--yellow,#ffd166);margin-bottom:10px">🔒 This post is locked</div>`:''}
    ${p.crosspost_from?`<div style="background:rgba(0,136,255,.06);border:1px solid rgba(0,136,255,.2);border-radius:7px;padding:7px 12px;font-size:12px;color:#0088ff;margin-bottom:10px;cursor:pointer" onclick="NQForum.openPost(${p.crosspost_from})">↩ Crossposted — view original</div>`:''}
    ${(p.archive_votes||0)>=C.ARCHIVE?`<div class="nqf-archive-bar">📚 Community Library · ${p.archive_votes} votes</div>`:''}
    ${modBar}
    <div class="nqf-detail-card" id="nqf-detail-post">
      <div style="display:flex;align-items:flex-start;gap:11px;margin-bottom:14px;flex-wrap:wrap">
        <!-- Vote arrows (detail) -->
        <div style="display:flex;flex-direction:column;align-items:center;gap:3px;padding-top:2px">
          <button class="nqf-arr${isLiked?' up':''}" onclick="NQForum._vote(${p.id},'up')" title="Upvote">▲</button>
          <span class="nqf-vote-score${score>0?' pos':score<0?' neg':''}" id="nqf-d-score">${fmtScore(score)}</span>
          <button class="nqf-arr${isDisliked?' dn':''}" onclick="NQForum._vote(${p.id},'down')" title="Downvote">▼</button>
        </div>
        <!-- Author -->
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:3px">
            <div class="nqf-av" style="width:40px;height:40px;font-size:13px;background:${col}" onclick="NQForum._openProfile('${esc(p.user_name)}')">${ini(p.user_name)}</div>
            <div>
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                <span class="nqf-pc-author" onclick="NQForum._openProfile('${esc(p.user_name)}')">${esc(p.user_name)}</span>
                <span class="nqf-rep-bdg" style="background:${rl.color}22;color:${rl.color};border:1px solid ${rl.color}44">${rl.icon} ${rl.label}</span>
                ${p.oc||p.oc_verified?`<span class="nqf-badge" style="background:rgba(0,136,255,.12);color:#0088ff;border:1px solid rgba(0,136,255,.3)">OC</span>`:''}
                ${p.oc_verified?`<span class="nqf-badge" style="background:rgba(0,212,170,.12);color:var(--accent);border:1px solid rgba(0,212,170,.3)">✅ Verified</span>`:''}
                ${pt?`<span class="nqf-type-bdg" style="background:${pt.color}22;color:${pt.color};border:1px solid ${pt.color}44">${pt.icon} ${pt.label}</span>`:''}
                <span class="nqf-sub-bdg" style="background:${info.catColor}22;color:${info.catColor};border:1px solid ${info.catColor}44">${info.label}</span>
                ${p.flair?`<span class="nqf-badge" style="background:rgba(255,209,102,.12);color:var(--yellow);border:1px solid rgba(255,209,102,.3)">🏷️ ${esc(p.flair)}</span>`:''}
                ${p.spoiler?`<span class="nqf-badge" style="background:rgba(255,77,109,.12);color:var(--red);border:1px solid rgba(255,77,109,.3)">⚠️ Spoiler</span>`:''}
                ${p.nsfw?`<span class="nqf-badge" style="background:rgba(255,77,109,.12);color:var(--red);border:1px solid rgba(255,77,109,.3)">🔞 NSFW</span>`:''}
                <button class="nqf-rb" onclick="NQForum._follow('${esc(p.user_name)}','${p.user_id}')" id="nqf-follow-btn">${ST.followed.has(p.user_id)?'✓ Following':'+ Follow'}</button>
              </div>
              <div style="font-size:10.5px;color:var(--text3)">${timeAgo(p.created_at)}${p.edited?` <span class="nqf-edited-lbl">· edited ${timeAgo(p.edited_at)}</span>`:''} · 👁️ ${p.view_count||0} views</div>
            </div>
          </div>
        </div>
        ${user?.name===p.user_name?`<div style="display:flex;gap:5px">
          <button class="nqf-ghost" onclick="NQForum._editPost(${p.id})">Edit</button>
          <button class="nqf-ghost" onclick="NQForum._deletePost(${p.id})" style="color:var(--red,#ff4d6d);border-color:rgba(255,77,109,.3)">Delete</button>
        </div>`:''}
      </div>
      ${awHTML}
      <div class="nqf-detail-title">${p.spoiler?`<span style="filter:blur(5px);cursor:pointer;transition:filter .3s" onclick="this.style.filter='none'">${esc(p.title)}</span>`:esc(p.title)}</div>
      ${ddBlock(pt,struct)}
      ${p.post_type==='poll'?pollBlock(p,struct):''}
      ${tvHTML}${linkHTML}${galleryHTML}
      <div class="nqf-detail-body" id="nqf-post-body">${p.spoiler?`<span style="filter:blur(4px);cursor:pointer" onclick="this.style.filter='none'">${linkify(p.body)}</span>`:linkify(p.body)}</div>
      ${(p.tags||[]).length?`<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:14px">${(p.tags||[]).map(t=>`<span class="nqf-tag" onclick="NQForum._searchTag('${esc(t)}')">#${esc(t)}</span>`).join('')}</div>`:''}
      <div class="nqf-detail-actions">
        <button class="nqf-ghost${isLiked?' liked':''}" id="nqf-d-like" onclick="NQForum._vote(${p.id},'up')">▲ <span id="nqf-d-likes">${p.likes||0}</span></button>
        <button class="nqf-ghost${isDisliked?' liked':''}" style="${isDisliked?'color:var(--red,#ff4d6d);border-color:rgba(255,77,109,.4)':''}" id="nqf-d-dislike" onclick="NQForum._vote(${p.id},'down')">▼ <span id="nqf-d-dislikes">${p.dislikes||0}</span></button>
        <button class="nqf-ghost${isBm?' bm':''}" id="nqf-d-bm" onclick="NQForum._bm(${p.id})">${isBm?'🔖 Saved':'🔖 Save'}</button>
        <button class="nqf-ghost${isArc?' arc':''}" id="nqf-d-arc" onclick="NQForum._archive(${p.id})">📚 Archive${(p.archive_votes||0)>0?` (${p.archive_votes})`:''}</button>
        <button class="nqf-ghost" onclick="NQForum._awards(${p.id})">🏅 Award</button>
        <button class="nqf-ghost" onclick="NQForum._crosspost(${p.id})">↩ Crosspost</button>
        <button class="nqf-ghost" onclick="NQForum._share(${p.id})">🔗 Share</button>
        <button class="nqf-ghost" onclick="NQForum._report('post',${p.id})">🚩 Report</button>
        <span style="font-size:11px;color:var(--text3);margin-left:auto" id="nqf-d-cmt-cnt"></span>
      </div>
    </div>
    <div class="nqf-cmts" id="nqf-cmts-box">
      <div class="nqf-cmts-head">
        <div class="nqf-cmts-title" id="nqf-cmts-title">💬 Comments</div>
        <button class="nqf-cmt-sort-btn on" onclick="NQForum._cSort('best',this)">Best</button>
        <button class="nqf-cmt-sort-btn" onclick="NQForum._cSort('top',this)">Top</button>
        <button class="nqf-cmt-sort-btn" onclick="NQForum._cSort('new',this)">New</button>
        <button class="nqf-cmt-sort-btn" onclick="NQForum._cSort('controversial',this)">Controversial</button>
        <button class="nqf-cmt-sort-btn" onclick="NQForum._cSort('old',this)">Old</button>
        <button class="nqf-cmt-sort-btn" onclick="NQForum._cSort('qa',this)">Q&A</button>
      </div>
      ${stickyHTML}
      ${p.locked?`<div style="padding:10px;color:var(--text3);font-size:13px;text-align:center">🔒 Comments locked</div>`:`
        <div class="nqf-reply-label" id="nqf-reply-lbl"></div>
        <textarea class="nqf-cmt-input" id="nqf-cmt-inp" placeholder="Share your thoughts… **bold**, *italic*, \`code\`, >quote, @mention, $TICKER" maxlength="5000" oninput="document.getElementById('nqf-cmt-chars').textContent=this.value.length+' / 5000'"></textarea>
        <div class="nqf-cmt-foot"><span class="nqf-cmt-chars" id="nqf-cmt-chars">0 / 5000</span><button class="nqf-cmt-submit" onclick="NQForum._cmt(${p.id})">Post Comment</button></div>`}
      <div id="nqf-cmt-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;

  setupInlineComments(p);
  setupIncrementViewCount(p.id);

  const cmts=await dbComments(p.id);ST.comments=cmts;
  renderComments(cmts,p.id,'best');
  const lbl=$('nqf-d-cmt-cnt');if(lbl)lbl.textContent=`${cmts.length} comment${cmts.length!==1?'s':''}`;
  const tit=$('nqf-cmts-title');if(tit)tit.textContent=`💬 Comments (${cmts.length})`;
}

async function setupIncrementViewCount(postId){const sb=getSB();if(!sb)return;await sb.rpc('increment_view_count',{p_id:postId}).catch(()=>{});}

/* ═══════ INLINE COMMENTS ═══════════════════════════════════ */
function setupInlineComments(post){
  const body=$('nqf-post-body');if(!body)return;
  body.addEventListener('mouseup',()=>{
    const sel=window.getSelection();
    if(!sel||sel.isCollapsed||!sel.toString().trim())return;
    const selText=sel.toString().trim();
    document.querySelectorAll('.nqf-inline-comment-btn').forEach(b=>b.remove());
    const range=sel.getRangeAt(0);const rect=range.getBoundingClientRect();const bodyRect=body.getBoundingClientRect();
    const btn=document.createElement('button');btn.className='nqf-inline-comment-btn';btn.textContent='💬 Comment on this';
    btn.style.top=(rect.top-bodyRect.top+body.scrollTop-4)+'px';
    btn.onclick=()=>{
      btn.remove();
      requireAuth(async()=>{
        const note=prompt(`Commenting on:\n"${selText.slice(0,80)}…"\n\nYour comment:`);
        if(!note?.trim())return;
        await dbSubmitComment({post_id:post.id,body:`> ${selText.slice(0,200)}\n\n${note}`,parent_id:null});
        toast('Inline comment posted!','success');
        const c=await dbComments(post.id);ST.comments=c;renderComments(c,post.id,'best');
      });
    };
    body.style.position='relative';body.appendChild(btn);
    setTimeout(()=>btn.remove(),6000);
  });
}

/* ═══════ DD BLOCK ══════════════════════════════════════════ */
function ddBlock(pt,struct){
  if(!pt||!struct||pt.id==='poll'||pt.id==='gallery'||pt.id==='link')return'';
  const sections=pt.fields.filter(f=>struct[f.id]).map(f=>`<div style="margin-bottom:7px"><div class="nqf-dd-lbl">${f.label}</div><div class="nqf-dd-val">${linkify(struct[f.id])}</div></div>`).join('');
  if(!sections)return'';return`<div class="nqf-dd" style="border-color:${pt.color}">${sections}</div>`;
}

/* ═══════ POLL BLOCK ════════════════════════════════════════ */
function pollBlock(post,struct){
  if(!struct)return'';
  const opts=['opt1','opt2','opt3','opt4'].filter(k=>struct[k]);
  const votes=post.poll_votes||{};const total=opts.reduce((s,k)=>s+(votes[k]||0),0);const uv=ST.pollVotes[post.id];
  return`<div class="nqf-poll">
    <div class="nqf-poll-q">${esc(struct.question||'')}</div>
    ${opts.map(k=>{const cnt=votes[k]||0;const pct=total?Math.round(cnt/total*100):0;const isV=uv===k;
      return`<div class="nqf-poll-opt${isV?' voted':''}" onclick="NQForum._poll(${post.id},'${k}')">
        <div class="nqf-poll-bar" style="width:${pct}%"></div>
        <span class="nqf-poll-lbl">${esc(struct[k])}</span>
        ${total||uv?`<span class="nqf-poll-pct">${pct}%</span>`:'<span class="nqf-poll-pct">Vote</span>'}
      </div>`;}).join('')}
    <div style="font-size:10.5px;color:var(--text3);margin-top:7px">${total} vote${total!==1?'s':''}</div>
  </div>`;
}

/* ═══════ LOAD POSTS ════════════════════════════════════════ */
async function loadPosts(sub,sort,page,type,feedIds){
  if(ST.loading)return;ST.loading=true;
  const list=$('nqf-list');if(!list){ST.loading=false;return;}
  if(page===0)list.innerHTML=`<div class="nqf-spin-wrap"><div class="nqf-spin"></div></div>`;
  const posts=await dbPosts(sub,sort,page,type,feedIds);
  if(page===0){const u=getUser();if(u)await dbUserSets(u.id);ST.posts=posts;}else ST.posts=[...ST.posts,...posts];
  ST.hasMore=posts.length===C.PAGE;ST.loading=false;
  if(!ST.posts.length){list.innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">📭</div><div class="nqf-empty-t">No posts yet</div><div>Be the first!</div><button class="nqf-nbtn" style="margin-top:12px" onclick="NQForum.compose('${sub||''}')">+ New Post</button></div>`;return;}
  const html=ST.posts.map((p,i)=>postCard(p,i)).join('')+'<div class="nqf-sentinel" id="nqf-sentinel"></div>';
  if(page===0)list.innerHTML=html;
  else{list.querySelector('.nqf-sentinel')?.remove();list.querySelector('.nqf-load-more')?.remove();list.insertAdjacentHTML('beforeend',html);}
}

/* ═══════ POST CARD ═════════════════════════════════════════ */
function postCard(p,idx){
  const info=SM[p.subforum]||{label:p.subforum||'General',catColor:'#8b96a3'};
  const pt=PT[p.post_type];const col=avatarColor(p.user_name||'U');
  const isLiked=ST.liked.has(p.id),isDisliked=ST.disliked.has(p.id),isBm=ST.bookmarked.has(p.id);
  const rl=repLvl(p.author_rep||0);
  const score=(p.likes||0)-(p.dislikes||0);
  const isSeen=ST.seenPosts.has(p.id);
  let struct=null;try{if(p.structured)struct=typeof p.structured==='string'?JSON.parse(p.structured):p.structured;}catch{}

  let previewHTML='';
  if(pt?.id==='link'&&struct?.url){previewHTML=`<div class="nqf-link-preview" onclick="event.stopPropagation();window.open('${esc(struct.url)}','_blank')"><div class="nqf-link-title">${esc(struct.desc||struct.url)}</div><div class="nqf-link-url">${esc(struct.url)}</div></div>`;}
  else if(pt?.id==='gallery'&&struct?.imgs){const imgs=(struct.imgs||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,2);previewHTML=imgs.length?`<div class="nqf-gallery-thumb">${imgs.map(u=>`<img src="${esc(u)}" loading="lazy" onerror="this.style.display='none'"/>`).join('')}</div>`:''}
  else if(pt&&struct&&pt.id!=='poll'){const f=pt.fields.find(x=>struct[x.id]);if(f)previewHTML=`<div class="nqf-dd" style="border-color:${pt.color};padding:7px 10px;margin:3px 0 6px"><div class="nqf-dd-lbl">${f.label}</div><div class="nqf-dd-val" style="font-size:12px">${esc((struct[f.id]||'').slice(0,140))}${(struct[f.id]||'').length>140?'…':''}</div></div>`;}
  else if(!previewHTML&&p.body){previewHTML=`<div class="nqf-pc-preview">${esc(p.body.slice(0,220))}${p.body.length>220?'…':''}</div>`;}

  const awChip=p.award_count?`<span style="font-size:10.5px;color:var(--yellow,#ffd166)">🏅 ${p.award_count}</span>`:'';
  const vm=ST.viewMode;

  return`<div class="nqf-pc${vm!=='card'?' '+vm:''}${p.pinned?' pinned':''}${isSeen?' seen':''}${p.removed?' removed':''}${p.locked?' locked':''}" data-idx="${idx}" onclick="NQForum.openPost(${p.id})">
    ${p.pinned?`<span class="nqf-pin-lbl">📌 PINNED</span>`:''}
    <div class="nqf-vote-col">
      <button class="nqf-arr${isLiked?' up':''}" onclick="event.stopPropagation();NQForum._vote(${p.id},'up')">▲</button>
      <span class="nqf-vote-score${score>0?' pos':score<0?' neg':''}" id="nqf-score-${p.id}">${fmtScore(score)}</span>
      <button class="nqf-arr${isDisliked?' dn':''}" onclick="event.stopPropagation();NQForum._vote(${p.id},'down')">▼</button>
    </div>
    <div class="nqf-pc-body">
      <div class="nqf-pc-head">
        <div class="nqf-av" style="width:28px;height:28px;font-size:10px;background:${col}" onclick="event.stopPropagation();NQForum._openProfile('${esc(p.user_name)}')">${ini(p.user_name)}</div>
        <div class="nqf-pc-meta">
          <div class="nqf-pc-author" onclick="event.stopPropagation();NQForum._openProfile('${esc(p.user_name)}')">
            ${esc(p.user_name)}<span class="nqf-rep-bdg" style="background:${rl.color}22;color:${rl.color};border:1px solid ${rl.color}44">${rl.icon}</span>
            ${p.oc||p.oc_verified?`<span class="nqf-badge" style="background:rgba(0,136,255,.12);color:#0088ff;border:1px solid rgba(0,136,255,.3)">OC</span>`:''}
            ${awChip}
          </div>
          <div class="nqf-pc-time">${timeAgo(p.created_at)}${p.edited?` <span class="nqf-edited-lbl">· edited</span>`:''}</div>
        </div>
        ${pt?`<span class="nqf-type-bdg" style="background:${pt.color}22;color:${pt.color};border:1px solid ${pt.color}44">${pt.icon} ${pt.label}</span>`:''}
        <span class="nqf-sub-bdg" style="background:${info.catColor}22;color:${info.catColor};border:1px solid ${info.catColor}44">${info.label}</span>
        ${p.flair?`<span class="nqf-badge" style="background:rgba(255,209,102,.12);color:var(--yellow,#ffd166);border:1px solid rgba(255,209,102,.3)">${esc(p.flair)}</span>`:''}
        ${p.spoiler?`<span class="nqf-badge" style="background:rgba(255,77,109,.12);color:var(--red,#ff4d6d);border:1px solid rgba(255,77,109,.3)">⚠️ Spoiler</span>`:''}
        ${p.nsfw?`<span class="nqf-badge" style="background:rgba(255,77,109,.12);color:var(--red,#ff4d6d);border:1px solid rgba(255,77,109,.3)">🔞</span>`:''}
      </div>
      <div class="nqf-pc-title">${esc(p.title)}</div>
      ${vm!=='compact'?previewHTML:''}
      ${vm!=='compact'&&p.post_type==='poll'?`<div style="font-size:11.5px;color:var(--text3);margin-bottom:6px">📊 Poll · ${p.poll_total||0} votes</div>`:''}
      <div class="nqf-pc-foot">
        ${(p.tags||[]).slice(0,3).map(t=>`<span class="nqf-tag" onclick="event.stopPropagation();NQForum._searchTag('${esc(t)}')">#${esc(t)}</span>`).join('')}
        <button class="nqf-act-btn" onclick="event.stopPropagation();NQForum.openPost(${p.id})">💬 ${p.comment_count||0}</button>
        <button class="nqf-act-btn${isBm?' bm':''}" onclick="event.stopPropagation();NQForum._bm(${p.id})">🔖${isBm?' Saved':''}</button>
        <button class="nqf-act-btn" onclick="event.stopPropagation();NQForum._share(${p.id})">🔗</button>
        <button class="nqf-act-btn" onclick="event.stopPropagation();NQForum._awards(${p.id})">🏅</button>
        <button class="nqf-act-btn" onclick="event.stopPropagation();NQForum._crosspost(${p.id})">↩</button>
        <button class="nqf-act-btn" onclick="event.stopPropagation();NQForum._report('post',${p.id})">🚩</button>
        ${p.view_count?`<span class="nqf-view-ct">👁️ ${fmt(p.view_count)}</span>`:''}
      </div>
    </div>
  </div>`;
}

/* ═══════ COMMENTS ══════════════════════════════════════════ */
let _cSort='best';
function renderComments(comments,postId,csort='best'){
  _cSort=csort;
  const list=$('nqf-cmt-list');if(!list)return;
  const top=comments.filter(c=>!c.parent_id);
  const byP={};comments.filter(c=>c.parent_id).forEach(c=>{if(!byP[c.parent_id])byP[c.parent_id]=[];byP[c.parent_id].push(c);});

  // Sort top-level
  if(csort==='top'||csort==='best')top.sort((a,b)=>(b.score||0)-(a.score||0));
  else if(csort==='new')top.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  else if(csort==='controversial')top.sort((a,b)=>Math.abs(a.score||0)-Math.abs(b.score||0));
  else if(csort==='old')top.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  else if(csort==='qa')top.sort((a,b)=>(b.score||0)-(a.score||0));

  if(!top.length){list.innerHTML=`<div style="color:var(--text2);font-size:13px;padding:10px 0">No comments yet — be the first!</div>`;return;}
  list.innerHTML=top.map(c=>{
    const score=c.score||0;
    if(score<=C.COLLAPSE)return`<div class="nqf-ci-collapsed"><span class="nqf-ci-collapsed-lbl" onclick="NQForum._expandCmt(this,${JSON.stringify(JSON.stringify(c))},${JSON.stringify(JSON.stringify(byP[c.id]||[]))},0)">▶ Collapsed comment (score: ${score}) — click to expand</span></div>`;
    return cmtHTML(c,byP[c.id]||[],byP,0,postId);
  }).join('');
}

function cmtHTML(c,children,byP,depth,postId){
  const col=avatarColor(c.user_name||'U');const score=c.score||0;const rl=repLvl(c.author_rep||0);
  const user=getUser();const isOwn=user&&user.id===c.user_id;
  const nested=children.map(ch=>{
    if((ch.score||0)<=C.COLLAPSE)return`<div class="nqf-ci-collapsed"><span class="nqf-ci-collapsed-lbl" onclick="NQForum._expandCmt(this,${JSON.stringify(JSON.stringify(ch))},${JSON.stringify(JSON.stringify(byP[ch.id]||[]))},${depth+1})">▶ Collapsed — click to expand</span></div>`;
    if(depth>=C.MAX_NEST)return`<div class="nqf-continue-thread" onclick="NQForum.openPost(${postId})">Continue thread →</div>`;
    return cmtHTML(ch,byP[ch.id]||[],byP,depth+1,postId);
  }).join('');

  // Emoji reactions — stored in localStorage per comment for now
  const EMOJIS=['🚀','💎','🔥','🐻','🎯','💀'];
  const reactionKey=`nqf_cr_${c.id}`;
  const myReaction=localStorage.getItem(reactionKey);

  return`<div class="nqf-ci${depth>0?' nested':''}${c.stickied?' stickied':''}" id="nqf-ci-${c.id}">
    <div class="nqf-ci-head">
      <div class="nqf-av" style="width:26px;height:26px;font-size:9px;background:${col};cursor:pointer" onclick="NQForum._openProfile('${esc(c.user_name)}')">${ini(c.user_name)}</div>
      <span class="nqf-ci-author" onclick="NQForum._openProfile('${esc(c.user_name)}')">${esc(c.user_name)}</span>
      <span class="nqf-rep-bdg" style="background:${rl.color}22;color:${rl.color};border:1px solid ${rl.color}44;font-size:8px">${rl.icon}</span>
      ${c.is_mod?`<span class="nqf-mod-bdg">MOD</span>`:''}
      ${c.stickied?`<span class="nqf-mod-bdg">📌</span>`:''}
      <span class="nqf-ci-time">${timeAgo(c.created_at)}${c.edited?' · edited':''}</span>
    </div>
    <div class="nqf-ci-body" id="nqf-ci-body-${c.id}">${linkify(c.body)}</div>
    <div class="nqf-ci-foot">
      <button class="nqf-vb${score>0?' up':''}" onclick="NQForum._vc(${c.id},1,this)" title="Upvote">▲</button>
      <span class="nqf-vscore${score>0?' pos':score<0?' neg':''}" id="nqf-vs-${c.id}">${score>0?'+'+score:score}</span>
      <button class="nqf-vb dn" onclick="NQForum._vc(${c.id},-1,this)" title="Downvote">▼</button>
      <div class="nqf-ci-sep"></div>
      <div class="nqf-emoji-row" id="nqf-er-${c.id}">
        ${EMOJIS.map(e=>`<button class="nqf-emoji-btn${myReaction===e?' on':''}" onclick="NQForum._reactCmt(${c.id},'${e}',this)" title="${e}">${e}</button>`).join('')}
      </div>
      <div class="nqf-ci-sep"></div>
      <button class="nqf-rb" onclick="NQForum._reply(${c.id},'${esc(c.user_name)}')">Reply</button>
      ${isOwn?`<button class="nqf-rb" onclick="NQForum._editCmt(${c.id})">Edit</button><button class="nqf-rb" onclick="NQForum._delCmt(${c.id})" style="color:var(--red,#ff4d6d)">Delete</button>`:''}
      ${isMod()?`<button class="nqf-rb" onclick="NQForum._stickyCmt(${c.id},${c.post_id})">Sticky</button>`:''}
    </div>
    ${nested}
  </div>`;
}

/* ═══════ COMPOSE ═══════════════════════════════════════════ */
let _selType=null;
function compose(defaultSub){
  requireAuth(()=>{
    _selType=null;
    const allSubs=SF.flatMap(cat=>cat.subs.map(s=>({...s,catLabel:cat.label})));
    modal(`
      <div class="nqf-modal-title">✍️ New Post<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <label class="nqf-lbl">Format</label>
      <div class="nqf-type-grid">
        ${Object.values(PT).map(t=>`<div class="nqf-type-card" onclick="NQForum._selType('${t.id}')" id="nqf-tc-${t.id}"><div class="nqf-tc-icon">${t.icon}</div><div class="nqf-tc-label" style="color:${t.color}">${t.label}</div><div class="nqf-tc-desc">${t.desc}</div></div>`).join('')}
      </div>
      <label class="nqf-lbl">Subforum</label>
      <select class="nqf-sel" id="nqf-c-sub">${allSubs.map(s=>`<option value="${s.id}"${s.id===(defaultSub||ST.sub)?'selected':''}>${s.icon} ${s.label} — ${s.catLabel}</option>`).join('')}</select>
      <label class="nqf-lbl">Title</label>
      <input class="nqf-inp" id="nqf-c-title" placeholder="Clear, specific title" maxlength="300"/>
      <div id="nqf-struct-fields"></div>
      <label class="nqf-lbl">Body / Notes</label>
      <textarea class="nqf-ta" id="nqf-c-body" placeholder="**bold**, *italic*, \`code\`, >quote, @mention, $TICKER" maxlength="10000" oninput="document.getElementById('nqf-c-chars').textContent=this.value.length+' / 10000'"></textarea>
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:11px;flex-wrap:wrap">
        <div class="nqf-char-count" id="nqf-c-chars" style="font-size:11px;color:var(--text3)">0 / 10000</div>
        <label style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer"><input type="checkbox" id="nqf-c-oc"/> OC (Original Content)</label>
        <label style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer"><input type="checkbox" id="nqf-c-spoiler"/> ⚠️ Spoiler</label>
        <label style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer"><input type="checkbox" id="nqf-c-nsfw"/> 🔞 NSFW</label>
      </div>
      <label class="nqf-lbl">Tags <span style="font-weight:400;text-transform:none;letter-spacing:0;color:var(--text3)">(comma separated)</span></label>
      <input class="nqf-inp" id="nqf-c-tags" placeholder="NVDA, earnings, bullish" style="margin-bottom:10px"/>
      <div style="font-size:11px;color:var(--text3);padding:7px 10px;background:rgba(255,77,109,.05);border-radius:6px;border:1px solid rgba(255,77,109,.14);margin-bottom:11px">⚠️ This is for informational purposes only — not financial advice.</div>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
        <button class="nqf-nbtn" onclick="NQForum._submitPost()">Publish</button>
      </div>`,{});
    setTimeout(()=>$('nqf-c-title')?.focus(),50);
  });
}

/* ═══════ PROFILE ═══════════════════════════════════════════ */
async function openProfile(username){
  const m=modal(`<div class="nqf-modal-title">👤 ${esc(username)}<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div>`,{});
  const card=m.querySelector('.nqf-modal-card');
  const [prof,posts]=await Promise.all([
    dbProfile(username),
    (async()=>{const sb=getSB();if(!sb)return[];const{data}=await sb.from('forum_posts').select('id,title,likes,dislikes,comment_count,created_at,subforum,award_count').eq('user_name',username).order('created_at',{ascending:false}).limit(8);return data||[];})()
  ]);
  const rep=prof?.reputation||0;const rl=repLvl(rep);const col=avatarColor(username);
  const postKarma=posts.reduce((s,p)=>s+(p.likes||0)-(p.dislikes||0),0);
  const isFollowing=prof?.id&&ST.followed.has(prof.id);
  const joinDate=prof?.created_at?new Date(prof.created_at).toLocaleDateString('en-US',{month:'long',year:'numeric'}):'Unknown';
  const isToday=prof?.created_at&&new Date(prof.created_at).toDateString()===new Date().toDateString();

  card.innerHTML=`
    <div class="nqf-modal-title">👤 Profile<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    <div style="display:flex;align-items:flex-start;gap:14px;margin-bottom:14px">
      <div class="nqf-profile-av" style="background:${col}">${ini(username)}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:16px;font-weight:700;margin-bottom:4px">${esc(username)}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
          <span class="nqf-rep-bdg" style="background:${rl.color}22;color:${rl.color};border:1px solid ${rl.color}44;font-size:11px">${rl.icon} ${rl.label}</span>
        </div>
        <div style="font-size:11px;color:var(--text3)">Joined ${joinDate}${isToday?' 🎂 Cake day!':''}</div>
        ${prof?.bio?`<p style="font-size:12.5px;color:var(--text2);line-height:1.6;margin-top:7px">${esc(prof.bio)}</p>`:''}
      </div>
      ${prof?.id?`<button class="nqf-ghost${isFollowing?' liked':''}" id="nqf-follow-btn" onclick="NQForum._follow('${username}','${prof.id}')">${isFollowing?'✓ Following':'+ Follow'}</button>`:''}
    </div>
    <div class="nqf-profile-stats">
      <div class="nqf-ps"><div class="nqf-ps-num" style="color:var(--accent)">${rep}</div><div class="nqf-ps-lbl">Reputation</div></div>
      <div class="nqf-ps"><div class="nqf-ps-num">${postKarma>0?'+':''}${fmtScore(postKarma)}</div><div class="nqf-ps-lbl">Post Karma</div></div>
      <div class="nqf-ps"><div class="nqf-ps-num">${posts.length}</div><div class="nqf-ps-lbl">Posts</div></div>
    </div>
    ${posts.length?`<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--text3);margin-bottom:7px">Recent Posts</div>${posts.map(p=>`<div class="nqf-news-item" onclick="this.closest('.nqf-modal-bd').remove();NQForum.openPost(${p.id})"><div class="nqf-news-hl">${esc(p.title)}</div><div class="nqf-news-src">♥ ${p.likes||0} · 💬 ${p.comment_count||0}${p.award_count?` · 🏅${p.award_count}`:''} · ${timeAgo(p.created_at)}</div></div>`).join('')}`:'<div style="color:var(--text3);font-size:13px">No posts yet</div>'}`;
}

/* ═══════ NOTIFICATIONS ═════════════════════════════════════ */
async function openNotifications(){
  const user=getUser();if(!user){toast('Sign in to see notifications','error');return;}
  const m=modal(`<div class="nqf-modal-title">🔔 Notifications<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div>`,{});
  const card=m.querySelector('.nqf-modal-card');
  const notifs=await dbNotifications(user.id);
  await dbMarkNotifRead();ST.notifCount=0;
  card.innerHTML=`
    <div class="nqf-modal-title">🔔 Notifications<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    ${!notifs.length?`<div class="nqf-empty"><div class="nqf-empty-ico">🔔</div><div class="nqf-empty-t">All caught up!</div></div>`:
    notifs.map(n=>`<div class="nqf-notif-item${n.read?'':' unread'}" onclick="this.closest('.nqf-modal-bd').remove();${n.post_id?`NQForum.openPost(${n.post_id})`:''}">
      <div style="font-size:12.5px;font-weight:600;margin-bottom:2px">${esc(n.type==='reply'?'💬 New reply to your post':n.type==='mention'?`@ ${n.from_user} mentioned you`:n.type==='award'?`🏅 You received a ${n.award_id} award`:n.type==='follow'?`${n.from_user} started following you`:'Notification')}</div>
      <div style="font-size:11px;color:var(--text3)">${timeAgo(n.created_at)}</div>
    </div>`).join('')}`;
}

async function loadNotifs(){const u=getUser();if(!u)return;const n=await dbNotifications(u.id);ST.notifCount=n.length;}

/* ═══════ MY FEED ═══════════════════════════════════════════ */
function openFeedBuilder(){
  const saved=JSON.parse(localStorage.getItem('nqf_feed')||'[]');
  const allSubs=SF.flatMap(cat=>cat.subs);
  modal(`
    <div class="nqf-modal-title">📡 My Feed<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    <div style="font-size:12.5px;color:var(--text2);margin-bottom:11px">Choose subforums for your personalised feed.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:13px">
      ${allSubs.map(s=>`<div class="nqf-type-card${saved.includes(s.id)?' on':''}" id="nqf-fi-${s.id}" onclick="NQForum._toggleFeed('${s.id}',this)">
        <span>${s.icon}</span> <span style="font-size:12px">${s.label}</span>
      </div>`).join('')}
    </div>
    <div class="nqf-mfoot">
      <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
      <button class="nqf-nbtn" onclick="NQForum._saveFeed()">Save Feed</button>
    </div>`,{});
}

function renderFeed(){
  ST.view='feed';ST.sub=null;
  const saved=JSON.parse(localStorage.getItem('nqf_feed')||'[]');
  if(!saved.length){openFeedBuilder();return;}
  const root=$('nqf-root');if(!root)return;
  root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar()}</aside><main id="nqf-main">
    <div class="nqf-topbar">
      <div class="nqf-topbar-title">📡 My Feed</div>
      <button class="nqf-ghost" onclick="NQForum._feedBuilder()">⚙️ Edit</button>
      <button class="nqf-nbtn" onclick="NQForum.compose()">+ New Post</button>
    </div>
    <div style="font-size:11.5px;color:var(--text3);margin-bottom:10px">${saved.map(id=>SM[id]?.icon+' '+SM[id]?.label).join(' · ')}</div>
    <div class="nqf-ctrl">
      <button class="nqf-sb on" onclick="NQForum._sort('new',this)">✨ New</button>
      <button class="nqf-sb" onclick="NQForum._sort('hot',this)">🔥 Hot</button>
      <button class="nqf-sb" onclick="NQForum._sort('top',this)">⬆️ Top</button>
    </div>
    <div id="nqf-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
  </main></div><button id="nqf-fab" onclick="NQForum.compose()">+</button>`;
  setupInfScroll();
  loadPosts(null,'new',0,'all',saved);
}

/* ═══════ FLASH ROOMS ═══════════════════════════════════════ */
function renderFlashRooms(){
  const root=$('nqf-root');if(!root)return;
  root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar()}</aside><main id="nqf-main">
    <div class="nqf-bc"><span onclick="NQForum.open()">Forum</span><span class="sep">›</span><span style="color:var(--text)">⚡ Flash Rooms</span></div>
    <div class="nqf-topbar"><div class="nqf-topbar-title">⚡ Flash Rooms</div></div>
    <div style="font-size:12.5px;color:var(--text2);line-height:1.7;margin-bottom:14px;background:rgba(255,77,109,.05);border:1px solid rgba(255,77,109,.15);border-radius:8px;padding:11px">Flash Rooms are <strong>temporary live chat spaces</strong> for major market events. Min <strong>${C.CHAT_REP} reputation</strong> to write. Auto-archived when room closes.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      ${FE.map(e=>`<div class="nqf-cat-card" onclick="NQForum._flashRoom('${e.id}')">
        <div class="nqf-cat-icon">${e.icon}</div>
        <div class="nqf-cat-label" style="color:var(--red,#ff4d6d)">${e.label}</div>
        ${e.ticker?`<div style="font-size:11.5px;color:var(--text2);margin-top:5px;font-family:'JetBrains Mono',monospace" id="nqf-frp-${e.id}">$${e.ticker} —</div>`:''}
        <div style="font-size:11px;color:var(--text3);margin-top:4px">Click to join live room</div>
      </div>`).join('')}
    </div>
  </main></div>`;
  FE.forEach(e=>{if(e.ticker)fetchPrice(e.ticker).then(d=>{if(!d)return;const el=$(`nqf-frp-${e.id}`);if(el){const chg=d.chg||0;el.innerHTML=`$${e.ticker} <span style="color:${chg>=0?'var(--green,#00d4aa)':'var(--red,#ff4d6d)'}">${chg>=0?'+':''}${chg.toFixed(2)}%</span>`;}});});
}

/* ═══════ SHORTCUTS MODAL ═══════════════════════════════════ */
function showShortcuts(){
  modal(`
    <div class="nqf-modal-title">⌨️ Keyboard Shortcuts<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    <div class="nqf-shortcuts-grid">
      ${Object.entries({j:'Next post',k:'Previous post',u:'Upvote selected',d:'Downvote selected',s:'Save post',c:'New post','/':'Search',h:'Home','?':'Shortcuts',b:'Go back'}).map(([key,desc])=>`<div class="nqf-kb-row"><span class="nqf-kb-key">${key}</span><span class="nqf-kb-desc">${desc}</span></div>`).join('')}
    </div>`,{});
}

/* ═══════ SCROLLING / INFINITE SCROLL ═══════════════════════ */
function setupScrollWatcher(){
  const btn=$('nqf-top-btn');if(!btn)return;
  window.onscroll=()=>{if(btn)btn.style.display=window.scrollY>400?'flex':'none';};
}
function setupInfScroll(){
  const obs=new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting&&ST.hasMore&&!ST.loading){
      ST.page++;const feedIds=ST.view==='feed'?JSON.parse(localStorage.getItem('nqf_feed')||'[]'):null;
      loadPosts(ST.sub,ST.sort,ST.page,ST.filter,feedIds);
    }
  },{rootMargin:'200px'});
  const check=()=>{const s=$('nqf-sentinel');if(s)obs.observe(s);else setTimeout(check,500);};check();
}

/* ═══════ KEYBOARD SHORTCUTS ════════════════════════════════ */
function setupKeyboard(){
  document.addEventListener('keydown',e=>{
    const tag=document.activeElement?.tagName;
    if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
    switch(e.key){
      case 'j':NQForum._navNext();break;case 'k':NQForum._navPrev();break;
      case 'u':NQForum._voteSelected('up');break;case 'd':NQForum._voteSelected('down');break;
      case 's':NQForum._bmSelected();break;case 'c':NQForum.compose();break;
      case '/':e.preventDefault();document.querySelector('.nqf-srch')?.focus();break;
      case '?':NQForum._showShortcuts();break;case 'h':NQForum.open();break;
      case 'b':history.back();break;
    }
  });
}

/* ═══════ PUBLIC API ════════════════════════════════════════ */
const NQForum={
  open        (){ injectStyles();_mount();stopPriceRefresh();viewHome(); },
  openSub     (id){ injectStyles();_mount();viewSub(id); },
  openPost    (id){ injectStyles();_mount();stopPriceRefresh();viewPost(id); },
  compose     (sub){ injectStyles();compose(sub); },

  _sort(sort,el){ST.sort=sort;document.querySelectorAll('.nqf-sb').forEach(b=>b.classList.remove('on'));if(el)el.classList.add('on');const fi=ST.view==='feed'?JSON.parse(localStorage.getItem('nqf_feed')||'[]'):null;loadPosts(ST.sub,sort,0,ST.filter,fi);},
  _filter(f,el){ST.filter=f;document.querySelectorAll('.nqf-tfb').forEach(b=>b.classList.remove('on'));if(el)el.classList.add('on');loadPosts(ST.sub,ST.sort,0,f,null);},
  _search(v){
    ST.search=(v||'').trim().toLowerCase();
    const filtered=ST.posts.filter(p=>!ST.search||(p.title||'').toLowerCase().includes(ST.search)||(p.body||'').toLowerCase().includes(ST.search)||(p.tags||[]).some(t=>t.toLowerCase().includes(ST.search)));
    const list=$('nqf-list');if(!list)return;
    list.innerHTML=!filtered.length?`<div class="nqf-empty"><div class="nqf-empty-ico">🔍</div><div class="nqf-empty-t">No results for "${esc(ST.search)}"</div></div>`:filtered.map((p,i)=>postCard(p,i)).join('');
  },
  _searchTag(tag){if(ST.view==='list'){const i=document.querySelector('.nqf-srch');if(i){i.value=tag;NQForum._search(tag);}}else{injectStyles();_mount();viewHome();setTimeout(()=>NQForum._search(tag),400);}},
  _viewMode(mode,el){ST.viewMode=mode;localStorage.setItem('nqf_view',mode);document.querySelectorAll('.nqf-vtb').forEach(b=>b.classList.remove('on'));if(el)el.classList.add('on');const list=$('nqf-list');if(list)list.innerHTML=ST.posts.map((p,i)=>postCard(p,i)).join('<div class="nqf-sentinel" id="nqf-sentinel"></div>');setupInfScroll();},

  async _vote(postId,dir){
    requireAuth(async()=>{
      const wasL=ST.liked.has(postId),wasD=ST.disliked.has(postId);
      await dbVote(postId,dir);
      const p=ST.posts.find(x=>x.id===postId)||ST.post;
      if(p){if(dir==='up'){p.likes=(p.likes||0)+(wasL?-1:1);if(wasD)p.dislikes=Math.max(0,(p.dislikes||0)-1);}else{p.dislikes=(p.dislikes||0)+(wasD?-1:1);if(wasL)p.likes=Math.max(0,(p.likes||0)-1);}const s=(p.likes||0)-(p.dislikes||0);const sc=$(`nqf-score-${postId}`);if(sc){sc.textContent=fmtScore(s);sc.className=`nqf-vote-score${s>0?' pos':s<0?' neg':''}`;}}
      const dsc=$('nqf-d-score');if(dsc){const dp=ST.post;if(dp){const ds=(dp.likes||0)-(dp.dislikes||0);dsc.textContent=fmtScore(ds);}}
      document.querySelector(`[onclick*="_vote(${postId},'up')"]`)?.classList.toggle('up',ST.liked.has(postId));
      document.querySelector(`[onclick*="_vote(${postId},'down')"]`)?.classList.toggle('dn',ST.disliked.has(postId));
      $('nqf-d-like')?.classList.toggle('liked',ST.liked.has(postId));
    });
  },
  async _bm(postId){requireAuth(async()=>{const was=ST.bookmarked.has(postId);await dbBm(postId);const btn=$('nqf-d-bm');if(btn){btn.classList.toggle('bm',!was);btn.textContent=!was?'🔖 Saved':'🔖 Save';}toast(was?'Removed from saved':'🔖 Saved!','info');});},
  async _archive(postId){requireAuth(async()=>{const was=ST.archived.has(postId);await dbArchive(postId);const btn=$('nqf-d-arc');if(btn){btn.classList.toggle('arc',!was);if(ST.post){ST.post.archive_votes=Math.max(0,(ST.post.archive_votes||0)+(was?-1:1));}btn.textContent=`📚 Archive${ST.post?.archive_votes>0?` (${ST.post.archive_votes})`:''}`;}toast(was?'Vote removed':`📚 Voted! (${C.ARCHIVE} needed)`,'info');});},
  _share(postId){const url=`${location.origin}${location.pathname}#forum-post-${postId}`;navigator.clipboard?.writeText(url).then(()=>toast('🔗 Link copied!','success')).catch(()=>{prompt('Copy link:',url);});},

  _reply(cId,uName){ST.replyTo=cId;const lbl=$('nqf-reply-lbl'),inp=$('nqf-cmt-inp');if(lbl)lbl.innerHTML=`Replying to <strong>${esc(uName)}</strong> <span style="cursor:pointer;color:var(--text3)" onclick="NQForum._clearReply()">✕</span>`;if(inp){inp.value=`@${uName} `;inp.focus();}},
  _clearReply(){ST.replyTo=null;const l=$('nqf-reply-lbl');if(l)l.innerHTML='';},
  _permalink(cId){const url=`${location.origin}${location.pathname}#comment-${cId}`;navigator.clipboard?.writeText(url).then(()=>toast('🔗 Comment link copied!','success'));},

  async _vc(cId,delta,btn){
    requireAuth(async()=>{
      await dbVoteComment(cId,delta);
      const sc=$(`nqf-vs-${cId}`);
      if(sc){
        const newScore=(parseInt(sc.textContent?.replace('+','')||'0')+delta);
        sc.textContent=newScore>0?'+'+newScore:newScore;
        sc.className='nqf-vscore'+(newScore>0?' pos':newScore<0?' neg':'');
      }
      btn.classList.add(delta>0?'up':'dn');btn.disabled=true;
      const c=ST.comments.find(x=>x.id===cId);if(c){c.score=(c.score||0)+delta;if(c.score<=C.COLLAPSE){btn.closest('.nqf-ci')?.replaceWith(Object.assign(document.createElement('div'),{className:'nqf-ci-collapsed',innerHTML:`<span class="nqf-ci-collapsed-lbl">▼ Hidden (score: ${c.score})</span>`}));}}
    });
  },

  _reactCmt(cId,emoji,btn){
    requireAuth(()=>{
      const key=`nqf_cr_${cId}`;
      const prev=localStorage.getItem(key);
      const row=document.getElementById(`nqf-er-${cId}`);
      if(!row)return;
      // Toggle off if same emoji
      if(prev===emoji){
        localStorage.removeItem(key);
        row.querySelectorAll('.nqf-emoji-btn').forEach(b=>b.classList.remove('on'));
        return;
      }
      // Set new reaction
      localStorage.setItem(key,emoji);
      row.querySelectorAll('.nqf-emoji-btn').forEach(b=>b.classList.remove('on'));
      btn.classList.add('on');
      // Pulse animation
      btn.style.transform='scale(1.4)';setTimeout(()=>{btn.style.transform='';},200);
    });
  },
  _expandCmt(el,cJson,chJson,depth){try{const c=JSON.parse(cJson),ch=JSON.parse(chJson)||[];const byP={};ST.comments.filter(x=>x.parent_id).forEach(x=>{if(!byP[x.parent_id])byP[x.parent_id]=[];byP[x.parent_id].push(x);});el.parentElement.outerHTML=cmtHTML(c,ch,byP,depth,c.post_id);}catch{}},
  _cSort(sort,el){document.querySelectorAll('.nqf-cmt-sort-btn').forEach(b=>b.classList.remove('on'));if(el)el.classList.add('on');renderComments(ST.comments,ST.post?.id,sort);},

  async _cmt(postId){
    requireAuth(async()=>{
      const inp=$('nqf-cmt-inp');const body=(inp?.value||'').trim();if(!body){toast('Please write a comment','error');return;}
      const btn=document.querySelector('.nqf-cmt-submit');if(btn){btn.textContent='Posting…';btn.disabled=true;}
      const ok=await dbSubmitComment({post_id:postId,body,parent_id:ST.replyTo});if(btn){btn.textContent='Post Comment';btn.disabled=false;}if(!ok)return;
      if(inp)inp.value='';NQForum._clearReply();toast('Comment posted! 💬','success');
      const cmts=await dbComments(postId);ST.comments=cmts;renderComments(cmts,postId,_cSort);
      const lbl=$('nqf-d-cmt-cnt');if(lbl)lbl.textContent=`${cmts.length} comment${cmts.length!==1?'s':''}`;
      const tit=$('nqf-cmts-title');if(tit)tit.textContent=`💬 Comments (${cmts.length})`;
    });
  },

  async _editCmt(cId){
    const c=ST.comments.find(x=>x.id===cId);if(!c)return;
    const body=$(`nqf-ci-body-${cId}`);if(!body)return;
    const orig=c.body;
    body.innerHTML='';
    const form=document.createElement('div');form.className='nqf-ci-edit-form';
    form.innerHTML=`<textarea class="nqf-ci-edit-input">${esc(orig)}</textarea><div style="display:flex;gap:6px;margin-top:6px"><button class="nqf-nbtn" style="padding:5px 12px;font-size:11.5px" onclick="NQForum._saveCmt(${cId},this)">Save</button><button class="nqf-ghost" style="padding:5px 12px;font-size:11.5px" onclick="NQForum._cancelEdit(${cId},'${esc(orig)}')">Cancel</button></div>`;
    body.appendChild(form);body.querySelector('textarea')?.focus();
  },
  async _saveCmt(cId,btn){
    const textarea=btn.closest('.nqf-ci-edit-form')?.querySelector('textarea');const newBody=(textarea?.value||'').trim();if(!newBody)return;
    const ok=await dbEditComment(cId,newBody);if(!ok){toast('Edit failed','error');return;}
    const c=ST.comments.find(x=>x.id===cId);if(c)c.body=newBody;
    const body=$(`nqf-ci-body-${cId}`);if(body)body.innerHTML=linkify(newBody);toast('Comment updated','success');
  },
  _cancelEdit(cId,orig){const body=$(`nqf-ci-body-${cId}`);if(body)body.innerHTML=linkify(orig);},

  async _delCmt(cId){
    if(!confirm('Delete this comment?'))return;const sb=getSB();if(!sb)return;
    await sb.from('forum_comments').delete().eq('id',cId);toast('Comment deleted','info');
    const c=ST.comments.find(x=>x.id===cId);if(c){c.body='[deleted]';const b=$(`nqf-ci-body-${cId}`);if(b)b.innerHTML='<em>[deleted]</em>';}
  },

  async _stickyCmt(cId,postId){if(!isMod())return;await dbStickyComment(cId,postId);toast('📌 Comment stickied','success');viewPost(postId);},

  _selType(typeId){
    _selType=typeId;document.querySelectorAll('.nqf-type-card').forEach(c=>c.classList.remove('on'));$(`nqf-tc-${typeId}`)?.classList.add('on');
    const pt=PT[typeId];const con=$('nqf-struct-fields');if(!con||!pt)return;
    con.innerHTML=pt.fields.map(f=>`<label class="nqf-lbl">${f.label}${f.req?'<span style="color:var(--red,#ff4d6d)"> *</span>':''}</label><textarea class="nqf-ta" id="nqf-sf-${f.id}" placeholder="${esc(f.ph)}" style="min-height:60px" rows="2"></textarea>`).join('');
  },

  async _submitPost(){
    const sub=$('nqf-c-sub')?.value;const title=($('nqf-c-title')?.value||'').trim();const body=($('nqf-c-body')?.value||'').trim();const tags=($('nqf-c-tags')?.value||'').split(',').map(t=>t.trim()).filter(Boolean);const isOC=$('nqf-c-oc')?.checked;const isSpoiler=$('nqf-c-spoiler')?.checked;const isNSFW=$('nqf-c-nsfw')?.checked;
    const pt=_selType?PT[_selType]:null;if(!title){toast('Please add a title','error');return;}if(!body&&!pt){toast('Please add content','error');return;}
    let struct=null;
    if(pt){struct={};for(const f of pt.fields){const v=($(`nqf-sf-${f.id}`)?.value||'').trim();if(f.req&&!v){toast(`Required: ${f.label}`,'error');return;}if(v)struct[f.id]=v;}}
    const btn=document.querySelector('.nqf-modal-bd .nqf-nbtn');if(btn){btn.textContent='Publishing…';btn.disabled=true;}
    const ok=await dbSubmitPost({subforum:sub,title,body,tags,post_type:_selType||'general',structured:struct?JSON.stringify(struct):null,oc:isOC,spoiler:isSpoiler,nsfw:isNSFW});
    if(btn){btn.textContent='Publish';btn.disabled=false;}if(!ok)return;
    document.querySelector('.nqf-modal-bd')?.remove();toast('Post published! 🎉','success');
    if(ST.view==='list'&&ST.sub)viewSub(ST.sub);else viewHome();
  },

  async _editPost(postId){
    const p=await dbPost(postId);if(!p)return;
    modal(`
      <div class="nqf-modal-title">✏️ Edit Post<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <label class="nqf-lbl">Title</label>
      <input class="nqf-inp" id="nqf-ep-title" value="${esc(p.title)}" maxlength="300"/>
      <label class="nqf-lbl">Body</label>
      <textarea class="nqf-ta" id="nqf-ep-body" style="min-height:140px">${esc(p.body)}</textarea>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
        <button class="nqf-nbtn" onclick="NQForum._saveEditPost(${postId})">Save</button>
      </div>`,{});
  },
  async _saveEditPost(postId){
    const title=($('nqf-ep-title')?.value||'').trim();const body=($('nqf-ep-body')?.value||'').trim();if(!title){toast('Title required','error');return;}
    const ok=await dbEditPost(postId,title,body);if(!ok){toast('Edit failed','error');return;}
    document.querySelector('.nqf-modal-bd')?.remove();toast('Post updated','success');viewPost(postId);
  },

  async _deletePost(postId){
    if(!confirm('Delete this post?'))return;const sb=getSB();if(!sb)return;
    await sb.from('forum_posts').delete().eq('id',postId);toast('Post deleted','info');
    if(ST.sub)viewSub(ST.sub);else viewHome();
  },

  _awards(postId){requireAuth(()=>{modal(`
    <div class="nqf-modal-title">🏅 Give Award<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    <div style="font-size:12px;color:var(--text2);margin-bottom:12px">Awards give reputation to the post author.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px">
      ${AW.map(a=>`<div class="nqf-type-card" onclick="NQForum._giveAward(${postId},'${a.id}',this.closest('.nqf-modal-bd'))" style="text-align:center">
        <div style="font-size:22px;margin-bottom:4px">${a.icon}</div>
        <div style="font-size:11.5px;font-weight:700;color:${a.color}">${a.label}</div>
        <div style="font-size:10px;color:var(--text3);margin-top:2px">+${a.rep} rep</div>
      </div>`).join('')}
    </div>`,{});});},
  async _giveAward(postId,awardId,modalEl){const ok=await dbAward(postId,awardId);if(!ok){toast('Error','error');return;}modalEl?.remove();const a=AW.find(x=>x.id===awardId);toast(`${a?.icon} ${a?.label} given!`,'success');},

  _crosspost(postId){requireAuth(()=>{const allSubs=SF.flatMap(cat=>cat.subs.map(s=>({...s,catLabel:cat.label})));modal(`
    <div class="nqf-modal-title">↩ Crosspost<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    <label class="nqf-lbl">Target Subforum</label>
    <select class="nqf-sel" id="nqf-cp-sub">${allSubs.map(s=>`<option value="${s.id}">${s.icon} ${s.label} — ${s.catLabel}</option>`).join('')}</select>
    <div class="nqf-mfoot">
      <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
      <button class="nqf-nbtn" onclick="NQForum._doCrosspost(${postId},this.closest('.nqf-modal-bd'))">Crosspost</button>
    </div>`,{});});},
  async _doCrosspost(postId,modalEl){const sub=$('nqf-cp-sub')?.value;if(!sub)return;const ok=await dbCrosspost(postId,sub);if(!ok)return;modalEl?.remove();toast('↩ Crossposted!','success');},

  async _poll(postId,optId){requireAuth(async()=>{const ok=await dbVotePoll(postId,optId);if(!ok)return;toast('Voted!','success');const p=await dbPost(postId);if(p){ST.post=p;let s=null;try{if(p.structured)s=typeof p.structured==='string'?JSON.parse(p.structured):p.structured;}catch{}const el=document.querySelector('.nqf-poll');if(el)el.outerHTML=pollBlock(p,s);}});},

  async _ctHover(ticker,el){
    const pop=el.querySelector('.nqf-ct-pop');if(!pop||pop.dataset.l)return;pop.textContent='Loading…';const d=await fetchPrice(ticker);if(!d){pop.textContent='Unavailable';return;}
    const chg=d.chg||0;pop.innerHTML=`<div style="font-weight:700;font-size:13px;margin-bottom:4px">$${ticker}</div><div style="font-size:15px;font-weight:700;font-family:'JetBrains Mono',monospace">$${(d.price||0).toFixed(2)}</div><div style="font-size:12px;font-weight:700;color:${chg>=0?'var(--green,#00d4aa)':'var(--red,#ff4d6d)'}">${chg>=0?'+':''}${chg.toFixed(2)}%</div><div style="font-size:10.5px;color:var(--text3);margin-top:5px">H: $${(d.high||0).toFixed(2)} · L: $${(d.low||0).toFixed(2)}</div><div style="font-size:10.5px;color:var(--text3)">Vol: ${fmt(d.vol)}</div>`;pop.dataset.l='1';
  },
  _ctClick(ticker,el){NQForum._ctHover(ticker,el);const sid=Object.keys(SM).find(k=>SM[k].ticker===ticker);if(sid)setTimeout(()=>{injectStyles();_mount();viewSub(sid);},150);},

  _openProfile(u){ injectStyles();openProfile(u); },
  _follow(username,userId){requireAuth(async()=>{await dbFollow(userId,username);const btn=$('nqf-follow-btn');if(btn){const isF=ST.followed.has(userId);btn.textContent=isF?'+ Follow':'✓ Following';btn.classList.toggle('liked',!isF);}toast(ST.followed.has(userId)?'Following!':'Unfollowed','info');});},

  async _subscribe(subId,btn){await dbSubscribe(subId);const saved=JSON.parse(localStorage.getItem('nqf_feed')||'[]');const isNow=saved.includes(subId);if(btn){btn.textContent=isNow?'✓ Following':'+ Follow';btn.className=`nqf-sub-btn ${isNow?'subbed':'unsubbed'} nqf-sub-tog`;}toast(isNow?`Following ${SM[subId]?.label}`:`Unfollowed ${SM[subId]?.label}`,'info');},

  async _mod(action,postId,value){if(!isMod())return;await dbMod(action,postId,value);toast(`✅ ${action}`,'success');viewPost(postId);},
  _setFlair(postId){if(!isMod())return;const f=prompt('Set post flair:');if(f===null)return;NQForum._mod('flair',postId,f||null);},

  _report(type,id){modal(`
    <div class="nqf-modal-title">🚩 Report<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    <div style="font-size:12.5px;color:var(--text2);margin-bottom:11px">Why are you reporting this?</div>
    <div style="display:grid;gap:6px">
      ${['Spam','Misinformation / Market manipulation','Harassment','Pump & dump','Off-topic','Other'].map(r=>`<button class="nqf-ghost" style="text-align:left" onclick="NQForum._doReport('${type}',${id},'${r}',this.closest('.nqf-modal-bd'))">${r}</button>`).join('')}
    </div>`,{});},
  async _doReport(type,id,reason,modalEl){await dbReport(type,id,reason);modalEl?.remove();toast('🚩 Reported — moderators will review','info');},

  _popular(){injectStyles();_mount();ST.view='list';ST.sub=null;const root=$('nqf-root');if(!root)return;root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar()}</aside><main id="nqf-main"><div class="nqf-topbar"><div class="nqf-topbar-title">🔥 Popular</div></div><div class="nqf-ctrl"><button class="nqf-sb on" onclick="NQForum._sort('top',this)">⬆️ Top</button><button class="nqf-sb" onclick="NQForum._sort('hot',this)">🔥 Hot</button></div><div id="nqf-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div></main></div><button id="nqf-fab" onclick="NQForum.compose()">+</button>`;setupInfScroll();loadPosts(null,'top',0,'all',null);},
  _all(){injectStyles();_mount();ST.view='list';ST.sub=null;const root=$('nqf-root');if(!root)return;root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar()}</aside><main id="nqf-main"><div class="nqf-topbar"><div class="nqf-topbar-title">🌐 All</div></div><div class="nqf-ctrl"><button class="nqf-sb on" onclick="NQForum._sort('new',this)">✨ New</button><button class="nqf-sb" onclick="NQForum._sort('hot',this)">🔥 Hot</button></div><div id="nqf-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div></main></div><button id="nqf-fab" onclick="NQForum.compose()">+</button>`;setupInfScroll();loadPosts(null,'new',0,'all',null);},
  _myFeed(){injectStyles();_mount();renderFeed();},
  _feedBuilder(){openFeedBuilder();},
  _toggleFeed(id,el){el.classList.toggle('on');const s=JSON.parse(localStorage.getItem('nqf_feed')||'[]');const i=s.indexOf(id);if(i>-1)s.splice(i,1);else s.push(id);localStorage.setItem('nqf_feed',JSON.stringify(s));},
  _saveFeed(){document.querySelector('.nqf-modal-bd')?.remove();toast('📡 Feed saved!','success');renderFeed();},
  _bookmarks(){injectStyles();_mount();const root=$('nqf-root');if(!root)return;root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar()}</aside><main id="nqf-main"><div class="nqf-topbar"><div class="nqf-topbar-title">🔖 Saved Posts</div></div><div id="nqf-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div></main></div>`;(async()=>{const sb=getSB();const u=getUser();if(!sb||!u){$('nqf-list').innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">🔖</div><div class="nqf-empty-t">Sign in to see saved posts</div></div>`;return;}await dbUserSets(u.id);if(!ST.bookmarked.size){$('nqf-list').innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">🔖</div><div class="nqf-empty-t">Nothing saved yet</div></div>`;return;}const{data}=await sb.from('forum_posts').select('*').in('id',[...ST.bookmarked]);ST.posts=data||[];$('nqf-list').innerHTML=ST.posts.map((p,i)=>postCard(p,i)).join('');})();},
  _library(){injectStyles();_mount();const root=$('nqf-root');if(!root)return;root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar()}</aside><main id="nqf-main"><div class="nqf-topbar"><div class="nqf-topbar-title">📚 Community Library</div></div><p style="font-size:13px;color:var(--text2);margin-bottom:12px">Posts with ${C.ARCHIVE}+ archive votes — permanently preserved.</p><div id="nqf-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div></main></div>`;(async()=>{const sb=getSB();if(!sb)return;const{data}=await sb.from('forum_posts').select('*').gte('archive_votes',C.ARCHIVE).order('archive_votes',{ascending:false});ST.posts=data||[];if(!ST.posts.length){$('nqf-list').innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">📚</div><div class="nqf-empty-t">Library empty</div><div>Posts need ${C.ARCHIVE} community votes to appear here.</div></div>`;return;}$('nqf-list').innerHTML=ST.posts.map((p,i)=>postCard(p,i)).join('');})();},
  _flashRooms(){injectStyles();_mount();renderFlashRooms();},
  _flashRoom(id){if(typeof NQFChat!=='undefined'&&NQFChat.open){NQFChat.open(id);return;}const e=FE.find(x=>x.id===id)||{label:id,icon:'⚡'};toast(`${e.icon} ${e.label} — Load forum_chat.js for live chat`,'info');},
  _notifications(){injectStyles();openNotifications();},
  _showShortcuts(){showShortcuts();},

  // Keyboard navigation
  _navNext(){ST.selectedPostIdx=Math.min(ST.posts.length-1,ST.selectedPostIdx+1);document.querySelectorAll('.nqf-pc')[ST.selectedPostIdx]?.scrollIntoView({block:'nearest'});},
  _navPrev(){ST.selectedPostIdx=Math.max(0,ST.selectedPostIdx-1);document.querySelectorAll('.nqf-pc')[ST.selectedPostIdx]?.scrollIntoView({block:'nearest'});},
  _voteSelected(dir){if(ST.selectedPostIdx>=0&&ST.posts[ST.selectedPostIdx])NQForum._vote(ST.posts[ST.selectedPostIdx].id,dir);},
  _bmSelected(){if(ST.selectedPostIdx>=0&&ST.posts[ST.selectedPostIdx])NQForum._bm(ST.posts[ST.selectedPostIdx].id);},
};

/* ═══════ MOUNT + ROUTING ════════════════════════════════════ */
function _mount(){
  let r=document.getElementById('nqf-root');
  if(!r){
    r=document.createElement('div');r.id='nqf-root';
    const pf=document.getElementById('page-forum');
    if(pf)pf.insertBefore(r,pf.firstChild);
    else(document.querySelector('main')||document.body).appendChild(r);
  }
  r.style.display='block';
  document.querySelectorAll('.page').forEach(p=>{if(p.id!=='page-forum')p.classList.remove('active');});
  initScrollBar();
  _initMobileNav();
}

function _initMobileNav(){
  if(document.getElementById('nqf-mobile-bottom-nav'))return;
  const nav=document.createElement('div');
  nav.id='nqf-mobile-bottom-nav';
  nav.innerHTML=`
    <button class="nqf-mbn-item active" onclick="NQForum.open();_mbnActive(this)">
      <span class="nqf-mbn-icon">⊞</span>
      <span class="nqf-mbn-label">Feed</span>
    </button>
    <button class="nqf-mbn-item" onclick="NQForum._popular();_mbnActive(this)">
      <span class="nqf-mbn-icon">↑</span>
      <span class="nqf-mbn-label">Popular</span>
    </button>
    <button class="nqf-mbn-item" onclick="NQForum.compose();_mbnActive(this)" style="color:#ff4500">
      <span class="nqf-mbn-icon" style="font-size:28px;line-height:1">+</span>
      <span class="nqf-mbn-label">Post</span>
    </button>
    <button class="nqf-mbn-item" onclick="NQForum._bookmarks();_mbnActive(this)">
      <span class="nqf-mbn-icon">◈</span>
      <span class="nqf-mbn-label">Saved</span>
    </button>
    <button class="nqf-mbn-item" onclick="NQForum._notifications();_mbnActive(this)">
      <span class="nqf-mbn-icon">○</span>
      <span class="nqf-mbn-label">Inbox</span>
    </button>
  `;
  document.body.appendChild(nav);
}

function _mbnActive(el){
  document.querySelectorAll('.nqf-mbn-item').forEach(b=>b.classList.remove('active'));
  el.classList.add('active');
}
G.NQForum=NQForum;
G.NQForum._CFG=C;
G.NQForum._FLASH_EVENTS=FE;
// Assign functions that reference NQForum (must be after NQForum is declared)
NQForum._showNewPosts=_showNewPosts_impl;
NQForum._quickCompose=_quickCompose_impl;
NQForum._submitQuick=_submitQuick_impl;

function _checkHash(){
  const h=location.hash;
  if(h.startsWith('#forum-post-')){const id=parseInt(h.replace('#forum-post-',''));if(id){injectStyles();_mount();viewPost(id);}}
  else if(h.startsWith('#comment-')){const id=parseInt(h.replace('#comment-',''));if(id){const el=document.getElementById(`nqf-vs-${id}`);el?.closest('.nqf-ci')?.scrollIntoView({behavior:'smooth'});}}
  else if(h==='#forum'||h.startsWith('#forum/')){const sub=h.replace('#forum/','').replace('#forum','');injectStyles();_mount();if(sub&&SM[sub])viewSub(sub);else viewHome();}
  else if(h==='#my-feed'){injectStyles();_mount();renderFeed();}
  else if(h==='#flash-rooms'){injectStyles();_mount();renderFlashRooms();}
}
window.addEventListener('hashchange',_checkHash);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{_checkHash();setupKeyboard();});
else{_checkHash();setupKeyboard();}

/* ═══════════════════════════════════════════════════════════
   TICKER ROOM — per-asset sidebar live chat
   Rendered as part of the right panel on subforum pages.
   Uses Supabase Realtime (Postgres Changes on forum_chat_messages).
═══════════════════════════════════════════════════════════ */
const TR={
  _subs:{},   // active realtime subscriptions keyed by roomId
  _last:{},   // last message timestamp per room (rate limit)
  _zen:JSON.parse(localStorage.getItem('nqf_zen')||'false'),
  _minRep:0,
  _minLen:8,
  _emojiRe:/^[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}\s]+$/u,

  /* Build and return the Ticker Room DOM element */
  build(subId){
    const info=SM[subId];if(!info||!info.ticker)return null;
    const roomId='ticker:'+subId;
    const el=document.createElement('div');el.className='nqf-card';
    el.innerHTML=`<div class="nqf-ticker-room" id="nqf-tr-${subId}">
      <div class="nqf-tr-head">
        <div class="nqf-tr-live"></div>
        <div class="nqf-tr-title">${info.icon} ${info.label} Chat</div>
        <span class="nqf-tr-count" id="nqf-tr-cnt-${subId}">0 online</span>
        <span id="nqf-tr-price-${info.ticker}" style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;color:var(--accent,#00d4aa)"></span>
        <button class="nqf-tr-zen${TR._zen?' on':''}" onclick="TR._toggleZen('${subId}')" title="Zen Mode — hide low-quality messages">🧘${TR._zen?' ON':''}</button>
      </div>
      <div class="nqf-tr-msgs" id="nqf-tr-msgs-${subId}">
        <div class="nqf-tr-sys">Connecting to ${info.ticker} room…</div>
      </div>
      <div class="nqf-tr-pred-bar">
        <span class="nqf-tr-pred-label">Your call:</span>
        <button class="nqf-tr-pred-btn bull" onclick="TR._predict('${subId}','${info.ticker}','bull')">🟢 Bull</button>
        <button class="nqf-tr-pred-btn bear" onclick="TR._predict('${subId}','${info.ticker}','bear')">🔴 Bear</button>
      </div>
      <div class="nqf-tr-footer">
        <div class="nqf-tr-input-wrap">
          <textarea class="nqf-tr-input" id="nqf-tr-inp-${subId}" placeholder="$${info.ticker} analysis… (${G.NQForum?._CFG?.CHAT_REP||10} rep required)" maxlength="500" rows="1" onkeydown="TR._keydown(event,'${subId}')"></textarea>
          <button class="nqf-tr-send" onclick="TR._send('${subId}')">➤</button>
        </div>
      </div>
    </div>`;
    TR._connect(subId,roomId);
    return el;
  },

  /* Load history + subscribe realtime */
  async _connect(subId,roomId){
    const sb=getSB();if(!sb)return;
    // Load last 60 messages
    const{data}=await sb.from('forum_chat_messages')
      .select('*').eq('room_id',roomId)
      .order('created_at',{ascending:false}).limit(60);
    const msgs=(data||[]).reverse();
    const container=document.getElementById(`nqf-tr-msgs-${subId}`);
    if(!container)return;
    if(!msgs.length){container.innerHTML=`<div class="nqf-tr-sys">No messages yet — be the first! 💬</div>`;}
    else{container.innerHTML=msgs.map(m=>TR._renderMsg(m)).join('');container.scrollTop=container.scrollHeight;}

    // Realtime subscription
    if(TR._subs[subId]){try{sb.removeChannel(TR._subs[subId]);}catch{}}
    TR._subs[subId]=sb.channel(`tr-${subId}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'forum_chat_messages',filter:`room_id=eq.${roomId}`},payload=>{
        if(payload.new)TR._appendMsg(subId,payload.new);
      })
      .on('presence',{event:'sync'},()=>{
        const state=TR._subs[subId].presenceState();
        const cnt=Object.keys(state).length;
        const el=document.getElementById(`nqf-tr-cnt-${subId}`);if(el)el.textContent=`${cnt} online`;
      })
      .subscribe(async(status)=>{
        if(status==='SUBSCRIBED'){const u=getUser();if(u)await TR._subs[subId].track({user:u.name||u.email,online_at:new Date().toISOString()});}
      });
  },

  _renderMsg(m){
    const user=getUser();const isOwn=user&&m.user_id===user.id;
    const col=avatarColor(m.user_name||'U');const ri=ini(m.user_name);
    const rl=repLvl(m.author_rep||0);
    const isLowQuality=TR._isLowQuality(m);
    const perfBadge=TR._perfBadge(m.author_rep,m.prediction_rate);
    // Linkify cashtags in chat
    const body=esc(m.body||'').replace(/\$([A-Z]{1,6})\b/g,'<span class="nqf-ct" onmouseenter="NQForum._ctHover(\'$1\',this)" onclick="event.stopPropagation();NQForum._ctClick(\'$1\',this)" style="font-size:12px">$$$1<span class="nqf-ct-pop"></span></span>');
    return`<div class="nqf-tr-msg${isOwn?' own':''}${m.is_mod?' mod-msg':''}${isLowQuality?' zen-hidden':''}" data-rep="${m.author_rep||0}" data-len="${(m.body||'').length}">
      <div class="nqf-tr-av" style="background:${col}" onclick="NQForum._openProfile('${esc(m.user_name)}')">${ri}</div>
      <div class="nqf-tr-msg-body">
        <div class="nqf-tr-msg-head">
          <span class="nqf-tr-author" onclick="NQForum._openProfile('${esc(m.user_name)}')">${esc(m.user_name)}</span>
          <span class="nqf-tr-rep">${rl.icon}</span>
          ${perfBadge}
          ${m.is_mod?`<span style="font-size:8.5px;font-weight:700;background:rgba(0,212,170,.12);color:var(--accent);padding:0 3px;border-radius:3px">MOD</span>`:''}
          <span class="nqf-tr-time">${timeAgo(m.created_at)}</span>
        </div>
        <div class="nqf-tr-text">${body}</div>
      </div>
    </div>`;
  },

  _perfBadge(rep,rate){
    if(rate===null||rate===undefined)return'';
    const pct=Math.round(rate*100);
    if(pct>=60)return`<span class="nqf-tr-perf good" title="Prediction accuracy">${pct}% ✓</span>`;
    if(pct<=35)return`<span class="nqf-tr-perf bad" title="Prediction accuracy">${pct}%</span>`;
    return`<span class="nqf-tr-perf" style="font-size:9px;color:var(--text3)" title="Prediction accuracy">${pct}%</span>`;
  },

  _isLowQuality(m){
    if(!TR._zen)return false;
    if((m.author_rep||0)<TR._minRep)return true;
    if((m.body||'').length<TR._minLen)return true;
    if(TR._emojiRe.test(m.body||''))return true;
    return false;
  },

  _appendMsg(subId,m){
    const container=document.getElementById(`nqf-tr-msgs-${subId}`);if(!container)return;
    const isAtBottom=container.scrollHeight-container.clientHeight-container.scrollTop<80;
    // Remove "no messages" placeholder
    const sys=container.querySelector('.nqf-tr-sys');if(sys)sys.remove();
    container.insertAdjacentHTML('beforeend',TR._renderMsg(m));
    // Keep DOM lean
    const msgs=container.querySelectorAll('.nqf-tr-msg');
    if(msgs.length>200)msgs[0].remove();
    if(isAtBottom)container.scrollTop=container.scrollHeight;
  },

  async _send(subId){
    const sb=getSB();const u=getUser();
    if(!u){toast('Sign in to chat','error');return;}
    const inp=document.getElementById(`nqf-tr-inp-${subId}`);
    const body=(inp?.value||'').trim();if(!body)return;
    // Rate limit
    const now=Date.now();if(now-(TR._last[subId]||0)<2000){toast('Slow down — 2s between messages','error');return;}
    TR._last[subId]=now;
    // Rep check
    const repResult=await sb.from('profiles').select('reputation,prediction_rate').eq('id',u.id).single();
    const rep=repResult.data?.reputation||0;
    if(rep<TR._minRep){toast(`Need ${TR._minRep} reputation to chat. Current: ${rep}`,'error');return;}
    if(inp)inp.value='';inp.style.height='auto';
    await sb.from('forum_chat_messages').insert({
      room_id:'ticker:'+subId,user_id:u.id,user_name:u.name||u.email,
      body:body.replace(/<[^>]*>/g,'').slice(0,500),
      author_rep:rep,prediction_rate:repResult.data?.prediction_rate||null,
      is_mod:u.role==='mod'||u.role==='admin',
    });
  },

  _keydown(e,subId){
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();TR._send(subId);}
    const el=e.target;el.style.height='auto';el.style.height=Math.min(el.scrollHeight,70)+'px';
  },

  _toggleZen(subId){
    TR._zen=!TR._zen;localStorage.setItem('nqf_zen',JSON.stringify(TR._zen));
    const btn=document.querySelector(`#nqf-tr-${subId} .nqf-tr-zen`);
    if(btn){btn.classList.toggle('on',TR._zen);btn.textContent=`🧘${TR._zen?' ON':''}`;}
    // Show/hide existing messages
    const container=document.getElementById(`nqf-tr-msgs-${subId}`);
    if(!container)return;
    container.querySelectorAll('.nqf-tr-msg').forEach(m=>{
      const rep=parseInt(m.dataset.rep||'0');const len=parseInt(m.dataset.len||'0');
      const hide=TR._zen&&(rep<TR._minRep||len<TR._minLen);
      m.classList.toggle('zen-hidden',hide);
    });
    toast(TR._zen?'🧘 Zen Mode ON — low quality messages hidden':'Zen Mode off','info');
  },

  /* Make a bullish/bearish prediction on a ticker */
  async _predict(subId,ticker,direction){
    requireAuth(async(u)=>{
      const sb=getSB();if(!sb)return;
      const{error}=await sb.from('forum_predictions').insert({
        user_id:u.id,user_name:u.name||u.email,
        ticker,direction,
        price_at_prediction:null, // filled by worker/trigger
        subforum:subId,
        created_at:new Date().toISOString(),
        resolved:false,result:null,
      });
      if(error){toast('Error: '+error.message,'error');return;}
      // Also post a message to chat
      await sb.from('forum_chat_messages').insert({
        room_id:'ticker:'+subId,user_id:u.id,user_name:u.name||u.email,
        body:`📊 Prediction: ${direction==='bull'?'🟢 BULLISH':'🔴 BEARISH'} on $${ticker}`,
        author_rep:0,is_mod:false,
      });
      toast(`📊 ${direction==='bull'?'🟢 Bullish':'🔴 Bearish'} prediction recorded for $${ticker}!`,'success');
    });
  },

  /* Disconnect a room */
  disconnect(subId){
    const sb=getSB();if(!sb)return;
    if(TR._subs[subId]){try{sb.removeChannel(TR._subs[subId]);}catch{}delete TR._subs[subId];}
  },
};
G.TR=TR;

/* Ticker Room is now built directly inside rightPanel() above */

/* ═══════════════════════════════════════════════════════════
   FLASH ROOMS — event-based temporary live chat
   Opens automatically before events, archives after close.
═══════════════════════════════════════════════════════════ */
const FR={
  _sub:null,_lastMsg:0,_currentRoom:null,_tab:'chat',

  open(eventId){
    const ev=FE.find(e=>e.id===eventId)||{id:eventId,label:eventId,icon:'⚡',ticker:null,subforum:null};
    document.querySelector('.nqf-flash-overlay')?.remove();
    if(FR._sub){try{getSB()?.removeChannel(FR._sub);}catch{}FR._sub=null;}
    FR._currentRoom=eventId;FR._tab='chat';

    const overlay=document.createElement('div');overlay.className='nqf-flash-overlay';
    overlay.onclick=e=>{if(e.target===overlay)FR.close();};
    overlay.innerHTML=`<div class="nqf-flash-room" id="nqf-fr-room">
      <div class="nqf-fr-head">
        <div class="nqf-tr-live"></div>
        <div class="nqf-fr-title">${ev.icon} ${esc(ev.label)}</div>
        ${ev.ticker?`<span class="nqf-fr-price" id="nqf-fr-price">$${ev.ticker} …</span>`:''}
        <span class="nqf-fr-timer" id="nqf-fr-timer"></span>
        <button class="nqf-fr-close" onclick="FR.close()">✕</button>
      </div>
      <div class="nqf-fr-tabs">
        <button class="nqf-fr-tab on" id="nqf-fr-tab-chat" onclick="FR._switchTab('chat')">💬 Chat</button>
        <button class="nqf-fr-tab" id="nqf-fr-tab-pred" onclick="FR._switchTab('pred')">📊 Predictions</button>
        <button class="nqf-fr-tab" id="nqf-fr-tab-archive" onclick="FR._switchTab('archive')">📚 Archive</button>
      </div>
      <div class="nqf-fr-msgs" id="nqf-fr-msgs">
        <div class="nqf-fr-sys">⚡ Flash Room — ${ev.label} · Connecting…</div>
        <div class="nqf-fr-sys">Min ${G.NQForum?._CFG?.CHAT_REP||10} reputation required to write.</div>
      </div>
      <div class="nqf-tr-footer" id="nqf-fr-footer">
        <div class="nqf-tr-input-wrap">
          <textarea class="nqf-tr-input" id="nqf-fr-inp" placeholder="Your take on ${ev.label}… $TICKER supported" maxlength="500" rows="1" onkeydown="FR._keydown(event,'${eventId}')"></textarea>
          <button class="nqf-tr-send" onclick="FR._send('${eventId}')">➤</button>
        </div>
      </div>
    </div>`;
    document.body.appendChild(overlay);
    FR._loadMsgs(eventId);
    FR._subscribeRealtime(eventId);
    if(ev.ticker)FR._loadPrice(ev.ticker);
    FR._startTimer(eventId);
  },

  async _loadMsgs(eventId){
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_flash_messages')
      .select('*').eq('room_id',eventId)
      .order('created_at',{ascending:false}).limit(100);
    const msgs=(data||[]).reverse();
    const container=$('nqf-fr-msgs');if(!container)return;
    if(!msgs.length){container.innerHTML=`<div class="nqf-fr-sys">No messages yet — start the discussion! 🎙️</div>`;return;}
    container.innerHTML=msgs.map(m=>FR._renderMsg(m)).join('');
    container.scrollTop=container.scrollHeight;
  },

  _renderMsg(m){
    const user=getUser();const isOwn=user&&m.user_id===user.id;
    const col=avatarColor(m.user_name||'U');const ri=ini(m.user_name);
    const rl=repLvl(m.author_rep||0);
    const body=esc(m.body||'').replace(/\$([A-Z]{1,6})\b/g,'<span style="color:var(--accent,#00d4aa);font-weight:700">$$$1</span>');
    return`<div class="nqf-tr-msg${isOwn?' own':''}${m.is_mod?' mod-msg':''}">
      <div class="nqf-tr-av" style="background:${col}">${ri}</div>
      <div class="nqf-tr-msg-body">
        <div class="nqf-tr-msg-head">
          <span class="nqf-tr-author" onclick="NQForum._openProfile('${esc(m.user_name)}')">${esc(m.user_name)}</span>
          <span class="nqf-tr-rep">${rl.icon}</span>
          ${m.is_mod?`<span style="font-size:8.5px;font-weight:700;background:rgba(0,212,170,.12);color:var(--accent);padding:0 3px;border-radius:3px">MOD</span>`:''}
          <span class="nqf-tr-time">${timeAgo(m.created_at)}</span>
        </div>
        <div class="nqf-tr-text">${body}</div>
      </div>
    </div>`;
  },

  _appendMsg(m){
    const container=$('nqf-fr-msgs');if(!container||FR._tab!=='chat')return;
    const isAtBottom=container.scrollHeight-container.clientHeight-container.scrollTop<80;
    const sys=container.querySelector('.nqf-fr-sys');if(sys&&sys.textContent.includes('start'))sys.remove();
    container.insertAdjacentHTML('beforeend',FR._renderMsg(m));
    const all=container.querySelectorAll('.nqf-tr-msg');if(all.length>200)all[0].remove();
    if(isAtBottom)container.scrollTop=container.scrollHeight;
  },

  _subscribeRealtime(eventId){
    const sb=getSB();if(!sb)return;
    FR._sub=sb.channel(`flash-${eventId}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'forum_flash_messages',filter:`room_id=eq.${eventId}`},payload=>{if(payload.new)FR._appendMsg(payload.new);})
      .subscribe();
  },

  async _send(eventId){
    const sb=getSB();const u=getUser();if(!u){toast('Sign in to chat','error');return;}
    const inp=$('nqf-fr-inp');const body=(inp?.value||'').trim();if(!body)return;
    const now=Date.now();if(now-FR._lastMsg<2000){toast('Slow down','error');return;}FR._lastMsg=now;
    const repR=await sb.from('profiles').select('reputation').eq('id',u.id).single();
    const rep=repR.data?.reputation||0;
    if(rep<(G.NQForum?._CFG?.CHAT_REP||10)){toast(`Need ${G.NQForum?._CFG?.CHAT_REP||10} rep to write. Current: ${rep}`,'error');return;}
    if(inp)inp.value='';inp.style.height='auto';
    await sb.from('forum_flash_messages').insert({room_id:eventId,user_id:u.id,user_name:u.name||u.email,body:body.replace(/<[^>]*>/g,'').slice(0,500),author_rep:rep,is_mod:u.role==='mod'||u.role==='admin'});
  },

  _keydown(e,eventId){
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();FR._send(eventId);}
    const el=e.target;el.style.height='auto';el.style.height=Math.min(el.scrollHeight,70)+'px';
  },

  async _loadPrice(ticker){
    const d=await fetchPrice(ticker);if(!d)return;
    const el=$('nqf-fr-price');if(!el)return;
    const chg=d.chg||0;el.textContent=`$${ticker} ${chg>=0?'+':''}${chg.toFixed(2)}%`;
    el.className=`nqf-fr-price ${chg>=0?'up':'dn'}`;
  },

  _startTimer(eventId){
    // Simple elapsed timer
    const start=Date.now();
    const tick=()=>{
      const el=$('nqf-fr-timer');if(!el)return;
      const s=Math.floor((Date.now()-start)/1000);
      const m=Math.floor(s/60);el.textContent=`${m}:${String(s%60).padStart(2,'0')} elapsed`;
      if($('nqf-fr-room'))setTimeout(tick,1000);
    };tick();
  },

  _switchTab(tab){
    FR._tab=tab;
    document.querySelectorAll('.nqf-fr-tab').forEach(b=>b.classList.remove('on'));
    document.getElementById(`nqf-fr-tab-${tab}`)?.classList.add('on');
    const container=$('nqf-fr-msgs');if(!container)return;
    if(tab==='chat'){FR._loadMsgs(FR._currentRoom);}
    else if(tab==='pred'){FR._loadPredictions(FR._currentRoom,container);}
    else if(tab==='archive'){FR._loadArchive(FR._currentRoom,container);}
  },

  async _loadPredictions(eventId,container){
    const sb=getSB();if(!sb)return;
    container.innerHTML=`<div class="nqf-fr-sys">Loading predictions…</div>`;
    const ev=FE.find(e=>e.id===eventId);
    const{data}=await sb.from('forum_predictions').select('*').eq('subforum',ev?.subforum||eventId).order('created_at',{ascending:false}).limit(50);
    if(!data||!data.length){container.innerHTML=`<div class="nqf-fr-sys">No predictions yet. Make yours!</div>`;return;}
    const bull=data.filter(p=>p.direction==='bull').length;const bear=data.length-bull;
    const pct=Math.round(bull/data.length*100);
    container.innerHTML=`
      <div style="padding:10px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07))">
        <div style="font-size:12px;font-weight:700;margin-bottom:6px">Community Sentiment</div>
        <div style="display:flex;border-radius:6px;overflow:hidden;height:20px;margin-bottom:4px">
          <div style="width:${pct}%;background:var(--accent,#00d4aa)"></div>
          <div style="flex:1;background:var(--red,#ff4d6d)"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span style="color:var(--accent,#00d4aa)">🟢 Bull ${pct}% (${bull})</span>
          <span style="color:var(--red,#ff4d6d)">🔴 Bear ${100-pct}% (${bear})</span>
        </div>
      </div>
      ${data.map(p=>`<div class="nqf-perf-row">
        <span class="nqf-perf-ticker">$${esc(p.ticker)}</span>
        <span class="nqf-perf-dir ${p.direction}">${p.direction==='bull'?'🟢 Bull':'🔴 Bear'}</span>
        <span class="nqf-perf-result ${p.resolved?(p.result==='win'?'win':'loss'):'open'}">${p.resolved?(p.result==='win'?'✓ Win':'✗ Loss'):'Open'}</span>
        <span style="font-size:11px;color:var(--text2)">${esc(p.user_name)}</span>
        <span class="nqf-perf-date">${timeAgo(p.created_at)}</span>
      </div>`).join('')}`;
  },

  async _loadArchive(eventId,container){
    const sb=getSB();if(!sb)return;
    container.innerHTML=`<div class="nqf-fr-sys">Loading archive…</div>`;
    const{data}=await sb.from('forum_posts').select('id,title,likes,comment_count,created_at').ilike('title',`%[Flash Room Archive]%`).order('created_at',{ascending:false}).limit(10);
    if(!data||!data.length){container.innerHTML=`<div class="nqf-fr-sys">No archived rooms yet. Archives appear after rooms close.</div>`;return;}
    container.innerHTML=data.map(p=>`<div class="nqf-news-item" style="padding:8px 12px" onclick="FR.close();NQForum.openPost(${p.id})">
      <div class="nqf-news-hl">${esc(p.title)}</div>
      <div class="nqf-news-src">♥ ${p.likes||0} · 💬 ${p.comment_count||0} · ${timeAgo(p.created_at)}</div>
    </div>`).join('');
  },

  /* Archive this flash room into a forum thread */
  async archive(eventId){
    const sb=getSB();const u=getUser();if(!sb||!u||u.role!=='mod'&&u.role!=='admin'){toast('Mods only','error');return;}
    const ev=FE.find(e=>e.id===eventId)||{label:eventId,subforum:'off-topic'};
    const{data}=await sb.from('forum_flash_messages').select('*').eq('room_id',eventId).order('created_at',{ascending:true}).limit(500);
    if(!data?.length){toast('No messages to archive','error');return;}
    const body=data.map(m=>`**${m.user_name}** (${timeAgo(m.created_at)}): ${m.body}`).join('\n\n');
    const{error}=await sb.from('forum_posts').insert({user_id:u.id,user_name:'Nexqual Bot',subforum:ev.subforum||'off-topic',title:`[Flash Room Archive] ${ev.label}`,body,tags:['flash-room','archive'],post_type:'news',likes:0,dislikes:0,comment_count:0,archive_votes:0,award_count:0,locked:true});
    if(!error)toast('📚 Room archived as forum thread','success');
    FR.close();
  },

  close(){
    document.querySelector('.nqf-flash-overlay')?.remove();
    if(FR._sub){try{getSB()?.removeChannel(FR._sub);}catch{}FR._sub=null;}
    FR._currentRoom=null;
  },
};
G.FR=FR;
// Override the flash room handler in NQForum
NQForum._flashRoom=function(id){FR.open(id);};

/* ═══════════════════════════════════════════════════════════
   ANTI-THESIS — forced contrarian pinned comment on DD posts
═══════════════════════════════════════════════════════════ */
const AT={
  /* Render the anti-thesis block into post detail if it's a DD post */
  render(post){
    if(post.post_type!=='dd')return'';
    const existing=post.anti_thesis;
    if(existing){
      return`<div class="nqf-antithesis">
        <div class="nqf-antithesis-head">
          <span class="nqf-antithesis-lbl">⚡ Anti-Thesis</span>
          <span style="font-size:11px;color:var(--text3)">Community-submitted contrarian view</span>
        </div>
        <div class="nqf-antithesis-body">${linkify(existing)}</div>
      </div>`;
    }
    // No anti-thesis yet — prompt community
    return`<div class="nqf-antithesis">
      <div class="nqf-antithesis-head">
        <span class="nqf-antithesis-lbl">⚡ Anti-Thesis Needed</span>
        <span style="font-size:11px;color:var(--text3)">Challenge this analysis with a technical counter-argument</span>
      </div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:8px">No contrarian view submitted yet. Be the analyst who steelmans the bear/bull case.</div>
      <button class="nqf-antithesis-submit" onclick="AT.submit(${post.id})">⚡ Submit Anti-Thesis</button>
    </div>`;
  },

  /* Open compose modal for anti-thesis */
  submit(postId){
    requireAuth(()=>{
      modal(`
        <div class="nqf-modal-title">⚡ Submit Anti-Thesis<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12.5px;color:var(--text2);line-height:1.6;margin-bottom:12px">Write a <strong>technically sound</strong> contrarian argument. Pure opinion or "it'll dump" doesn't qualify. Include data, comparable situations, or structural risks the author missed.</div>
        <label class="nqf-lbl">Your Counter-Argument</label>
        <textarea class="nqf-ta" id="nqf-at-body" placeholder="The bear case here is… Consider that… Historical precedent shows… The structural risk is…" style="min-height:140px" maxlength="2000"></textarea>
        <div style="font-size:11px;color:var(--text3);margin-bottom:11px">If accepted by the community (5+ upvotes), this will be pinned as the Anti-Thesis.</div>
        <div class="nqf-mfoot">
          <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
          <button style="padding:7px 14px;border-radius:8px;background:rgba(255,77,109,.15);border:1px solid rgba(255,77,109,.3);color:var(--red,#ff4d6d);font-size:12px;font-weight:700;cursor:pointer;font-family:'Sora',sans-serif" onclick="AT._doSubmit(${postId})">Submit Anti-Thesis</button>
        </div>`,{});
    });
  },

  async _doSubmit(postId){
    const body=($('nqf-at-body')?.value||'').trim();
    if(!body||body.length<50){toast('Anti-thesis must be at least 50 characters','error');return;}
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    // Submit as a special comment
    const{error}=await sb.from('forum_comments').insert({post_id:postId,user_id:u.id,user_name:u.name||u.email,body:`[ANTI-THESIS]\n\n${body}`,parent_id:null,likes:0,score:0,is_anti_thesis:true});
    if(error){toast('Error: '+error.message,'error');return;}
    document.querySelector('.nqf-modal-bd')?.remove();
    toast('⚡ Anti-thesis submitted! Community will vote to pin it.','success');
  },
};
G.AT=AT;

/* Patch viewPost to inject anti-thesis block after DD sections */
const _origViewPost=G.NQForum.openPost;
G.NQForum.openPost=function(id){
  _origViewPost.call(this,id);
  // After render, inject anti-thesis if DD
  setTimeout(async()=>{
    const post=G.NQForum._lastPost;
    if(!post||post.post_type!=='dd')return;
    const detailBody=$('nqf-post-body');if(!detailBody)return;
    const atBlock=document.createElement('div');atBlock.innerHTML=AT.render(post);
    detailBody.parentNode.insertBefore(atBlock,detailBody);
  },500);
};

/* ═══════════════════════════════════════════════════════════
   PERFORMANCE TRACKER
   Shows each user's prediction history and success rate.
═══════════════════════════════════════════════════════════ */
const PERF={
  async openModal(username){
    const sb=getSB();if(!sb)return;
    const m=modal(`<div class="nqf-modal-title">📊 ${esc(username)}'s Track Record<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div>`,{});
    const card=m.querySelector('.nqf-modal-card');
    const{data}=await sb.from('forum_predictions').select('*').eq('user_name',username).order('created_at',{ascending:false}).limit(50);
    const preds=data||[];
    const resolved=preds.filter(p=>p.resolved);const wins=resolved.filter(p=>p.result==='win').length;
    const rate=resolved.length?Math.round(wins/resolved.length*100):null;
    card.innerHTML=`
      <div class="nqf-modal-title">📊 ${esc(username)}'s Track Record<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin-bottom:14px">
        <div class="nqf-ps"><div class="nqf-ps-num" style="color:var(--accent)">${rate!==null?rate+'%':'—'}</div><div class="nqf-ps-lbl">Win Rate</div></div>
        <div class="nqf-ps"><div class="nqf-ps-num">${resolved.length}</div><div class="nqf-ps-lbl">Resolved</div></div>
        <div class="nqf-ps"><div class="nqf-ps-num" style="color:var(--accent)">${wins}</div><div class="nqf-ps-lbl">Wins</div></div>
        <div class="nqf-ps"><div class="nqf-ps-num" style="color:var(--red,#ff4d6d)">${resolved.length-wins}</div><div class="nqf-ps-lbl">Losses</div></div>
      </div>
      ${!preds.length?`<div class="nqf-empty"><div class="nqf-empty-ico">📊</div><div class="nqf-empty-t">No predictions yet</div></div>`:
        preds.map(p=>`<div class="nqf-perf-row">
          <span class="nqf-perf-ticker">$${esc(p.ticker)}</span>
          <span class="nqf-perf-dir ${p.direction}">${p.direction==='bull'?'🟢 Bull':'🔴 Bear'}</span>
          ${p.price_at_prediction?`<span style="font-size:10.5px;color:var(--text3);font-family:'JetBrains Mono',monospace">@ $${parseFloat(p.price_at_prediction).toFixed(2)}</span>`:''}
          <span class="nqf-perf-result ${p.resolved?(p.result==='win'?'win':'loss'):'open'}">${p.resolved?(p.result==='win'?'✓ Win':'✗ Loss'):'⏳ Open'}</span>
          <span class="nqf-perf-date">${timeAgo(p.created_at)}</span>
        </div>`).join('')}`;
  },
};
G.PERF=PERF;

/* Patch _openProfile to show Track Record button */
const _origOpenProfile=G.NQForum._openProfile;
G.NQForum._openProfile=function(username){
  _origOpenProfile.call(this,username);
  setTimeout(()=>{
    const card=document.querySelector('.nqf-modal-card');if(!card)return;
    const btn=document.createElement('button');
    btn.className='nqf-ghost';btn.style.cssText='width:100%;margin-top:8px';
    btn.textContent='📊 View Track Record';
    btn.onclick=()=>PERF.openModal(username);
    card.appendChild(btn);
  },300);
};

/* ═══════════════════════════════════════════════════════════
   ZEN MODE — global toggle (also applies to forum comments)
═══════════════════════════════════════════════════════════ */
NQForum._zenMode=function(){
  TR._zen=!TR._zen;localStorage.setItem('nqf_zen',JSON.stringify(TR._zen));
  // Apply to existing comment items
  document.querySelectorAll('.nqf-ci').forEach(ci=>{
    const scoreEl=ci.querySelector('.nqf-vscore');
    const score=parseInt(scoreEl?.textContent||'0');
    const body=ci.querySelector('.nqf-ci-body')?.textContent||'';
    const hide=TR._zen&&(score<-1||body.length<8||TR._emojiRe.test(body));
    ci.style.display=hide?'none':'';
  });
  toast(TR._zen?'🧘 Zen Mode ON — low-quality comments hidden':'Zen Mode off','info');
};

/* Zen Mode is now built directly inside sidebar() above */

/* ═══════════════════════════════════════════════════════════
   MOBILE TICKER ROOM — floating chat button on mobile
   On mobile the right panel is hidden. Show a floating
   button that opens the room as a bottom sheet.
═══════════════════════════════════════════════════════════ */
function injectMobileChatBtn(subId){
  const info=SM[subId];if(!info?.ticker)return;
  document.getElementById('nqf-mobile-chat-btn')?.remove();
  const btn=document.createElement('button');btn.id='nqf-mobile-chat-btn';
  btn.innerHTML=`💬 ${info.ticker} Chat`;
  btn.style.cssText=`display:none;position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:249;background:var(--bg2,#0d1117);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:99px;padding:8px 18px;font-size:12.5px;font-weight:700;color:var(--accent,#00d4aa);cursor:pointer;font-family:'Sora',sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.4);white-space:nowrap;`;
  btn.onclick=()=>TR._openMobileSheet(subId);
  document.body.appendChild(btn);
  // Only show on mobile
  if(window.innerWidth<=800)btn.style.display='block';
  window.addEventListener('resize',()=>{btn.style.display=window.innerWidth<=800?'block':'none';},{once:false});
}

/* Mobile bottom sheet for Ticker Room */
TR._openMobileSheet=function(subId){
  document.getElementById('nqf-mobile-sheet')?.remove();
  const info=SM[subId]||{};
  const sheet=document.createElement('div');sheet.id='nqf-mobile-sheet';
  sheet.style.cssText=`position:fixed;inset:0;z-index:698;background:rgba(0,0,0,.7);`;
  sheet.innerHTML=`<div style="position:absolute;bottom:0;left:0;right:0;background:var(--bg,#060910);border-radius:16px 16px 0 0;height:70vh;display:flex;flex-direction:column;border:1px solid var(--border2,rgba(255,255,255,.13));">
    <div style="padding:10px 14px;display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));flex-shrink:0">
      <div class="nqf-tr-live"></div>
      <div style="font-size:13px;font-weight:700;flex:1">${info.icon||'💬'} ${info.label||subId} Chat</div>
      <button style="background:none;border:none;font-size:18px;color:var(--text2);cursor:pointer" onclick="document.getElementById('nqf-mobile-sheet').remove()">✕</button>
    </div>
    <div class="nqf-tr-msgs" id="nqf-mobile-msgs" style="flex:1;overflow-y:auto;padding:8px 12px"></div>
    <div style="padding:8px 10px;border-top:1px solid var(--border,rgba(255,255,255,.07));flex-shrink:0">
      <div class="nqf-tr-input-wrap">
        <textarea class="nqf-tr-input" id="nqf-mobile-inp" placeholder="Message…" maxlength="500" rows="1" onkeydown="TR._mobileKeydown(event,'${subId}')"></textarea>
        <button class="nqf-tr-send" onclick="TR._mobileSend('${subId}')">➤</button>
      </div>
    </div>
  </div>`;
  sheet.onclick=e=>{if(e.target===sheet)sheet.remove();};
  document.body.appendChild(sheet);
  // Load messages into mobile sheet
  TR._loadIntoContainer(subId,'nqf-mobile-msgs');
};

TR._loadIntoContainer=async function(subId,containerId){
  const sb=getSB();if(!sb)return;
  const{data}=await sb.from('forum_chat_messages').select('*').eq('room_id','ticker:'+subId).order('created_at',{ascending:false}).limit(60);
  const msgs=(data||[]).reverse();
  const c=document.getElementById(containerId);if(!c)return;
  c.innerHTML=msgs.length?msgs.map(m=>TR._renderMsg(m)).join(''):`<div class="nqf-tr-sys">No messages yet</div>`;
  c.scrollTop=c.scrollHeight;
};

TR._mobileSend=async function(subId){
  const inp=document.getElementById('nqf-mobile-inp');
  const body=(inp?.value||'').trim();if(!body)return;
  const now=Date.now();if(now-(TR._last[subId]||0)<2000){toast('Slow down','error');return;}TR._last[subId]=now;
  const sb=getSB();const u=getUser();if(!sb||!u){toast('Sign in','error');return;}
  if(inp)inp.value='';inp.style.height='auto';
  const repR=await sb.from('profiles').select('reputation').eq('id',u.id).single();
  const rep=repR.data?.reputation||0;
  if(rep<TR._minRep){toast(`Need ${TR._minRep} rep`,'error');return;}
  await sb.from('forum_chat_messages').insert({room_id:'ticker:'+subId,user_id:u.id,user_name:u.name||u.email,body:body.replace(/<[^>]*>/g,'').slice(0,500),author_rep:rep,is_mod:u.role==='mod'||u.role==='admin'});
  // Reload mobile messages
  TR._loadIntoContainer(subId,'nqf-mobile-msgs');
};

TR._mobileKeydown=function(e,subId){
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();TR._mobileSend(subId);}
  const el=e.target;el.style.height='auto';el.style.height=Math.min(el.scrollHeight,70)+'px';
};

/* Patch viewSub to inject mobile chat button */
const _origViewSub=G.NQForum.openSub;
G.NQForum.openSub=function(subId){
  _origViewSub.call(this,subId);
  setTimeout(()=>injectMobileChatBtn(subId),300);
};

/* ═══════════════════════════════════════════════════════════
   MOD QUEUE — reports dashboard for moderators
═══════════════════════════════════════════════════════════ */
NQForum._modQueue=async function(){
  if(!isMod()){toast('Mod access required','error');return;}
  injectStyles();_mount();
  const root=$('nqf-root');if(!root)return;
  root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar()}</aside><main id="nqf-main">
    <div class="nqf-bc"><span onclick="NQForum.open()">Forum</span><span class="sep">›</span><span style="color:var(--red,#ff4d6d)">🔧 Mod Queue</span></div>
    <div class="nqf-topbar"><div class="nqf-topbar-title">🔧 Mod Queue</div></div>
    <div id="nqf-mod-queue-list"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
  </main></div>`;

  const sb=getSB();if(!sb)return;
  const{data}=await sb.from('forum_reports')
    .select('*,forum_posts(id,title,user_name),forum_comments(id,body,user_name)')
    .eq('resolved',false).order('created_at',{ascending:false}).limit(50);
  const reports=data||[];
  const list=$('nqf-mod-queue-list');if(!list)return;
  if(!reports.length){list.innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">✅</div><div class="nqf-empty-t">Queue empty</div></div>`;return;}
  list.innerHTML=reports.map(r=>{
    const isPost=!!r.post_id;
    const target=isPost?r.forum_posts:r.forum_comments;
    return`<div class="nqf-detail-card" style="margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
        <span class="nqf-badge" style="background:rgba(255,77,109,.12);color:var(--red,#ff4d6d);border:1px solid rgba(255,77,109,.3)">🚩 ${isPost?'Post':'Comment'}</span>
        <span style="font-size:12px;font-weight:700">${esc(target?.user_name||'Unknown')}</span>
        <span style="font-size:11px;color:var(--text3)">${timeAgo(r.created_at)}</span>
        <span style="font-size:12px;color:var(--text2);margin-left:auto">Reason: ${esc(r.reason||'No reason')}</span>
      </div>
      <div style="font-size:13px;color:var(--text2);background:var(--bg3,#131920);border-radius:7px;padding:9px 12px;margin-bottom:10px;line-height:1.6">${esc((isPost?target?.title:target?.body)||'').slice(0,300)}</div>
      <div style="display:flex;gap:7px;flex-wrap:wrap">
        ${isPost?`<button class="nqf-ghost" onclick="NQForum.openPost(${r.post_id})">View Post</button>
          <button class="nqf-mod-btn" onclick="NQForum._mod('remove',${r.post_id});NQForum._resolveReport(${r.id})" style="color:var(--red,#ff4d6d)">Remove Post</button>
          <button class="nqf-mod-btn" onclick="NQForum._mod('lock',${r.post_id},true);NQForum._resolveReport(${r.id})">Lock Post</button>`
        :`<button class="nqf-mod-btn" onclick="NQForum._delReportedComment(${r.comment_id},${r.id})" style="color:var(--red,#ff4d6d)">Delete Comment</button>`}
        <button class="nqf-ghost" onclick="NQForum._resolveReport(${r.id})" style="color:var(--accent)">✓ Dismiss</button>
      </div>
    </div>`;
  }).join('');
};

NQForum._resolveReport=async function(reportId){
  const sb=getSB();if(!sb)return;
  await sb.from('forum_reports').update({resolved:true}).eq('id',reportId);
  toast('✓ Report dismissed','success');
  NQForum._modQueue();
};

NQForum._delReportedComment=async function(commentId,reportId){
  const sb=getSB();if(!sb)return;
  await sb.from('forum_comments').delete().eq('id',commentId);
  await sb.from('forum_reports').update({resolved:true}).eq('id',reportId);
  toast('Comment removed','success');
  NQForum._modQueue();
};

/* Mod Queue is now built directly inside sidebar() above */

/* ═══════════════════════════════════════════════════════════
   SUBFORUM WIKI — simple markdown wiki per subforum
═══════════════════════════════════════════════════════════ */
NQForum._wiki=async function(subId){
  injectStyles();_mount();
  const info=SM[subId]||{label:subId,icon:'📄'};
  const root=$('nqf-root');if(!root)return;
  root.innerHTML=`<div class="nqf-wrap two"><aside class="nqf-ls">${sidebar(subId)}</aside><main id="nqf-main">
    <div class="nqf-bc">
      <span onclick="NQForum.open()">Forum</span><span class="sep">›</span>
      <span onclick="NQForum.openSub('${subId}')">${info.icon} ${info.label}</span><span class="sep">›</span>
      <span style="color:var(--text)">Wiki</span>
    </div>
    <div class="nqf-topbar">
      <div class="nqf-topbar-title">📖 ${info.label} Wiki</div>
      ${isMod()?`<button class="nqf-ghost" onclick="NQForum._editWiki('${subId}')">✏️ Edit</button>`:''}
    </div>
    <div class="nqf-detail-card" id="nqf-wiki-content"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
  </main></div>`;

  const sb=getSB();if(!sb)return;
  const{data}=await sb.from('forum_wikis').select('content,updated_at,updated_by').eq('subforum',subId).single();
  const wc=$('nqf-wiki-content');if(!wc)return;
  if(!data){
    wc.innerHTML=`<div style="color:var(--text2);font-size:13px;line-height:1.7">
      <p>No wiki for <strong>${esc(info.label)}</strong> yet.</p>
      ${isMod()?`<button class="nqf-ghost" onclick="NQForum._editWiki('${subId}')" style="margin-top:8px">✏️ Create Wiki</button>`:'<p>Moderators can create this page.</p>'}
    </div>`;return;
  }
  wc.innerHTML=`
    <div style="font-size:13px;color:var(--text2);line-height:1.9">${linkify(data.content)}</div>
    <div style="font-size:11px;color:var(--text3);margin-top:16px;padding-top:12px;border-top:1px solid var(--border,rgba(255,255,255,.07))">Last updated by ${esc(data.updated_by)} · ${timeAgo(data.updated_at)}</div>`;
};

NQForum._editWiki=function(subId){
  if(!isMod()){toast('Mod only','error');return;}
  const info=SM[subId]||{label:subId};
  modal(`
    <div class="nqf-modal-title">✏️ Edit ${esc(info.label)} Wiki<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
    <div style="font-size:11.5px;color:var(--text3);margin-bottom:10px">Supports **bold**, *italic*, \`code\`, >quote, $TICKER, @mention</div>
    <textarea class="nqf-ta" id="nqf-wiki-inp" style="min-height:300px" placeholder="Write wiki content here…"></textarea>
    <div class="nqf-mfoot">
      <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
      <button class="nqf-nbtn" onclick="NQForum._saveWiki('${subId}')">Save Wiki</button>
    </div>`,{wide:true});
  // Load existing
  const sb=getSB();if(!sb)return;
  sb.from('forum_wikis').select('content').eq('subforum',subId).single().then(({data})=>{
    const inp=$('nqf-wiki-inp');if(inp&&data?.content)inp.value=data.content;
  });
};

NQForum._saveWiki=async function(subId){
  const content=($('nqf-wiki-inp')?.value||'').trim();if(!content)return;
  const sb=getSB();const u=getUser();if(!sb||!u)return;
  await sb.from('forum_wikis').upsert({subforum:subId,content,updated_by:u.name||u.email,updated_at:new Date().toISOString()},{onConflict:'subforum'});
  document.querySelector('.nqf-modal-bd')?.remove();
  toast('📖 Wiki saved','success');
  NQForum._wiki(subId);
};

/* Add wiki link to sidebar under each subforum (injected via rightPanel sub description) */

/* ═══════════════════════════════════════════════════════════
   REAL-TIME NEWS REFRESH — refresh every 5 minutes
═══════════════════════════════════════════════════════════ */
let _newsInterval=null;
function startNewsRefresh(ticker,containerId){
  if(_newsInterval)clearInterval(_newsInterval);
  const doFetch=async()=>{
    const arts=await fetchNews(ticker?(ticker+' stock news'):'markets finance');
    const nl=document.getElementById(containerId);if(!nl)return clearInterval(_newsInterval);
    if(!arts.length)return;
    nl.innerHTML=arts.slice(0,8).map(a=>`<div class="nqf-news-item" onclick="window.open('${esc(a.url||a.link||'#')}','_blank')">
      <div class="nqf-news-hl">${esc(a.title||a.headline||'')}</div>
      <div class="nqf-news-src">${esc(a.source?.name||a.source||'')} · ${timeAgo(a.publishedAt||a.published)}</div>
    </div>`).join('');
  };
  doFetch();
  _newsInterval=setInterval(doFetch,5*60*1000);
}

/* News refresh is now built directly inside rightPanel() above */

/* ═══════════════════════════════════════════════════════════
   TRADINGVIEW LIVE WIDGET — real TV widget, not iframe embed
═══════════════════════════════════════════════════════════ */
function injectTVWidget(ticker,containerId){
  const container=document.getElementById(containerId);if(!container)return;
  container.innerHTML='';
  const script=document.createElement('script');
  script.src='https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js';
  script.async=true;
  script.innerHTML=JSON.stringify({
    symbol:ticker,width:'100%',height:220,locale:'en',
    dateRange:'1D',colorTheme:'dark',isTransparent:true,
    autosize:true,largeChartUrl:'',noTimeScale:false,
  });
  const wrap=document.createElement('div');wrap.className='tradingview-widget-container';
  const inner=document.createElement('div');inner.className='tradingview-widget-container__widget';
  wrap.appendChild(inner);wrap.appendChild(script);
  container.appendChild(wrap);
}

/* TV widget is already injected via nqf-tv-strip in viewSub */

/* ═══════════════════════════════════════════════════════════
   PREDICTION RESOLUTION — worker/cron resolves open predictions
   This runs client-side on page load if user is mod.
   Production: move to a Cloudflare Worker cron.
═══════════════════════════════════════════════════════════ */
async function resolveOpenPredictions(){
  if(!isMod())return;
  const sb=getSB();if(!sb)return;
  const{data:openPreds}=await sb.from('forum_predictions')
    .select('*').eq('resolved',false)
    .lt('created_at',new Date(Date.now()-7*24*60*60*1000).toISOString()) // older than 7 days
    .limit(20);
  if(!openPreds?.length)return;

  for(const pred of openPreds){
    const price=await fetchPrice(pred.ticker);if(!price?.price)continue;
    const entry=parseFloat(pred.price_at_prediction)||price.price;
    const current=price.price;
    const change=(current-entry)/entry;
    let result;
    if(pred.direction==='bull')result=change>0.02?'win':change<-0.02?'loss':null;
    else result=change<-0.02?'win':change>0.02?'loss':null;
    if(result===null)continue; // not resolved yet (<2% move)
    await sb.from('forum_predictions').update({
      resolved:true,result,price_at_resolution:current,resolved_at:new Date().toISOString()
    }).eq('id',pred.id);
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(resolveOpenPredictions,5000));
else setTimeout(resolveOpenPredictions,5000);

/* ═══════════════════════════════════════════════════════════
   SQL ADDITIONS NOTE
   Run these in Supabase SQL Editor (already in forum_setup_v3.sql):
   - forum_chat_messages (ticker rooms + flash rooms)
   - forum_predictions (performance tracking)
   - forum_wikis (subforum wiki pages)
   - forum_reports updated with resolve workflow
   CREATE TABLE forum_wikis (
     subforum text primary key,
     content text,
     updated_by text,
     updated_at timestamptz default now()
   );
═══════════════════════════════════════════════════════════ */

})(window);


