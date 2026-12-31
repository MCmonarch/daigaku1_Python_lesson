/* 数学分析（第六版·上册）· 前八章课后习题全解 */
(function () {
  'use strict';

  /* ---------------- 主题：浅色 / 深色 / 跟随系统 ---------------- */
  var root = document.documentElement;
  var THEME_KEY = 'ma-theme-choice';
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getChoice() {
    var v = null;
    try { v = localStorage.getItem(THEME_KEY); } catch (e) {}
    return (v === 'light' || v === 'dark' || v === 'system') ? v : 'system';
  }

  function applyChoice(choice) {
    var dark = choice === 'dark' || (choice === 'system' && media && media.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    root.dataset.themeChoice = choice;
    var buttons = document.querySelectorAll('[data-theme-choice]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute('data-theme-choice') === choice ? 'true' : 'false');
    }
  }

  applyChoice(getChoice());

  var themeButtons = document.querySelectorAll('button[data-theme-choice]');
  for (var ti = 0; ti < themeButtons.length; ti++) {
    themeButtons[ti].addEventListener('click', function () {
      var choice = this.getAttribute('data-theme-choice');
      try { localStorage.setItem(THEME_KEY, choice); } catch (e) {}
      applyChoice(choice);
    });
  }
  if (media) {
    var onMediaChange = function () { if (getChoice() === 'system') applyChoice('system'); };
    if (media.addEventListener) media.addEventListener('change', onMediaChange);
    else if (media.addListener) media.addListener(onMediaChange);
  }

  /* ---------------- KaTeX ---------------- */
  function typeset() {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false,
      strict: 'ignore',
      ignoredTags: ['script', 'noscript', 'style', 'textarea']
    });
  }

  /* ---------------- 题目定位、展开/折叠 ---------------- */
  function openTarget() {
    if (!location.hash) return;
    var id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { id = location.hash.slice(1); }
    var target = document.getElementById(id);
    if (!target) return;
    if (target.classList.contains('prob')) {
      var detail = target.querySelector('details.qa');
      if (detail) detail.open = true;
    }
    window.setTimeout(function () {
      target.scrollIntoView({ block: 'start', behavior: 'auto' });
    }, 30);
  }

  window.addEventListener('hashchange', openTarget);

  var expandAll = document.querySelector('[data-expand-all]');
  var collapseAll = document.querySelector('[data-collapse-all]');
  if (expandAll || collapseAll) {
    var setAll = function (open) {
      var details = document.querySelectorAll('details.qa');
      for (var i = 0; i < details.length; i++) details[i].open = open;
    };
    if (expandAll) expandAll.addEventListener('click', function () { setAll(true); });
    if (collapseAll) collapseAll.addEventListener('click', function () { setAll(false); });
  }

  /* ---------------- 本章搜索 ---------------- */
  var chapterSearch = document.getElementById('chapter-search');
  if (chapterSearch) {
    var allCards = Array.prototype.slice.call(document.querySelectorAll('.prob'));
    var allGroups = Array.prototype.slice.call(document.querySelectorAll('.chapter-group'));
    var filterStatus = document.getElementById('filter-status');
    var filterEmpty = document.getElementById('filter-empty');
    var normalize = function (s) { return (s || '').toLowerCase().replace(/\s+/g, ' ').trim(); };

    var filter = function () {
      var tokens = normalize(chapterSearch.value).split(' ').filter(Boolean);
      var shown = 0;
      for (var i = 0; i < allCards.length; i++) {
        var card = allCards[i];
        var haystack = normalize(card.getAttribute('data-search'));
        var ok = true;
        for (var t = 0; t < tokens.length; t++) {
          if (haystack.indexOf(tokens[t]) === -1) { ok = false; break; }
        }
        card.hidden = !ok;
        if (ok) shown++;
      }
      for (var g = 0; g < allGroups.length; g++) {
        var group = allGroups[g];
        var visible = group.querySelectorAll('.prob:not([hidden])').length;
        group.hidden = visible === 0;
      }
      if (filterStatus) {
        if (!tokens.length) {
          filterStatus.hidden = true;
          filterStatus.textContent = '';
        } else {
          filterStatus.hidden = false;
          filterStatus.textContent = shown ? '筛选到 ' + shown + ' 道题' : '';
        }
      }
      if (filterEmpty) filterEmpty.hidden = !(tokens.length && !shown);
    };
    chapterSearch.addEventListener('input', filter);
    chapterSearch.addEventListener('search', filter);
  }

  /* ---------------- 目录高亮 ---------------- */
  if (document.querySelector('.toc-list')) {
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-link'));
    var tocGroups = Array.prototype.slice.call(document.querySelectorAll('.chapter-group'));
    var currentGroup = null;
    var updateToc = function () {
      var y = window.scrollY + 112;
      var active = null;
      for (var i = 0; i < tocGroups.length; i++) {
        if (tocGroups[i].offsetTop <= y) active = tocGroups[i];
      }
      if (active === currentGroup) return;
      currentGroup = active;
      for (var j = 0; j < tocLinks.length; j++) {
        var link = tocLinks[j];
        var on = active && link.getAttribute('href') === '#' + active.id;
        link.classList.toggle('is-active', !!on);
        if (on) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; updateToc(); });
    }, { passive: true });
    updateToc();
  }

  /* ---------------- 回到顶部 ---------------- */
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    var toggleToTop = function () { toTop.classList.toggle('show', window.scrollY > 620); };
    window.addEventListener('scroll', toggleToTop, { passive: true });
    toTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    toggleToTop();
  }

  /* ---------------- 全站搜索（索引页） ---------------- */
  var globalSearch = document.getElementById('global-search');
  if (globalSearch && Array.isArray(window.MAQ_SEARCH)) {
    var resultsBox = document.getElementById('search-results');
    var resultsHead = document.getElementById('search-results-head');
    var resultsCount = document.getElementById('search-results-count');
    var resultsList = document.getElementById('search-results-list');
    var clearSearch = document.getElementById('clear-search');
    var inputTimer = null;

    var clearResults = function () {
      if (resultsBox) resultsBox.hidden = true;
      if (resultsList) resultsList.textContent = '';
    };

    var makeResult = function (item) {
      var a = document.createElement('a');
      a.className = 'search-result';
      a.href = 'ch' + String(item.ch).padStart(2, '0') + '.html#q-' + item.id;

      var id = document.createElement('span');
      id.className = 'search-result-id';
      id.textContent = item.label;

      var main = document.createElement('span');
      main.className = 'search-result-main';
      var title = document.createElement('span');
      title.className = 'search-result-title';
      title.textContent = item.preview;
      var meta = document.createElement('span');
      meta.className = 'search-result-meta';
      meta.textContent = '第 ' + item.ch + ' 章 · ' + item.chTitle + ' · ' + item.type;
      main.appendChild(title);
      main.appendChild(meta);

      var arrow = document.createElement('span');
      arrow.className = 'search-result-arrow';
      arrow.textContent = '→';
      arrow.setAttribute('aria-hidden', 'true');

      a.appendChild(id);
      a.appendChild(main);
      a.appendChild(arrow);
      return a;
    };

    var runGlobalSearch = function () {
      var q = globalSearch.value.toLowerCase().replace(/\s+/g, ' ').trim();
      if (!q) {
        clearResults();
        return;
      }
      var tokens = q.split(' ').filter(Boolean);
      var matches = [];
      var pool = window.MAQ_SEARCH;
      for (var i = 0; i < pool.length; i++) {
        var haystack = pool[i].search;
        var ok = true;
        for (var t = 0; t < tokens.length; t++) {
          if (haystack.indexOf(tokens[t]) === -1) { ok = false; break; }
        }
        if (ok) matches.push(pool[i]);
      }
      if (!resultsBox || !resultsList || !resultsHead || !resultsCount) return;
      resultsList.textContent = '';
      resultsBox.hidden = false;
      if (!matches.length) {
        resultsCount.textContent = '没有找到匹配的题目';
        resultsHead.hidden = true;
        var empty = document.createElement('div');
        empty.className = 'search-empty';
        empty.textContent = '换一个关键词试试，例如“确界”“Stolz”“泰勒”或“换元”。';
        resultsList.appendChild(empty);
        return;
      }
      resultsHead.hidden = false;
      resultsCount.textContent = '找到 ' + matches.length + ' 道题' + (matches.length > 24 ? '，显示前 24 道' : '');
      var limit = Math.min(matches.length, 24);
      for (var m = 0; m < limit; m++) resultsList.appendChild(makeResult(matches[m]));
    };

    globalSearch.addEventListener('input', function () {
      window.clearTimeout(inputTimer);
      inputTimer = window.setTimeout(runGlobalSearch, 80);
    });
    if (clearSearch) {
      clearSearch.addEventListener('click', function () {
        globalSearch.value = '';
        clearResults();
        globalSearch.focus();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;
      e.preventDefault();
      globalSearch.focus();
    });
  }

  /* ---------------- 打印时展开全部详解 ---------------- */
  var printOpenState = null;
  window.addEventListener('beforeprint', function () {
    var details = document.querySelectorAll('details.qa');
    printOpenState = [];
    for (var i = 0; i < details.length; i++) {
      printOpenState.push(details[i].open);
      details[i].open = true;
    }
  });
  window.addEventListener('afterprint', function () {
    if (!printOpenState) return;
    var details = document.querySelectorAll('details.qa');
    for (var i = 0; i < details.length && i < printOpenState.length; i++) details[i].open = printOpenState[i];
    printOpenState = null;
  });

  /* ---------------- 启动 ---------------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { typeset(); openTarget(); });
  } else {
    typeset();
    openTarget();
  }
})();
