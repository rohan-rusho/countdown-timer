/* Countdown Timer — live countdown with presets, progress and celebration. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var targetInput = $("target-input");
  var startBtn = $("start-btn");
  var clearBtn = $("clear-btn");
  var copyBtn = $("copy-btn");
  var titleEl = $("countdown-title");
  var hintEl = $("target-hint");
  var progressFill = $("progress-fill");
  var progressLabel = $("progress-label");
  var doneBanner = $("done-banner");
  var doneText = $("done-text");
  var toastEl = $("toast");
  var confettiEl = $("confetti");
  var cells = {
    days: $("cd-days"),
    hours: $("cd-hours"),
    mins: $("cd-mins"),
    secs: $("cd-secs")
  };
  var hero = {
    days: $("hero-days"),
    hours: $("hero-hours"),
    mins: $("hero-mins"),
    secs: $("hero-secs")
  };

  var STORAGE_KEY = "countdown-timer-state-v1";
  var state = { target: null, startedAt: null, label: null, doneCelebrated: false };
  var tickTimer = null;
  var toastTimer = null;

  /* ---------- Pure helpers (also unit-tested in node) ---------- */
  function diffParts(targetMs, nowMs) {
    var ms = Math.max(0, targetMs - nowMs);
    var totalSecs = Math.floor(ms / 1000);
    return {
      days: Math.floor(totalSecs / 86400),
      hours: Math.floor(totalSecs / 3600) % 24,
      mins: Math.floor(totalSecs / 60) % 60,
      secs: totalSecs % 60,
      totalMs: ms
    };
  }

  function progressPct(startedAt, targetMs, nowMs) {
    if (startedAt == null || targetMs <= startedAt) return 0;
    var pct = ((nowMs - startedAt) / (targetMs - startedAt)) * 100;
    return Math.min(100, Math.max(0, pct));
  }

  function nextNewYear(fromDate) {
    return new Date(fromDate.getFullYear() + 1, 0, 1, 0, 0, 0);
  }

  function formatTarget(date) {
    return date.toLocaleString(undefined, {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function toInputValue(date) {
    var y = date.getFullYear();
    var m = pad(date.getMonth() + 1);
    var d = pad(date.getDate());
    var h = pad(date.getHours());
    var min = pad(date.getMinutes());
    return y + "-" + m + "-" + d + "T" + h + ":" + min;
  }

  /* ---------- Toast ---------- */
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------- Confetti ---------- */
  function launchConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var colors = ["#ffb03a", "#ff6b35", "#ff3d00", "#ffd166", "#7ee081", "#fff6e9"];
    for (var i = 0; i < 80; i++) {
      var piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = (2.2 + Math.random() * 1.8) + "s";
      piece.style.animationDelay = (Math.random() * 0.6) + "s";
      piece.style.transform = "rotate(" + Math.floor(Math.random() * 360) + "deg)";
      confettiEl.appendChild(piece);
      (function (el) {
        setTimeout(function () { el.remove(); }, 5000);
      })(piece);
    }
  }

  /* ---------- Rendering ---------- */
  function renderParts(parts, into) {
    into.days.textContent = parts.days;
    into.hours.textContent = pad(parts.hours);
    into.mins.textContent = pad(parts.mins);
    into.secs.textContent = pad(parts.secs);
  }

  function render() {
    var now = Date.now();
    if (!state.target) return;

    var targetMs = state.target;
    var parts = diffParts(targetMs, now);
    renderParts(parts, cells);

    // Hero mini countdown always counts to next New Year.
    var ny = nextNewYear(new Date(now));
    renderParts(diffParts(ny.getTime(), now), hero);

    if (parts.totalMs <= 0) {
      finish();
      return;
    }

    var pct = progressPct(state.startedAt, targetMs, now);
    progressFill.style.width = pct.toFixed(1) + "%";
    progressLabel.textContent = pct.toFixed(0) + "% of the wait is over — " +
      parts.days + "d " + parts.hours + "h " + parts.mins + "m " + parts.secs + "s to go.";
  }

  function finish() {
    stopTicker();
    renderParts({ days: 0, hours: 0, mins: 0, secs: 0 }, cells);
    progressFill.style.width = "100%";
    progressLabel.textContent = "100% — the moment has arrived.";
    titleEl.textContent = state.label ? state.label + " — time's up!" : "Time's up!";
    doneText.textContent = "🎉 " + (state.label || "Time's up!") + " 🎉";
    doneBanner.classList.remove("hidden");
    doneBanner.classList.add("celebrate");
    if (!state.doneCelebrated) {
      state.doneCelebrated = true;
      launchConfetti();
      saveState();
    }
  }

  function startTicker() {
    stopTicker();
    render();
    tickTimer = setInterval(render, 1000);
  }

  function stopTicker() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  /* ---------- State ---------- */
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* storage unavailable — countdown still works this session */ }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed.target === "number") state = parsed;
    } catch (e) { /* ignore corrupt state */ }
  }

  function setCountdown(targetMs, label) {
    state.target = targetMs;
    state.startedAt = Date.now();
    state.label = label || null;
    state.doneCelebrated = false;
    doneBanner.classList.add("hidden");
    doneBanner.classList.remove("celebrate");
    titleEl.textContent = label ? "Counting down to " + label : "Counting down";
    hintEl.textContent = "Target: " + formatTarget(new Date(targetMs));
    saveState();
    startTicker();
  }

  function clearCountdown() {
    stopTicker();
    state = { target: null, startedAt: null, label: null, doneCelebrated: false };
    saveState();
    titleEl.textContent = "No countdown yet";
    hintEl.textContent = "";
    progressFill.style.width = "0%";
    progressLabel.textContent = "Pick a date to start the countdown.";
    renderParts({ days: 0, hours: 0, mins: 0, secs: 0 }, cells);
    doneBanner.classList.add("hidden");
    document.querySelectorAll(".preset-btn").forEach(function (b) { b.classList.remove("active"); });
    targetInput.value = "";
    showToast("Countdown cleared.");
  }

  /* ---------- Events ---------- */
  startBtn.addEventListener("click", function () {
    var value = targetInput.value;
    if (!value) { showToast("Pick a date and time first."); targetInput.focus(); return; }
    var targetMs = new Date(value).getTime();
    if (isNaN(targetMs)) { showToast("That date doesn't look valid."); return; }
    if (targetMs <= Date.now()) { showToast("Pick a date in the future."); return; }
    setCountdown(targetMs, formatTarget(new Date(targetMs)));
    showToast("Countdown started!");
  });

  document.querySelectorAll(".preset-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".preset-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var now = new Date();
      var target;
      var label;
      switch (btn.getAttribute("data-preset")) {
        case "hour":
          target = new Date(now.getTime() + 60 * 60 * 1000); label = "1 hour from now"; break;
        case "day":
          target = new Date(now.getTime() + 24 * 60 * 60 * 1000); label = "1 day from now"; break;
        case "week":
          target = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); label = "1 week from now"; break;
        case "newyear":
          target = nextNewYear(now); label = "New Year " + target.getFullYear(); break;
        default:
          return;
      }
      targetInput.value = toInputValue(target);
      setCountdown(target.getTime(), label);
      showToast("Counting down to " + label + "!");
    });
  });

  clearBtn.addEventListener("click", clearCountdown);

  copyBtn.addEventListener("click", function () {
    if (!state.target) { showToast("Start a countdown first."); return; }
    var url = location.origin + location.pathname + "?target=" + state.target;
    var done = function () { showToast("Countdown link copied!"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { showToast("Copy failed — link: " + url); });
    } else {
      showToast("Link: " + url);
    }
  });

  /* ---------- Header / nav / reveal ---------- */
  var header = $("site-header");
  window.addEventListener("scroll", function () {
    header.classList.toggle("scrolled", window.scrollY > 8);
  }, { passive: true });

  var navToggle = $("nav-toggle");
  var mobileMenu = $("mobile-menu");
  navToggle.addEventListener("click", function () {
    var open = mobileMenu.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  mobileMenu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { mobileMenu.classList.remove("open"); });
  });

  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  $("year").textContent = new Date().getFullYear();

  /* ---------- Init ---------- */
  // Hero mini countdown to New Year runs regardless.
  (function initHero() {
    var ny = nextNewYear(new Date());
    renderParts(diffParts(ny.getTime(), Date.now()), hero);
    setInterval(function () {
      renderParts(diffParts(nextNewYear(new Date()).getTime(), Date.now()), hero);
    }, 1000);
  })();

  // Shared countdown from a ?target= link.
  var params = new URLSearchParams(location.search);
  var shared = params.get("target");
  if (shared && !isNaN(Number(shared)) && Number(shared) > Date.now()) {
    var sharedDate = new Date(Number(shared));
    targetInput.value = toInputValue(sharedDate);
    setCountdown(Number(shared), formatTarget(sharedDate));
  } else {
    loadState();
    if (state.target) {
      targetInput.value = toInputValue(new Date(state.target));
      titleEl.textContent = state.label ? "Counting down to " + state.label : "Counting down";
      hintEl.textContent = "Target: " + formatTarget(new Date(state.target));
      if (state.target <= Date.now()) {
        finish();
      } else {
        startTicker();
      }
    }
  }

  /* Expose pure helpers for node-based verification. */
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { diffParts: diffParts, progressPct: progressPct, nextNewYear: nextNewYear };
  }
})();
