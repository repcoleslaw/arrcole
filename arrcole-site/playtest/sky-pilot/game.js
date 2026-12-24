(function () {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const startBtn = document.getElementById("start-btn");
  const pauseBtn = document.getElementById("pause-btn");

  const W = canvas.width;
  const H = canvas.height;
  const WEAPONS = ["single", "spread", "rapid"];

  const keys = new Set();
  let lastTs = 0;
  let state = makeState();
  let touchPlay = false;
  const touchRoot = document.getElementById("touch-controls");
  const dpad = document.getElementById("dpad");
  const fireBtn = document.getElementById("fire-btn");
  const touchPauseBtn = document.getElementById("touch-pause-btn");
  const MOVE_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

  function cfg() {
    return window.SKY_PILOT;
  }

  function makeState() {
    const playerCfg = cfg().player;
    return {
      mode: "title",
      levelIndex: 0,
      score: 0,
      time: 0,
      scroll: 0,
      spawnCursor: 0,
      pickupCursor: 0,
      pickupIndex: 0,
      bossSpawned: false,
      invuln: 0,
      shake: 0,
      message: "",
      messageTimer: 0,
      player: {
        x: W / 2,
        y: H - 78,
        w: 28,
        h: 24,
        hp: playerCfg.maxHp,
        damage: playerCfg.startDamage,
        weapon: playerCfg.startWeapon,
        cooldown: 0,
      },
      bullets: [],
      enemyShots: [],
      enemies: [],
      pickups: [],
      particles: [],
      boss: null,
    };
  }

  function currentLevel() {
    return cfg().levels[state.levelIndex];
  }

  function currentEnv() {
    return cfg().environments[currentLevel().environment];
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function aabb(a, b) {
    return (
      a.x - a.w / 2 < b.x + b.w / 2 &&
      a.x + a.w / 2 > b.x - b.w / 2 &&
      a.y - a.h / 2 < b.y + b.h / 2 &&
      a.y + a.h / 2 > b.y - b.h / 2
    );
  }

  function burst(x, y, ink, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 180,
        vy: (Math.random() - 0.5) * 180,
        life: 0.28 + Math.random() * 0.25,
        ink,
      });
    }
  }

  function firePlayer() {
    const p = state.player;
    if (p.cooldown > 0) return;
    const dmg = p.damage;
    if (p.weapon === "spread") {
      [-0.28, 0, 0.28].forEach((ang) => {
        state.bullets.push({
          x: p.x,
          y: p.y - 16,
          vx: Math.sin(ang) * 320,
          vy: -420,
          w: 4,
          h: 10,
          dmg,
        });
      });
      p.cooldown = 0.26;
    } else if (p.weapon === "rapid") {
      state.bullets.push({
        x: p.x,
        y: p.y - 16,
        vx: 0,
        vy: -520,
        w: 3,
        h: 8,
        dmg: Math.max(1, dmg - 0),
      });
      p.cooldown = 0.08;
    } else {
      state.bullets.push({
        x: p.x,
        y: p.y - 16,
        vx: 0,
        vy: -460,
        w: 4,
        h: 12,
        dmg,
      });
      p.cooldown = 0.16;
    }
  }

  function spawnWave(wave) {
    const spec = cfg().enemies[wave.type];
    if (!spec) return;
    for (let i = 0; i < wave.count; i += 1) {
      let x = 40 + ((i + 0.5) * (W - 80)) / wave.count;
      let y = -20 - i * 18;
      if (wave.pattern === "v") {
        const mid = (wave.count - 1) / 2;
        x = W / 2 + (i - mid) * 36;
        y = -20 - Math.abs(i - mid) * 22;
      } else if (wave.pattern === "sides") {
        x = i % 2 === 0 ? 36 : W - 36;
        y = -24 - i * 28;
      } else if (wave.pattern === "rain") {
        x = 30 + Math.random() * (W - 60);
        y = -20 - i * 26;
      }
      state.enemies.push({
        type: wave.type,
        x,
        y,
        w: spec.width,
        h: spec.height,
        hp: spec.hp,
        maxHp: spec.hp,
        speed: spec.speed,
        score: spec.score,
        fireEvery: spec.fireEvery,
        fireCd: 0.4 + Math.random() * 0.8,
        t: Math.random() * Math.PI * 2,
        baseX: x,
      });
    }
  }

  function spawnPickup() {
    const mix = currentLevel().pickups.mix;
    const kind = mix[state.pickupIndex % mix.length];
    state.pickupIndex += 1;
    const labels = { health: "HP", damage: "DMG", weapon: "WPN" };
    state.pickups.push({
      kind,
      label: labels[kind] || kind.toUpperCase(),
      x: 50 + Math.random() * (W - 100),
      y: -24,
      w: 28,
      h: 28,
      hp: 1,
      vy: 70,
    });
  }

  function spawnBoss() {
    const spec = cfg().bosses[currentLevel().boss];
    if (!spec) return;
    state.boss = {
      id: currentLevel().boss,
      name: spec.name,
      x: W / 2,
      y: 88,
      w: spec.width,
      h: spec.height,
      hp: spec.hp,
      maxHp: spec.hp,
      speed: spec.speed,
      fireEvery: spec.fireEvery,
      fireCd: 0.8,
      pattern: spec.pattern,
      score: spec.score,
      t: 0,
      dir: 1,
    };
    state.bossSpawned = true;
    flash(spec.name.toUpperCase());
  }

  function flash(text) {
    state.message = text;
    state.messageTimer = 1.6;
  }

  function applyPickup(kind) {
    const p = state.player;
    if (kind === "health") {
      p.hp = Math.min(cfg().player.maxHp, p.hp + 2);
      flash("HEALTH +2");
    } else if (kind === "damage") {
      p.damage = Math.min(5, p.damage + 1);
      flash("DAMAGE UP");
    } else if (kind === "weapon") {
      const i = WEAPONS.indexOf(p.weapon);
      p.weapon = WEAPONS[(i + 1) % WEAPONS.length];
      flash("WEAPON " + p.weapon.toUpperCase());
    }
  }

  function hurtPlayer() {
    if (state.invuln > 0 || state.mode !== "playing") return;
    state.player.hp -= 1;
    state.invuln = 1.1;
    state.shake = 0.22;
    burst(state.player.x, state.player.y, currentEnv().ink, 10);
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.mode = "dead";
      state.message = "SHIP DOWN";
    }
  }

  function startRun() {
    state = makeState();
    state.mode = "playing";
    flash(currentLevel().name.toUpperCase());
    canvas.focus();
  }

  function nextLevelOrWin() {
    if (state.levelIndex >= cfg().levels.length - 1) {
      state.mode = "won";
      state.message = "CAMPAIGN CLEAR";
      return;
    }
    const keep = {
      hp: state.player.hp,
      damage: state.player.damage,
      weapon: state.player.weapon,
      score: state.score,
    };
    state.levelIndex += 1;
    const next = makeState();
    next.mode = "playing";
    next.levelIndex = state.levelIndex;
    next.score = keep.score;
    next.player.hp = keep.hp;
    next.player.damage = keep.damage;
    next.player.weapon = keep.weapon;
    state = next;
    flash(cfg().levels[state.levelIndex].name.toUpperCase());
  }

  function update(dt) {
    if (state.mode !== "playing") return;
    const env = currentEnv();
    const level = currentLevel();
    state.time += dt;
    state.scroll += env.scrollSpeed * dt;
    state.invuln = Math.max(0, state.invuln - dt);
    state.shake = Math.max(0, state.shake - dt);
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    state.player.cooldown = Math.max(0, state.player.cooldown - dt);

    const p = state.player;
    let mx = 0;
    let my = 0;
    if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) mx -= 1;
    if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) mx += 1;
    if (keys.has("ArrowUp") || keys.has("w") || keys.has("W")) my -= 1;
    if (keys.has("ArrowDown") || keys.has("s") || keys.has("S")) my += 1;
    if (mx || my) {
      const len = Math.hypot(mx, my) || 1;
      p.x += (mx / len) * cfg().player.speed * dt;
      p.y += (my / len) * cfg().player.speed * dt;
    }
    p.x = clamp(p.x, 20, W - 20);
    p.y = clamp(p.y, 80, H - 28);
    if (keys.has(" ") || keys.has("Spacebar")) firePlayer();

    while (
      state.spawnCursor < level.waves.length &&
      level.waves[state.spawnCursor].at <= state.time
    ) {
      spawnWave(level.waves[state.spawnCursor]);
      state.spawnCursor += 1;
    }

    const pickupCfg = level.pickups;
    if (state.time >= pickupCfg.firstAt) {
      const due =
        pickupCfg.firstAt + state.pickupCursor * pickupCfg.everySeconds;
      if (state.time >= due && !state.bossSpawned) {
        spawnPickup();
        state.pickupCursor += 1;
      }
    }

    if (!state.bossSpawned && state.time >= level.lengthSeconds) {
      spawnBoss();
    }

    state.bullets.forEach((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    });
    state.bullets = state.bullets.filter(
      (b) => b.y > -20 && b.x > -20 && b.x < W + 20
    );

    state.enemyShots.forEach((s) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    });
    state.enemyShots = state.enemyShots.filter(
      (s) => s.y < H + 20 && s.y > -20 && s.x > -20 && s.x < W + 20
    );

    state.enemies.forEach((e) => {
      e.t += dt;
      if (e.type === "diver") {
        e.y += e.speed * dt;
        e.x = e.baseX + Math.sin(e.t * 3) * 28;
      } else if (e.type === "gunner") {
        e.y += e.speed * 0.7 * dt;
        e.x += Math.sin(e.t * 1.6) * 40 * dt;
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 20 && e.y < H - 120) {
          e.fireCd = e.fireEvery;
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const len = Math.hypot(dx, dy) || 1;
          state.enemyShots.push({
            x: e.x,
            y: e.y + 10,
            vx: (dx / len) * 180,
            vy: (dy / len) * 180,
            w: 6,
            h: 6,
          });
        }
      } else {
        e.y += e.speed * dt;
        e.x += Math.sin(e.t * 2) * 18 * dt;
      }
    });

    state.pickups.forEach((u) => {
      u.y += u.vy * dt;
    });

    if (state.boss) {
      const b = state.boss;
      b.t += dt;
      if (b.pattern === "dive-circle") {
        b.x = W / 2 + Math.sin(b.t * 1.4) * 140;
        b.y = 110 + Math.sin(b.t * 2.2) * 36;
      } else if (b.pattern === "bomb-rain") {
        b.x += b.dir * b.speed * dt;
        if (b.x < 70 || b.x > W - 70) b.dir *= -1;
        b.y = 96;
      } else {
        b.x += b.dir * b.speed * dt;
        if (b.x < 60 || b.x > W - 60) b.dir *= -1;
        b.y = 100 + Math.sin(b.t * 2) * 10;
      }
      b.fireCd -= dt;
      if (b.fireCd <= 0) {
        b.fireCd = b.fireEvery;
        if (b.pattern === "bomb-rain") {
          for (let i = -2; i <= 2; i += 1) {
            state.enemyShots.push({
              x: b.x + i * 18,
              y: b.y + 20,
              vx: 0,
              vy: 160 + Math.abs(i) * 12,
              w: 8,
              h: 10,
            });
          }
        } else if (b.pattern === "dive-circle") {
          const dx = p.x - b.x;
          const dy = p.y - b.y;
          const len = Math.hypot(dx, dy) || 1;
          [-0.18, 0, 0.18].forEach((ang) => {
            const vx = (dx / len) * 200;
            const vy = (dy / len) * 200;
            state.enemyShots.push({
              x: b.x,
              y: b.y + 16,
              vx: vx * Math.cos(ang) - vy * Math.sin(ang),
              vy: vx * Math.sin(ang) + vy * Math.cos(ang),
              w: 6,
              h: 6,
            });
          });
        } else {
          [-40, 0, 40].forEach((ox) => {
            state.enemyShots.push({
              x: b.x + ox,
              y: b.y + 18,
              vx: ox * 0.6,
              vy: 210,
              w: 6,
              h: 8,
            });
          });
        }
      }
    }

    state.bullets = state.bullets.filter((bullet) => {
      let spent = false;
      state.enemies.forEach((e) => {
        if (!spent && e.hp > 0 && aabb(bullet, e)) {
          e.hp -= bullet.dmg;
          spent = true;
          if (e.hp <= 0) {
            state.score += e.score;
            burst(e.x, e.y, env.ink, 8);
          }
        }
      });
      state.pickups.forEach((u) => {
        if (!spent && u.hp > 0 && aabb(bullet, u)) {
          u.hp -= 1;
          spent = true;
          if (u.hp <= 0) {
            applyPickup(u.kind);
            burst(u.x, u.y, env.ink, 8);
          }
        }
      });
      if (!spent && state.boss && aabb(bullet, state.boss)) {
        state.boss.hp -= bullet.dmg;
        spent = true;
        burst(bullet.x, bullet.y, env.ink, 3);
        if (state.boss.hp <= 0) {
          state.score += state.boss.score;
          burst(state.boss.x, state.boss.y, env.ink, 22);
          state.boss = null;
          nextLevelOrWin();
        }
      }
      return !spent;
    });

    state.enemies = state.enemies.filter((e) => e.hp > 0 && e.y < H + 40);
    state.pickups = state.pickups.filter((u) => u.hp > 0 && u.y < H + 40);

    if (state.mode !== "playing") return;

    state.enemies.forEach((e) => {
      if (aabb(p, e)) {
        e.hp = 0;
        hurtPlayer();
      }
    });
    state.enemyShots.forEach((s) => {
      if (aabb(p, s)) {
        s.y = H + 99;
        hurtPlayer();
      }
    });
    if (state.boss && aabb(p, state.boss)) hurtPlayer();

    state.particles.forEach((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    });
    state.particles = state.particles.filter((pt) => pt.life > 0);
  }

  function drawShip(x, y, ink, flip) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(1, -1);
    ctx.fillStyle = ink;
    ctx.fillRect(-3, -12, 6, 22);
    ctx.fillRect(-14, -2, 28, 5);
    ctx.fillRect(-8, 8, 16, 4);
    ctx.fillRect(-2, -16, 4, 6);
    ctx.restore();
  }

  function drawHud(env) {
    ctx.fillStyle = env.ink;
    ctx.font = "12px Courier New, monospace";
    ctx.textAlign = "left";
    ctx.fillText("HP " + state.player.hp + "/" + cfg().player.maxHp, 12, 20);
    ctx.fillText(
      "DMG " + state.player.damage + "  " + state.player.weapon.toUpperCase(),
      12,
      36
    );
    ctx.textAlign = "right";
    ctx.fillText("SCORE " + state.score, W - 12, 20);
    ctx.fillText(
      "LV " + currentLevel().id + " " + currentLevel().name.toUpperCase(),
      W - 12,
      36
    );
    if (state.boss) {
      const pct = clamp(state.boss.hp / state.boss.maxHp, 0, 1);
      ctx.fillRect(80, 50, 320, 8);
      ctx.fillStyle = env.sky;
      ctx.fillRect(82, 52, 316 * pct, 4);
      ctx.fillStyle = env.ink;
      ctx.textAlign = "center";
      ctx.fillText(state.boss.name.toUpperCase(), W / 2, 74);
    }
  }

  function drawBackdrop(env) {
    ctx.fillStyle = env.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = env.ink;
    const n = env.detail;
    for (let i = 0; i < n; i += 1) {
      const seed = i * 97;
      const x = (seed * 13) % W;
      const y = ((seed * 7 + state.scroll * (0.4 + (i % 3) * 0.2)) % (H + 40)) - 20;
      if (env.scenery === "rain") {
        ctx.fillRect(x, y, 2, 10);
      } else if (env.scenery === "stars") {
        ctx.fillRect(x, y, 2, 2);
        if (i % 4 === 0) ctx.fillRect((x + 40) % W, (y + 80) % H, 10, 3);
      } else {
        ctx.fillRect(x, y, 18, 6);
        ctx.fillRect(x + 8, y - 4, 14, 6);
      }
    }
  }

  function drawOverlay(title, sub) {
    ctx.fillStyle = "rgba(17,17,17,0.72)";
    ctx.fillRect(24, H / 2 - 70, W - 48, 140);
    ctx.fillStyle = "#f3f0e6";
    ctx.textAlign = "center";
    ctx.font = "20px Courier New, monospace";
    ctx.fillText(title, W / 2, H / 2 - 18);
    ctx.font = "13px Courier New, monospace";
    ctx.fillText(sub, W / 2, H / 2 + 16);
  }

  function draw() {
    const env = currentEnv();
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    }
    drawBackdrop(env);
    ctx.fillStyle = env.ink;

    state.pickups.forEach((u) => {
      ctx.strokeStyle = env.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(u.x - u.w / 2, u.y - u.h / 2, u.w, u.h);
      ctx.font = "10px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = env.ink;
      ctx.fillText(u.label, u.x, u.y + 4);
    });

    state.enemies.forEach((e) => drawShip(e.x, e.y, env.ink, true));
    if (state.boss) {
      const b = state.boss;
      ctx.fillStyle = env.ink;
      ctx.fillRect(b.x - b.w / 2, b.y - 6, b.w, 12);
      ctx.fillRect(b.x - 10, b.y - b.h / 2, 20, b.h);
      ctx.fillRect(b.x - b.w / 2 + 6, b.y + 6, 10, 8);
      ctx.fillRect(b.x + b.w / 2 - 16, b.y + 6, 10, 8);
      ctx.fillStyle = env.sky;
      ctx.fillRect(b.x - 8, b.y - 4, 16, 8);
    }

    state.bullets.forEach((b) => {
      ctx.fillStyle = env.ink;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    });
    state.enemyShots.forEach((s) => {
      ctx.fillStyle = env.ink;
      ctx.fillRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h);
    });

    if (state.mode !== "title" && (state.invuln <= 0 || Math.floor(state.invuln * 12) % 2 === 0)) {
      drawShip(state.player.x, state.player.y, env.ink, false);
    }

    state.particles.forEach((pt) => {
      ctx.fillStyle = pt.ink;
      ctx.fillRect(pt.x, pt.y, 3, 3);
    });

    if (state.mode !== "title") drawHud(env);

    if (state.message && state.mode === "playing" && state.messageTimer > 0) {
      ctx.fillStyle = env.ink;
      ctx.textAlign = "center";
      ctx.font = "14px Courier New, monospace";
      ctx.fillText(state.message, W / 2, H / 2);
    }

    if (state.mode === "title") {
      drawOverlay("SKY PILOT", touchPlay ? "TAP START OR FIRE" : "PRESS ENTER OR SPACE");
    } else if (state.mode === "paused") {
      drawOverlay("PAUSED", touchPlay ? "TAP PAUSE TO RESUME" : "PRESS P TO RESUME");
    } else if (state.mode === "dead") {
      drawOverlay("SHIP DOWN", touchPlay ? "TAP START TO RETRY" : "PRESS ENTER TO RETRY");
    } else if (state.mode === "won") {
      drawOverlay("CAMPAIGN CLEAR", "SCORE " + state.score);
    }
    ctx.restore();
  }

  function loop(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state.mode === "playing") state.mode = "paused";
    else if (state.mode === "paused") state.mode = "playing";
  }

  window.addEventListener("keydown", (ev) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Spacebar"].includes(ev.key)) {
      ev.preventDefault();
    }
    keys.add(ev.key);
    if (ev.repeat) return;
    if (ev.key === "Enter" || ev.key === " ") {
      if (state.mode === "title" || state.mode === "dead" || state.mode === "won") {
        startRun();
      }
    }
    if (ev.key === "p" || ev.key === "P") togglePause();
  });
  window.addEventListener("keyup", (ev) => keys.delete(ev.key));

  function needsTouchControls() {
    return (
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(hover: none)").matches
    );
  }

  function enableTouchControls() {
    if (!touchRoot || touchPlay) return;
    touchPlay = true;
    touchRoot.hidden = false;
    document.documentElement.classList.add("touch-play");
    window.dispatchEvent(new Event("resize"));
    requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }

  function clearMoveKeys() {
    MOVE_KEYS.forEach((key) => keys.delete(key));
    if (dpad) {
      dpad.querySelectorAll(".dpad-btn").forEach((btn) => {
        btn.classList.remove("is-held");
      });
    }
  }

  function setMoveFromPoint(clientX, clientY) {
    if (!dpad) return;
    const rect = dpad.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const dead = Math.min(rect.width, rect.height) * 0.16;
    clearMoveKeys();
    if (Math.hypot(dx, dy) < dead) return;
    const dirs = [];
    if (dy < -dead * 0.28) dirs.push("ArrowUp");
    if (dy > dead * 0.28) dirs.push("ArrowDown");
    if (dx < -dead * 0.28) dirs.push("ArrowLeft");
    if (dx > dead * 0.28) dirs.push("ArrowRight");
    let chosen = dirs;
    if (Math.abs(dx) > Math.abs(dy) * 2.2) {
      chosen = dirs.filter((key) => key === "ArrowLeft" || key === "ArrowRight");
    } else if (Math.abs(dy) > Math.abs(dx) * 2.2) {
      chosen = dirs.filter((key) => key === "ArrowUp" || key === "ArrowDown");
    }
    chosen.forEach((key) => {
      keys.add(key);
      const btn = dpad.querySelector('[data-key="' + key + '"]');
      if (btn) btn.classList.add("is-held");
    });
  }

  function setFire(on) {
    if (on) keys.add(" ");
    else keys.delete(" ");
    if (fireBtn) fireBtn.classList.toggle("is-held", on);
  }

  function releaseTouchInput() {
    clearMoveKeys();
    setFire(false);
  }

  function tryStartFromTouch() {
    if (state.mode === "title" || state.mode === "dead" || state.mode === "won") {
      startRun();
    }
  }

  if (startBtn) {
    startBtn.addEventListener("mousedown", (ev) => ev.preventDefault());
    startBtn.addEventListener("click", () => {
      startRun();
      canvas.focus();
      startBtn.blur();
    });
  }
  if (pauseBtn) {
    pauseBtn.addEventListener("mousedown", (ev) => ev.preventDefault());
    pauseBtn.addEventListener("click", () => {
      togglePause();
      canvas.focus();
    });
  }
  if (touchPauseBtn) {
    touchPauseBtn.addEventListener("mousedown", (ev) => ev.preventDefault());
    touchPauseBtn.addEventListener("click", () => {
      togglePause();
      canvas.focus();
    });
  }

  canvas.addEventListener("click", () => canvas.focus());
  canvas.addEventListener("pointerdown", (ev) => {
    canvas.focus();
    if (ev.pointerType === "touch" || ev.pointerType === "pen") {
      enableTouchControls();
      tryStartFromTouch();
    }
  });

  if (dpad) {
    const onDpad = (ev) => {
      ev.preventDefault();
      enableTouchControls();
      dpad.setPointerCapture(ev.pointerId);
      setMoveFromPoint(ev.clientX, ev.clientY);
    };
    dpad.addEventListener("pointerdown", onDpad);
    dpad.addEventListener("pointermove", (ev) => {
      if (!dpad.hasPointerCapture(ev.pointerId)) return;
      ev.preventDefault();
      setMoveFromPoint(ev.clientX, ev.clientY);
    });
    const endDpad = (ev) => {
      if (dpad.hasPointerCapture(ev.pointerId)) {
        dpad.releasePointerCapture(ev.pointerId);
      }
      clearMoveKeys();
    };
    dpad.addEventListener("pointerup", endDpad);
    dpad.addEventListener("pointercancel", endDpad);
    dpad.addEventListener("lostpointercapture", () => clearMoveKeys());
    dpad.addEventListener("contextmenu", (ev) => ev.preventDefault());
  }

  if (fireBtn) {
    fireBtn.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      enableTouchControls();
      fireBtn.setPointerCapture(ev.pointerId);
      setFire(true);
      tryStartFromTouch();
    });
    const endFire = (ev) => {
      if (fireBtn.hasPointerCapture(ev.pointerId)) {
        fireBtn.releasePointerCapture(ev.pointerId);
      }
      setFire(false);
    };
    fireBtn.addEventListener("pointerup", endFire);
    fireBtn.addEventListener("pointercancel", endFire);
    fireBtn.addEventListener("lostpointercapture", () => setFire(false));
    fireBtn.addEventListener("contextmenu", (ev) => ev.preventDefault());
  }

  if (needsTouchControls()) enableTouchControls();
  window.addEventListener(
    "pointerdown",
    (ev) => {
      if (ev.pointerType === "touch" || ev.pointerType === "pen") {
        enableTouchControls();
      }
    },
    { passive: true }
  );
  window.addEventListener("blur", releaseTouchInput);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseTouchInput();
  });

  window.SKY_PILOT_DEBUG = {
    getState: () => state,
    startRun,
    skipToBoss: () => {
      if (state.mode !== "playing") startRun();
      state.time = currentLevel().lengthSeconds;
      state.enemies = [];
    },
    grantPickup: (kind) => applyPickup(kind),
  };

  requestAnimationFrame(loop);
})();
