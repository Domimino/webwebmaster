/* ==========================================================
   WEB - CRAFT – interakce (čisté JS, bez knihoven) (čisté JS, bez knihoven)
   ========================================================== */
(() => {
    'use strict';

    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* ---------- Rok ve footeru ---------- */
    $('#year').textContent = new Date().getFullYear();

    /* ---------- Scroll: progress, nav, to-top ---------- */
    const progress = $('#progress');
    const nav = $('#nav');
    const toTop = $('#toTop');
    let lastY = 0;

    function onScroll() {
        const y = window.scrollY;
        const h = document.documentElement.scrollHeight - innerHeight;
        progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
        nav.classList.toggle('is-scrolled', y > 30);
        toTop.classList.toggle('is-shown', y > 700);
        lastY = y;
    }
    addEventListener('scroll', onScroll, { passive: true });
    toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

    /* ---------- Pac-Man: nakrm ho kuličkou a scrolluje tě ke kontaktu / nahoru ---------- */
    const pac = $('#pac');
    const pellet = $('#pacPellet');
    const pacTip = $('#pacTip');
    const contactSection = $('#kontakt');
    let pacBusy = false;

    // když je kontakt už vidět, Pac-Man vrací nahoru
    const goesUp = () => contactSection.getBoundingClientRect().top < innerHeight * .55;

    function updatePac() {
        const up = goesUp();
        pac.dataset.mode = up ? 'up' : 'down';
        pacTip.textContent = up ? '' : '';
        pac.setAttribute('aria-label', up
            ? 'Zpět nahoru: nakrm Pac-Mana kuličkou'
            : 'Přejít ke kontaktu: nakrm Pac-Mana kuličkou');
    }
    addEventListener('scroll', updatePac, { passive: true });
    addEventListener('resize', updatePac);
    updatePac();

    pac.addEventListener('click', () => {
        if (pacBusy) return;
        pacBusy = true;
        const up = goesUp();

        const go = () => up
            ? scrollTo({ top: 0, behavior: 'smooth' })
            : contactSection.scrollIntoView({ behavior: 'smooth' });

        if (reduceMotion) { go(); pacBusy = false; return; }

        // 1) kulička spadne, Pac-Man se otočí s otevřenou pusou
        pac.classList.add('is-eating');
        pellet.classList.add('is-falling');

        // 2) ham! žvýkání
        setTimeout(() => pac.classList.add('is-chew'), 620);

        // 3) po snězení odnese návštěvníka na místo určení
        setTimeout(go, 1250);

        // 4) úklid a nová kulička
        setTimeout(() => {
            pac.classList.remove('is-eating', 'is-chew');
            pellet.classList.remove('is-falling');
            pellet.classList.add('is-respawn');
        }, 1750);
        setTimeout(() => { pellet.classList.remove('is-respawn'); pacBusy = false; updatePac(); }, 2400);
    });

    /* ---------- Mobilní menu ---------- */
    const burger = $('#burger');
    const mobileMenu = $('#mobileMenu');

    function toggleMenu(force) {
        const open = force ?? !mobileMenu.classList.contains('is-open');
        mobileMenu.classList.toggle('is-open', open);
        burger.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', open);
        mobileMenu.setAttribute('aria-hidden', !open);
        document.body.style.overflow = open ? 'hidden' : '';
    }
    burger.addEventListener('click', () => toggleMenu());
    $$('a', mobileMenu).forEach(a => a.addEventListener('click', () => toggleMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); });

    /* ---------- Plovoucí indikátor v navigaci + aktivní sekce ---------- */
    const navLinks = $('#navLinks');
    const indicator = $('#navIndicator');
    const linkEls = $$('a:not(.btn)', navLinks);

    function moveIndicator(el) {
        if (!el) { indicator.style.opacity = 0; return; }
        indicator.style.opacity = 1;
        indicator.style.left = el.offsetLeft + 'px';
        indicator.style.width = el.offsetWidth + 'px';
    }
    const activeLink = () => $('a.is-active', navLinks);

    linkEls.forEach(a => a.addEventListener('mouseenter', () => moveIndicator(a)));
    navLinks.addEventListener('mouseleave', () => moveIndicator(activeLink()));
    addEventListener('resize', () => moveIndicator(activeLink()));

    const sectionIds = ['nabidka', 'postup', 'reference', 'cenik', 'faq', 'kontakt'];
    const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean);

    const spy = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            const id = en.target.id;
            linkEls.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
            moveIndicator(activeLink());
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => spy.observe(s));
    // hero se počítá jako "Úvod"
    new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) {
            linkEls.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#top'));
            moveIndicator(activeLink());
        }
    }), { rootMargin: '-45% 0px -50% 0px' }).observe($('#hero'));
    setTimeout(() => moveIndicator(activeLink()), 300);

    /* ---------- Reveal on scroll ---------- */
    const revealObs = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (en.isIntersecting) {
                en.target.classList.add('is-visible');
                revealObs.unobserve(en.target);
            }
        });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(el => revealObs.observe(el));

    /* ---------- Počítadla ---------- */
    const counters = $$('[data-count]');
    const countObs = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            const el = en.target;
            const target = +el.dataset.count;
            const suffix = el.dataset.suffix || '';
            const dur = 1600;
            const start = performance.now();
            (function tick(now) {
                const p = Math.min((now - start) / dur, 1);
                const eased = 1 - Math.pow(1 - p, 4);
                el.textContent = Math.round(target * eased) + suffix;
                if (p < 1) requestAnimationFrame(tick);
            })(start);
            countObs.unobserve(el);
        });
    }, { threshold: .6 });
    counters.forEach(c => countObs.observe(c));

    /* ---------- FAQ akordeon ---------- */
    $$('.faq__item').forEach(item => {
        const q = $('.faq__q', item);
        q.addEventListener('click', () => {
            const open = !item.classList.contains('is-open');
            $$('.faq__item').forEach(i => {
                i.classList.remove('is-open');
                $('.faq__q', i).setAttribute('aria-expanded', 'false');
            });
            if (open) {
                item.classList.add('is-open');
                q.setAttribute('aria-expanded', 'true');
            }
        });
    });

    /* ---------- Reference: přepínání projektů + náhrada chybějících screenshotů ---------- */
    $$('.dev__screen img').forEach(img => {
        const box = img.closest('.dev__screen');
        const miss = () => box.classList.add('is-missing');
        img.addEventListener('error', miss);
        if (img.complete && img.naturalWidth === 0 && img.currentSrc !== '') miss();
    });

    const workTabs = $$('.work-tab');
    const works = $$('.work');
    function showWork(slug, focus) {
        workTabs.forEach(t => {
            const on = t.dataset.work === slug;
            t.classList.toggle('is-active', on);
            t.setAttribute('aria-selected', on);
            t.tabIndex = on ? 0 : -1;
            if (on && focus) t.focus();
        });
        works.forEach(w => {
            const on = w.id === 'work-' + slug;
            w.hidden = !on;
            w.classList.toggle('is-active', on);
        });
    }
    workTabs.forEach((t, i) => {
        t.tabIndex = t.classList.contains('is-active') ? 0 : -1;
        t.addEventListener('click', () => showWork(t.dataset.work));
        t.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            const n = workTabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + workTabs.length) % workTabs.length];
            showWork(n.dataset.work, true);
        });
    });

    /* ---------- Formulář (Formspree, odeslání bez přenačtení stránky) ---------- */
    const form = $('#contactForm');
    const status = $('#formStatus');
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const btn = $('.btn-submit', form);
        const label = $('span', btn);
        const original = label.textContent;
        btn.disabled = true; label.textContent = 'Odesílám…';
        status.className = 'form-status'; status.textContent = '';

        // 1) pokus o odeslání bez opuštění stránky (AJAX)
        let sent = false;
        try {
            const res = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            });
            sent = res.ok;
        } catch { sent = false; }

        if (sent) {
            status.classList.add('ok');
            status.textContent = 'Děkuji! Zpráva byla odeslána, brzy se ozvu.';
            form.reset();
            btn.disabled = false; label.textContent = original;
        } else {
            // 2) záloha: klasické odeslání formuláře (stejně jako na mobilnimaserd.cz),
            //    které funguje i tam, kde AJAX prohlížeč nebo Formspree odmítne
            status.classList.add('ok');
            status.textContent = 'Odesílám zprávu…';
            form.submit();
        }
    });

    onScroll();

})();
