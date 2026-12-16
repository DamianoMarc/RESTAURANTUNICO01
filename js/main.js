/* Script condivisi: menu mobile, lightbox galleria, mappa click-to-load */
(function () {
  "use strict";

  /* Menu mobile */
  var burger = document.querySelector(".burger");
  var panel = document.getElementById("mobile-menu");
  function setMenu(open) {
    if (!burger || !panel) return;
    panel.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Chiudi menu" : "Apri menu");
  }
  if (burger && panel) {
    burger.addEventListener("click", function () {
      setMenu(!panel.classList.contains("open"));
    });
    panel.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
  }

  /* Galleria: lightbox */
  var lightbox = document.getElementById("lightbox");
  if (lightbox) {
    var big = document.getElementById("lightbox-img");
    var closeLightbox = function () {
      lightbox.classList.remove("active");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };
    document.querySelectorAll("[data-full]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        big.src = btn.dataset.full;
        big.alt = btn.dataset.alt || "";
        lightbox.classList.add("active");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        lightbox.querySelector(".lightbox-close").focus();
      });
    });
    lightbox.addEventListener("click", function (e) {
      if (e.target.id !== "lightbox-img") closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeLightbox();
    });
  }

  /* Mappa Google: caricata solo dopo un clic esplicito (nessuna connessione a Google prima) */
  document.querySelectorAll("[data-map-load]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var wrap = btn.closest(".map-wrap");
      var frame = wrap && wrap.querySelector("iframe[data-src]");
      var box = wrap && wrap.querySelector(".map-consent");
      if (!frame) return;
      frame.src = frame.dataset.src;
      frame.hidden = false;
      if (box) box.style.display = "none";
    });
  });

  /* Prenotazione: popup con Preenota dentro il sito.
     La pagina di Preenota (iframe) viene caricata SOLO dopo il clic su "Prenota":
     prima non c'è nessuna connessione verso preenota.it.
     Se il popup non si apre (JS spento, ctrl/cmd+clic, clic centrale) il link funziona come sempre. */
  (function () {
    var SEL = 'a[href^="https://preenota.it/r/"],a[href^="https://preenota.it/prenota/"]';
    var DEFAULT_URL = "https://preenota.it/r/unico-restaurant";
    var modal, frame, loader, loaderMsg, closeBtn;
    var isOpen = false, pushed = false, lastFocus = null, loadedSrc = "", slowTimer = null;

    function build() {
      modal = document.createElement("div");
      modal.className = "book-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Prenota un tavolo");
      modal.setAttribute("aria-hidden", "true");
      modal.innerHTML =
        '<div class="book-box">' +
          '<div class="book-head">' +
            '<button type="button" class="book-close" aria-label="Chiudi">&times;</button>' +
          '</div>' +
          '<div class="book-body">' +
            '<div class="book-loader" role="status"><span class="book-spin" aria-hidden="true"></span><span class="book-msg">Caricamento della prenotazione…</span></div>' +
            '<iframe class="book-frame" title="Prenotazione tavolo, UNICO Restaurant" referrerpolicy="strict-origin-when-cross-origin" ' +
              'sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      frame = modal.querySelector(".book-frame");
      loader = modal.querySelector(".book-loader");
      loaderMsg = modal.querySelector(".book-msg");
      closeBtn = modal.querySelector(".book-close");

      closeBtn.addEventListener("click", close);
      modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
      frame.addEventListener("load", function () {
        if (!frame.getAttribute("src")) return;
        clearTimeout(slowTimer);
        modal.classList.add("is-loaded");
      });
    }

    function embedUrl(href) {
      try {
        var u = new URL(href, location.href);
        u.searchParams.set("embed", "1");
        return u.toString();
      } catch (err) { return href; }
    }

    function open(href, from) {
      if (!modal) build();
      if (isOpen) return;
      isOpen = true;
      lastFocus = from || document.activeElement;
      var src = embedUrl(href);
      if (loadedSrc !== src) {
        loadedSrc = src;
        modal.classList.remove("is-loaded");
        loaderMsg.textContent = "Caricamento della prenotazione…";
        clearTimeout(slowTimer);
        slowTimer = setTimeout(function () {
          loaderMsg.textContent = "Ci sta mettendo un po’… attendi ancora qualche istante.";
        }, 9000);
        frame.src = src;
      }
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.documentElement.classList.add("book-lock");
      try { history.pushState({ book: 1 }, "", "#prenota"); pushed = true; } catch (err) { pushed = false; }
      closeBtn.focus();
    }

    function hide() {
      if (!isOpen) return;
      isOpen = false;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.documentElement.classList.remove("book-lock");
      if (location.hash === "#prenota") {
        try { history.replaceState(null, "", location.pathname + location.search); } catch (err) {}
      }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function close() {
      if (!isOpen) return;
      if (pushed) { pushed = false; history.back(); } else { hide(); }
    }

    /* tasto Indietro del telefono = chiude il popup */
    window.addEventListener("popstate", function () { pushed = false; hide(); });

    document.addEventListener("keydown", function (e) {
      if (!isOpen) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;
      var items = [closeBtn, frame];
      var i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    });

    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest(SEL);
      if (!a || (a.target && a.target !== "_self")) return;
      e.preventDefault();
      open(a.href, a);
    });

    /* Link diretto al popup: https://…/#prenota (utile per Google Business, Instagram, QR) */
    if (location.hash === "#prenota") open(DEFAULT_URL, null);
  })();
})();

/* Home immersiva: logo grande al centro che, scorrendo, sale nella barra; video di sfondo */
(function () {
  "use strict";
  if (!document.body.classList.contains("home")) return;
  var nav = document.getElementById("nav");
  var hero = document.querySelector(".hero");
  var slot = nav && nav.querySelector(".nav-logo");
  if (!nav || !hero || !slot) return;

  /* --- logo --- */
  var slotLink = slot.closest("a");
  var fx = document.createElement("a");
  fx.className = "hero-logo";
  fx.href = "index.html";
  fx.setAttribute("aria-label", "UNICO Restaurant, home");
  var img = document.createElement("img");
  img.src = slot.getAttribute("src");
  img.alt = "";
  img.width = 200; img.height = 200;
  fx.appendChild(img);
  document.body.appendChild(fx);
  document.documentElement.classList.add("has-hero-logo");
  if (slotLink) { slotLink.setAttribute("aria-hidden", "true"); slotLink.setAttribute("tabindex", "-1"); }

  var g = { size: 180, sx: 0, sy: 0, ex: 0, ey: 0, es: 1, range: 300 };
  var ticking = false;

  function measure() {
    var vw = window.innerWidth, vh = window.innerHeight;
    g.size = Math.max(110, Math.min(vw * 0.44, 170, vh * 0.24));
    g.sx = (vw - g.size) / 2;
    g.sy = vh * 0.27 - g.size / 2;
    var r = slot.getBoundingClientRect();
    g.ex = r.left; g.ey = r.top; g.es = r.width / g.size;
    g.range = Math.max(180, vh * 0.34);
    fx.style.width = g.size + "px";
    fx.style.height = g.size + "px";
    update();
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function update() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var p = ease(Math.max(0, Math.min(1, y / g.range)));
    var x = g.sx + (g.ex - g.sx) * p;
    var yy = g.sy + (g.ey - g.sy) * p;
    var s = 1 + (g.es - 1) * p;
    fx.style.transform = "translate3d(" + x.toFixed(1) + "px," + yy.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
    nav.classList.toggle("is-scrolled", y > 24);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("orientationchange", function () { setTimeout(measure, 250); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();

  /* --- video: parte dopo la foto, solo se la connessione e le preferenze lo permettono --- */
  var video = hero.querySelector(".hero-video");
  if (!video) return;
  var conn = navigator.connection || {};
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")) return;

  var mq = window.matchMedia("(max-aspect-ratio: 1/1)");
  var current = "";
  function load() {
    var src = mq.matches ? video.dataset.srcPortrait : video.dataset.srcLandscape;
    if (!src || src === current) return;
    current = src;
    video.classList.remove("is-on");
    video.src = src;
    video.muted = true;
    var pr = video.play();
    if (pr && pr.catch) pr.catch(function () {});
  }
  video.addEventListener("playing", function () { video.classList.add("is-on"); });
  if (mq.addEventListener) mq.addEventListener("change", load);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) {
      if (!current) return;
      if (e[0].isIntersecting) { var p = video.play(); if (p && p.catch) p.catch(function () {}); } else video.pause();
    }, { threshold: 0.05 }).observe(hero);
  }
  if (document.readyState === "complete") load(); else window.addEventListener("load", load);
})();
