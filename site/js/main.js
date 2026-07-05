/* ============================================================
   MLG·IA — Interacciones y animaciones (GSAP + ScrollTrigger)
   ============================================================ */
(() => {
  "use strict";

  gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin);

  const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = matchMedia("(hover: none), (pointer: coarse)").matches;

  /* ---------- Utilidad: text splitting por palabras ---------- */
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part.trim()) { frag.append(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "word";
            const inner = document.createElement("i");
            inner.textContent = part;
            w.append(inner);
            frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    walk(el);
    return el.querySelectorAll(".word > i");
  }

  document.querySelectorAll("[data-split]").forEach((el) => splitWords(el));

  /* ---------- Preloader → entrada del hero ---------- */
  function intro() {
    document.body.removeAttribute("data-loading");
    if (prefersReduced) {
      gsap.set("[data-split] .word > i", { y: 0 });
      gsap.set(".reveal-line > span", { opacity: 1, y: 0 });
      return;
    }
    const tl = gsap.timeline({ delay: 0.15 });
    tl.to(".hero__title .word > i", {
        y: 0, duration: 1.1, ease: "power4.out", stagger: 0.045,
      })
      .fromTo(".hero .reveal-line > span",
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 },
        "-=0.7");
  }
  if (document.readyState === "complete") setTimeout(intro, 650);
  else addEventListener("load", () => setTimeout(intro, 650), { once: true });

  /* ---------- Nav con fondo al hacer scroll ---------- */
  const nav = document.querySelector(".nav");
  ScrollTrigger.create({
    start: 60,
    onUpdate: (self) => nav.classList.toggle("is-scrolled", self.scroll() > 60),
  });

  /* ---------- Títulos de sección: revelado por scroll ---------- */
  document.querySelectorAll(".section-title[data-split]").forEach((title) => {
    if (title.closest(".hero")) return;
    gsap.to(title.querySelectorAll(".word > i"), {
      y: 0, duration: 1, ease: "power4.out", stagger: 0.04,
      scrollTrigger: { trigger: title, start: "top 82%" },
    });
  });

  /* ============================================================
     EL FLUJO NFC — timeline pineada con scrub
     ============================================================ */
  const steps = gsap.utils.toArray(".flow__step");
  const setStep = (i) =>
    steps.forEach((s, j) => s.classList.toggle("is-active", i === j));

  const mm = gsap.matchMedia();
  mm.add("(min-width: 1px)", () => {
    const flowTl = gsap.timeline({
      scrollTrigger: {
        trigger: ".flow",
        start: "top top",
        end: "+=2600",
        pin: ".flow__pin",
        scrub: 0.8,
        onUpdate: (self) => {
          const p = self.progress;
          setStep(p < 0.36 ? 0 : p < 0.74 ? 1 : 2);
        },
      },
      defaults: { ease: "none" },
    });

    // Fase 1 — el móvil se acerca a la placa
    flowTl
      .fromTo(".flow__phone",
        { xPercent: 60, yPercent: 30, rotate: 14 },
        { xPercent: -34, yPercent: -6, rotate: -7, duration: 3, ease: "power1.inOut" })
      .to(".flow__plate", { rotate: 0, scale: 1.04, duration: 3 }, "<")

      // Onda de escaneo NFC
      .to(".flow__ripples span", {
        keyframes: [
          { opacity: 0.9, scale: 0.4, duration: 0.01 },
          { opacity: 0, scale: 3.2, duration: 1.2 },
        ],
        stagger: 0.35, duration: 1.4,
      }, ">-0.4")

      // Fase 2 — se abre la página de valoración
      .to(".flow__screen--idle", { opacity: 0, duration: 0.5 }, ">-0.6")
      .fromTo(".flow__screen--review",
        { opacity: 0, yPercent: 12 },
        { opacity: 1, yPercent: 0, duration: 1.2, ease: "power2.out" }, "<")
      .to(".flow__phone", { xPercent: -20, yPercent: -12, rotate: 0, scale: 1.12, duration: 2.4, ease: "power1.inOut" }, "<")
      .to(".flow__plate", { scale: 0.94, opacity: 0.55, duration: 2.4 }, "<")
      .to({}, { duration: 1 }) // respiro para leer la pantalla

      // Fase 3 — reseña publicada
      .to(".flow__screen--review", { opacity: 0, duration: 0.6 })
      .to(".flow__screen--done", { opacity: 1, duration: 0.6 }, "<")
      .to(".flow__stars span", {
        scale: 1, duration: 0.5, stagger: 0.12, ease: "back.out(2.5)",
      }, ">-0.2")
      .to(".flow__glow", { opacity: 1.6, duration: 1 }, "<")
      .to({}, { duration: 0.8 });

    return () => flowTl.scrollTrigger?.kill();
  });

  /* ============================================================
     TARJETAS — tilt 3D + glow que sigue al cursor
     ============================================================ */
  if (!isTouch && !prefersReduced) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      const qx = gsap.quickTo(card, "rotationY", { duration: 0.6, ease: "power3.out" });
      const qy = gsap.quickTo(card, "rotationX", { duration: 0.6, ease: "power3.out" });
      gsap.set(card, { transformPerspective: 900 });

      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        qx(nx * 10);
        qy(-ny * 8);
        card.style.setProperty("--mx", `${(nx + 0.5) * 100}%`);
        card.style.setProperty("--my", `${(ny + 0.5) * 100}%`);
      });
      card.addEventListener("pointerleave", () => { qx(0); qy(0); });
    });
  }

  // Entrada de tarjetas
  gsap.from(".card", {
    opacity: 0, y: 60, duration: 1, ease: "power3.out", stagger: 0.12,
    scrollTrigger: { trigger: ".solutions__grid", start: "top 80%" },
  });

  /* ============================================================
     GALERÍA — drag con inercia + lightbox
     ============================================================ */
  const gallery = document.querySelector(".gallery");
  const track = document.querySelector(".gallery__track");

  const getBounds = () => ({
    minX: Math.min(0, gallery.clientWidth - track.scrollWidth),
    maxX: 0,
  });

  const drag = Draggable.create(track, {
    type: "x",
    bounds: getBounds(),
    inertia: true,
    edgeResistance: 0.82,
    cursor: "grab",
    activeCursor: "grabbing",
    onDragStart: () => gallery.classList.add("is-dragging"),
    onDragEnd: () => gallery.classList.remove("is-dragging"),
  })[0];

  addEventListener("resize", () => drag.applyBounds(getBounds()));

  // Deriva de entrada: la galería asoma al hacer scroll
  gsap.from(track, {
    x: 160, duration: 1.4, ease: "power3.out",
    scrollTrigger: { trigger: ".showcase", start: "top 70%" },
    onComplete: () => gsap.set(track, { x: 0 }),
  });

  // Lightbox (se abre solo si fue click, no drag)
  const lightbox = document.querySelector(".lightbox");
  const lbImg = lightbox.querySelector("img");
  const lbCap = lightbox.querySelector("figcaption");

  function openLightbox(item) {
    const img = item.querySelector("img");
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = item.querySelector("figcaption").textContent;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    gsap.fromTo(".lightbox__figure",
      { scale: 0.86, y: 30, opacity: 0 },
      { scale: 1, y: 0, opacity: 1, duration: 0.55, ease: "power3.out" });
  }
  function closeLightbox() {
    gsap.to(".lightbox__figure", {
      scale: 0.92, opacity: 0, duration: 0.3, ease: "power2.in",
      onComplete: () => {
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
      },
    });
  }

  let downX = 0;
  track.addEventListener("pointerdown", (e) => { downX = e.clientX; }, true);
  document.querySelectorAll(".gallery__item").forEach((item) => {
    item.addEventListener("click", (e) => {
      if (drag.isDragging || Math.abs(e.clientX - downX) > 6) return;
      openLightbox(item);
    });
  });
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox || e.target.closest(".lightbox__close")) closeLightbox();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("is-open")) closeLightbox();
  });

  /* ============================================================
     CURSOR personalizado + botones magnéticos
     ============================================================ */
  if (!isTouch && !prefersReduced) {
    const cursor = document.querySelector(".cursor");
    const dotX = gsap.quickTo(".cursor__dot", "x", { duration: 0.12, ease: "power2.out" });
    const dotY = gsap.quickTo(".cursor__dot", "y", { duration: 0.12, ease: "power2.out" });
    const ringX = gsap.quickTo(".cursor__ring", "x", { duration: 0.45, ease: "power3.out" });
    const ringY = gsap.quickTo(".cursor__ring", "y", { duration: 0.45, ease: "power3.out" });

    addEventListener("pointermove", (e) => {
      dotX(e.clientX); dotY(e.clientY);
      ringX(e.clientX); ringY(e.clientY);
    }, { passive: true });

    document.querySelectorAll("[data-hover]").forEach((el) => {
      el.addEventListener("pointerenter", () => cursor.classList.add("is-hover"));
      el.addEventListener("pointerleave", () => cursor.classList.remove("is-hover"));
    });

    // Magnéticos
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const mx = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
      const my = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.28);
        my((e.clientY - r.top - r.height / 2) * 0.28);
      });
      el.addEventListener("pointerleave", () => { mx(0); my(0); });
    });
  }

  /* ============================================================
     FORMULARIO — chips + envío
     ============================================================ */
  const form = document.getElementById("contact-form");
  const chips = form.querySelectorAll(".chip");

  chips.forEach((chip) =>
    chip.addEventListener("click", () => chip.classList.toggle("is-on"))
  );

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const contact = form.email.value.trim();
    if (!name || !contact) {
      gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.35)" });
      form.reportValidity();
      return;
    }
    const interests = [...chips].filter((c) => c.classList.contains("is-on")).map((c) => c.textContent);
    const body = [
      `Nombre: ${name}`,
      `Negocio: ${form.business.value.trim() || "—"}`,
      `Contacto: ${contact}`,
      `Interesado en: ${interests.join(", ") || "—"}`,
      "",
      form.message.value.trim(),
    ].join("\n");

    location.href =
      "mailto:manuvega2003@gmail.com" +
      "?subject=" + encodeURIComponent(`Nueva solicitud — ${name}`) +
      "&body=" + encodeURIComponent(body);

    form.classList.add("is-sent");
    gsap.fromTo(".form__submit", { scale: 0.94 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" });
  });

  /* ---------- Parallax suave del glow del CTA ---------- */
  gsap.to(".cta__glow", {
    yPercent: 24, ease: "none",
    scrollTrigger: { trigger: ".cta", start: "top bottom", end: "bottom top", scrub: 1 },
  });
})();
