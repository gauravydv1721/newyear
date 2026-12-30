// =========================================================================
//  LAST TRAIN TO 2027 — INTERACTIVE JOURNEY ENGINE
//  • Boarding Pass tear interaction
//  • Animated train coach slideshow with auto-play & swipe
//  • Pure Web Audio API gentle music-box & train chime (offline!)
//  • Multi-layered Snowfall + Twinkling Stars + Celebratory Fireworks
//  • Offline PNG 2027 Family Wish Card generator
// =========================================================================

(function () {
  "use strict";

  const CFG = window.JOURNEY_CONFIG;
  const MEMORIES = window.MEMORIES || [];
  const TOTAL = MEMORIES.length;

  // DOM References
  const body = document.body;
  const hud = document.getElementById("hud");
  const hudCount = document.getElementById("hud-count");
  const progressBars = document.getElementById("progress-bars");

  const sceneTicket = document.getElementById("scene-ticket");
  const sceneIntro = document.getElementById("scene-intro");
  const sceneCoaches = document.getElementById("scene-coaches");
  const sceneTransition = document.getElementById("scene-transition");
  const sceneFinale = document.getElementById("scene-finale");

  const ticketCard = document.getElementById("ticket-card");
  const btnTear = document.getElementById("btn-tear");
  const btnStart = document.getElementById("btn-start-journey");
  const btnAudio = document.getElementById("btn-audio");
  const btnPlay = document.getElementById("btn-play");
  const btnFullscreen = document.getElementById("btn-fullscreen");

  const coachDateChip = document.getElementById("coach-date-chip");
  const coachMonth = document.getElementById("coach-month");
  const coachTagline = document.getElementById("coach-tagline");
  const carriageBadge = document.getElementById("carriage-badge");
  const activeCarriage = document.getElementById("active-carriage");
  const windowFrame = document.getElementById("window-frame");
  const windowBg = document.getElementById("window-bg");
  const windowImg = document.getElementById("window-img");
  const storyTitle = document.getElementById("story-title");
  const storyDesc = document.getElementById("story-desc");
  const prevPeek = document.getElementById("prev-peek");
  const prevPeekLabel = document.getElementById("prev-peek-label");
  const nextPeek = document.getElementById("next-peek");
  const nextPeekLabel = document.getElementById("next-peek-label");
  const stationDots = document.getElementById("station-dots");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");

  const montageTrain = document.getElementById("montage-train");
  const finaleTrain = document.getElementById("finale-train");
  const polaroidGrid = document.getElementById("polaroid-grid");

  const btnDownloadCard = document.getElementById("btn-download-card");
  const btnSnowBoost = document.getElementById("btn-snow-boost");
  const btnReplay = document.getElementById("btn-replay");

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbDate = document.getElementById("lb-date");
  const lbTitle = document.getElementById("lb-title");
  const lbDesc = document.getElementById("lb-desc");
  const lbClose = document.getElementById("lb-close");
  const lbPrev = document.getElementById("lb-prev");
  const lbNext = document.getElementById("lb-next");
  const toastEl = document.getElementById("toast");

  // State
  let currentScene = "ticket";
  let currentIndex = 0;
  let lbIndex = 0;
  let isPlaying = true;
  let isAnimating = false;
  let introTimer = null;
  let transitionTimer = null;
  let slideStartTime = 0;
  let elapsedBeforePause = 0;
  let rafProgressId = null;
  let extraSnow = false;

  // ==================== TOAST ====================
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2800);
  }

  // ==================== POPULATE CONFIG & STATIC UI ====================
  document.getElementById("ticket-passenger").textContent = CFG.passengerLabel;
  document.getElementById("ticket-departs").textContent = CFG.departsText;

  document.getElementById("wish-eyebrow").textContent = CFG.newYearWish.eyebrow;
  document.getElementById("wish-headline").textContent = CFG.newYearWish.headline;
  document.getElementById("wish-subline").textContent = CFG.newYearWish.subline;
  document.getElementById("wish-hindi").textContent = CFG.newYearWish.hindiBlessing;

  const wishLinesEl = document.getElementById("wish-lines");
  CFG.newYearWish.lines.forEach((line) => {
    const p = document.createElement("p");
    p.textContent = line;
    wishLinesEl.appendChild(p);
  });

  // Build progress segments & station dots
  const progFills = [];
  const dotEls = [];
  MEMORIES.forEach((m, i) => {
    const seg = document.createElement("div");
    seg.className = "prog-seg";
    seg.title = `${m.shortMonth} — ${m.title}`;
    const fill = document.createElement("div");
    fill.className = "prog-fill";
    seg.appendChild(fill);
    seg.addEventListener("click", () => goToCoach(i));
    progressBars.appendChild(seg);
    progFills.push(fill);

    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "s-dot";
    dot.title = `${m.shortMonth}: ${m.title}`;
    dot.setAttribute("aria-label", `Jump to ${m.title}`);
    dot.addEventListener("click", () => goToCoach(i));
    stationDots.appendChild(dot);
    dotEls.push(dot);
  });

  // Build montage train (Transition scene)
  MEMORIES.forEach((m) => {
    const w = document.createElement("div");
    w.className = "montage-win";
    const img = document.createElement("img");
    img.src = m.image;
    img.alt = m.title;
    w.appendChild(img);
    montageTrain.appendChild(w);
  });

  // Build distant cruising train (Finale scene — duplicated for seamless loop)
  [...MEMORIES, ...MEMORIES].forEach((m) => {
    const w = document.createElement("div");
    w.className = "f-win";
    const img = document.createElement("img");
    img.src = m.image;
    img.alt = "";
    w.appendChild(img);
    finaleTrain.appendChild(w);
  });

  // Build Polaroid Memory Wall (Finale scene)
  const tilts = [-2.4, 1.8, -1.3, 2.2, -2.0, 1.2, -1.6, 2.5, -1.1];
  MEMORIES.forEach((m, i) => {
    const card = document.createElement("div");
    card.className = "polaroid";
    card.style.setProperty("--tilt", `${tilts[i % tilts.length]}deg`);
    card.innerHTML = `
      <div class="polaroid-photo"><img src="${m.image}" alt="${m.title}" loading="lazy" /></div>
      <div class="polaroid-month">${m.coach}</div>
      <div class="polaroid-title">${m.title}</div>
    `;
    card.addEventListener("click", () => openLightbox(i));
    polaroidGrid.appendChild(card);
  });

  // Preload images gently
  function preloadAround(idx) {
    [idx, idx + 1, idx + 2, idx - 1].forEach((i) => {
      if (i >= 0 && i < TOTAL) {
        const img = new Image();
        img.src = MEMORIES[i].image;
      }
    });
  }

  // ==================== WEB AUDIO API (GENTLE OFFLINE MELODY) ====================
  const AudioEngine = {
    ctx: null,
    muted: false,
    timer: null,
    noteIdx: 0,
    // Soft nostalgic music-box melody in C major / A minor (gentle & warm)
    melody: [
      { n: 523.25, d: 0.65 }, { n: 659.25, d: 0.65 }, { n: 783.99, d: 1.1 }, { n: 659.25, d: 0.6 },
      { n: 587.33, d: 0.65 }, { n: 659.25, d: 0.65 }, { n: 523.25, d: 1.2 }, { n: 0, d: 0.45 },
      { n: 440.00, d: 0.65 }, { n: 523.25, d: 0.65 }, { n: 659.25, d: 1.1 }, { n: 587.33, d: 0.6 },
      { n: 493.88, d: 0.65 }, { n: 523.25, d: 0.65 }, { n: 392.00, d: 1.2 }, { n: 0, d: 0.5 },
      { n: 523.25, d: 0.6 },  { n: 587.33, d: 0.6 },  { n: 659.25, d: 0.7 }, { n: 783.99, d: 0.85 },
      { n: 880.00, d: 0.7 },  { n: 783.99, d: 0.7 },  { n: 659.25, d: 1.3 }, { n: 0, d: 0.45 },
      { n: 698.46, d: 0.65 }, { n: 659.25, d: 0.65 }, { n: 587.33, d: 0.9 }, { n: 493.88, d: 0.65 },
      { n: 523.25, d: 1.6 },  { n: 0, d: 0.8 }
    ],
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    },
    playBell(freq, vol, dur) {
      if (!this.ctx || this.muted || freq <= 0) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      overtone.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      overtone.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const overGain = this.ctx.createGain();
      overGain.gain.value = 0.22;

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + dur + 0.05);
      overtone.stop(now + dur + 0.05);
    },
    playTicketTear() {
      this.init();
      if (!this.ctx || this.muted) return;
      // Soft chime + whoosh
      this.playBell(659.25, 0.06, 0.6);
      setTimeout(() => this.playBell(987.77, 0.05, 0.9), 110);
      setTimeout(() => this.playBell(1318.5, 0.04, 1.1), 220);
    },
    startMusic() {
      this.init();
      if (this.timer) return;
      const step = () => {
        if (!this.ctx) return;
        const item = this.melody[this.noteIdx % this.melody.length];
        if (item.n > 0 && !this.muted) {
          this.playBell(item.n, 0.042, Math.max(1.2, item.d * 1.65));
          // Soft bass note every 4th beat
          if (this.noteIdx % 4 === 0) {
            this.playBell(item.n / 2, 0.022, 1.9);
          }
        }
        this.noteIdx++;
        this.timer = setTimeout(step, item.d * 1000);
      };
      step();
    },
    toggleMute() {
      this.muted = !this.muted;
      btnAudio.classList.toggle("muted", this.muted);
      if (!this.muted) {
        this.init();
        this.startMusic();
        showToast("Gentle music on ♪");
      } else {
        showToast("Music muted");
      }
    }
  };

  // ==================== SCENE SWITCHING ====================
  function setScene(name) {
    currentScene = name;
    body.className = `scene-${name}`;
    [
      ["ticket", sceneTicket],
      ["intro", sceneIntro],
      ["coaches", sceneCoaches],
      ["transition", sceneTransition],
      ["finale", sceneFinale]
    ].forEach(([key, el]) => {
      el.classList.toggle("active", key === name);
    });

    const showHud = name === "coaches" || name === "finale";
    hud.classList.toggle("hidden", !showHud);
    btnPlay.style.display = name === "coaches" ? "inline-flex" : "none";
    document.getElementById("progress-bars").style.display = name === "coaches" ? "flex" : "none";
    hudCount.style.display = name === "coaches" ? "inline" : "none";

    if (name === "finale") {
      // Reset sky to magical winter night for snow finale
      applySky("#070c1f", "#14224a", "#3a2550", "#ffe08a");
      sceneFinale.scrollTop = 0;
      launchFireworkBurst(3);
    } else if (name === "transition") {
      applySky("#0e1530", "#2f2454", "#9e5274", "#ffd278");
      // Re-trigger montage CSS animation cleanly
      montageTrain.style.animation = "none";
      void montageTrain.offsetWidth;
      montageTrain.style.animation = "";
    } else if (name === "intro" || name === "ticket") {
      applySky("#091124", "#1c2c52", "#4b3963", "#ffd369");
    }
  }

  function applySky(top, mid, bot, accent) {
    const root = document.documentElement.style;
    root.setProperty("--sky-top", top);
    root.setProperty("--sky-mid", mid);
    root.setProperty("--sky-bot", bot);
    root.setProperty("--accent", accent);
  }

  // ==================== COACH RENDERING & AUTOPLAY ====================
  function renderCoach(idx, direction) {
    if (idx < 0 || idx >= TOTAL) return;
    currentIndex = idx;
    const m = MEMORIES[idx];
    preloadAround(idx);

    const fillContent = () => {
      coachDateChip.textContent = m.dateTag;
      coachMonth.textContent = m.month;
      coachTagline.textContent = `"${m.tagline}"`;
      carriageBadge.textContent = `COACH ${String(idx + 1).padStart(2, "0")} • ${m.coach}`;
      windowBg.style.backgroundImage = `url('${m.image}')`;
      windowImg.src = m.image;
      windowImg.alt = `${m.month} — ${m.title}`;
      // Restart gentle Ken Burns zoom
      windowImg.style.animation = "none";
      void windowImg.offsetWidth;
      windowImg.style.animation = "";
      storyTitle.textContent = m.title;
      storyDesc.textContent = m.description;
      hudCount.textContent = `${idx + 1} / ${TOTAL}`;

      prevPeekLabel.textContent = idx === 0 ? "INTRO" : MEMORIES[idx - 1].shortMonth.toUpperCase();
      nextPeekLabel.textContent = idx === TOTAL - 1 ? "2027 ❄" : MEMORIES[idx + 1].shortMonth.toUpperCase();
      btnNext.textContent = idx === TOTAL - 1 ? "To 2027 ❄ →" : "Next →";

      applySky(m.skyTop, m.skyMid, m.skyBot, m.accent);

      dotEls.forEach((d, i) => d.classList.toggle("active", i === idx));
      progFills.forEach((f, i) => {
        if (i < idx) f.style.width = "100%";
        else if (i > idx) f.style.width = "0%";
        else f.style.width = "0%";
      });

      elapsedBeforePause = 0;
      slideStartTime = performance.now();
    };

    if (!direction) {
      fillContent();
      return;
    }

    isAnimating = true;
    const outClass = direction === "next" ? "slide-out-left" : "slide-out-right";
    const inClass = direction === "next" ? "slide-in-right" : "slide-in-left";
    activeCarriage.classList.add(outClass);

    setTimeout(() => {
      fillContent();
      activeCarriage.classList.remove(outClass);
      activeCarriage.classList.add(inClass);
      void activeCarriage.offsetWidth;
      requestAnimationFrame(() => {
        activeCarriage.classList.remove(inClass);
        setTimeout(() => { isAnimating = false; }, 320);
      });
    }, 260);
  }

  function goToCoach(idx) {
    if (currentScene !== "coaches" || isAnimating) return;
    if (idx === currentIndex) return;
    const dir = idx > currentIndex ? "next" : "prev";
    renderCoach(idx, dir);
    AudioEngine.playBell(dir === "next" ? 784 : 587, 0.025, 0.35);
  }

  function nextStep() {
    if (currentScene !== "coaches" || isAnimating) return;
    if (currentIndex < TOTAL - 1) {
      renderCoach(currentIndex + 1, "next");
      AudioEngine.playBell(784, 0.025, 0.35);
    } else {
      startTransitionTo2027();
    }
  }

  function prevStep() {
    if (currentScene !== "coaches" || isAnimating) return;
    if (currentIndex > 0) {
      renderCoach(currentIndex - 1, "prev");
      AudioEngine.playBell(587, 0.022, 0.32);
    } else {
      setScene("intro");
    }
  }

  function startAutoProgress() {
    if (rafProgressId) cancelAnimationFrame(rafProgressId);
    const tick = (now) => {
      if (currentScene === "coaches" && isPlaying && !lightboxOpen()) {
        const dur = (MEMORIES[currentIndex] && MEMORIES[currentIndex].duration) || CFG.defaultDurationMs;
        const elapsed = elapsedBeforePause + (now - slideStartTime);
        const pct = Math.min(100, (elapsed / dur) * 100);
        if (progFills[currentIndex]) {
          progFills[currentIndex].style.width = `${pct}%`;
        }
        if (elapsed >= dur && !isAnimating) {
          nextStep();
        }
      }
      rafProgressId = requestAnimationFrame(tick);
    };
    rafProgressId = requestAnimationFrame(tick);
  }

  function togglePlay(forceState) {
    const nextState = typeof forceState === "boolean" ? forceState : !isPlaying;
    if (nextState === isPlaying) return;
    if (!nextState) {
      elapsedBeforePause += performance.now() - slideStartTime;
    } else {
      slideStartTime = performance.now();
    }
    isPlaying = nextState;
    btnPlay.classList.toggle("paused", !isPlaying);
    body.classList.toggle("paused-motion", !isPlaying);
  }

  function startJourneyFromCoach0() {
    clearTimeout(introTimer);
    setScene("coaches");
    renderCoach(0, null);
    isPlaying = true;
    btnPlay.classList.remove("paused");
    body.classList.remove("paused-motion");
    slideStartTime = performance.now();
    elapsedBeforePause = 0;
    startAutoProgress();
  }

  function startTransitionTo2027() {
    setScene("transition");
    AudioEngine.playBell(523.25, 0.05, 1.2);
    setTimeout(() => AudioEngine.playBell(659.25, 0.05, 1.3), 260);
    setTimeout(() => AudioEngine.playBell(783.99, 0.05, 1.6), 520);
    setTimeout(() => AudioEngine.playBell(1046.5, 0.05, 2.0), 820);
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
      setScene("finale");
    }, 5400);
  }

  // ==================== BUTTON & INPUT HANDLERS ====================
  btnTear.addEventListener("click", () => {
    AudioEngine.playTicketTear();
    AudioEngine.startMusic();
    ticketCard.classList.add("tearing");
    setTimeout(() => {
      ticketCard.classList.remove("tearing");
      setScene("intro");
      clearTimeout(introTimer);
      introTimer = setTimeout(() => {
        if (currentScene === "intro") startJourneyFromCoach0();
      }, 4200);
    }, 820);
  });

  btnStart.addEventListener("click", startJourneyFromCoach0);
  btnAudio.addEventListener("click", () => AudioEngine.toggleMute());
  btnPlay.addEventListener("click", () => togglePlay());
  btnPrev.addEventListener("click", prevStep);
  btnNext.addEventListener("click", nextStep);
  prevPeek.addEventListener("click", prevStep);
  nextPeek.addEventListener("click", nextStep);

  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  btnReplay.addEventListener("click", () => {
    extraSnow = false;
    setScene("intro");
    clearTimeout(introTimer);
    introTimer = setTimeout(() => {
      if (currentScene === "intro") startJourneyFromCoach0();
    }, 3400);
  });

  btnSnowBoost.addEventListener("click", () => {
    extraSnow = !extraSnow;
    btnSnowBoost.textContent = extraSnow ? "❄ Gentle Snow" : "❄ Extra Snowfall";
    showToast(extraSnow ? "Winter wonderland mode on! ❄" : "Gentle snowfall restored");
  });

  windowFrame.addEventListener("click", () => openLightbox(currentIndex));
  windowFrame.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLightbox(currentIndex);
    }
  });

  // Swipe support for mobile/tablet
  let touchX = 0;
  let touchY = 0;
  sceneCoaches.addEventListener("touchstart", (e) => {
    touchX = e.changedTouches[0].clientX;
    touchY = e.changedTouches[0].clientY;
  }, { passive: true });

  sceneCoaches.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) nextStep();
      else prevStep();
    }
  }, { passive: true });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (lightboxOpen()) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") showLb(lbIndex + 1);
      else if (e.key === "ArrowLeft") showLb(lbIndex - 1);
      return;
    }
    if (currentScene === "coaches") {
      if (e.key === "ArrowRight") nextStep();
      else if (e.key === "ArrowLeft") prevStep();
      else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      }
    }
  });

  // ==================== LIGHTBOX ====================
  function lightboxOpen() {
    return !lightbox.classList.contains("hidden");
  }

  function showLb(idx) {
    lbIndex = (idx + TOTAL) % TOTAL;
    const m = MEMORIES[lbIndex];
    lbImg.src = m.image;
    lbDate.textContent = m.dateTag;
    lbTitle.textContent = m.title;
    lbDesc.textContent = m.description;
  }

  function openLightbox(idx) {
    if (currentScene === "coaches" && isPlaying) {
      elapsedBeforePause += performance.now() - slideStartTime;
    }
    showLb(idx);
    lightbox.classList.remove("hidden");
  }

  function closeLightbox() {
    lightbox.classList.add("hidden");
    if (currentScene === "coaches" && isPlaying) {
      slideStartTime = performance.now();
    }
  }

  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", () => showLb(lbIndex - 1));
  lbNext.addEventListener("click", () => showLb(lbIndex + 1));
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ==================== SAVE 2027 PNG WISH CARD ====================
  btnDownloadCard.addEventListener("click", () => {
    try {
      const c = document.createElement("canvas");
      c.width = 1080;
      c.height = 1350;
      const g = c.getContext("2d");

      // Night sky gradient
      const bg = g.createLinearGradient(0, 0, 0, c.height);
      bg.addColorStop(0, "#070c1f");
      bg.addColorStop(0.55, "#17254f");
      bg.addColorStop(1, "#3b224f");
      g.fillStyle = bg;
      g.fillRect(0, 0, c.width, c.height);

      // Soft golden halo
      const halo = g.createRadialGradient(540, 400, 40, 540, 400, 460);
      halo.addColorStop(0, "rgba(255,218,125,0.22)");
      halo.addColorStop(1, "rgba(255,218,125,0)");
      g.fillStyle = halo;
      g.fillRect(0, 0, c.width, c.height);

      // Snowflakes & stars
      for (let i = 0; i < 160; i++) {
        const x = Math.random() * c.width;
        const y = Math.random() * c.height;
        const r = Math.random() * 3.5 + 0.8;
        g.fillStyle = `rgba(255,255,255,${(Math.random() * 0.6 + 0.25).toFixed(2)})`;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }

      // Elegant border
      g.strokeStyle = "rgba(255,220,130,0.6)";
      g.lineWidth = 4;
      g.strokeRect(48, 48, c.width - 96, c.height - 96);
      g.strokeStyle = "rgba(255,220,130,0.24)";
      g.lineWidth = 1.5;
      g.strokeRect(64, 64, c.width - 128, c.height - 128);

      // Text
      g.textAlign = "center";
      g.fillStyle = "#cde8ff";
      g.font = "600 28px 'Segoe UI', Arial, sans-serif";
      g.fillText("❄  LAST TRAIN TO 2027  ❄", 540, 175);

      g.fillStyle = "#ffe599";
      g.font = "bold 170px Georgia, serif";
      g.fillText("2027", 540, 385);

      g.fillStyle = "#ffffff";
      g.font = "bold 62px Georgia, serif";
      g.fillText("Happy New Year", 540, 485);

      g.fillStyle = "#ffd98a";
      g.font = "italic 34px Georgia, serif";
      g.fillText("Mere Pyaare Parivaar Ko Hardik Shubhkamnayein", 540, 548);

      // Divider
      g.strokeStyle = "rgba(255,215,120,0.65)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(310, 610);
      g.lineTo(770, 610);
      g.stroke();

      // Poetic lines
      g.fillStyle = "#f4f1ea";
      g.font = "33px 'Segoe UI', Arial, sans-serif";
      const lines = [
        "From Khatu Shyam Baba's darshan on 1st Jan",
        "to my birthday on 30th, every trip, milestone,",
        "festival, and family smile made 2026 priceless.",
        "",
        "May 2027 fall as softly as winter snow —",
        "bringing Baba Shyam's blessings, good health,",
        "endless laughter & bright journeys to us all."
      ];
      lines.forEach((ln, i) => g.fillText(ln, 540, 695 + i * 54));

      g.fillStyle = "#ffe191";
      g.font = "italic 36px Georgia, serif";
      g.fillText("Jai Shree Shyam! ✦", 540, 1135);

      g.fillStyle = "#c8dbf8";
      g.font = "600 28px 'Segoe UI', Arial, sans-serif";
      g.fillText("With endless love, Gaurav", 540, 1215);

      const link = document.createElement("a");
      link.download = "Happy_New_Year_2027_Family_Wish.png";
      link.href = c.toDataURL("image/png");
      link.click();
      showToast("Saved Happy_New_Year_2027_Family_Wish.png!");
    } catch (err) {
      showToast("Could not generate card on this browser.");
    }
  });

  // ==================== CANVAS FX: STARS + SNOW + FIREWORKS ====================
  const canvas = document.getElementById("fx-canvas");
  const ctx = canvas.getContext("2d");
  let W = 0;
  let H = 0;

  const stars = [];
  const flakes = [];
  const rockets = [];
  const sparks = [];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  for (let i = 0; i < 110; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random() * 0.78,
      r: Math.random() * 1.8 + 0.4,
      a: Math.random() * Math.PI * 2,
      s: Math.random() * 0.02 + 0.008
    });
  }

  for (let i = 0; i < 200; i++) {
    flakes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 3.4 + 1.0,
      vy: Math.random() * 1.2 + 0.45,
      vx: Math.random() * 0.6 - 0.3,
      wobble: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.65 + 0.25
    });
  }

  function spawnFirework() {
    const colors = ["#ffe082", "#ff9ebb", "#90e0ef", "#c8a2ff", "#fff5cc", "#ffa96b"];
    const x = W * (0.12 + Math.random() * 0.76);
    const targetY = H * (0.14 + Math.random() * 0.34);
    rockets.push({
      x,
      y: H * 0.78,
      vy: -(Math.random() * 4 + 7.5),
      targetY,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  function launchFireworkBurst(count) {
    for (let i = 0; i < count; i++) {
      setTimeout(spawnFirework, i * 420);
    }
  }

  function explode(x, y, color) {
    const n = 42 + Math.floor(Math.random() * 24);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() * 0.2 - 0.1);
      const spd = Math.random() * 3.4 + 1.2;
      sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: Math.random() * 0.015 + 0.011,
        color
      });
    }
  }

  let fwTick = 0;
  function renderFX() {
    ctx.clearRect(0, 0, W, H);

    // 1. Twinkling Stars
    stars.forEach((st) => {
      st.a += st.s;
      const op = 0.28 + Math.sin(st.a) * 0.32;
      ctx.fillStyle = `rgba(255, 248, 224, ${Math.max(0.08, op)})`;
      ctx.beginPath();
      ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. Determine snow density for current scene
    let activeFlakes = 0;
    if (currentScene === "finale") {
      activeFlakes = extraSnow ? 200 : 125;
    } else if (currentScene === "ticket" || currentScene === "intro" || currentScene === "transition") {
      activeFlakes = 45;
    } else if (currentScene === "coaches" && MEMORIES[currentIndex]?.snow) {
      activeFlakes = 70;
    } else {
      activeFlakes = 22; // gentle dreamy floating dust/sparkles
    }

    for (let i = 0; i < activeFlakes; i++) {
      const f = flakes[i];
      const isSnowMode = currentScene === "finale" || (currentScene === "coaches" && MEMORIES[currentIndex]?.snow) || currentScene === "ticket" || currentScene === "intro" || currentScene === "transition";
      f.wobble += 0.02;
      const speedMult = extraSnow && currentScene === "finale" ? 1.5 : 1;
      f.y += f.vy * speedMult * (isSnowMode ? 1 : 0.45);
      f.x += f.vx + Math.sin(f.wobble) * (isSnowMode ? 0.55 : 0.22);

      if (f.y > H + 10) {
        f.y = -10;
        f.x = Math.random() * W;
      }
      if (f.x > W + 10) f.x = -10;
      if (f.x < -10) f.x = W + 10;

      if (isSnowMode) {
        // Crisp glowing snowflake
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Warm golden floating memory dust
        ctx.fillStyle = `rgba(255, 224, 150, ${f.alpha * 0.55})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Celebratory Fireworks on Finale
    if (currentScene === "finale") {
      fwTick++;
      if (fwTick > 85) {
        fwTick = 0;
        if (Math.random() > 0.25) spawnFirework();
      }
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy;
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (r.y <= r.targetY) {
        explode(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.045; // gravity
      s.vx *= 0.985;
      s.life -= s.decay;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(renderFX);
  }
  renderFX();

  // Preload first few photos immediately
  preloadAround(0);
})();
