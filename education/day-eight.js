(() => {
  const rows=document.querySelectorAll('[data-day-step]');
  if(!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('is-active',e.isIntersecting)),{rootMargin:'-15% 0px -25% 0px',threshold:.2});
  rows.forEach(row=>observer.observe(row));
})();
