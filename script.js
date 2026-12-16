(() => {
  const btn=document.querySelector('.menu-toggle');
  const menu=document.getElementById('mobile-nav');
  if(!btn||!menu)return;
  const close=()=>{menu.hidden=true;btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label','메뉴 열기')};
  btn.addEventListener('click',()=>{const opening=menu.hidden;menu.hidden=!opening;btn.setAttribute('aria-expanded',String(opening));btn.setAttribute('aria-label',opening?'메뉴 닫기':'메뉴 열기')});
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!btn.contains(e.target))close()});
  window.addEventListener('resize',()=>{if(window.innerWidth>850)close()});
})();
