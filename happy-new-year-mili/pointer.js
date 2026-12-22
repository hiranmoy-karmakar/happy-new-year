(() => {
  const pointer = document.getElementById("starlight-pointer");
  if (!pointer) return;

  let moveFrame = 0;
  let hideTimer = 0;
  let lastX = -100;
  let lastY = -100;
  let lastTrailTime = 0;
  let lastTrailX = -100;
  let lastTrailY = -100;
  let activeTrailCount = 0;
  let isInteractive = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const interactiveSelector = "a, button, input, textarea, select, summary, [role='button'], [onclick], #sky-canvas";
  const trailGlyphs = ["✧", "·", "✦", "•", "✧", "✴"];

  function updateInteractiveState(target) {
    const element = target instanceof Element ? target.closest(interactiveSelector) : null;
    const nextIsInteractive = Boolean(element);
    if (nextIsInteractive === isInteractive) return;
    isInteractive = nextIsInteractive;
    pointer.classList.toggle("is-interactive", isInteractive);
  }

  function spawnTrail(x, y) {
    if (reducedMotion || activeTrailCount >= 12) return;

    const now = performance.now();
    const dx = x - lastTrailX;
    const dy = y - lastTrailY;
    if (now - lastTrailTime < 58 || dx * dx + dy * dy < 100) return;

    lastTrailTime = now;
    lastTrailX = x;
    lastTrailY = y;

    const burstSize = isInteractive && Math.random() < 0.3 ? 2 : 1;
    for (let index = 0; index < burstSize && activeTrailCount < 12; index += 1) {
      const particle = document.createElement("span");
      const isRose = Math.random() < 0.38;
      particle.className = `starlight-trail-particle${isRose ? " is-rose" : ""}${Math.random() < 0.24 ? " is-bright" : ""}`;
      particle.textContent = trailGlyphs[Math.floor(Math.random() * trailGlyphs.length)];
      particle.style.left = `${x + (Math.random() - 0.5) * 14}px`;
      particle.style.top = `${y + (Math.random() - 0.5) * 14}px`;
      particle.style.fontSize = `${8 + Math.random() * (isRose ? 7 : 6)}px`;
      particle.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 28}px`);
      particle.style.setProperty("--drift-y", `${-8 - Math.random() * 24}px`);
      document.body.appendChild(particle);
      activeTrailCount += 1;

      window.setTimeout(() => {
        particle.remove();
        activeTrailCount = Math.max(0, activeTrailCount - 1);
      }, 760);
    }
  }

  function movePointer(event) {
    lastX = event.clientX;
    lastY = event.clientY;
    pointer.classList.add("is-visible");
    updateInteractiveState(event.target);
    spawnTrail(lastX, lastY);
    clearTimeout(hideTimer);

    if (event.pointerType === "touch") {
      pointer.classList.remove("is-mouse");
    } else {
      pointer.classList.add("is-mouse");
      document.body.classList.add("has-starlight-pointer");
    }

    if (moveFrame) return;
    moveFrame = requestAnimationFrame(() => {
      pointer.style.transform = `translate3d(${lastX}px, ${lastY}px, 0) translate(-50%, -50%)`;
      moveFrame = 0;
    });
  }

  function hideAfterTouch() {
    pointer.classList.remove("is-pressed");
    hideTimer = window.setTimeout(() => {
      isInteractive = false;
      pointer.classList.remove("is-visible", "is-interactive");
    }, 850);
  }

  window.addEventListener("pointermove", movePointer, { passive: true });
  window.addEventListener("pointerdown", (event) => {
    movePointer(event);
    pointer.classList.add("is-pressed");
  }, { passive: true });
  window.addEventListener("pointerup", (event) => {
    pointer.classList.remove("is-pressed");
    if (event.pointerType === "touch") hideAfterTouch();
  }, { passive: true });
  window.addEventListener("pointercancel", hideAfterTouch, { passive: true });
  window.addEventListener("pointerout", (event) => {
    if (event.relatedTarget) return;
    isInteractive = false;
    pointer.classList.remove("is-visible", "is-pressed", "is-interactive");
    document.body.classList.remove("has-starlight-pointer");
  }, { passive: true });
  window.addEventListener("blur", () => {
    isInteractive = false;
    pointer.classList.remove("is-visible", "is-pressed", "is-interactive");
    document.body.classList.remove("has-starlight-pointer");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      isInteractive = false;
      pointer.classList.remove("is-visible", "is-pressed", "is-interactive");
      document.body.classList.remove("has-starlight-pointer");
    }
  });
})();
