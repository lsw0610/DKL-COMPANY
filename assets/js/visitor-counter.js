// Counts are shared by the dedicated server, never calculated from this browser's history.
(() => {
  const counter = document.getElementById('visitorCounter');
  const today = document.getElementById('visitorToday');
  const total = document.getElementById('visitorTotal');
  if (!counter || !today || !total) return;

  const unavailable = () => {
    counter.title = '현재 방문자 수를 확인할 수 없습니다.';
    for (const element of [today, total]) element.setAttribute('aria-label', '확인 불가');
  };
  let endpoint;
  try {
    endpoint = new URL(typeof CONFIG === 'undefined' ? '' : CONFIG.visitorApiUrl);
    // Protect the inquiry backend from accidentally receiving visitor submissions.
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint.href) ||
        endpoint.href === CONFIG.apiUrl) throw new Error('Invalid counter endpoint');
  } catch {
    unavailable();
    return;
  }

  // Where the visitor came from: UTM tags, else the referrer host, else 'direct'.
  // Only short, cleaned text is sent (never a full URL or query string), once per browser session.
  const SOURCE_KEY = 'dkl.visitorSource.v1';
  const cleanPart = (value) => String(value || '')
    .replace(/[^\p{L}\p{N} ._+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const sourceFromPage = () => {
    const params = new URLSearchParams(location.search);
    const utm = [params.get('utm_source'), params.get('utm_medium'), params.get('utm_campaign')]
      .map(cleanPart).filter(Boolean);
    if (utm.length) return utm.join(' / ');
    let host = '';
    try { host = new URL(document.referrer).hostname; } catch { /* no referrer */ }
    if (!host || host === location.hostname) return 'direct';
    return cleanPart(host.replace(/^www\./, '')) || 'direct';
  };
  let source;
  try {
    source = sessionStorage.getItem(SOURCE_KEY);
    if (!source) {
      source = sourceFromPage();
      sessionStorage.setItem(SOURCE_KEY, source);
    }
  } catch {
    source = sourceFromPage();
  }

  let visitorId;
  let token;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  try {
    visitorId = localStorage.getItem('dkl.visitorId.v1');
    if (!uuid.test(visitorId || '')) {
      visitorId = crypto.randomUUID();
      localStorage.setItem('dkl.visitorId.v1', visitorId);
    }
    token = crypto.randomUUID();
  } catch {
    // Counting with a fresh ID on every reload would inflate the shared total.
    unavailable();
    return;
  }

  const frame = document.createElement('iframe');
  frame.name = 'dklVisitor_' + token;
  frame.title = '방문자 수 확인';
  frame.hidden = true;
  const request = document.createElement('form');
  request.method = 'POST';
  request.action = endpoint.href;
  request.target = frame.name;
  request.hidden = true;
  // Page views: only the page path (no query or hash), and never from the owner's own devices.
  const OWNER_KEY = 'dkl.owner.v1';
  try {
    if (location.hash === '#dkl-owner-on') localStorage.setItem(OWNER_KEY, '1');
    if (location.hash === '#dkl-owner-off') localStorage.removeItem(OWNER_KEY);
  } catch { /* storage unavailable */ }
  let isOwner = false;
  try { isOwner = localStorage.getItem(OWNER_KEY) === '1'; } catch { /* storage unavailable */ }
  const pagePath = () => {
    const path = location.pathname.replace(/index\.html$/, '')
      .replace(/[^A-Za-z0-9._\/-]/g, '').slice(0, 120);
    return path || '/';
  };
  const fields = {visitorId, token, origin: location.origin, source};
  if (!isOwner) {
    fields.page = pagePath();
    // Only the device kind is sent: 'mobile' or 'desktop'. No user agent string.
    fields.device = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ? 'mobile' : 'desktop';
  }
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    request.append(input);
  }

  const cleanup = () => {
    clearTimeout(timer);
    window.removeEventListener('message', receive);
    request.remove();
    frame.remove();
  };
  const receive = (event) => {
    let origin;
    try { origin = new URL(event.origin); } catch { return; }
    if (origin.protocol !== 'https:' ||
        !(origin.hostname === 'script.google.com' || origin.hostname === 'googleusercontent.com' ||
          origin.hostname.endsWith('.googleusercontent.com'))) return;
    const data = event.data;
    if (!data || data.type !== 'dkl-visitors-response' || data.token !== token) return;
    cleanup();
    if (data.ok !== true || !Number.isSafeInteger(data.today) || !Number.isSafeInteger(data.total) ||
        data.today < 0 || data.total < data.today || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
      unavailable();
      return;
    }
    today.textContent = data.today.toLocaleString('ko-KR');
    total.textContent = data.total.toLocaleString('ko-KR');
    today.removeAttribute('aria-label');
    total.removeAttribute('aria-label');
    counter.title = data.date + ' 한국 시간 기준 · 같은 브라우저는 하루 한 번 집계 · 총방문자는 집계 시작 이후 일별 방문자의 누적 합계입니다.';
  };
  const timer = setTimeout(() => { cleanup(); unavailable(); }, 30000);
  window.addEventListener('message', receive);
  document.body.append(frame, request);
  try { request.submit(); } catch { cleanup(); unavailable(); }
})();
