// 공통: 전체메뉴, 헤더 스크롤 상태, 숫자 카운트, 수행실적 목록
(() => {
  const $ = id => document.getElementById(id);

  /* 전체메뉴 열기/닫기 */
  const fm = $('fullMenu'), openBtn = $('menuToggle'), closeBtn = $('menuClose');
  const setMenu = open => {
    fm.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    openBtn.setAttribute('aria-expanded', String(open));
    if (open) closeBtn.focus(); else openBtn.focus();
  };
  openBtn?.addEventListener('click', () => setMenu(true));
  closeBtn?.addEventListener('click', () => setMenu(false));
  fm?.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && fm && !fm.hidden) setMenu(false); });

  /* 맨 위로 버튼: 조금 내려가면 표시 */
  const backtop = document.querySelector('.backtop');
  const hdr = document.getElementById('siteHeader');
  const onTop = () => { backtop?.classList.toggle('show', window.scrollY > 400); hdr?.classList.toggle('scrolled', window.scrollY > 10); };
  onTop(); window.addEventListener('scroll', onTop, { passive: true });

  /* 메인: 배경 영상 파일이 없으면 영상 자리를 숨기고 배경 사진을 보여줌 */
  const video = document.querySelector('.hero-video');
  if (video) {
    // 큰 화면(가로 1280px 이상)은 1080p, 그 외는 720p. 1080p를 못 읽으면 720p로, 그것도 못 읽으면 첫 장면 사진만 표시
    const list = window.innerWidth >= 1280 ? ['assets/video/hero-1080.mp4', 'assets/video/hero.mp4'] : ['assets/video/hero.mp4'];
    let n = 0;
    const tryNext = () => {
      if (n >= list.length) return;
      video.src = list[n++];
      video.load();
      const p = video.play(); if (p) p.catch(() => {});
    };
    video.addEventListener('error', tryNext);
    video.querySelector('source')?.remove();
    tryNext();
  }

  /* 숫자 띠: 화면에 보이면 0부터 올라가는 효과 */
  const counters = document.querySelectorAll('.count');
  if (counters.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, to = Number(el.dataset.to), start = to > 1000 ? to - 40 : 0, t0 = performance.now();
      const tick = now => { const k = Math.min(1, (now - t0) / 1200); el.textContent = Math.round(start + (to - start) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: .5 });
    counters.forEach(c => io.observe(c));
  }

  /* ------------------------------------------------------------
   * 수행실적 목록 — 여기만 고치면 메인과 수행실적 페이지에 함께 반영됩니다.
   * field: structure(구조검토) / development(개발행위) / survey(측량)
   * status: '진행중' 또는 '진행완료'  (위에 있을수록 최근 실적)
   * img: 썸네일 이미지 (assets/img 안의 파일), tags: 해시태그
   * ------------------------------------------------------------ */
  const PROJECTS = [
    { field: 'structure', status: '진행중',   name: '김해시 상동면 우계리 일원',   desc: '옹벽 구조물 안전점검', img: 'service-reinforced-earth-wall.webp', tags: ['옹벽', '안전점검'] },
    { field: 'structure', status: '진행중',   name: '김해시 한림면 안곡로 일원',   desc: '옹벽 구조물 안전점검', img: 'service-concrete-wall.webp',        tags: ['옹벽', '안전점검'] },
    { field: 'structure', status: '진행중',   name: '김해시 주촌면 내삼리 일원',   desc: '옹벽 구조물 안전점검', img: 'service-reinforced-earth-wall.webp', tags: ['옹벽', '안전점검'] },
    { field: 'structure', status: '진행완료', name: '경상남도 함안군 가야읍 일원', desc: '옹벽 구조물 안전점검', img: 'service-concrete-wall.webp',        tags: ['옹벽', '함안군'] },
    { field: 'structure', status: '진행완료', name: '김해시 상동면 매리 2단',      desc: '옹벽 구조물 안전점검', img: 'service-reinforced-earth-wall.webp', tags: ['2단 옹벽', '안전점검'] },
    { field: 'structure', status: '진행완료', name: '김해시 상방동 일원',          desc: '교량 구조물 안전점검', img: 'service-bridge.webp',               tags: ['교량', '안전점검'] },
  ];
  const FIELD_LABEL = { structure: '구조검토', development: '개발행위', survey: '측량' };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const badges = p => {
    const b = el('div', 'badges');
    b.append(el('span', 'badge ' + p.field, FIELD_LABEL[p.field] || p.field), el('span', 'badge' + (p.status === '진행중' ? ' ongoing' : ''), p.status));
    return b;
  };

  // 수행실적 페이지: 카드 그리드
  document.querySelectorAll('.project-grid:not(#projectGrid)').forEach(grid => {
    PROJECTS.forEach(p => {
      const card = el('article', 'project-card'); card.dataset.field = p.field;
      card.append(badges(p), el('h3', null, p.name), el('p', null, p.desc));
      grid.append(card);
    });
  });
  // 메인: 썸네일 + 해시태그 카드
  document.querySelectorAll('.project-list').forEach(list => {
    PROJECTS.slice(0, Number(list.dataset.limit) || 4).forEach(p => {
      const card = el('article', 'pl-card');
      const th = el('div', 'pl-thumb'); const img = el('img'); img.src = 'assets/img/' + p.img; img.alt = ''; img.loading = 'lazy'; th.append(img);
      const body = el('div', 'pl-body'); const tags = el('div', 'tags');
      (p.tags || []).forEach(t => tags.append(el('span', null, '#' + t)));
      body.append(badges(p), el('h3', null, p.name), el('p', null, p.desc), tags);
      card.append(th, body); list.append(card);
    });
  });

  // 수행실적 페이지: 분야별 보기
  const filter = document.querySelector('.filter');
  filter?.addEventListener('click', e => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    const key = btn.dataset.filter;
    filter.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    let shown = 0;
    document.querySelectorAll('.project-grid .project-card').forEach(c => {
      c.hidden = key !== 'all' && c.dataset.field !== key;
      if (!c.hidden) shown++;
    });
    let empty = $('projectEmpty');
    if (!empty) {
      empty = el('p', 'note', '이 분야의 실적은 준비 중입니다.'); empty.id = 'projectEmpty';
      document.querySelector('.project-grid').after(empty);
    }
    empty.hidden = shown > 0;
  });

  /* 사업영역 상세: 인쇄 · 주소 복사 */
  document.querySelectorAll('.share-btn').forEach(b => b.addEventListener('click', async () => {
    const st = document.querySelector('.share-status');
    if (b.dataset.act === 'print') { window.print(); return; }
    try { await navigator.clipboard.writeText(location.href); st.textContent = '주소를 복사했습니다.'; }
    catch { st.textContent = location.href; }
  }));
})();

// 메가 메뉴: 가운데 목록이 해당 상단 메뉴 글자 바로 아래에 오도록 위치 맞춤
(() => {
  const place = dd => {
    const link = dd.querySelector(':scope > a'), inner = dd.querySelector('.mega-in');
    if (!link || !inner) return;
    const pad = parseFloat(getComputedStyle(inner).paddingLeft) || 0;
    const x = link.getBoundingClientRect().left - inner.getBoundingClientRect().left - pad - 20;
    inner.style.setProperty('--mega-x', Math.max(160, x) + 'px');
  };
  const all = () => document.querySelectorAll('.nav-dd').forEach(place);
  document.querySelectorAll('.nav-dd').forEach(dd => { dd.addEventListener('mouseenter', () => place(dd)); dd.addEventListener('focusin', () => place(dd)); });
  window.addEventListener('resize', all); window.addEventListener('load', all); all();
})();

// 기술자료 폴더(사업영역) + 분류 필터.
// 주소 끝 #safety·#structure·#survey·#development 로 폴더를, 메뉴의 tech.html?cat=법 처럼 분류(또는 폴더 이름)를 바로 엽니다.
const techFilter = () => {
  const folders = [...document.querySelectorAll('.tech-folder')], chips = [...document.querySelectorAll('.tech-chip')];
  const empty = document.querySelector('.tech-empty');
  const cur = (list, key) => (list.find(x => x.classList.contains('is-on')) || {}).dataset?.[key] || 'all';
  const apply = () => {
    const area = cur(folders, 'area'), cat = cur(chips, 'cat');
    let shown = 0;
    document.querySelectorAll('.tech-card').forEach(card => {
      card.hidden = !((area === 'all' || card.dataset.area === area) && (cat === 'all' || card.dataset.cat === cat));
      if (!card.hidden) shown++;
    });
    chips.forEach(c => { c.hidden = c.dataset.cat !== 'all' && area !== 'all' && c.dataset.area !== area; }); // 고른 폴더의 분류만
    if (empty) empty.hidden = shown > 0;
  };
  const pick = (list, el) => list.forEach(x => { x.classList.toggle('is-on', x === el); if (x.matches('.tech-folder')) x.setAttribute('aria-pressed', x === el); });
  folders.forEach(f => f.onclick = () => { pick(folders, f); pick(chips, chips[0]); apply();
    history.replaceState(null, '', f.dataset.area === 'all' ? location.pathname : location.pathname + '#' + f.dataset.area); });
  chips.forEach(c => c.onclick = () => { pick(chips, c); apply(); });
  const open = () => {
    const want = new URLSearchParams(location.search).get('cat'), hash = location.hash.slice(1);
    const byHash = folders.find(x => x.dataset.area === hash);
    const f = byHash || (want && folders.find(x => x.querySelector('span')?.textContent === want));
    const c = !byHash && want && chips.find(x => x.dataset.cat === want);
    if (c) { pick(folders, folders.find(x => x.dataset.area === c.dataset.area) || folders[0]); pick(chips, c); }
    else if (f) { pick(folders, f); pick(chips, chips[0]); }
    apply();
  };
  window.onhashchange = open; open();
};
techFilter();

// 기술자료: 블로그에서 자동으로 가져온 글(assets/data/blog.json)이 있으면 카드로 표시
(() => {
  const grid = document.querySelector('.tech-grid');
  if (!grid || grid.dataset.static) return; // tech.html에 정적 목록이 이미 있으면 그대로 사용 (sync_blog.py가 생성)
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  fetch('assets/data/blog.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(posts => {
    if (!Array.isArray(posts) || !posts.length) return;
    grid.replaceChildren(...posts.filter(p => /^https:\/\//.test(p.link || '')).map(p => {
      const a = el('a', 'tech-card'); a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; a.dataset.cat = p.category || ''; a.dataset.area = p.area || 'safety';
      a.append(el('span', 'tc-cat', p.category || p.source || ''), el('h3', '', p.title), el('p', '', p.summary || ''));
      const f = el('div', 'tc-foot'); f.append(el('span', 'tc-date', [p.date, p.source].filter(Boolean).join(' · ')), el('span', 'tc-more', '→'));
      a.append(f); return a;
    }));
    const box = document.querySelector('.tech-folders');
    if (box) box.querySelectorAll('.tech-folder').forEach(f => { const n = f.dataset.area === 'all' ? posts.length : posts.filter(p => p.area === f.dataset.area).length; const em = f.querySelector('em'); if (em) em.textContent = n; });
    techFilter(); // 분류 칩은 tech.html 정적 목록(sync_blog.py)에 있는 것을 그대로 씀
  }).catch(() => {});
})();

// 메뉴의 + 버튼: 하위 메뉴(법·지침·점검사례) 펼치기/접기
document.querySelectorAll('.sub-toggle').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); e.stopPropagation();
  const list = document.getElementById(b.getAttribute('aria-controls')); if (!list) return;
  const open = list.hidden; list.hidden = !open;
  b.setAttribute('aria-expanded', open); b.textContent = open ? '−' : '+';
  b.setAttribute('aria-label', '구조물 안전점검 하위 메뉴 ' + (open ? '접기' : '펼치기'));
}));

// 메뉴의 + 버튼: 하위 메뉴(법·지침·점검사례) 펼치기/접기
document.querySelectorAll('.sub-toggle').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); e.stopPropagation();
  const list = document.getElementById(b.getAttribute('aria-controls')); if (!list) return;
  const open = list.hidden; list.hidden = !open;
  b.setAttribute('aria-expanded', open); b.textContent = open ? '−' : '+';
  b.setAttribute('aria-label', '구조물 안전점검 하위 메뉴 ' + (open ? '접기' : '펼치기'));
}));
