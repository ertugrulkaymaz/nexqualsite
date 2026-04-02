/* ============================================================
   NEXQUAL FORUM EXTENSIONS — forum_extensions.js v1.0
   Load AFTER forum.js. Adds all missing features.

   <script src="forum.js"></script>
   <script src="forum_extensions.js"></script>
============================================================ */
;(function(G){'use strict';

const NQF=G.NQForum;
function $(id){return document.getElementById(id);}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');}
function getSB(){return G.sb||null;}
function getUser(){return(G.S&&G.S.user)?G.S.user:null;}
function isMod(){const u=getUser();return u&&(u.role==='mod'||u.role==='admin');}
function toast(msg,type='info'){if(typeof G.toast==='function'){G.toast(msg,type);return;}const t=document.createElement('div');t.style.cssText=`position:fixed;bottom:24px;right:24px;z-index:9999;background:${type==='success'?'#00d4aa':type==='error'?'#ff4d6d':'#1a2230'};color:${type==='success'?'#060910':'#e8edf2'};padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;box-shadow:0 4px 24px rgba(0,0,0,.5);font-family:'Sora',sans-serif;`;t.textContent=msg;document.body.appendChild(t);setTimeout(()=>{t.style.opacity='0';setTimeout(()=>t.remove(),300);},3000);}
function modal(html,opts={}){const bd=document.createElement('div');bd.className='nqf-modal-bd';bd.onclick=e=>{if(e.target===bd){bd.remove();opts.onClose&&opts.onClose();}};bd.innerHTML=`<div class="nqf-modal-card${opts.wide?' wide':''}" onclick="event.stopPropagation()">${html}</div>`;document.body.appendChild(bd);return bd;}
function requireAuth(cb){const u=getUser();if(u){cb(u);return;}if(typeof G.openModal==='function'){G.openModal('login');return;}toast('Sign in','error');}
function timeAgo(d){if(!d)return'just now';const s=Math.floor((Date.now()-new Date(d))/1000);if(s<60)return`${s}s ago`;const m=Math.floor(s/60);if(m<60)return`${m}m ago`;const hr=Math.floor(m/60);if(hr<24)return`${hr}h ago`;const dy=Math.floor(hr/24);if(dy<30)return`${dy}d ago`;return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
function avatarColor(n){const c=['#00d4aa','#0088ff','#ff6b35','#a78bfa','#ffd166','#ff4d6d','#06d6a0','#118ab2'];let h=0;for(let i=0;i<(n||'').length;i++)h=(h*31+n.charCodeAt(i))&0xffffffff;return c[Math.abs(h)%c.length];}
function ini(n){return(n||'U').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);}
function fmtNum(n){if(!n&&n!==0)return'0';if(Math.abs(n)>=1e6)return(n/1e6).toFixed(1)+'M';if(Math.abs(n)>=1e3)return(n/1e3).toFixed(1)+'K';return String(n);}

/* ─── INJECT STYLES ────────────────────────────────────── */
function injectExtStyles(){
  if($('nqf-ext-styles'))return;
  const s=document.createElement('style');s.id='nqf-ext-styles';
  s.textContent=`
/* Rich Text Editor */
.nqf-editor-wrap{position:relative;margin-bottom:12px;}
.nqf-editor-tabs{display:flex;gap:0;border-bottom:1px solid var(--border2,rgba(255,255,255,.13));}
.nqf-etab{padding:5px 14px;font-size:12px;font-weight:600;cursor:pointer;border:none;background:transparent;color:var(--text2,#8b96a3);font-family:'Sora',sans-serif;transition:all .15s;border-bottom:2px solid transparent;margin-bottom:-1px;}
.nqf-etab.on{color:var(--accent,#00d4aa);border-bottom-color:var(--accent,#00d4aa);}
.nqf-editor-toolbar{display:flex;align-items:center;gap:2px;padding:6px 8px;background:var(--bg3,#131920);border:1px solid var(--border2,rgba(255,255,255,.13));border-bottom:none;border-radius:8px 8px 0 0;flex-wrap:wrap;}
.nqf-editor-wrap textarea{border-radius:0 0 8px 8px!important;margin-bottom:0!important;}
.nqf-tb{background:none;border:1px solid transparent;border-radius:5px;padding:3px 8px;font-size:12px;color:var(--text2,#8b96a3);cursor:pointer;font-family:'Sora',sans-serif;transition:all .12s;line-height:1.4;}
.nqf-tb:hover{background:var(--bg2,#0d1117);color:var(--text,#e8edf2);border-color:var(--border2,rgba(255,255,255,.13));}
.nqf-tb-sep{width:1px;height:16px;background:var(--border2,rgba(255,255,255,.13));margin:0 4px;flex-shrink:0;}
.nqf-preview-box{background:var(--bg3,#131920);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:0 0 8px 8px;padding:12px 14px;font-size:13px;color:var(--text2,#8b96a3);line-height:1.85;min-height:100px;}
/* Code blocks */
.nqf-code-block{background:var(--bg4,#1a2230);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:'JetBrains Mono',monospace;font-size:12.5px;overflow-x:auto;border:1px solid var(--border,rgba(255,255,255,.07));white-space:pre;display:block;}
.nqf-code-block .kw{color:#c792ea;} .nqf-code-block .str{color:#c3e88d;} .nqf-code-block .num{color:#f78c6c;} .nqf-code-block .cmt{color:#546e7a;font-style:italic;}
/* Spoiler */
.nqf-spoiler{background:var(--text3,#4a5568);color:var(--text3,#4a5568);border-radius:3px;cursor:pointer;padding:0 3px;user-select:none;transition:all .25s;}
.nqf-spoiler.open{background:rgba(255,209,102,.15);color:var(--text,#e8edf2);}
/* Search */
.nqf-search-page{max-width:1160px;margin:0 auto;padding:20px 14px 80px;}
.nqf-search-filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;padding:12px 14px;background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;}
.nqf-sf-group{display:flex;flex-direction:column;gap:4px;flex:1;min-width:140px;}
.nqf-sf-label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--text3,#4a5568);}
.nqf-sf-inp{background:var(--bg3,#131920);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:7px;padding:6px 10px;font-size:12.5px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;}
.nqf-sf-inp:focus{border-color:var(--accent,#00d4aa);}
/* Collections */
.nqf-collection-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));cursor:pointer;transition:background .12s;}
.nqf-collection-item:hover{background:var(--bg3,#131920);}
.nqf-collection-icon{font-size:20px;width:36px;height:36px;border-radius:8px;background:var(--bg3,#131920);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.nqf-collection-name{font-size:13px;font-weight:600;}
.nqf-collection-count{font-size:11px;color:var(--text3,#4a5568);}
/* User flair */
.nqf-user-flair{font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(0,136,255,.12);color:#0088ff;border:1px solid rgba(0,136,255,.25);flex-shrink:0;}
/* Typing indicator */
.nqf-typing-indicator{font-size:11px;color:var(--text3,#4a5568);padding:4px 10px;font-style:italic;min-height:20px;}
.nqf-typing-dots{display:inline-flex;gap:3px;align-items:center;}
.nqf-typing-dots span{width:4px;height:4px;border-radius:50%;background:var(--text3,#4a5568);animation:nqf-bounce .9s ease-in-out infinite;}
.nqf-typing-dots span:nth-child(2){animation-delay:.15s;}
.nqf-typing-dots span:nth-child(3){animation-delay:.3s;}
@keyframes nqf-bounce{0%,80%,100%{transform:translateY(0);}40%{transform:translateY(-5px);}}
/* Emoji reactions */
.nqf-reactions{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:5px;}
.nqf-reaction{display:flex;align-items:center;gap:3px;padding:2px 7px;border-radius:99px;border:1px solid var(--border,rgba(255,255,255,.07));background:var(--bg3,#131920);cursor:pointer;font-size:12px;transition:all .15s;user-select:none;}
.nqf-reaction:hover{border-color:var(--accent,#00d4aa);}
.nqf-reaction.mine{border-color:var(--accent,#00d4aa);background:rgba(0,212,170,.08);}
.nqf-reaction-count{font-size:11px;color:var(--text2,#8b96a3);font-family:'JetBrains Mono',monospace;}
.nqf-add-reaction{padding:2px 7px;border-radius:99px;border:1px solid var(--border,rgba(255,255,255,.07));background:transparent;cursor:pointer;font-size:13px;color:var(--text3,#4a5568);transition:all .15s;}
.nqf-add-reaction:hover{border-color:var(--accent,#00d4aa);color:var(--accent,#00d4aa);}
/* Emoji picker */
.nqf-emoji-picker{position:absolute;z-index:400;background:var(--bg,#060910);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:10px;padding:8px;box-shadow:0 8px 32px rgba(0,0,0,.5);display:grid;grid-template-columns:repeat(8,1fr);gap:3px;width:220px;}
.nqf-ep-btn{font-size:16px;background:none;border:none;cursor:pointer;padding:4px;border-radius:5px;transition:background .1s;}
.nqf-ep-btn:hover{background:var(--bg3,#131920);}
/* Analytics */
.nqf-stat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:16px;}
.nqf-stat-box{background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;padding:14px;text-align:center;}
.nqf-stat-num{font-size:24px;font-weight:700;font-family:'JetBrains Mono',monospace;margin-bottom:3px;}
.nqf-stat-lbl{font-size:11px;color:var(--text3,#4a5568);font-weight:600;}
.nqf-stat-chg{font-size:11px;margin-top:3px;font-weight:600;}
.nqf-stat-chg.up{color:var(--green,#00d4aa);}.nqf-stat-chg.dn{color:var(--red,#ff4d6d);}
/* Leaderboard */
.nqf-lb-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));transition:background .12s;cursor:pointer;}
.nqf-lb-row:hover{background:var(--bg3,#131920);}
.nqf-lb-rank{font-size:13px;font-weight:700;min-width:26px;text-align:center;font-family:'JetBrains Mono',monospace;}
.nqf-lb-rank.gold{color:var(--yellow,#ffd166);}
.nqf-lb-rank.silver{color:#8b96a3;}
.nqf-lb-rank.bronze{color:#cd7f32;}
.nqf-lb-name{flex:1;font-size:13px;font-weight:600;}
.nqf-lb-val{font-size:13px;font-weight:700;font-family:'JetBrains Mono',monospace;color:var(--accent,#00d4aa);}
/* Post series */
.nqf-series-bar{background:rgba(0,136,255,.06);border:1px solid rgba(0,136,255,.2);border-radius:8px;padding:10px 14px;margin-bottom:12px;}
.nqf-series-label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#0088ff;margin-bottom:6px;}
.nqf-series-items{display:flex;gap:6px;flex-wrap:wrap;}
.nqf-series-item{font-size:11.5px;padding:3px 9px;border-radius:99px;border:1px solid rgba(0,136,255,.25);color:#0088ff;background:rgba(0,136,255,.08);cursor:pointer;transition:all .15s;}
.nqf-series-item:hover{background:rgba(0,136,255,.15);}
.nqf-series-item.current{background:rgba(0,136,255,.2);font-weight:700;}
/* Related posts */
.nqf-related{margin-top:12px;}
.nqf-related-title{font-size:12px;font-weight:700;color:var(--text3,#4a5568);text-transform:uppercase;letter-spacing:.6px;margin-bottom:8px;}
.nqf-related-item{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.07));cursor:pointer;}
.nqf-related-item:hover .nqf-related-ttl{color:var(--accent,#00d4aa);}
.nqf-related-ttl{font-size:12.5px;font-weight:600;color:var(--text,#e8edf2);transition:color .12s;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.nqf-related-meta{font-size:11px;color:var(--text3,#4a5568);flex-shrink:0;}
/* Trending sidebar */
.nqf-trending-item{display:flex;align-items:center;gap:8px;padding:7px 12px;cursor:pointer;transition:background .12s;}
.nqf-trending-item:hover{background:var(--bg3,#131920);}
.nqf-trending-num{font-size:11px;font-weight:700;color:var(--text3,#4a5568);min-width:16px;font-family:'JetBrains Mono',monospace;}
.nqf-trending-label{font-size:12.5px;color:var(--text2,#8b96a3);flex:1;}
.nqf-trending-count{font-size:10.5px;color:var(--text3,#4a5568);}
/* OC Challenge */
.nqf-oc-challenge{background:rgba(6,214,160,.06);border:1px solid rgba(6,214,160,.2);border-radius:10px;padding:14px;margin-bottom:12px;}
.nqf-oc-ch-title{font-size:13px;font-weight:700;color:var(--accent,#00d4aa);margin-bottom:6px;}
.nqf-oc-ch-desc{font-size:12.5px;color:var(--text2,#8b96a3);line-height:1.6;margin-bottom:10px;}
/* Post edit history */
.nqf-edit-hist-item{padding:8px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));}
.nqf-edit-hist-time{font-size:11px;color:var(--text3,#4a5568);margin-bottom:4px;}
.nqf-edit-hist-body{font-size:12.5px;color:var(--text2,#8b96a3);line-height:1.6;}
/* Chat message actions */
.nqf-msg-actions{display:none;position:absolute;right:4px;top:4px;background:var(--bg2,#0d1117);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:6px;padding:2px 4px;gap:3px;}
.nqf-tr-msg:hover .nqf-msg-actions{display:flex;}
.nqf-msg-act-btn{background:none;border:none;font-size:12px;cursor:pointer;padding:2px 5px;border-radius:4px;color:var(--text3,#4a5568);transition:color .12s;}
.nqf-msg-act-btn:hover{color:var(--text,#e8edf2);}
/* Subforum stats */
.nqf-sub-stats{display:flex;gap:10px;flex-wrap:wrap;padding:10px 14px;background:var(--bg3,#131920);border-radius:8px;margin-bottom:10px;}
.nqf-sub-stat{display:flex;flex-direction:column;align-items:center;gap:1px;}
.nqf-sub-stat-num{font-size:14px;font-weight:700;font-family:'JetBrains Mono',monospace;}
.nqf-sub-stat-lbl{font-size:10px;color:var(--text3,#4a5568);}
/* Scheduled post indicator */
.nqf-scheduled-badge{font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(255,209,102,.12);color:var(--yellow,#ffd166);border:1px solid rgba(255,209,102,.3);}
/* Collection save button */
.nqf-save-to-col{position:relative;}
.nqf-col-dropdown{position:absolute;top:100%;right:0;z-index:300;background:var(--bg,#060910);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:9px;padding:6px;min-width:180px;box-shadow:0 8px 32px rgba(0,0,0,.5);display:none;}
.nqf-col-dropdown.open{display:block;}
.nqf-col-opt{padding:7px 10px;border-radius:6px;cursor:pointer;font-size:12.5px;color:var(--text2,#8b96a3);transition:all .12s;display:flex;align-items:center;gap:7px;}
.nqf-col-opt:hover{background:var(--bg3,#131920);color:var(--text,#e8edf2);}
/* Mention autocomplete */
.nqf-mention-ac{position:absolute;z-index:400;background:var(--bg,#060910);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:9px;padding:5px;min-width:200px;box-shadow:0 8px 32px rgba(0,0,0,.5);}
.nqf-mention-ac-item{padding:6px 10px;border-radius:6px;cursor:pointer;font-size:12.5px;color:var(--text2,#8b96a3);display:flex;align-items:center;gap:7px;transition:all .12s;}
.nqf-mention-ac-item:hover,.nqf-mention-ac-item.selected{background:var(--bg3,#131920);color:var(--text,#e8edf2);}
/* Post view chart */
.nqf-view-chart{height:60px;display:flex;align-items:flex-end;gap:2px;padding:6px 0;}
.nqf-view-bar{flex:1;background:var(--accent,#00d4aa);border-radius:2px 2px 0 0;opacity:.7;min-height:2px;transition:opacity .15s;}
.nqf-view-bar:hover{opacity:1;}
/* Hotkeys hint */
.nqf-hotkey-hint{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:800;background:var(--bg,#060910);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:10px;padding:10px 18px;font-size:12.5px;color:var(--text2,#8b96a3);box-shadow:0 8px 32px rgba(0,0,0,.5);pointer-events:none;animation:nqf-fade-in .2s ease;}
@keyframes nqf-fade-in{from{opacity:0;transform:translateX(-50%) translateY(8px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}
/* Chat search */
.nqf-chat-search{padding:6px 10px;background:var(--bg3,#131920);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:7px;font-size:12px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;outline:none;width:100%;margin-bottom:6px;}
.nqf-chat-search:focus{border-color:var(--accent,#00d4aa);}
/* Trending topics tag cloud */
.nqf-tag-cloud{display:flex;flex-wrap:wrap;gap:5px;padding:8px 12px;}
.nqf-tag-cloud-item{padding:3px 9px;border-radius:99px;font-size:11px;font-weight:600;cursor:pointer;border:1px solid var(--border,rgba(255,255,255,.07));color:var(--text2,#8b96a3);background:var(--bg3,#131920);transition:all .15s;}
.nqf-tag-cloud-item:hover{border-color:var(--accent,#00d4aa);color:var(--accent,#00d4aa);}
.nqf-tag-cloud-item.hot{border-color:rgba(255,107,53,.3);color:var(--orange,#ff6b35);}
/* Shadowban indicator for mods */
.nqf-shadowbanned{opacity:.4;}
.nqf-shadowban-lbl{font-size:9px;background:rgba(255,77,109,.15);color:var(--red,#ff4d6d);padding:1px 5px;border-radius:3px;margin-left:4px;}
/* User blocking */
.nqf-blocked-msg{font-size:12px;color:var(--text3,#4a5568);padding:8px 12px;background:var(--bg3,#131920);border-radius:6px;cursor:pointer;}
.nqf-blocked-msg:hover{color:var(--text2,#8b96a3);}
  `;
  document.head.appendChild(s);
}
injectExtStyles();

/* ═══════════════════════════════════════════════════════════
   1. RICH TEXT EDITOR
═══════════════════════════════════════════════════════════ */
const Editor={
  build(textareaId){
    const ta=$(textareaId);if(!ta||ta.dataset.editorBuilt)return;
    ta.dataset.editorBuilt='1';
    const wrap=document.createElement('div');wrap.className='nqf-editor-wrap';
    ta.parentNode.insertBefore(wrap,ta);
    const tabs=document.createElement('div');tabs.className='nqf-editor-tabs';
    tabs.innerHTML=`<button class="nqf-etab on" onclick="Editor.tab('write','${textareaId}',this)">✏️ Write</button><button class="nqf-etab" onclick="Editor.tab('preview','${textareaId}',this)">👁️ Preview</button>`;
    const toolbar=document.createElement('div');toolbar.className='nqf-editor-toolbar';
    toolbar.innerHTML=`
      <button class="nqf-tb" title="Bold (Ctrl+B)" onclick="Editor.fmt('${textareaId}','**','**')"><b>B</b></button>
      <button class="nqf-tb" title="Italic (Ctrl+I)" onclick="Editor.fmt('${textareaId}','*','*')"><i>I</i></button>
      <button class="nqf-tb" title="Strikethrough" onclick="Editor.fmt('${textareaId}','~~','~~')"><s>S</s></button>
      <div class="nqf-tb-sep"></div>
      <button class="nqf-tb" title="Inline code" onclick="Editor.fmt('${textareaId}','&#96;','&#96;')">&lt;/&gt;</button>
      <button class="nqf-tb" title="Code block" onclick="Editor.fmtBlock('${textareaId}','code')">{ }</button>
      <button class="nqf-tb" title="Quote" onclick="Editor.fmtLine('${textareaId}','> ')">❝</button>
      <div class="nqf-tb-sep"></div>
      <button class="nqf-tb" title="Spoiler" onclick="Editor.fmt('${textareaId}','>!','!<')">👁️</button>
      <button class="nqf-tb" title="Link" onclick="Editor.insertLink('${textareaId}')">🔗</button>
      <button class="nqf-tb" title="Bullet list" onclick="Editor.fmtLine('${textareaId}','- ')">• —</button>
      <button class="nqf-tb" title="Numbered list" onclick="Editor.fmtLine('${textareaId}','1. ')">1.</button>
      <button class="nqf-tb" title="Horizontal rule" onclick="Editor.insertText('${textareaId}','\\n---\\n')">—</button>
      <div class="nqf-tb-sep"></div>
      <button class="nqf-tb" title="Cashtag" onclick="Editor.insertText('${textareaId}','$')">$</button>
      <button class="nqf-tb" title="Mention" onclick="Editor.insertText('${textareaId}','@')">@</button>
    `;
    const preview=document.createElement('div');preview.className='nqf-preview-box';preview.id=`nqf-prev-${textareaId}`;preview.style.display='none';
    wrap.appendChild(tabs);wrap.appendChild(toolbar);wrap.appendChild(ta);wrap.appendChild(preview);

    // Keyboard shortcuts
    ta.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey){
        if(e.key==='b'){e.preventDefault();Editor.fmt(textareaId,'**','**');}
        if(e.key==='i'){e.preventDefault();Editor.fmt(textareaId,'*','*');}
        if(e.key==='k'){e.preventDefault();Editor.insertLink(textareaId);}
      }
      // Mention autocomplete
      if(e.key==='@'||ta.value.slice(-1)==='@'){setTimeout(()=>Editor.checkMention(textareaId),50);}
      // Tab indentation in code blocks
      if(e.key==='Tab'){e.preventDefault();Editor.insertText(textareaId,'  ');}
    });
    ta.addEventListener('input',()=>Editor.autoResize(ta));
    Editor.autoResize(ta);
  },

  autoResize(ta){ta.style.height='auto';ta.style.height=Math.max(80,Math.min(400,ta.scrollHeight))+'px';},

  tab(mode,taId,btn){
    const ta=$(taId);const prev=$(`nqf-prev-${taId}`);if(!ta||!prev)return;
    btn.closest('.nqf-editor-tabs').querySelectorAll('.nqf-etab').forEach(b=>b.classList.remove('on'));
    btn.classList.add('on');
    if(mode==='preview'){
      ta.style.display='none';prev.style.display='block';
      // Full linkify with syntax highlighting
      prev.innerHTML=Editor.renderPreview(ta.value);
    }else{ta.style.display='';prev.style.display='none';}
  },

  renderPreview(text){
    if(!text)return'<span style="color:var(--text3)">Nothing to preview</span>';
    let h=text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    // Code blocks first (before other formatting)
    h=h.replace(/```(\w*)\n?([\s\S]*?)```/g,(_,lang,code)=>`<code class="nqf-code-block">${Editor.highlight(code,lang)}</code>`);
    h=h.replace(/`([^`]{1,400})`/g,'<code style="background:var(--bg4,#1a2230);padding:1px 5px;border-radius:4px;font-family:\'JetBrains Mono\',monospace;font-size:12px">$1</code>');
    h=h.replace(/^>\s(.+)/gm,'<blockquote style="border-left:3px solid var(--border2,rgba(255,255,255,.2));padding-left:11px;margin:5px 0;color:var(--text3);font-style:italic">$1</blockquote>');
    h=h.replace(/>!(.+?)!</g,'<span class="nqf-spoiler" onclick="this.classList.toggle(\'open\')" title="Click to reveal">$1</span>');
    h=h.replace(/\*\*(.{1,400}?)\*\*/g,'<strong>$1</strong>');
    h=h.replace(/\*(.{1,400}?)\*/g,'<em>$1</em>');
    h=h.replace(/~~(.{1,400}?)~~/g,'<s>$1</s>');
    h=h.replace(/^- (.+)/gm,'<li style="margin-left:16px;list-style:disc">$1</li>');
    h=h.replace(/^\d+\. (.+)/gm,'<li style="margin-left:16px;list-style:decimal">$1</li>');
    h=h.replace(/^---$/gm,'<hr style="border:none;border-top:1px solid var(--border);margin:12px 0">');
    h=h.replace(/\$([A-Z]{1,6})\b/g,'<span style="color:var(--accent,#00d4aa);font-weight:700">$$$1</span>');
    h=h.replace(/@([a-zA-Z0-9_]{2,30})/g,'<span style="color:#0088ff;font-weight:700">@$1</span>');
    h=h.replace(/\b(https?:\/\/[^\s<&"]{4,})/g,'<a href="$1" target="_blank" rel="noopener noreferrer nofollow" style="color:#0088ff;text-decoration:underline">$1</a>');
    h=h.replace(/\n/g,'<br>');
    return h;
  },

  highlight(code,lang){
    // Basic syntax highlighting for JS/Python
    let h=code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    if(lang==='js'||lang==='javascript'||lang==='ts'){
      h=h.replace(/\b(const|let|var|function|return|if|else|for|while|class|import|export|from|async|await|new|this|typeof|instanceof)\b/g,'<span class="kw">$1</span>');
      h=h.replace(/(["'`])(.*?)\1/g,'<span class="str">$1$2$1</span>');
      h=h.replace(/\b(\d+\.?\d*)\b/g,'<span class="num">$1</span>');
      h=h.replace(/(\/\/.*)/g,'<span class="cmt">$1</span>');
    }else if(lang==='python'||lang==='py'){
      h=h.replace(/\b(def|class|import|from|return|if|elif|else|for|while|with|as|try|except|pass|lambda|yield)\b/g,'<span class="kw">$1</span>');
      h=h.replace(/(["'])(.*?)\1/g,'<span class="str">$1$2$1</span>');
      h=h.replace(/\b(\d+\.?\d*)\b/g,'<span class="num">$1</span>');
      h=h.replace(/(#.*)/g,'<span class="cmt">$1</span>');
    }
    return h;
  },

  fmt(taId,before,after){
    const ta=$(taId);if(!ta)return;
    const s=ta.selectionStart,e=ta.selectionEnd;
    const sel=ta.value.slice(s,e)||'text';
    const replacement=before+sel+after;
    ta.setRangeText(replacement,s,e,'select');
    ta.focus();Editor.autoResize(ta);
  },

  fmtLine(taId,prefix){
    const ta=$(taId);if(!ta)return;
    const s=ta.selectionStart;
    const lineStart=ta.value.lastIndexOf('\n',s-1)+1;
    ta.setRangeText(prefix,lineStart,lineStart,'end');
    ta.focus();Editor.autoResize(ta);
  },

  fmtBlock(taId,type){
    const ta=$(taId);if(!ta)return;
    if(type==='code'){
      const s=ta.selectionStart,e=ta.selectionEnd;
      const sel=ta.value.slice(s,e)||'// code here';
      ta.setRangeText('```js\n'+sel+'\n```',s,e,'select');
    }
    ta.focus();Editor.autoResize(ta);
  },

  insertText(taId,text){
    const ta=$(taId);if(!ta)return;
    const s=ta.selectionStart;
    ta.setRangeText(text,s,s,'end');
    ta.focus();Editor.autoResize(ta);
  },

  insertLink(taId){
    const url=prompt('URL:');if(!url)return;
    const ta=$(taId);if(!ta)return;
    const s=ta.selectionStart,e=ta.selectionEnd;
    const label=ta.value.slice(s,e)||'link text';
    ta.setRangeText(`[${label}](${url})`,s,e,'end');
    ta.focus();
  },

  /* @mention autocomplete */
  checkMention(taId){
    const ta=$(taId);if(!ta)return;
    const val=ta.value;const pos=ta.selectionStart;
    const before=val.slice(0,pos);const match=before.match(/@(\w*)$/);
    if(!match){Mention.hide();return;}
    Mention.show(taId,match[1],pos-match[1].length-1);
  },
};
G.Editor=Editor;

/* ═══════════════════════════════════════════════════════════
   2. MENTION AUTOCOMPLETE
═══════════════════════════════════════════════════════════ */
const Mention={
  _ac:null,_taId:null,_start:0,_idx:0,_items:[],

  async show(taId,prefix,start){
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('profiles').select('username,reputation').ilike('username',`${prefix}%`).limit(6);
    if(!data?.length){this.hide();return;}
    this._items=data;this._taId=taId;this._start=start;this._idx=0;
    this.hide();
    const ta=$(taId);if(!ta)return;
    const rect=ta.getBoundingClientRect();
    this._ac=document.createElement('div');this._ac.className='nqf-mention-ac';
    this._ac.style.cssText=`position:fixed;left:${rect.left}px;top:${rect.bottom+4}px;`;
    this._ac.innerHTML=data.map((u,i)=>`<div class="nqf-mention-ac-item${i===0?' selected':''}" onclick="Mention.select(${i})">${avatarColor?`<div style="width:22px;height:22px;border-radius:50%;background:${avatarColor(u.username)};display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#060910">${ini(u.username)}</div>`:''}<span>@${esc(u.username)}</span><span style="font-size:10.5px;color:var(--text3);margin-left:auto">${u.reputation||0} rep</span></div>`).join('');
    document.body.appendChild(this._ac);
    $(taId)?.addEventListener('keydown',this._keyHandler.bind(this),{once:false});
  },

  _keyHandler(e){
    if(!this._ac)return;
    if(e.key==='ArrowDown'){e.preventDefault();this._idx=Math.min(this._items.length-1,this._idx+1);this._updateSelected();}
    else if(e.key==='ArrowUp'){e.preventDefault();this._idx=Math.max(0,this._idx-1);this._updateSelected();}
    else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();this.select(this._idx);}
    else if(e.key==='Escape'){this.hide();}
  },
  _updateSelected(){if(!this._ac)return;this._ac.querySelectorAll('.nqf-mention-ac-item').forEach((el,i)=>el.classList.toggle('selected',i===this._idx));},

  select(idx){
    const item=this._items[idx];if(!item)return;
    const ta=$(this._taId);if(!ta)return;
    const val=ta.value;const pos=ta.selectionStart;
    const before=val.slice(0,this._start);const after=val.slice(pos);
    ta.value=before+`@${item.username} `+after;
    ta.selectionStart=ta.selectionEnd=before.length+item.username.length+2;
    ta.focus();this.hide();
  },

  hide(){if(this._ac){this._ac.remove();this._ac=null;}},
};
G.Mention=Mention;
document.addEventListener('click',e=>{if(!e.target.closest('.nqf-mention-ac'))Mention.hide();});

/* ═══════════════════════════════════════════════════════════
   3. FULL-TEXT SEARCH PAGE
═══════════════════════════════════════════════════════════ */
const Search={
  async open(query=''){
    NQF&&NQF.open&&(()=>{})(); // ensure styles
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div class="nqf-search-page">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">🔍 Search</div>
      </div>
      <div class="nqf-search-filters">
        <div class="nqf-sf-group" style="flex:2;min-width:200px">
          <div class="nqf-sf-label">Query</div>
          <input class="nqf-sf-inp" id="nqf-sq" placeholder="Keywords, $TICKER, @user…" value="${esc(query)}" style="font-size:14px"/>
        </div>
        <div class="nqf-sf-group">
          <div class="nqf-sf-label">Subforum</div>
          <select class="nqf-sf-inp" id="nqf-sf-sub">
            <option value="">All Subforums</option>
            ${Object.values(G.NQForum?._SM||{}).map(s=>`<option value="${s.id}">${s.icon} ${s.label}</option>`).join('')}
          </select>
        </div>
        <div class="nqf-sf-group">
          <div class="nqf-sf-label">Post Type</div>
          <select class="nqf-sf-inp" id="nqf-sf-type">
            <option value="">All Types</option>
            <option value="dd">🔬 Deep Dive</option>
            <option value="technical">📈 Technical</option>
            <option value="news">📰 News</option>
            <option value="question">❓ Question</option>
            <option value="poll">📊 Poll</option>
          </select>
        </div>
        <div class="nqf-sf-group">
          <div class="nqf-sf-label">Author</div>
          <input class="nqf-sf-inp" id="nqf-sf-author" placeholder="username"/>
        </div>
        <div class="nqf-sf-group">
          <div class="nqf-sf-label">Date From</div>
          <input type="date" class="nqf-sf-inp" id="nqf-sf-from"/>
        </div>
        <div class="nqf-sf-group">
          <div class="nqf-sf-label">Date To</div>
          <input type="date" class="nqf-sf-inp" id="nqf-sf-to"/>
        </div>
        <div class="nqf-sf-group">
          <div class="nqf-sf-label">Sort By</div>
          <select class="nqf-sf-inp" id="nqf-sf-sort">
            <option value="new">Newest</option>
            <option value="top">Top Rated</option>
            <option value="rel">Relevance</option>
          </select>
        </div>
        <div class="nqf-sf-group">
          <div class="nqf-sf-label">Min Score</div>
          <input type="number" class="nqf-sf-inp" id="nqf-sf-score" placeholder="0" min="0" style="width:80px"/>
        </div>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap">
        <button class="nqf-nbtn" onclick="Search.run()">🔍 Search</button>
        <button class="nqf-ghost" onclick="Search.clear()">Clear</button>
        <div style="font-size:12px;color:var(--text3);margin-left:auto;align-self:center" id="nqf-sr-count"></div>
      </div>
      <div id="nqf-sr-results"><div style="color:var(--text3);font-size:13px;text-align:center;padding:32px">Enter a query and press Search</div></div>
    </div>`;
    $('nqf-sq')?.addEventListener('keydown',e=>{if(e.key==='Enter')Search.run();});
    if(query)Search.run();
    setTimeout(()=>$('nqf-sq')?.focus(),50);
  },

  async run(){
    const q=($('nqf-sq')?.value||'').trim();
    const sub=$('nqf-sf-sub')?.value;
    const type=$('nqf-sf-type')?.value;
    const author=$('nqf-sf-author')?.value.trim();
    const from=$('nqf-sf-from')?.value;
    const to=$('nqf-sf-to')?.value;
    const sort=$('nqf-sf-sort')?.value;
    const minScore=parseInt($('nqf-sf-score')?.value||'0')||0;
    const results=$('nqf-sr-results');const cnt=$('nqf-sr-count');
    if(results)results.innerHTML=`<div class="nqf-spin-wrap"><div class="nqf-spin"></div></div>`;

    const sb=getSB();if(!sb)return;
    let query=sb.from('forum_posts').select('*');
    if(q)query=query.textSearch('title,body',q.replace(/\s+/g,' & '),{type:'websearch',config:'english'}).or(`title.ilike.%${q}%,body.ilike.%${q}%`);
    if(sub)query=query.eq('subforum',sub);
    if(type)query=query.eq('post_type',type);
    if(author)query=query.ilike('user_name',`%${author}%`);
    if(from)query=query.gte('created_at',from);
    if(to)query=query.lte('created_at',to+'T23:59:59');
    if(minScore>0)query=query.gte('likes',minScore);
    if(sort==='top')query=query.order('likes',{ascending:false});
    else if(sort==='rel')query=query.order('likes',{ascending:false});
    else query=query.order('created_at',{ascending:false});
    query=query.limit(50);

    const{data,error}=await query;
    if(error){if(results)results.innerHTML=`<div style="color:var(--red);padding:20px;text-align:center">Search error: ${esc(error.message)}</div>`;return;}
    if(cnt)cnt.textContent=`${(data||[]).length} result${(data||[]).length!==1?'s':''}`;
    if(!data?.length){if(results)results.innerHTML=`<div class="nqf-empty"><div class="nqf-empty-ico">🔍</div><div class="nqf-empty-t">No results found</div><div>Try different keywords or filters</div></div>`;return;}

    // Highlight matching text
    const highlight=(text,query)=>{
      if(!query||!text)return esc(text);
      const words=q.split(/\s+/).filter(Boolean);
      let h=esc(text);
      words.forEach(w=>{h=h.replace(new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark style="background:rgba(0,212,170,.3);border-radius:2px;padding:0 2px">$1</mark>');});
      return h;
    };

    if(results)results.innerHTML=data.map(p=>{
      const sub=G.NQForum?._SM?.[p.subforum]||{label:p.subforum,catColor:'#8b96a3'};
      const score=(p.likes||0)-(p.dislikes||0);
      return`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;padding:14px 16px;margin-bottom:8px;cursor:pointer" onclick="NQForum.openPost(${p.id})">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap">
          <span style="font-size:9px;font-weight:700;padding:2px 6px;border-radius:99px;background:${sub.catColor}22;color:${sub.catColor};border:1px solid ${sub.catColor}44">${sub.label}</span>
          <span style="font-size:11px;color:var(--text3)">${esc(p.user_name)} · ${timeAgo(p.created_at)}</span>
          <span style="font-size:11px;color:var(--accent,#00d4aa);margin-left:auto">▲${score} · 💬${p.comment_count||0}</span>
        </div>
        <div style="font-size:14px;font-weight:700;margin-bottom:5px;line-height:1.4">${highlight(p.title,q)}</div>
        <div style="font-size:12.5px;color:var(--text2);line-height:1.6">${highlight((p.body||'').slice(0,200),q)}${p.body?.length>200?'…':''}</div>
      </div>`;
    }).join('');
  },

  clear(){
    ['nqf-sq','nqf-sf-author','nqf-sf-from','nqf-sf-to','nqf-sf-score'].forEach(id=>{const el=$(id);if(el)el.value='';});
    ['nqf-sf-sub','nqf-sf-type','nqf-sf-sort'].forEach(id=>{const el=$(id);if(el)el.selectedIndex=0;});
    $('nqf-sr-results').innerHTML='<div style="color:var(--text3);font-size:13px;text-align:center;padding:32px">Enter a query and press Search</div>';
    $('nqf-sr-count').textContent='';
  },
};
G.Search=Search;
// Hook into NQForum
if(NQF)NQF._openSearch=q=>Search.open(q);
// Override keyboard shortcut /
const _origKB=G.NQForum?._showShortcuts;
document.addEventListener('keydown',e=>{
  if(document.activeElement?.tagName==='INPUT'||document.activeElement?.tagName==='TEXTAREA')return;
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();Search.open();}
},{capture:true});

/* ═══════════════════════════════════════════════════════════
   4. POST COLLECTIONS (named bookmark folders)
═══════════════════════════════════════════════════════════ */
const Collections={
  _data:JSON.parse(localStorage.getItem('nqf_collections')||'{}'),

  save(){localStorage.setItem('nqf_collections',JSON.stringify(this._data));},

  getAll(){return Object.entries(this._data).map(([id,c])=>({id,...c}));},

  create(name,icon='📁'){
    const id='col_'+Date.now();
    this._data[id]={name,icon,posts:[],created:new Date().toISOString()};
    this.save();return id;
  },

  addPost(collId,postId,postTitle){
    if(!this._data[collId])return;
    if(!this._data[collId].posts.find(p=>p.id===postId)){
      this._data[collId].posts.push({id:postId,title:postTitle,added:new Date().toISOString()});
      this.save();
    }
  },

  removePost(collId,postId){
    if(!this._data[collId])return;
    this._data[collId].posts=this._data[collId].posts.filter(p=>p.id!==postId);
    this.save();
  },

  delete(collId){delete this._data[collId];this.save();},

  openModal(postId,postTitle){
    requireAuth(()=>{
      const colls=this.getAll();
      const m=modal(`
        <div class="nqf-modal-title">📁 Save to Collection<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="margin-bottom:12px">
          ${!colls.length?`<div style="color:var(--text3);font-size:12.5px;margin-bottom:10px">No collections yet. Create one!</div>`:''}
          ${colls.map(c=>{
            const has=c.posts.find(p=>p.id===postId);
            return`<div class="nqf-col-opt${has?' on':''}" onclick="Collections._toggle('${c.id}',${postId},'${esc(postTitle)}',this)">
              <span style="font-size:16px">${c.icon}</span>
              <span style="flex:1">${esc(c.name)}</span>
              <span style="font-size:11px;color:var(--text3)">${c.posts.length} posts</span>
              ${has?'<span style="color:var(--accent)">✓</span>':''}
            </div>`;
          }).join('')}
        </div>
        <div style="display:flex;gap:8px;align-items:center;padding-top:10px;border-top:1px solid var(--border,rgba(255,255,255,.07))">
          <input class="nqf-sf-inp" id="nqf-col-new-name" placeholder="New collection name…" style="flex:1"/>
          <select class="nqf-sf-inp" id="nqf-col-new-icon" style="width:60px">
            ${['📁','📊','🔬','📈','📰','⭐','💼','🧠','🎯','💡'].map(i=>`<option>${i}</option>`).join('')}
          </select>
          <button class="nqf-nbtn" onclick="Collections._createAndAdd(${postId},'${esc(postTitle)}')">+ Create</button>
        </div>`,{});
    });
  },

  _toggle(collId,postId,postTitle,el){
    const has=this._data[collId]?.posts.find(p=>p.id===postId);
    if(has){this.removePost(collId,postId);el.classList.remove('on');el.querySelector('span:last-child')?.remove();}
    else{this.addPost(collId,postId,postTitle);el.classList.add('on');el.insertAdjacentHTML('beforeend','<span style="color:var(--accent)">✓</span>');}
    toast(has?'Removed from collection':'Saved to collection','success');
  },

  _createAndAdd(postId,postTitle){
    const name=($('nqf-col-new-name')?.value||'').trim();
    const icon=$('nqf-col-new-icon')?.value||'📁';
    if(!name){toast('Enter a collection name','error');return;}
    const id=this.create(name,icon);this.addPost(id,postId,postTitle);
    document.querySelector('.nqf-modal-bd')?.remove();
    toast(`📁 Saved to "${name}"!`,'success');
  },

  openPage(){
    const root=$('nqf-root');if(!root)return;
    const colls=this.getAll();
    root.innerHTML=`<div style="max-width:900px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">📁 My Collections</div>
        <button class="nqf-nbtn" onclick="Collections._createModal()">+ New Collection</button>
      </div>
      ${!colls.length?`<div class="nqf-empty"><div class="nqf-empty-ico">📁</div><div class="nqf-empty-t">No collections yet</div><div>Save posts to named collections for easy reference</div></div>`:''}
      ${colls.map(c=>`
        <div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;padding:16px;margin-bottom:10px">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
            <span style="font-size:24px">${c.icon}</span>
            <div style="flex:1">
              <div style="font-size:15px;font-weight:700">${esc(c.name)}</div>
              <div style="font-size:11.5px;color:var(--text3)">${c.posts.length} post${c.posts.length!==1?'s':''} · Created ${timeAgo(c.created)}</div>
            </div>
            <button class="nqf-ghost" onclick="Collections.delete('${c.id}');Collections.openPage()" style="color:var(--red,#ff4d6d);border-color:rgba(255,77,109,.3)">Delete</button>
          </div>
          ${c.posts.slice(0,5).map(p=>`<div class="nqf-related-item" onclick="NQForum.openPost(${p.id})">
            <div class="nqf-related-ttl">${esc(p.title)}</div>
            <div class="nqf-related-meta">${timeAgo(p.added)}</div>
            <button onclick="event.stopPropagation();Collections.removePost('${c.id}',${p.id});Collections.openPage()" style="background:none;border:none;font-size:12px;color:var(--text3);cursor:pointer;padding:2px 6px">✕</button>
          </div>`).join('')}
          ${c.posts.length>5?`<div style="font-size:12px;color:var(--text3);text-align:center;padding:6px">+${c.posts.length-5} more</div>`:''}
        </div>`).join('')}
    </div>`;
  },

  _createModal(){
    modal(`
      <div class="nqf-modal-title">📁 New Collection<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <label class="nqf-lbl">Name</label>
      <input class="nqf-inp" id="nqf-col-name" placeholder="e.g. NVDA Deep Dives"/>
      <label class="nqf-lbl">Icon</label>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
        ${['📁','📊','🔬','📈','📰','⭐','💼','🧠','🎯','💡','🏆','🔮','₿','🥇','🌍'].map(i=>`<button class="nqf-ep-btn" style="font-size:20px" onclick="this.closest('.nqf-modal-card').dataset.icon='${i}';this.closest('div').querySelectorAll('button').forEach(b=>b.style.outline='none');this.style.outline='2px solid var(--accent,#00d4aa)'">${i}</button>`).join('')}
      </div>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
        <button class="nqf-nbtn" onclick="Collections._doCreate(this.closest('.nqf-modal-card'))">Create</button>
      </div>`,{});
  },

  _doCreate(card){
    const name=($('nqf-col-name')?.value||'').trim();const icon=card?.dataset.icon||'📁';
    if(!name){toast('Enter a name','error');return;}
    this.create(name,icon);document.querySelector('.nqf-modal-bd')?.remove();
    toast('📁 Collection created!','success');this.openPage();
  },
};
G.Collections=Collections;
if(NQF)NQF._collections=()=>Collections.openPage();

/* ═══════════════════════════════════════════════════════════
   5. USER FLAIR SYSTEM
═══════════════════════════════════════════════════════════ */
const Flair={
  _cache:{}, // userId -> flair per subforum

  PRESET_FLAIRS:{
    'us-equities':['🟢 Permabull','🔴 Permabear','📊 FA Only','📈 TA Only','🎯 Swing Trader','⚡ Day Trader','🏦 Value Investor','🚀 Momentum'],
    'nvidia':['🟢 NVDA Bull','🔴 NVDA Bear','🧬 AI Believer','💻 Data Center','🎮 Gaming GPU','🏭 Semiconductor'],
    'bitcoin':['₿ Bitcoin Maxi','🔮 Altcoiner','⛏️ Miner','🏦 Institutional','🐻 Bear Market','🚀 100K Believer'],
    'bist':['🇹🇷 BIST Bull','📈 XU100 Tracker','🏦 Bankacı','⚡ Enerji','🏗️ İnşaat','🌾 Tarım'],
    'gold':['🥇 Gold Bug','🥈 Silver Stack','📦 Commodity','💵 USD Bear'],
    'forex':['💱 Macro Trader','📊 Rate Watcher','🌍 EM Bull','💵 DXY Tracker'],
  },

  async get(userId,subforum){
    const key=`${userId}:${subforum}`;
    if(this._cache[key])return this._cache[key];
    const sb=getSB();if(!sb)return null;
    const{data}=await sb.from('forum_user_flairs').select('flair').eq('user_id',userId).eq('subforum',subforum).single();
    this._cache[key]=data?.flair||null;return this._cache[key];
  },

  async set(subforum,flair){
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    await sb.from('forum_user_flairs').upsert({user_id:u.id,subforum,flair,updated_at:new Date().toISOString()},{onConflict:'user_id,subforum'});
    this._cache[`${u.id}:${subforum}`]=flair;
    toast(`Flair set: ${flair}`,'success');
  },

  openSelector(subforum){
    requireAuth(()=>{
      const presets=this.PRESET_FLAIRS[subforum]||[];
      modal(`
        <div class="nqf-modal-title">🏷️ Set Your Flair<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12.5px;color:var(--text2);margin-bottom:12px">Your flair appears next to your name in this subforum.</div>
        ${presets.length?`<div style="margin-bottom:12px">
          <div class="nqf-sf-label" style="margin-bottom:6px">Quick Select</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px">
            ${presets.map(f=>`<button class="nqf-ghost" onclick="Flair.set('${subforum}','${f}');document.querySelector('.nqf-modal-bd').remove()" style="font-size:12px">${f}</button>`).join('')}
          </div>
        </div>`:''}
        <label class="nqf-lbl">Custom Flair</label>
        <input class="nqf-inp" id="nqf-flair-inp" placeholder="Your custom flair text…" maxlength="30"/>
        <div class="nqf-mfoot">
          <button class="nqf-ghost" onclick="Flair.set('${subforum}','');document.querySelector('.nqf-modal-bd').remove()">Remove Flair</button>
          <button class="nqf-nbtn" onclick="Flair.set('${subforum}',document.getElementById('nqf-flair-inp').value.trim());document.querySelector('.nqf-modal-bd').remove()">Set Flair</button>
        </div>`,{});
    });
  },
};
G.Flair=Flair;
if(NQF)NQF._setUserFlair=sub=>Flair.openSelector(sub);

/* ═══════════════════════════════════════════════════════════
   6. EMOJI REACTIONS ON POSTS & COMMENTS
═══════════════════════════════════════════════════════════ */
const REACTION_EMOJIS=['🔥','💎','🚀','🐻','🦍','💡','📊','⚠️','🎯','🙏','💰','🤔'];
const Reactions={
  _cache:{}, // postId/commentId -> {emoji: count}
  _mine:{},  // postId/commentId -> emoji user reacted

  async load(entityId,type='post'){
    const sb=getSB();if(!sb)return{};
    const{data}=await sb.from('forum_reactions').select('emoji,user_id').eq('entity_id',entityId).eq('entity_type',type);
    const counts={};const user=getUser();
    (data||[]).forEach(r=>{counts[r.emoji]=(counts[r.emoji]||0)+1;if(user&&r.user_id===user.id)this._mine[entityId]=r.emoji;});
    this._cache[entityId]=counts;return counts;
  },

  async toggle(entityId,emoji,type='post'){
    requireAuth(async(u)=>{
      const sb=getSB();if(!sb)return;
      const was=this._mine[entityId];
      if(was===emoji){
        delete this._mine[entityId];
        await sb.from('forum_reactions').delete().eq('entity_id',entityId).eq('user_id',u.id).eq('entity_type',type);
        this._cache[entityId][emoji]=Math.max(0,(this._cache[entityId][emoji]||1)-1);
      }else{
        if(was){
          await sb.from('forum_reactions').delete().eq('entity_id',entityId).eq('user_id',u.id).eq('entity_type',type);
          this._cache[entityId][was]=Math.max(0,(this._cache[entityId][was]||1)-1);
        }
        this._mine[entityId]=emoji;
        await sb.from('forum_reactions').upsert({entity_id:entityId,entity_type:type,user_id:u.id,emoji},{onConflict:'entity_id,user_id,entity_type'});
        this._cache[entityId][emoji]=(this._cache[entityId][emoji]||0)+1;
      }
      this.updateDOM(entityId);
    });
  },

  updateDOM(entityId){
    const container=document.getElementById(`nqf-reactions-${entityId}`);if(!container)return;
    container.innerHTML=this.renderHTML(entityId);
  },

  renderHTML(entityId){
    const counts=this._cache[entityId]||{};const mine=this._mine[entityId];
    const active=Object.entries(counts).filter(([,c])=>c>0);
    return`<div class="nqf-reactions" id="nqf-reactions-${entityId}">
      ${active.map(([e,c])=>`<button class="nqf-reaction${mine===e?' mine':''}" onclick="Reactions.toggle(${entityId},'${e}')" title="${e}">${e}<span class="nqf-reaction-count">${c}</span></button>`).join('')}
      <button class="nqf-add-reaction" onclick="Reactions.showPicker(${entityId},this)">+ 😊</button>
    </div>`;
  },

  showPicker(entityId,btn){
    document.querySelectorAll('.nqf-emoji-picker').forEach(p=>p.remove());
    const picker=document.createElement('div');picker.className='nqf-emoji-picker';
    const rect=btn.getBoundingClientRect();
    picker.style.cssText=`position:fixed;left:${rect.left}px;top:${rect.bottom+4}px;`;
    picker.innerHTML=REACTION_EMOJIS.map(e=>`<button class="nqf-ep-btn" onclick="Reactions.toggle(${entityId},'${e}');this.closest('.nqf-emoji-picker').remove()">${e}</button>`).join('');
    document.body.appendChild(picker);
    setTimeout(()=>document.addEventListener('click',()=>picker.remove(),{once:true}),10);
  },

  async inject(entityId,container,type='post'){
    const counts=await this.load(entityId,type);
    if(container){container.insertAdjacentHTML('beforeend',`<div id="nqf-reactions-${entityId}">${this.renderHTML(entityId)}</div>`);}
  },
};
G.Reactions=Reactions;

/* ═══════════════════════════════════════════════════════════
   7. CHAT FEATURES — typing indicator, message edit/delete,
      emoji reactions, search
═══════════════════════════════════════════════════════════ */
const ChatExt={
  _typing:{},   // roomId -> {userId: timer}
  _typingEl:{}, // roomId -> DOM element

  setupTypingIndicator(roomId,inputEl,sb,user){
    if(!inputEl||!sb||!user)return;
    let _timer=null;
    inputEl.addEventListener('input',()=>{
      sb.channel(`typing-${roomId}`).send({type:'broadcast',event:'typing',payload:{user:user.name||user.email}});
      clearTimeout(_timer);_timer=setTimeout(()=>{},2000);
    });
    // Subscribe to others typing
    sb.channel(`typing-${roomId}`)
      .on('broadcast',{event:'typing'},({payload})=>{
        if(payload.user===user.name||payload.user===user.email)return;
        const el=this._typingEl[roomId];if(!el)return;
        el.innerHTML=`<div class="nqf-typing-dots"><span></span><span></span><span></span></div> ${esc(payload.user)} is typing…`;
        clearTimeout(this._typing[payload.user]);
        this._typing[payload.user]=setTimeout(()=>{if(el)el.innerHTML='';},2500);
      }).subscribe();
  },

  addTypingIndicator(roomId,container){
    const el=document.createElement('div');el.className='nqf-typing-indicator';el.id=`nqf-typing-${roomId}`;
    this._typingEl[roomId]=el;container.parentNode?.insertBefore(el,container);
  },

  async deleteMessage(msgId,roomId){
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    const{error}=await sb.from('forum_chat_messages').delete().eq('id',msgId).eq('user_id',u.id);
    if(error){toast('Error deleting message','error');return;}
    const el=document.getElementById(`nqf-msg-${msgId}`);
    if(el)el.innerHTML='<div style="font-size:11.5px;color:var(--text3);font-style:italic;padding-left:30px">[message deleted]</div>';
  },

  async editMessage(msgId,currentBody){
    const newBody=prompt('Edit message:',currentBody);
    if(!newBody||newBody===currentBody)return;
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    await sb.from('forum_chat_messages').update({body:newBody.replace(/<[^>]*>/g,'').slice(0,500),edited:true}).eq('id',msgId).eq('user_id',u.id);
    const el=document.getElementById(`nqf-msg-${msgId}`);
    if(el){const textEl=el.querySelector('.nqf-tr-text');if(textEl)textEl.textContent=newBody;}
  },

  searchMessages(query,containerId){
    const container=document.getElementById(containerId);if(!container)return;
    container.querySelectorAll('.nqf-tr-msg').forEach(m=>{
      const text=m.querySelector('.nqf-tr-text')?.textContent||'';
      m.style.display=(!query||text.toLowerCase().includes(query.toLowerCase()))?'':'none';
    });
  },

  addChatSearch(containerId,roomId){
    const container=document.getElementById(containerId);if(!container)return;
    const searchWrap=document.createElement('div');searchWrap.style.cssText='padding:5px 10px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));';
    searchWrap.innerHTML=`<input class="nqf-chat-search" placeholder="Search messages…" oninput="ChatExt.searchMessages(this.value,'${containerId}')"/>`;
    container.parentNode?.insertBefore(searchWrap,container);
  },
};
G.ChatExt=ChatExt;

/* ═══════════════════════════════════════════════════════════
   8. SUBFORUM ANALYTICS & STATISTICS
═══════════════════════════════════════════════════════════ */
const Analytics={
  async openSubforum(subId){
    const sb=getSB();if(!sb)return;
    const info=G.NQForum?._SM?.[subId]||{label:subId,icon:'📊'};
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:1100px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.openSub('${subId}')">← Back</button>
        <div style="font-size:18px;font-weight:700;flex:1">📊 ${info.icon} ${info.label} Analytics</div>
      </div>
      <div id="nqf-analytics-content"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;

    const now=new Date();const d7=new Date(now-7*24*60*60*1000).toISOString();const d30=new Date(now-30*24*60*60*1000).toISOString();
    const[posts7,posts30,topPosts,topAuthors,tagFreq]=await Promise.all([
      sb.from('forum_posts').select('id',{count:'exact'}).eq('subforum',subId).gte('created_at',d7),
      sb.from('forum_posts').select('id',{count:'exact'}).eq('subforum',subId).gte('created_at',d30),
      sb.from('forum_posts').select('id,title,likes,comment_count,user_name,created_at').eq('subforum',subId).order('likes',{ascending:false}).limit(5),
      sb.from('forum_posts').select('user_name').eq('subforum',subId).gte('created_at',d30).limit(200),
      sb.from('forum_posts').select('tags').eq('subforum',subId).gte('created_at',d30).limit(200),
    ]);

    const authorCounts={};(topAuthors.data||[]).forEach(p=>{authorCounts[p.user_name]=(authorCounts[p.user_name]||0)+1;});
    const topAuthorsList=Object.entries(authorCounts).sort(([,a],[,b])=>b-a).slice(0,5);
    const tagCounts={};(tagFreq.data||[]).forEach(p=>(p.tags||[]).forEach(t=>{tagCounts[t]=(tagCounts[t]||0)+1;}));
    const topTags=Object.entries(tagCounts).sort(([,a],[,b])=>b-a).slice(0,15);

    const c=$('nqf-analytics-content');if(!c)return;
    c.innerHTML=`
      <div class="nqf-stat-grid">
        <div class="nqf-stat-box"><div class="nqf-stat-num" style="color:var(--accent)">${posts7.count||0}</div><div class="nqf-stat-lbl">Posts (7 days)</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${posts30.count||0}</div><div class="nqf-stat-lbl">Posts (30 days)</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${topAuthorsList.length}</div><div class="nqf-stat-lbl">Active Authors</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${topTags.length}</div><div class="nqf-stat-lbl">Unique Tags</div></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px">
        <div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;overflow:hidden">
          <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">🏆 TOP POSTS (30 DAYS)</div>
          ${(topPosts.data||[]).map((p,i)=>`<div class="nqf-lb-row" onclick="NQForum.openPost(${p.id})">
            <span class="nqf-lb-rank${i===0?' gold':i===1?' silver':i===2?' bronze':''}">${i+1}</span>
            <span class="nqf-lb-name" style="font-size:12px">${esc(p.title.slice(0,50))}${p.title.length>50?'…':''}</span>
            <span class="nqf-lb-val">▲${p.likes||0}</span>
          </div>`).join('')}
        </div>
        <div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;overflow:hidden">
          <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">✍️ TOP AUTHORS (30 DAYS)</div>
          ${topAuthorsList.map(([name,count],i)=>`<div class="nqf-lb-row" onclick="NQForum._openProfile('${esc(name)}')">
            <span class="nqf-lb-rank${i===0?' gold':i===1?' silver':i===2?' bronze':''}">${i+1}</span>
            <div style="width:26px;height:26px;border-radius:50%;background:${avatarColor(name)};display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#060910;flex-shrink:0">${ini(name)}</div>
            <span class="nqf-lb-name">${esc(name)}</span>
            <span class="nqf-lb-val">${count} posts</span>
          </div>`).join('')}
        </div>
      </div>

      ${topTags.length?`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;overflow:hidden;margin-bottom:14px">
        <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">🏷️ TRENDING TAGS</div>
        <div class="nqf-tag-cloud">
          ${topTags.map(([tag,cnt])=>`<span class="nqf-tag-cloud-item${cnt>5?' hot':''}" onclick="Search.open('${esc(tag)}')" title="${cnt} posts">#${esc(tag)} <span style="font-size:9.5px;opacity:.7">${cnt}</span></span>`).join('')}
        </div>
      </div>`:''}`;
  },

  async openGlobal(){
    const sb=getSB();if(!sb)return;
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:1100px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">📊 Forum Analytics</div>
      </div>
      <div id="nqf-ga-content"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;

    const d7=new Date(Date.now()-7*24*60*60*1000).toISOString();
    const[total,week,topSubs,topUsers]=await Promise.all([
      sb.from('forum_posts').select('id',{count:'exact'}),
      sb.from('forum_posts').select('id',{count:'exact'}).gte('created_at',d7),
      sb.from('forum_posts').select('subforum').gte('created_at',d7).limit(500),
      sb.from('forum_posts').select('user_name').gte('created_at',d7).limit(500),
    ]);

    const subCounts={};(topSubs.data||[]).forEach(p=>{subCounts[p.subforum]=(subCounts[p.subforum]||0)+1;});
    const sortedSubs=Object.entries(subCounts).sort(([,a],[,b])=>b-a).slice(0,8);
    const userCounts={};(topUsers.data||[]).forEach(p=>{userCounts[p.user_name]=(userCounts[p.user_name]||0)+1;});
    const sortedUsers=Object.entries(userCounts).sort(([,a],[,b])=>b-a).slice(0,10);

    const c=$('nqf-ga-content');if(!c)return;
    c.innerHTML=`
      <div class="nqf-stat-grid">
        <div class="nqf-stat-box"><div class="nqf-stat-num" style="color:var(--accent)">${fmtNum(total.count||0)}</div><div class="nqf-stat-lbl">Total Posts</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${fmtNum(week.count||0)}</div><div class="nqf-stat-lbl">Posts This Week</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${sortedSubs.length}</div><div class="nqf-stat-lbl">Active Subforums</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${sortedUsers.length}</div><div class="nqf-stat-lbl">Active Authors</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;overflow:hidden">
          <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">🔥 TRENDING SUBFORUMS</div>
          ${sortedSubs.map(([sub,cnt],i)=>{const info=G.NQForum?._SM?.[sub]||{label:sub,icon:'💬'};return`<div class="nqf-trending-item" onclick="NQForum.openSub('${sub}')">
            <span class="nqf-trending-num">${i+1}</span>
            <span class="nqf-trending-label">${info.icon} ${info.label}</span>
            <span class="nqf-trending-count">${cnt} posts</span>
          </div>`}).join('')}
        </div>
        <div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;overflow:hidden">
          <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">✍️ MOST ACTIVE AUTHORS</div>
          ${sortedUsers.map(([name,cnt],i)=>`<div class="nqf-lb-row" onclick="NQForum._openProfile('${esc(name)}')">
            <span class="nqf-lb-rank${i===0?' gold':i===1?' silver':i===2?' bronze':''}">${i+1}</span>
            <div style="width:24px;height:24px;border-radius:50%;background:${avatarColor(name)};display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#060910;flex-shrink:0">${ini(name)}</div>
            <span class="nqf-lb-name">${esc(name)}</span>
            <span class="nqf-lb-val">${cnt} posts</span>
          </div>`).join('')}
        </div>
      </div>`;
  },
};
G.Analytics=Analytics;
if(NQF)NQF._analytics=()=>Analytics.openGlobal();
if(NQF)NQF._subAnalytics=s=>Analytics.openSubforum(s);

/* ═══════════════════════════════════════════════════════════
   9. PREDICTION LEADERBOARD
═══════════════════════════════════════════════════════════ */
const Leaderboard={
  async open(){
    const sb=getSB();if(!sb)return;
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:900px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">🏆 Prediction Leaderboard</div>
        <div style="display:flex;gap:5px">
          <button class="nqf-ghost" onclick="Leaderboard._tab('rep',this)">Rep</button>
          <button class="nqf-ghost" onclick="Leaderboard._tab('winrate',this)">Win Rate</button>
          <button class="nqf-ghost" onclick="Leaderboard._tab('predictions',this)">Most Active</button>
        </div>
      </div>
      <div id="nqf-lb-content"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;
    this._tab('rep');
  },

  async _tab(type,btn){
    if(btn){document.querySelectorAll('.nqf-ghost').forEach(b=>b.style.borderColor='');btn.style.borderColor='var(--accent,#00d4aa)';}
    const sb=getSB();if(!sb)return;
    const c=$('nqf-lb-content');if(!c)return;
    c.innerHTML=`<div class="nqf-spin-wrap"><div class="nqf-spin"></div></div>`;

    let data;
    if(type==='rep'){
      const r=await sb.from('profiles').select('username,reputation,prediction_wins,prediction_total,prediction_rate').order('reputation',{ascending:false}).limit(20);
      data=r.data||[];
      c.innerHTML=`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;overflow:hidden">
        <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">🏆 TOP REPUTATION</div>
        ${data.map((u,i)=>`<div class="nqf-lb-row" onclick="NQForum._openProfile('${esc(u.username)}')">
          <span class="nqf-lb-rank${i===0?' gold':i===1?' silver':i===2?' bronze':''}">${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</span>
          <div style="width:28px;height:28px;border-radius:50%;background:${avatarColor(u.username)};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910">${ini(u.username)}</div>
          <span class="nqf-lb-name">${esc(u.username)}</span>
          ${u.prediction_total>0?`<span style="font-size:11px;color:var(--text3)">${Math.round((u.prediction_rate||0)*100)}% win rate</span>`:''}
          <span class="nqf-lb-val">${fmtNum(u.reputation||0)} rep</span>
        </div>`).join('')}
      </div>`;
    }else if(type==='winrate'){
      const r=await sb.from('profiles').select('username,reputation,prediction_wins,prediction_total,prediction_rate').gte('prediction_total',5).order('prediction_rate',{ascending:false}).limit(20);
      data=r.data||[];
      c.innerHTML=`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;overflow:hidden">
        <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">🎯 HIGHEST WIN RATE (min 5 predictions)</div>
        ${data.map((u,i)=>{const pct=Math.round((u.prediction_rate||0)*100);return`<div class="nqf-lb-row" onclick="NQForum._openProfile('${esc(u.username)}')">
          <span class="nqf-lb-rank${i===0?' gold':i===1?' silver':i===2?' bronze':''}">${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</span>
          <div style="width:28px;height:28px;border-radius:50%;background:${avatarColor(u.username)};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910">${ini(u.username)}</div>
          <span class="nqf-lb-name">${esc(u.username)}</span>
          <span style="font-size:11.5px;color:var(--text3)">${u.prediction_wins}W / ${u.prediction_total-u.prediction_wins}L</span>
          <span class="nqf-lb-val" style="color:${pct>=60?'var(--accent,#00d4aa)':'var(--red,#ff4d6d)'}">${pct}%</span>
        </div>`}).join('')}
      </div>`;
    }else{
      const r=await sb.from('profiles').select('username,reputation,prediction_total,prediction_wins').order('prediction_total',{ascending:false}).limit(20);
      data=r.data||[];
      c.innerHTML=`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;overflow:hidden">
        <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">📊 MOST PREDICTIONS</div>
        ${data.map((u,i)=>`<div class="nqf-lb-row" onclick="NQForum._openProfile('${esc(u.username)}')">
          <span class="nqf-lb-rank${i===0?' gold':i===1?' silver':i===2?' bronze':''}">${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</span>
          <div style="width:28px;height:28px;border-radius:50%;background:${avatarColor(u.username)};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910">${ini(u.username)}</div>
          <span class="nqf-lb-name">${esc(u.username)}</span>
          <span class="nqf-lb-val">${fmtNum(u.prediction_total||0)} predictions</span>
        </div>`).join('')}
      </div>`;
    }
  },
};
G.Leaderboard=Leaderboard;
if(NQF)NQF._leaderboard=()=>Leaderboard.open();

/* ═══════════════════════════════════════════════════════════
   10. POST SERIES (linked analysis threads)
═══════════════════════════════════════════════════════════ */
const Series={
  async load(seriesId){
    const sb=getSB();if(!sb)return[];
    const{data}=await sb.from('forum_posts').select('id,title,created_at,likes').eq('series_id',seriesId).order('series_order',{ascending:true});
    return data||[];
  },

  render(posts,currentId){
    if(!posts.length)return'';
    return`<div class="nqf-series-bar">
      <div class="nqf-series-label">📚 Part of a Series</div>
      <div class="nqf-series-items">
        ${posts.map((p,i)=>`<span class="nqf-series-item${p.id===currentId?' current':''}" onclick="NQForum.openPost(${p.id})" title="${esc(p.title)}">Part ${i+1}</span>`).join('')}
      </div>
    </div>`;
  },

  async createModal(postId){
    requireAuth(()=>{
      modal(`
        <div class="nqf-modal-title">📚 Create Series<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
        <div style="font-size:12.5px;color:var(--text2);margin-bottom:12px">Link multiple posts into a series (e.g. "NVDA Q1 → Q2 → Q3 DD")</div>
        <label class="nqf-lbl">Series Name</label>
        <input class="nqf-inp" id="nqf-series-name" placeholder="e.g. NVDA Quarterly DD Series"/>
        <label class="nqf-lbl">Series Order (1 = first)</label>
        <input type="number" class="nqf-inp" id="nqf-series-order" value="1" min="1"/>
        <div class="nqf-mfoot">
          <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
          <button class="nqf-nbtn" onclick="Series._save(${postId})">Create</button>
        </div>`,{});
    });
  },

  async _save(postId){
    const name=($('nqf-series-name')?.value||'').trim();const order=parseInt($('nqf-series-order')?.value||'1');
    if(!name)return;
    const sb=getSB();if(!sb)return;
    const seriesId='series_'+Date.now();
    await sb.from('forum_posts').update({series_id:seriesId,series_name:name,series_order:order}).eq('id',postId);
    document.querySelector('.nqf-modal-bd')?.remove();
    toast('📚 Series created!','success');
  },
};
G.Series=Series;

/* ═══════════════════════════════════════════════════════════
   11. RELATED POSTS
═══════════════════════════════════════════════════════════ */
const Related={
  async load(post){
    const sb=getSB();if(!sb)return[];
    const tags=(post.tags||[]).slice(0,3);
    let q=sb.from('forum_posts').select('id,title,likes,comment_count,created_at').eq('subforum',post.subforum).neq('id',post.id).order('likes',{ascending:false}).limit(5);
    if(tags.length)q=q.overlaps('tags',tags);
    const{data}=await q;
    return data||[];
  },

  render(posts){
    if(!posts.length)return'';
    return`<div class="nqf-related">
      <div class="nqf-related-title">Related Posts</div>
      ${posts.map(p=>`<div class="nqf-related-item" onclick="NQForum.openPost(${p.id})">
        <div class="nqf-related-ttl">${esc(p.title)}</div>
        <div class="nqf-related-meta">▲${p.likes||0} · 💬${p.comment_count||0}</div>
      </div>`).join('')}
    </div>`;
  },
};
G.Related=Related;

/* ═══════════════════════════════════════════════════════════
   12. USER BLOCKING
═══════════════════════════════════════════════════════════ */
const Block={
  _list:new Set(JSON.parse(localStorage.getItem('nqf_blocked')||'[]')),

  block(username){
    this._list.add(username);
    localStorage.setItem('nqf_blocked',JSON.stringify([...this._list]));
    // Hide all their content in current view
    document.querySelectorAll(`[data-author="${username}"]`).forEach(el=>{
      el.innerHTML=`<div class="nqf-blocked-msg" onclick="Block.unblock('${esc(username)}')">Content from @${esc(username)} (blocked) — click to show</div>`;
    });
    toast(`@${username} blocked. Their content is hidden.`,'info');
  },

  unblock(username){
    this._list.delete(username);
    localStorage.setItem('nqf_blocked',JSON.stringify([...this._list]));
    toast(`@${username} unblocked`,'info');
    // Reload page to show content
    location.reload();
  },

  isBlocked(username){return this._list.has(username);},

  filterComments(comments){return comments.filter(c=>!this.isBlocked(c.user_name));},
};
G.Block=Block;

/* ═══════════════════════════════════════════════════════════
   13. POST EDIT HISTORY
═══════════════════════════════════════════════════════════ */
const EditHistory={
  async open(postId){
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_post_edits').select('*').eq('post_id',postId).order('created_at',{ascending:false}).limit(10);
    const edits=data||[];
    modal(`
      <div class="nqf-modal-title">📝 Edit History<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      ${!edits.length?`<div class="nqf-empty"><div class="nqf-empty-ico">📝</div><div class="nqf-empty-t">No edits recorded</div></div>`:
      edits.map(e=>`<div class="nqf-edit-hist-item">
        <div class="nqf-edit-hist-time">${timeAgo(e.created_at)} by ${esc(e.edited_by)}</div>
        <div class="nqf-edit-hist-body"><strong>Title:</strong> ${esc(e.old_title||'')}</div>
        <div class="nqf-edit-hist-body" style="margin-top:4px">${esc((e.old_body||'').slice(0,200))}${(e.old_body||'').length>200?'…':''}</div>
      </div>`).join('')}`,{});
  },
};
G.EditHistory=EditHistory;

/* ═══════════════════════════════════════════════════════════
   14. OC CHALLENGE SYSTEM
═══════════════════════════════════════════════════════════ */
const OCChallenge={
  async openActive(){
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_oc_challenges').select('*').eq('active',true).order('created_at',{ascending:false}).limit(5);
    if(!data?.length)return;
    const container=document.getElementById('nqf-list');if(!container)return;
    const challengeHTML=data.map(c=>`<div class="nqf-oc-challenge">
      <div class="nqf-oc-ch-title">📢 OC Challenge: ${esc(c.title)}</div>
      <div class="nqf-oc-ch-desc">${esc(c.description)}</div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <button class="nqf-nbtn" onclick="NQForum.compose('${c.subforum}')">Accept Challenge</button>
        <span style="font-size:11.5px;color:var(--text3)">Expires: ${timeAgo(c.expires_at)}</span>
        ${c.reward?`<span style="font-size:11.5px;color:var(--yellow,#ffd166)">🏆 Reward: +${c.reward} rep</span>`:''}
      </div>
    </div>`).join('');
    container.insertAdjacentHTML('afterbegin',challengeHTML);
  },

  async create(){
    if(!isMod()){toast('Mod only','error');return;}
    modal(`
      <div class="nqf-modal-title">📢 Create OC Challenge<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <label class="nqf-lbl">Challenge Title</label>
      <input class="nqf-inp" id="nqf-oc-title" placeholder="e.g. Write a DD on a BIST small cap"/>
      <label class="nqf-lbl">Description</label>
      <textarea class="nqf-ta" id="nqf-oc-desc" placeholder="Details of the challenge…" style="min-height:80px"></textarea>
      <label class="nqf-lbl">Target Subforum</label>
      <select class="nqf-sel" id="nqf-oc-sub">
        ${Object.values(G.NQForum?._SM||{}).map(s=>`<option value="${s.id}">${s.icon} ${s.label}</option>`).join('')}
      </select>
      <label class="nqf-lbl">Reward (rep)</label>
      <input type="number" class="nqf-inp" id="nqf-oc-reward" value="50" min="0"/>
      <label class="nqf-lbl">Expires (days)</label>
      <input type="number" class="nqf-inp" id="nqf-oc-days" value="7" min="1"/>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
        <button class="nqf-nbtn" onclick="OCChallenge._save()">Create Challenge</button>
      </div>`,{});
  },

  async _save(){
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    const title=($('nqf-oc-title')?.value||'').trim();const desc=($('nqf-oc-desc')?.value||'').trim();
    const subforum=$('nqf-oc-sub')?.value;const reward=parseInt($('nqf-oc-reward')?.value||'50');const days=parseInt($('nqf-oc-days')?.value||'7');
    if(!title||!desc)return;
    const expires=new Date(Date.now()+days*24*60*60*1000).toISOString();
    await sb.from('forum_oc_challenges').insert({title,description:desc,subforum,reward,expires_at:expires,created_by:u.name||u.email,active:true});
    document.querySelector('.nqf-modal-bd')?.remove();
    toast('📢 Challenge created!','success');
  },
};
G.OCChallenge=OCChallenge;

/* ═══════════════════════════════════════════════════════════
   15. TRENDING SIDEBAR WIDGET
═══════════════════════════════════════════════════════════ */
const Trending={
  async buildWidget(){
    const sb=getSB();if(!sb)return null;
    const d24=new Date(Date.now()-24*60*60*1000).toISOString();
    const{data}=await sb.from('forum_posts').select('id,title,likes,comment_count,subforum').gte('created_at',d24).order('likes',{ascending:false}).limit(6);
    if(!data?.length)return null;
    const el=document.createElement('div');el.className='nqf-card';
    el.innerHTML=`<div class="nqf-card-head">🔥 Trending Today</div>
      ${data.map((p,i)=>`<div class="nqf-trending-item" onclick="NQForum.openPost(${p.id})">
        <span class="nqf-trending-num">${i+1}</span>
        <span class="nqf-trending-label" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.title.slice(0,40))}${p.title.length>40?'…':''}</span>
        <span class="nqf-trending-count">▲${p.likes||0}</span>
      </div>`).join('')}`;
    return el;
  },
};
G.Trending=Trending;

/* ═══════════════════════════════════════════════════════════
   16. SCHEDULED POSTS (mod only)
═══════════════════════════════════════════════════════════ */
const Scheduled={
  async checkAndPublish(){
    const sb=getSB();if(!sb||!isMod())return;
    const now=new Date().toISOString();
    const{data}=await sb.from('forum_posts').select('*').eq('scheduled',true).lte('publish_at',now).limit(10);
    if(!data?.length)return;
    for(const p of data){
      await sb.from('forum_posts').update({scheduled:false,publish_at:null,created_at:p.publish_at}).eq('id',p.id);
    }
    if(data.length)toast(`📅 ${data.length} scheduled post${data.length>1?'s':''} published`,'success');
  },

  async schedulePost(postId){
    if(!isMod()){toast('Mod only','error');return;}
    modal(`
      <div class="nqf-modal-title">📅 Schedule Post<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <label class="nqf-lbl">Publish At</label>
      <input type="datetime-local" class="nqf-inp" id="nqf-sched-dt"/>
      <div class="nqf-mfoot">
        <button class="nqf-ghost" onclick="this.closest('.nqf-modal-bd').remove()">Cancel</button>
        <button class="nqf-nbtn" onclick="Scheduled._save(${postId})">Schedule</button>
      </div>`,{});
  },

  async _save(postId){
    const dt=$('nqf-sched-dt')?.value;if(!dt){toast('Pick a date','error');return;}
    const sb=getSB();if(!sb)return;
    await sb.from('forum_posts').update({scheduled:true,publish_at:new Date(dt).toISOString()}).eq('id',postId);
    document.querySelector('.nqf-modal-bd')?.remove();
    toast('📅 Post scheduled!','success');
  },
};
G.Scheduled=Scheduled;
// Check scheduled posts on load
setTimeout(()=>Scheduled.checkAndPublish(),3000);

/* ═══════════════════════════════════════════════════════════
   17. POST VIEW COUNT CHART
═══════════════════════════════════════════════════════════ */
const ViewChart={
  async render(postId,containerId){
    const sb=getSB();if(!sb)return;
    const{data}=await sb.from('forum_post_views').select('created_at').eq('post_id',postId).gte('created_at',new Date(Date.now()-7*24*60*60*1000).toISOString());
    const container=document.getElementById(containerId);if(!container)return;
    const byDay={};(data||[]).forEach(v=>{const d=v.created_at.slice(0,10);byDay[d]=(byDay[d]||0)+1;});
    const days=Array.from({length:7},(_,i)=>{const d=new Date(Date.now()-i*24*60*60*1000);return d.toISOString().slice(0,10);}).reverse();
    const max=Math.max(...days.map(d=>byDay[d]||0),1);
    container.innerHTML=`<div style="padding:8px 0 4px">
      <div style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.6px;margin-bottom:5px">Views last 7 days</div>
      <div class="nqf-view-chart">
        ${days.map(d=>{const cnt=byDay[d]||0;const pct=Math.max(4,Math.round(cnt/max*100));return`<div class="nqf-view-bar" style="height:${pct}%" title="${d}: ${cnt} views"></div>`;}).join('')}
      </div>
      <div style="font-size:10px;color:var(--text3);text-align:center">${(data||[]).length} total views</div>
    </div>`;
  },
};
G.ViewChart=ViewChart;

/* ═══════════════════════════════════════════════════════════
   18. PERSONAL STATS PAGE
═══════════════════════════════════════════════════════════ */
const MyStats={
  async open(){
    const u=getUser();if(!u){toast('Sign in','error');return;}
    const sb=getSB();if(!sb)return;
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:900px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">📈 My Statistics</div>
      </div>
      <div id="nqf-mystats-content"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;

    const[profile,myPosts,myComments,myPreds]=await Promise.all([
      sb.from('profiles').select('*').eq('id',u.id).single(),
      sb.from('forum_posts').select('id,title,likes,dislikes,comment_count,created_at,subforum').eq('user_id',u.id).order('likes',{ascending:false}).limit(20),
      sb.from('forum_comments').select('id,score,created_at').eq('user_id',u.id).gte('created_at',new Date(Date.now()-30*24*60*60*1000).toISOString()),
      sb.from('forum_predictions').select('*').eq('user_id',u.id).order('created_at',{ascending:false}).limit(20),
    ]);

    const prof=profile.data||{};const posts=myPosts.data||[];const cmts=myComments.data||[];const preds=myPreds.data||[];
    const totalLikes=posts.reduce((s,p)=>s+(p.likes||0),0);const totalScore=cmts.reduce((s,c)=>s+(c.score||0),0);
    const resolved=preds.filter(p=>p.resolved);const wins=resolved.filter(p=>p.result==='win').length;
    const winRate=resolved.length?Math.round(wins/resolved.length*100):null;

    // Best and worst posts
    const sorted=[...posts].sort((a,b)=>(b.likes||0)-(a.likes||0));
    const best=sorted[0];const worst=sorted[sorted.length-1];

    const c=$('nqf-mystats-content');if(!c)return;
    c.innerHTML=`
      <div class="nqf-stat-grid">
        <div class="nqf-stat-box"><div class="nqf-stat-num" style="color:var(--accent)">${fmtNum(prof.reputation||0)}</div><div class="nqf-stat-lbl">Total Reputation</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${posts.length}</div><div class="nqf-stat-lbl">Posts</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${fmtNum(totalLikes)}</div><div class="nqf-stat-lbl">Post Likes</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num">${cmts.length}</div><div class="nqf-stat-lbl">Comments (30d)</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num" style="color:${totalScore>=0?'var(--accent,#00d4aa)':'var(--red,#ff4d6d)'}">${totalScore>=0?'+':''}${totalScore}</div><div class="nqf-stat-lbl">Comment Score (30d)</div></div>
        <div class="nqf-stat-box"><div class="nqf-stat-num" style="color:${winRate>=60?'var(--accent,#00d4aa)':winRate<=35?'var(--red,#ff4d6d)':'var(--text)'}">${winRate!==null?winRate+'%':'—'}</div><div class="nqf-stat-lbl">Prediction Win Rate</div></div>
      </div>

      ${best?`<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
        <div style="background:var(--bg2,#0d1117);border:1px solid rgba(0,212,170,.2);border-radius:10px;padding:14px">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--accent);margin-bottom:8px">⭐ Best Post</div>
          <div class="nqf-related-item" onclick="NQForum.openPost(${best.id})" style="padding:0;border:none"><div class="nqf-related-ttl">${esc(best.title)}</div></div>
          <div style="font-size:11.5px;color:var(--text3);margin-top:5px">▲${best.likes||0} · ${timeAgo(best.created_at)}</div>
        </div>
        ${worst&&worst.id!==best.id?`<div style="background:var(--bg2,#0d1117);border:1px solid rgba(255,77,109,.2);border-radius:10px;padding:14px">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--red,#ff4d6d);margin-bottom:8px">📉 Needs Work</div>
          <div class="nqf-related-item" onclick="NQForum.openPost(${worst.id})" style="padding:0;border:none"><div class="nqf-related-ttl">${esc(worst.title)}</div></div>
          <div style="font-size:11.5px;color:var(--text3);margin-top:5px">▲${worst.likes||0} · ${timeAgo(worst.created_at)}</div>
        </div>`:''}
      </div>`:''}

      ${preds.length?`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:10px;overflow:hidden">
        <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">📊 RECENT PREDICTIONS</div>
        ${preds.slice(0,10).map(p=>`<div class="nqf-perf-row">
          <span class="nqf-perf-ticker">$${esc(p.ticker)}</span>
          <span class="nqf-perf-dir ${p.direction}">${p.direction==='bull'?'🟢 Bull':'🔴 Bear'}</span>
          ${p.price_at_prediction?`<span style="font-size:10.5px;color:var(--text3)">@ $${parseFloat(p.price_at_prediction).toFixed(2)}</span>`:''}
          <span class="nqf-perf-result ${p.resolved?(p.result==='win'?'win':'loss'):'open'}">${p.resolved?(p.result==='win'?'✓ Win':'✗ Loss'):'⏳ Open'}</span>
          <span style="font-size:11px;color:var(--text3);margin-left:auto">${timeAgo(p.created_at)}</span>
        </div>`).join('')}
      </div>`:''}`;
  },
};
G.MyStats=MyStats;
if(NQF)NQF._myStats=()=>MyStats.open();

/* ═══════════════════════════════════════════════════════════
   19. KEYBOARD HOTKEY HINTS
═══════════════════════════════════════════════════════════ */
const HotkeyHints={
  _hints:[
    {key:'j/k',desc:'Navigate posts'},
    {key:'u/d',desc:'Vote selected'},
    {key:'/',desc:'Search'},
    {key:'c',desc:'New post'},
    {key:'s',desc:'Save post'},
    {key:'?',desc:'All shortcuts'},
    {key:'b',desc:'Go back'},
  ],
  show(key,desc){
    document.querySelectorAll('.nqf-hotkey-hint').forEach(e=>e.remove());
    const el=document.createElement('div');el.className='nqf-hotkey-hint';
    el.innerHTML=`<kbd style="background:var(--bg3,#131920);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:4px;padding:1px 6px;font-family:'JetBrains Mono',monospace;font-size:11px;margin-right:6px">${esc(key)}</kbd>${esc(desc)}`;
    document.body.appendChild(el);
    setTimeout(()=>{el.style.opacity='0';el.style.transition='opacity .3s';setTimeout(()=>el.remove(),300);},1500);
  },
};
G.HotkeyHints=HotkeyHints;

/* ═══════════════════════════════════════════════════════════
   20. PATCH NQForum — wire everything in
═══════════════════════════════════════════════════════════ */


// Sidebar extra items are now built into forum.js sidebar() directly

// Apply editor to compose modal when it opens
const _origCompose=NQF?.compose;
if(NQF&&_origCompose){
  NQF.compose=function(sub){
    _origCompose.call(this,sub);
    setTimeout(()=>{
      ['nqf-c-body',...Array.from(document.querySelectorAll('.nqf-ta')).map(t=>t.id).filter(Boolean)].forEach(id=>{
        if(id)Editor.build(id);
      });
      // Also add mention autocomplete to all textareas
      document.querySelectorAll('.nqf-ta,.nqf-cmt-input').forEach(ta=>{
        if(!ta.dataset.mentionSetup){
          ta.dataset.mentionSetup='1';
          ta.addEventListener('input',()=>{
            if(ta.value.slice(ta.selectionStart-1,ta.selectionStart)==='@'){
              setTimeout(()=>Mention.checkMention?.(ta.id),50);
            }
          });
        }
      });
    },100);
  };
}

// Build editor on comment input too
const _origViewPost2=NQF?.openPost;
if(NQF&&_origViewPost2){
  NQF.openPost=function(id){
    _origViewPost2.call(this,id);
    setTimeout(()=>{
      const cmtInp=$('nqf-cmt-inp');if(cmtInp&&!cmtInp.dataset.editorBuilt)Editor.build('nqf-cmt-inp');
      // Inject related posts and reactions
      if(G.NQForum._lastPost||true){
        setTimeout(async()=>{
          const post=G.ST?.post;if(!post)return;
          // Related posts
          const related=await Related.load(post);
          const cmtsBox=$('nqf-cmts-box');
          if(cmtsBox&&related.length){cmtsBox.insertAdjacentHTML('afterend',`<div class="nqf-detail-card" style="margin-top:10px">${Related.render(related)}</div>`);}
          // Series
          if(post.series_id){const series=await Series.load(post.series_id);const titleEl=document.querySelector('.nqf-detail-title');if(titleEl&&series.length)titleEl.insertAdjacentHTML('beforebegin',Series.render(series,post.id));}
          // Reactions
          await Reactions.inject(post.id,document.querySelector('.nqf-detail-actions'),'post');
        },300);
      }
    },200);
  };
}

// Wire save-to-collection on post cards
const _origPostCard=G.postCard||null; // may not be accessible directly
// Instead patch the detail actions to add collection save
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-save-collection]');
  if(btn){const postId=parseInt(btn.dataset.saveCollection);const title=btn.dataset.title;Collections.openModal(postId,title);}
});

// On subforum open, inject analytics link and trending
const _origOpenSub=NQF?.openSub;
if(NQF&&_origOpenSub){
  NQF.openSub=function(subId){
    _origOpenSub.call(this,subId);
  };
}

// Patch home view to show trending widget and OC challenges
const _origViewHome=NQF?.open;
if(NQF&&_origViewHome){
  NQF.open=function(){
    _origViewHome.call(this);
    setTimeout(async()=>{
      const rp=document.querySelector('.nqf-rp');
      if(rp){const tw=await Trending.buildWidget();if(tw)rp.insertBefore(tw,rp.firstChild);}
      // Check OC challenges
      await OCChallenge.openActive();
    },500);
  };
}

/* ═══════════════════════════════════════════════════════════
   SQL ADDITIONS FOR EXTENSIONS
   Add to forum_setup_v3.sql:

   create table forum_reactions(
     id bigint generated always as identity primary key,
     entity_id bigint not null,
     entity_type text not null default 'post',
     user_id uuid references auth.users(id) on delete cascade,
     emoji text not null,
     created_at timestamptz default now(),
     unique(entity_id,entity_type,user_id)
   );

   create table forum_user_flairs(
     user_id uuid references auth.users(id) on delete cascade,
     subforum text not null,
     flair text not null,
     updated_at timestamptz default now(),
     primary key(user_id,subforum)
   );

   create table forum_post_edits(
     id bigint generated always as identity primary key,
     post_id bigint references forum_posts(id) on delete cascade,
     edited_by text, old_title text, old_body text,
     created_at timestamptz default now()
   );

   create table forum_post_views(
     id bigint generated always as identity primary key,
     post_id bigint references forum_posts(id) on delete cascade,
     user_id uuid, ip_hash text, created_at timestamptz default now()
   );

   create table forum_oc_challenges(
     id bigint generated always as identity primary key,
     title text not null, description text, subforum text,
     reward int default 0, expires_at timestamptz,
     created_by text, active boolean default true,
     created_at timestamptz default now()
   );

   alter table forum_posts add column if not exists series_id text;
   alter table forum_posts add column if not exists series_name text;
   alter table forum_posts add column if not exists series_order int default 1;
   alter table forum_posts add column if not exists scheduled boolean default false;
   alter table forum_posts add column if not exists publish_at timestamptz;

   -- RLS for all new tables: public read, auth insert
   alter table forum_reactions enable row level security;
   create policy "Public read reactions" on forum_reactions for select using(true);
   create policy "Auth manage reactions" on forum_reactions for all using(auth.uid()=user_id);

   alter table forum_user_flairs enable row level security;
   create policy "Public read flairs" on forum_user_flairs for select using(true);
   create policy "Auth manage flairs" on forum_user_flairs for all using(auth.uid()=user_id);

   alter table forum_post_edits enable row level security;
   create policy "Public read edits" on forum_post_edits for select using(true);
   create policy "Auth insert edits" on forum_post_edits for insert with check(true);

   alter table forum_post_views enable row level security;
   create policy "Auth insert views" on forum_post_views for insert with check(true);
   create policy "Mod read views" on forum_post_views for select using(true);

   alter table forum_oc_challenges enable row level security;
   create policy "Public read challenges" on forum_oc_challenges for select using(true);
   create policy "Mod manage challenges" on forum_oc_challenges for all using(true);
═══════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════
   21. DARK / LIGHT / SYSTEM MODE TOGGLE
═══════════════════════════════════════════════════════════ */
const ThemeManager={
  _mode:localStorage.getItem('nqf_theme')||'dark',

  init(){
    this.apply(this._mode);
    // Listen for system preference changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',e=>{
      if(this._mode==='system')this.apply('system');
    });
  },

  apply(mode){
    this._mode=mode;localStorage.setItem('nqf_theme',mode);
    const isDark=mode==='dark'||(mode==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('light-mode',!isDark);
    document.documentElement.classList.toggle('dark-mode',isDark);
  },

  cycle(){
    const modes=['dark','light','system'];
    const next=modes[(modes.indexOf(this._mode)+1)%modes.length];
    this.apply(next);
    toast(`Theme: ${next.charAt(0).toUpperCase()+next.slice(1)} mode`,'info');
  },

  renderToggle(){
    const icons={dark:'🌙',light:'☀️',system:'💻'};
    return`<button onclick="ThemeManager.cycle()" title="Toggle theme: ${this._mode}" style="background:none;border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:7px;padding:4px 9px;cursor:pointer;font-size:14px;color:var(--text2,#8b96a3);transition:all .15s" onmouseover="this.style.borderColor='var(--accent,#00d4aa)'" onmouseout="this.style.borderColor='var(--border2,rgba(255,255,255,.13))'">
      ${icons[this._mode]||'🌙'}
    </button>`;
  },
};
G.ThemeManager=ThemeManager;
ThemeManager.init();

/* ═══════════════════════════════════════════════════════════
   22. NOTIFICATION CENTER (real-time via Supabase)
═══════════════════════════════════════════════════════════ */
const NotifCenter={
  _sub:null,
  _count:0,
  _panel:null,

  async init(){
    const u=getUser();if(!u)return;
    const sb=getSB();if(!sb)return;
    // Count unread
    const{count}=await sb.from('forum_notifications').select('id',{count:'exact'}).eq('user_id',u.id).eq('read',false);
    this._count=count||0;this._updateBadge();
    // Subscribe realtime
    this._sub=sb.channel(`notifs-${u.id}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'forum_notifications',filter:`user_id=eq.${u.id}`},payload=>{
        this._count++;this._updateBadge();
        if(payload.new)this._showToast(payload.new);
      }).subscribe();
  },

  _updateBadge(){
    document.querySelectorAll('#nqf-notif-badge').forEach(el=>{
      el.textContent=this._count>0?(this._count>99?'99+':String(this._count)):'';
      el.style.display=this._count>0?'flex':'none';
    });
  },

  _showToast(n){
    const msgs={reply:'💬 New reply to your post',mention:'@ You were mentioned',award:'🏅 You received an award',follow:'👤 Someone followed you'};
    toast(msgs[n.type]||'🔔 New notification','info');
  },

  async openPanel(){
    const u=getUser();if(!u){toast('Sign in','error');return;}
    const sb=getSB();if(!sb)return;
    // Mark all read
    await sb.from('forum_notifications').update({read:true}).eq('user_id',u.id).eq('read',false);
    this._count=0;this._updateBadge();
    const{data}=await sb.from('forum_notifications').select('*').eq('user_id',u.id).order('created_at',{ascending:false}).limit(50);
    const notifs=data||[];

    const m=modal(`
      <div class="nqf-modal-title">🔔 Notifications
        <div style="display:flex;align-items:center;gap:8px">
          <button class="nqf-ghost" style="font-size:11px;padding:3px 9px" onclick="NotifCenter._markAllRead()">Mark all read</button>
          <button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button>
        </div>
      </div>
      <div style="display:flex;gap:5px;margin-bottom:12px;flex-wrap:wrap">
        ${['all','reply','mention','award','follow'].map(t=>`<button class="nqf-ghost" style="font-size:11px;padding:3px 9px" onclick="NotifCenter._filterPanel('${t}',this)">${t==='all'?'All':t.charAt(0).toUpperCase()+t.slice(1)}</button>`).join('')}
      </div>
      <div id="nqf-notif-list">
        ${!notifs.length?`<div class="nqf-empty"><div class="nqf-empty-ico">🔔</div><div class="nqf-empty-t">All caught up!</div></div>`:''}
        ${notifs.map(n=>{
          const icons={reply:'💬',mention:'@',award:'🏅',follow:'👤'};
          const msgs={reply:'replied to your post',mention:'mentioned you',award:'gave you an award',follow:'started following you'};
          return`<div class="nqf-notif-item${n.read?'':' unread'}" data-type="${n.type}" onclick="${n.post_id?`this.closest('.nqf-modal-bd').remove();NQForum.openPost(${n.post_id})`:''}">
            <div style="display:flex;align-items:flex-start;gap:10px">
              <span style="font-size:18px;flex-shrink:0">${icons[n.type]||'🔔'}</span>
              <div style="flex:1;min-width:0">
                <div style="font-size:12.5px;font-weight:600;margin-bottom:2px"><strong>${esc(n.from_user||'Someone')}</strong> ${msgs[n.type]||'sent a notification'}</div>
                ${n.preview?`<div style="font-size:11.5px;color:var(--text2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(n.preview.slice(0,80))}</div>`:''}
                <div style="font-size:10.5px;color:var(--text3);margin-top:2px">${timeAgo(n.created_at)}</div>
              </div>
              ${!n.read?`<span style="width:8px;height:8px;border-radius:50%;background:var(--accent,#00d4aa);flex-shrink:0;margin-top:4px"></span>`:''}
            </div>
          </div>`;
        }).join('')}
      </div>`,{});
  },

  _filterPanel(type,btn){
    document.querySelectorAll('.nqf-modal-bd .nqf-ghost').forEach(b=>b.style.borderColor='');
    btn.style.borderColor='var(--accent,#00d4aa)';
    document.querySelectorAll('#nqf-notif-list .nqf-notif-item').forEach(el=>{
      el.style.display=(type==='all'||el.dataset.type===type)?'':'none';
    });
  },

  async _markAllRead(){
    const sb=getSB();const u=getUser();if(!sb||!u)return;
    await sb.from('forum_notifications').update({read:true}).eq('user_id',u.id);
    document.querySelectorAll('#nqf-notif-list .nqf-notif-item').forEach(el=>el.classList.remove('unread'));
    document.querySelectorAll('.nqf-notif-item span[style*="accent"]').forEach(el=>el.remove());
    toast('All notifications marked as read','info');
  },

  async send(toUserId,type,fromUser,postId,preview){
    const sb=getSB();if(!sb)return;
    await sb.from('forum_notifications').insert({user_id:toUserId,type,from_user:fromUser,post_id:postId,preview,read:false}).catch(()=>{});
  },

  destroy(){if(this._sub)try{getSB()?.removeChannel(this._sub);}catch{}this._sub=null;},
};
G.NotifCenter=NotifCenter;
setTimeout(()=>NotifCenter.init(),1000);
if(NQF)NQF._notifications=()=>NotifCenter.openPanel();

/* ═══════════════════════════════════════════════════════════
   23. INFINITE COMMENT LOADING (load more replies)
═══════════════════════════════════════════════════════════ */
const CommentLoader={
  _pageSize:20,
  _page:{},

  async loadMore(postId){
    const sb=getSB();if(!sb)return;
    this._page[postId]=(this._page[postId]||0)+1;
    const from=this._page[postId]*this._pageSize;
    const{data}=await sb.from('forum_comments').select('*').eq('post_id',postId).order('created_at',{ascending:true}).range(from,from+this._pageSize-1);
    if(!data?.length){toast('No more comments','info');return;}
    const existing=G.ST?.comments||[];G.ST&&(G.ST.comments=[...existing,...data]);
    const btn=$('nqf-load-more-cmts');if(btn)btn.remove();
    // Append new comments
    const list=$('nqf-cmt-list');if(!list)return;
    const byP={};[...existing,...data].filter(c=>c.parent_id).forEach(c=>{if(!byP[c.parent_id])byP[c.parent_id]=[];byP[c.parent_id].push(c);});
    data.filter(c=>!c.parent_id).forEach(c=>{
      const score=c.score||0;
      if(score<=-3){list.insertAdjacentHTML('beforeend',`<div class="nqf-ci-collapsed"><span class="nqf-ci-collapsed-lbl" onclick="NQForum._expandCmt(this,${JSON.stringify(JSON.stringify(c))},${JSON.stringify(JSON.stringify(byP[c.id]||[]))},0)">▶ Hidden (score: ${score})</span></div>`);}
      else list.insertAdjacentHTML('beforeend',G.cmtHTML?.(c,byP[c.id]||[],byP,0,postId)||'');
    });
    if(data.length===this._pageSize){list.insertAdjacentHTML('beforeend',`<button id="nqf-load-more-cmts" class="nqf-load-more" onclick="CommentLoader.loadMore(${postId})">Load more comments</button>`);}
  },
};
G.CommentLoader=CommentLoader;

/* ═══════════════════════════════════════════════════════════
   24. HOTKEYS EXPANDED + COMMAND PALETTE (Cmd+K)
═══════════════════════════════════════════════════════════ */
const CommandPalette={
  _open:false,
  _commands:[
    {label:'🏠 Go Home',          action:()=>NQF?.open()},
    {label:'🔍 Advanced Search',   action:()=>Search.open()},
    {label:'✍️ New Post',          action:()=>NQF?.compose()},
    {label:'🏆 Leaderboard',       action:()=>Leaderboard.open()},
    {label:'📊 Analytics',         action:()=>Analytics.openGlobal()},
    {label:'📁 My Collections',    action:()=>Collections.openPage()},
    {label:'📈 My Stats',          action:()=>MyStats.open()},
    {label:'🔔 Notifications',     action:()=>NotifCenter.openPanel()},
    {label:'🧘 Toggle Zen Mode',   action:()=>NQF?._zenMode?.()},
    {label:'⌨️ Keyboard Shortcuts',action:()=>NQF?._showShortcuts?.()},
    {label:'🌙 Toggle Theme',      action:()=>ThemeManager.cycle()},
    {label:'⚡ Flash Rooms',        action:()=>NQF?._flashRooms?.()},
    {label:'📡 My Feed',           action:()=>NQF?._myFeed?.()},
    {label:'🔖 Saved Posts',        action:()=>NQF?._bookmarks?.()},
    {label:'📚 Community Library',  action:()=>NQF?._library?.()},
    ...Object.values(G.SF||[]).flatMap?.(cat=>cat.subs?.map(s=>({label:`${s.icon} ${s.label}`,action:()=>NQF?.openSub?.(s.id)}))||[])||[],
  ],

  open(){
    if(this._open)return;this._open=true;
    const bd=document.createElement('div');bd.id='nqf-cmd-palette';
    bd.style.cssText='position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.8);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding-top:15vh;';
    bd.innerHTML=`<div style="background:var(--bg,#060910);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:14px;width:100%;max-width:560px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.6);">
      <div style="display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));">
        <span style="font-size:14px;color:var(--text3)">⌘</span>
        <input id="nqf-cmd-inp" placeholder="Type a command or search…" autocomplete="off" style="flex:1;background:none;border:none;outline:none;font-size:15px;color:var(--text,#e8edf2);font-family:'Sora',sans-serif;"/>
        <kbd style="font-size:10px;padding:2px 5px;border-radius:4px;border:1px solid var(--border2,rgba(255,255,255,.13));color:var(--text3);font-family:'JetBrains Mono',monospace">ESC</kbd>
      </div>
      <div id="nqf-cmd-results" style="max-height:360px;overflow-y:auto;padding:6px;"></div>
    </div>`;
    bd.onclick=e=>{if(e.target===bd)this.close();};
    document.body.appendChild(bd);
    this._renderResults('');
    const inp=$('nqf-cmd-inp');inp?.focus();
    inp?.addEventListener('input',e=>this._renderResults(e.target.value));
    inp?.addEventListener('keydown',e=>{
      const items=document.querySelectorAll('.nqf-cmd-item');const sel=document.querySelector('.nqf-cmd-item.selected');
      if(e.key==='ArrowDown'){e.preventDefault();const next=(sel?sel.nextElementSibling:items[0]);if(next){sel?.classList.remove('selected');next.classList.add('selected');next.scrollIntoView({block:'nearest'});}}
      else if(e.key==='ArrowUp'){e.preventDefault();const prev=(sel?sel.previousElementSibling:items[items.length-1]);if(prev){sel?.classList.remove('selected');prev.classList.add('selected');prev.scrollIntoView({block:'nearest'});}}
      else if(e.key==='Enter'){e.preventDefault();sel?.click()||document.querySelector('.nqf-cmd-item')?.click();}
      else if(e.key==='Escape')this.close();
    });
  },

  _renderResults(query){
    const res=$('nqf-cmd-results');if(!res)return;
    const q=(query||'').toLowerCase();
    const filtered=this._commands.filter(c=>c.label.toLowerCase().includes(q)).slice(0,12);
    res.innerHTML=filtered.length?filtered.map((c,i)=>`<div class="nqf-cmd-item${i===0?' selected':''}" onclick="CommandPalette.exec(${i});CommandPalette.close()" style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:8px;cursor:pointer;font-size:13.5px;color:var(--text2,#8b96a3);transition:all .1s;" onmouseover="document.querySelectorAll('.nqf-cmd-item').forEach(e=>e.classList.remove('selected'));this.classList.add('selected');this.style.background='var(--bg3,#131920)';this.style.color='var(--text,#e8edf2)';" onmouseout="this.style.background='';this.style.color='';">${esc(c.label)}</div>`).join(''):`<div style="padding:20px;text-align:center;color:var(--text3);font-size:13px">No commands found</div>`;
    // Style selected
    document.querySelector('.nqf-cmd-item.selected')?.setAttribute('style','display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:8px;cursor:pointer;font-size:13.5px;background:var(--bg3,#131920);color:var(--text,#e8edf2);');
  },

  exec(idx){
    const q=($('nqf-cmd-inp')?.value||'').toLowerCase();
    const filtered=this._commands.filter(c=>c.label.toLowerCase().includes(q));
    filtered[idx]?.action?.();
  },

  close(){this._open=false;$('nqf-cmd-palette')?.remove();},
};
G.CommandPalette=CommandPalette;
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();CommandPalette._open?CommandPalette.close():CommandPalette.open();}
  if(e.key==='Escape')CommandPalette.close();
});

/* ═══════════════════════════════════════════════════════════
   25. LIVE PRICE TICKER BAR (top of page, like Bloomberg)
═══════════════════════════════════════════════════════════ */
const TickerBar={
  _interval:null,
  _tickers:['NVDA','TSLA','AAPL','MSFT','META','SPY','BTC','GLD','DXY'],
  _prices:{},

  async build(){
    const existing=document.getElementById('nqf-ticker-bar');if(existing)return;
    const bar=document.createElement('div');bar.id='nqf-ticker-bar';
    bar.style.cssText='background:var(--bg2,#0d1117);border-bottom:1px solid var(--border,rgba(255,255,255,.07));padding:5px 0;overflow:hidden;white-space:nowrap;font-family:\'JetBrains Mono\',monospace;font-size:11.5px;position:sticky;top:0;z-index:200;';
    bar.innerHTML=`<div id="nqf-tb-inner" style="display:inline-flex;gap:0;animation:nqf-ticker-scroll 60s linear infinite;">
      ${this._tickers.map(t=>`<span class="nqf-tb-item" id="nqf-tb-${t}" style="padding:0 20px;border-right:1px solid var(--border,rgba(255,255,255,.07));color:var(--text2,#8b96a3)">$${t} —</span>`).join('')}
    </div>`;
    // Add scroll animation
    if(!document.getElementById('nqf-ticker-bar-style')){
      const style=document.createElement('style');style.id='nqf-ticker-bar-style';
      style.textContent=`@keyframes nqf-ticker-scroll{0%{transform:translateX(0);}100%{transform:translateX(-50%);}}#nqf-ticker-bar:hover #nqf-tb-inner{animation-play-state:paused;}`;
      document.head.appendChild(style);
    }
    // Duplicate for seamless loop
    bar.querySelector('#nqf-tb-inner').innerHTML+=bar.querySelector('#nqf-tb-inner').innerHTML;

    const root=$('nqf-root');if(root)root.parentNode?.insertBefore(bar,root);else document.body.prepend(bar);
    await this.refresh();
    this._interval=setInterval(()=>this.refresh(),30000);
  },

  async refresh(){
    const WRK=G.NQForum?._CFG?.WRK||'https://lively-rice-aea7nexqual-proxy.ertugrulkaymaz.workers.dev';
    for(const ticker of this._tickers){
      try{
        const r=await fetch(`${WRK}/price/${ticker}`);if(!r.ok)continue;
        const d=await r.json();const chg=d.chg||0;const price=(d.price||0).toFixed(2);
        const col=chg>=0?'var(--green,#00d4aa)':'var(--red,#ff4d6d)';
        const sign=chg>=0?'+':'';
        // Update both instances (duplicated for loop)
        document.querySelectorAll(`#nqf-tb-${ticker}`).forEach(el=>{
          el.innerHTML=`$${ticker} <span style="font-weight:700">$${price}</span> <span style="color:${col}">${sign}${chg.toFixed(2)}%</span>`;
          el.style.color='var(--text,#e8edf2)';
        });
        // Also update #nqf-tb-inner duplicate
        document.querySelectorAll(`[id="nqf-tb-${ticker}"]`).forEach(el=>{
          el.innerHTML=`$${ticker} <span style="font-weight:700">$${price}</span> <span style="color:${col}">${sign}${chg.toFixed(2)}%</span>`;
        });
      }catch{}
      await new Promise(r=>setTimeout(r,200)); // stagger requests
    }
  },

  destroy(){if(this._interval){clearInterval(this._interval);this._interval=null;}document.getElementById('nqf-ticker-bar')?.remove();},
};
G.TickerBar=TickerBar;
// Build ticker bar when forum opens
const _origOpen2=NQF?.open;if(NQF&&_origOpen2){NQF.open=function(){_origOpen2.call(this);TickerBar.build();};}

/* ═══════════════════════════════════════════════════════════
   26. POST DRAFTS (auto-save while composing)
═══════════════════════════════════════════════════════════ */
const Drafts={
  _key:'nqf_drafts',
  _timer:null,

  getAll(){return JSON.parse(localStorage.getItem(this._key)||'{}');},
  save(id,data){const all=this.getAll();all[id]=data;localStorage.setItem(this._key,JSON.stringify(all));},
  load(id){return this.getAll()[id]||null;},
  delete(id){const all=this.getAll();delete all[id];localStorage.setItem(this._key,JSON.stringify(all));},

  startAutoSave(){
    clearInterval(this._timer);
    this._timer=setInterval(()=>{
      const title=$('nqf-c-title')?.value;const body=$('nqf-c-body')?.value;const sub=$('nqf-c-sub')?.value;
      if(!title&&!body)return;
      const draftId='draft_'+Date.now().toString().slice(-6);
      this.save('current',{title,body,sub,type:G._selType,saved:new Date().toISOString()});
      // Show indicator
      let ind=$('nqf-draft-ind');
      if(!ind){ind=document.createElement('span');ind.id='nqf-draft-ind';ind.style.cssText='font-size:10.5px;color:var(--text3);margin-left:auto;';document.querySelector('.nqf-mfoot')?.prepend(ind);}
      ind.textContent=`Draft saved ${new Date().toLocaleTimeString()}`;
    },15000);
  },

  stopAutoSave(){clearInterval(this._timer);this._timer=null;},

  openDraftsModal(){
    const all=this.getAll();const drafts=Object.entries(all).filter(([k])=>k!=='current');
    modal(`
      <div class="nqf-modal-title">📝 Saved Drafts<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      ${!drafts.length?`<div class="nqf-empty"><div class="nqf-empty-ico">📝</div><div class="nqf-empty-t">No saved drafts</div></div>`:''}
      ${drafts.map(([id,d])=>`<div style="padding:10px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));cursor:pointer" onclick="Drafts._loadDraft('${id}')">
        <div style="font-size:13px;font-weight:600;margin-bottom:3px">${esc(d.title||'Untitled')}</div>
        <div style="font-size:11.5px;color:var(--text2)">${esc((d.body||'').slice(0,80))}${(d.body||'').length>80?'…':''}</div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:5px">
          <span style="font-size:10.5px;color:var(--text3)">${timeAgo(d.saved)}</span>
          <button class="nqf-ghost" style="font-size:10.5px;padding:2px 7px" onclick="event.stopPropagation();Drafts.delete('${id}');this.closest('.nqf-modal-bd').remove();Drafts.openDraftsModal()">Delete</button>
        </div>
      </div>`).join('')}`,{});
  },

  _loadDraft(id){
    const d=this.load(id);if(!d)return;
    document.querySelector('.nqf-modal-bd')?.remove();
    NQF?.compose?.(d.sub);
    setTimeout(()=>{
      const ti=$('nqf-c-title');const bo=$('nqf-c-body');
      if(ti)ti.value=d.title||'';if(bo)bo.value=d.body||'';
      if(d.type)NQF?._selType?.(d.type);
      toast('Draft loaded!','success');
    },200);
  },

  saveCurrent(){
    const title=$('nqf-c-title')?.value;const body=$('nqf-c-body')?.value;const sub=$('nqf-c-sub')?.value;
    if(!title&&!body){toast('Nothing to save','error');return;}
    const id='draft_'+Date.now();
    this.save(id,{title,body,sub,type:G._selType,saved:new Date().toISOString()});
    toast('📝 Draft saved!','success');
  },
};
G.Drafts=Drafts;

// Patch compose to start autosave and show drafts button
const _origCompose2=NQF?.compose;if(NQF&&_origCompose2){NQF.compose=function(sub){_origCompose2.call(this,sub);setTimeout(()=>{Drafts.startAutoSave();const footer=document.querySelector('.nqf-mfoot');if(footer){const db=document.createElement('button');db.className='nqf-ghost';db.style.cssText='font-size:11.5px;padding:4px 10px;margin-right:auto;';db.textContent='📝 Drafts';db.onclick=()=>Drafts.openDraftsModal();footer.prepend(db);}},150);};}

/* ═══════════════════════════════════════════════════════════
   27. IMAGE LIGHTBOX (click any forum image to expand)
═══════════════════════════════════════════════════════════ */
const Lightbox={
  open(src,alt=''){
    const overlay=document.createElement('div');overlay.id='nqf-lightbox';
    overlay.style.cssText='position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.92);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;cursor:zoom-out;';
    overlay.innerHTML=`<div style="position:relative;max-width:95vw;max-height:92vh;">
      <img src="${esc(src)}" alt="${esc(alt)}" style="max-width:95vw;max-height:90vh;border-radius:8px;object-fit:contain;"/>
      <button onclick="Lightbox.close()" style="position:absolute;top:-40px;right:0;background:none;border:none;font-size:24px;color:#fff;cursor:pointer;">✕</button>
      <a href="${esc(src)}" download target="_blank" style="position:absolute;bottom:-36px;right:0;font-size:11.5px;color:var(--accent,#00d4aa);">⬇️ Download</a>
    </div>`;
    overlay.onclick=e=>{if(e.target===overlay)this.close();};
    document.body.appendChild(overlay);
    document.addEventListener('keydown',this._esc,{once:true});
  },
  _esc(e){if(e.key==='Escape')Lightbox.close();},
  close(){$('nqf-lightbox')?.remove();},
};
G.Lightbox=Lightbox;
// Auto-attach to all forum images
document.addEventListener('click',e=>{
  const img=e.target.closest('#nqf-root img');
  if(img&&!img.dataset.noLightbox){e.preventDefault();Lightbox.open(img.src,img.alt);}
});

/* ═══════════════════════════════════════════════════════════
   28. SHARE MODAL (multiple share options)
═══════════════════════════════════════════════════════════ */
const ShareModal={
  open(postId,title){
    const url=`${location.origin}${location.pathname}#forum-post-${postId}`;
    const encoded=encodeURIComponent(url);const titleEnc=encodeURIComponent(title||'Check this out on Nexqual Forum');
    modal(`
      <div class="nqf-modal-title">🔗 Share Post<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <div style="background:var(--bg3,#131920);border-radius:8px;padding:9px 12px;margin-bottom:14px;display:flex;align-items:center;gap:8px;">
        <input style="flex:1;background:none;border:none;outline:none;font-size:12px;color:var(--text,#e8edf2);font-family:'JetBrains Mono',monospace;" value="${esc(url)}" readonly onclick="this.select()"/>
        <button class="nqf-nbtn" style="padding:5px 12px;font-size:11.5px" onclick="navigator.clipboard.writeText('${esc(url)}').then(()=>toast('Copied!','success'))">Copy</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <a href="https://twitter.com/intent/tweet?url=${encoded}&text=${titleEnc}" target="_blank" rel="noopener" class="nqf-ghost" style="text-align:center;text-decoration:none;padding:10px">🐦 Twitter / X</a>
        <a href="https://wa.me/?text=${titleEnc}%20${encoded}" target="_blank" rel="noopener" class="nqf-ghost" style="text-align:center;text-decoration:none;padding:10px">💬 WhatsApp</a>
        <a href="https://t.me/share/url?url=${encoded}&text=${titleEnc}" target="_blank" rel="noopener" class="nqf-ghost" style="text-align:center;text-decoration:none;padding:10px">✈️ Telegram</a>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encoded}" target="_blank" rel="noopener" class="nqf-ghost" style="text-align:center;text-decoration:none;padding:10px">💼 LinkedIn</a>
        <button class="nqf-ghost" style="padding:10px" onclick="navigator.share?.({title:'${esc(title||'')}',url:'${esc(url)}'})">📲 Native Share</button>
        <button class="nqf-ghost" style="padding:10px" onclick="Drafts.saveCurrent?.()">📧 Copy for Email</button>
      </div>`,{});
  },
};
G.ShareModal=ShareModal;
// Patch NQForum share
if(NQF)NQF._share=function(postId){const p=G.ST?.posts?.find(x=>x.id===postId)||G.ST?.post;ShareModal.open(postId,p?.title);};

/* ═══════════════════════════════════════════════════════════
   29. POST FLAGS & CONTENT WARNINGS
═══════════════════════════════════════════════════════════ */
const ContentWarning={
  WARNINGS:{
    loss_porn  :{label:'📉 Loss Porn',   color:'#ff4d6d',desc:'Contains significant trading losses'},
    dd_pending :{label:'🔬 DD Pending',  color:'#ffd166',desc:'Analysis not yet peer reviewed'},
    speculation:{label:'🔮 Speculation', color:'#a78bfa',desc:'Highly speculative, not investment advice'},
    macro_risk :{label:'🌍 Macro Risk',  color:'#ff6b35',desc:'Macro-sensitive analysis — read with global context'},
    earnings   :{label:'📊 Earnings',    color:'#0088ff',desc:'Earnings-related — high volatility expected'},
    breaking   :{label:'⚡ Breaking',    color:'#ff4d6d',desc:'Unverified breaking news'},
  },

  render(warnings){
    if(!warnings||!warnings.length)return'';
    return`<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px">
      ${warnings.map(w=>{const info=this.WARNINGS[w];if(!info)return'';return`<span style="font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:4px;background:${info.color}18;color:${info.color};border:1px solid ${info.color}33" title="${esc(info.desc)}">${info.label}</span>`;}).join('')}
    </div>`;
  },

  selector(){
    return`<div style="margin-bottom:12px">
      <div class="nqf-sf-label" style="margin-bottom:6px">Content Warnings (optional)</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${Object.entries(this.WARNINGS).map(([k,v])=>`<label style="display:flex;align-items:center;gap:4px;font-size:11.5px;cursor:pointer">
          <input type="checkbox" name="nqf-cw" value="${k}"/> <span style="color:${v.color}">${v.label}</span>
        </label>`).join('')}
      </div>
    </div>`;
  },

  getSelected(){
    return [...document.querySelectorAll('input[name="nqf-cw"]:checked')].map(el=>el.value);
  },
};
G.ContentWarning=ContentWarning;

/* ═══════════════════════════════════════════════════════════
   30. READING TIME ESTIMATOR
═══════════════════════════════════════════════════════════ */
function readingTime(text){
  const words=(text||'').split(/\s+/).filter(Boolean).length;
  const mins=Math.max(1,Math.ceil(words/200));
  return`${mins} min read`;
}
G.readingTime=readingTime;

/* ═══════════════════════════════════════════════════════════
   31. COPY CODE BUTTON (on code blocks)
═══════════════════════════════════════════════════════════ */
function attachCopyButtons(){
  document.querySelectorAll('.nqf-code-block:not([data-copy-attached])').forEach(el=>{
    el.dataset.copyAttached='1';el.style.position='relative';
    const btn=document.createElement('button');
    btn.textContent='Copy';btn.style.cssText='position:absolute;top:6px;right:8px;background:var(--bg2,#0d1117);border:1px solid var(--border2,rgba(255,255,255,.13));border-radius:5px;padding:2px 8px;font-size:10.5px;cursor:pointer;color:var(--text2,#8b96a3);font-family:\'Sora\',sans-serif;transition:all .15s;';
    btn.onclick=()=>{navigator.clipboard?.writeText(el.textContent.replace('Copy','').trim()).then(()=>{btn.textContent='Copied!';btn.style.color='var(--accent,#00d4aa)';setTimeout(()=>{btn.textContent='Copy';btn.style.color='';},2000);});};
    el.appendChild(btn);
  });
}
const _codeObserver=new MutationObserver(()=>attachCopyButtons());
_codeObserver.observe(document.body,{childList:true,subtree:true});

/* ═══════════════════════════════════════════════════════════
   32. BACK-TO-TOP SMOOTH SCROLL + PROGRESS BAR
═══════════════════════════════════════════════════════════ */
(function(){
  const style=document.createElement('style');
  style.textContent=`#nqf-progress-bar{position:fixed;top:0;left:0;height:2px;background:var(--accent,#00d4aa);z-index:9999;transition:width .1s linear;pointer-events:none;}`;
  document.head.appendChild(style);
  const bar=document.createElement('div');bar.id='nqf-progress-bar';bar.style.width='0%';document.body.appendChild(bar);
  window.addEventListener('scroll',()=>{
    const total=document.documentElement.scrollHeight-window.innerHeight;
    const pct=total>0?Math.round(window.scrollY/total*100):0;
    bar.style.width=pct+'%';
  },{passive:true});
})();

/* ═══════════════════════════════════════════════════════════
   33. SUBFORUM RULES SIDEBAR WIDGET
═══════════════════════════════════════════════════════════ */
const RulesWidget={
  render(subId){
    const info=G.NQForum?._SM?.[subId];if(!info?.rules?.length)return null;
    const el=document.createElement('div');el.className='nqf-card';
    el.innerHTML=`<div class="nqf-card-head">📋 ${esc(info.label)} Rules</div>
      ${info.rules.map((r,i)=>`<div style="display:flex;gap:8px;padding:8px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;color:var(--text2,#8b96a3);">
        <span style="width:20px;height:20px;border-radius:50%;background:var(--bg3,#131920);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;flex-shrink:0;color:var(--text,#e8edf2)">${i+1}</span>
        <span>${esc(r)}</span>
      </div>`).join('')}
    <div style="padding:8px 12px"><button class="nqf-ghost" style="width:100%;font-size:11.5px" onclick="NQForum._wiki?.('${subId}')">📖 View Full Wiki</button></div>`;
    return el;
  },
};
G.RulesWidget=RulesWidget;

/* ═══════════════════════════════════════════════════════════
   34. REAL-TIME COMMENT COUNT ON POST CARDS
       (Supabase Realtime subscription when viewing post list)
═══════════════════════════════════════════════════════════ */
const LiveCommentCount={
  _sub:null,

  subscribe(postIds){
    const sb=getSB();if(!sb||!postIds.length)return;
    if(this._sub){try{sb.removeChannel(this._sub);}catch{}this._sub=null;}
    this._sub=sb.channel('live-counts')
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'forum_comments'},(payload)=>{
        const postId=payload.new?.post_id;if(!postIds.includes(postId))return;
        // Find the comment count button for this post and increment
        document.querySelectorAll(`.nqf-act-btn[onclick*="openPost(${postId})"]`).forEach(btn=>{
          const match=btn.textContent.match(/\d+/);if(match){btn.textContent=`💬 ${parseInt(match[0])+1}`;}
        });
      })
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'forum_likes'},(payload)=>{
        const postId=payload.new?.post_id;if(!postIds.includes(postId))return;
        const scoreEl=document.getElementById(`nqf-score-${postId}`);
        if(scoreEl){const cur=parseInt(scoreEl.textContent)||0;scoreEl.textContent=cur+1;}
      })
      .subscribe();
  },

  unsubscribe(){
    const sb=getSB();if(!this._sub)return;
    try{sb?.removeChannel(this._sub);}catch{}this._sub=null;
  },
};
G.LiveCommentCount=LiveCommentCount;

/* ═══════════════════════════════════════════════════════════
   35. POST COMPACT SUMMARY (AI-powered via Nexqual API)
       One-sentence summary of long DD posts using Claude.
═══════════════════════════════════════════════════════════ */
const AISummary={
  _cache:{},

  async summarize(postId,body){
    if(this._cache[postId])return this._cache[postId];
    if(!body||body.length<200)return null;
    try{
      const r=await fetch('https://api.anthropic.com/v1/messages',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          model:'claude-sonnet-4-20250514',max_tokens:100,
          messages:[{role:'user',content:`Summarize this financial forum post in ONE sentence (max 20 words), focusing on the key investment thesis or insight. Post:\n\n${body.slice(0,2000)}`}],
        }),
      });
      const d=await r.json();const summary=d.content?.[0]?.text?.trim();
      if(summary){this._cache[postId]=summary;return summary;}
    }catch{}
    return null;
  },

  async injectButton(postId,body,container){
    if(!container||!body||body.length<300)return;
    const btn=document.createElement('button');
    btn.className='nqf-ghost';btn.style.cssText='font-size:11px;padding:3px 9px;margin-top:6px;';
    btn.innerHTML='✨ AI Summary';
    btn.onclick=async()=>{
      btn.textContent='Generating…';btn.disabled=true;
      const summary=await this.summarize(postId,body);
      if(summary){
        btn.remove();
        const box=document.createElement('div');
        box.style.cssText='background:rgba(0,212,170,.06);border:1px solid rgba(0,212,170,.2);border-radius:6px;padding:7px 10px;font-size:12px;color:var(--text2,#8b96a3);margin-top:6px;line-height:1.5;';
        box.innerHTML=`<span style="font-size:9.5px;font-weight:700;color:var(--accent,#00d4aa);text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:3px">✨ AI Summary</span>${esc(summary)}`;
        container.appendChild(box);
      }else{btn.textContent='✨ AI Summary';btn.disabled=false;toast('Could not generate summary','error');}
    };
    container.appendChild(btn);
  },
};
G.AISummary=AISummary;

/* ═══════════════════════════════════════════════════════════
   36. FOCUS MODE (distraction-free reading)
═══════════════════════════════════════════════════════════ */
const FocusMode={
  _active:false,

  toggle(){
    this._active=!this._active;
    if(this._active){
      document.querySelectorAll('.nqf-ls,.nqf-rp,#nqf-ticker-bar,#nqf-fab,#nqf-mobile-chat-btn').forEach(el=>{el.dataset.focusHidden='1';el.style.display='none';});
      document.querySelector('.nqf-wrap')?.style?.setProperty('grid-template-columns','1fr');
      toast('🎯 Focus Mode ON — press F to exit','info');
    }else{
      document.querySelectorAll('[data-focus-hidden]').forEach(el=>{delete el.dataset.focusHidden;el.style.display='';});
      document.querySelector('.nqf-wrap')?.style?.removeProperty('grid-template-columns');
      toast('Focus Mode off','info');
    }
  },
};
G.FocusMode=FocusMode;
document.addEventListener('keydown',e=>{
  if(e.key==='f'&&!e.ctrlKey&&!e.metaKey&&document.activeElement?.tagName!=='INPUT'&&document.activeElement?.tagName!=='TEXTAREA')FocusMode.toggle();
});

/* ═══════════════════════════════════════════════════════════
   37. WEEKLY DIGEST (email-style summary, shown in-app)
═══════════════════════════════════════════════════════════ */
const WeeklyDigest={
  async open(){
    const sb=getSB();if(!sb)return;
    const d7=new Date(Date.now()-7*24*60*60*1000).toISOString();
    const root=$('nqf-root');if(!root)return;
    root.innerHTML=`<div style="max-width:700px;margin:0 auto;padding:20px 14px 80px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <button class="nqf-ghost" onclick="NQForum.open()">← Forum</button>
        <div style="font-size:18px;font-weight:700;flex:1">📬 Weekly Digest</div>
        <div style="font-size:12px;color:var(--text3)">${new Date(Date.now()-7*24*60*60*1000).toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ${new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>
      </div>
      <div id="nqf-digest-content"><div class="nqf-spin-wrap"><div class="nqf-spin"></div></div></div>
    </div>`;

    const[topPosts,topCommented,newUsers]=await Promise.all([
      sb.from('forum_posts').select('id,title,likes,comment_count,user_name,subforum,created_at').gte('created_at',d7).order('likes',{ascending:false}).limit(5),
      sb.from('forum_posts').select('id,title,likes,comment_count,user_name,subforum,created_at').gte('created_at',d7).order('comment_count',{ascending:false}).limit(5),
      sb.from('profiles').select('username,reputation,created_at').gte('created_at',d7).order('created_at',{ascending:false}).limit(5),
    ]);

    const c=$('nqf-digest-content');if(!c)return;
    const section=(title,posts)=>`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;overflow:hidden;margin-bottom:14px">
      <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">${title}</div>
      ${(posts||[]).map((p,i)=>`<div class="nqf-lb-row" onclick="NQForum.openPost(${p.id})">
        <span class="nqf-lb-rank${i===0?' gold':i===1?' silver':i===2?' bronze':''}">${i+1}</span>
        <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.title)}</div><div style="font-size:11px;color:var(--text3)">${esc(p.user_name)} · ▲${p.likes||0} · 💬${p.comment_count||0}</div></div>
      </div>`).join('')}
    </div>`;

    c.innerHTML=`
      ${section('🏆 Most Liked This Week',topPosts.data)}
      ${section('💬 Most Discussed This Week',topCommented.data)}
      ${(newUsers.data||[]).length?`<div style="background:var(--bg2,#0d1117);border:1px solid var(--border,rgba(255,255,255,.07));border-radius:12px;overflow:hidden;margin-bottom:14px">
        <div style="padding:10px 14px;border-bottom:1px solid var(--border,rgba(255,255,255,.07));font-size:12px;font-weight:700;color:var(--text3)">🌱 New Members</div>
        ${(newUsers.data||[]).map(u=>`<div class="nqf-lb-row" onclick="NQForum._openProfile('${esc(u.username)}')">
          <div style="width:28px;height:28px;border-radius:50%;background:${avatarColor(u.username)};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#060910">${ini(u.username)}</div>
          <span style="flex:1;font-size:13px;font-weight:600">${esc(u.username)}</span>
          <span style="font-size:11.5px;color:var(--accent,#00d4aa)">${u.reputation||0} rep</span>
        </div>`).join('')}
      </div>`:''}
      <div style="text-align:center;padding:16px;font-size:12px;color:var(--text3)">
        Nexqual Forum Weekly Digest · <button class="nqf-ghost" style="font-size:11.5px;padding:3px 9px" onclick="NQForum.open()">View All Posts</button>
      </div>`;
  },
};
G.WeeklyDigest=WeeklyDigest;
if(NQF)NQF._digest=()=>WeeklyDigest.open();

/* ═══════════════════════════════════════════════════════════
   38. SPOILER SYNTAX IN LINKIFY (>!text!< reveal on click)
       Patch the main linkify function
═══════════════════════════════════════════════════════════ */
const _origLinkify=G.linkify;
if(typeof G.linkify==='function'){
  G.linkify=function(text){
    let h=_origLinkify(text);
    // >!spoiler!< syntax
    h=h.replace(/&gt;!(.+?)!&lt;/g,'<span class="nqf-spoiler" onclick="this.classList.toggle(\'open\')" title="Click to reveal spoiler">████ SPOILER ████</span>');
    h=h.replace(/>!(.+?)!</g,'<span class="nqf-spoiler" onclick="this.classList.toggle(\'open\')" title="Click to reveal spoiler">████ SPOILER ████</span>');
    return h;
  };
}

/* ═══════════════════════════════════════════════════════════
   39. KEYBOARD SHORTCUT OVERLAY (full list, press ?)
═══════════════════════════════════════════════════════════ */
const ShortcutOverlay={
  open(){
    modal(`
      <div class="nqf-modal-title">⌨️ Keyboard Shortcuts<button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 16px">
        ${[
          ['j / k','Next / Previous post'],['u / d','Upvote / Downvote'],
          ['s','Save / bookmark'],['c','New post'],
          ['/','Advanced search'],['?','This overlay'],
          ['b','Go back'],['h','Home'],
          ['f','Focus mode'],['Ctrl+K','Command palette'],
          ['Ctrl+B','Bold in editor'],['Ctrl+I','Italic in editor'],
          ['Ctrl+K','Insert link in editor'],['Tab','Indent in code block'],
          ['Esc','Close overlays'],['Enter','Submit in chat'],
        ].map(([k,d])=>`<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.05));">
          <kbd style="font-family:'JetBrains Mono',monospace;font-size:10.5px;padding:2px 7px;border-radius:4px;border:1px solid var(--border2,rgba(255,255,255,.13));background:var(--bg3,#131920);color:var(--text,#e8edf2);white-space:nowrap">${esc(k)}</kbd>
          <span style="font-size:12px;color:var(--text2,#8b96a3)">${esc(d)}</span>
        </div>`).join('')}
      </div>`,{wide:true});
  },
};
G.ShortcutOverlay=ShortcutOverlay;
if(NQF)NQF._showShortcuts=()=>ShortcutOverlay.open();

/* ═══════════════════════════════════════════════════════════
   40. WIRE SIDEBAR ADDITIONS
═══════════════════════════════════════════════════════════ */
// Sidebar items are managed in forum.js sidebar() function directly
// Extra items accessible via keyboard shortcuts or post detail pages

console.log('[NQF Extensions] v2.0 loaded — +20 features: ThemeManager, NotifCenter, CommentLoader, CommandPalette, TickerBar, Drafts, Lightbox, ShareModal, ContentWarning, ReadingTime, CopyButtons, ProgressBar, RulesWidget, LiveCommentCount, AISummary, FocusMode, WeeklyDigest, Spoilers, ShortcutOverlay, SidebarWired');

})(window);
