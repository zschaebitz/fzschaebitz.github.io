// Optional: set this to the public site code from your GoatCounter account.
const goatCode = "schmierfupp";
(() => {
  'use strict';
  const one = (selector, scope = document) => scope.querySelector(selector);
  const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const pad = n => String(n).padStart(2, '0');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = one('#nav');
  const toggle = one('.menu');
  const active = one('[aria-current]', nav);
  const narrow = matchMedia('(max-width:760px)');
  const close = () => toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      close();
      toggle.focus();
    }
  });
  for (const evt of ['click', 'focusin']) {
    document.addEventListener(evt, e => { if (!e.target.closest('.mast')) close(); });
  }
  function mark(link = active) {
    nav.style.setProperty('--offset', link.offsetLeft + 'px');
    nav.style.setProperty('--length', link.offsetWidth + 'px');
  }
  for (const link of all('a', nav)) {
    for (const evt of ['pointerenter', 'focus']) link.addEventListener(evt, () => mark(link));
    link.addEventListener('click', close);
  }
  nav.addEventListener('pointerleave', () => mark());
  nav.addEventListener('focusout', () => mark());
  window.addEventListener('resize', () => mark());
  narrow.addEventListener('change', close);
  document.fonts.ready.then(() => mark());
  toggle.hidden = false;
  document.documentElement.classList.add('js');

  // Photograph viewer controls.
  function sequence(container, total, show) {
    let n = 0;
    function move(delta) { n = (n + delta + total) % total; show(n); }
    one('.prev', container).onclick = () => move(-1);
    one('.next', container).onclick = () => move(1);
    container.addEventListener('keydown', e => {
      if (['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    return index => { n = index; show(n); };
  }
  const box = one('dialog');
  if (box && typeof box.showModal === 'function') {
    const photos = all('.photo img');
    const open = sequence(box, photos.length, i => {
      const image = one('img', box);
      image.src = photos[i].src;
      image.alt = photos[i].alt;
      one('.pager span', box).textContent = pad(i + 1) + ' / ' + pad(photos.length);
    });
    photos.forEach((img, i) => img.closest('a').onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); open(i); box.showModal();
    });
    one('.close', box).onclick = () => box.close();
    box.onclick = e => { if (e.target.matches('dialog,.viewer')) box.close(); };
    let start;
    box.addEventListener('touchstart', e => {start = e.touches[0];}, {passive:true});
    box.addEventListener('touchend', e => {
      if (!start || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(50, Math.abs(dy)*1.5)) one(dx<0?'.next':'.prev',box).click();
    });
  }

  const copy = one('.copy');
  if (copy) {
    const email = one('.mail');
    const label = one('span',copy);
    let timer;
    copy.hidden = false;
    copy.onclick = async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(email.textContent.trim());
        label.textContent = 'Address copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(email.firstChild);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        label.textContent = 'Address selected. Use Copy.';
      }
      timer = setTimeout(() => label.textContent = 'Copy address', 4000);
    };
  }

  // Civil time follows Charlottesville's daylight saving transitions.
  const clock = one('.local');
  if (clock) {
    const localTime = new Intl.DateTimeFormat('en-US', {
      timeZone:'America/New_York', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
    });
    function updateTime() {
      const label = localTime.format(new Date());
      const [h,m] = label.split(':').map(Number);
      const time = one('time',clock);
      time.textContent = label;
      time.dateTime = label;
      one('.hours',clock).setAttribute('transform','rotate('+((h%12)*30+m/2)+')');
      one('.minutes',clock).setAttribute('transform','rotate('+(m*6)+')');
      setTimeout(updateTime, 60050 - Date.now()%60000);
    }
    updateTime();
  }

  // Two mirrored rose-engine engravings, drawn only on first paint and resize.
  const dial = one('.engraving canvas');
  if (dial && dial.getContext('2d')) {
    const ctx = dial.getContext('2d');
    function engrave() {
      const w=dial.clientWidth,h=dial.clientHeight;
      if (!w || !h) return;
      const d=Math.min(3,Math.max(2,window.devicePixelRatio));
      dial.width=Math.round(w*d); dial.height=Math.round(h*d);
      ctx.scale(d,d);
      const r=Math.min(w*.31, 560);
      const pi=Math.PI;
      for (const side of [1,-1]) {
        ctx.save();
        ctx.translate(side===1 ? -r*.18 : w+r*.18,h*.5);
        ctx.scale(side,1);
        ctx.lineWidth=.58;
        for(let j=0;j<88;j++) {
          const q=j/87;
          ctx.beginPath();
          ctx.strokeStyle='rgba(205,167,132,'+(.52-.23*q)+')';
          for(let i=0;i<=1400;i++) {
            const t=(i/1400-.5)*pi;
            const k=r*(.28+.565*q+(.115+.041*q)*Math.cos(16*t-10*q)+.024*Math.cos(32*t-13*q));
            const x=k*Math.cos(t), y=k*Math.sin(t);
            if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
          }
          ctx.stroke();
        }
        for (const radius of [.33,.345,.365,.56,.98,.992]) {
          ctx.beginPath();ctx.arc(0,0,r*radius,-pi/2,pi/2);
          ctx.strokeStyle='rgba(220,185,148,.43)';ctx.stroke();
        }
        for(let i=-90;i<=90;i++){
          const t=i*pi/180;
          const length=i%5 ? .009 : .022;
          ctx.beginPath();ctx.moveTo(r*.98*Math.cos(t),r*.98*Math.sin(t));
          ctx.lineTo(r*(.98-length)*Math.cos(t),r*(.98-length)*Math.sin(t));ctx.stroke();
        }
        ctx.restore();
      }
    }
    engrave();
    if ('ResizeObserver' in window) new ResizeObserver(engrave).observe(dial);
    else window.addEventListener('resize', engrave);
  }

  // No requests on local previews, without a site code, or with DNT enabled.
  if (/^[a-z0-9][a-z0-9-]*$/i.test(goatCode) && location.protocol === 'https:' &&
      ['zschaebitz.github.io','zschaebitz.info','www.zschaebitz.info','fzschaebitz.github.io'].includes(location.hostname) &&
      navigator.doNotTrack !== '1') {
    const tracker = document.createElement('script');
    tracker.async = true;
    tracker.dataset.goatcounter = 'https://' + goatCode + '.goatcounter.com/count';
    tracker.src = 'https://gc.zgo.at/count.js';
    document.head.appendChild(tracker);
  }
})();

