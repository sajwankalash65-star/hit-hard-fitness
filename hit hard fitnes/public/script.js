/* =========================================================
   HIT HARD FITNESS - script.js
   ========================================================= */

/* ---------- SETTINGS: change these to your real details ---------- */
const CONFIG = {
  whatsappNumber: "919999999999",     // country code + number, no + or spaces
  phoneDisplay: "+91 99999 99999",    // shown on the website
  phoneLink: "+919999999999"          // used for tap-to-call
};

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const waLink = (text) => `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;

  /* ---------- Apply phone number + WhatsApp links ---------- */
  $$("[data-phone]").forEach((a) => {
    a.textContent = CONFIG.phoneDisplay;
    a.href = `tel:${CONFIG.phoneLink}`;
  });
  $$("[data-wa]").forEach((a) => { a.href = waLink(a.dataset.wa); });

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Image fallback (keeps layout nice if an image fails) ---------- */
  const blank = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  $$("img").forEach((img) => {
    img.addEventListener("error", () => {
      img.onerror = null;
      img.src = blank;
      img.style.background = "linear-gradient(135deg, #B80F18, #050505)";
    });
  });

  /* ---------- Loader ---------- */
  const loader = $("#loader");
  const started = Date.now();
  const hideLoader = () => {
    const wait = Math.max(0, 1500 - (Date.now() - started));
    setTimeout(() => {
      loader.classList.add("hide");
      document.body.classList.add("loaded");
      document.body.classList.remove("no-scroll");
    }, wait);
  };
  document.body.classList.add("no-scroll");
  if (document.readyState === "complete") hideLoader();
  else window.addEventListener("load", hideLoader);
  setTimeout(hideLoader, 5000); // safety net for slow connections

  /* ---------- Sticky navbar + back-to-top ---------- */
  const navbar = $("#navbar");
  const toTop = $("#toTop");
  const onScroll = () => {
    const y = window.scrollY;
    navbar.classList.toggle("scrolled", y > 60);
    toTop.classList.toggle("show", y > 600);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* ---------- Mobile menu ---------- */
  const hamburger = $("#hamburger");
  const navMenu = $("#navMenu");
  const closeMenu = () => {
    hamburger.classList.remove("open");
    navMenu.classList.remove("open");
    hamburger.setAttribute("aria-expanded", "false");
  };
  hamburger.addEventListener("click", () => {
    const open = hamburger.classList.toggle("open");
    navMenu.classList.toggle("open", open);
    hamburger.setAttribute("aria-expanded", String(open));
  });
  $$("#navMenu a").forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("click", (e) => {
    if (!navMenu.contains(e.target) && !hamburger.contains(e.target)) closeMenu();
  });

  /* ---------- Active nav link on scroll ---------- */
  const navLinks = $$(".nav-link");
  const sections = navLinks.map((l) => $(l.getAttribute("href"))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${entry.target.id}`));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => spy.observe(s));

  /* ---------- Scroll reveal ---------- */
  const revealEls = $$(".reveal, .reveal-left, .reveal-right");
  revealEls.forEach((el) => {
    if (el.dataset.delay) el.style.setProperty("--d", `${el.dataset.delay}ms`);
  });
  const revealObs = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealEls.forEach((el) => revealObs.observe(el));

  /* ---------- Counter animation ---------- */
  const counters = $$(".counter");
  const countObs = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = +el.dataset.target;
      const duration = 2000;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.floor(eased * target);
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = target;
      };
      requestAnimationFrame(tick);
      obs.unobserve(el);
    });
  }, { threshold: 0.6 });
  counters.forEach((c) => countObs.observe(c));

  /* ---------- Hero typing effect ---------- */
  const typedEl = $("#typed");
  const words = ["STRENGTH", "CONFIDENCE", "FAT LOSS", "MUSCLE GAIN", "A HEALTHIER LIFE"];
  let w = 0, c = 0, deleting = false;
  const type = () => {
    const word = words[w];
    typedEl.textContent = word.substring(0, c);
    let delay = deleting ? 45 : 95;
    if (!deleting && c === word.length) { deleting = true; delay = 1400; }
    else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
    c += deleting ? -1 : 1;
    setTimeout(type, delay);
  };
  type();

  /* ---------- Membership buttons -> WhatsApp with plan name ---------- */
  $$(".plan-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const msg = `Hi HIT HARD FITNESS, I am interested in the ${btn.dataset.plan} plan. Please share more details.`;
      window.open(waLink(msg), "_blank", "noopener");
    });
  });

  /* ---------- BMI calculator ---------- */
  const bmiForm = $("#bmiForm");
  const bmiResult = $("#bmiResult");
  const bmiError = $("#bmiError");

  bmiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    bmiError.textContent = "";

    const age = parseFloat($("#bmiAge").value);
    const height = parseFloat($("#bmiHeight").value);
    const weight = parseFloat($("#bmiWeight").value);
    const gender = bmiForm.querySelector("input[name='gender']:checked").value;

    if (!age || age < 5 || age > 100) return showBmiError("Please enter a valid age (5 to 100).");
    if (!height || height < 50 || height > 260) return showBmiError("Please enter a valid height in CM (50 to 260).");
    if (!weight || weight < 10 || weight > 400) return showBmiError("Please enter a valid weight in KG (10 to 400).");

    const m = height / 100;
    const bmi = weight / (m * m);

    let category, color, advice;
    if (bmi < 18.5) {
      category = "UNDERWEIGHT"; color = "#BDBDBD";
      advice = "A muscle-building plan with a calorie-rich diet can help you gain healthy weight.";
    } else if (bmi < 25) {
      category = "NORMAL"; color = "#FFFFFF";
      advice = "Great work! Keep training consistently to stay strong and healthy.";
    } else if (bmi < 30) {
      category = "OVERWEIGHT"; color = "#B80F18";
      advice = "A weight loss program with strength training can help you reach a healthy range.";
    } else {
      category = "OBESE"; color = "#E50914";
      advice = "Our trainers and physiotherapist can build a safe, step-by-step plan for you.";
    }

    const valueEl = $("#bmiValue");
    const catEl = $("#bmiCategory");
    valueEl.textContent = bmi.toFixed(1);
    valueEl.style.color = color;
    catEl.textContent = category;
    catEl.style.color = color;

    // Marker position: map BMI 10 -> 40 to 0% -> 100%
    const pct = Math.min(Math.max(((bmi - 10) / 30) * 100, 0), 100);
    $("#bmiMarker").style.left = `${pct}%`;

    let note = advice;
    if (age < 18) note += " Note: for under-18s, BMI is judged using age-based charts, so please ask our trainers.";
    $("#bmiNote").textContent = `${gender}, ${age} years. ${note}`;

    bmiResult.classList.add("show");
    bmiResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  function showBmiError(msg) {
    bmiError.textContent = msg;
    bmiResult.classList.remove("show");
  }

  /* ---------- Contact form (saved to Excel by the Node.js backend) ---------- */
  const form = $("#contactForm");
  const formError = $("#formError");
  const formSuccess = $("#formSuccess");
  const submitBtn = form.querySelector("button[type='submit']");
  const submitLabel = submitBtn.innerHTML;

  // One unique id per form attempt. If the visitor double-clicks or a retry happens,
  // the server recognises the id and saves the enquiry only once.
  const newSubmissionId = () =>
    window.crypto && crypto.randomUUID
      ? crypto.randomUUID()
      : `id-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  let submissionId = newSubmissionId();
  let sending = false;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return; // blocks double submissions

    formError.textContent = "";
    formSuccess.textContent = "";

    const name = $("#cName").value.trim();
    const phone = $("#cPhone").value.replace(/[\s-]/g, "");
    const email = $("#cEmail").value.trim();
    const age = $("#cAge").value.trim();
    const service = $("#cService").value;
    const message = $("#cMessage").value.trim();

    // Quick checks for a friendly experience. The server validates everything again.
    if (name.length < 2) return (formError.textContent = "Please enter your name.");
    if (!/^(\+91)?[6-9]\d{9}$/.test(phone)) return (formError.textContent = "Please enter a valid 10-digit mobile number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return (formError.textContent = "Please enter a valid email address.");
    if (!age || +age < 10 || +age > 100) return (formError.textContent = "Please enter a valid age (10 to 100).");
    if (!service) return (formError.textContent = "Please select a service.");

    const payload = {
      name, mobile: phone, email, age: Number(age), service, message,
      website: $("#cWebsite").value, // hidden spam-trap field, must stay empty
      submissionId,
    };

    sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "SENDING...";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      let data = {};
      try { data = await res.json(); } catch (_) { /* ignore */ }

      if ((res.ok && data.ok) || res.status === 409) {
        // 409 = this enquiry was already received a moment ago, which is also fine for the visitor
        formSuccess.textContent = data.message || "Thank you! Your enquiry has been received.";
        form.reset();
        submissionId = newSubmissionId();
      } else {
        formError.textContent = data.message || "Something went wrong. Please try again.";
      }
    } catch (err) {
      formError.textContent =
        err.name === "AbortError"
          ? "The request took too long. Please try again."
          : "Could not reach the server. Please try again, or contact us on WhatsApp.";
    } finally {
      clearTimeout(timeout);
      sending = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitLabel;
    }
  });

  /* ---------- Gallery lightbox ---------- */
  const lightbox = $("#lightbox");
  const lbImg = $("#lbImg");
  const closeLightbox = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  };
  $$(".g-item").forEach((item) => {
    item.addEventListener("click", () => {
      const img = $("img", item);
      lbImg.src = img.src.replace(/w=\d+/, "w=1600");
      lbImg.alt = img.alt;
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    });
  });
  $("#lbClose").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeLightbox(); closeMenu(); } });
});
