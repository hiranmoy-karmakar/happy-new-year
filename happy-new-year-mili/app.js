(() => {
  "use strict";

  const STORAGE_KEY = "mili_new_year_2027_config_v1";
  const WISHES_STORAGE_KEY = "mili_new_year_2027_lanterns_v1";
  const TARGET_DATE = new Date(2027, 0, 1, 0, 0, 0, 0);
  const CELEBRATION_HASH = "#celebration";

  function isHappyNewYearReached() {
    return Date.now() >= TARGET_DATE.getTime();
  }

  const DEFAULT_CONFIG = {
    recipientName: "Mili",
    subtitle: "May every midnight this year bring us closer, brighter, and happier together.",
    letter: [
      "As 2026 softly closes its final pages, my favorite chapter in every single day has been you. Your laugh turns ordinary evenings into memories I want to keep forever, and your warmth makes even the quietest moments feel like magic.",
      "For 2027, I wish you mornings filled with peace, adventures that make your eyes light up, and the quiet certainty that you are deeply cherished in every season ahead.",
      "No matter where the new year takes us, I cannot wait to watch the stars, chase new dreams, and welcome every midnight hand in hand with you."
    ].join("\n\n"),
    closingText: "Forever yours,",
    senderName: "Hiran"
  };

  const CONSTELLATION_WISHES = [
    {
      icon: "✦",
      title: "Endless Laughter",
      note: "For all the inside jokes, late-night talks, and smiles that light up every room you walk into."
    },
    {
      icon: "☾",
      title: "Peaceful Nights",
      note: "May 2027 bring calm evenings, gentle rest, and zero worries when you close your eyes."
    },
    {
      icon: "✧",
      title: "New Adventures",
      note: "Spontaneous trips, new places to explore, and golden-hour photos we will look back on for years."
    },
    {
      icon: "♥",
      title: "Unshakeable Love",
      note: "In every high and every quiet Tuesday, you will always have my whole heart cheering for you."
    },
    {
      icon: "❋",
      title: "Dreams Fulfilled",
      note: "Here is to every goal you have whispered to the universe finally blooming right on schedule."
    },
    {
      icon: "★",
      title: "More Midnight Moments",
      note: "Not just on New Year's Eve—may we keep celebrating the tiny everyday miracles together."
    }
  ];

  // --- DOM References ---
  const canvas = document.getElementById("sky-canvas");
  const ctx = canvas.getContext("2d");

  const introView = document.getElementById("intro-view");
  const celebrationView = document.getElementById("celebration-view");
  const controlDock = document.getElementById("control-dock");
  const btnOpenEnvelope = document.getElementById("btn-open-envelope");
  const btnFireworks = document.getElementById("btn-fireworks");
  const btnSound = document.getElementById("btn-sound");
  const btnCustomize = document.getElementById("btn-customize");

  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMins = document.getElementById("cd-mins");
  const cdSecs = document.getElementById("cd-secs");
  const countdownStatus = document.getElementById("countdown-status");
  const countdownCard = document.querySelector(".countdown-card");

  const heroSubtitle = document.getElementById("hero-subtitle");
  const letterBody = document.getElementById("letter-body");
  const wishesGrid = document.getElementById("wishes-grid");
  const lanternForm = document.getElementById("lantern-form");
  const lanternInput = document.getElementById("lantern-input");
  const savedWishesList = document.getElementById("saved-wishes-list");

  const customizeModal = document.getElementById("customize-modal");
  const btnCloseModal = document.getElementById("btn-close-modal");
  const customizeForm = document.getElementById("customize-form");
  const inputRecipient = document.getElementById("input-recipient");
  const inputSubtitle = document.getElementById("input-subtitle");
  const inputLetter = document.getElementById("input-letter");
  const inputClosing = document.getElementById("input-closing");
  const inputSender = document.getElementById("input-sender");
  const btnResetCustom = document.getElementById("btn-reset-custom");
  const btnCopyLink = document.getElementById("btn-copy-link");
  const toastEl = document.getElementById("toast");
  const previewRecipient = document.getElementById("preview-recipient");
  const previewSubtitle = document.getElementById("preview-subtitle");
  const previewSignature = document.getElementById("preview-signature");
  const countFields = {
    recipient: [inputRecipient, document.getElementById("recipient-count"), 32],
    subtitle: [inputSubtitle, document.getElementById("subtitle-count"), 140],
    letter: [inputLetter, document.getElementById("letter-count"), 1200],
    closing: [inputClosing, document.getElementById("closing-count"), 40],
    sender: [inputSender, document.getElementById("sender-count"), 40]
  };

  // --- State ---
  let config = loadConfig();
  let savedWishes = loadSavedWishes();
  let celebrationActive = false;
  let envelopeOpening = false;
  let midnightAutoOpened = false;
  let finaleTimer = null;
  let lanternTimer = null;
  let toastTimeout = null;

  // --- Toast Helper ---
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2800);
  }

  // --- Config Persistence (URL Hash + localStorage) ---
  function encodeConfigToHash(cfg) {
    const json = JSON.stringify(cfg);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return "#c=" + encodeURIComponent(btoa(binary));
  }

  function decodeConfigFromHash() {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith("#c=")) return null;
    try {
      const encoded = decodeURIComponent(hash.slice(3));
      const binary = atob(encoded);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      return { ...DEFAULT_CONFIG, ...parsed };
    } catch {
      return null;
    }
  }

  function loadConfig() {
    const fromHash = decodeConfigFromHash();
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_CONFIG };
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig(nextConfig) {
    config = { ...DEFAULT_CONFIG, ...nextConfig };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
    applyConfigToDOM();
  }

  function loadSavedWishes() {
    try {
      const raw = localStorage.getItem(WISHES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
    } catch {
      return [];
    }
  }

  function saveWishesList() {
    try {
      localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(savedWishes));
    } catch {
      // Ignore storage quota errors
    }
  }

  function applyConfigToDOM() {
    document.title = `Happy New Year 2027, ${config.recipientName} ✨`;

    document.querySelectorAll('[data-bind="recipientName"]').forEach((el) => {
      el.textContent = config.recipientName;
    });
    document.querySelectorAll('[data-bind="closingText"]').forEach((el) => {
      el.textContent = config.closingText;
    });
    document.querySelectorAll('[data-bind="senderName"]').forEach((el) => {
      el.textContent = config.senderName;
    });

    heroSubtitle.textContent = config.subtitle;

    // Render letter paragraphs safely using textContent
    letterBody.innerHTML = "";
    const paragraphs = config.letter
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    paragraphs.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      letterBody.appendChild(p);
    });
  }

  // --- Constellation Wish Cards ---
  function renderWishCards() {
    wishesGrid.innerHTML = "";
    CONSTELLATION_WISHES.forEach((wish, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wish-star-card";
      btn.setAttribute("aria-pressed", "false");
      btn.innerHTML = `
        <span class="wish-star-icon" aria-hidden="true">${wish.icon}</span>
        <span class="wish-star-title"></span>
        <span class="wish-star-note"></span>
        <span class="wish-star-tap">Tap to reveal ✨</span>
      `;
      btn.querySelector(".wish-star-title").textContent = wish.title;
      btn.querySelector(".wish-star-note").textContent = wish.note;

      btn.addEventListener("click", () => {
        const isLit = btn.classList.toggle("is-lit");
        btn.setAttribute("aria-pressed", String(isLit));
        if (isLit) {
          const rect = btn.getBoundingClientRect();
          createBurst(rect.left + rect.width / 2, rect.top + 30, 34);
          soundEngine.playChimeNote(index);
        }
      });

      wishesGrid.appendChild(btn);
    });
  }

  // --- Saved Wish Chips ---
  function renderSavedWishes() {
    savedWishesList.innerHTML = "";
    savedWishes.forEach((wishText) => {
      const chip = document.createElement("span");
      chip.className = "wish-chip";
      chip.textContent = `🏮 ${wishText}`;
      savedWishesList.appendChild(chip);
    });
  }


  // --- Countdown Logic ---
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateCountdown() {
    const now = new Date();
    const diffMs = TARGET_DATE.getTime() - now.getTime();

    if (isHappyNewYearReached()) {
      cdDays.textContent = "00";
      cdHours.textContent = "00";
      cdMins.textContent = "00";
      cdSecs.textContent = "00";
      countdownStatus.textContent = "✨ Happy New Year 2027! ✨";
      countdownCard.classList.add("is-midnight");
      countdownCard.classList.remove("is-final-hour");
      btnOpenEnvelope.disabled = false;
      btnOpenEnvelope.removeAttribute("aria-disabled");
      const envelopeText = btnOpenEnvelope.querySelector(".envelope-text");
      if (envelopeText) envelopeText.textContent = "Happy New Year! Open Your Letter";

      if (!midnightAutoOpened && !celebrationActive) {
        midnightAutoOpened = true;
        openCelebration();
      }
      return;
    }

    btnOpenEnvelope.disabled = true;
    btnOpenEnvelope.setAttribute("aria-disabled", "true");
    btnOpenEnvelope.title = "Available when the clock reaches midnight";
    const envelopeText = btnOpenEnvelope.querySelector(".envelope-text");
    if (envelopeText) envelopeText.textContent = "Opens at Midnight • 2027";

    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    cdDays.textContent = pad2(days);
    cdHours.textContent = pad2(hours);
    cdMins.textContent = pad2(mins);
    cdSecs.textContent = pad2(secs);
    countdownCard.classList.remove("is-midnight");
    if (diffMs <= 60 * 60 * 1000) {
      countdownStatus.textContent = "The final midnight hour is here";
      countdownCard.classList.add("is-final-hour");
    } else {
      countdownStatus.textContent = "Counting down to 2027";
      countdownCard.classList.remove("is-final-hour");
    }
  }

  // --- Web Audio Music Box Engine (Zero External Assets) ---
  class MidnightSoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.loopId = null;
      this.step = 0;
      this.unlocked = false;
      this.sfxEnabled = true;
      this.sfxBus = null;
      this.noiseBuffer = null;
      this.chimeOscillators = new Set();
      this.chimeMuted = false;
      // Gentle dreamy Cmaj9 / Fmaj7 music-box frequencies
      this.melody = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 698.46, 880.0, 1046.5, 880.0, 698.46];

      btnSound.setAttribute("aria-pressed", String(this.enabled));
      btnSound.querySelector(".icon-pill__label").textContent = this.enabled ? "Chimes: On" : "Chimes: Off";
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return this.ctx;
    }

    playTone(freq, duration = 1.4, volume = 0.045) {
      if (!celebrationActive || !this.enabled || this.chimeMuted) return;
      const audioCtx = this.ensureContext();
      if (!audioCtx) return;

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      this.chimeOscillators.add(osc);
      osc.onended = () => this.chimeOscillators.delete(osc);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    }

    playChimeNote(index) {
      if (!celebrationActive || !this.enabled) return;
      const freq = this.melody[index % this.melody.length];
      this.playTone(freq, 1.1, 0.055);
    }

    // Browsers block audio until the user interacts, so cracker sounds wait for unlock().
    unlock() {
      this.unlocked = true;
      this.ensureContext();
    }

    getNoiseBuffer(audioCtx) {
      if (!this.noiseBuffer) {
        const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      return this.noiseBuffer;
    }

    getSfxBus(audioCtx) {
      // A compressor stops many overlapping bursts from clipping.
      if (!this.sfxBus) {
        this.sfxBus = audioCtx.createDynamicsCompressor();
        this.sfxBus.connect(audioCtx.destination);
      }
      return this.sfxBus;
    }

    // Short band-passed noise, used for hiss, cracks and crackles.
    playNoise(delay, duration, volume, frequency) {
      const audioCtx = this.ensureContext();
      const now = audioCtx.currentTime + delay;
      const source = audioCtx.createBufferSource();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      source.buffer = this.getNoiseBuffer(audioCtx);
      filter.type = "bandpass";
      filter.frequency.value = frequency;
      filter.Q.value = 0.9;
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.getSfxBus(audioCtx));
      source.start(now, Math.random() * 0.3, duration + 0.05);
    }

    // Rising whistle while a rocket climbs.
    playLaunchSound() {
      if (!this.sfxEnabled || !this.unlocked) return;
      const audioCtx = this.ensureContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const whistle = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      whistle.type = "triangle";
      whistle.frequency.setValueAtTime(320, now);
      whistle.frequency.exponentialRampToValueAtTime(1100, now + 0.6);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      whistle.connect(gain);
      gain.connect(this.getSfxBus(audioCtx));
      whistle.start(now);
      whistle.stop(now + 0.7);
      this.playNoise(0, 0.6, 0.03, 2000);
    }

    // Deep thump and sharp crack, followed by a scatter of small crackles.
    playBurstSound() {
      if (!this.sfxEnabled || !this.unlocked) return;
      const audioCtx = this.ensureContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const thump = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      thump.type = "sine";
      thump.frequency.setValueAtTime(160, now);
      thump.frequency.exponentialRampToValueAtTime(45, now + 0.35);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

      thump.connect(gain);
      gain.connect(this.getSfxBus(audioCtx));
      thump.start(now);
      thump.stop(now + 0.45);

      this.playNoise(0, 0.12, 0.25, 2500);
      for (let i = 0; i < 6; i += 1) {
        this.playNoise(0.05 + Math.random() * 0.5, 0.03, 0.07, 3500 + Math.random() * 3000);
      }
    }

    start() {
      if (!celebrationActive || !this.enabled || this.loopId) return;
      this.chimeMuted = false;
      this.ensureContext();
      btnSound.setAttribute("aria-pressed", "true");
      btnSound.querySelector(".icon-pill__label").textContent = "Chimes: On";
      this.playTone(523.25, 1.2, 0.05);
      this.loopId = setInterval(() => {
        const note = this.melody[this.step % this.melody.length];
        this.playTone(note, 1.6, 0.035);
        this.step += 1;
      }, 720);
    }

    stop() {
      clearInterval(this.loopId);
      this.loopId = null;
      this.chimeMuted = true;
      this.chimeOscillators.forEach((osc) => {
        try {
          osc.stop();
        } catch (_) {
          // The oscillator may already have stopped.
        }
      });
      this.chimeOscillators.clear();
    }

    toggle() {
      this.enabled = !this.enabled;
      localStorage.setItem("mili_midnight_chimes_enabled", String(this.enabled));
      const label = btnSound.querySelector(".icon-pill__label");
      btnSound.setAttribute("aria-pressed", String(this.enabled));

      if (this.enabled) {
        label.textContent = "Chimes: On";
        this.start();
        showToast("Midnight chimes playing ♪");
      } else {
        label.textContent = "Chimes: Off";
        this.stop();
      }
    }
  }

  const soundEngine = new MidnightSoundEngine();
  document.addEventListener("pointerdown", () => soundEngine.unlock(), { once: true });

  // --- Interactive Canvas: Stars, Fireworks, Shooting Stars & Sky Lanterns ---
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const stars = [];
  const rockets = [];
  const particles = [];
  const shootingStars = [];
  const lanterns = [];

  const PALETTES = [
    ["#f6d38c", "#ffeab8", "#fff7e2"], // Champagne gold
    ["#f4a6b8", "#ffd0db", "#ff85a2"], // Rose blush
    ["#c6b8ff", "#e8e0ff", "#f6d38c"], // Celestial lavender & gold
    ["#9be7ff", "#dff7ff", "#ffe8b5"]  // Starlight cyan & gold
  ];

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initStars();
  }

  function initStars() {
    stars.length = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const density = width < 760 ? 11000 : 7500;
    const count = reduceMotion ? 40 : Math.min(180, Math.floor((width * height) / density));
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.6 + 0.4,
        alpha: Math.random() * 0.65 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.008
      });
    }
  }

  function createBurst(x, y, count = 64) {
    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const speed = Math.random() * 4.2 + 1.4;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: Math.random() * 0.015 + 0.011,
        radius: Math.random() * 2.2 + 1.1,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
  }

  function launchRocket(targetX, targetY, burstSize = 68) {
    soundEngine.playLaunchSound();
    const startX = width * (0.2 + Math.random() * 0.6);
    const startY = height + 10;
    const tx = targetX ?? width * (0.15 + Math.random() * 0.7);
    const ty = targetY ?? height * (0.14 + Math.random() * 0.36);

    const dx = tx - startX;
    const dy = ty - startY;
    const steps = 36 + Math.random() * 14;

    rockets.push({
      burstSize,
      x: startX,
      y: startY,
      vx: dx / steps,
      vy: dy / steps,
      targetY: ty,
      trail: [],
      color: PALETTES[Math.floor(Math.random() * PALETTES.length)][0]
    });
  }

  function spawnShootingStar() {
    shootingStars.push({
      x: Math.random() * width * 0.7,
      y: Math.random() * height * 0.35,
      vx: 9 + Math.random() * 5,
      vy: 3.5 + Math.random() * 2.5,
      length: 90 + Math.random() * 50,
      alpha: 0.95
    });
  }

  function spawnLantern(text) {
    lanterns.push({
      x: width * (0.18 + Math.random() * 0.64),
      y: height + 30,
      vy: -(0.7 + Math.random() * 0.45),
      swayPhase: Math.random() * Math.PI * 2,
      text: text || "Happy 2027, Mili"
    });
  }

  function triggerFireworksFinale(bursts = 7, burstSize = 68) {
    for (let i = 0; i < bursts; i += 1) {
      setTimeout(() => {
        launchRocket(
          width * (0.14 + Math.random() * 0.72),
          height * (0.14 + Math.random() * 0.38),
          burstSize
        );
      }, i * 240);
    }
  }

  function animateSky() {
    // Soft trail fade over deep midnight sky
    ctx.fillStyle = "rgba(6, 8, 20, 0.24)";
    ctx.fillRect(0, 0, width, height);

    // Draw twinkling stars
    for (const s of stars) {
      s.phase += s.speed;
      const alpha = s.alpha * (0.65 + 0.35 * Math.sin(s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 246, 224, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Occasional shooting star
    if (Math.random() < 0.004) {
      spawnShootingStar();
    }

    for (let i = shootingStars.length - 1; i >= 0; i -= 1) {
      const st = shootingStars[i];
      st.x += st.vx;
      st.y += st.vy;
      st.alpha -= 0.018;

      const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.length, st.y - st.length * 0.4);
      grad.addColorStop(0, `rgba(255, 236, 185, ${st.alpha})`);
      grad.addColorStop(1, "rgba(255, 236, 185, 0)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.length, st.y - st.length * 0.4);
      ctx.stroke();

      if (st.alpha <= 0) {
        shootingStars.splice(i, 1);
      }
    }

    // Update & draw floating sky lanterns
    for (let i = lanterns.length - 1; i >= 0; i -= 1) {
      const l = lanterns[i];
      l.swayPhase += 0.02;
      l.y += l.vy;
      l.x += Math.sin(l.swayPhase) * 0.45;

      // Outer warm glow
      const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 28);
      glow.addColorStop(0, "rgba(255, 220, 145, 0.72)");
      glow.addColorStop(1, "rgba(255, 160, 90, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 28, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      ctx.fillStyle = "rgba(255, 198, 118, 0.92)";
      ctx.beginPath();
      ctx.roundRect(l.x - 10, l.y - 14, 20, 26, 5);
      ctx.fill();

      // Wish label
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255, 240, 210, 0.88)";
      ctx.fillText(l.text, l.x, l.y + 28);

      if (l.y < -60) {
        lanterns.splice(i, 1);
      }
    }

    // Update & draw rockets
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 8) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;

      for (let t = 0; t < r.trail.length; t += 1) {
        const pt = r.trail[t];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 232, 181, ${(t + 1) / r.trail.length})`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = r.color;
      ctx.fill();

      if (r.y <= r.targetY) {
        createBurst(r.x, r.y, r.burstSize);
        soundEngine.playBurstSound();
        rockets.splice(i, 1);
      }
    }

    // Update & draw explosion particles
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.vx *= 0.975;
      p.vy = p.vy * 0.975 + 0.045;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(animateSky);
  }

  // --- Navigation & Interaction Events ---
  // Envelope opening sequence. The flap, letter rise and zoom are timed in styles.css
  // (see "Envelope opening sequence"); these values must match the CSS timings there.
  const LETTER_ZOOM_DELAY_MS = 1650; // tap -> letter finished rising out of the envelope
  const LETTER_ZOOM_MS = 800; // length of the paperZoom animation
  const envelopeCard = btnOpenEnvelope.querySelector(".envelope-card");
  const envelopeLetter = btnOpenEnvelope.querySelector(".envelope-letter");
  const revealVeil = document.getElementById("reveal-veil");

  // Scroll so the flap, the rising letter and the envelope all fit on screen (matters on phones).
  function centerEnvelopeInView() {
    const rect = envelopeCard.getBoundingClientRect();
    const delta = rect.top - (window.innerHeight / 2 - 8);
    if (Math.abs(delta) > 6) {
      window.scrollBy({ top: delta, behavior: "smooth" });
    }
  }

  // Measure where the letter is now and how far it must travel and grow to cover the screen.
  function startLetterZoom() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = envelopeLetter.getBoundingClientRect();

    let riseX = 0;
    let riseY = 0;
    try {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(envelopeLetter).transform);
      riseX = matrix.m41;
      riseY = matrix.m42;
    } catch {
      // Without the current offset the zoom still runs, just from the letter's resting spot.
    }

    const toCenterX = vw / 2 - (rect.left + rect.width / 2);
    const toCenterY = vh / 2 - (rect.top + rect.height / 2);
    const coverScale = Math.max(vw / envelopeLetter.offsetWidth, vh / envelopeLetter.offsetHeight) * 1.1;

    introView.style.setProperty("--zoom-x", `${riseX + toCenterX}px`);
    introView.style.setProperty("--zoom-y", `${riseY + toCenterY}px`);
    introView.style.setProperty("--zoom-scale", coverScale.toFixed(3));

    introView.classList.add("is-zooming");
    revealVeil.classList.add("is-covering");
    setTimeout(revealCelebration, LETTER_ZOOM_MS);
  }

  // Swap to the celebration page. The light veil is fully opaque by now, so the swap is hidden.
  function revealCelebration() {
    celebrationActive = true;
    if (!window.location.hash.startsWith("#c=")) {
      window.history.replaceState(null, "", CELEBRATION_HASH);
    }
    introView.classList.add("is-hidden");
    celebrationView.classList.remove("is-hidden");
    celebrationView.classList.add("is-entering");
    controlDock.classList.remove("is-hidden");
    btnSound.classList.remove("is-sound-hidden");
    btnCustomize.classList.remove("is-customize-hidden");
    window.scrollTo(0, 0);

    const savedChimePreference = localStorage.getItem("mili_midnight_chimes_enabled");
    soundEngine.enabled = savedChimePreference !== "false";
    if (savedChimePreference === null) {
      localStorage.setItem("mili_midnight_chimes_enabled", "true");
    }
    btnSound.setAttribute("aria-pressed", String(soundEngine.enabled));
    btnSound.querySelector(".icon-pill__label").textContent = soundEngine.enabled ? "Chimes: On" : "Chimes: Off";

    soundEngine.start();

    revealVeil.classList.remove("is-covering");
    revealVeil.classList.add("is-lifting");
    revealVeil.addEventListener(
      "animationend",
      () => revealVeil.classList.remove("is-lifting"),
      { once: true }
    );

    triggerFireworksFinale(6);

    clearInterval(finaleTimer);
    finaleTimer = setInterval(() => {
      if (celebrationActive && Math.random() < 0.75) {
        launchRocket();
      }
    }, 2800);

    clearInterval(lanternTimer);
    lanternTimer = setInterval(() => {
      if (celebrationActive) {
        spawnLantern("Happy 2027, Mili ♥");
      }
    }, 10000);
  }

  function openCelebration() {
    if (envelopeOpening) return;
    if (!isHappyNewYearReached()) {
      showToast("The letter opens when the clock reaches midnight! ✨");
      return;
    }
    envelopeOpening = true;
    soundEngine.stop();

    // Visitors who prefer reduced motion skip the choreography and go straight to the page.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      revealCelebration();
      return;
    }

    btnOpenEnvelope.blur();
    centerEnvelopeInView();
    introView.classList.add("is-opening");

    // Sparkles as the inside lights up (after the scroll has settled).
    setTimeout(() => {
      const rect = envelopeCard.getBoundingClientRect();
      createBurst(rect.left + rect.width / 2, rect.top + 24, 40);
    }, 450);

    setTimeout(startLetterZoom, LETTER_ZOOM_DELAY_MS);
  }

  btnOpenEnvelope.addEventListener("click", openCelebration);
  btnFireworks.addEventListener("click", () => {
    if (btnFireworks.disabled) return;
    btnFireworks.disabled = true;
    let count = 3;
    showToast("Midnight finale in 3…");
    const countDown = setInterval(() => {
      count -= 1;
      if (count > 0) {
        showToast(`Midnight finale in ${count}…`);
      } else {
        clearInterval(countDown);
        triggerFireworksFinale(24, 90);
        showToast(`Fireworks launched for ${config.recipientName}! 🎆`);
        setTimeout(() => { btnFireworks.disabled = false; }, 1800);
      }
    }, 700);
  });

  btnSound.addEventListener("click", () => {
    soundEngine.toggle();
  });

  canvas.addEventListener("click", (event) => {
    launchRocket(event.clientX, event.clientY);
  });

  lanternForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const wishText = lanternInput.value.trim();
    if (!wishText) return;

    spawnLantern(wishText);
    savedWishes = [wishText, ...savedWishes].slice(0, 8);
    saveWishesList();
    renderSavedWishes();
    lanternInput.value = "";
    soundEngine.playChimeNote(3);
    showToast("Your wish lantern is rising into the sky 🏮");
  });

  // --- Personalize Modal ---
  function updatePersonalPreview() {
    previewRecipient.textContent = inputRecipient.value.trim() || DEFAULT_CONFIG.recipientName;
    previewSubtitle.textContent = inputSubtitle.value.trim() || DEFAULT_CONFIG.subtitle;
    const closing = inputClosing.value.trim() || DEFAULT_CONFIG.closingText;
    const sender = inputSender.value.trim() || DEFAULT_CONFIG.senderName;
    previewSignature.textContent = `${closing} ${sender}`;

    Object.values(countFields).forEach(([input, counter, max]) => {
      if (input && counter) counter.textContent = `${input.value.length}/${max}`;
    });
  }

  let modalLastFocus = null;

  function openModal() {
    modalLastFocus = document.activeElement;
    inputRecipient.value = config.recipientName;
    inputSubtitle.value = config.subtitle;
    inputLetter.value = config.letter;
    inputClosing.value = config.closingText;
    inputSender.value = config.senderName;
    updatePersonalPreview();
    customizeModal.classList.remove("is-hidden");
    inputRecipient.focus();
  }

  function closeModal() {
    customizeModal.classList.add("is-hidden");
    if (modalLastFocus) {
      modalLastFocus.focus();
      modalLastFocus = null;
    }
  }

  // --- Hidden Gallery (password gate, then secret photo strip) ---
  const btnHiddenGallery = document.getElementById("btn-hidden-gallery");
  const hiddenGateModal = document.getElementById("hidden-gate-modal");
  const hiddenGateForm = document.getElementById("hidden-gate-form");
  const hiddenPasswordInput = document.getElementById("input-hidden-password");
  const hiddenGateError = document.getElementById("hidden-gate-error");
  const hiddenGalleryModal = document.getElementById("hidden-gallery-modal");
  const hiddenGallerySong = document.getElementById("hidden-gallery-song");
  const HIDDEN_PASSWORD = "i love you";

  function playGallerySong(audio, otherAudio) {
    soundEngine.stop();
    if (otherAudio && !otherAudio.paused) {
      otherAudio.pause();
    }
    if (!audio) return;
    if (audio.readyState > 0) {
      audio.currentTime = 0;
    }
    const playPromise = audio.play();
    if (playPromise) {
      playPromise.catch(() => {
        // Retry once after loading if metadata wasn't ready yet
        audio.load();
        audio.play().catch(() => {});
      });
    }
  }

  function playHiddenGallerySong() {
    playGallerySong(hiddenGallerySong, youAndMeSong);
  }

  function stopHiddenGallerySong() {
    if (!hiddenGallerySong) return;
    hiddenGallerySong.pause();
    if (hiddenGallerySong.readyState > 0) hiddenGallerySong.currentTime = 0;
    soundEngine.start();
  }

  function openHiddenGate() {
    hiddenGateForm.reset();
    hiddenGateError.textContent = "";
    hiddenGateModal.classList.remove("is-hidden");
    hiddenPasswordInput.focus();
  }

  function closeHiddenGate() {
    hiddenGateModal.classList.add("is-hidden");
  }

  function closeHiddenGallery() {
    hiddenGalleryModal.classList.add("is-hidden");
    stopHiddenGallerySong();
  }

  btnHiddenGallery.addEventListener("click", openHiddenGate);

  hiddenGateForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (hiddenPasswordInput.value.trim().toLowerCase() === HIDDEN_PASSWORD) {
      closeHiddenGate();
      hiddenGalleryModal.classList.remove("is-hidden");
      playHiddenGallerySong();
    } else {
      hiddenGateError.textContent = "Not quite, try again my love 💔";
      hiddenPasswordInput.select();
    }
  });

  document.getElementById("btn-close-hidden-gate").addEventListener("click", closeHiddenGate);
  document.getElementById("btn-close-hidden-gallery").addEventListener("click", closeHiddenGallery);
//
  // --- You & Me Gallery (personal photo collection) ---
  const btnYouAndMe = document.getElementById("btn-you-and-me");
  const youAndMeGateModal = document.getElementById("you-and-me-gate-modal");
  const youAndMeGateForm = document.getElementById("you-and-me-gate-form");
  const youAndMePasswordInput = document.getElementById("input-you-and-me-password");
  const youAndMeGateError = document.getElementById("you-and-me-gate-error");
  const youAndMeModal = document.getElementById("you-and-me-modal");
  const youAndMeTrack = document.getElementById("you-and-me-track");
  const youAndMeSong = document.getElementById("you-and-me-song");
  const YOU_AND_ME_PASSWORD = "kuchupu";

  const PERSONAL_PHOTOS = [
    "0930f3f1-5829-4924-87be-4efbbe111f53.JPG",
    "0b5ebe1c-bb1d-4932-aeef-287ced8ad39b.JPG",
    "1812d504-081e-466e-902e-0a4f17c773cc.JPG",
    "2a230174-1ba6-4124-a564-858e6682e19a.JPG",
    "2ef98db2-f815-478e-bb36-9a13b4a23482.JPG",
    "35d1b5d5-8cbf-4082-896f-bd367ff0d9d3.JPG",
    "37adbabf-a8e2-45d1-a5ff-2a11d439fe7a.JPG",
    "49bdacb9-b315-4b17-95f8-ec16996e935c.JPG",
    "4a9efe41-0a88-4762-954c-bd2844668414.JPG",
    "7d5bb2fc-7780-4dfd-9e2d-e467e72652ae.JPG",
    "86edafea-1950-42d6-b3d4-95dc1dad9024.JPG",
    "a941506c-2871-417a-9c2b-bf38e3520572.JPG",
    "ad59b195-5f0e-490a-a064-d6aac1f032d2.JPG",
    "b072f80a-decf-4c0c-b2d2-e2f84578f875.JPG",
    "b8618652-81ac-4430-acda-6256573288f6.JPG",
    "ccfa663e-eac7-4abe-825e-372ef23714ad.JPG",
    "e1e62ded-9378-49fa-860f-39e108b176c2.JPG",
    "e53101d7-aa4e-4bc7-b09d-826f8041275d.JPG",
    "e794e3d6-1480-49ca-a70f-1540ff8be40c.JPG"
  ];

  function renderYouAndMeGallery() {
    youAndMeTrack.innerHTML = "";
    const appendPass = (isDuplicate) => {
      PERSONAL_PHOTOS.forEach((filename, index) => {
        const article = document.createElement("article");
        article.className = "memory-card";
        if (isDuplicate) article.setAttribute("aria-hidden", "true");
        const img = document.createElement("img");
        img.src = `assets/personal/${filename}`;
        img.alt = isDuplicate ? "" : `You and Me memory ${index + 1}`;
        img.loading = "lazy";
        img.decoding = "async";
        article.appendChild(img);
        youAndMeTrack.appendChild(article);
      });
    };
    appendPass(false);
    appendPass(true);
  }

  function playYouAndMeSong() {
    playGallerySong(youAndMeSong, hiddenGallerySong);
  }

  function stopYouAndMeSong() {
    if (!youAndMeSong) return;
    youAndMeSong.pause();
    if (youAndMeSong.readyState > 0) youAndMeSong.currentTime = 0;
    soundEngine.start();
  }

  function openYouAndMeGate() {
    youAndMeGateForm.reset();
    youAndMeGateError.textContent = "";
    youAndMeGateModal.classList.remove("is-hidden");
    youAndMePasswordInput.focus();
  }

  function closeYouAndMeGate() {
    youAndMeGateModal.classList.add("is-hidden");
  }

  function closeYouAndMeGallery() {
    youAndMeModal.classList.add("is-hidden");
    stopYouAndMeSong();
  }

  btnYouAndMe.addEventListener("click", openYouAndMeGate);

  youAndMeGateForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (youAndMePasswordInput.value.trim().toLowerCase() === YOU_AND_ME_PASSWORD) {
      closeYouAndMeGate();
      youAndMeModal.classList.remove("is-hidden");
      playYouAndMeSong();
    } else {
      youAndMeGateError.textContent = "That's not my nickname, try once more 💔";
      youAndMePasswordInput.select();
    }
  });

  document.getElementById("btn-close-you-and-me-gate").addEventListener("click", closeYouAndMeGate);
  document.getElementById("btn-close-you-and-me").addEventListener("click", closeYouAndMeGallery);

  renderYouAndMeGallery();

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeHiddenGate();
    closeHiddenGallery();
    closeYouAndMeGate();
    closeYouAndMeGallery();
  });

  // --- Card Marquee: slow auto-drift right to left, drag with finger/mouse either way ---
  const MARQUEE_LOOP_MS = 22000; // time for one full loop of the card set
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll(".card-marquee").forEach((marquee) => {
    const track = marquee.querySelector(".card-marquee-track");
    let position = 0; // px scrolled, kept within [0, half of track)
    let dragging = false;
    let dragStartX = 0;
    let dragStartPosition = 0;
    let lastTime = performance.now();

    function halfWidth() {
      return track.scrollWidth / 2;
    }

    function render() {
      const half = halfWidth();
      if (half > 0) {
        position = ((position % half) + half) % half;
        track.style.transform = `translate3d(${-position}px, 0, 0)`;
      }
    }

    function frame(now) {
      const dt = now - lastTime;
      lastTime = now;
      const half = halfWidth();
      const loopDuration = marquee.id === "you-and-me-carousel" ? 70000 : MARQUEE_LOOP_MS;
      if (!dragging && !prefersReducedMotion && half > 0) {
        position += (half / loopDuration) * dt;
        render();
      }
      requestAnimationFrame(frame);
    }

    marquee.addEventListener("pointerdown", (event) => {
      dragging = true;
      dragStartX = event.clientX;
      dragStartPosition = position;
      marquee.setPointerCapture(event.pointerId);
      marquee.classList.add("is-dragging");
    });

    marquee.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      // Dragging right moves the cards right (shows earlier cards); dragging left moves forward.
      position = dragStartPosition - (event.clientX - dragStartX);
      render();
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      lastTime = performance.now();
      marquee.classList.remove("is-dragging");
    }

    marquee.addEventListener("pointerup", endDrag);
    marquee.addEventListener("pointercancel", endDrag);

    requestAnimationFrame(frame);
  });

  btnCustomize.addEventListener("click", openModal);
  btnCloseModal.addEventListener("click", closeModal);
  customizeModal.addEventListener("click", (event) => {
    if (event.target === customizeModal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !customizeModal.classList.contains("is-hidden")) {
      closeModal();
    }
  });

  customizeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveConfig({
      recipientName: inputRecipient.value.trim() || DEFAULT_CONFIG.recipientName,
      subtitle: inputSubtitle.value.trim() || DEFAULT_CONFIG.subtitle,
      letter: inputLetter.value.trim() || DEFAULT_CONFIG.letter,
      closingText: inputClosing.value.trim() || DEFAULT_CONFIG.closingText,
      senderName: inputSender.value.trim() || DEFAULT_CONFIG.senderName
    });
    closeModal();
    showToast("Saved Mili's personalized New Year card ✨");
  });

  btnResetCustom.addEventListener("click", () => {
    saveConfig(DEFAULT_CONFIG);
    inputRecipient.value = config.recipientName;
    inputSubtitle.value = config.subtitle;
    inputLetter.value = config.letter;
    inputClosing.value = config.closingText;
    inputSender.value = config.senderName;
    updatePersonalPreview();
    showToast("Reset to default message");
  });

  btnCopyLink.addEventListener("click", async () => {
    const draft = {
      recipientName: inputRecipient.value.trim() || DEFAULT_CONFIG.recipientName,
      subtitle: inputSubtitle.value.trim() || DEFAULT_CONFIG.subtitle,
      letter: inputLetter.value.trim() || DEFAULT_CONFIG.letter,
      closingText: inputClosing.value.trim() || DEFAULT_CONFIG.closingText,
      senderName: inputSender.value.trim() || DEFAULT_CONFIG.senderName
    };
    saveConfig(draft);
    const shareUrl = `${window.location.origin}${window.location.pathname}${encodeConfigToHash(config)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Shareable link copied to clipboard! 🔗");
    } catch {
      window.location.hash = encodeConfigToHash(config);
      showToast("Updated URL bar with shareable link!");
    }
  });

  // --- Initialization ---
  soundEngine.stop();
  btnSound.classList.add("is-sound-hidden");
  btnCustomize.classList.add("is-customize-hidden");
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  applyConfigToDOM();
  renderWishCards();
  renderSavedWishes();
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // Launch gentle welcoming fireworks on initial load
  setTimeout(() => launchRocket(), 500);
  setTimeout(() => launchRocket(), 1100);

  // Midnight minute: continuous crackers from 00:00:00 to 00:01:00 every day (device local time)
  setInterval(() => {
    const now = new Date();
    if (now.getHours() === 0 && now.getMinutes() === 0) {
      launchRocket();
    }
  }, 500);
  requestAnimationFrame(animateSky);

  const experienceNavButtons = Array.from(document.querySelectorAll("[data-scroll-target]"));
  const observedSections = experienceNavButtons
    .map((button) => document.getElementById(button.dataset.scrollTarget))
    .filter(Boolean);

  function updateActiveNavSection() {
    const markerY = 180;
    let activeSection = null;

    observedSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= markerY && rect.bottom >= markerY) activeSection = section;
    });

    experienceNavButtons.forEach((button) => {
      button.classList.toggle("is-active", Boolean(activeSection) && button.dataset.scrollTarget === activeSection.id);
    });
  }

  document.querySelectorAll("[data-scroll-target]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.scrollTarget);
      if (!target) return;

      experienceNavButtons.forEach((navButton) => navButton.classList.remove("is-active"));
      button.classList.add("is-active");
      target.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
    });
  });

  window.addEventListener("scroll", updateActiveNavSection, { passive: true });
  window.addEventListener("resize", updateActiveNavSection);
  updateActiveNavSection();

  Object.values(countFields).forEach(([input]) => {
    if (input) input.addEventListener("input", updatePersonalPreview);
  });
})();
