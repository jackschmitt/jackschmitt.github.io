(() => {
  const detail = document.getElementById('detail');
  const detailBody = document.getElementById('detail-body');
  const viewer = document.getElementById('viewer');
  const stage = document.getElementById('viewer-stage');
  const caption = document.getElementById('viewer-caption');
  const prev = document.getElementById('viewer-prev');
  const next = document.getElementById('viewer-next');
  let media = [];
  let index = 0;

  // Close buttons, and a click on the backdrop. Escape is built into <dialog>.
  [detail, viewer].forEach(dialog => {
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  });

  // Frames and project buttons open the matching <template>.
  document.querySelectorAll('[data-project]').forEach(tile => {
    tile.addEventListener('click', () => {
      const template = document.getElementById(`tpl-${tile.dataset.project}`);
      detailBody.replaceChildren(template.content.cloneNode(true));
      setUpGallery();
      detail.showModal();
      detail.scrollTop = 0;
    });
  });

  // Emptying the dialog also stops any video.
  detail.addEventListener('close', () => { if (!detail.open) detailBody.replaceChildren(); });
  viewer.addEventListener('close', () => stage.replaceChildren());

  // Every photo and video in a project opens full size, with previous and next.
  function setUpGallery() {
    const items = [...detailBody.querySelectorAll('.gallery-item')];
    media = items.map(item => {
      const img = item.querySelector('img');
      return {
        video: 'video' in img.dataset,
        src: img.dataset.video || img.getAttribute('src'),
        alt: img.dataset.title || img.alt,
        caption: item.querySelector('figcaption').textContent.trim()
      };
    });
    items.forEach((item, i) => {
      item.classList.toggle('is-video', media[i].video);
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', `${media[i].video ? 'Play' : 'View larger'}: ${media[i].caption}`);
      item.addEventListener('click', () => open(i));
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    });
  }

  function open(i) {
    show(i);
    viewer.showModal();
  }

  function show(i) {
    index = (i + media.length) % media.length;
    const item = media[index];
    const file = item.src.endsWith('.mp4');
    const el = document.createElement(file ? 'video' : item.video ? 'iframe' : 'img');
    if (file) { el.ariaLabel = item.alt; el.controls = el.autoplay = el.muted = el.loop = el.playsInline = true; }
    el.src = item.src;
    if (item.video && !file) { el.title = item.alt; el.allowFullscreen = true; el.referrerPolicy = 'strict-origin-when-cross-origin'; }
    else if (!file) el.alt = item.alt;
    stage.replaceChildren(el);
    const many = media.length > 1;
    caption.textContent = many ? `${item.caption} (${index + 1} of ${media.length})` : item.caption;
    prev.hidden = next.hidden = !many;
  }

  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  viewer.addEventListener('keydown', e => {
    if (media.length < 2) return;
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });

  let startX = null;
  stage.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (startX === null || media.length < 2) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();

// GitHub chart. The numbers come from .github/update-contributions.sh, which runs every Monday.
(async () => {
  const calendar = document.getElementById('calendar');
  const data = await fetch('assets/data/contributions.json').then(r => r.json());
  const day = new Date(`${data.start}T12:00:00Z`);
  let week, month;
  data.counts.forEach((count, i) => {
    const weekday = day.getUTCDay();
    if (!week || weekday === 0) {
      week = calendar.appendChild(document.createElement('div'));
      week.className = 'week';
      const name = day.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
      if (name !== month && day.getUTCDate() <= 7) week.appendChild(document.createElement('b')).textContent = name;
      month = name;
    }
    const cell = week.appendChild(document.createElement('i'));
    cell.dataset.level = data.levels[i];
    cell.style.gridRow = weekday + 1;
    cell.title = `${count} on ${day.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}`;
    day.setUTCDate(day.getUTCDate() + 1);
  });
  const total = `${data.total.toLocaleString('en-US')} contributions in the last year`;
  calendar.setAttribute('role', 'img');
  calendar.setAttribute('aria-label', total);
  document.getElementById('calendar-total').textContent = total;
})();
