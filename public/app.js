/* Unicode 检索 —— 前端交互 */

(() => {
  'use strict';

  const form = document.getElementById('search-form');
  const input = document.getElementById('q');
  const stage = document.getElementById('stage');
  const toastEl = document.getElementById('toast');
  const chips = document.getElementById('chips');
  const filters = document.getElementById('filters');
  const tokensEl = document.getElementById('search-tokens');
  const pageSearch = document.getElementById('page-search');
  const pageHistory = document.getElementById('page-history');
  const tabbar = document.querySelector('.tabbar');
  const accountBtn = document.getElementById('account-btn');
  const historyList = document.getElementById('history-list');
  const historySub = document.getElementById('history-sub');
  const historyClear = document.getElementById('history-clear');
  const authMask = document.getElementById('auth-mask');
  const authForm = document.getElementById('auth-form');
  const authTabs = document.getElementById('auth-tabs');
  const authTitle = document.getElementById('auth-title');
  const authUser = document.getElementById('auth-user');
  const authPass = document.getElementById('auth-pass');
  const authPass2 = document.getElementById('auth-pass2');
  const authPass2Wrap = document.getElementById('auth-pass2-wrap');
  const authError = document.getElementById('auth-error');
  const authSubmit = document.getElementById('auth-submit');
  const authClose = document.getElementById('auth-close');
  const authAccount = document.getElementById('auth-account');
  const authUsername = document.getElementById('auth-username');
  const authLogout = document.getElementById('auth-logout');
  const pageProfile = document.getElementById('page-profile');
  const profileCard = document.getElementById('profile-card');
  const devMask = document.getElementById('dev-mask');
  const devGate = document.getElementById('dev-gate');
  const devPanel = document.getElementById('dev-panel');
  const devForm = document.getElementById('dev-form');
  const devPass = document.getElementById('dev-pass');
  const devError = document.getElementById('dev-error');
  const devClose = document.getElementById('dev-close');
  const devExport = document.getElementById('dev-export');
  const devImport = document.getElementById('dev-import');
  const devFile = document.getElementById('dev-file');
  const devNote = document.getElementById('dev-note');
  const aiFab = document.getElementById('ai-fab');
  const aiMask = document.getElementById('ai-mask');
  const aiLog = document.getElementById('ai-log');
  const aiForm = document.getElementById('ai-form');
  const aiInput = document.getElementById('ai-input');
  const aiClose = document.getElementById('ai-close');
  const aiSuggests = document.getElementById('ai-suggests');
  const aiHead = aiMask.querySelector('.ai-head');

  const FILTERS = {
    emoji: { label: 'Emoji', icon: '😀' },
    han: { label: '汉字', icon: '汉' },
    symbol: { label: '符号', icon: 'Ω' },
    letter: { label: '字母', icon: 'A' },
    digit: { label: '数字', icon: '7' },
    punctuation: { label: '标点', icon: '、' },
    kana: { label: '假名', icon: 'あ' },
    hangul: { label: '韩语', icon: '한' },
    thai: { label: '泰语', icon: 'ก' },
    cyrillic: { label: '西里尔', icon: 'Д' },
    greek: { label: '希腊', icon: 'Δ' },
    arabic: { label: '阿拉伯', icon: 'ع' },
    hebrew: { label: '希伯来', icon: 'א' },
    devanagari: { label: '天城文', icon: 'अ' },
    wide: { label: '全角', icon: 'Ａ' }
  };

  const RECOMMEND = ['𰻞', '龘', '靐', '齉', '爨', '麤', '鱻', '鑫', '淼', '焱', '垚', '犇',
    '羴', '猋', '驫', '蟲', '囍', '巭', '兲', '嫑', '烎', '嘦', '勥', '恏'];
  const HOT = ['的', '一', '是', '了', '我', '不', '人', '在', '他', '有', '这', '个',
    '上', '们', '来', '到', '时', '大', '地', '为', '中', '你', '说', '国'];

  let seq = 0;
  let toastTimer = 0;
  let selectedCp = null;
  let detailEl = null;
  let activeFilters = new Map();
  let me = null;
  let authMode = 'login';
  let clearArmed = 0;
  let devKey = '';
  let devSeq = '';
  let homeTab = 'recommend';
  const aiMessages = [];
  let aiBusy = false;
  let aiGreeted = false;
  const measureCtx = document.createElement('canvas').getContext('2d');
  const basePlaceholder = input.placeholder;
  let pageState = { mode: 'contains', cp: null, filters: '', preset: '', offset: 0, total: 0 };
  const detailCache = new Map();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  async function copyText(text) {
    if (!text || text === '—') return;
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (!ok) {
        toast('复制失败，可手动选中复制');
        return;
      }
    }
    toast('已复制：' + (text.length > 24 ? text.slice(0, 24) + '…' : text));
  }

  /* ---------- 筛选 ---------- */

  function filterKey() {
    if (!activeFilters.size) return 'all';
    return [...activeFilters]
      .map(([key, mode]) => (mode === 'exclude' ? '!' : '') + key)
      .join(',');
  }

  function updateUrl(q) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (activeFilters.size) params.set('f', filterKey());
    const qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  // 把筛选胶囊定位到输入文字的后面
  function positionTokens() {
    if (!tokensEl.children.length) return;
    const cs = getComputedStyle(input);
    const padLeft = parseFloat(cs.paddingLeft) || 0;
    measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const textWidth = measureCtx.measureText(input.value).width;
    let left = padLeft + textWidth - input.scrollLeft + (input.value ? 8 : 2);
    const max = Math.max(padLeft, input.clientWidth - tokensEl.offsetWidth - 8);
    left = Math.min(left, max);
    tokensEl.style.left = left + 'px';
  }

  function syncPlaceholder() {
    input.placeholder = (!input.value && activeFilters.size) ? '' : basePlaceholder;
  }

  function addToken(key, mode) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = mode === 'exclude' ? 'token exclude' : 'token';
    chip.dataset.token = key;
    chip.textContent = FILTERS[key].icon;
    chip.title = mode === 'exclude'
      ? `排除：${FILTERS[key].label}（点击移除）`
      : `包含：${FILTERS[key].label}（点击移除）`;
    tokensEl.appendChild(chip);
    return chip;
  }

  function refreshFilterRow() {
    filters.querySelectorAll('.filter').forEach((btn) => {
      btn.hidden = activeFilters.has(btn.dataset.filter);
    });
    filters.hidden = filters.querySelectorAll('.filter:not([hidden])').length === 0;
  }

  function afterFilterChange() {
    const q = input.value.trim();
    if (q) {
      search(q);
    } else {
      closeDetail();
      updateUrl('');
      renderEmpty();
    }
  }

  function activateFilter(key, btn, mode) {
    if (!FILTERS[key] || activeFilters.has(key)) return;
    const first = btn ? btn.getBoundingClientRect() : null;

    const useMode = mode === 'exclude' ? 'exclude' : 'include';
    activeFilters.set(key, useMode);
    refreshFilterRow();

    const chip = addToken(key, useMode);
    syncPlaceholder();
    positionTokens();

    // 从筛选按钮飞到文字后面
    if (first && chip) {
      const last = chip.getBoundingClientRect();
      if (last.width) {
        const dx = first.left + first.width / 2 - (last.left + last.width / 2);
        const dy = first.top + first.height / 2 - (last.top + last.height / 2);
        const scale = Math.max(0.7, first.height / last.height);
        chip.classList.add('flying');
        chip.style.transition = 'none';
        chip.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        chip.style.opacity = '0.35';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            chip.style.transition = 'transform 0.42s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.25s ease';
            chip.style.transform = '';
            chip.style.opacity = '';
          });
        });
        chip.addEventListener('transitionend', () => {
          chip.classList.remove('flying');
          chip.style.transition = '';
          chip.style.transform = '';
          chip.style.opacity = '';
        }, { once: true });
      }
    }

    afterFilterChange();
  }

  function deactivateFilter(key) {
    if (!activeFilters.has(key)) return;
    activeFilters.delete(key);

    const chip = tokensEl.querySelector(`[data-token="${key}"]`);
    if (chip) {
      chip.style.transition = 'transform 0.18s ease, opacity 0.18s ease';
      chip.style.transform = 'scale(0.4)';
      chip.style.opacity = '0';
      setTimeout(() => chip.remove(), 180);
    }

    refreshFilterRow();
    syncPlaceholder();
    positionTokens();
    afterFilterChange();
  }

  function renderTokens() {
    tokensEl.innerHTML = '';
    [...activeFilters].forEach(([key, mode]) => addToken(key, mode));
    syncPlaceholder();
    positionTokens();
  }

  function renderNoMatch() {
    const includes = [];
    const excludes = [];
    for (const [key, mode] of activeFilters) {
      (mode === 'exclude' ? excludes : includes).push(FILTERS[key].label);
    }
    const parts = [];
    if (includes.length) parts.push('包含：' + includes.join('、'));
    if (excludes.length) parts.push('排除：' + excludes.join('、'));
    stage.innerHTML = `<div class="empty">
      <h2>没有符合筛选的结果</h2>
      <p>当前筛选：${esc(parts.join('；') || '全部')}。可以点击搜索框里文字后面的小圆点移除筛选，或换个关键词。</p>
    </div>`;
  }

  /* ---------- 基础渲染 ---------- */

  function renderEmpty() {
    const list = homeTab === 'hot' ? HOT : RECOMMEND;
    stage.innerHTML = `
      <div class="empty">
        <h2>猜你想搜</h2>
        <div class="home-tabs">
          <button class="home-tab${homeTab === 'recommend' ? ' active' : ''}" type="button" data-home="recommend">推荐</button>
          <button class="home-tab${homeTab === 'hot' ? ' active' : ''}" type="button" data-home="hot">最热</button>
        </div>
        <div class="samples">
          ${list.map(s => `<button class="sample" type="button" data-q="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>
        <p class="home-hint">也可以直接输入字符、U+4E00、0x4E00 或英文名称，比如 snowman</p>
      </div>`;
  }

  function renderLoading() {
    stage.innerHTML = `
      <div class="list-loading">
        <div class="sk sk-row"></div>
        <div class="sk sk-row"></div>
        <div class="sk sk-row"></div>
        <div class="sk sk-row"></div>
        <div class="sk sk-row"></div>
      </div>`;
  }

  /* ---------- 结果列表 ---------- */

  function rowHTML(it) {
    const glyph = (it.char && it.char.trim() !== '') ? esc(it.char) : '·';
    const sub = [];
    if (it.categoryLabel) sub.push(it.categoryLabel);
    if (it.freq) sub.push('常用度 ' + it.freq + ' 级');
    const selected = it.cp === selectedCp ? ' selected' : '';
    return `<button class="crow${selected}" type="button" data-cp="${it.cp}">
      <span class="crow-glyph">${glyph}</span>
      <span class="crow-main">
        <span class="crow-title">${esc(it.name || it.char || it.hex)}</span>
        <span class="crow-sub">${esc(sub.join(' · ') || '点击查看详情')}</span>
      </span>
      <span class="crow-cp">${esc(it.hex)}</span>
      <span class="crow-chevron">›</span>
    </button>`;
  }

  function listHTML(items) {
    return `<div class="crow-list">${items.map(rowHTML).join('')}</div>`;
  }

  /* ---------- 详情区域 ---------- */

  function detailGlyph(d) {
    if (!d.char || !d.printable) return '<span class="detail-glyph ph">不可见</span>';
    if (d.char.trim() === '') return '<span class="detail-glyph ph">空格</span>';
    return `<span class="detail-glyph">${esc(d.char)}</span>`;
  }

  function field(label, value, opts = {}) {
    const v = (value == null || value === '') ? '—' : String(value);
    const dim = v === '—' ? ' dim' : '';
    const text = opts.text ? ' text' : '';
    const wide = opts.wide ? ' wide' : '';
    const copy = (v === '—' || !opts.copyable)
      ? ''
      : `<button class="copy-btn" type="button" data-copy="${esc(v)}">复制</button>`;
    return `<div class="field${wide}">
      <div class="field-label">${esc(label)}</div>
      <div class="field-value${text}${dim}">${esc(v)}</div>
      ${copy}
    </div>`;
  }

  function detailPanel(d) {
    const tags = [`<span class="tag accent">${esc(d.hex)}</span>`];
    if (d.category) tags.push(`<span class="tag">${esc(d.category)} · ${esc(d.categoryLabel)}</span>`);
    if (!d.assigned) tags.push('<span class="tag warn">未分配</span>');
    if (d.eaw === 'W' || d.eaw === 'F') tags.push('<span class="tag">全角 / 宽字符</span>');

    const nameText = d.name || (d.category === 'Cc' ? '控制字符（无名称）' : '（无名称）');

    const basic = [
      field('字符名称', nameText, { wide: true, text: true, copyable: true }),
      field('十进制', String(d.decimal), { copyable: true }),
      field('双向类别', d.bidi ? `${d.bidi} · ${d.bidiLabel}` : '—'),
      field('东亚宽度', d.eaw ? `${d.eaw} · ${d.eawLabel}` : '—'),
      field('组合类', d.combining == null ? '—' : String(d.combining), { copyable: true }),
      field('数值', d.numeric, { copyable: true }),
      field('镜像', d.mirrored ? '是' : '否'),
      field('分解', d.decomposition, { wide: true, copyable: true })
    ].join('');

    const encodings = [
      field('UTF-8', d.utf8, { copyable: true }),
      field('UTF-16', d.utf16, { copyable: true }),
      field('UTF-32', d.utf32, { copyable: true }),
      field('HTML 命名实体', d.htmlNamed, { copyable: true }),
      field('HTML 十六进制', d.htmlHex, { copyable: true }),
      field('HTML 十进制', d.htmlDec, { copyable: true }),
      field('CSS 转义', d.css, { copyable: true }),
      field('JavaScript', d.js, { copyable: true }),
      field('Python', d.py, { copyable: true }),
      field('URL 编码', d.url, { wide: true, copyable: true })
    ].join('');

    return `<div class="detail-panel">
      <div class="detail-head">
        <div class="detail-glyph-wrap">${detailGlyph(d)}</div>
        <div class="detail-title">
          <h2>${esc(nameText)}</h2>
          <div class="tags">${tags.join('')}</div>
        </div>
        <button class="detail-close" type="button" aria-label="关闭详情">✕</button>
      </div>
      <div class="section-title">属性</div>
      <div class="fields">${basic}</div>
      <div class="section-title">编码与转义</div>
      <div class="fields">${encodings}</div>
    </div>`;
  }

  function closeDetail() {
    selectedCp = null;
    if (detailEl) {
      detailEl.remove();
      detailEl = null;
    }
    stage.querySelectorAll('.crow.selected').forEach(el => el.classList.remove('selected'));
  }

  async function showDetail(cp, row) {
    if (cp === selectedCp && detailEl) {
      closeDetail();
      return;
    }
    closeDetail();

    selectedCp = cp;
    row.classList.add('selected');

    const holder = document.createElement('div');
    holder.className = 'detail-row';
    holder.innerHTML = '<div class="detail-panel"><div class="detail-loading">正在载入详情…</div></div>';
    row.insertAdjacentElement('afterend', holder);
    detailEl = holder;

    try {
      let d = detailCache.get(cp);
      if (!d) {
        const res = await fetch('/api/detail?cp=' + cp);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        d = await res.json();
        detailCache.set(cp, d);
      }
      holder.innerHTML = detailPanel(d);
    } catch (err) {
      holder.innerHTML = `<div class="detail-panel"><div class="detail-loading">载入失败：${esc(err.message)}</div></div>`;
    }
  }

  /* ---------- 结果组装 ---------- */

  function render(data) {
    if (data.mode === 'empty') {
      renderEmpty();
      return;
    }

    if (data.mode === 'error') {
      stage.innerHTML = `<div class="empty"><h2>无法解析</h2><p>${esc(data.message || '请输入有效的字符或编码')}</p></div>`;
      return;
    }

    if ((data.mode === 'contains' || data.mode === 'list') && !data.total) {
      renderNoMatch();
      return;
    }

    if (data.mode === 'name') {
      if (!data.total) {
        if (activeFilters.size) {
          renderNoMatch();
          return;
        }
        stage.innerHTML = `<div class="empty">
          <h2>没有找到“${esc(data.query)}”</h2>
          <p>名称检索使用英文 Unicode 正式名称，可以试试 snowman、heart、cat、music 这样的关键词。</p>
        </div>`;
        return;
      }
      const more = data.total > data.items.length ? `，显示前 ${data.items.length} 个` : '';
      stage.innerHTML = `
        <div class="result-head">
          <span class="badge">名称</span>
          <span>包含 <b>${esc(data.query)}</b> 的字符 · 共 <b>${data.total}</b> 个${more}</span>
        </div>
        ${listHTML(data.items)}`;
      return;
    }

    if (data.mode === 'contains') {
      pageState = { mode: 'contains', cp: data.cp, filters: filterKey(), preset: '', offset: data.items.length, total: data.total };
      const foot = data.nextOffset != null
        ? `<button class="more-btn" type="button">显示更多（还有 ${data.total - data.nextOffset} 个）</button>`
        : `<span class="radical-end">已全部显示 · 共 ${data.total} 个</span>`;
      stage.innerHTML = `
        <div class="result-head">
          <span class="badge">偏旁</span>
          <span>含「${esc(data.symbol)}」的字 · 共 <b>${data.total}</b> 个</span>
        </div>
        ${listHTML(data.items)}
        <div class="list-foot">${foot}</div>`;
      return;
    }

    // list：精确编码、多个字符
    stage.innerHTML = `
      <div class="result-head">
        <span class="badge">字符</span>
        <span>${data.note ? esc(data.note) : `共 <b>${data.total}</b> 个字符`}</span>
      </div>
      ${listHTML(data.items)}`;
  }

  async function loadMore() {
    const btn = stage.querySelector('.more-btn');
    if (!btn || btn.disabled) return;
    if (pageState.mode === 'browse' ? !pageState.filters : !pageState.cp) return;
    btn.disabled = true;

    try {
      let url;
      if (pageState.mode === 'browse') {
        const params = new URLSearchParams({
          filter: pageState.filters || 'all',
          offset: String(pageState.offset),
          limit: '48'
        });
        if (pageState.preset) params.set('preset', pageState.preset);
        url = '/api/browse?' + params.toString();
      } else {
        url = `/api/contains?cp=${pageState.cp}&offset=${pageState.offset}&limit=80&filter=${encodeURIComponent(filterKey())}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const list = stage.querySelector('.crow-list');
      list.insertAdjacentHTML('beforeend', data.items.map(rowHTML).join(''));
      pageState.offset += data.items.length;

      if (data.nextOffset != null) {
        btn.textContent = `显示更多（还有 ${data.total - data.nextOffset} 个）`;
        btn.disabled = false;
      } else {
        btn.parentElement.innerHTML = `<span class="radical-end">已全部显示 · 共 ${data.total} 个</span>`;
      }
    } catch (err) {
      btn.disabled = false;
      toast('载入失败：' + err.message);
    }
  }

  /* ---------- 按筛选浏览 ---------- */

  function filterLabels(filters) {
    return (filters || []).map((token) => {
      const excluded = token.startsWith('!');
      const key = excluded ? token.slice(1) : token;
      const meta = FILTERS[key];
      return meta ? meta.label + (excluded ? '（排除）' : '') : '';
    }).filter(Boolean).join('、');
  }

  async function browseCurrent(filters, preset) {
    const key = (filters || []).join(',') || 'all';
    const mine = ++seq;
    closeDetail();
    input.value = '';
    syncPlaceholder();
    positionTokens();
    renderLoading();

    try {
      const params = new URLSearchParams({ filter: key, limit: '48' });
      if (preset) params.set('preset', preset);
      const res = await fetch('/api/browse?' + params.toString(), {
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) throw new Error('服务返回 ' + res.status);
      const data = await res.json();
      if (mine !== seq) return;

      if (!data.total) {
        pageState = { mode: 'browse', cp: null, filters: key, preset: preset || '', offset: 0, total: 0 };
        stage.innerHTML = `<div class="empty"><h2>没有符合条件的字符</h2><p>换个筛选组合再试试。</p></div>`;
      } else {
        pageState = {
          mode: 'browse', cp: null, filters: key, preset: preset || '',
          offset: data.items.length, total: data.total
        };
        const foot = data.nextOffset != null
          ? `<button class="more-btn" type="button">显示更多（还有 ${data.total - data.nextOffset} 个）</button>`
          : `<span class="radical-end">已全部显示 · 共 ${data.total} 个</span>`;
        stage.innerHTML = `
          <div class="result-head">
            <span class="badge">浏览</span>
            <span>${esc(filterLabels(filters) || '全部字符')} · 共 <b>${data.total}</b> 个</span>
          </div>
          ${listHTML(data.items)}
          <div class="list-foot">${foot}</div>`;
      }
      updateUrl('');
      document.title = (filterLabels(filters) || '浏览') + ' · Unicode 检索';
    } catch (err) {
      if (mine !== seq) return;
      stage.innerHTML = `<div class="empty"><h2>查询失败</h2><p>${esc(err.message || '请确认本地服务仍在运行')}</p></div>`;
    }
  }

  /* ---------- 查询 ---------- */

  async function search(q) {
    q = String(q == null ? input.value : q).trim();

    if (!q) {
      seq += 1;
      closeDetail();
      updateUrl('');
      document.title = 'Unicode 检索';
      renderEmpty();
      syncPlaceholder();
      positionTokens();
      input.focus();
      return;
    }

    input.value = q;
    syncPlaceholder();
    positionTokens();
    closeDetail();
    const mine = ++seq;
    renderLoading();

    try {
      const res = await fetch('/api/search?q=' + encodeURIComponent(q) + '&filter=' + encodeURIComponent(filterKey()), {
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) throw new Error('服务返回 ' + res.status);
      const data = await res.json();
      if (mine !== seq) return;
      render(data);
      updateUrl(q);
      document.title = q + ' · Unicode 检索';
      if ((data.total || 0) > 0) {
        recordHistory(q, filterKey());
      }
    } catch (err) {
      if (mine !== seq) return;
      stage.innerHTML = `<div class="empty"><h2>查询失败</h2><p>${esc(err.message || '请确认本地服务仍在运行')}</p></div>`;
    }
  }

  /* ---------- 账号 ---------- */

  function renderAccount() {
    accountBtn.textContent = me ? me.username.slice(0, 1).toUpperCase() : '登录';
    accountBtn.classList.toggle('logged', !!me);
    accountBtn.title = me ? '已登录：' + me.username : '登录 / 注册';
  }

  async function loadMe() {
    try {
      const res = await fetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        me = data.user || null;
      }
    } catch (err) {
      me = null;
    }
    renderAccount();
  }

  function openAuth(mode) {
    if (!me) {
      authMode = mode === 'register' ? 'register' : 'login';
    }
    authMask.hidden = false;
    document.body.classList.add('modal-open');
    renderAuth();
    if (!me) setTimeout(() => authUser.focus(), 60);
  }

  function closeAuth() {
    authMask.hidden = true;
    document.body.classList.remove('modal-open');
  }

  function renderAuth() {
    authTabs.hidden = !!me;
    authForm.hidden = !!me;
    authAccount.hidden = !me;
    authError.textContent = '';
    if (me) {
      authTitle.textContent = '我的账号';
      authUsername.textContent = me.username;
      return;
    }
    authTitle.textContent = authMode === 'login' ? '登录' : '注册';
    authTabs.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.mode === authMode);
    });
    authPass2Wrap.hidden = authMode !== 'register';
    authSubmit.textContent = authMode === 'login' ? '登录' : '注册';
    authPass.autocomplete = authMode === 'login' ? 'current-password' : 'new-password';
  }

  /* ---------- 搜索历史 ---------- */

  function recordHistory(q, filterStr) {
    if (!me) return;
    q = (q || '').trim();
    if (!q) return;
    fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q, filter: filterStr || 'all' })
    }).catch(() => {});
  }

  function loginPrompt(title, text) {
    return `<div class="history-empty login-prompt">
      <h3>${esc(title)}</h3>
      <p>${esc(text)}</p>
      <div class="profile-btns">
        <button class="prompt-btn" type="button" data-auth-open="login">登录</button>
        <button class="ghost-btn" type="button" data-auth-open="register">注册</button>
      </div>
    </div>`;
  }

  function timeAgo(ts) {
    const diff = Math.max(0, Math.floor(Date.now() / 1000) - ts);
    if (diff < 60) return '刚刚';
    if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
    if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
    if (diff < 86400 * 7) return Math.floor(diff / 86400) + ' 天前';
    const d = new Date(ts * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function filterBadges(filterStr) {
    if (!filterStr || filterStr === 'all') return '';
    return filterStr.split(',').filter(Boolean).map((token) => {
      const excluded = token.startsWith('!');
      const key = excluded ? token.slice(1) : token;
      const meta = FILTERS[key];
      if (!meta) return '';
      return `<span class="hbadge${excluded ? ' exclude' : ''}">${esc(meta.icon)} ${esc(meta.label)}${excluded ? '（排除）' : ''}</span>`;
    }).join('');
  }

  async function renderHistory() {
    historySub.textContent = me ? `已登录：${me.username} · 云端同步` : '登录后可查看云端搜索历史';
    if (!me) {
      historyList.innerHTML = loginPrompt('请先登录', '登录或注册后，搜索记录会同步到云端，换设备也能看到。');
      return;
    }

    let items = [];
    try {
      const res = await fetch('/api/history');
      if (res.ok) {
        const data = await res.json();
        items = data.items || [];
      }
    } catch (err) {
      items = [];
    }

    if (!items.length) {
      historyList.innerHTML = `<div class="history-empty">
        <p>还没有搜索记录</p>
        <button class="history-go" type="button" data-tab="search">去搜索</button>
      </div>`;
      return;
    }

    historyList.innerHTML = items.map((it) => {
      const payload = esc(JSON.stringify({ q: it.query, f: it.filter_key }));
      return `<button class="history-item" type="button" data-history='${payload}'>
        <span class="history-q">${esc(it.query)}</span>
        <span class="history-meta">${filterBadges(it.filter_key)}<span class="history-time">${timeAgo(it.created_at)}</span></span>
      </button>`;
    }).join('');
  }

  function renderProfile() {
    if (me) {
      profileCard.innerHTML = `<div class="profile-head">
        <div class="profile-avatar">${esc(me.username.slice(0, 1).toUpperCase())}</div>
        <div class="profile-info">
          <h2>${esc(me.username)}</h2>
          <p>已登录 · 搜索历史会同步到云端</p>
        </div>
      </div>
      <div class="profile-actions">
        <button class="ghost-btn" id="profile-logout" type="button">退出登录</button>
      </div>`;
    } else {
      profileCard.innerHTML = `<div class="profile-guest">
        <h2>请先登录</h2>
        <p>登录或注册后，可以保存搜索历史、管理自己的账号。</p>
        <div class="profile-btns">
          <button class="prompt-btn" type="button" data-auth-open="login">登录</button>
          <button class="ghost-btn" type="button" data-auth-open="register">注册</button>
        </div>
      </div>`;
    }
  }

  function applyHistory(q, filterStr) {
    activeFilters = new Map();
    (filterStr || 'all').split(',').filter((t) => t && t !== 'all').forEach((token) => {
      const excluded = token.startsWith('!');
      const key = excluded ? token.slice(1) : token;
      if (FILTERS[key]) activeFilters.set(key, excluded ? 'exclude' : 'include');
    });
    refreshFilterRow();
    renderTokens();
    switchTab('search');
    search(q);
  }

  /* ---------- 页面切换 ---------- */

  function switchTab(tab) {
    const toHistory = tab === 'history';
    const toProfile = tab === 'profile';
    const toSearch = !toHistory && !toProfile;
    pageSearch.hidden = !toSearch;
    pageHistory.hidden = !toHistory;
    pageProfile.hidden = !toProfile;
    tabbar.querySelectorAll('.tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    if (toHistory) {
      history.replaceState(null, '', location.pathname + location.search + '#/history');
      renderHistory();
    } else if (toProfile) {
      history.replaceState(null, '', location.pathname + location.search + '#/profile');
      renderProfile();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      input.focus();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- 事件 ---------- */

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    search();
  });

  chips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) search(chip.dataset.q);
  });

  filters.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter');
    if (btn) activateFilter(btn.dataset.filter, btn);
  });

  filters.addEventListener('contextmenu', (e) => {
    const btn = e.target.closest('.filter');
    if (!btn) return;
    e.preventDefault();
    activateFilter(btn.dataset.filter, btn, 'exclude');
  });

  tokensEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.token');
    if (chip) deactivateFilter(chip.dataset.token);
  });

  input.addEventListener('input', () => {
    syncPlaceholder();
    positionTokens();
  });

  input.addEventListener('scroll', positionTokens);
  window.addEventListener('resize', positionTokens);

  stage.addEventListener('click', (e) => {
    const homeTabBtn = e.target.closest('.home-tab');
    if (homeTabBtn) {
      homeTab = homeTabBtn.dataset.home;
      renderEmpty();
      return;
    }
    const copyBtn = e.target.closest('.copy-btn');
    if (copyBtn) {
      copyText(copyBtn.dataset.copy);
      return;
    }
    if (e.target.closest('.detail-close')) {
      closeDetail();
      return;
    }
    if (e.target.closest('.more-btn')) {
      loadMore();
      return;
    }
    const row = e.target.closest('.crow');
    if (row) {
      showDetail(Number(row.dataset.cp), row);
      return;
    }
    const target = e.target.closest('[data-q]');
    if (target) search(target.dataset.q);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== input && aiMask.hidden) {
      e.preventDefault();
      input.focus();
      input.select();
      return;
    }
    if (e.key === 'Escape') {
      if (!aiMask.hidden) {
        closeAI();
        return;
      }
      if (!devMask.hidden) {
        closeDev();
        return;
      }
      if (!authMask.hidden) {
        closeAuth();
        return;
      }
      if (document.activeElement === input) {
        if (input.value) {
          input.value = '';
          search('');
        } else {
          input.blur();
        }
      } else if (detailEl) {
        closeDetail();
      }
    }
  });

  tabbar.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (btn) switchTab(btn.dataset.tab);
  });

  accountBtn.addEventListener('click', () => openAuth('login'));
  authClose.addEventListener('click', closeAuth);
  authMask.addEventListener('click', (e) => {
    if (e.target === authMask) closeAuth();
  });

  authTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.auth-tab');
    if (!tab) return;
    authMode = tab.dataset.mode;
    renderAuth();
  });

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = authUser.value.trim();
    const password = authPass.value;
    if (authMode === 'register' && password !== authPass2.value) {
      authError.textContent = '两次输入的密码不一致';
      return;
    }
    authError.textContent = '';
    authSubmit.disabled = true;
    try {
      const res = await fetch('/api/' + authMode, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '操作失败');
      me = data.user;
      closeAuth();
      renderAccount();
      toast(authMode === 'login' ? '已登录' : '注册成功，已登录');
      if (!pageHistory.hidden) renderHistory();
      if (!pageProfile.hidden) renderProfile();
    } catch (err) {
      authError.textContent = err.message;
    } finally {
      authSubmit.disabled = false;
    }
  });

  authLogout.addEventListener('click', async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch (err) { /* 忽略 */ }
    me = null;
    closeAuth();
    renderAccount();
    if (!pageHistory.hidden) renderHistory();
    if (!pageProfile.hidden) renderProfile();
    toast('已退出登录');
  });

  historyList.addEventListener('click', (e) => {
    const item = e.target.closest('.history-item');
    if (item) {
      try {
        const data = JSON.parse(item.dataset.history);
        applyHistory(data.q, data.f);
      } catch (err) { /* 忽略 */ }
      return;
    }
    if (e.target.closest('[data-tab="search"]')) switchTab('search');
  });

  historyClear.addEventListener('click', async () => {
    if (Date.now() > clearArmed) {
      clearArmed = Date.now() + 3000;
      historyClear.textContent = '再点一次确认';
      historyClear.classList.add('danger');
      setTimeout(() => {
        clearArmed = 0;
        historyClear.textContent = '清空';
        historyClear.classList.remove('danger');
      }, 3000);
      return;
    }
    clearArmed = 0;
    historyClear.textContent = '清空';
    historyClear.classList.remove('danger');
    if (!me) {
      renderHistory();
      return;
    }
    try {
      await fetch('/api/history', { method: 'DELETE' });
    } catch (err) { /* 忽略 */ }
    renderHistory();
    toast('已清空搜索历史');
  });

  /* ---------- AI 帮搜 ---------- */

  function aiText(s) {
    return esc(s).replace(/\n/g, '<br>');
  }

  function aiBubble(role, text) {
    const msg = document.createElement('div');
    msg.className = 'ai-msg ' + role;
    msg.innerHTML = `<div class="ai-bubble">${aiText(text)}</div>`;
    aiLog.appendChild(msg);
    aiLog.scrollTop = aiLog.scrollHeight;
    return msg.querySelector('.ai-bubble');
  }

  function aiTyping() {
    const msg = document.createElement('div');
    msg.className = 'ai-msg ai';
    msg.innerHTML = '<div class="ai-bubble typing"><span></span><span></span><span></span></div>';
    aiLog.appendChild(msg);
    aiLog.scrollTop = aiLog.scrollHeight;
    return msg;
  }

  function openAI() {
    aiMask.hidden = false;
    aiFab.hidden = true;
    if (!aiGreeted) {
      aiGreeted = true;
      aiBubble('ai', '你好，我是 AI 帮搜。直接说想找什么，比如「泰语字母」「幽灵汉字」「biangbiang 面的 biang」，我会把结果列在后面的页面上。');
    }
    setTimeout(() => aiInput.focus(), 60);
  }

  function closeAI() {
    aiMask.hidden = true;
    aiFab.hidden = false;
  }

  /* 浮窗拖动 */
  let aiDrag = null;

  function clampAi(left, top) {
    const rect = aiMask.getBoundingClientRect();
    const pad = 10;
    const maxLeft = Math.max(pad, window.innerWidth - rect.width - pad);
    const maxTop = Math.max(pad, window.innerHeight - rect.height - pad);
    return {
      left: Math.min(Math.max(pad, left), maxLeft),
      top: Math.min(Math.max(pad, top), maxTop)
    };
  }

  function moveAI(left, top) {
    const pos = clampAi(left, top);
    aiMask.style.left = pos.left + 'px';
    aiMask.style.top = pos.top + 'px';
    aiMask.style.right = 'auto';
    aiMask.style.bottom = 'auto';
  }

  aiHead.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, input')) return;
    if (e.button !== undefined && e.button !== 0) return;
    const rect = aiMask.getBoundingClientRect();
    aiDrag = { id: e.pointerId, dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    aiMask.classList.add('dragging');
    aiHead.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  aiHead.addEventListener('pointermove', (e) => {
    if (!aiDrag || e.pointerId !== aiDrag.id) return;
    moveAI(e.clientX - aiDrag.dx, e.clientY - aiDrag.dy);
  });

  function endAIDrag(e) {
    if (!aiDrag) return;
    aiDrag = null;
    aiMask.classList.remove('dragging');
    try { aiHead.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  aiHead.addEventListener('pointerup', endAIDrag);
  aiHead.addEventListener('pointercancel', endAIDrag);

  window.addEventListener('resize', () => {
    if (aiMask.hidden || !aiMask.style.left) return;
    const rect = aiMask.getBoundingClientRect();
    moveAI(rect.left, rect.top);
  });

  function applyAIAction(action, bubble) {
    const filters = Array.isArray(action.filters) ? action.filters : [];
    activeFilters = new Map();
    filters.forEach((token) => {
      const excluded = token.startsWith('!');
      const key = excluded ? token.slice(1) : token;
      if (FILTERS[key]) activeFilters.set(key, excluded ? 'exclude' : 'include');
    });
    refreshFilterRow();
    renderTokens();

    const q = (action.query || '').trim();
    const note = document.createElement('div');
    note.className = 'ai-action';

    if (q) {
      if (pageSearch.hidden) switchTab('search');
      search(q);
      note.innerHTML = `<span>已帮你搜索「${esc(q)}」</span><button type="button" class="ai-view">查看结果</button>`;
    } else if (action.browse) {
      if (pageSearch.hidden) switchTab('search');
      browseCurrent(filters, action.preset);
      note.innerHTML = '<span>已把符合条件的字符列出来了</span><button type="button" class="ai-view">查看结果</button>';
    } else {
      note.innerHTML = '<span>已更新筛选条件</span><button type="button" class="ai-view">去看看</button>';
    }

    bubble.appendChild(note);
    note.querySelector('.ai-view').addEventListener('click', () => {
      closeAI();
      if (pageSearch.hidden) switchTab('search');
    });
    aiLog.scrollTop = aiLog.scrollHeight;
  }

  async function sendAI(text) {
    text = String(text || '').trim();
    if (!text || aiBusy) return;

    aiBusy = true;
    aiSuggests.hidden = true;
    aiBubble('user', text);
    aiMessages.push({ role: 'user', content: text });
    aiInput.value = '';
    const typing = aiTyping();
    const slowTimer = setTimeout(() => {
      const bubble = typing.querySelector('.ai-bubble');
      if (bubble) {
        bubble.classList.remove('typing');
        bubble.textContent = '正在理解…首次使用需要加载本地模型，稍等一下。';
      }
    }, 3500);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: aiMessages.slice(-12),
          context: { q: input.value, filters: filterKey() }
        })
      });
      if (!res.ok) throw new Error('服务返回 ' + res.status);
      const data = await res.json();
      clearTimeout(slowTimer);
      typing.remove();
      const bubble = aiBubble('ai', data.reply || '……');
      aiMessages.push({ role: 'assistant', content: data.reply || '' });
      if (data.action) applyAIAction(data.action, bubble);
    } catch (err) {
      clearTimeout(slowTimer);
      typing.remove();
      aiBubble('ai', '抱歉，我这边出了点问题：' + (err.message || '请稍后再试'));
    } finally {
      aiBusy = false;
      aiInput.focus();
    }
  }

  aiFab.addEventListener('click', openAI);
  aiClose.addEventListener('click', closeAI);
  aiMask.addEventListener('click', (e) => {
    if (e.target === aiMask) closeAI();
  });

  aiForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendAI(aiInput.value);
  });

  aiSuggests.addEventListener('click', (e) => {
    const btn = e.target.closest('.ai-suggest');
    if (btn) sendAI(btn.dataset.ai);
  });

  /* ---------- 开发者模式 ---------- */

  function openDev() {
    devMask.hidden = false;
    document.body.classList.add('modal-open');
    devKey = '';
    devGate.hidden = false;
    devPanel.hidden = true;
    devPass.value = '';
    devError.textContent = '';
    devNote.textContent = '';
    setTimeout(() => devPass.focus(), 60);
  }

  function closeDev() {
    devMask.hidden = true;
    document.body.classList.remove('modal-open');
    devKey = '';
  }

  devClose.addEventListener('click', closeDev);
  devMask.addEventListener('click', (e) => {
    if (e.target === devMask) closeDev();
  });

  devForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    devError.textContent = '';
    try {
      const res = await fetch('/api/dev/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: devPass.value })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '密码不正确');
      devKey = data.token || '';
      devPass.value = '';
      devGate.hidden = true;
      devPanel.hidden = false;
    } catch (err) {
      devError.textContent = err.message;
    }
  });

  devExport.addEventListener('click', async () => {
    devNote.textContent = '正在导出…';
    try {
      const res = await fetch('/api/dev/export', { headers: { 'X-Dev-Token': devKey } });
      if (!res.ok) throw new Error('导出失败，请重新输入密码');
      const payload = await res.json();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = `unicode-accounts-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      devNote.textContent = `已导出 ${payload.users.length} 个账号、${payload.history.length} 条历史。`;
    } catch (err) {
      devNote.textContent = err.message;
    }
  });

  devImport.addEventListener('click', () => devFile.click());
  devFile.addEventListener('change', async () => {
    const file = devFile.files && devFile.files[0];
    if (!file) return;
    devNote.textContent = '正在导入…';
    try {
      const payload = JSON.parse(await file.text());
      const res = await fetch('/api/dev/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Dev-Token': devKey },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '导入失败');
      devNote.textContent = `导入完成：新增 ${data.users} 个账号、${data.history} 条历史。`;
    } catch (err) {
      devNote.textContent = '导入失败：' + (err.message || '文件格式不正确');
    } finally {
      devFile.value = '';
    }
  });

  // 连续按 3 个 ↑ 再按 4 个 h，打开开发者模式
  document.addEventListener('keydown', (e) => {
    if (!aiMask.hidden) return;
    const el = document.activeElement;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
    if (e.key === 'ArrowUp') {
      devSeq += '↑';
    } else if (e.key === 'h' || e.key === 'H') {
      devSeq += 'h';
    } else {
      devSeq = '';
      return;
    }
    if (devSeq.length > 12) devSeq = devSeq.slice(-12);
    if (devSeq.endsWith('↑↑↑hhhh')) {
      devSeq = '';
      if (devMask.hidden) openDev();
    }
  });

  document.addEventListener('click', (e) => {
    const authBtn = e.target.closest('[data-auth-open]');
    if (authBtn) {
      openAuth(authBtn.dataset.authOpen);
      return;
    }
    if (e.target.closest('#profile-logout')) {
      authLogout.click();
    }
  });

  (async () => {
    await loadMe();

    const initialParams = new URLSearchParams(location.search);
    const initial = initialParams.get('q');
    const initialFilter = initialParams.get('f');
    if (initialFilter) {
      initialFilter.split(',').forEach((token) => {
        const excluded = token.startsWith('!');
        const key = excluded ? token.slice(1) : token;
        if (FILTERS[key]) activeFilters.set(key, excluded ? 'exclude' : 'include');
      });
    }
    refreshFilterRow();
    renderTokens();

    if (location.hash === '#/history') {
      switchTab('history');
    } else if (location.hash === '#/profile') {
      switchTab('profile');
    }

    if (initial) {
      search(initial);
    } else {
      updateUrl('');
      renderEmpty();
    }
  })();
})();
