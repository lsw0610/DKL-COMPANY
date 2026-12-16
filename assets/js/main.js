// 공통: 모바일 메뉴, 수행실적 목록
(() => {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('nav');
  toggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  });

  /* ------------------------------------------------------------
   * 수행실적 목록 — 여기만 고치면 홈과 수행실적 페이지에 함께 반영됩니다.
   * field: structure(구조검토) / development(개발행위) / survey(측량)
   * status: '진행중' 또는 '진행완료'  (위에 있을수록 최근 실적)
   * ------------------------------------------------------------ */
  const PROJECTS = [
    { field: 'structure', status: '진행중',   name: '김해시 상동면 우계리 일원',   desc: '옹벽 구조물 안전점검' },
    { field: 'structure', status: '진행중',   name: '김해시 한림면 안곡로 일원',   desc: '옹벽 구조물 안전점검' },
    { field: 'structure', status: '진행중',   name: '김해시 주촌면 내삼리 일원',   desc: '옹벽 구조물 안전점검' },
    { field: 'structure', status: '진행완료', name: '경상남도 함안군 가야읍 일원', desc: '옹벽 구조물 안전점검' },
    { field: 'structure', status: '진행완료', name: '김해시 상동면 매리 2단',      desc: '옹벽 구조물 안전점검' },
    { field: 'structure', status: '진행완료', name: '김해시 상방동 일원',          desc: '교량 구조물 안전점검' },
  ];
  const FIELD_LABEL = { structure: '구조검토', development: '개발행위', survey: '측량' };

  document.querySelectorAll('.project-grid').forEach(grid => {
    const limit = Number(grid.dataset.limit) || PROJECTS.length;
    PROJECTS.slice(0, limit).forEach(p => {
      const card = document.createElement('article');
      card.className = 'project-card';
      card.dataset.field = p.field;
      const badges = document.createElement('div'); badges.className = 'badges';
      const f = document.createElement('span'); f.className = 'badge ' + p.field; f.textContent = FIELD_LABEL[p.field] || p.field;
      const s = document.createElement('span'); s.className = 'badge' + (p.status === '진행중' ? ' ongoing' : ''); s.textContent = p.status;
      badges.append(f, s);
      const h = document.createElement('h3'); h.textContent = p.name;
      const d = document.createElement('p'); d.textContent = p.desc;
      card.append(badges, h, d);
      grid.append(card);
    });
  });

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
    let empty = document.getElementById('projectEmpty');
    if (!shown) {
      if (!empty) {
        empty = document.createElement('p'); empty.id = 'projectEmpty'; empty.className = 'note';
        empty.textContent = '이 분야의 실적은 준비 중입니다.';
        document.querySelector('.project-grid').after(empty);
      }
      empty.hidden = false;
    } else if (empty) empty.hidden = true;
  });
})();
