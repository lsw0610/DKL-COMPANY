// 고객문의: 기존 dkleng.co.kr 과 같은 Google Apps Script 접수 시스템을 사용합니다.
(() => {
  const API_URL = 'https://script.google.com/macros/s/AKfycbwKjBOCrtrxnJyYz7ILXfzWTbSmNfcaI4bdukRpvnIEdpU7XKb90y1AxepzJ7uTiTV6/exec';
  const GOOGLE_ORIGIN = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|google\.com)$/;
  const $ = id => document.getElementById(id);

  // 상담 분야에 따라 세부 업무 목록을 바꿉니다.
  const REQUESTS = {
    '구조검토': ['옹벽·보강토옹벽 구조검토', '사면·석축 안정성 검토', '지반·기초 검토', '보수·보강 방안 검토', '인허가용 구조검토서', '기타'],
    '개발행위허가': ['사전 입지·규제 검토', '개발행위허가 도서 작성', '배수·옹벽·사면 계획', '준공 지원', '기타'],
    '측량': ['현황측량', '지형측량', '종·횡단측량', '공사측량', '준공측량', '변위 측정', '기타'],
    '안전점검·진단': ['정기안전점검', '정밀안전점검', '정밀안전진단', '기타'],
    '여러 분야 / 잘 모르겠음': ['상담 후 결정'],
  };
  const facility = $('facility'), request = $('request');
  facility?.addEventListener('change', () => {
    const list = REQUESTS[facility.value] || [];
    request.replaceChildren(new Option(list.length ? '선택해 주세요' : '상담 분야를 먼저 선택해 주세요', ''));
    list.forEach(v => request.append(new Option(v, v)));
    if (list.length === 1) request.value = list[0];
  });
  // 사업분야 페이지에서 ?field=구조검토 형태로 들어오면 미리 선택합니다.
  const pre = new URLSearchParams(location.search).get('field');
  if (pre && REQUESTS[pre]) { facility.value = pre; facility.dispatchEvent(new Event('change')); }

  const form = $('consultForm'), status = $('formStatus');
  const submit = form?.querySelector('button[type="submit"]');
  let waitingToken = null, timer = null;

  function receiver() {
    let f = $('dklInquiryReceiver');
    if (!f) { f = document.createElement('iframe'); f.name = f.id = 'dklInquiryReceiver'; f.hidden = true; f.title = '상담 접수 결과'; document.body.append(f); }
    return f;
  }

  form?.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) {
      status.textContent = $('privacy').checked ? '필수 항목을 확인해 주세요.' : '개인정보 수집 및 이용에 동의해 주세요.';
      return;
    }
    if ($('botTrap').value) { status.textContent = '자동 입력이 감지되었습니다. 새로고침 후 다시 작성해 주세요.'; return; }
    if (waitingToken) { status.textContent = '이전 접수 결과를 확인 중입니다. 잠시 기다려 주세요.'; return; }
    const token = Date.now() + Math.random().toString(36).slice(2);
    waitingToken = token; submit.disabled = true; status.textContent = '접수 내용을 전송하고 있습니다…';
    const payload = document.createElement('form');
    payload.method = 'POST'; payload.action = API_URL; payload.target = receiver().name; payload.hidden = true;
    const data = { token, consent: 'yes', website: '' };
    ['subject', 'region', 'facility', 'request', 'location', 'name', 'phone', 'email', 'organization', 'message'].forEach(k => data[k] = $(k)?.value || '');
    Object.entries(data).forEach(([k, v]) => { const i = document.createElement('input'); i.name = k; i.value = v; payload.append(i); });
    document.body.append(payload);
    payload.submit();
    setTimeout(() => payload.remove(), 30000);
    timer = setTimeout(() => {
      if (waitingToken !== token) return;
      waitingToken = null; submit.disabled = false;
      status.textContent = '접수 완료 화면으로 연결되지 않았습니다. 이미 접수되었을 수 있으니 다시 제출하기 전에 전화(055-321-4644)로 확인해 주세요.';
    }, 30000);
  });

  window.addEventListener('message', event => {
    if (!waitingToken || !GOOGLE_ORIGIN.test(event.origin)) return;
    let data = event.data;
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return; } }
    if (!data || data.type !== 'dkl-inquiry-response' || data.token !== waitingToken) return;
    waitingToken = null; clearTimeout(timer); submit.disabled = false;
    if (!data.ok) { status.textContent = '접수 실패: ' + (data.message || '잠시 후 다시 시도해 주세요.'); return; }
    form.reset(); status.textContent = '';
    $('consultReceiptNo').textContent = data.number || '확인 필요';
    $('consultEmailNotice').textContent = data.customerEmailSent ? '입력하신 이메일로 접수 확인 메일을 보냈습니다.' : '접수번호를 보관해 주세요.';
    form.hidden = true; $('consultSuccess').hidden = false;
    $('consultSuccess').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('consultAgain')?.addEventListener('click', () => {
    $('consultSuccess').hidden = true; form.hidden = false; form.reset();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
