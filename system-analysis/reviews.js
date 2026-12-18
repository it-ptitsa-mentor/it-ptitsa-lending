(() => {
  const section = document.querySelector('#b11');
  const grid = section.querySelector('.review-grid');
  const cards = [...grid.children];
  const topics = [...section.querySelectorAll('[data-topic]')];
  const nav = section.querySelector('.review-controls .review-nav');
  const dialog = section.querySelector('dialog');
  const body = dialog.querySelector('.story-body');
  const modalNav = dialog.querySelector('.review-nav');
  const pageSize = () => innerWidth > 1050 ? 6 : innerWidth > 700 ? 4 : 2;
  let size = pageSize(), matches = cards, page = 0, story = 0;
  const pages = () => Math.ceil(matches.length / size);

  function counter(bar, pos, count) {
    bar.hidden = count <= 1;
    bar.querySelector('span').textContent = (pos + 1) + ' / ' + count;
  }
  function render() {
    const shown = matches.slice(page * size, (page + 1) * size);
    cards.forEach(card => { card.hidden = !shown.includes(card); });
    counter(nav, page, pages());
  }
  function filter(button) {
    topics.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    matches = cards.filter(c => button.dataset.topic === 'all' || button.dataset.topic === c.dataset.category);
    page = 0;
    render();
  }
  function showStory(index) {
    story = (index + matches.length) % matches.length;
    const card = matches[story];
    const head = card.querySelector('.review-meta');
    dialog.querySelector('.story-head span').textContent = 'Отзыв об IT Птице';
    dialog.querySelector('h3').textContent = 'Оффер ' + head.querySelector('h3').textContent +
      (head.querySelector('small') ? ' до налогов' : '');
    dialog.querySelector('.story-text').textContent = card.querySelector('template').content.textContent;
    dialog.querySelector('a').href = card.querySelector('a').href;
    counter(modalNav,story,matches.length);
    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0;
  }
  function step(delta) {
    if (dialog.open) return showStory(story + delta);
    page = (page + delta + pages()) % pages();
    render();
  }
  for (const bar of [nav,modalNav]) {
    bar.querySelector('.next').addEventListener('click', () => step(1));
    bar.querySelector('.back').addEventListener('click', () => step(-1));
  }
  topics.forEach(b => b.addEventListener('click', () => filter(b)));
  cards.forEach(card => card.querySelector('.read-story').addEventListener('click', () => showStory(matches.indexOf(card))));
  dialog.querySelector('.story-head button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    const rect=dialog.getBoundingClientRect();
    if(e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    page = Math.floor(story / size);
    render();
    matches[story].querySelector('.read-story').focus({preventScroll:true});
  });
  section.addEventListener('keydown', e => {
    if(e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    step(dir);
    if(!dialog.open && grid.contains(e.target)) matches[page*size].querySelector('button').focus({preventScroll:true});
  });
  for (const surface of [grid,body]) {
    let start;
    surface.addEventListener('touchstart', e=>{start=e.touches.length===1 ? e.touches[0] : null;},{passive:true});
    surface.addEventListener('touchend', e=>{
      if(!start) return;
      const x=e.changedTouches[0].clientX-start.clientX, y=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(x)>55 && Math.abs(x)>Math.abs(y)*1.6) step(x<0?1:-1);
    },{passive:true});
  }
  window.addEventListener('resize',()=>{
    const n=pageSize();
    if(n===size) return;
    page=Math.floor(page*size/n);
    size=n;
    render();
  });
  render();
})();
