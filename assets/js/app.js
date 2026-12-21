(function () {
  var d = document, de = d.documentElement;
  var tb = d.getElementById('themeBtn');
  function icon() { if (tb) tb.textContent = de.getAttribute('data-theme') === 'light' ? '\u263E' : '\u2600'; }
  icon();
  if (tb) tb.addEventListener('click', function () {
    var n = de.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    de.setAttribute('data-theme', n);
    try { localStorage.setItem('gv_theme_v2', n); } catch (e) {}
    icon();
  });

  // Easy-Games.io style collapsible sidebar (desktop) + slide-out drawer (mobile)
  var mb = d.getElementById('menuBtn'), nav = d.getElementById('mainNav');
  if (mb && nav) {
    try {
      if (window.innerWidth > 960 && localStorage.getItem('gv_side_collapsed') === '1') {
        d.body.classList.add('sidebar-collapsed');
        mb.setAttribute('aria-expanded', 'false');
      }
    } catch (e) {}
    mb.addEventListener('click', function () {
      if (window.innerWidth <= 960) {
        var o = nav.classList.toggle('open');
        mb.setAttribute('aria-expanded', o ? 'true' : 'false');
      } else {
        var c = d.body.classList.toggle('sidebar-collapsed');
        mb.setAttribute('aria-expanded', c ? 'false' : 'true');
        try { localStorage.setItem('gv_side_collapsed', c ? '1' : '0'); } catch (e) {}
      }
    });
    d.addEventListener('click', function (e) {
      if (window.innerWidth <= 960 && nav.classList.contains('open')) {
        if (!nav.contains(e.target) && e.target !== mb && !mb.contains(e.target)) {
          nav.classList.remove('open');
          mb.setAttribute('aria-expanded', 'false');
        }
      }
    });
  }

  // Highlight active sidebar link
  if (nav) {
    var cur = window.location.pathname.replace(/\/+$/, '') || '/';
    nav.querySelectorAll('a.side-link').forEach(function (a) {
      var href = (a.getAttribute('href') || '').replace(/\/+$/, '') || '/';
      if (href === cur || (href !== '/' && cur.indexOf(href + '/') === 0)) {
        a.classList.add('active');
      }
    });
  }

  // broken thumbnail fallback
  d.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && !t.dataset.fb) {
      t.dataset.fb = 1;
      var base = (d.querySelector('link[rel=stylesheet]') || {}).href || '';
      t.src = base.replace(/assets\/css\/.*$/, 'assets/img/placeholder.svg');
    }
  }, true);

  // Favorites & Recently Played storage helpers
  function readList(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function writeList(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr.slice(0, 40))); } catch (e) {}
  }
  function readObj(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '{}');
      return v && typeof v === 'object' ? v : {};
    } catch (e) { return {}; }
  }
  function writeObj(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {}
  }

  var favBtn = d.getElementById('button-favorites');
  var sideRecentBtn = d.getElementById('sideRecentBtn');
  var recentBarBtn = d.getElementById('recentBarBtn');
  var randomBtn = d.getElementById('randomGameBtn');
  var recentTopThumbs = d.getElementById('recentTopThumbs');
  var favDrawer = d.getElementById('panel-favorites');
  var favBackdrop = d.getElementById('favBackdrop');
  var closeFav = d.getElementById('closeFavorites');
  var favListEl = d.getElementById('favDrawerList');
  var favBadge = d.getElementById('favCountBadge');
  var activeTab = 'fav';

  function updateFavBadge() {
    if (!favBadge) return;
    var favs = readList('gv_favorites');
    if (favs.length > 0) {
      favBadge.textContent = favs.length > 99 ? '99+' : String(favs.length);
      favBadge.hidden = false;
    } else {
      favBadge.hidden = true;
    }
  }
  updateFavBadge();

  function renderDrawer() {
    if (!favListEl) return;
    var items = readList(activeTab === 'recent' ? 'gv_recent' : 'gv_favorites');
    if (!items.length) {
      favListEl.innerHTML = '<div class="fav-empty">' +
        (activeTab === 'recent' ? 'No recently played games yet. Click any game to start playing!' : 'No favorite games yet. Click &#10084; Favorite on any game page!') +
        '</div>';
      return;
    }
    favListEl.innerHTML = items.map(function (g) {
      var slug = String(g.slug || '').replace(/"/g, '&quot;');
      var title = String(g.title || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      var thumb = String(g.thumb || '').replace(/"/g, '&quot;');
      return '<a class="fav-item" href="/game/' + slug + '">' +
        '<img src="' + thumb + '" alt="" loading="lazy">' +
        '<span><b>' + title + '</b><small>Play now &rarr;</small></span>' +
        '</a>';
    }).join('');
  }

  function openDrawer(tab) {
    if (!favDrawer || !favBackdrop) return;
    if (tab) activeTab = tab;
    favDrawer.querySelectorAll('.fav-tab').forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-tab') === activeTab);
    });
    renderDrawer();
    favDrawer.hidden = false;
    favBackdrop.hidden = false;
    setTimeout(function () { favDrawer.classList.add('open'); }, 10);
  }
  function closeDrawer() {
    if (!favDrawer || !favBackdrop) return;
    favDrawer.classList.remove('open');
    setTimeout(function () { favDrawer.hidden = true; favBackdrop.hidden = true; }, 180);
  }

  if (favBtn) favBtn.addEventListener('click', function () { openDrawer('fav'); });
  if (sideRecentBtn) sideRecentBtn.addEventListener('click', function () { openDrawer('recent'); });
  if (recentBarBtn) recentBarBtn.addEventListener('click', function () { openDrawer('recent'); });
  if (randomBtn) {
    randomBtn.addEventListener('click', function () {
      var cards = d.querySelectorAll('a.card[href^="/game/"], a.hero-card[href^="/game/"]');
      if (cards.length) {
        var pick = cards[Math.floor(Math.random() * cards.length)];
        window.location.href = pick.getAttribute('href');
      } else {
        window.location.href = '/games';
      }
    });
  }
  if (recentTopThumbs) {
    var recList = readList('gv_recent');
    if (recList.length) {
      recentTopThumbs.innerHTML = recList.slice(0, 6).map(function (g) {
        var slug = String(g.slug || '').replace(/"/g, '&quot;');
        var title = String(g.title || '').replace(/"/g, '&quot;');
        var thumb = String(g.thumb || '').replace(/"/g, '&quot;');
        return '<a class="recent-mini" href="/game/' + slug + '" title="' + title + '"><img src="' + thumb + '" alt="" loading="lazy"></a>';
      }).join('');
    }
  }
  if (closeFav) closeFav.addEventListener('click', closeDrawer);
  if (favBackdrop) favBackdrop.addEventListener('click', closeDrawer);
  if (favDrawer) {
    favDrawer.querySelectorAll('.fav-tab').forEach(function (t) {
      t.addEventListener('click', function () {
        activeTab = t.getAttribute('data-tab') || 'fav';
        favDrawer.querySelectorAll('.fav-tab').forEach(function (x) {
          x.classList.toggle('active', x === t);
        });
        renderDrawer();
      });
    });
  }

  // Back to top button
  var btt = d.getElementById('backToTop');
  if (btt) {
    window.addEventListener('scroll', function () {
      btt.hidden = window.scrollY < 420;
    }, { passive: true });
    btt.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Infinite scroll & Load More for all 41,600+ games
  var infGrid = d.getElementById('infiniteGrid');
  var loadMoreBtn = d.getElementById('loadMoreBtn');
  if (infGrid) {
    var loadingMore = false;
    function esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function loadNextPage() {
      if (loadingMore || infGrid.getAttribute('data-has-more') !== '1') return;
      loadingMore = true;
      if (loadMoreBtn) loadMoreBtn.textContent = 'Loading games...';
      var nextPg = (parseInt(infGrid.getAttribute('data-page') || '1', 10) || 1) + 1;
      var apiBase = infGrid.getAttribute('data-api') || '/api/games?sort=new';
      var sep = apiBase.indexOf('?') >= 0 ? '&' : '?';
      fetch(apiBase + sep + 'page=' + nextPg + '&limit=36')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && Array.isArray(data.items) && data.items.length) {
            var frag = d.createDocumentFragment();
            data.items.forEach(function (g) {
              var a = d.createElement('a');
              a.className = 'card';
              a.href = '/game/' + g.slug;
              a.setAttribute('data-slug', g.slug);
              a.setAttribute('data-title', g.title);
              a.setAttribute('data-thumb', g.thumb);
              var badge = g.vip ? '<span class="eg-badge eg-badge-vip">VIP</span>' : '';
              a.innerHTML = '<span class="card-img"><img loading="lazy" decoding="async" width="512" height="288" src="' + esc(g.thumb) + '" alt="' + esc(g.title) + '">' + badge + '<span class="card-shade"></span><span class="card-title">' + esc(g.title) + '</span><span class="card-play">&#9654;</span></span>';
              frag.appendChild(a);
            });
            infGrid.appendChild(frag);
            infGrid.setAttribute('data-page', String(nextPg));
          }
          infGrid.setAttribute('data-has-more', data && data.hasMore ? '1' : '0');
          if (loadMoreBtn) {
            if (data && data.hasMore) loadMoreBtn.textContent = 'Load More Games';
            else loadMoreBtn.style.display = 'none';
          }
          loadingMore = false;
        })
        .catch(function () {
          loadingMore = false;
          if (loadMoreBtn) loadMoreBtn.textContent = 'Load More Games';
        });
    }
    if (loadMoreBtn) loadMoreBtn.addEventListener('click', loadNextPage);
    window.addEventListener('scroll', function () {
      if (infGrid.getAttribute('data-has-more') !== '1' || loadingMore) return;
      var rect = infGrid.getBoundingClientRect();
      if (rect.bottom <= window.innerHeight + 600) loadNextPage();
    }, { passive: true });
  }

  // Game player + Like / Dislike / Favorite / Theater / Fullscreen
  var p = d.getElementById('player'), play = d.getElementById('playBtn');
  var pbar = d.querySelector('.player-bar[data-slug]');
  if (pbar) {
    var gData = {
      slug: pbar.getAttribute('data-slug'),
      title: pbar.getAttribute('data-title'),
      thumb: pbar.getAttribute('data-thumb')
    };
    if (gData.slug) {
      var rec = readList('gv_recent').filter(function (x) { return x.slug !== gData.slug; });
      rec.unshift(gData);
      writeList('gv_recent', rec);
    }

    var addFavBtn = d.getElementById('addFavoritesGame');
    function syncFavBtn() {
      if (!addFavBtn) return;
      var favs = readList('gv_favorites');
      var isFav = favs.some(function (x) { return x.slug === gData.slug; });
      addFavBtn.classList.toggle('active', isFav);
      addFavBtn.innerHTML = isFav ? '&#10084; Favorited' : '&#10084; Favorite';
    }
    syncFavBtn();
    if (addFavBtn) {
      addFavBtn.addEventListener('click', function () {
        var favs = readList('gv_favorites');
        var idx = favs.findIndex(function (x) { return x.slug === gData.slug; });
        if (idx >= 0) favs.splice(idx, 1);
        else favs.unshift(gData);
        writeList('gv_favorites', favs);
        syncFavBtn();
        updateFavBadge();
      });
    }

    var likeBtn = d.getElementById('likeGame'), dislikeBtn = d.getElementById('dislikeGame'), likeCnt = d.getElementById('likeCount');
    if (likeBtn && dislikeBtn) {
      var votes = readObj('gv_votes');
      var seedLikes = 12 + (gData.slug.length * 7) % 85;
      function syncVotes() {
        var v = votes[gData.slug] || 0;
        likeBtn.classList.toggle('active', v === 1);
        dislikeBtn.classList.toggle('active', v === -1);
        if (likeCnt) likeCnt.textContent = String(seedLikes + (v === 1 ? 1 : 0));
      }
      syncVotes();
      likeBtn.addEventListener('click', function () {
        votes[gData.slug] = votes[gData.slug] === 1 ? 0 : 1;
        writeObj('gv_votes', votes);
        syncVotes();
      });
      dislikeBtn.addEventListener('click', function () {
        votes[gData.slug] = votes[gData.slug] === -1 ? 0 : -1;
        writeObj('gv_votes', votes);
        syncVotes();
      });
    }

    var expBtn = d.getElementById('expandBtn');
    var layout = d.querySelector('.game-layout');
    if (expBtn && layout) {
      expBtn.addEventListener('click', function () {
        var on = layout.classList.toggle('theater');
        expBtn.classList.toggle('active', on);
      });
    }
  }

  if (p && play) {
    var cover = p.querySelector('.cover');
    var bridgeReady = false;
    var activeAppId = p.getAttribute('data-vip-id') || '';

    function ensureVipBridge() {
      if (bridgeReady) return;
      bridgeReady = true;
      var isMob = window.innerWidth <= 900 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      var devType = isMob ? 'mobile' : 'desktop';
      function readStore(key, fallback) {
        try {
          var v = localStorage.getItem(key);
          return v ? JSON.parse(v) : fallback;
        } catch (_) { return fallback; }
      }
      function writeStore(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
      }
      function replyTo(target, payload) {
        if (!target || typeof target.postMessage !== 'function') return;
        try { target.postMessage(payload, '*'); } catch (_) {}
      }
      function buildEnv() {
        var nowMs = Date.now();
        return {
          APP_VERSION: '2.0.0',
          app: { id: String(activeAppId || '') },
          browser: { lang: 'en' },
          clid: null,
          i18n: { lang: 'en', tld: 'com' },
          isStickyBannerEnabled: false,
          isWorldWide: true,
          isYandexApp: false,
          isTelegram: false,
          useLSWrapperWithLoad: true,
          parentTimeOrigin: (typeof performance !== 'undefined' && performance.timeOrigin) ? performance.timeOrigin : nowMs,
          serverTime: nowMs,
          sdkBackendURL: 'https://games-sdk.playhop.com/games/api/sdk/v1',
          multiplayer: { inviteParams: null, isInstantMultiplayer: false },
          data: { baseUrl: '' },
          params: { payload: '' },
          payload: '',
          request: { expBoxesCrypted: '', experiments: '' },
          serviceName: 'playhop',
          serviceHostname: 'playhop',
          moneyCodeSymbol: 'HOP'
        };
      }
      function buildOptions() {
        return {
          deviceType: devType,
          hasAuth: false,
          partnerId: '',
          rewardedVideoPartnerId: '',
          features: { LoadingAPI: true, GameplayAPI: true },
          signed: false,
          advBlocks: {
            desktop: { fullscreen: { blockID: '' }, rewarded: { blockID: '' } },
            mobile: { fullscreen: { blockID: '' }, rewarded: { blockID: '' } },
            fullscreen: 'R-I-320442-1',
            fullscreen_landscape: 'R-I-320442-1'
          },
          screen: { fullscreen: false, orientation: { value: null, lock: true } },
          adv: {}
        };
      }
      window.addEventListener('message', function (ev) {
        if (!ev || ev.source === window) return;
        var f = p.querySelector('iframe');
        var targetWin = ev.source || (f && f.contentWindow);
        if (!targetWin) return;
        var raw = ev.data;
        if (typeof raw === 'string') {
          try { raw = JSON.parse(raw); } catch (_) { return; }
          if (raw && raw.source === 'YandexGamesSDK' && raw.actionName === 'GET_IFRAME_ORIGIN_SRC' && raw.messageId) {
            replyTo(targetWin, JSON.stringify({ messageId: raw.messageId, payload: f ? f.src : '' }));
            return;
          }
        }
        if (!raw || typeof raw !== 'object' || raw.source !== 'YandexGamesSDK') return;
        var t = raw.type, act = raw.action, reqData = raw.data || {}, data = {};
        var lsKey = 'gvo_ls_' + String(activeAppId || '0');
        var pDataKey = 'gvo_pdata_' + String(activeAppId || '0');
        var pStatsKey = 'gvo_pstats_' + String(activeAppId || '0');
        if (t === 'local-storage') {
          var lsMap = readStore(lsKey, {});
          if (act === 'get-all') {
            data = lsMap;
            if (!raw.messageId) {
              replyTo(targetWin, { source: 'YandexGamesSDK', type: 'local-storage', action: 'get-all', data: lsMap });
              return;
            }
          } else if (act === 'get' && reqData.key != null) {
            var kStr = String(reqData.key);
            data = { value: Object.prototype.hasOwnProperty.call(lsMap, kStr) ? lsMap[kStr] : null };
          } else if (act === 'set' && reqData.key != null) {
            lsMap[String(reqData.key)] = String(reqData.value == null ? '' : reqData.value);
            writeStore(lsKey, lsMap);
          } else if (act === 'del' && reqData.key != null) {
            delete lsMap[String(reqData.key)];
            writeStore(lsKey, lsMap);
          } else if (act === 'clear') {
            writeStore(lsKey, {});
          } else if (act === 'backup' && reqData && typeof reqData === 'object') {
            writeStore(lsKey, reqData);
          }
          if (!raw.messageId) return;
        }
        if (!raw.messageId) return;
        if (t === 'environment' && act === 'get') {
          var envObj = buildEnv();
          var optsObj = buildOptions();
          if (raw.params && raw.params.withOptions) {
            data = { enviroment: envObj, environment: envObj, options: optsObj };
          } else {
            data = envObj;
          }
        } else if (t === 'options' && act === 'get') {
          data = buildOptions();
        } else if (t === 'guard') {
          data = { result: true };
        } else if (t === 'varioqub' || t === 'flags') {
          data = t === 'flags' ? { flags: {} } : {};
        } else if (t === 'features' || t === 'loading-api' || t === 'gameplay-api') {
          data = { ok: true };
        } else if (t === 'server-time') {
          var nowT = Date.now();
          data = { serverTime: nowT, time: nowT };
        } else if (t === 'device-info') {
          data = { type: devType };
        } else if (t === 'safe-area') {
          data = { top: 0, right: 0, bottom: 0, left: 0 };
        } else if (t === 'multiplayer') {
          data = { sessions: [], roomId: null, inviteParams: null, isInstantMultiplayer: false };
        } else if (t === 'auth') {
          data = { hasAuth: false };
        } else if (t === 'player') {
          if (act === 'fetch' || act === 'get' || !act) {
            data = {
              data: {
                scopePermissions: { avatar: 'forbid', public_name: 'forbid' },
                uniqueID: 'gvo_guest',
                publicName: 'Player',
                mode: 'lite',
                authorized: false
              },
              signature: ''
            };
          } else if (act === 'get-data') {
            data = { data: readStore(pDataKey, {}) };
          } else if (act === 'set-data') {
            writeStore(pDataKey, reqData.data || reqData || {});
            data = { ok: true };
          } else if (act === 'get-stats') {
            data = { stats: readStore(pStatsKey, {}) };
          } else if (act === 'set-stats') {
            writeStore(pStatsKey, reqData.stats || reqData || {});
            data = { ok: true };
          } else if (act === 'increment-stats') {
            var curSt = readStore(pStatsKey, {});
            var inc = reqData.increments || reqData.stats || reqData || {};
            for (var ik in inc) {
              if (Object.prototype.hasOwnProperty.call(inc, ik)) {
                curSt[ik] = (Number(curSt[ik]) || 0) + (Number(inc[ik]) || 0);
              }
            }
            writeStore(pStatsKey, curSt);
            data = { stats: curSt };
          } else if (act === 'get-ids-per-game') {
            data = { data: [] };
          }
        } else if (t === 'fetch') {
          var fUrl = String(reqData.url || '');
          var fOpts = reqData.options || {};
          var isPost = String(fOpts.method || 'GET').toUpperCase() === 'POST';
          if (/\/data(?:-signed)?(?:\?|$)/i.test(fUrl)) {
            if (isPost && fOpts.body) {
              try { writeStore(pDataKey, JSON.parse(fOpts.body)); } catch (_) {}
              data = { result: { ok: true } };
            } else {
              data = { result: readStore(pDataKey, {}) };
            }
          } else if (/\/stats\/increment(?:-signed)?(?:\?|$)/i.test(fUrl)) {
            var incMap = readStore(pStatsKey, {});
            if (isPost && fOpts.body) {
              try {
                var ib = JSON.parse(fOpts.body);
                var incObj = (ib && ib.stats) ? ib.stats : ib;
                for (var sk in incObj) {
                  if (Object.prototype.hasOwnProperty.call(incObj, sk)) {
                    incMap[sk] = (Number(incMap[sk]) || 0) + (Number(incObj[sk]) || 0);
                  }
                }
                writeStore(pStatsKey, incMap);
              } catch (_) {}
            }
            data = { result: incMap };
          } else if (/\/stats(?:-signed)?(?:\?|$)/i.test(fUrl)) {
            if (isPost && fOpts.body) {
              try {
                var bodyObj = JSON.parse(fOpts.body);
                if (bodyObj && bodyObj.stats) writeStore(pStatsKey, bodyObj.stats);
                else writeStore(pStatsKey, bodyObj);
              } catch (_) {}
              data = { result: { ok: true } };
            } else {
              data = { result: readStore(pStatsKey, {}) };
            }
          } else if (/\/leaderboards?\/player-entry/i.test(fUrl)) {
            data = {
              result: {
                score: 0,
                rank: 0,
                formattedScore: '0',
                player: {
                  uniqueID: 'gvo_guest',
                  publicName: 'Player',
                  scopePermissions: { avatar: 'forbid', public_name: 'forbid' }
                }
              }
            };
          } else if (/\/leaderboards?\/descr/i.test(fUrl)) {
            data = {
              result: {
                app_id: Number(activeAppId) || 0,
                default: true,
                name: 'top',
                title: { en: 'Top' },
                description: { invert_sort_order: false, score_format: { options: { decimal_offset: 0 }, type: 'numeric' } }
              }
            };
          } else if (/\/leaderboards?\/score/i.test(fUrl)) {
            data = { result: { ok: true } };
          } else if (/\/leaderboards?/i.test(fUrl)) {
            data = {
              result: {
                entries: [],
                ranges: [],
                userRank: 0,
                leaderboard: {
                  name: 'top',
                  title: { en: 'Top' },
                  description: { invert_sort_order: false, score_format: { options: { decimal_offset: 0 }, type: 'numeric' } }
                }
              }
            };
          } else if (/\/bonuses\//i.test(fUrl)) {
            data = { result: { items: [], data: [] } };
          } else if (/\/games\/available|\bgame\/available/i.test(fUrl)) {
            data = { result: { games: [], isAvailable: false } };
          } else if (/\/player-ids-per-game/i.test(fUrl)) {
            data = { result: { data: [] } };
          } else if (/flags/i.test(fUrl)) {
            data = { result: {} };
          } else {
            data = { result: {} };
          }
        } else if (t === 'adv-manager') {
          if (act === 'get-disabled-state') data = { value: false };
          else if (act === 'adv-show-fullscreen') {
            setTimeout(function () {
              replyTo(targetWin, { source: 'YandexGamesSDK', type: 'adv-manager', action: 'adv-callback-open', data: {} });
            }, 15);
            setTimeout(function () {
              replyTo(targetWin, { source: 'YandexGamesSDK', type: 'adv-manager', action: 'adv-callback-close', data: { wasShown: false } });
            }, 60);
          } else if (act === 'adv-show-rewarded-video') {
            setTimeout(function () {
              replyTo(targetWin, { source: 'YandexGamesSDK', type: 'adv-manager', action: 'rewarded-video-callback-open', data: {} });
            }, 15);
            setTimeout(function () {
              replyTo(targetWin, { source: 'YandexGamesSDK', type: 'adv-manager', action: 'rewarded-video-callback-rewarded', data: {} });
            }, 40);
            setTimeout(function () {
              replyTo(targetWin, { source: 'YandexGamesSDK', type: 'adv-manager', action: 'rewarded-video-callback-close', data: {} });
            }, 65);
          } else {
            data = { stickyAdvIsShowing: false, reason: 'UNKNOWN' };
          }
        } else if (t === 'screen-manager') {
          if (act === 'request-fullscreen' || act === 'toggle-fullscreen') {
            var fsEl = d.getElementById('fsBtn');
            if (fsEl) fsEl.click();
          } else if (act === 'exit-fullscreen' && (d.fullscreenElement || p.classList.contains('pseudo-fs'))) {
            if (d.exitFullscreen && d.fullscreenElement) d.exitFullscreen();
            p.classList.remove('pseudo-fs');
          }
          data = { isFullscreen: Boolean(d.fullscreenElement || p.classList.contains('pseudo-fs')) };
        } else if (t === 'payments') {
          data = act === 'get-catalog' ? { products: [] } : act === 'get-purchases' ? { data: [], signature: '' } : {};
        } else if (t === 'shortcut-manager') {
          data = { canShow: false };
        } else if (t === 'feedback') {
          data = act === 'request-review' ? { feedbackSent: false, reason: 'NO_AUTH' } : { value: false, reason: 'NO_AUTH' };
        }
        replyTo(targetWin, {
          source: 'YandexGamesSDK',
          type: t,
          action: act,
          originMessageId: raw.messageId,
          originPayload: raw.payload,
          data: data
        });
      });
    }

    function mountFrame(finalSrc, isVip) {
      if (!finalSrc) return;
      if (isVip) {
        ensureVipBridge();
        var isMob = window.innerWidth <= 900 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
        finalSrc = finalSrc.split('#')[0] + '#origin=' + encodeURIComponent(location.origin) + '&app-id=' + encodeURIComponent(activeAppId) + '&device-type=' + (isMob ? 'mobile' : 'desktop');
      }
      var f = d.createElement('iframe');
      f.src = finalSrc;
      f.id = 'gameFrame';
      f.title = d.title;
      f.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      f.setAttribute('allow', 'autoplay *; fullscreen *; gamepad *; accelerometer *; gyroscope *; clipboard-write *; midi *; xr-spatial-tracking *');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('scrolling', 'no');
      if (!isVip && !/games\.s3\.yandex\.net|playhop\.com|y8\.com|gamedistribution\.com/i.test(finalSrc)) {
        f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms allow-pointer-lock allow-orientation-lock allow-modals allow-popups-to-escape-sandbox allow-presentation');
      }
      if (cover) cover.style.display = 'none';
      var old = p.querySelector('iframe');
      if (old) old.remove();
      p.appendChild(f);
      f.focus();
    }

    function start() {
      var src = p.getAttribute('data-src') || '';
      var vipId = p.getAttribute('data-vip-id') || '';
      var y8Slug = p.getAttribute('data-y8-slug') || '';
      var y8Mode = p.getAttribute('data-y8-mode') || '';
      if (vipId) {
        activeAppId = vipId;
        if (src && !/playhop\.com/i.test(src)) {
          mountFrame(src, true);
          return;
        }
        play.disabled = true;
        play.textContent = 'Loading game...';
        var isMob = (window.innerWidth <= 900 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) ? '1' : '0';
        fetch('/api/vip-src?id=' + encodeURIComponent(vipId) + '&mobile=' + isMob)
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok && res.src) {
              p.setAttribute('data-src', res.src);
              mountFrame(res.src, true);
            } else {
              play.disabled = false;
              play.innerHTML = '&#9654; Retry Play';
            }
          })
          .catch(function () {
            play.disabled = false;
            play.innerHTML = '&#9654; Retry Play';
          });
        return;
      }
      if (y8Slug && (!src || y8Mode === 'external' || /^https?:\/\/(?:www\.)?y8\.com\/(?:embed|games)\//i.test(src))) {
        play.disabled = true;
        play.textContent = 'Loading game...';
        fetch('/api/y8-src?slug=' + encodeURIComponent(y8Slug))
          .then(function (r) { return r.json(); })
          .then(function (res) {
            play.disabled = false;
            var target = (res && res.ok && res.src) ? res.src : src;
            if (!target || /^https?:\/\/(?:www\.)?y8\.com\/games\//i.test(target)) {
              target = 'https://www.y8.com/embed/' + encodeURIComponent(y8Slug);
            }
            p.setAttribute('data-src', target);
            p.setAttribute('data-y8-mode', 'frame');
            mountFrame(target, false);
          })
          .catch(function () {
            play.disabled = false;
            var target = src;
            if (!target || /^https?:\/\/(?:www\.)?y8\.com\/games\//i.test(target)) {
              target = 'https://www.y8.com/embed/' + encodeURIComponent(y8Slug);
            }
            mountFrame(target, false);
          });
        return;
      }
      mountFrame(src, false);
    }
    play.addEventListener('click', start);
    var rb = d.getElementById('reloadBtn');
    if (rb) rb.addEventListener('click', function () { var f = p.querySelector('iframe'); if (f) f.src = f.src; else start(); });
    var fb = d.getElementById('fsBtn');
    if (fb) fb.addEventListener('click', function () {
      if (!p.querySelector('iframe')) start();
      var el = p;
      if (d.fullscreenElement || p.classList.contains('pseudo-fs')) {
        if (d.exitFullscreen && d.fullscreenElement) d.exitFullscreen();
        p.classList.remove('pseudo-fs');
        return;
      }
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        try {
          var r = req.call(el);
          if (r && r.catch) r.catch(function () { p.classList.add('pseudo-fs'); });
        } catch (e) { p.classList.add('pseudo-fs'); }
      } else {
        p.classList.add('pseudo-fs');
      }
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        p.classList.remove('pseudo-fs');
        closeDrawer();
      }
    });
  }
})();
