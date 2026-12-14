{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('muyassar-' + k)) || []; } catch (e) { return []; } },
    set(k, v) { try { localStorage.setItem('muyassar-' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  // checklists (umrah + each hajj day), remembered in this browser
  const lists = $$('ol.steps[data-key]');
  const uList = $('#uList');
  const updateUmrah = () => {
    const boxes = $$('input', uList);
    const done = boxes.filter(b => b.checked).length;
    $('#uBar').style.width = (done / boxes.length * 100) + '%';
    $('#uTxt').textContent = done === 0 ? 'لم تبدأ بعد'
      : done === boxes.length ? 'تمت عمرتك، تقبل الله منك'
      : 'أنجزت ' + ar(done) + ' من ' + ar(boxes.length) + ' خطوة';
  };
  lists.forEach(ol => {
    const key = ol.dataset.key;
    const saved = store.get(key);
    $$('li', ol).forEach((li, i) => {
      const box = $('input', li);
      box.id = key + '-' + i;
      box.checked = saved.includes(i);
      li.classList.toggle('done', box.checked);
      box.addEventListener('change', () => {
        li.classList.toggle('done', box.checked);
        store.set(key, $$('input', ol).map((b, j) => b.checked ? j : -1).filter(j => j >= 0));
        if (ol === uList) updateUmrah();
      });
    });
  });
  updateUmrah();
  $('#uReset').addEventListener('click', () => {
    $$('input', uList).forEach(b => { b.checked = false; b.closest('li').classList.remove('done'); });
    store.set('umrah', []);
    updateUmrah();
  });

  // hajj days scroller
  const days = $('#days');
  const cards = $$('.day', days);
  const current = () => {
    const box = days.getBoundingClientRect();
    let best = 0, dist = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.getBoundingClientRect().right - box.right);
      if (d < dist) { dist = d; best = i; }
    });
    return best;
  };
  const go = step => {
    const i = Math.max(0, Math.min(cards.length - 1, current() + step));
    cards[i].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  };
  $('#dNext').addEventListener('click', () => go(1));
  $('#dPrev').addEventListener('click', () => go(-1));
  days.tabIndex = 0;
  days.setAttribute('aria-label', 'أيام الحج');
  days.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(-1); }
  });

  // search across rulings, prohibitions and manners
  const norm = s => s
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .toLowerCase();
  const items = $$('.s-area .s').map(el => ({ el, text: norm(el.textContent), open: el.open }));
  const q = $('#q');
  const qn = $('#qn');
  q.setAttribute('aria-label', 'ابحث في الأحكام');
  q.addEventListener('input', () => {
    const v = norm(q.value.trim());
    let n = 0;
    items.forEach(it => {
      const hit = !v || it.text.includes(v);
      it.el.classList.toggle('hide', !hit);
      if (it.el.tagName === 'DETAILS') it.el.open = !!v && hit ? true : it.open;
      if (hit && v) n++;
    });
    qn.textContent = v ? (n ? ar(n) + ' نتيجة' : 'لا نتائج، جرب كلمة أخرى') : '';
  });
  $('#goSearch').addEventListener('click', () => {
    $('#ahkam').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => q.focus({ preventScroll: true }), 400);
  });

  // copy buttons
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const label = b.textContent;
    try {
      await navigator.clipboard.writeText($('#' + b.dataset.copy).textContent.trim());
      b.textContent = 'تم النسخ';
    } catch (e) {
      b.textContent = 'تعذر النسخ';
    }
    setTimeout(() => { b.textContent = label; }, 1600);
  }));

  // active nav link + back to top
  const links = $$('nav.scroll a');
  const secs = links.map(a => $(a.getAttribute('href')));
  const top = $('#toTop');
  const onScroll = () => {
    const y = window.scrollY + 140;
    let on = -1;
    let best = -1; secs.forEach((s, i) => { const t = s ? s.getBoundingClientRect().top + window.scrollY : Infinity; if (t <= y && t > best) { best = t; on = i; } });
    links.forEach((a, i) => a.classList.toggle('on', i === on));
    top.classList.toggle('show', window.scrollY > 700);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ---------- motion ----------
  document.documentElement.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hdr = $('header');
  const setHH = () => document.documentElement.style.setProperty('--hh', hdr.offsetHeight + 'px');
  setHH(); addEventListener('resize', setHH);

  // reveal on scroll
  $$('.grid > .card, .nusuk .card, .two > .card, .bar, .tiles > details, .fid > div, .duas > .card, .acc > details, .day, #basics .head, #mawaqit .head, #mahzurat .head, #ahkam .head, #adab .head').forEach(el => el.classList.add('rv'));
  const rvObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const sib = [...e.target.parentElement.children].filter(c => c.classList.contains('rv'));
    e.target.style.transitionDelay = Math.min(sib.indexOf(e.target) % 6, 5) * 70 + 'ms';
    e.target.classList.add('in'); rvObs.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(el => rvObs.observe(el));

  // count-up figures
  const cnt = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cnt.unobserve(e.target);
    const b = e.target, n = +b.dataset.n;
    if (RM) return;
    const t0 = performance.now();
    const f = now => { const k = Math.min(1, (now - t0) / 1400); b.textContent = ar(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }), { threshold: .6 });
  $$('.figs b[data-n]').forEach(b => cnt.observe(b));

  // journey: scroll-driven map
  const J = $('#journey');
  if (J) {
    const segs = $$('#jSegs path'), dot = $('#jDot'), imgs = $$('#jCard img'), sts = $$('#jCard .j-st'), dots = $$('#jDots button');
    const where = ['mk', 'mn', 'af', 'mz', 'mn', 'mk', 'mn', 'mk', 'md'];
    const pls = $$('.pl', J);
    const N = where.length - 1, EXTRA = .7;
    let cur = -1;
    const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const show = i => {
      if (i === cur) return; cur = i;
      imgs.forEach((im, j) => im.classList.toggle('on', j === i));
      $('#jCr').textContent = imgs[i].dataset.cr;
      sts.forEach((st, j) => st.classList.toggle('on', j === i));
      dots.forEach((d, j) => { d.classList.toggle('on', j === i); d.setAttribute('aria-current', j === i ? 'step' : 'false'); });
      pls.forEach(p => p.classList.toggle('on', p.dataset.p === where[i]));
      const box = dots[i].parentElement, br = box.getBoundingClientRect(), dr = dots[i].getBoundingClientRect();
      box.scrollLeft += (dr.left + dr.width / 2) - (br.left + br.width / 2);
    };
    const range = () => J.offsetHeight - (innerHeight - hdr.offsetHeight);
    const update = () => {
      const top = J.getBoundingClientRect().top - hdr.offsetHeight;
      const p = Math.min(1, Math.max(0, -top / range()));
      const t = p * (N + EXTRA);
      let stage = Math.min(N, Math.floor(t));
      segs.forEach((sg, j) => {
        const fr = Math.min(1, Math.max(0, (t - j - .45) / .55));
        sg.style.strokeDashoffset = 1 - ease(fr);
      });
      const j = Math.min(N - 1, Math.floor(t));
      const fr = ease(Math.min(1, Math.max(0, (t - j - .45) / .55)));
      if (t >= N) { const pt = segs[N - 1].getPointAtLength(segs[N - 1].getTotalLength()); dot.setAttribute('transform', `translate(${pt.x} ${pt.y})`); }
      else { const sg = segs[j], pt = sg.getPointAtLength(sg.getTotalLength() * fr); dot.setAttribute('transform', `translate(${pt.x} ${pt.y})`); }
      if (t < N && fr > .9) stage = Math.min(N, j + 1);
      show(stage);
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
    dots.forEach((d, i) => d.addEventListener('click', () => {
      const y = J.getBoundingClientRect().top + scrollY - hdr.offsetHeight + range() * ((i + .2) / (N + EXTRA));
      scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
    }));
  }

  // animation engine for the diagrams
  const engine = (root, run, reset) => {
    const S = { gen: 0, playing: !RM, visible: false };
    const btn = $('.play', root), st = $('.st', root), cap = $('.cap', root);
    const on = () => S.playing && S.visible && !document.hidden;
    const ctx = g => {
      const tween = (dur, fn) => new Promise((res, rej) => {
        let el = 0, last = null;
        const f = now => {
          if (S.gen !== g) return rej('stop');
          if (last !== null && on()) el += now - last;
          last = now;
          const k = Math.min(1, el / dur); fn(k);
          k < 1 ? requestAnimationFrame(f) : res();
        };
        requestAnimationFrame(f);
      });
      return { tween, wait: ms => tween(ms, () => {}), st: t => { st.textContent = t; }, cap: t => { if (cap.textContent !== t) cap.textContent = t; } };
    };
    const start = () => {
      const g = ++S.gen; reset(); const c = ctx(g);
      (async () => { for (;;) { await run(c); reset(); } })().catch(() => {});
    };
    const label = () => { btn.textContent = S.playing ? 'إيقاف مؤقت' : 'تشغيل'; };
    btn.addEventListener('click', () => { S.playing = !S.playing; label(); });
    $('.again', root).addEventListener('click', () => { S.playing = true; label(); start(); });
    new IntersectionObserver(es => { S.visible = es[0].isIntersecting; }, { threshold: .25 }).observe(root);
    label(); start();
    return { restart: start };
  };
  const pips = root => $$('.pips i', root);
  const setPips = (root, n) => pips(root).forEach((p, i) => p.classList.toggle('on', i < n));
  const at = (el, x, y) => el.setAttribute('transform', `translate(${x} ${y})`);

  // tawaf
  const TW = $('#tawafDemo');
  if (TW) {
    const w = $('.walker', TW), trail = $('.trail', TW), cx = 200, cy = 160, R = 118;
    trail.style.strokeDasharray = '1 1';
    const pos = t => at(w, cx + R * Math.cos(t), cy - R * Math.sin(t));
    const reset = () => { pos(0); trail.style.strokeDashoffset = 1; setPips(TW, 0); };
    engine(TW, async c => {
      c.st('الاستعداد');
      c.cap('اضطبع، ثم استقبل الحجر الأسود: قبّله أو استلمه أو أشر إليه، وقل: «بسم الله، والله أكبر»');
      await c.wait(3200);
      for (let lap = 1; lap <= 7; lap++) {
        const raml = lap <= 3;
        c.st(`الشوط ${ar(lap)} من ٧ · ${raml ? 'رمَل: إسراع مع تقارب الخطى (للرجال)' : 'مشي معتاد'}`);
        await c.tween(raml ? 5200 : 6800, k => {
          const t = k * Math.PI * 2; pos(t); trail.style.strokeDashoffset = 1 - k;
          if (k < .07) c.cap(lap === 1 ? 'ابدأ من الحجر الأسود، واجعل البيت عن يسارك' : 'حاذيت الحجر الأسود: أشر إليه وكبّر، وابدأ شوطا جديدا');
          else if (t > Math.PI * .45 && t < Math.PI * 1.05) c.cap('طف من وراء حِجر إسماعيل؛ فالحِجر من البيت');
          else if (t >= Math.PI * 1.5) c.cap('بين الركن اليماني والحجر الأسود: ﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾');
          else c.cap('لا دعاء خاصا بكل شوط؛ اذكر الله وادعه بما شئت');
        });
        setPips(TW, lap);
      }
      c.st('تم الطواف: سبعة أشواط');
      c.cap('غطّ كتفك الأيمن، ثم صل ركعتين خلف مقام إبراهيم: بالكافرون والإخلاص');
      await c.tween(2200, k => at(w, 318 + (300 - 318) * k, 160 + (78 - 160) * k));
      await c.wait(3000);
      c.cap('ثم اشرب من زمزم حتى تشبع، واذهب إلى الصفا');
      await c.wait(2800);
    }, reset);
  }

  // sa'y
  const SY = $('#sayDemo');
  if (SY) {
    const w = $('.walker', SY), leg = $('.leg', SY), legs = $('.legs', SY), big = $('.big', SY);
    const SAFA = 540, MARWA = 60, Z1 = 350, Z2 = 250;
    const laneY = n => 136 + ((n - 1) % 7) * 10 - 30 + 24;
    const xAt = (k, fwd) => {
      // time -> x, twice as fast inside the green zone
      const slow = 480 - 100, total = slow + 50, d = k * total;
      const a = SAFA - Z1, b = a + 50;
      let off = d <= a ? d : d <= b ? a + (d - a) * 2 : 100 + d - 50;
      return fwd ? SAFA - off : MARWA + off;
    };
    const reset = () => { at(w, SAFA, laneY(1)); leg.setAttribute('x1', SAFA); leg.setAttribute('x2', SAFA); legs.innerHTML = ''; big.textContent = ''; setPips(SY, 0); };
    engine(SY, async c => {
      c.st('على الصفا');
      c.cap('اقرأ: ﴿إِنَّ الصَّفَا وَالْمَرْوَةَ مِن شَعَائِرِ اللَّهِ﴾ وقل: «أبدأ بما بدأ الله به»');
      await c.wait(3600);
      c.cap('استقبل القبلة، وقل ثلاثا: «لا إله إلا الله وحده لا شريك له...» وادع بينها');
      await c.wait(3400);
      for (let n = 1; n <= 7; n++) {
        const fwd = n % 2 === 1, y = laneY(n), x0 = fwd ? SAFA : MARWA;
        c.st(`الشوط ${ar(n)} من ٧ · ${fwd ? 'من الصفا إلى المروة' : 'من المروة إلى الصفا'}`);
        big.textContent = `الشوط ${ar(n)}`;
        leg.setAttribute('y1', y); leg.setAttribute('y2', y); leg.setAttribute('x1', x0);
        await c.tween(6000, k => {
          const x = xAt(k, fwd); at(w, x, y); leg.setAttribute('x2', x);
          c.cap(x < Z1 && x > Z2 ? 'بين العلمين الأخضرين: ارمُل (أسرع) هنا، وليس على النساء رمل' : 'امش واذكر الله وادعه');
        });
        const done = leg.cloneNode(); done.removeAttribute('class'); done.setAttribute('stroke', 'rgba(233,208,143,.35)'); done.setAttribute('stroke-width', '3'); legs.appendChild(done);
        setPips(SY, n);
        if (n < 7) { c.cap(fwd ? 'وصلت المروة: انتهى هذا الشوط، والرجوع شوط آخر' : 'رجعت إلى الصفا: انتهى هذا الشوط'); await c.wait(1600); }
      }
      c.st('تم السعي: انتهى عند المروة');
      big.textContent = 'تم السعي';
      c.cap('ثم احلق رأسك أو قصّر، والحلق أفضل، والمرأة تقصر. وبذلك تمت عمرتك');
      await c.wait(4200);
    }, reset);
  }

  // jamarat
  const JM = $('#jamDemo');
  if (JM) {
    const w = $('.walker', JM), peb = $('.pebble', JM), jms = [0, 1, 2].map(i => $(`.jm[data-j="${i}"]`, JM));
    const X = [530, 330, 130];
    const names = ['الجمرة الصغرى', 'الجمرة الوسطى', 'جمرة العقبة الكبرى'];
    let mode = 'tash';
    const reset = () => {
      at(w, mode === 'nahr' ? 220 : 620, 232); at(peb, -20, -20);
      jms.forEach((g, i) => { g.classList.remove('on', 'hit'); $('.cnt', g).textContent = (mode === 'nahr' && i < 2) ? '' : '٠/٧'; g.style.opacity = mode === 'nahr' && i < 2 ? .35 : 1; });
    };
    const throw7 = async (c, i) => {
      const g = jms[i], px = X[i] + 70;
      g.classList.add('on');
      for (let n = 1; n <= 7; n++) {
        c.cap(`«الله أكبر» · الحصاة ${ar(n)} من ٧`);
        await c.tween(620, k => { const x = px + (X[i] - px) * k, y = (1 - k) * (1 - k) * 222 + 2 * (1 - k) * k * 40 + k * k * 205; at(peb, x, y); });
        $('.cnt', g).textContent = `${ar(n)}/٧`; g.classList.add('hit');
        at(peb, -20, -20); await c.wait(260); g.classList.remove('hit');
      }
      g.classList.remove('on');
    };
    const walk = (c, from, to) => c.tween(1500, k => at(w, from + (to - from) * k, 232));
    const eng = engine(JM, async c => {
      if (mode === 'nahr') {
        c.st('يوم النحر ضحى: جمرة العقبة الكبرى وحدها، بسبع حصيات');
        c.cap('وصلت منى من مزدلفة قبل الشروق، فاتجه إلى جمرة العقبة');
        await walk(c, 260, 200); await c.wait(600);
        await throw7(c, 2);
        c.cap('ثم انحر هديك، ثم احلق رأسك: يحل لك كل شيء إلا النساء');
        await c.wait(4200);
        return;
      }
      c.st('أيام التشريق بعد الزوال: الثلاث مرتبة، كل واحدة بسبع');
      let x = 620;
      for (let i = 0; i < 3; i++) {
        c.cap(`اتجه إلى ${names[i]}`);
        await walk(c, x, X[i] + 70); x = X[i] + 70;
        await throw7(c, i);
        if (i < 2) { c.cap('تقدم واستقبل القبلة، وادع دعاء طويلا'); await c.wait(3000); }
        else { c.cap('ولا تقف للدعاء بعد جمرة العقبة'); await c.wait(2600); }
      }
      c.st('مجموع كل يوم: ٢١ حصاة');
      c.cap('٧ يوم النحر + ٢١ في كل يوم من أيام التشريق الثلاثة = ٧٠ حصاة');
      await c.wait(4200);
    }, reset);
    $$('.seg-btns button', JM).forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      $$('.seg-btns button', JM).forEach(x => x.setAttribute('aria-pressed', x === b));
      eng.restart();
    }));
  }
}
