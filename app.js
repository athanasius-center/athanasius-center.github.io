/* =====================================================================
   الحركة والتفاعل. المحتوى نفسه مكتوب في HTML جاهز،
   فالصفحة بتتقرأ كاملة من غير جافاسكريبت.
   ===================================================================== */

const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const ar = n => String(n).replace(/[0-9]/g, d => AR[+d]);
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* روابط التبويبات القديمة (#audio …) تتحول للصفحة الحقيقية */
const HASH = {
  about: 'index.html', lectures: 'lectures.html', audio: 'audio.html',
  publications: 'publications.html', contact: 'contact.html'
};
if (location.hash) {
  const k = location.hash.slice(1).split('?')[0];
  if (HASH[k]) location.replace(HASH[k]);
}


/* ---------------- لمعة الكروت عند أول ظهور (موبايل) ---------------- */
function shineCards(){
  const cards = document.querySelectorAll('.card.has-bg:not(.seen)');
  if (!cards.length) return;
  if (!('IntersectionObserver' in window) || reduce){
    cards.forEach(c => c.classList.add('seen'));
    return;
  }
  const so = new IntersectionObserver(es => {
    es.forEach(en => {
      if (en.isIntersecting){ en.target.classList.add('seen'); so.unobserve(en.target); }
    });
  }, { threshold: 0.45 });
  cards.forEach(c => so.observe(c));
}

/* ---------------- reveal on scroll ---------------- */
let io;
function observeReveals(){
  if (!('IntersectionObserver' in window) || reduce){
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('shown'));
    document.querySelectorAll('.card').forEach(c => c.classList.add('in'));
    return;
  }
  if (!io){
    io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting){ en.target.classList.add('shown'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }
  document.querySelectorAll('.reveal:not(.shown)').forEach(el => io.observe(el));
}
function staggerCards(root){
  shineCards();
  (root || document).querySelectorAll('.card:not(.in)').forEach((c, i) => {
    c.style.setProperty('--i', Math.min(i, 8));
    c.classList.add('in');
  });
}

/* ---------------- counters ---------------- */
function hoursText(totalSecs){
  const h = Math.floor(totalSecs / 3600), m = Math.round((totalSecs % 3600) / 60);
  return ar(h) + ':' + ar(String(m).padStart(2, '0'));
}
function animateCount(el, to, isHours){
  if (reduce){ el.textContent = isHours ? hoursText(to) : ar(to); return; }
  const dur = 900, t0 = performance.now();
  (function step(t){
    const p = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = isHours ? hoursText(to * eased) : ar(Math.round(to * eased));
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}
let counted = false;
function runCounters(){
  if (counted) return;
  counted = true;
  const s = document.getElementById('stats');
  if (!s) return;
  const go = () => {
    s.querySelectorAll('[data-count]').forEach(b => animateCount(b, +b.dataset.count, false));
    const hb = s.querySelector('[data-hours]');
    if (hb) animateCount(hb, +hb.dataset.hours, true);
  };
  if ('IntersectionObserver' in window && !reduce){
    const o = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)){ go(); o.disconnect(); }
    }, { threshold: 0.3 });
    o.observe(s);
  } else go();
}

/* ---------------- filters + search on the lectures page ---------------- */
const gridEl = document.getElementById('lectureGrid');
const filtersEl = document.getElementById('filters');
const emptyEl = document.getElementById('lectureEmpty');
const qEl = document.getElementById('q');
let activeSeries = 'all';

function cards(){
  return gridEl ? [...gridEl.querySelectorAll('.card')] : [];
}
function applyFilters(){
  if (!gridEl) return;
  const q = qEl ? qEl.value.trim() : '';
  let shown = 0;
  cards().forEach(c => {
    const okSeries = activeSeries === 'all' || c.dataset.series === activeSeries;
    const okText = !q || c.textContent.includes(q);
    const on = okSeries && okText;
    c.hidden = !on;
    if (on) shown++;
  });
  if (emptyEl) emptyEl.classList.toggle('hidden', shown > 0);
}
if (filtersEl){
  filtersEl.addEventListener('click', e => {
    const b = e.target.closest('.chip');
    if (!b) return;
    activeSeries = b.dataset.key;
    [...filtersEl.children].forEach(c => c.setAttribute('aria-pressed', String(c === b)));
    applyFilters();
  });
}
if (qEl) qEl.addEventListener('input', applyFilters);
applyFilters();

/* ---------------- player modal ---------------- */
const modal = document.getElementById('modal');
const player = document.getElementById('player');
const mTitle = document.getElementById('modalTitle');
const mSub = document.getElementById('modalSub');
const mLink = document.getElementById('modalLink');

function openPlayer(card){
  if (!modal || !player) return true;
  const id = card.dataset.id;
  if (!id) return true;
  player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0"
    title="${card.querySelector('.card-title').textContent}"
    allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture"
    allowfullscreen></iframe>`;
  mTitle.textContent = card.querySelector('.card-title').textContent;
  mSub.textContent = (card.querySelector('.card-meta') || {}).textContent || '';
  mLink.href = 'https://www.youtube.com/watch?v=' + id;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  document.getElementById('modalClose').focus();
  return false;
}
function closePlayer(){
  modal.classList.add('hidden');
  player.innerHTML = '';
  document.body.style.overflow = '';
}
if (gridEl){
  gridEl.addEventListener('click', e => {
    const c = e.target.closest('.card[data-id]');
    if (!c) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    openPlayer(c);
  });
}
if (modal){
  document.getElementById('modalClose').addEventListener('click', closePlayer);
  modal.addEventListener('click', e => { if (e.target === modal) closePlayer(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closePlayer();
  });
}

/* ---------------- boot ---------------- */
staggerCards(document);
observeReveals();
runCounters();

/* =====================================================================
   مشغّل صوت واحد لكل الصفحة، وعارض PDF جوه الصفحة.
   ===================================================================== */

/* ---------------- audio player ---------------- */
const audio = new Audio();
audio.preload = 'metadata';
let currentCard = null;
let rate = 1;

const RATES = [1, 1.25, 1.5, 2];
const rateLabel = r => (r === 1 ? '1×' : String(r).replace('.', '٫') + '×');

function fmt(sec){
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return ar(m) + ':' + ar(String(s).padStart(2, '0'));
}

function setIcon(card, playing){
  const b = card.querySelector('.pp');
  b.innerHTML = playing
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  b.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل');
  card.classList.toggle('playing', playing);
}

function updateTime(card){
  const r = card.querySelector('input[type=range]');
  const t = card.querySelector('.ptime');
  const d = isFinite(audio.duration) ? audio.duration : 0;
  if (r){
    r.max = d || 0;
    if (document.activeElement !== r) r.value = audio.currentTime || 0;
    r.style.setProperty('--p', (d ? (100 * (audio.currentTime || 0) / d) : 0) + '%');
  }
  if (t){ const cur = t.querySelector('.cur'), tot = t.querySelector('.tot');
    if (cur) cur.textContent = fmt(audio.currentTime);
    if (tot) tot.textContent = fmt(d);
    else t.textContent = fmt(audio.currentTime) + ' / ' + fmt(d); }
}

function playCard(card){
  const src = card.dataset.src;
  if (!src) return;
  if (currentCard === card){
    if (audio.paused){ audio.play().catch(()=>{}); setIcon(card, true); }
    else { audio.pause(); setIcon(card, false); }
    return;
  }
  if (currentCard){ setIcon(currentCard, false); }
  currentCard = card;
  audio.src = src;
  audio.playbackRate = rate;
  audio.play().catch(()=>{});
  setIcon(card, true);
  updateTime(card);
  if ('mediaSession' in navigator){
    const title = card.querySelector('.card-title')?.textContent || '';
    const artist = card.querySelector('.card-meta')?.textContent || 'مركز القديس البابا اثناسيوس الرسولي';
    navigator.mediaSession.metadata = new MediaMetadata({
      title, artist, album: 'محاضرات المركز',
      artwork: [{ src: 'logo.png', sizes: '512x512', type: 'image/png' }]
    });
    navigator.mediaSession.setActionHandler('play', () => { audio.play(); setIcon(card, true); });
    navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); setIcon(card, false); });
    navigator.mediaSession.setActionHandler('seekbackward', () => { audio.currentTime = Math.max(0, audio.currentTime - 15); });
    navigator.mediaSession.setActionHandler('seekforward', () => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 30); });
    navigator.mediaSession.setActionHandler('seekto', e => { if (e.seekTime != null) audio.currentTime = e.seekTime; });
  }
}

document.addEventListener('click', e => {
  const pp = e.target.closest('.pp');
  if (pp){ e.preventDefault(); playCard(pp.closest('.audio-card')); return; }
  const rt = e.target.closest('.prate');
  if (rt){
    e.preventDefault();
    const i = (RATES.indexOf(rate) + 1) % RATES.length;
    rate = RATES[i];
    audio.playbackRate = rate;
    document.querySelectorAll('.prate').forEach(b => { b.textContent = rateLabel(rate); });
    return;
  }
});

document.addEventListener('input', e => {
  const r = e.target.closest('.audio-card input[type=range]');
  if (!r) return;
  const card = r.closest('.audio-card');
  const d = audio.duration || 0;
  if (currentCard !== card) playCard(card);
  if (d) audio.currentTime = (r.value / r.max) * d;
  r.style.setProperty('--p', (100 * r.value / (r.max || 1)) + '%');
});

['loadedmetadata','durationchange','seeked','play','pause'].forEach(ev =>
  audio.addEventListener(ev, () => { if (currentCard) updateTime(currentCard); }));
audio.addEventListener('timeupdate', () => { if (currentCard) updateTime(currentCard); });
audio.addEventListener('ended', () => { if (currentCard){ setIcon(currentCard, false); updateTime(currentCard); } });

/* ---------------- pdf viewer ---------------- */
let pdfjsReady = null;
function loadPdfjs(){
  if (pdfjsReady) return pdfjsReady;
  pdfjsReady = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
    s.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      res(window.pdfjsLib);
    };
    s.onerror = rej;
    document.head.appendChild(s);
  });
  return pdfjsReady;
}

const ov = document.getElementById('pdfOv');
const stage = document.getElementById('pdfStage');
const canvas = document.getElementById('pdfCanvas');
const cnt = document.getElementById('pdfCount');
const pdfTitle = document.getElementById('pdfTitle');
const pdfDl = document.getElementById('pdfDl');
let pdfDoc = null, pdfPage = 1, pdfScale = 1.15, pdfKey = '';
let imgMode = false, imgDir = '', imgCount = 0, imgZoom = 1;

function pdfStore(key, page){ try{ localStorage.setItem('pdf:' + key, page); }catch(e){} }
function pdfLoad(key){ try{ return +localStorage.getItem('pdf:' + key) || 1; }catch(e){ return 1; } }

async function pdfRender(){
  if (!pdfDoc) return;
  const page = await pdfDoc.getPage(pdfPage);
  const vp = page.getViewport({ scale: pdfScale * (window.devicePixelRatio > 1 ? Math.min(window.devicePixelRatio, 2) : 1) });
  canvas.width = vp.width; canvas.height = vp.height;
  canvas.style.width = (vp.width / (window.devicePixelRatio > 1 ? Math.min(window.devicePixelRatio, 2) : 1)) + 'px';
  await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  cnt.textContent = ar(pdfPage) + ' / ' + ar(pdfDoc.numPages);
  pdfStore(pdfKey, pdfPage);
}

async function openPdf(url, title){
  if (!ov) return;
  ov.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  pdfKey = url;
  pdfTitle.textContent = title || '';
  pdfDl.href = url;
  cnt.textContent = '…';
  stage.querySelector('.pdf-loading')?.remove();
  canvas.style.display = 'none';
  const note = document.createElement('div');
  note.className = 'pdf-loading';
  note.textContent = 'بيتفتح…';
  stage.appendChild(note);
  try{
    const lib = await loadPdfjs();
    pdfDoc = await lib.getDocument({
      url,
      cMapUrl: 'https://unpkg.com/pdfjs-dist@3.11.174/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: 'https://unpkg.com/pdfjs-dist@3.11.174/standard_fonts/'
    }).promise;
    pdfPage = Math.min(Math.max(1, pdfLoad(url)), pdfDoc.numPages);
    note.remove();
    canvas.style.display = 'block';
    await pdfRender();
    stage.scrollTop = 0;
  }catch(err){
    note.textContent = 'الملف مش راضي يتفتح. جرّب تنزّله.';
  }
}

function showImg(){
  let img = document.getElementById('pdfImg');
  if (!img){ img = document.createElement('img'); img.id = 'pdfImg'; img.alt = ''; stage.appendChild(img); }
  img.style.display = 'block';
  img.style.width = (imgZoom * 100) + '%';
  img.style.maxWidth = 'none';
  // بعض الكتب صفحاتها متسمّاة p-01.jpg وبعضها 1.jpg، فبنجرّب الاتنين
  img.onerror = function(){
    if (img.dataset.try === '2') return;
    img.dataset.try = '2';
    img.src = imgDir + 'p-' + (pdfPage < 10 ? '0' : '') + pdfPage + '.jpg';
  };
  img.dataset.try = '1';
  img.src = imgDir + pdfPage + '.jpg';
  cnt.textContent = ar(pdfPage) + ' / ' + ar(imgCount);
  pdfStore(imgDir, pdfPage);
  stage.scrollTop = 0;
}

function openImg(dir, count, title, dl){
  if (!ov) return;
  ov.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  imgMode = true; imgDir = dir; imgCount = count; imgZoom = 1;
  pdfDoc = null;
  pdfTitle.textContent = title || '';
  pdfDl.href = dl || '#';
  canvas.style.display = 'none';
  stage.querySelector('.pdf-loading')?.remove();
  pdfPage = Math.min(Math.max(1, pdfLoad(dir)), count);
  showImg();
  if(window.__applyPdfMode) window.__applyPdfMode();
}

function bookData(slug){
  var els = document.querySelectorAll('[data-slug="' + slug + '"]');
  for (var i = 0; i < els.length; i++){
    var el = els[i];
    if (el.classList.contains('bh')) continue;
    var b = el.querySelector('.bk-open') || el;
    var dir = b.getAttribute('data-pdf-img') || el.getAttribute('data-pdf-img');
    var pages = parseInt(b.getAttribute('data-pages') || el.getAttribute('data-pages') || '0', 10);
    var pdf = b.getAttribute('data-pdf') || el.getAttribute('data-pdf');
    var title = b.getAttribute('data-title') || el.getAttribute('data-title') || '';
    if (dir && pages) return {dir: dir, pages: pages, pdf: pdf, title: title};
    if (pdf) return {dir: null, pages: 0, pdf: pdf, title: title};
  }
  return null;
}

function openImgAt(dir, count, title, dl, page){
  openImg(dir, count, title, dl);
  if (page > 0){
    pdfPage = Math.min(Math.max(1, page), count || 1);
    showImg();
    if (window.__applyPdfMode) window.__applyPdfMode();
  }
}

function closePdf(){
  if (!ov) return;
  ov.classList.add('hidden');
  document.body.style.overflow = '';
  pdfDoc = null;
  imgMode = false;
  const im = document.getElementById('pdfImg'); if (im) im.style.display = 'none';
}

document.addEventListener('click', e => {
  const openImgEl = e.target.closest('[data-pdf-img]');
  if (openImgEl){
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openImg(openImgEl.dataset.pdfImg, +openImgEl.dataset.pages || 1,
            openImgEl.dataset.title || openImgEl.textContent.trim(), openImgEl.dataset.pdf || '');
    return;
  }
  const open = e.target.closest('[data-pdf]');
  if (open){
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openPdf(open.dataset.pdf, open.dataset.title || open.textContent.trim());
    return;
  }
  if (e.target.closest('#pdfClose')) { e.preventDefault(); closePdf(); return; }
  if (e.target.closest('[data-pdf-next]')) { e.preventDefault(); if (imgMode){ if (pdfPage < imgCount){ pdfPage++; showImg(); } } else if (pdfDoc && pdfPage < pdfDoc.numPages){ pdfPage++; pdfRender(); stage.scrollTop = 0; } return; }
  if (e.target.closest('[data-pdf-prev]')) { e.preventDefault(); if (imgMode){ if (pdfPage > 1){ pdfPage--; showImg(); } } else if (pdfDoc && pdfPage > 1){ pdfPage--; pdfRender(); stage.scrollTop = 0; } return; }
  if (e.target.closest('[data-pdf-zoom-in]')) { e.preventDefault(); if (imgMode){ imgZoom = Math.min(3, imgZoom + .2); showImg(); } else { pdfScale = Math.min(3, pdfScale + .2); pdfRender(); } return; }
  if (e.target.closest('[data-pdf-zoom-out]')) { e.preventDefault(); if (imgMode){ imgZoom = Math.max(.5, imgZoom - .2); showImg(); } else { pdfScale = Math.max(.5, pdfScale - .2); pdfRender(); } return; }
});

document.addEventListener('keydown', e => {
  if (!ov || ov.classList.contains('hidden')) return;
  if (e.key === 'Escape') closePdf();
  if (e.key === 'ArrowLeft'){ if (imgMode && pdfPage < imgCount){ pdfPage++; showImg(); } else if (pdfDoc && pdfPage < pdfDoc.numPages){ pdfPage++; pdfRender(); } }
  if (e.key === 'ArrowRight'){ if (imgMode && pdfPage > 1){ pdfPage--; showImg(); } else if (pdfDoc && pdfPage > 1){ pdfPage--; pdfRender(); } }
});

/* ---------------- 3D books on the featured shelf ---------------- */
document.addEventListener('click', e => {
  const b = e.target.closest('.bk-btn');
  if (!b) return;
  const art = b.closest('.bk');
  if (!art) return;
  const on = art.classList.toggle('turned');
  b.setAttribute('aria-pressed', String(on));
});

/* ---------------- section filters (publications + audio) ---------------- */
document.querySelectorAll('.sec-chips').forEach(bar => {
  const grid = (bar.closest('.section-block') || document).querySelector('.grid');
  if (!grid) return;
  bar.addEventListener('click', e => {
    const b = e.target.closest('.chip');
    if (!b) return;
    [...bar.querySelectorAll('.chip')].forEach(c => c.setAttribute('aria-pressed', String(c === b)));
    const sec = b.dataset.sec;
    const shelf = document.getElementById('shelf');
    if (shelf) shelf.hidden = sec !== 'all';
    grid.querySelectorAll('.card').forEach(card => {
      var k = card.dataset.cat || card.dataset.section || '';
      card.hidden = sec !== 'all' && k !== sec;
    });
    staggerCards(grid);
  });
});

/* سحب الكتاب بالصباع: الكارت اللي حوالين الكتاب كله مساحة سحب،
   وبنمسك الصباع (pointer capture) فالسحب مايتقطعش لو خرج بره الكارت */
(function(){
  var DEG = 1.2, SPIN = 48, START = -22;   /* 100 بكسل = 120 درجة */
  var first = document.querySelector('.bk');
  if(!first) return;
  var zone = first.closest('.shelf-band') || first.closest('.shelf-books') || first;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var drag = false, sx = 0, base = 0, angle = START, moved = 0, suppress = false;
  var d = null, cap = null, resumeT = 0;

  function ang(el){
    var t = getComputedStyle(el).transform, v;
    if(t && t.indexOf('matrix3d') === 0){
      v = t.slice(9, -1).split(',').map(Number);
      return Math.atan2(-v[2], v[0]) * 180 / Math.PI;
    }
    if(t && t.indexOf('matrix') === 0){
      v = t.slice(7, -1).split(',').map(Number);
      return Math.atan2(v[1], v[0]) * 180 / Math.PI;
    }
    return START;
  }
  function paint(){ d.style.transform = 'rotateX(4deg) rotateY(' + angle.toFixed(2) + 'deg)'; }

  /* نكمّل اللف من أي زاوية: نأخر الأنيميشن بمقدار اللي فات من اللفة */
  function resumeFrom(a){
    if(!d) return;
    if(reduced){ angle = a; paint(); return; }
    var delta = ((a - START) % 360 + 360) % 360;
    d.style.animation = 'none';
    d.style.animationDelay = '';
    void d.offsetWidth;
    d.style.animation = '';
    d.style.animationDelay = '-' + (delta / 360 * SPIN).toFixed(3) + 's';
    d.style.transform = '';
  }

  function bookAt(e){
    var b = e.target.closest && e.target.closest('.bk');
    if(b) return b;
    var best = null, bd = 1e9;
    [].forEach.call(zone.querySelectorAll('.bk'), function(c){
      var r = c.getBoundingClientRect();
      var dd = Math.abs(e.clientX - (r.left + r.width / 2));
      if(dd < bd){ bd = dd; best = c; }
    });
    return best;
  }

  zone.addEventListener('pointerdown', function(e){
    if(e.button && e.button !== 0) return;
    if(e.target.closest && e.target.closest('.bk-open, a, .chip, input, select')) return;
    var b = bookAt(e);
    if(!b) return;
    var el = b.querySelector('.bk3d');
    if(!el) return;
    d = el; drag = true; moved = 0; sx = e.clientX;
    angle = base = ang(d);
    d.style.animation = 'none';
    paint();
    cap = (e.target && e.target.setPointerCapture) ? e.target : zone;
    try{ cap.setPointerCapture(e.pointerId); }catch(_){}
  });

  zone.addEventListener('pointermove', function(e){
    if(!drag) return;
    var dx = e.clientX - sx;
    if(Math.abs(dx) > moved) moved = Math.abs(dx);
    angle = base + dx * DEG;
    paint();
  });

  function release(e){
    if(!drag) return;
    drag = false;
    suppress = moved > 8;   /* سحبة مش لمسة: منع الفتح بعدها */
    moved = 0;
    resumeFrom(angle);
    if(cap && e && e.pointerId != null){
      try{ cap.releasePointerCapture(e.pointerId); }catch(_){}
    }
    cap = null;
  }
  zone.addEventListener('pointerup', release);
  zone.addEventListener('pointercancel', release);

  /* لمسة عابرة بتفتح ضهر الكتاب، وبعد 7 ثواني بيرجع يلف لوحده */
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.bk-btn');
    if(!b) return;
    var art = b.closest('.bk');
    if(!art) return;
    clearTimeout(resumeT);
    if(!art.classList.contains('turned')) return;
    var target = art.querySelector('.bk3d');
    resumeT = setTimeout(function(){
      art.classList.remove('turned');
      b.setAttribute('aria-pressed','false');
      if(target){ d = target; resumeFrom(158); }
    }, 7000);
  });

  /* الكليك اللي بييجي بعد سحبة بيتجاهل */
  zone.addEventListener('click', function(e){
    if(suppress){ suppress = false; e.preventDefault(); e.stopPropagation(); }
  }, true);
})();

/* لينك مباشر لكل كتاب: publications.html#book-062 بيفتح الكتاب على طول */
(function(){
  function openDeep(){
    var m = /^#book-([A-Za-z0-9_-]+)$/.exec(location.hash || '');
    if(!m) return;
    var d = bookData(m[1]);
    if(!d) return;
    if(d.dir && d.pages) openImg(d.dir, d.pages, d.title, d.pdf);
    else if(d.pdf) openPdf(d.pdf, d.title);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openDeep);
  else setTimeout(openDeep, 0);
})();

/* بحث في الإصدارات: بيتجاهل التشكيل والهمزات والتاء المربوطة وأل التعريف */
(function(){
  var q = document.getElementById('pubQ');
  if(!q) return;
  var grid = document.querySelector('#tab-publications .grid');
  if(!grid) return;
  var empty = document.getElementById('pubEmpty');
  function norm(s){
    return (s || '').toString()
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/[\u0649\u064A]/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0624\u0626]/g, '\u0621')
      .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ')
      .replace(/(^|\s)\u0627\u0644/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  var items = [].slice.call(grid.querySelectorAll('.card'));
  items.forEach(function(c){ c.dataset.norm = norm(c.textContent + ' ' + (c.dataset.title || '')); });
  function run(){
    var t = norm(q.value), shown = 0;
    items.forEach(function(c){
      var hit = !t || c.dataset.norm.indexOf(t) >= 0;
      c.classList.toggle('noq', !hit);
      if(hit && !c.hidden) shown++;
    });
    if(empty) empty.classList.toggle('hidden', shown > 0 || !t);
  }
  q.addEventListener('input', run);
  q.addEventListener('search', run);
})();

/* بحث جوه نص الكتب: الفهرس بيتحمّل عند أول بحث بس، مش مع فتح الصفحة */
(function(){
  var q = document.getElementById('pubQ');
  var box = document.getElementById('pubHits');
  if(!q || !box) return;
  var idx = null, loading = false, timer = null, lastQ = '';
  function norm(s){
    return (s || '').toString()
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/[\u0649\u064A\u06CC]/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0624\u0626]/g, '\u0621')
      .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ')
      .replace(/(^|\s)\u0627\u0644/g, '$1')
      .replace(/\s+/g, ' ')
      .trim().toLowerCase();
  }
  function load(cb){
    if(idx){ cb(); return; }
    if(loading) return;
    loading = true;
    fetch('booktext.json', {cache: 'force-cache'}).then(function(r){ return r.json(); }).then(function(j){
      var arr = [];
      for(var k in j.books){
        var b = j.books[k];
        for(var i = 0; i < b.p.length; i++){
          var txt = b.p[i];
          if(!txt || txt.length < 25) continue;
          var words = txt.split(/\s+/);
          var nw = words.map(norm), off = [], acc = 0;
          for(var z = 0; z < nw.length; z++){ off.push(acc); acc += nw[z].length + 1; }
          arr.push({n: k, t: b.t, p: i + 1, w: words, nw: nw, off: off, s: nw.join(' ')});
        }
      }
      idx = arr; loading = false; cb();
    }).catch(function(){ loading = false; });
  }
  function esc(s){ return (s || '').replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function hit(page, phrase, terms){
    var pos = page.s.indexOf(phrase);
    if(pos < 0) return null;
    var seen = 0;
    for(var i = 0; i < page.off.length; i++){ if(page.off[i] <= pos) seen = i; else break; }
    var from = Math.max(0, seen - 6), to = Math.min(page.w.length, seen + 12);
    var parts = [];
    for(var j = from; j < to; j++){
      var isHit = terms.some(function(t){ return page.nw[j].indexOf(t) >= 0; });
      parts.push(isHit ? '<mark>' + esc(page.w[j]) + '</mark>' : esc(page.w[j]));
    }
    return (from > 0 ? '… ' : '') + parts.join(' ') + (to < page.w.length ? ' …' : '');
  }
  function render(hits, terms, phrase){
    if(!hits.length){ box.innerHTML = ''; box.classList.add('hidden'); return; }
    var html = ['<div class="bh-head">جوه الكتب: ' + ar(hits.length) + (hits.length === 1 ? ' صفحة' : ' صفحة') + '</div>'];
    hits.forEach(function(h){
      html.push('<a class="bh" href="book-' + esc(h.n) + '.html" data-slug="' + esc(h.n) + '" data-page="' + h.p + '">' +
        '<span class="bh-t">' + esc(h.t) + '</span>' +
        '<span class="bh-p">صفحة ' + ar(h.p) + '</span>' +
        '<span class="bh-x">' + h.sn + '</span></a>');
    });
    box.innerHTML = html.join('');
    box.classList.remove('hidden');
  }
  function run(){
    var raw = q.value.trim();
    if(norm(raw).length < 3 || norm(raw) === norm(lastQ)){ if(!raw){ box.classList.add('hidden'); } return; }
    lastQ = raw;
    var nq = norm(raw);
    var terms = nq.split(' ').filter(Boolean);
    var phrase = terms.join(' ');
    load(function(){
      if(!idx) return;
      var hits = [], per = {};
      for(var i = 0; i < idx.length && hits.length < 40; i++){
        var k = idx[i].n;
        if((per[k] || 0) >= 4) continue;
        var sn = hit(idx[i], phrase, terms);
        if(sn){ idx[i].sn = sn; hits.push(idx[i]); per[k] = (per[k] || 0) + 1; }
      }
      render(hits, terms, phrase);
    });
  }
  q.addEventListener('input', function(){ clearTimeout(timer); timer = setTimeout(run, 260); });
  box.addEventListener('click', function(e){
    var a = e.target.closest('.bh');
    if(!a) return;
    var slug = a.dataset.slug, page = +a.dataset.page || 0;
    var d = bookData(slug);
    if(!d) return;                       /* سيبها تروح لصفحة الكتاب لو ملقيناش بيانات */
    e.preventDefault();
    if(d.dir && d.pages) openImgAt(d.dir, d.pages, d.title, d.pdf, page);
    else if(d.pdf) openPdf(d.pdf, d.title);
  });
})();

/* وضع القراءة: صفحة واحدة أو تمرير مستمر، وبيتحفظ الاختيار على الجهاز */
(function(){
  var modeBtn = document.querySelector('[data-pdf-mode]');
  if(!modeBtn) return;
  var view = 'single';
  try{ view = localStorage.getItem('pdfMode') || 'single'; }catch(e){}
  var box = null, io = null;

  var ICON_SINGLE = '<svg viewBox="0 0 24 24" aria-hidden="true" width="17" height="17"><path fill="currentColor" d="M4 4h16v6H4zm0 8h16v2H4zm0 4h16v4H4z"/></svg>';
  var ICON_SCROLL = '<svg viewBox="0 0 24 24" aria-hidden="true" width="17" height="17"><path fill="currentColor" d="M4 3h16v3H4zm0 5h16v2H4zm0 4h16v2H4zm0 4h16v2H4zm0 3h16v3H4z"/></svg>';
  function label(){
    var scroll = (view === 'scroll');
    modeBtn.innerHTML = scroll ? ICON_SCROLL : ICON_SINGLE;
    modeBtn.setAttribute('aria-pressed', String(scroll));
    modeBtn.setAttribute('aria-label', scroll ? 'التمرير المستمر شغال — اضغط لصفحة واحدة' : 'صفحة واحدة — اضغط للتمرير المستمر');
    modeBtn.title = scroll ? 'تمرير مستمر' : 'صفحة واحدة';
  }

  function build(){
    if(!box){ box = document.createElement('div'); box.id = 'pdfScroll'; stage.appendChild(box); }
    if(box.dataset.dir === imgDir && box.childElementCount === imgCount) return;
    box.innerHTML = '';
    box.dataset.dir = imgDir;
    delete box.dataset.ratioSet;
    box.style.removeProperty('--page-ratio');
    for(var i = 1; i <= imgCount; i++){
      var im = document.createElement('img');
      im.className = 'pdf-scroll-img';
      im.alt = '';
      im.dataset.page = String(i);
      im.dataset.src = imgDir + i + '.jpg';
      im.dataset.alt = imgDir + 'p-' + (i < 10 ? '0' : '') + i + '.jpg';
      im.onerror = function(){
        if(this.dataset.try2) return;
        this.dataset.try2 = '1';
        this.src = this.dataset.alt;
      };
      im.onload = function(){
        /* نسبة الصفحات بتتأخد من الكتاب نفسه، فمفيش صفحة بتتمد */
        if(box.dataset.ratioSet || !this.naturalWidth || !this.naturalHeight) return;
        box.dataset.ratioSet = '1';
        box.style.setProperty('--page-ratio', this.naturalWidth + ' / ' + this.naturalHeight);
      };
      box.appendChild(im);
    }
  }

  function lazy(){
    if(io) io.disconnect();
    io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        var im = en.target;
        if(!im.getAttribute('src')) im.src = im.dataset.src;
      });
    }, {root: stage, rootMargin: '900px 0px'});
    [].forEach.call(box.querySelectorAll('img'), function(im){ io.observe(im); });
  }

  function counter(){
    if(view !== 'scroll' || !box) return;
    var top = stage.scrollTop + 60, best = 1;
    [].forEach.call(box.querySelectorAll('img'), function(im){
      if(im.offsetTop <= top) best = +im.dataset.page;
    });
    if(best !== pdfPage){
      pdfPage = best;
      cnt.textContent = ar(pdfPage) + ' / ' + ar(imgCount);
      pdfStore(imgDir, pdfPage);
    }
  }

  function restore(){
    var im = box && box.querySelector('[data-page="' + pdfPage + '"]');
    if(!im) return;
    requestAnimationFrame(function(){ stage.scrollTop = im.offsetTop; });
  }

  function apply(){
    if(!imgMode){ modeBtn.hidden = true; return; }
    modeBtn.hidden = false;
    label();
    if(imgCount) cnt.textContent = ar(pdfPage) + ' / ' + ar(imgCount);
    var im = document.getElementById('pdfImg');
    if(view === 'scroll'){
      build(); lazy();
      box.style.display = 'block';
      if(im) im.style.display = 'none';
      restore();
    } else {
      if(box) box.style.display = 'none';
      if(im){ im.style.display = 'block'; }
    }
  }

  modeBtn.addEventListener('click', function(){
    view = (view === 'scroll') ? 'single' : 'scroll';
    try{ localStorage.setItem('pdfMode', view); }catch(e){}
    if(view === 'single' && imgMode){ showImg(); }
    apply();
  });

  stage.addEventListener('scroll', counter, {passive: true});

  /* في وضع التمرير، أزرار السابق/التالي بتنقّل بين الصفحات */
  document.addEventListener('click', function(e){
    if(view !== 'scroll' || !imgMode) return;
    var nx = e.target.closest && e.target.closest('[data-pdf-next]');
    var pv = e.target.closest && e.target.closest('[data-pdf-prev]');
    if(!nx && !pv) return;
    e.preventDefault(); e.stopPropagation();
    var target = Math.min(Math.max(1, pdfPage + (nx ? 1 : -1)), imgCount);
    var im = box && box.querySelector('[data-page="' + target + '"]');
    if(im){ stage.scrollTop = im.offsetTop; pdfPage = target; cnt.textContent = ar(pdfPage) + ' / ' + ar(imgCount); pdfStore(imgDir, pdfPage); }
  }, true);

  window.__applyPdfMode = apply;
  label();
})();

/* شيل أي service worker قديم كان متسجل من نسخة سابقة، وامسح الكاش بتاعه */
(function(){
  try{
    if('serviceWorker' in navigator){
      navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.unregister(); }); }).catch(function(){});
    }
    if('caches' in window){
      caches.keys().then(function(ks){ ks.forEach(function(k){ caches.delete(k); }); }).catch(function(){});
    }
  }catch(e){}
})();
