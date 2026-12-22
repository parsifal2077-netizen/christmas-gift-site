(function () {
  "use strict";

  const CFG = window.CHRISTMAS_QUIZ_CONFIG;
  if (!CFG || !Array.isArray(CFG.questions) || CFG.questions.length === 0) {
    console.error("CHRISTMAS_QUIZ_CONFIG 未正确加载或题库为空。");
    return;
  }

  // ==========================================================================
  // Gentle Procedural Web Audio (Zero External Audio Files)
  // ==========================================================================
  const Sound = (() => {
    let ctx = null;
    let muted = false;

    function ensure() {
      if (muted) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, duration, delay, gainPeak, type) {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.08, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isMuted: () => muted,
      toggleMute() {
        muted = !muted;
        if (!muted) this.click();
        return muted;
      },
      click() {
        tone(680, 0.08, 0, 0.045, "triangle");
      },
      unseal() {
        // Warm wax-pop + celesta triad
        tone(220, 0.09, 0, 0.06, "triangle");
        tone(523.25, 0.55, 0.06, 0.075, "sine");
        tone(659.25, 0.6, 0.15, 0.07, "sine");
        tone(783.99, 0.72, 0.24, 0.065, "sine");
        tone(1046.5, 0.9, 0.34, 0.055, "sine");
      },
      pass() {
        const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        notes.forEach((n, i) => tone(n, 0.75, i * 0.09, 0.07, "sine"));
      },
      fail() {
        // Playful cheeky descending motif
        tone(440, 0.26, 0, 0.065, "triangle");
        tone(392, 0.28, 0.16, 0.065, "triangle");
        tone(329.63, 0.42, 0.34, 0.07, "triangle");
      }
    };
  })();

  // ==========================================================================
  // Ambient Winter Snow & Golden Ember Canvas (Pauses while 3D scene is open)
  // ==========================================================================
  const SnowStage = (() => {
    const canvas = document.getElementById("snowCanvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = null;
    let running = false;
    let width = 0;
    let height = 0;
    let particles = [];

    function seed() {
      const count = Math.min(82, Math.max(36, Math.round((width * height) / 18000)));
      particles = Array.from({ length: count }, (_, i) => {
        const isGold = i % 5 === 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: isGold ? 1.2 + Math.random() * 2.1 : 0.8 + Math.random() * 2.0,
          vy: isGold ? 6 + Math.random() * 10 : 12 + Math.random() * 24,
          vx: (Math.random() - 0.5) * 10,
          phase: Math.random() * Math.PI * 2,
          alpha: isGold ? 0.22 + Math.random() * 0.32 : 0.18 + Math.random() * 0.4,
          gold: isGold
        };
      });
    }

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) seed();
      if (reduced) drawFrame(0);
    }

    let lastTime = 0;
    function drawFrame(dt) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (dt > 0) {
          p.phase += dt * 0.9;
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(p.phase) * 9) * dt;
          if (p.y > height + 10) {
            p.y = -10;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(240, 206, 138, ${p.alpha.toFixed(3)})`
          : `rgba(247, 243, 235, ${p.alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    function loop(ts) {
      if (!running) return;
      const dt = lastTime ? Math.min(0.05, (ts - lastTime) / 1000) : 0.016;
      lastTime = ts;
      drawFrame(dt);
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", () => setTimeout(resize, 160));
    resize();

    return {
      start() {
        if (!ctx || running) return;
        if (reduced) {
          drawFrame(0);
          return;
        }
        running = true;
        lastTime = 0;
        rafId = requestAnimationFrame(loop);
      },
      stop() {
        running = false;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  })();

  // ==========================================================================
  // DOM References
  // ==========================================================================
  const el = {
    soundToggle: document.getElementById("soundToggle"),
    stageCover: document.getElementById("stageCover"),
    stageQuiz: document.getElementById("stageQuiz"),
    stageVerdict: document.getElementById("stageVerdict"),
    invitationCard: document.getElementById("invitationCard"),
    coverEyebrow: document.getElementById("coverEyebrow"),
    coverTitle: document.getElementById("coverTitle"),
    coverSubtitle: document.getElementById("coverSubtitle"),
    waxSealBtn: document.getElementById("waxSealBtn"),
    waxSealHint: document.getElementById("waxSealHint"),
    coverFooter: document.getElementById("coverFooter"),
    quizEyebrow: document.getElementById("quizEyebrow"),
    attemptBadge: document.getElementById("attemptBadge"),
    quizCounter: document.getElementById("quizCounter"),
    progressFill: document.getElementById("progressFill"),
    questionStage: document.getElementById("questionStage"),
    questionTypeChip: document.getElementById("questionTypeChip"),
    questionPrompt: document.getElementById("questionPrompt"),
    questionNote: document.getElementById("questionNote"),
    answerContainer: document.getElementById("answerContainer"),
    hintSection: document.getElementById("hintSection"),
    hintToggleBtn: document.getElementById("hintToggleBtn"),
    hintBox: document.getElementById("hintBox"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    verdictCard: document.getElementById("verdictCard"),
    verdictCrest: document.getElementById("verdictCrest"),
    verdictBadge: document.getElementById("verdictBadge"),
    verdictScore: document.getElementById("verdictScore"),
    verdictTitle: document.getElementById("verdictTitle"),
    verdictMessage: document.getElementById("verdictMessage"),
    verdictPasscodeBox: document.getElementById("verdictPasscodeBox"),
    verdictPasscodeLabel: document.getElementById("verdictPasscodeLabel"),
    verdictPasscodeValue: document.getElementById("verdictPasscodeValue"),
    verdictPasscodeTip: document.getElementById("verdictPasscodeTip"),
    copyPasscodeBtn: document.getElementById("copyPasscodeBtn"),
    verdictActionBtn: document.getElementById("verdictActionBtn"),
    sceneStage: document.getElementById("sceneStage"),
    sceneCurtain: document.getElementById("sceneCurtain"),
    curtainText: document.getElementById("curtainText"),
    curtainSubtext: document.getElementById("curtainSubtext"),
    curtainRetryBtn: document.getElementById("curtainRetryBtn")
  };

  // ==========================================================================
  // iOS Safari / iPhone 16 Pro VisualViewport & Safe-Area Bridge
  // ==========================================================================
  const ViewportBridge = (() => {
    const probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;" +
      "padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px);" +
      "padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px);";
    document.body.appendChild(probe);

    function getSafeInsets() {
      const cs = window.getComputedStyle(probe);
      return {
        top: Math.max(0, Math.round(parseFloat(cs.paddingTop) || 0)),
        right: Math.max(0, Math.round(parseFloat(cs.paddingRight) || 0)),
        bottom: Math.max(0, Math.round(parseFloat(cs.paddingBottom) || 0)),
        left: Math.max(0, Math.round(parseFloat(cs.paddingLeft) || 0))
      };
    }

    function isEditableFocused() {
      const active = document.activeElement;
      if (!active) return false;
      const tag = active.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || active.isContentEditable;
    }

    function pushSafeInsetsToFrame(frame) {
      if (!frame) return;
      const insets = getSafeInsets();
      try {
        const doc = frame.contentDocument;
        if (doc && doc.documentElement) {
          doc.documentElement.style.setProperty("--parent-safe-top", `${insets.top}px`);
          doc.documentElement.style.setProperty("--parent-safe-right", `${insets.right}px`);
          doc.documentElement.style.setProperty("--parent-safe-bottom", `${insets.bottom}px`);
          doc.documentElement.style.setProperty("--parent-safe-left", `${insets.left}px`);
        }
      } catch (_) {}
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: "PARENT_SAFE_AREA", insets }, "*");
        }
      } catch (_) {}
    }

    function syncViewport() {
      const vv = window.visualViewport;
      const height = vv ? Math.round(vv.height) : window.innerHeight;
      const offsetTop = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
      document.documentElement.style.setProperty("--vvh", `${height}px`);
      document.documentElement.style.setProperty("--vv-offset-top", `${offsetTop}px`);

      const kbOpen = Boolean(vv && window.innerHeight - vv.height > 120 && isEditableFocused());
      document.body.classList.toggle("keyboard-open", kbOpen);

      const frame = el.sceneStage ? el.sceneStage.querySelector("iframe") : null;
      if (frame) pushSafeInsetsToFrame(frame);
    }

    function scheduleSyncBurst() {
      syncViewport();
      setTimeout(syncViewport, 140);
      setTimeout(syncViewport, 360);
    }

    window.addEventListener("resize", syncViewport);
    window.addEventListener("orientationchange", scheduleSyncBurst);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncViewport);
      window.visualViewport.addEventListener("scroll", syncViewport);
    }

    // Prevent iOS Safari / WeChat outer rubber-band bounce while preserving inner card scroll
    document.addEventListener("touchmove", (e) => {
      if (state.stage === "scene") return;
      const scrollable = e.target && e.target.closest
        ? e.target.closest(".quiz-body, .verdict-card, .invitation-card")
        : null;
      if (!scrollable || scrollable.scrollHeight <= scrollable.clientHeight + 1) {
        e.preventDefault();
      }
    }, { passive: false });

    syncViewport();
    return { getSafeInsets, pushSafeInsetsToFrame, syncViewport, scheduleSyncBurst };
  })();

  // ==========================================================================
  // Quiz State
  // ==========================================================================
  const totalQuestions = CFG.questions.length;
  const passScore = Math.max(1, Math.min(totalQuestions, Number(CFG.passScore) || totalQuestions));
  const LETTER_LABELS = ["A", "B", "C", "D", "E", "F"];

  const state = {
    stage: "cover", // "cover" | "quiz" | "verdict" | "scene"
    attempt: 1,
    currentIndex: 0,
    answers: new Array(totalQuestions).fill(null),
    lastPassed: false,
    isTransitioning: false
  };

  // ==========================================================================
  // Helpers
  // ==========================================================================
  function normalizeText(raw) {
    return String(raw || "")
      .trim()
      .replace(/[\s\u3000]+/g, "")
      .toLowerCase();
  }

  function isQuestionAnswered(idx) {
    const q = CFG.questions[idx];
    const val = state.answers[idx];
    if (q.type === "text") {
      return typeof val === "string" && val.trim().length > 0;
    }
    return typeof val === "number" && val >= 0;
  }

  function isQuestionCorrect(idx) {
    const q = CFG.questions[idx];
    const val = state.answers[idx];
    if (q.type === "text") {
      const norm = normalizeText(val);
      if (!norm) return false;
      const accepted = Array.isArray(q.answers) ? q.answers : [q.answer];
      return accepted.some((a) => normalizeText(a) === norm);
    }
    if (Array.isArray(q.answer)) {
      return q.answer.includes(val);
    }
    return val === q.answer;
  }

  function formatTemplate(str, vars) {
    return String(str || "").replace(/\{(\w+)\}/g, (_, k) =>
      Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : ""
    );
  }

  function setActivePanel(targetName) {
    const panels = {
      cover: el.stageCover,
      quiz: el.stageQuiz,
      verdict: el.stageVerdict
    };
    Object.keys(panels).forEach((key) => {
      const node = panels[key];
      if (!node) return;
      if (key === targetName) {
        node.classList.remove("leaving");
        node.classList.add("active");
        node.setAttribute("aria-hidden", "false");
      } else {
        if (node.classList.contains("active")) {
          node.classList.add("leaving");
        }
        node.classList.remove("active");
        node.setAttribute("aria-hidden", "true");
      }
    });
    state.stage = targetName;
  }

  // ==========================================================================
  // Populate Static Cover Copy
  // ==========================================================================
  function initCover() {
    if (CFG.pageTitle) document.title = CFG.pageTitle;
    const cover = CFG.cover || {};
    el.coverEyebrow.textContent = cover.eyebrow || "CHRISTMAS EVE";
    el.coverTitle.textContent = cover.title || "冬夜来信";
    el.coverSubtitle.textContent = cover.subtitle || "";
    el.waxSealHint.textContent = cover.sealHint || "轻点蜡封 · 启封来信";
    el.coverFooter.textContent = cover.footerNote || "";
    const ui = CFG.quizUi || {};
    el.quizEyebrow.textContent = ui.headerEyebrow || "平安夜默契考验";
    el.prevBtn.textContent = ui.prevButtonLabel || "上一题";
  }

  // ==========================================================================
  // Render Current Question
  // ==========================================================================
  function updateFooterButtons() {
    const ui = CFG.quizUi || {};
    const isFirst = state.currentIndex === 0;
    const isLast = state.currentIndex === totalQuestions - 1;
    el.prevBtn.style.visibility = isFirst ? "hidden" : "visible";
    el.prevBtn.disabled = isFirst;
    el.nextBtn.textContent = isLast
      ? (ui.submitButtonLabel || "递交答卷")
      : (ui.nextButtonLabel || "下一题");
    el.nextBtn.disabled = !isQuestionAnswered(state.currentIndex);
  }

  function renderQuestion(animateSwitch) {
    const q = CFG.questions[state.currentIndex];
    const ui = CFG.quizUi || {};

    const paint = () => {
      el.quizCounter.textContent = `第 ${state.currentIndex + 1} / ${totalQuestions} 题`;
      const ratio = (state.currentIndex + 1) / totalQuestions;
      el.progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;

      if (state.attempt >= 2) {
        el.attemptBadge.textContent = `第 ${state.attempt} 次挑战`;
        el.attemptBadge.hidden = false;
      } else {
        el.attemptBadge.hidden = true;
      }

      el.questionTypeChip.textContent = q.type === "text" ? "✦ 填空题" : "✦ 单选题";
      el.questionPrompt.textContent = q.prompt || "";
      el.questionNote.textContent = q.note || "";

      // Render answer controls
      el.answerContainer.innerHTML = "";
      if (q.type === "text") {
        const wrap = document.createElement("div");
        wrap.className = "text-answer-wrap";

        const input = document.createElement("input");
        input.type = "text";
        input.className = "text-answer-input";
        input.autocomplete = "off";
        input.autocapitalize = "none";
        input.spellcheck = false;
        input.enterKeyHint = state.currentIndex === totalQuestions - 1 ? "done" : "next";
        input.placeholder = q.placeholder || "输入你的答案……";
        input.value = typeof state.answers[state.currentIndex] === "string"
          ? state.answers[state.currentIndex]
          : "";

        input.addEventListener("input", () => {
          state.answers[state.currentIndex] = input.value;
          updateFooterButtons();
        });

        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && isQuestionAnswered(state.currentIndex)) {
            e.preventDefault();
            input.blur();
            goNextOrSubmit();
          }
        });

        input.addEventListener("focus", () => {
          ViewportBridge.scheduleSyncBurst();
          setTimeout(() => {
            try {
              input.scrollIntoView({ block: "center", behavior: "smooth" });
            } catch (_) {}
          }, 220);
        });

        input.addEventListener("blur", () => {
          setTimeout(() => {
            if (!document.activeElement || !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
              window.scrollTo(0, 0);
            }
            ViewportBridge.syncViewport();
          }, 120);
        });

        wrap.appendChild(input);
        el.answerContainer.appendChild(wrap);
      } else {
        const list = document.createElement("div");
        list.className = "options-list";
        list.setAttribute("role", "radiogroup");
        list.setAttribute("aria-label", q.prompt || "选项");

        (q.options || []).forEach((optText, optIdx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "option-btn";
          btn.setAttribute("role", "radio");
          const isSelected = state.answers[state.currentIndex] === optIdx;
          if (isSelected) btn.classList.add("selected");
          btn.setAttribute("aria-checked", isSelected ? "true" : "false");

          const idxSpan = document.createElement("span");
          idxSpan.className = "option-index";
          idxSpan.textContent = LETTER_LABELS[optIdx] || String(optIdx + 1);

          const textSpan = document.createElement("span");
          textSpan.className = "option-text";
          textSpan.textContent = optText;

          const checkSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          checkSvg.setAttribute("viewBox", "0 0 24 24");
          checkSvg.setAttribute("class", "option-check");
          checkSvg.setAttribute("aria-hidden", "true");
          checkSvg.innerHTML =
            '<polyline points="20 6 9 17 4 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';

          btn.append(idxSpan, textSpan, checkSvg);
          btn.addEventListener("click", () => {
            Sound.click();
            state.answers[state.currentIndex] = optIdx;
            list.querySelectorAll(".option-btn").forEach((other, j) => {
              const active = j === optIdx;
              other.classList.toggle("selected", active);
              other.setAttribute("aria-checked", active ? "true" : "false");
            });
            updateFooterButtons();
          });

          list.appendChild(btn);
        });

        el.answerContainer.appendChild(list);
      }

      // Optional retry hint: shown ONLY from 2nd attempt onward when q.hint is non-empty
      const hasHint = state.attempt >= 2 && typeof q.hint === "string" && q.hint.trim().length > 0;
      el.hintSection.hidden = !hasHint;
      el.hintBox.hidden = true;
      el.hintBox.textContent = hasHint ? q.hint.trim() : "";
      el.hintToggleBtn.textContent = `✦ ${ui.hintButtonLabel || "悄悄看提示"}`;
      el.hintToggleBtn.setAttribute("aria-expanded", "false");

      updateFooterButtons();
    };

    if (!animateSwitch) {
      paint();
      return;
    }

    el.questionStage.classList.add("switching");
    setTimeout(() => {
      paint();
      requestAnimationFrame(() => {
        el.questionStage.classList.remove("switching");
      });
    }, 150);
  }

  // ==========================================================================
  // Verdict & Scene Launching
  // ==========================================================================
  function showVerdict() {
    let score = 0;
    for (let i = 0; i < totalQuestions; i++) {
      if (isQuestionCorrect(i)) score++;
    }
    const passed = score >= passScore;
    state.lastPassed = passed;

    const branchCfg = passed ? (CFG.verdict && CFG.verdict.pass) : (CFG.verdict && CFG.verdict.fail);
    const vars = { score, total: totalQuestions, passScore };

    el.verdictCard.classList.toggle("verdict-pass", passed);
    el.verdictCard.classList.toggle("verdict-fail", !passed);
    el.verdictCrest.textContent = passed ? "✦" : "🎁";
    el.verdictBadge.textContent = (branchCfg && branchCfg.badge) || (passed ? "核验通过" : "核验未通过");
    el.verdictScore.textContent = `答对 ${score} / ${totalQuestions} 题`;
    el.verdictTitle.textContent = formatTemplate(branchCfg && branchCfg.title, vars);
    el.verdictMessage.textContent = formatTemplate(branchCfg && branchCfg.message, vars);
    el.verdictActionBtn.textContent = (branchCfg && branchCfg.buttonText) || (passed ? "进入圣诞小屋" : "前往圣诞树");
    el.verdictActionBtn.classList.toggle("btn-primary", passed);
    el.verdictActionBtn.classList.toggle("btn-crimson", !passed);

    const vBox = CFG.voucherBox;
    const showCode = passed && vBox && vBox.enabled !== false && typeof vBox.passcode === "string" && vBox.passcode.trim().length > 0;
    if (el.verdictPasscodeBox) {
      el.verdictPasscodeBox.hidden = !showCode;
      if (showCode) {
        const code = vBox.passcode.trim();
        el.verdictPasscodeLabel.textContent = (branchCfg && branchCfg.passcodeLabel) || "茶几圣诞兑换盒 · 通关暗号";
        el.verdictPasscodeValue.textContent = code;
        el.verdictPasscodeTip.textContent = (branchCfg && branchCfg.passcodeTip) || "";
        el.copyPasscodeBtn.textContent = "复制暗号";
      }
    }

    if (passed) {
      Sound.pass();
    } else {
      Sound.fail();
    }

    setActivePanel("verdict");
  }

  const SCENE_VERSION = "10";

  function withVersion(url) {
    if (!url) return url;
    return url + (url.includes("?") ? "&" : "?") + "v=" + SCENE_VERSION;
  }

  function buildTargetSceneUrl(passed) {
    const scenes = CFG.scenes || {};
    if (passed) {
      return withVersion(scenes.parlour || "./scenes/christmas-parlour/index.html");
    }
    const base = scenes.mochi || "./scenes/mochi-tree/index.html";
    const params = new URLSearchParams();
    params.set("v", SCENE_VERSION);
    params.set("direct", "1");
    params.set("embedded", "1");
    const mochiCfg = CFG.mochiScene || {};
    if (mochiCfg.whisperText) params.set("whisper", mochiCfg.whisperText);
    if (mochiCfg.giftMessage) params.set("giftMsg", mochiCfg.giftMessage);
    if (mochiCfg.retryButtonText) params.set("retryLabel", mochiCfg.retryButtonText);
    return `${base}?${params.toString()}`;
  }

  // ==========================================================================
  // Silent Background Preload While Answering Quiz (Warms Browser Cache)
  // ==========================================================================
  let scenesPreloaded = false;
  function preloadScenesInBackground() {
    if (scenesPreloaded || typeof window.fetch !== "function") return;
    scenesPreloaded = true;
    const urls = [
      buildTargetSceneUrl(true),
      "./scenes/mochi-tree/vendor/three.min.js",
      buildTargetSceneUrl(false)
    ];
    // Stagger sequentially so we never choke low-bandwidth mobile links
    urls.reduce(
      (chain, url) =>
        chain.then(() =>
          fetch(url, { credentials: "same-origin" })
            .then((r) => (r.ok ? r.text() : null))
            .catch(() => null)
        ),
      Promise.resolve()
    );
  }

  let slowHintTimer = null;
  let retryOfferTimer = null;
  function clearCurtainTimers() {
    if (slowHintTimer) {
      clearTimeout(slowHintTimer);
      slowHintTimer = null;
    }
    if (retryOfferTimer) {
      clearTimeout(retryOfferTimer);
      retryOfferTimer = null;
    }
    if (el.curtainSubtext) {
      el.curtainSubtext.hidden = true;
      el.curtainSubtext.textContent = "";
    }
    if (el.curtainRetryBtn) {
      el.curtainRetryBtn.hidden = true;
    }
  }

  function launchTargetScene() {
    if (state.isTransitioning) return;
    state.isTransitioning = true;
    Sound.click();
    clearCurtainTimers();

    const passed = state.lastPassed;
    const branchCfg = passed ? (CFG.verdict && CFG.verdict.pass) : (CFG.verdict && CFG.verdict.fail);
    el.curtainText.textContent =
      (branchCfg && branchCfg.loadingText) || (passed ? "正在推开圣诞小屋的门……" : "正在前往圣诞树下……");
    el.sceneCurtain.classList.add("visible");

    // Clean any existing frame before creating new one
    el.sceneStage.innerHTML = "";

    const iframe = document.createElement("iframe");
    iframe.className = "scene-frame";
    iframe.title = passed ? "松影平安夜 · 圣诞小屋" : "麻薯奶蛙圣诞树";
    iframe.setAttribute("allow", "autoplay; fullscreen");

    let revealed = false;
    const revealScene = () => {
      if (revealed || !iframe.isConnected) return;
      revealed = true;
      clearCurtainTimers();
      SnowStage.stop();
      document.body.classList.add("scene-active");
      iframe.classList.add("loaded");
      el.sceneStage.classList.add("mounted");
      state.stage = "scene";
      setTimeout(() => {
        el.sceneCurtain.classList.remove("visible");
        state.isTransitioning = false;
      }, 320);
    };

    iframe.addEventListener("load", () => {
      ViewportBridge.pushSafeInsetsToFrame(iframe);
      setTimeout(() => ViewportBridge.pushSafeInsetsToFrame(iframe), 180);
      // Short settle so WebGL canvas paints its first frame beneath the curtain
      setTimeout(revealScene, 320);
    }, { once: true });

    // Never drop the curtain onto an unloaded white iframe; show patient feedback & retry option instead
    slowHintTimer = setTimeout(() => {
      if (revealed || !iframe.isConnected || !el.curtainSubtext) return;
      el.curtainSubtext.textContent = "3D 场景文件较大，首次打开需要多等几秒钟……";
      el.curtainSubtext.hidden = false;
    }, 5500);

    retryOfferTimer = setTimeout(() => {
      if (revealed || !iframe.isConnected) return;
      if (el.curtainSubtext) {
        el.curtainSubtext.textContent = "当前网络拉取比较慢，可以继续稍等，或点下面重新加载。";
        el.curtainSubtext.hidden = false;
      }
      if (el.curtainRetryBtn) {
        el.curtainRetryBtn.hidden = false;
      }
    }, 20000);

    iframe.src = buildTargetSceneUrl(passed);
    el.sceneStage.appendChild(iframe);
  }

  function returnToQuizRetry() {
    if (state.isTransitioning) return;
    state.isTransitioning = true;
    clearCurtainTimers();

    el.curtainText.textContent = "正在返回第一题……";
    el.sceneCurtain.classList.add("visible");

    setTimeout(() => {
      // Completely destroy iframe to release WebGL context & Web Audio cleanly
      el.sceneStage.classList.remove("mounted");
      el.sceneStage.innerHTML = "";
      document.body.classList.remove("scene-active");

      state.attempt += 1;
      state.currentIndex = 0;
      state.answers = new Array(totalQuestions).fill(null);

      SnowStage.start();
      renderQuestion(false);
      setActivePanel("quiz");

      requestAnimationFrame(() => {
        el.sceneCurtain.classList.remove("visible");
        state.isTransitioning = false;
      });
    }, 320);
  }

  // ==========================================================================
  // Event Wiring
  // ==========================================================================
  function goNextOrSubmit() {
    if (!isQuestionAnswered(state.currentIndex)) return;
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    Sound.click();
    if (state.currentIndex < totalQuestions - 1) {
      state.currentIndex += 1;
      renderQuestion(true);
    } else {
      window.scrollTo(0, 0);
      ViewportBridge.syncViewport();
      showVerdict();
    }
  }

  el.waxSealBtn.addEventListener("click", () => {
    if (state.stage !== "cover" || state.isTransitioning) return;
    state.isTransitioning = true;
    Sound.unseal();
    el.waxSealBtn.classList.add("cracking");
    el.invitationCard.classList.add("unsealing");

    setTimeout(() => {
      renderQuestion(false);
      setActivePanel("quiz");
      el.waxSealBtn.classList.remove("cracking");
      el.invitationCard.classList.remove("unsealing");
      state.isTransitioning = false;
      preloadScenesInBackground();
    }, 300);
  });

  el.prevBtn.addEventListener("click", () => {
    if (state.currentIndex <= 0) return;
    Sound.click();
    state.currentIndex -= 1;
    renderQuestion(true);
  });

  el.nextBtn.addEventListener("click", goNextOrSubmit);

  el.hintToggleBtn.addEventListener("click", () => {
    const ui = CFG.quizUi || {};
    const willShow = el.hintBox.hidden;
    Sound.click();
    el.hintBox.hidden = !willShow;
    el.hintToggleBtn.setAttribute("aria-expanded", willShow ? "true" : "false");
    el.hintToggleBtn.textContent = willShow
      ? `✦ ${ui.hintHideLabel || "收起提示"}`
      : `✦ ${ui.hintButtonLabel || "悄悄看提示"}`;
  });

  el.verdictActionBtn.addEventListener("click", launchTargetScene);

  if (el.curtainRetryBtn) {
    el.curtainRetryBtn.addEventListener("click", () => {
      state.isTransitioning = false;
      launchTargetScene();
    });
  }

  if (el.copyPasscodeBtn) {
    el.copyPasscodeBtn.addEventListener("click", async () => {
      Sound.click();
      const code = el.verdictPasscodeValue ? el.verdictPasscodeValue.textContent.trim() : "";
      if (!code) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(code);
        } else {
          const ta = document.createElement("textarea");
          ta.value = code;
          ta.setAttribute("readonly", "");
          ta.style.cssText = "position:fixed;top:0;left:-9999px;font-size:16px;opacity:0;";
          document.body.appendChild(ta);
          ta.focus({ preventScroll: true });
          ta.select();
          ta.setSelectionRange(0, code.length);
          document.execCommand("copy");
          ta.remove();
        }
        el.copyPasscodeBtn.textContent = "已复制 ✓";
        setTimeout(() => {
          el.copyPasscodeBtn.textContent = "复制暗号";
        }, 1800);
      } catch (_) {
        el.copyPasscodeBtn.textContent = "请手动复制";
      }
    });
  }

  el.soundToggle.addEventListener("click", () => {
    const muted = Sound.toggleMute();
    el.soundToggle.classList.toggle("muted", muted);
    el.soundToggle.setAttribute("aria-label", muted ? "开启音效" : "静音");
    el.soundToggle.setAttribute("title", muted ? "开启音效" : "静音");
  });

  // Listen for retry trigger & safe-area handshake from embedded scenes
  window.addEventListener("message", (event) => {
    const data = event && event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "MOCHI_QUIZ_RETRY" && state.stage === "scene") {
      returnToQuizRetry();
    } else if (data.type === "REQUEST_PARENT_SAFE_AREA") {
      const frame = el.sceneStage ? el.sceneStage.querySelector("iframe") : null;
      if (frame) ViewportBridge.pushSafeInsetsToFrame(frame);
    }
  });

  // Boot
  initCover();
  setActivePanel("cover");
  SnowStage.start();
  setTimeout(preloadScenesInBackground, 450);
})();
