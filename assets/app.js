(function () {
  "use strict";

  const CFG = window.CHRISTMAS_QUIZ_CONFIG;
  if (!CFG || !Array.isArray(CFG.questions) || CFG.questions.length === 0) {
    console.error("CHRISTMAS_QUIZ_CONFIG 未正确加载或题库为空。");
    return;
  }

  const SCENE_VERSION = "18";

  // ==========================================================================
  // Gentle Procedural Web Audio (UI Chimes + Tactile Vinyl Needle SFX)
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

    function noiseBurst(duration, gainPeak, centerFreq, qVal, delay) {
      const c = ensure();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * duration));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 3.8);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filt = c.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = centerFreq || 1600;
      filt.Q.value = qVal || 1.2;
      const g = c.createGain();
      const now = c.currentTime + (delay || 0);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainPeak || 0.04, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filt);
      filt.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    function filteredTone(freqStart, freqEnd, duration, delay, gainPeak, type, cutoffHz) {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const filt = c.createBiquadFilter();
      const gain = c.createGain();
      osc.type = type || "sawtooth";
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(cutoffHz || 1050, now);
      filt.Q.value = 0.85;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.12, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    function popperPop(delay, intensity) {
      const k = intensity == null ? 1 : intensity;
      // Party popper pressure "POP!" + crisp paper confetti burst
      filteredTone(190, 44, 0.085, delay, 0.24 * k, "sine", 700);
      noiseBurst(0.105, 0.16 * k, 2350, 0.9, delay);
      noiseBurst(0.145, 0.065 * k, 4600, 1.35, (delay || 0) + 0.025);
    }

    return {
      isMuted: () => muted,
      click() {
        tone(680, 0.08, 0, 0.045, "triangle");
      },
      needleDrop() {
        // Subtle warm mechanical thump + vinyl groove touch brush
        tone(118, 0.065, 0.08, 0.055, "triangle");
        noiseBurst(0.11, 0.045, 1900, 1.1, 0.075);
      },
      needleLift() {
        tone(220, 0.055, 0, 0.032, "sine");
        noiseBurst(0.05, 0.022, 2400, 1.4, 0);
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
        // Party poppers (2 volleys) + bright, upbeat major victory fanfare
        popperPop(0, 1.0);
        popperPop(0.3, 0.78);

        const arp = [
          { f: 523.25, t: 0.04, d: 0.28, g: 0.145 }, // C5
          { f: 659.25, t: 0.12, d: 0.3, g: 0.15 },   // E5
          { f: 783.99, t: 0.2, d: 0.36, g: 0.16 }    // G5
        ];
        arp.forEach((n) => {
          tone(n.f, n.d, n.t, n.g, "triangle");
          tone(n.f * 2, n.d * 0.75, n.t, n.g * 0.26, "sine");
        });

        // Sparkling resolution chord (C6 + warm E5/G5 + high E6 bell glint)
        tone(1046.5, 0.92, 0.29, 0.175, "triangle");
        tone(2093.0, 0.65, 0.29, 0.048, "sine");
        tone(659.25, 0.78, 0.29, 0.085, "sine");
        tone(783.99, 0.82, 0.29, 0.085, "sine");
        tone(1318.51, 0.68, 0.37, 0.078, "sine");
      },
      fail() {
        // Clear, unmistakable two-step descending error prompt buzzer
        filteredTone(342, 316, 0.165, 0, 0.155, "sawtooth", 1080);
        filteredTone(342, 316, 0.165, 0, 0.105, "triangle", 1400);
        filteredTone(244, 230, 0.15, 0, 0.045, "square", 680);

        filteredTone(248, 212, 0.36, 0.19, 0.175, "sawtooth", 920);
        filteredTone(248, 212, 0.36, 0.19, 0.115, "triangle", 1250);
        filteredTone(176, 152, 0.34, 0.19, 0.055, "square", 560);
      }
    };
  })();

  // ==========================================================================
  // Ambient Winter Snowflakes, Fairy Bokeh & Stardust Canvas
  // (Pauses cleanly while 3D scene is open)
  // ==========================================================================
  const SnowStage = (() => {
    const canvas = document.getElementById("snowCanvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    const fxCanvas = document.getElementById("sparkleCanvas");
    const fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = null;
    let running = false;
    let width = 0;
    let height = 0;
    let bokehs = [];
    let flakes = [];
    let particles = [];
    let bursts = [];
    let confettis = [];
    let confettiTimers = [];

    const CONFETTI_COLORS = [
      ["#ffe28a", "#d9a536"], // champagne gold foil
      ["#ff5c72", "#b81d33"], // festive crimson
      ["#43c685", "#1f7a4d"], // pine emerald
      ["#fff6df", "#e6d2a8"], // ivory pearl
      ["#ffaa64", "#d96d2b"], // warm mandarin gold
      ["#84d2ff", "#3e8ec4"]  // winter frost sparkle
    ];

    function clearConfettiTimers() {
      for (let i = 0; i < confettiTimers.length; i++) {
        clearTimeout(confettiTimers[i]);
      }
      confettiTimers = [];
    }

    function spawnConfettiVolley(originX, originY, baseAngle, spreadRad, count, powerScale) {
      const baseSpeed = Math.max(height, 600) * (powerScale || 1.25);
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * spreadRad;
        const speed = baseSpeed * (0.58 + Math.random() * 0.74);
        const roll = Math.random();
        const shape = roll < 0.54 ? "rect" : roll < 0.8 ? "ribbon" : "circle";
        const pair = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
        confettis.push({
          x: originX + (Math.random() - 0.5) * 26,
          y: originY + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: shape === "ribbon" ? 14 + Math.random() * 9 : shape === "rect" ? 7.5 + Math.random() * 6 : 3.4 + Math.random() * 2.2,
          h: shape === "ribbon" ? 3.2 + Math.random() * 1.4 : shape === "rect" ? 4.2 + Math.random() * 3.2 : 3.4 + Math.random() * 2.2,
          shape,
          frontCol: pair[0],
          backCol: pair[1],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9.5,
          tilt: Math.random() * Math.PI * 2,
          vtilt: (Math.random() > 0.5 ? 1 : -1) * (5.5 + Math.random() * 6.5),
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 2.6 + Math.random() * 2.8,
          swayAmp: 26 + Math.random() * 44,
          termVy: 115 + Math.random() * 88,
          age: 0,
          life: 3.3 + Math.random() * 1.5
        });
      }
    }

    const BOKEH_COLORS = [
      [255, 214, 130], // warm fairy gold
      [255, 174, 152], // soft rose gold
      [226, 72, 88],   // ruby berry glow
      [255, 242, 206]  // champagne pearl
    ];

    function seed() {
      const area = width * height;
      const bokehCount = Math.min(14, Math.max(7, Math.round(area / 120000)));
      bokehs = Array.from({ length: bokehCount }, (_, i) => {
        const col = BOKEH_COLORS[i % BOKEH_COLORS.length];
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 26 + Math.random() * 44,
          vx: (Math.random() - 0.5) * 6,
          vy: -3 - Math.random() * 6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.45 + Math.random() * 0.5,
          baseAlpha: 0.045 + Math.random() * 0.075,
          col
        };
      });

      const flakeCount = Math.min(22, Math.max(10, Math.round(area / 68000)));
      flakes = Array.from({ length: flakeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 4.5 + Math.random() * 6.2,
        vy: 14 + Math.random() * 20,
        vx: (Math.random() - 0.5) * 12,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.75,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.24 + Math.random() * 0.34
      }));

      const count = Math.min(76, Math.max(38, Math.round(area / 19000)));
      particles = Array.from({ length: count }, (_, i) => {
        const isStar = i % 4 === 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: isStar ? 1.8 + Math.random() * 2.4 : 0.9 + Math.random() * 2.1,
          vy: isStar ? 7 + Math.random() * 11 : 14 + Math.random() * 26,
          vx: (Math.random() - 0.5) * 11,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 1.6 + Math.random() * 2.2,
          alpha: isStar ? 0.32 + Math.random() * 0.44 : 0.22 + Math.random() * 0.44,
          star: isStar
        };
      });
    }

    function drawSnowflake(x, y, r, rot, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(255, 250, 240, ${alpha.toFixed(3)})`;
      ctx.lineWidth = r > 7 ? 1.15 : 0.95;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        ctx.moveTo(0, 0);
        ctx.lineTo(ca * r, sa * r);
        // Delicate crystalline side branches
        const bx = ca * r * 0.6;
        const by = sa * r * 0.6;
        const br = r * 0.32;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.62) * br, by + Math.sin(a + 0.62) * br);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.62) * br, by + Math.sin(a - 0.62) * br);
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawFourPointStar(targetCtx, x, y, r, color) {
      targetCtx.fillStyle = color;
      targetCtx.beginPath();
      targetCtx.moveTo(x, y - r);
      targetCtx.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
      targetCtx.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
      targetCtx.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
      targetCtx.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
      targetCtx.closePath();
      targetCtx.fill();
    }

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fxCanvas && fxCtx) {
        fxCanvas.width = Math.round(width * dpr);
        fxCanvas.height = Math.round(height * dpr);
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (particles.length === 0) seed();
      if (reduced) drawFrame(0);
    }

    let lastTime = 0;
    function drawFrame(dt) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      // 1. Soft warm fairy-light bokeh orbs in deep background
      for (let i = 0; i < bokehs.length; i++) {
        const b = bokehs[i];
        if (dt > 0) {
          b.phase += dt * b.speed;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y < -b.r) {
            b.y = height + b.r;
            b.x = Math.random() * width;
          }
          if (b.x < -b.r) b.x = width + b.r;
          if (b.x > width + b.r) b.x = -b.r;
        }
        const a = b.baseAlpha * (0.68 + 0.32 * Math.sin(b.phase));
        const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        grad.addColorStop(0, `rgba(${b.col[0]}, ${b.col[1]}, ${b.col[2]}, ${(a * 1.45).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(${b.col[0]}, ${b.col[1]}, ${b.col[2]}, ${(a * 0.52).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${b.col[0]}, ${b.col[1]}, ${b.col[2]}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Drifting snow flecks & twinkling champagne-gold stardust
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (dt > 0) {
          p.phase += dt * p.twinkleSpeed;
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(p.phase * 0.55) * 9) * dt;
          if (p.y > height + 10) {
            p.y = -10;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }
        if (p.star) {
          const twinkle = p.alpha * (0.52 + 0.48 * Math.sin(p.phase));
          drawFourPointStar(ctx, p.x, p.y, p.r * 1.65, `rgba(250, 222, 152, ${twinkle.toFixed(3)})`);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 250, 242, ${p.alpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      // 3. Delicate rotating 6-point crystalline snowflakes
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (dt > 0) {
          f.phase += dt * 0.75;
          f.rot += f.vrot * dt;
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(f.phase) * 14) * dt;
          if (f.y > height + f.r * 2) {
            f.y = -f.r * 2;
            f.x = Math.random() * width;
          }
          if (f.x < -f.r * 2) f.x = width + f.r * 2;
          if (f.x > width + f.r * 2) f.x = -f.r * 2;
        }
        drawSnowflake(f.x, f.y, f.r, f.rot, f.alpha);
      }

      // 4. Foreground celebratory champagne-gold & holly-berry sparkle bursts + party-popper confetti
      const sparkCtx = fxCtx || ctx;
      if (fxCtx) fxCtx.clearRect(0, 0, width, height);
      if (confettis.length > 0 && sparkCtx) {
        for (let i = confettis.length - 1; i >= 0; i--) {
          const c = confettis[i];
          if (dt > 0) {
            c.age += dt;
            if (c.age >= c.life || c.y > height + 44) {
              confettis.splice(i, 1);
              continue;
            }
            // Fast muzzle burst decelerates into floating paper flutter
            c.vx *= Math.pow(0.25, dt);
            if (c.vy < 0) {
              c.vy = c.vy * Math.pow(0.26, dt) + 520 * dt;
            } else {
              c.vy += (c.termVy - c.vy) * Math.min(1, dt * 3.0);
            }
            c.swayPhase += c.swaySpeed * dt;
            c.x += (c.vx + Math.sin(c.swayPhase) * c.swayAmp) * dt;
            c.y += c.vy * dt;
            c.rot += c.vrot * dt;
            c.tilt += c.vtilt * dt;
          }
          const fadeStart = c.life - 0.68;
          const alpha = c.age > fadeStart ? Math.max(0, 1 - (c.age - fadeStart) / 0.68) : 1;
          const cosTilt = Math.cos(c.tilt);
          const flipScale = Math.max(0.14, Math.abs(cosTilt));
          sparkCtx.save();
          sparkCtx.globalAlpha = alpha;
          sparkCtx.translate(c.x, c.y);
          sparkCtx.rotate(c.rot);
          sparkCtx.fillStyle = cosTilt >= 0 ? c.frontCol : c.backCol;
          if (c.shape === "circle") {
            sparkCtx.scale(1, flipScale);
            sparkCtx.beginPath();
            sparkCtx.arc(0, 0, c.w, 0, Math.PI * 2);
            sparkCtx.fill();
          } else if (c.shape === "ribbon") {
            sparkCtx.scale(1, flipScale);
            sparkCtx.beginPath();
            const hw = c.w * 0.5;
            const hh = c.h * 0.5;
            sparkCtx.moveTo(-hw, -hh);
            sparkCtx.quadraticCurveTo(0, -hh * 2.4, hw, -hh);
            sparkCtx.lineTo(hw, hh);
            sparkCtx.quadraticCurveTo(0, -hh * 0.4, -hw, hh);
            sparkCtx.closePath();
            sparkCtx.fill();
          } else {
            sparkCtx.scale(1, flipScale);
            sparkCtx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
          }
          sparkCtx.restore();
        }
      }
      if (bursts.length > 0 && sparkCtx) {
        for (let i = bursts.length - 1; i >= 0; i--) {
          const s = bursts[i];
          if (dt > 0) {
            s.age += dt;
            if (s.age >= s.life) {
              bursts.splice(i, 1);
              continue;
            }
            s.vx *= Math.pow(0.24, dt);
            s.vy = s.vy * Math.pow(0.32, dt) + s.gravity * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
          }
          const t = s.age / s.life;
          const a = Math.max(0, (1 - t) * (1 - t * 0.45));
          const size = s.r * (1 - t * 0.35);
          drawFourPointStar(sparkCtx, s.x, s.y, size, `rgba(${s.col[0]}, ${s.col[1]}, ${s.col[2]}, ${a.toFixed(3)})`);
        }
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
        clearConfettiTimers();
        bursts = [];
        confettis = [];
        if (fxCtx) fxCtx.clearRect(0, 0, width, height);
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      confettiCannon() {
        if (!ctx || reduced || !running) return;
        clearConfettiTimers();
        const isNarrow = width < 640;
        const volley1Count = isNarrow ? 42 : 62;
        const volley2Count = isNarrow ? 28 : 42;
        const angleLeft = isNarrow ? -Math.PI * 0.42 : -Math.PI * 0.34;
        const angleRight = -Math.PI - angleLeft;
        const spread1 = isNarrow ? 0.48 : 0.64;
        const spread2 = isNarrow ? 0.58 : 0.76;

        // Volley 1: twin bottom-corner party-popper cannons firing high inward & upward
        spawnConfettiVolley(width * 0.04, height * 0.92, angleLeft, spread1, volley1Count, isNarrow ? 1.65 : 1.88);
        spawnConfettiVolley(width * 0.96, height * 0.92, angleRight, spread1, volley1Count, isNarrow ? 1.65 : 1.88);

        // Volley 2: follow-up celebratory pop synced with Sound.pass() second popper at +300ms
        confettiTimers.push(setTimeout(() => {
          if (!running) return;
          spawnConfettiVolley(width * 0.12, height * 0.78, angleLeft - 0.05, spread2, volley2Count, isNarrow ? 1.38 : 1.56);
          spawnConfettiVolley(width * 0.88, height * 0.78, angleRight + 0.05, spread2, volley2Count, isNarrow ? 1.38 : 1.56);
        }, 300));
      },
      burst(x, y, mode) {
        if (!ctx || reduced || !running) return;
        const count = mode === "celebrate" ? 30 : mode === "unseal" ? 22 : 9;
        const spread = mode === "celebrate" ? 210 : mode === "unseal" ? 170 : 95;
        const palette = mode === "celebrate"
          ? [[255, 232, 162], [255, 196, 98], [244, 114, 128], [255, 252, 240]]
          : [[255, 234, 168], [246, 198, 108], [255, 250, 238]];
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
          const speed = spread * (0.45 + Math.random() * 0.72);
          bursts.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (mode === "celebrate" ? 55 : 22),
            gravity: mode === "celebrate" ? 130 : 85,
            r: (mode === "spark" ? 2.8 : 3.6) + Math.random() * 3.4,
            age: 0,
            life: (mode === "spark" ? 0.52 : 0.92) + Math.random() * 0.36,
            col: palette[i % palette.length]
          });
        }
      }
    };
  })();

  // ==========================================================================
  // DOM References
  // ==========================================================================
  const el = {
    vinylPlayer: document.getElementById("vinylPlayer"),
    stageCover: document.getElementById("stageCover"),
    stageQuiz: document.getElementById("stageQuiz"),
    stageVerdict: document.getElementById("stageVerdict"),
    coverSnowWrap: document.querySelector(".snow-wrap-cover"),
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
    progressStarRail: document.getElementById("progressStarRail"),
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
    curtainRetryBtn: document.getElementById("curtainRetryBtn"),
    santaBootLoader: document.getElementById("santaBootLoader"),
    bootSleighMover: document.getElementById("bootSleighMover"),
    bootStatusText: document.getElementById("bootStatusText"),
    bootProgressFill: document.getElementById("bootProgressFill"),
    bootProgressStarRail: document.getElementById("bootProgressStarRail"),
    bootPercent: document.getElementById("bootPercent"),
    bootStepBg: document.getElementById("bootStepBg"),
    bootStepTree: document.getElementById("bootStepTree"),
    bootStepHouse: document.getElementById("bootStepHouse"),
    bootSkipBtn: document.getElementById("bootSkipBtn")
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

      if (el.sceneStage) {
        el.sceneStage.querySelectorAll("iframe").forEach(pushSafeInsetsToFrame);
      }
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
  // Vintage Vinyl Turntable BGM Controller (assets/quiz-bgm.mp3)
  // ==========================================================================
  const VinylPlayer = (() => {
    const TARGET_VOL = 0.34;
    const audio = new Audio(`./assets/quiz-bgm.mp3?v=${SCENE_VERSION}`);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0;

    let isPlaying = false;
    let userPaused = false;
    let fadeRaf = null;
    let unlockArmed = false;

    function cancelFade() {
      if (fadeRaf) {
        cancelAnimationFrame(fadeRaf);
        fadeRaf = null;
      }
    }

    function disarmUnlock() {
      if (!unlockArmed) return;
      unlockArmed = false;
      window.removeEventListener("pointerdown", onFirstGesture, true);
      window.removeEventListener("touchstart", onFirstGesture, true);
      window.removeEventListener("keydown", onFirstGesture, true);
    }

    function onFirstGesture(e) {
      if (userPaused || isPlaying || state.stage === "scene") {
        disarmUnlock();
        return;
      }
      if (document.body.classList.contains("boot-loading")) return;
      const target = e && e.target;
      if (target && target.closest) {
        // Let direct clicks on the turntable or scene-jump debug bar handle themselves cleanly
        if (target.closest("#vinylPlayer") || target.closest("#debugBar")) return;
      }
      disarmUnlock();
      play(false, 760);
    }

    function armUnlock() {
      if (unlockArmed || userPaused || isPlaying) return;
      unlockArmed = true;
      window.addEventListener("pointerdown", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("keydown", onFirstGesture, { capture: true });
    }

    function rampVolume(from, to, durationMs, onDone) {
      cancelFade();
      const start = performance.now();
      const fadingOut = to < from;
      const step = (now) => {
        const p = Math.min(1, (now - start) / Math.max(1, durationMs));
        const vol = fadingOut
          ? to + (from - to) * Math.pow(1 - p, 1.85)
          : from + (to - from) * (p * p * (3 - 2 * p));
        try {
          audio.volume = Math.max(0, Math.min(1, vol));
        } catch (_) {}
        if (p < 1) {
          fadeRaf = requestAnimationFrame(step);
        } else {
          fadeRaf = null;
          if (onDone) onDone();
        }
      };
      fadeRaf = requestAnimationFrame(step);
    }

    function syncUi() {
      if (!el.vinylPlayer) return;
      el.vinylPlayer.classList.toggle("is-playing", isPlaying);
      el.vinylPlayer.setAttribute("aria-pressed", isPlaying ? "true" : "false");
      el.vinylPlayer.setAttribute("aria-label", isPlaying ? "暂停黑胶圣诞音乐" : "播放黑胶圣诞音乐");
      el.vinylPlayer.setAttribute("title", isPlaying ? "点击抬起唱头 · 暂停黑胶音乐" : "点击放下唱头 · 播放黑胶音乐");
    }

    function play(withNeedleSfx, fadeMs) {
      if (isPlaying) return;
      disarmUnlock();
      isPlaying = true;
      syncUi();
      if (withNeedleSfx) Sound.needleDrop();
      cancelFade();
      try {
        const startVol = audio.paused ? 0.001 : Math.max(0.001, audio.volume);
        audio.volume = startVol;
        const p = audio.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (!isPlaying) return;
            rampVolume(audio.volume || startVol, TARGET_VOL, fadeMs || 720);
          }).catch(() => {
            isPlaying = false;
            syncUi();
            if (!userPaused && state.stage !== "scene") armUnlock();
          });
        } else {
          rampVolume(startVol, TARGET_VOL, fadeMs || 720);
        }
      } catch (_) {
        isPlaying = false;
        syncUi();
        if (!userPaused && state.stage !== "scene") armUnlock();
      }
    }

    function autoStartOnLoad() {
      if (userPaused || isPlaying || state.stage === "scene") return;
      cancelFade();
      try {
        audio.volume = 0.001;
        const p = audio.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (userPaused || state.stage === "scene") {
              try { audio.pause(); } catch (_) {}
              return;
            }
            disarmUnlock();
            isPlaying = true;
            syncUi();
            rampVolume(0.001, TARGET_VOL, 960);
          }).catch(() => {
            // Browser autoplay policy blocked before first gesture — unlock on first tap/click anywhere
            isPlaying = false;
            syncUi();
            armUnlock();
          });
        } else {
          disarmUnlock();
          isPlaying = true;
          syncUi();
          rampVolume(0.001, TARGET_VOL, 960);
        }
      } catch (_) {
        isPlaying = false;
        syncUi();
        armUnlock();
      }
    }

    function stop(withNeedleSfx, fadeMs) {
      disarmUnlock();
      const wasPlaying = isPlaying;
      isPlaying = false;
      syncUi();
      if (withNeedleSfx && wasPlaying) Sound.needleLift();
      if (!wasPlaying && audio.paused) {
        cancelFade();
        return;
      }
      const startVol = audio.volume || 0;
      rampVolume(startVol, 0, fadeMs || 260, () => {
        if (!isPlaying) {
          try {
            audio.pause();
          } catch (_) {}
        }
      });
    }

    function toggleByUser() {
      if (isPlaying) {
        userPaused = true;
        stop(true, 260);
      } else {
        userPaused = false;
        play(true, 680);
      }
    }

    function startForQuiz() {
      if (userPaused || isPlaying) return;
      play(false, 900);
    }

    function suspendForScene() {
      stop(false, 6000);
    }

    function resumeAfterScene() {
      if (userPaused) return;
      play(true, 760);
    }

    function resetForCover() {
      userPaused = false;
      try {
        audio.currentTime = 0;
      } catch (_) {}
      if (!isPlaying) {
        play(false, 760);
      }
    }

    document.addEventListener("WeixinJSBridgeReady", () => {
      autoStartOnLoad();
    }, { once: true });

    window.addEventListener("pagehide", () => {
      disarmUnlock();
      cancelFade();
      try { audio.pause(); } catch (_) {}
    });

    syncUi();
    return {
      autoStartOnLoad,
      toggleByUser,
      startForQuiz,
      suspendForScene,
      resumeAfterScene,
      resetForCover,
      isPlaying: () => isPlaying
    };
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
    directRetry: false,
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
    el.quizEyebrow.textContent = ui.headerEyebrow || "平安夜入场考验";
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

  let questionSwitchTimer = null;

  function renderQuestion(direction) {
    const q = CFG.questions[state.currentIndex];
    const ui = CFG.quizUi || {};

    if (questionSwitchTimer) {
      clearTimeout(questionSwitchTimer);
      questionSwitchTimer = null;
    }

    const paint = () => {
      el.quizCounter.textContent = `第 ${state.currentIndex + 1} / ${totalQuestions} 题`;
      const ratio = (state.currentIndex + 1) / totalQuestions;
      el.progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (el.progressStarRail) {
        el.progressStarRail.style.transform = `translate3d(${((ratio - 1) * 100).toFixed(3)}%, 0, 0)`;
      }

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
            const rect = idxSpan.getBoundingClientRect();
            SnowStage.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, "spark");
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

    el.questionStage.classList.remove(
      "switching-out-next",
      "switching-in-next",
      "switching-out-prev",
      "switching-in-prev"
    );

    if (!direction) {
      paint();
      return;
    }

    const isPrev = direction === -1 || direction === "prev";
    const outCls = isPrev ? "switching-out-prev" : "switching-out-next";
    const inCls = isPrev ? "switching-in-prev" : "switching-in-next";

    el.questionStage.classList.add(outCls);
    questionSwitchTimer = setTimeout(() => {
      questionSwitchTimer = null;
      paint();
      el.questionStage.classList.remove(outCls);
      el.questionStage.classList.add(inCls);
      // Force layout read so the directional entry offset snaps before sliding cleanly to 0
      void el.questionStage.offsetWidth;
      requestAnimationFrame(() => {
        el.questionStage.classList.remove(inCls);
      });
    }, 150);
  }

  // ==========================================================================
  // Verdict & Scene Launching
  // ==========================================================================
  function showVerdict() {
    let score = 0;
    const wrongNumbers = [];
    for (let i = 0; i < totalQuestions; i++) {
      if (isQuestionCorrect(i)) {
        score++;
      } else {
        wrongNumbers.push(i + 1);
      }
    }
    const passed = score >= passScore;
    const isRetryFail = !passed && state.attempt >= 2;
    state.lastPassed = passed;
    state.directRetry = isRetryFail;

    const branchCfg = passed
      ? (CFG.verdict && CFG.verdict.pass)
      : isRetryFail
        ? ((CFG.verdict && CFG.verdict.retryFail) || {
            badge: "门锁核验未通过",
            title: "差一点点就能推开门啦",
            message: "本次答对 {score} / {total} 题（需答对 {passScore} 题才能进屋）。\n每道题下面都可以点「悄悄看提示」，再答一遍就能顺利进屋啦。",
            buttonText: "再答一遍"
          })
        : (CFG.verdict && CFG.verdict.fail);
    const wrongList = wrongNumbers.length ? `第 ${wrongNumbers.join("、")} 题` : "";
    const vars = { score, total: totalQuestions, passScore, wrongList };

    el.verdictCard.classList.toggle("verdict-pass", passed);
    el.verdictCard.classList.toggle("verdict-fail", !passed);
    el.verdictCrest.textContent = passed ? "✦" : "🎁";
    el.verdictBadge.textContent = (branchCfg && branchCfg.badge) || (passed ? "核验通过" : "核验未通过");
    el.verdictScore.textContent = !passed && wrongList
      ? `答对 ${score} / ${totalQuestions} 题 · ${wrongList}答错了`
      : `答对 ${score} / ${totalQuestions} 题`;
    el.verdictTitle.textContent = formatTemplate(branchCfg && branchCfg.title, vars);
    el.verdictMessage.textContent = formatTemplate(branchCfg && branchCfg.message, vars);
    el.verdictActionBtn.textContent =
      (branchCfg && branchCfg.buttonText) || (passed ? "进入圣诞小屋" : isRetryFail ? "再答一遍" : "前往圣诞树");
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
      SnowStage.confettiCannon();
      setTimeout(() => {
        const rect = el.verdictCard ? el.verdictCard.getBoundingClientRect() : null;
        const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
        const cy = rect ? rect.top + 74 : window.innerHeight * 0.34;
        SnowStage.burst(cx, cy, "celebrate");
      }, 160);
    } else {
      Sound.fail();
    }

    setActivePanel("verdict");
  }

  function withVersion(url) {
    if (!url) return url;
    return url + (url.includes("?") ? "&" : "?") + "v=" + SCENE_VERSION;
  }

  function buildTargetSceneUrl(passed, isPreload) {
    const scenes = CFG.scenes || {};
    if (passed) {
      const baseUrl = withVersion(scenes.parlour || "./scenes/christmas-parlour/index.html");
      return isPreload ? `${baseUrl}&preload=1` : baseUrl;
    }
    const base = scenes.mochi || "./scenes/mochi-tree/index.html";
    const params = new URLSearchParams();
    params.set("v", SCENE_VERSION);
    params.set("embedded", "1");
    if (isPreload) params.set("preload", "1");
    const mochiCfg = CFG.mochiScene || {};
    if (mochiCfg.whisperText) params.set("whisper", mochiCfg.whisperText);
    if (mochiCfg.giftMessage) params.set("giftMsg", mochiCfg.giftMessage);
    if (mochiCfg.retryButtonText) params.set("retryLabel", mochiCfg.retryButtonText);
    return `${base}?${params.toString()}`;
  }

  // ==========================================================================
  // Background 3D Scene Shader & Texture Pre-Warmer (Instant Entry After Quiz)
  // ==========================================================================
  const isLowMemPhone = Boolean(
    window.matchMedia &&
    window.matchMedia("(pointer: coarse)").matches &&
    Math.min(window.screen.width || 999, window.screen.height || 999) < 768
  );

  const prewarm = {
    parlour: { frame: null, loaded: false, ready: false, onReady: null, fallbackTimer: null },
    mochi: { frame: null, loaded: false, ready: false, onReady: null, fallbackTimer: null }
  };

  function destroyPrewarm(key) {
    const slot = prewarm[key];
    if (!slot) return;
    if (slot.fallbackTimer) {
      clearTimeout(slot.fallbackTimer);
      slot.fallbackTimer = null;
    }
    slot.onReady = null;
    slot.loaded = false;
    slot.ready = false;
    if (slot.frame) {
      try {
        slot.frame.src = "about:blank";
      } catch (_) {}
      if (slot.frame.parentNode) {
        slot.frame.parentNode.removeChild(slot.frame);
      }
      slot.frame = null;
    }
  }

  function markPrewarmReady(key) {
    const slot = prewarm[key];
    if (!slot || !slot.frame || slot.ready) return;
    if (slot.fallbackTimer) {
      clearTimeout(slot.fallbackTimer);
      slot.fallbackTimer = null;
    }
    slot.ready = true;
    BootLoader.report(key === "mochi" ? "mochiReady" : "parlourReady");
    const cb = slot.onReady;
    slot.onReady = null;
    if (typeof cb === "function") {
      cb(slot.frame);
    }
    // On desktop/laptop, once Scene 2 finishes shader warm-up, immediately pre-warm Scene 1 too
    if (key === "mochi" && !isLowMemPhone && !prewarm.parlour.frame) {
      setTimeout(() => {
        if (state.stage !== "scene" && !prewarm.parlour.frame) {
          warmSceneFrame("parlour");
        }
      }, 120);
    }
  }

  function warmSceneFrame(key) {
    const slot = prewarm[key];
    if (!slot || !el.sceneStage) return;
    if (slot.frame && slot.frame.isConnected) return;

    const isParlour = key === "parlour";
    const iframe = document.createElement("iframe");
    iframe.className = "scene-frame prewarm-frame";
    iframe.dataset.sceneKey = key;
    iframe.title = isParlour ? "松影平安夜 · 圣诞小屋" : "麻薯奶蛙圣诞树";
    iframe.setAttribute("allow", "autoplay; fullscreen");
    iframe.setAttribute("tabindex", "-1");
    iframe.setAttribute("aria-hidden", "true");

    slot.frame = iframe;
    slot.loaded = false;
    slot.ready = false;
    slot.onReady = null;

    iframe.addEventListener("load", () => {
      if (slot.frame !== iframe) return;
      slot.loaded = true;
      BootLoader.report(isParlour ? "parlourLoad" : "mochiLoad");
      ViewportBridge.pushSafeInsetsToFrame(iframe);
      // Fallback if SCENE_PRELOAD_READY postMessage is delayed
      slot.fallbackTimer = setTimeout(() => {
        if (slot.frame === iframe && !slot.ready) {
          markPrewarmReady(key);
        }
      }, 4500);
    }, { once: true });

    iframe.src = buildTargetSceneUrl(isParlour, true);
    el.sceneStage.appendChild(iframe);
  }

  let scenesPreloaded = false;
  function preloadScenesInBackground() {
    if (scenesPreloaded) return;
    scenesPreloaded = true;
    // Scene 2 (mochi-tree) is visited first on Attempt 1, so warm its WebGL shaders first
    warmSceneFrame("mochi");
    if (isLowMemPhone) {
      // On phones keep 1 WebGL context at a time, while warming HTTP cache for Scene 1 HTML
      if (typeof window.fetch === "function") {
        fetch(buildTargetSceneUrl(true, true), { credentials: "same-origin" })
          .then(() => {
            BootLoader.report("parlourLoad");
            BootLoader.report("parlourReady");
          })
          .catch(() => {
            BootLoader.report("parlourLoad");
            BootLoader.report("parlourReady");
          });
      } else {
        BootLoader.report("parlourLoad");
        BootLoader.report("parlourReady");
      }
    } else {
      // Fallback trigger in case mochi takes longer on slow network
      setTimeout(() => {
        if (state.stage !== "scene" && !prewarm.parlour.frame) {
          warmSceneFrame("parlour");
        }
      }, 2800);
    }
  }

  // ==========================================================================
  // Stage 0: Santa Sleigh Delivery Opening Loader (Waits for 3D Shader Warmup)
  // ==========================================================================
  const BootLoader = (() => {
    const MIN_SHOW_MS = 2100;
    const SKIP_OFFER_MS = 9500;
    const MAX_WAIT_MS = 16500;
    const WEIGHTS = {
      bg: 14,
      mochiLoad: 18,
      mochiReady: 22,
      parlourLoad: 20,
      parlourReady: 26
    };
    const STATUS_LINES = [
      { min: 0, text: "正在为驯鹿系好铃铛，装上冬夜来信……" },
      { min: 25, text: "雪橇掠过积雪松林，正在悄悄点亮满屋星光……" },
      { min: 55, text: "壁炉刚刚添好暖柴，正在烘暖这封平安夜邀请函……" },
      { min: 85, text: "铃铛声越来越近，马上就送到你手边啦……" }
    ];

    const flags = {
      bg: false,
      mochiLoad: false,
      mochiReady: false,
      parlourLoad: false,
      parlourReady: false
    };

    let started = false;
    let finished = false;
    let startTs = 0;
    let displayPct = 2;
    let lastStatus = "";
    let tickTimer = null;
    let skipTimer = null;
    let maxTimer = null;

    function computeRealPct() {
      let sum = 0;
      Object.keys(WEIGHTS).forEach((k) => {
        if (flags[k]) sum += WEIGHTS[k];
      });
      return Math.min(100, sum);
    }

    function setStatus(text) {
      if (!el.bootStatusText || text === lastStatus) return;
      lastStatus = text;
      el.bootStatusText.classList.add("swapping");
      setTimeout(() => {
        if (!el.bootStatusText) return;
        el.bootStatusText.textContent = text;
        el.bootStatusText.classList.remove("swapping");
      }, 150);
    }

    function paint(pct, arrived) {
      const ratio = Math.max(0.02, Math.min(1, pct / 100));
      if (el.bootProgressFill) {
        el.bootProgressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (el.bootProgressStarRail) {
        el.bootProgressStarRail.style.transform = `translate3d(${((ratio - 1) * 100).toFixed(2)}%, 0, 0)`;
      }
      if (el.bootPercent) {
        el.bootPercent.textContent = `${Math.round(pct)}%`;
      }
      if (el.bootSleighMover) {
        if (arrived) {
          el.bootSleighMover.style.transform = "translate3d(48%, -12px, 0)";
        } else {
          const xPct = -28 + ratio * 52; // -28% -> +24% smooth arc across the sky
          const yPx = Math.round(6 - Math.sin(ratio * Math.PI) * 14);
          el.bootSleighMover.style.transform = `translate3d(${xPct.toFixed(2)}%, ${yPx}px, 0)`;
        }
      }
      if (!arrived) {
        let msg = STATUS_LINES[0].text;
        for (let i = STATUS_LINES.length - 1; i >= 0; i--) {
          if (pct >= STATUS_LINES[i].min) {
            msg = STATUS_LINES[i].text;
            break;
          }
        }
        setStatus(msg);
      }
    }

    function clearTimers() {
      if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
      if (skipTimer) { clearTimeout(skipTimer); skipTimer = null; }
      if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
    }

    function finish(immediate) {
      if (finished) return;
      finished = true;
      clearTimers();
      displayPct = 100;
      if (el.bootStepBg) el.bootStepBg.classList.add("done");
      if (el.bootStepTree && flags.mochiReady) el.bootStepTree.classList.add("done");
      if (el.bootStepHouse && flags.parlourReady) el.bootStepHouse.classList.add("done");
      if (el.bootSkipBtn) el.bootSkipBtn.hidden = true;

      if (!el.santaBootLoader) {
        document.body.classList.remove("boot-loading");
        SnowStage.start();
        VinylPlayer.autoStartOnLoad();
        return;
      }

      el.santaBootLoader.classList.add("arrived");
      setStatus("冬夜来信已送达，准备启封吧 ✦");
      paint(100, true);

      const holdMs = immediate ? 160 : 520;
      setTimeout(() => {
        SnowStage.start();
        document.body.classList.remove("boot-loading");
        VinylPlayer.autoStartOnLoad();
        el.santaBootLoader.classList.add("leaving");
        setTimeout(() => {
          el.santaBootLoader.hidden = true;
        }, 560);
      }, holdMs);
    }

    function report(stageKey) {
      if (!Object.prototype.hasOwnProperty.call(flags, stageKey) || flags[stageKey]) return;
      flags[stageKey] = true;
      if (stageKey === "bg" && el.bootStepBg) el.bootStepBg.classList.add("done");
      if (stageKey === "mochiReady" && el.bootStepTree) el.bootStepTree.classList.add("done");
      if (stageKey === "parlourReady" && el.bootStepHouse) el.bootStepHouse.classList.add("done");
    }

    function start() {
      if (started) return;
      started = true;
      startTs = performance.now();

      if (!el.santaBootLoader) {
        document.body.classList.remove("boot-loading");
        SnowStage.start();
        VinylPlayer.autoStartOnLoad();
        setTimeout(preloadScenesInBackground, 450);
        return;
      }

      if (el.bootSkipBtn) {
        el.bootSkipBtn.addEventListener("click", () => {
          Sound.click();
          finish(true);
        }, { once: true });
      }

      // 1. Preload & decode main parlor backdrop image
      const bgImg = new Image();
      const onBgDone = () => report("bg");
      bgImg.onload = () => {
        if (typeof bgImg.decode === "function") {
          bgImg.decode().then(onBgDone, onBgDone);
        } else {
          onBgDone();
        }
      };
      bgImg.onerror = onBgDone;
      bgImg.src = `./assets/shell-bg.webp?v=${SCENE_VERSION}`;

      // 2. Immediately begin background 3D scene WebGL shader pre-warming while Santa flies
      setTimeout(preloadScenesInBackground, 140);

      paint(displayPct, false);

      tickTimer = setInterval(() => {
        if (finished) return;
        const elapsed = performance.now() - startTs;
        const realPct = computeRealPct();
        const minProgress = Math.min(1, elapsed / MIN_SHOW_MS);

        if (realPct >= 100 && elapsed >= MIN_SHOW_MS) {
          finish(false);
          return;
        }

        // Smooth visual target: never rush past 96% before real shaders finish, never stall lifelessly
        const cappedTarget = realPct >= 100
          ? Math.max(displayPct, Math.min(97, minProgress * 97))
          : Math.min(95, Math.max(realPct, Math.min(realPct + 14, minProgress * 46)));

        const step = Math.max(0.65, (cappedTarget - displayPct) * 0.22);
        displayPct = Math.min(cappedTarget, displayPct + step);
        paint(displayPct, false);
      }, 80);

      skipTimer = setTimeout(() => {
        if (!finished && el.bootSkipBtn) {
          el.bootSkipBtn.hidden = false;
        }
      }, SKIP_OFFER_MS);

      maxTimer = setTimeout(() => {
        if (!finished) finish(false);
      }, MAX_WAIT_MS);
    }

    return { start, report, finish };
  })();

  let slowHintTimer = null;
  let retryOfferTimer = null;
  function releaseSceneAudioCtx() {
    const c = window.__sceneAudioCtx;
    window.__sceneAudioCtx = null;
    if (c && typeof c.close === "function" && c.state !== "closed") {
      try { c.close().catch(() => {}); } catch (_) {}
    }
  }
  function armSceneAudioCtx() {
    releaseSceneAudioCtx();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const c = new AudioCtx();
      if (c.state === "suspended") c.resume().catch(() => {});
      window.__sceneAudioCtx = c;
    } catch (_) {}
  }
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

  function activatePrewarmedIframe(iframe) {
    if (!iframe) return;
    iframe.classList.remove("prewarm-frame");
    iframe.removeAttribute("tabindex");
    iframe.removeAttribute("aria-hidden");
    ViewportBridge.pushSafeInsetsToFrame(iframe);
    let activatedDirect = false;
    try {
      if (iframe.contentWindow && typeof iframe.contentWindow.__activatePreloadedScene === "function") {
        iframe.contentWindow.__activatePreloadedScene();
        activatedDirect = true;
      }
    } catch (_) {}
    if (!activatedDirect) {
      try {
        if (iframe.contentWindow) {
          iframe.contentWindow.postMessage({ type: "SCENE_ACTIVATE" }, "*");
        }
      } catch (_) {}
    }
  }

  function launchTargetScene(forceFresh) {
    if (state.isTransitioning) return;
    state.isTransitioning = true;
    Sound.click();
    clearCurtainTimers();

    const passed = state.lastPassed;
    const key = passed ? "parlour" : "mochi";
    VinylPlayer.suspendForScene();
    if (passed) {
      armSceneAudioCtx();
      // Final destination reached — release Scene 2 VRAM cleanly
      destroyPrewarm("mochi");
    } else {
      releaseSceneAudioCtx();
    }

    if (forceFresh) {
      destroyPrewarm(key);
    }

    const branchCfg = passed ? (CFG.verdict && CFG.verdict.pass) : (CFG.verdict && CFG.verdict.fail);
    el.curtainText.textContent =
      (branchCfg && branchCfg.loadingText) || (passed ? "正在推开圣诞小屋的门……" : "正在前往圣诞树下……");
    el.sceneCurtain.classList.add("visible");

    const slot = prewarm[key];
    // Fast path: reuse already-mounted pre-warmed iframe (shaders already compiled!)
    if (slot && slot.frame && slot.frame.isConnected) {
      const iframe = slot.frame;
      let revealed = false;
      const revealWarm = (isInstant) => {
        if (revealed || !iframe.isConnected) return;
        revealed = true;
        clearCurtainTimers();
        activatePrewarmedIframe(iframe);
        SnowStage.stop();
        document.body.classList.add("scene-active");
        iframe.classList.add("loaded");
        el.sceneStage.classList.add("mounted");
        state.stage = "scene";
        setTimeout(() => {
          activatePrewarmedIframe(iframe);
          ViewportBridge.pushSafeInsetsToFrame(iframe);
          el.sceneCurtain.classList.remove("visible");
          state.isTransitioning = false;
        }, isInstant ? 180 : 240);
      };

      if (slot.ready) {
        // Trigger synchronous activation right inside user click gesture for instant audio unlock
        activatePrewarmedIframe(iframe);
        revealWarm(true);
        return;
      }

      // Still finishing shader warm-up: wait on the existing iframe instead of restarting from scratch
      slot.onReady = () => revealWarm(false);
      slowHintTimer = setTimeout(() => {
        if (revealed || !iframe.isConnected || !el.curtainSubtext) return;
        el.curtainSubtext.textContent = "3D 场景正在完成最后渲染，马上就好……";
        el.curtainSubtext.hidden = false;
      }, 4500);
      retryOfferTimer = setTimeout(() => {
        if (revealed || !iframe.isConnected) return;
        if (el.curtainSubtext) {
          el.curtainSubtext.textContent = "当前网络拉取比较慢，可以继续稍等，或点下面重新加载。";
          el.curtainSubtext.hidden = false;
        }
        if (el.curtainRetryBtn) {
          el.curtainRetryBtn.hidden = false;
        }
      }, 18000);
      return;
    }

    // Fallback path: mount fresh non-preload iframe directly
    const iframe = document.createElement("iframe");
    iframe.className = "scene-frame";
    iframe.dataset.sceneKey = key;
    iframe.title = passed ? "松影平安夜 · 圣诞小屋" : "麻薯奶蛙圣诞树";
    iframe.setAttribute("allow", "autoplay; fullscreen");
    slot.frame = iframe;
    slot.loaded = false;
    slot.ready = false;

    let revealed = false;
    const revealScene = () => {
      if (revealed || !iframe.isConnected) return;
      revealed = true;
      slot.ready = true;
      clearCurtainTimers();
      SnowStage.stop();
      document.body.classList.add("scene-active");
      iframe.classList.add("loaded");
      el.sceneStage.classList.add("mounted");
      state.stage = "scene";
      setTimeout(() => {
        el.sceneCurtain.classList.remove("visible");
        state.isTransitioning = false;
      }, 280);
    };

    iframe.addEventListener("load", () => {
      slot.loaded = true;
      ViewportBridge.pushSafeInsetsToFrame(iframe);
      setTimeout(() => ViewportBridge.pushSafeInsetsToFrame(iframe), 180);
      setTimeout(revealScene, 280);
    }, { once: true });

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

    iframe.src = buildTargetSceneUrl(passed, false);
    el.sceneStage.appendChild(iframe);
  }

  function returnToQuizRetry() {
    if (state.isTransitioning) return;
    state.isTransitioning = true;
    clearCurtainTimers();

    el.curtainText.textContent = "正在返回第一题……";
    el.sceneCurtain.classList.add("visible");

    setTimeout(() => {
      // Release Scene 2 (mochi-tree) cleanly while keeping any pre-warmed Scene 1 alive
      releaseSceneAudioCtx();
      el.sceneStage.classList.remove("mounted");
      destroyPrewarm("mochi");
      document.body.classList.remove("scene-active");

      state.attempt += 1;
      state.directRetry = false;
      state.currentIndex = 0;
      state.answers = new Array(totalQuestions).fill(null);

      SnowStage.start();
      renderQuestion(0);
      setActivePanel("quiz");
      VinylPlayer.resumeAfterScene();

      // Ensure Scene 1 (christmas-parlour) is pre-warmed while re-taking the quiz (especially on phones)
      if (!prewarm.parlour.frame) {
        setTimeout(() => warmSceneFrame("parlour"), 240);
      }

      requestAnimationFrame(() => {
        el.sceneCurtain.classList.remove("visible");
        state.isTransitioning = false;
      });
    }, 320);
  }

  function retryDirectlyFromVerdict() {
    if (state.isTransitioning) return;
    Sound.click();
    state.attempt += 1;
    state.currentIndex = 0;
    state.answers = new Array(totalQuestions).fill(null);
    state.directRetry = false;
    renderQuestion(0);
    setActivePanel("quiz");
  }

  // ==========================================================================
  // Event Wiring
  // ==========================================================================
  function goNextOrSubmit() {
    if (!isQuestionAnswered(state.currentIndex)) return;
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    if (state.currentIndex < totalQuestions - 1) {
      Sound.click();
      state.currentIndex += 1;
      renderQuestion(1);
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
    VinylPlayer.startForQuiz();
    const sealRect = el.waxSealBtn.getBoundingClientRect();
    SnowStage.burst(sealRect.left + sealRect.width / 2, sealRect.top + sealRect.height / 2, "unseal");
    el.waxSealBtn.classList.add("cracking");
    if (el.coverSnowWrap) {
      el.coverSnowWrap.classList.add("unsealing");
    } else {
      el.invitationCard.classList.add("unsealing");
    }

    setTimeout(() => {
      renderQuestion(0);
      setActivePanel("quiz");
      el.waxSealBtn.classList.remove("cracking");
      el.invitationCard.classList.remove("unsealing");
      if (el.coverSnowWrap) el.coverSnowWrap.classList.remove("unsealing");
      state.isTransitioning = false;
      preloadScenesInBackground();
    }, 300);
  });

  el.prevBtn.addEventListener("click", () => {
    if (state.currentIndex <= 0) return;
    Sound.click();
    state.currentIndex -= 1;
    renderQuestion(-1);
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

  el.verdictActionBtn.addEventListener("click", () => {
    if (state.directRetry) {
      retryDirectlyFromVerdict();
    } else {
      launchTargetScene();
    }
  });

  if (el.curtainRetryBtn) {
    el.curtainRetryBtn.addEventListener("click", () => {
      state.isTransitioning = false;
      launchTargetScene(true);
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

  if (el.vinylPlayer) {
    el.vinylPlayer.addEventListener("click", () => {
      VinylPlayer.toggleByUser();
    });
  }

  // Listen for retry trigger, preload ready & safe-area handshake from embedded scenes
  window.addEventListener("message", (event) => {
    const data = event && event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "MOCHI_QUIZ_RETRY" && state.stage === "scene") {
      returnToQuizRetry();
    } else if (data.type === "SCENE_PRELOAD_READY" && (data.scene === "parlour" || data.scene === "mochi")) {
      markPrewarmReady(data.scene);
      const activeSlot = prewarm[data.scene];
      if (activeSlot && activeSlot.frame && !activeSlot.frame.classList.contains("prewarm-frame")) {
        activatePrewarmedIframe(activeSlot.frame);
      }
    } else if (data.type === "REQUEST_PARENT_SAFE_AREA") {
      if (el.sceneStage) {
        el.sceneStage.querySelectorAll("iframe").forEach(ViewportBridge.pushSafeInsetsToFrame);
      }
    }
  });

  // ==========================================================================
  // Local / ?debug=1 Scene Switcher (Disabled for production release)
  // ==========================================================================
  function initDebugBar() {
    return;
    const host = window.location.hostname || "";
    const isLocal = host === "127.0.0.1" || host === "localhost" || host === "" || window.location.protocol === "file:";
    const hasDebugParam = /[?&]debug=1(?:&|$)/.test(window.location.search || "");
    if (!isLocal && !hasDebugParam) return;

    const bar = document.createElement("aside");
    bar.id = "debugBar";
    bar.className = "debug-bar";
    bar.setAttribute("aria-label", "本地调试场景切换");
    bar.innerHTML =
      '<button type="button" class="debug-toggle-btn" id="debugCollapseBtn" title="收起/展开调试栏">🛠️</button>' +
      '<div class="debug-items">' +
        '<span class="debug-tag">调试</span>' +
        '<button type="button" class="debug-btn" data-debug-target="scene1">① 一号场景·小屋</button>' +
        '<button type="button" class="debug-btn" data-debug-target="scene2">② 二号场景·奶蛙树</button>' +
        '<button type="button" class="debug-btn active" data-debug-target="cover">首页</button>' +
      '</div>';
    document.body.appendChild(bar);

    const collapseBtn = bar.querySelector("#debugCollapseBtn");
    const btns = Array.from(bar.querySelectorAll(".debug-btn"));
    function setActive(key) {
      btns.forEach((b) => b.classList.toggle("active", b.dataset.debugTarget === key));
    }

    function backToCover() {
      clearCurtainTimers();
      state.isTransitioning = false;
      el.sceneCurtain.classList.remove("visible");
      releaseSceneAudioCtx();
      el.sceneStage.classList.remove("mounted");
      el.sceneStage.innerHTML = "";
      document.body.classList.remove("scene-active");
      state.attempt = 1;
      state.directRetry = false;
      state.currentIndex = 0;
      state.answers = new Array(totalQuestions).fill(null);
      VinylPlayer.resetForCover();
      SnowStage.start();
      setActivePanel("cover");
      setActive("cover");
    }

    collapseBtn.addEventListener("click", () => {
      const collapsed = bar.classList.toggle("collapsed");
      collapseBtn.title = collapsed ? "展开调试栏" : "收起调试栏";
    });

    bar.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-debug-target]");
      if (!btn) return;
      const target = btn.dataset.debugTarget;
      if (target === "cover") {
        backToCover();
        return;
      }
      state.isTransitioning = false;
      state.lastPassed = target === "scene1";
      setActive(target);
      launchTargetScene();
    });
  }

  // Boot
  initCover();
  setActivePanel("cover");
  BootLoader.start();
})();
