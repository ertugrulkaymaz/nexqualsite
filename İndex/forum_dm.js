/* ============================================================
   NEXQUAL FORUM — forum_dm.js
   Forum ↔ DM köprüsü.

   Bu dosya forum.js ve forum_extensions.js'den SONRA yüklenir.
   index.html'deki mevcut DM sistemine (startDMWith, nav, sb)
   bağlanarak forum içinden direkt mesaj göndermeyi sağlar.

   YÜKLEME SIRASI:
     <script src="forum.js"></script>
     <script src="forum_extensions.js"></script>
     <script src="forum_signal.js"></script>
     <script src="forum_dm.js"></script>   ← bu
============================================================ */
;(function(G){'use strict';

const NQF = G.NQForum;
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;'); }
function getSB(){ return G.sb || null; }
function getUser(){ return (G.S && G.S.user) ? G.S.user : null; }
function toast(msg, type='info'){ if(typeof G.toast==='function') G.toast(msg,type); }

/* ══════════════════════════════════════════════════════════
   1. FORUM PROFİL KARTINA DM BUTONU EKLE
   forum.js _openProfile() patch — "💬 Message" butonu
══════════════════════════════════════════════════════════ */
const _origOpenProfile = NQF?._openProfile;
if(NQF && _origOpenProfile){
  NQF._openProfile = function(username){
    _origOpenProfile.call(this, username);
    // Profil kartı DOM'a eklenince DM butonunu inject et
    setTimeout(()=>{
      const card = document.querySelector('.nqf-modal-card');
      if(!card) return;
      const u = getUser();
      // Kendi profilinde veya login değilse DM butonu gösterme
      if(!u || u.name === username || u.email?.split('@')[0] === username) return;
      if(card.querySelector('[data-dm-btn]')) return; // zaten eklendi
      const btn = document.createElement('button');
      btn.className = 'nqf-ghost';
      btn.dataset.dmBtn = '1';
      btn.style.cssText = 'width:100%;margin-top:6px;display:flex;align-items:center;justify-content:center;gap:6px;';
      btn.innerHTML = '✉️ Send Message';
      btn.onclick = () => ForumDM.startWith(username);
      card.appendChild(btn);
    }, 350);
  };
}

/* ══════════════════════════════════════════════════════════
   2. POST YAZAR ADININ YANINA DM BUTONU
   Post detail ve yorum listesinde yazar adına tıklayınca
   açılan context menu'ye DM seçeneği ekle
══════════════════════════════════════════════════════════ */
document.addEventListener('click', e => {
  // Sadece forum içi yazar adlarını yakala
  const authorEl = e.target.closest('.nqf-pc-author, .nqf-ci-author');
  if(!authorEl) return;
  const username = authorEl.textContent?.trim();
  if(!username || username.length < 2) return;
  const u = getUser();
  if(!u || u.name === username) return;

  // Context menu zaten açıksa kapat
  document.querySelectorAll('.nqf-author-ctx').forEach(m => m.remove());

  // Mini context menu
  const menu = document.createElement('div');
  menu.className = 'nqf-author-ctx';
  const rect = authorEl.getBoundingClientRect();
  menu.style.cssText = `
    position:fixed;
    left:${Math.min(rect.left, window.innerWidth - 180)}px;
    top:${rect.bottom + 4}px;
    z-index:1000;
    background:var(--bg,#060910);
    border:1px solid var(--border2,rgba(255,255,255,.13));
    border-radius:8px;
    padding:5px;
    box-shadow:0 8px 32px rgba(0,0,0,.6);
    min-width:160px;
  `;
  menu.innerHTML = `
    <div class="nqf-ctx-item" onclick="NQForum._openProfile('${esc(username)}');document.querySelectorAll('.nqf-author-ctx').forEach(m=>m.remove())">
      👤 View Profile
    </div>
    <div class="nqf-ctx-item" onclick="ForumDM.startWith('${esc(username)}');document.querySelectorAll('.nqf-author-ctx').forEach(m=>m.remove())">
      ✉️ Send Message
    </div>
    <div class="nqf-ctx-item" onclick="NQForum._follow('${esc(username)}','');document.querySelectorAll('.nqf-author-ctx').forEach(m=>m.remove())">
      ➕ Follow
    </div>
  `;
  document.body.appendChild(menu);
  // Dışarı tıklayınca kapat
  setTimeout(() => document.addEventListener('click', () => {
    menu.remove();
  }, { once: true }), 10);
});

/* ══════════════════════════════════════════════════════════
   3. FORUM INBOX MINI PANELİ
   Sağ panele veya sidebar'a forum içinden erişilebilen
   mini mesaj kutusu
══════════════════════════════════════════════════════════ */
const ForumDM = {
  _unreadCount: 0,
  _pollTimer: null,

  /* index.html'deki startDMWith fonksiyonunu kullanarak DM aç */
  startWith(username){
    const u = getUser();
    if(!u){ toast('Sign in to send messages', 'error'); return; }
    if(typeof G.startDMWith === 'function'){
      // index.html'deki mevcut DM sistemine köprü
      G.startDMWith(username);
      return;
    }
    // Fallback: doğrudan messages sayfasına yönlendir
    if(typeof G.nav === 'function'){
      G.nav('messages');
      // Mesajlar sayfası yüklenince konuşmayı aç
      setTimeout(async () => {
        const sb = getSB(); if(!sb) return;
        const { data: profile } = await sb
          .from('profiles').select('id,name').eq('name', username).single();
        if(!profile){ toast('User not found', 'error'); return; }
        if(typeof G.loadDMSidebar === 'function') G.loadDMSidebar();
        if(typeof G.openDMConvo === 'function') G.openDMConvo(profile.id, username);
      }, 300);
    }
  },

  /* Okunmamış mesaj sayısını çek */
  async fetchUnread(){
    const sb = getSB(); const u = getUser();
    if(!sb || !u) return 0;
    const { count } = await sb
      .from('messages')
      .select('id', { count: 'exact' })
      .eq('to_user_id', u.id)
      .eq('read', false);
    this._unreadCount = count || 0;
    this._updateBadges();
    return this._unreadCount;
  },

  _updateBadges(){
    const count = this._unreadCount;
    // index.html dm-badge
    const dmBadge = $('dm-badge');
    if(dmBadge) dmBadge.style.display = count > 0 ? 'block' : 'none';
    // Forum sidebar DM badge
    document.querySelectorAll('[data-dm-badge]').forEach(el => {
      el.textContent = count > 0 ? String(count > 99 ? '99+' : count) : '';
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  },

  /* Periyodik unread check başlat */
  startPolling(intervalMs = 30000){
    if(this._pollTimer) clearInterval(this._pollTimer);
    this.fetchUnread();
    this._pollTimer = setInterval(() => this.fetchUnread(), intervalMs);
  },

  stopPolling(){
    if(this._pollTimer){ clearInterval(this._pollTimer); this._pollTimer = null; }
  },

  /* Forum sidebar'a "Messages" linki ekle */
  injectSidebarLink(){
    const sidebar = document.querySelector('#nqf-root .nqf-ls .nqf-card');
    if(!sidebar || sidebar.querySelector('[data-dm-link]')) return;
    const u = getUser(); if(!u) return;

    const link = document.createElement('div');
    link.className = 'nqf-sl';
    link.dataset.dmLink = '1';
    link.style.cssText = 'position:relative;';
    link.innerHTML = `
      <span class="nqf-sl-ico">✉️</span>
      Messages
      <span data-dm-badge style="
        display:none;
        position:absolute;right:10px;top:50%;transform:translateY(-50%);
        min-width:16px;height:16px;border-radius:99px;
        background:#ff4d6d;color:#fff;font-size:9px;font-weight:700;
        align-items:center;justify-content:center;padding:0 3px;
      "></span>
    `;
    link.onclick = () => {
      if(typeof G.nav === 'function'){
        G.nav('messages');
        if(typeof G.loadDMSidebar === 'function')
          setTimeout(() => G.loadDMSidebar(), 200);
      }
    };

    // "Notifications" linkinin altına ekle
    const notifLink = sidebar.querySelector('[onclick*="_notifications"]');
    if(notifLink) notifLink.insertAdjacentElement('afterend', link);
    else sidebar.querySelector('.nqf-card-head')?.insertAdjacentElement('afterend', link);

    this._updateBadges();
  },

  /* Forum post detail sayfasında "Message Author" butonu */
  injectPostDetailDMBtn(post){
    const u = getUser();
    if(!u || !post || u.id === post.user_id) return;
    const actions = document.querySelector('.nqf-detail-actions');
    if(!actions || actions.querySelector('[data-dm-post-btn]')) return;
    const btn = document.createElement('button');
    btn.className = 'nqf-ghost';
    btn.dataset.dmPostBtn = '1';
    btn.innerHTML = '✉️ Message';
    btn.onclick = () => ForumDM.startWith(post.user_name);
    actions.appendChild(btn);
  },
};

G.ForumDM = ForumDM;

/* ══════════════════════════════════════════════════════════
   4. CONTEXT MENU STİLLERİ
══════════════════════════════════════════════════════════ */
(function(){
  if($('nqf-dm-styles')) return;
  const s = document.createElement('style');
  s.id = 'nqf-dm-styles';
  s.textContent = `
.nqf-author-ctx {
  animation: nqf-fade-in .15s ease;
}
.nqf-ctx-item {
  display:flex;align-items:center;gap:8px;
  padding:8px 12px;border-radius:6px;
  font-size:13px;color:var(--text2,#8b96a3);
  cursor:pointer;transition:all .1s;
  font-family:'Sora',sans-serif;
}
.nqf-ctx-item:hover {
  background:var(--bg3,#131920);
  color:var(--text,#e8edf2);
}
/* Forum içi DM bildirim balonu — sidebar link üstünde */
[data-dm-badge] {
  font-size:9px;font-weight:700;
}
  `;
  document.head.appendChild(s);
})();

/* ══════════════════════════════════════════════════════════
   5. PATCH — NQForum openPost ve open'a hook et
══════════════════════════════════════════════════════════ */
// Post detail'de DM butonu
const _origOpenPostDM = NQF?.openPost;
if(NQF && _origOpenPostDM){
  NQF.openPost = function(id){
    _origOpenPostDM.call(this, id);
    setTimeout(() => {
      const post = G.ST?.post;
      if(post) ForumDM.injectPostDetailDMBtn(post);
    }, 400);
  };
}

// Forum açıldığında sidebar linki ve polling başlat
const _origOpenDM = NQF?.open;
if(NQF && _origOpenDM){
  NQF.open = function(){
    _origOpenDM.call(this);
    setTimeout(() => ForumDM.injectSidebarLink(), 500);
    ForumDM.startPolling();
  };
}

// Subforum açıldığında da sidebar'ı kontrol et
const _origOpenSubDM = NQF?.openSub;
if(NQF && _origOpenSubDM){
  NQF.openSub = function(subId){
    _origOpenSubDM.call(this, subId);
    setTimeout(() => ForumDM.injectSidebarLink(), 500);
  };
}

/* ══════════════════════════════════════════════════════════
   6. FORUM NOTIFICATION SİSTEMİ — preview kolonu desteği
   forum_notifications tablosu preview kolonu yoksa
   güvenli fallback sağlar
══════════════════════════════════════════════════════════ */
const _origDbNotifications = G.dbNotifications;
// dbNotifications global değil ama forum.js içinde kullanılıyor.
// NotifCenter patch — preview kolonu olmasa da çalışır
if(G.NotifCenter){
  const _origOpenPanel = G.NotifCenter.openPanel?.bind(G.NotifCenter);
  if(_origOpenPanel){
    G.NotifCenter.openPanel = async function(){
      try{
        await _origOpenPanel();
      }catch(e){
        // Muhtemelen preview kolonu yok — fallback render
        console.warn('[ForumDM] NotifCenter fallback:', e);
        const sb = getSB(); const u = getUser();
        if(!sb || !u) return;
        await sb.from('forum_notifications').update({read:true}).eq('user_id', u.id).eq('read', false);
        const { data } = await sb
          .from('forum_notifications')
          .select('id,type,from_user,post_id,read,created_at')
          .eq('user_id', u.id)
          .order('created_at', {ascending: false})
          .limit(50);
        G.NotifCenter._count = 0;
        G.NotifCenter._updateBadge?.();
        // Basit modal göster
        if(typeof G.modal === 'function' || typeof modal === 'function'){
          const modalFn = G.modal || modal;
          const icons = {reply:'💬',mention:'@',award:'🏅',follow:'👤',reminder:'⏰',stake_result:'⚡'};
          const msgs = {reply:'replied to your post',mention:'mentioned you',award:'gave you an award',follow:'started following you',reminder:'Reminder: revisit this post',stake_result:'Stake resolved'};
          const notifs = data || [];
          modalFn(`
            <div class="nqf-modal-title">🔔 Notifications
              <button class="nqf-close" onclick="this.closest('.nqf-modal-bd').remove()">✕</button>
            </div>
            ${!notifs.length
              ? '<div class="nqf-empty"><div class="nqf-empty-ico">🔔</div><div class="nqf-empty-t">All caught up!</div></div>'
              : notifs.map(n => `
                <div class="nqf-notif-item${n.read?'':' unread'}"
                  onclick="${n.post_id ? `this.closest('.nqf-modal-bd').remove();NQForum.openPost(${n.post_id})` : ''}">
                  <div style="display:flex;align-items:flex-start;gap:10px">
                    <span style="font-size:18px;flex-shrink:0">${icons[n.type]||'🔔'}</span>
                    <div style="flex:1;min-width:0">
                      <div style="font-size:12.5px;font-weight:600;margin-bottom:2px">
                        <strong>${esc(n.from_user||'Someone')}</strong> ${msgs[n.type]||'sent a notification'}
                      </div>
                      <div style="font-size:10.5px;color:var(--text3);margin-top:2px">${timeAgo(n.created_at)}</div>
                    </div>
                    ${!n.read ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--accent,#00d4aa);flex-shrink:0;margin-top:4px"></span>' : ''}
                  </div>
                </div>
              `).join('')}
          `, {});
        }
      }
    };
  }
}

function timeAgo(d){
  if(!d) return '';
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if(s < 60) return `${s}s ago`;
  const m = Math.floor(s/60); if(m < 60) return `${m}m ago`;
  const hr = Math.floor(m/60); if(hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr/24)}d ago`;
}

/* ══════════════════════════════════════════════════════════
   7. FORUM POST VIEWS — güvenli view count
   forum_post_views tablosu yoksa hata vermeden çalışır
══════════════════════════════════════════════════════════ */
// forum.js setupIncrementViewCount'u override et — tablo yoksa silent fail
if(G.NQForum){
  const _safeIncrementView = async function(postId){
    const sb = getSB(); if(!sb) return;
    try{
      // Önce RPC dene (forum.js'in orijinal yöntemi)
      await sb.rpc('increment_view_count', { p_id: postId }).catch(()=>{});
      // Ayrıca forum_post_views tablosuna kaydet (analytics için)
      const u = getUser();
      const viewData = { post_id: postId, created_at: new Date().toISOString() };
      if(u) viewData.user_id = u.id;
      await sb.from('forum_post_views').insert(viewData).catch(()=>{
        // Tablo yoksa sessizce geç
      });
    }catch(e){
      // Hiçbir hata fırlatma
    }
  };
  // Global olarak erişilebilir yap
  G.safeIncrementView = _safeIncrementView;
}

/* ══════════════════════════════════════════════════════════
   8. INIT
══════════════════════════════════════════════════════════ */
// Kullanıcı giriş yaptığında polling'i başlat
setTimeout(() => {
  if(getUser()) ForumDM.startPolling(30000);
}, 1500);

console.log('[ForumDM] v1.0 loaded — DM bridge, sidebar link, post detail DM btn, notification fallback, safe view count');

})(window);
