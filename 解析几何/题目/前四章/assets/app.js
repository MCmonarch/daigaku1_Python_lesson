(function () {
  'use strict';
  var html = document.documentElement;
  var body = document.body;
  var subject = body.getAttribute('data-subject') || 'geo';
  var THEME_KEY = subject + '-theme-v1';
  var MASTER_KEY = subject + '-mastery-v1';
  var mem = {};

  function storeGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch (e) {}
    return fallback;
  }
  function storeSet(key, value) {
    mem[key] = value;
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* ---------- 主题：浅色 / 深色 / 跟随系统 ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var themeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-theme-set]'));

  function currentPref() {
    var p = storeGet(THEME_KEY, 'system');
    return (p === 'light' || p === 'dark' || p === 'system') ? p : 'system';
  }
  function resolveTheme(pref) {
    if (pref === 'system') return (mq && mq.matches) ? 'dark' : 'light';
    return pref;
  }
  function applyTheme(pref, persist) {
    var resolved = resolveTheme(pref);
    html.setAttribute('data-theme', resolved);
    html.setAttribute('data-theme-pref', pref);
    themeBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-theme-set') === pref ? 'true' : 'false');
    });
    // 通知页面内嵌的 MathJax 重绘（SVG 继承 currentColor，一般无需重排）
    if (persist) storeSet(THEME_KEY, pref);
  }
  themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-set'), true);
    });
  });
  if (mq) {
    var onChange = function () { if (currentPref() === 'system') applyTheme('system', false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
  applyTheme(currentPref(), false);

  /* ---------- 移动端目录抽屉 ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var scrim = document.querySelector('.scrim');
  function closeNav() { body.classList.remove('nav-open'); if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false'); }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = body.classList.toggle('nav-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  if (scrim) scrim.addEventListener('click', closeNav);
  Array.prototype.forEach.call(document.querySelectorAll('.sidebar a'), function (a) {
    a.addEventListener('click', function () { if (window.innerWidth <= 900) closeNav(); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });

  /* ---------- 阅读进度条与回到顶部 ---------- */
  var readbar = document.getElementById('readbar');
  var backtop = document.querySelector('.backtop');
  var ticking = false;
  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop || 0;
    if (readbar) readbar.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
    if (backtop) backtop.classList.toggle('show', y > 520);
    ticking = false;
    updateActive(y);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });

  if (backtop) {
    backtop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- 滚动高亮目录 ---------- */
  var sideLinks = Array.prototype.slice.call(document.querySelectorAll('.side-probs a'));
  var secLinks = Array.prototype.slice.call(document.querySelectorAll('.side-nav > a[data-sec-link]'));
  var problemEls = Array.prototype.slice.call(document.querySelectorAll('.problem'));
  var lastActiveId = '';
  function updateActive(y) {
    if (!problemEls.length) return;
    var offset = y + 150;
    var current = null;
    for (var i = 0; i < problemEls.length; i++) {
      if (problemEls[i].offsetTop <= offset) current = problemEls[i]; else break;
    }
    if (!current) current = problemEls[0];
    if (current.id === lastActiveId) return;
    lastActiveId = current.id;
    var sec = current.getAttribute('data-sec');
    sideLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + current.id); });
    secLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-sec-link') === sec); });
  }

  /* ---------- 掌握进度 ---------- */
  var mastery = storeGet(MASTER_KEY, {});
  if (!mastery || typeof mastery !== 'object') mastery = {};
  var totalProblems = problemEls.length;
  var progressNum = document.getElementById('side-progress-num');
  var progressBar = document.getElementById('side-progress-bar');
  var progressBox = document.getElementById('side-progress');

  function refreshProgress() {
    if (!totalProblems) return;
    var count = 0;
    problemEls.forEach(function (el) {
      var on = !!mastery[el.id];
      el.classList.toggle('is-mastered', on);
      var btn = el.querySelector('.master-btn');
      if (btn) {
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        var label = btn.querySelector('span');
        if (label) label.textContent = on ? '已掌握' : '标记掌握';
      }
      if (on) count++;
    });
    if (progressNum) progressNum.textContent = count + ' / ' + totalProblems;
    if (progressBar) progressBar.style.width = (totalProblems ? (count / totalProblems) * 100 : 0) + '%';
    if (progressBox) progressBox.setAttribute('aria-label', '已掌握 ' + count + ' 题，共 ' + totalProblems + ' 题');
  }
  Array.prototype.forEach.call(document.querySelectorAll('.master-btn'), function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.problem');
      if (!card) return;
      mastery[card.id] = !mastery[card.id];
      storeSet(MASTER_KEY, mastery);
      refreshProgress();
    });
  });
  refreshProgress();

  /* 首页章节进度 */
  Array.prototype.forEach.call(document.querySelectorAll('.chapter-card[data-ch]'), function (card) {
    var ch = card.getAttribute('data-ch');
    var total = parseInt(card.getAttribute('data-total') || '0', 10);
    var count = 0;
    Object.keys(mastery).forEach(function (k) { if (mastery[k] && k.indexOf('c' + ch + '-') === 0) count++; });
    var fill = card.querySelector('.cc-track i');
    var label = card.querySelector('.cc-count-mastered');
    if (fill) fill.style.width = (total ? Math.min(100, (count / total) * 100) : 0) + '%';
    if (label) label.textContent = count ? ('已掌握 ' + count + ' / ' + total) : ('共 ' + total + ' 题');
  });

  /* ---------- 题目筛选与搜索 ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.sec-chip'));
  var searchInput = document.getElementById('search-input');
  var resultNum = document.getElementById('result-num');
  var emptyState = document.getElementById('empty-state');
  var activeSec = 'all';

  function applyFilter() {
    var q = (searchInput && searchInput.value || '').trim().toLowerCase();
    var shown = 0;
    problemEls.forEach(function (el) {
      var secOk = activeSec === 'all' || el.getAttribute('data-sec') === activeSec;
      var hay = (el.getAttribute('data-search') || el.textContent || '').toLowerCase();
      var qOk = !q || hay.indexOf(q) !== -1;
      var show = secOk && qOk;
      el.classList.toggle('hidden', !show);
      if (show) shown++;
    });
    if (resultNum) resultNum.textContent = shown;
    if (emptyState) emptyState.classList.toggle('show', shown === 0);
    // 隐藏没有可见题目的分节标题
    Array.prototype.forEach.call(document.querySelectorAll('.sec-divider'), function (div) {
      var n = div.nextElementSibling, any = false;
      while (n && !n.classList.contains('sec-divider')) {
        if (n.classList.contains('problem') && !n.classList.contains('hidden')) { any = true; break; }
        n = n.nextElementSibling;
      }
      div.classList.toggle('hidden', !any);
    });
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      activeSec = chip.getAttribute('data-sec-filter') || 'all';
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      applyFilter();
    });
  });
  if (searchInput) {
    var timer = null;
    searchInput.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(applyFilter, 90);
    });
  }

  /* ---------- 解析展开 / 收起 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.sol-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.problem');
      if (!card) return;
      var collapsed = card.classList.toggle('collapsed');
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
  });
  var collapseAll = document.getElementById('collapse-all');
  var expandAll = document.getElementById('expand-all');
  function setAll(collapsed) {
    problemEls.forEach(function (el) {
      el.classList.toggle('collapsed', collapsed);
      var btn = el.querySelector('.sol-toggle');
      if (btn) btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
  }
  if (collapseAll) collapseAll.addEventListener('click', function () { setAll(true); });
  if (expandAll) expandAll.addEventListener('click', function () { setAll(false); });

  /* 初始滚动位置 */
  requestAnimationFrame(function () { onScroll(); });
})();
