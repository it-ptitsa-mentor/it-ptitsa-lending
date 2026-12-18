(() => {
  const page = document.documentElement;
  const mode = document.getElementById('theme');
  const reader = document.getElementById('reader');
  const button = document.getElementById('toc-button');
  const panel = document.getElementById('toc');
  const topLink = document.getElementById('to-top');
  const links = [...panel.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(link.dataset.id));
  const marks = Array.from(button.querySelectorAll('i'));
  const wide = window.matchMedia('(min-width: 1101px) and (hover: hover)');
  const header = document.querySelector('header');

  function updateTheme() {
    const dark = page.dataset.theme === 'dark';
    mode.setAttribute('aria-pressed', String(dark));
    mode.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  }
  updateTheme();
  mode.addEventListener('click', () => {
    const next = page.dataset.theme === 'dark' ? 'light' : 'dark';
    page.dataset.theme = next;
    updateTheme();
    try { localStorage.setItem('it-ptitsa:sa:theme', next); } catch {}
  });

  let active = -1;
  let framePending = false;
  function locate() {
    framePending = false;
    let current = 0;
    const marker = header.offsetHeight + (innerHeight - header.offsetHeight) * .20;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= marker) current = i;
    });
    if (Math.ceil(scrollY + innerHeight) >= page.scrollHeight - 2) current = sections.length - 1;
    topLink.hidden = scrollY < 240;
    if (active === current) return;
    if (active >= 0) {
      marks[active].classList.remove('active');
      links[active].removeAttribute('aria-current');
    }
    active = current;
    marks[active].classList.add('active');
    links[active].setAttribute('aria-current', 'location');
  }
  function schedule() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(locate);
  }
  locate();
  document.fonts.ready.then(schedule);
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  // Повторно выравниваем прямую ссылку после пересчёта высот шрифтов и карточек.
  function jumpTo(target) {
    if (target === document.body || target === sections[0]) window.scrollTo({top:0, behavior:'instant'});
    else target.scrollIntoView({block:'start', behavior:'instant'});
    locate();
  }
  function alignHash() {
    const target = document.getElementById(location.hash.slice(1));
    if (target === document.body || sections.includes(target)) jumpTo(target);
    else schedule();
  }
  if (location.hash) history.scrollRestoration = 'manual';
  addEventListener('pageshow', event => {
    if (event.persisted) return schedule();
    document.fonts.ready.then(() => requestAnimationFrame(alignHash));
  });
  addEventListener('hashchange', alignHash);


  let hover = false;
  let leaveTimer;
  function display(open, byHover = false) {
    clearTimeout(leaveTimer);
    hover = byHover;
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      const selected = links[active];
      panel.scrollTop = selected.offsetTop - panel.clientHeight / 2 + selected.clientHeight / 2;
    }
  }
  reader.addEventListener('pointerenter', e => {
    if (wide.matches && e.pointerType === 'mouse' && panel.hidden) display(true, true);
  });
  reader.addEventListener('pointerleave', () => {
    if (hover && !panel.contains(document.activeElement)) leaveTimer = setTimeout(() => display(false), 200);
  });
  button.addEventListener('click', () => display(panel.hidden || hover));
  document.addEventListener('pointerdown', e => {
    if (!reader.contains(e.target)) display(false);
  });
  document.addEventListener('focusin', e => {
    if (!reader.contains(e.target)) display(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) {
      display(false);
      button.focus({preventScroll:true});
    }
  });
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      e.preventDefault();
      display(false);
      const isTop = target === document.body || target === sections[0];
      const dest = isTop ? document.querySelector('.brand') : target;
      if (!isTop) dest.setAttribute('tabindex', '-1');
      dest.focus({preventScroll:true});
      jumpTo(target);
      try { history.replaceState(null, '', isTop ? location.pathname + location.search : link.hash); } catch {}
    });
  });
})();
