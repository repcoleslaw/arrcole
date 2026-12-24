(function () {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const startBtn = document.getElementById("start-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const waveBtn = document.getElementById("wave-btn");

  const W = canvas.width;
  const H = canvas.height;
  const PAPER = "#f3f0e6";
  const INK = "#111111";
  const MAP_X = 40;
  const MAP_Y = 46;

  const keys = new Set();
  let lastTs = 0;
  let hover = { x: 0, y: 0, inside: false };
  let state = makeState(true);

  function cfg() {
    return window.ALIEN_OUTPOST;
  }

  function mapCfg() {
    return cfg().map;
  }

  function cellSize() {
    return mapCfg().cell;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function cellKey(c, r) {
    return c + "," + r;
  }

  function cellCenter(c, r) {
    const size = cellSize();
    return {
      x: MAP_X + c * size + size / 2,
      y: MAP_Y + r * size + size / 2,
    };
  }

  function pixelToCell(x, y) {
    const size = cellSize();
    const c = Math.floor((x - MAP_X) / size);
    const r = Math.floor((y - MAP_Y) / size);
    if (c < 0 || r < 0 || c >= mapCfg().cols || r >= mapCfg().rows) return null;
    return { c, r };
  }

  function makeState(preview) {
    const player = cfg().player;
    const seed = (Math.random() * 0xffffffff) >>> 0;
    const path = generatePath(seed);
    return {
      mode: preview ? "title" : "build",
      resumeMode: "build",
      seed,
      path,
      pathSet: new Set(path.map((p) => cellKey(p.c, p.r))),
      lives: player.lives,
      money: player.startMoney,
      score: 0,
      waveIndex: 0,
      spawnQueue: [],
      spawnCursor: 0,
      waveTime: 0,
      selectedId: null,
      treeOpen: false,
      hoverCell: null,
      message: "",
      messageTimer: 0,
      nextTowerId: 1,
      towers: [],
      aliens: [],
      shots: [],
      particles: [],
      treeHits: [],
      nextWaveHit: null,
    };
  }

  function generatePath(seed) {
    const cols = mapCfg().cols;
    const rows = mapCfg().rows;
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const rng = mulberry32(seed + attempt * 9973);
      const startRow = 2 + Math.floor(rng() * (rows - 4));
      const path = [{ c: 0, r: startRow }];
      const used = new Set([cellKey(0, startRow)]);
      let c = 0;
      let r = startRow;
      let guard = 0;
      let failed = false;
      while (c < cols - 1 && guard < cols * 8) {
        guard += 1;
        const options = [];
        const candidates = [
          { c: c + 1, r, w: 5 },
          { c, r: r - 1, w: 3 },
          { c, r: r + 1, w: 3 },
          { c: c - 1, r, w: 1 },
        ];
        candidates.forEach((opt) => {
          if (opt.c < 0 || opt.r < 1 || opt.c >= cols || opt.r >= rows - 1) return;
          if (used.has(cellKey(opt.c, opt.r))) return;
          if (opt.c < c && c < 2) return;
          options.push(opt);
        });
        if (!options.length) {
          failed = true;
          break;
        }
        const total = options.reduce((sum, opt) => sum + opt.w, 0);
        let pick = rng() * total;
        let chosen = options[0];
        for (let i = 0; i < options.length; i += 1) {
          pick -= options[i].w;
          if (pick <= 0) {
            chosen = options[i];
            break;
          }
        }
        c = chosen.c;
        r = chosen.r;
        path.push({ c, r });
        used.add(cellKey(c, r));
      }
      if (failed || c !== cols - 1) continue;
      if (path.length < cols + 6) continue;
      return path;
    }
    const fallback = [];
    const mid = Math.floor(rows / 2);
    let r = mid;
    for (let c = 0; c < cols; c += 1) {
      fallback.push({ c, r });
      if (c % 4 === 1 && r > 2) {
        r -= 1;
        fallback.push({ c, r });
      } else if (c % 4 === 3 && r < rows - 3) {
        r += 1;
        fallback.push({ c, r });
      }
    }
    return fallback;
  }

  function flash(text) {
    state.message = text;
    state.messageTimer = 1.5;
  }

  function burst(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 160,
        vy: (Math.random() - 0.5) * 160,
        life: 0.25 + Math.random() * 0.22,
      });
    }
  }

  function currentWave() {
    return cfg().waves[state.waveIndex];
  }

  function displayMode() {
    return state.mode === "paused" ? state.resumeMode : state.mode;
  }

  function canBuild() {
    return state.mode === "build" || state.mode === "playing" || state.mode === "upgrade";
  }

  function towerAt(c, r) {
    return state.towers.find((t) => t.c === c && t.r === r) || null;
  }

  function nodeById(id) {
    const trees = cfg().trees;
    const list = trees.rapid.concat(trees.heavy, [trees.elemental.root], trees.elemental.slow, trees.elemental.freeze, trees.elemental.burn);
    return list.find((n) => n.id === id) || null;
  }

  function ownedHas(tower, id) {
    return tower.nodes.indexOf(id) !== -1;
  }

  function towerTree(tower) {
    if (tower.nodes.some((id) => id.indexOf("rapid-") === 0)) return "rapid";
    if (tower.nodes.some((id) => id.indexOf("heavy-") === 0)) return "heavy";
    if (ownedHas(tower, "elem-0") || tower.status) return "elemental";
    return null;
  }

  function towerStats(tower) {
    const base = cfg().tower;
    const stats = {
      range: base.range,
      damage: base.damage,
      cooldown: base.cooldown,
      shots: 1,
      burst: 1,
      splash: 0,
      tankBonus: 0,
      slowMul: 1,
      slowTime: 0,
      slowAura: 0,
      freezeChance: 0,
      freezeTime: 0,
      freezeBonus: 0,
      burnDps: 0,
      burnTime: 0,
      burnSpread: false,
      projectileSpeed: base.projectileSpeed,
    };
    if (ownedHas(tower, "rapid-1")) stats.cooldown *= 0.62;
    if (ownedHas(tower, "rapid-2")) stats.range += 30;
    if (ownedHas(tower, "rapid-3")) stats.shots = 2;
    if (ownedHas(tower, "rapid-4")) stats.burst = 3;
    if (ownedHas(tower, "heavy-1")) {
      stats.damage = 4;
      stats.cooldown = 1.08;
      stats.projectileSpeed = 240;
    }
    if (ownedHas(tower, "heavy-2")) stats.splash = 30;
    if (ownedHas(tower, "heavy-3")) stats.tankBonus = 4;
    if (ownedHas(tower, "heavy-4")) {
      stats.damage = 10;
      stats.cooldown = 1.38;
      stats.splash = Math.max(stats.splash, 36);
      stats.projectileSpeed = 220;
    }
    if (ownedHas(tower, "slow-1")) {
      stats.slowMul = 0.7;
      stats.slowTime = 1.6;
    }
    if (ownedHas(tower, "slow-2")) {
      stats.slowMul = 0.48;
      stats.slowTime = 2.1;
    }
    if (ownedHas(tower, "slow-3")) stats.slowAura = 56;
    if (ownedHas(tower, "freeze-1")) {
      stats.freezeChance = 0.28;
      stats.freezeTime = 0.7;
    }
    if (ownedHas(tower, "freeze-2")) {
      stats.freezeChance = 0.42;
      stats.freezeTime = 1.2;
    }
    if (ownedHas(tower, "freeze-3")) stats.freezeBonus = 0.55;
    if (ownedHas(tower, "burn-1")) {
      stats.burnDps = 1.3;
      stats.burnTime = 2.4;
    }
    if (ownedHas(tower, "burn-2")) stats.burnDps = 2.5;
    if (ownedHas(tower, "burn-3")) stats.burnSpread = true;
    return stats;
  }

  function nodeState(tower, node, treeName, statusName) {
    if (ownedHas(tower, node.id)) return "owned";
    const committed = towerTree(tower);
    if (committed && committed !== treeName) return "locked";
    if (treeName === "elemental" && statusName && tower.status && tower.status !== statusName) {
      return "locked";
    }
    if (treeName === "rapid") {
      const idx = cfg().trees.rapid.findIndex((n) => n.id === node.id);
      if (idx > 0 && !ownedHas(tower, cfg().trees.rapid[idx - 1].id)) return "locked";
      return "open";
    }
    if (treeName === "heavy") {
      const idx = cfg().trees.heavy.findIndex((n) => n.id === node.id);
      if (idx > 0 && !ownedHas(tower, cfg().trees.heavy[idx - 1].id)) return "locked";
      return "open";
    }
    if (node.id === "elem-0") return "open";
    if (!ownedHas(tower, "elem-0")) return "locked";
    const branch = cfg().trees.elemental[statusName];
    const idx = branch.findIndex((n) => n.id === node.id);
    if (idx > 0 && !ownedHas(tower, branch[idx - 1].id)) return "locked";
    return "open";
  }

  function tryPlace(c, r) {
    if (!canBuild()) return false;
    if (state.pathSet.has(cellKey(c, r))) {
      flash("PATH BLOCKED");
      return false;
    }
    if (towerAt(c, r)) {
      flash("CELL TAKEN");
      return false;
    }
    const cost = cfg().tower.cost;
    if (state.money < cost) {
      flash("NEED $" + cost);
      return false;
    }
    const pos = cellCenter(c, r);
    state.money -= cost;
    state.towers.push({
      id: state.nextTowerId,
      c,
      r,
      x: pos.x,
      y: pos.y,
      nodes: [],
      status: null,
      cooldown: 0,
      burstLeft: 0,
      aim: 0,
    });
    state.nextTowerId += 1;
    flash("TURRET SET");
    return true;
  }

  function buyNode(tower, nodeId) {
    const node = nodeById(nodeId);
    if (!tower || !node) return false;
    let treeName = "elemental";
    let statusName = null;
    if (nodeId.indexOf("rapid-") === 0) treeName = "rapid";
    else if (nodeId.indexOf("heavy-") === 0) treeName = "heavy";
    else if (nodeId.indexOf("slow-") === 0) statusName = "slow";
    else if (nodeId.indexOf("freeze-") === 0) statusName = "freeze";
    else if (nodeId.indexOf("burn-") === 0) statusName = "burn";
    const status = nodeState(tower, node, treeName, statusName);
    if (status === "owned") {
      flash("ALREADY OWNED");
      return false;
    }
    if (status !== "open") {
      flash("NODE LOCKED");
      return false;
    }
    if (state.money < node.cost) {
      flash("NEED $" + node.cost);
      return false;
    }
    state.money -= node.cost;
    tower.nodes.push(node.id);
    if (statusName) tower.status = statusName;
    flash(node.name);
    return true;
  }

  function buildSpawnQueue(wave) {
    const queue = [];
    let t = 0.35;
    wave.groups.forEach((group) => {
      for (let i = 0; i < group.count; i += 1) {
        queue.push({ at: t, type: group.type });
        t += group.gap;
      }
      t += 0.7;
    });
    return queue;
  }

  function spawnAlien(type) {
    const spec = cfg().aliens[type];
    if (!spec || !state.path.length) return;
    const start = cellCenter(state.path[0].c, state.path[0].r);
    state.aliens.push({
      type,
      x: start.x - cellSize(),
      y: start.y,
      w: spec.width,
      h: spec.height,
      hp: spec.hp,
      maxHp: spec.hp,
      speed: spec.speed,
      bounty: spec.bounty,
      leak: spec.leak,
      waypoint: 0,
      offset: (Math.random() - 0.5) * 10,
      slowTimer: 0,
      slowMul: 1,
      freezeTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      burnSpread: false,
      hitFlash: 0,
    });
  }

  function startRun() {
    const keepPreview = state.mode === "title";
    const previewPath = state.path;
    const previewSeed = state.seed;
    state = makeState(false);
    if (keepPreview) {
      state.seed = previewSeed;
      state.path = previewPath;
      state.pathSet = new Set(previewPath.map((p) => cellKey(p.c, p.r)));
    }
    state.mode = "build";
    flash("PLACE TURRETS");
    canvas.focus();
  }

  function startWave() {
    if (state.mode !== "build" && state.mode !== "upgrade") return;
    if (state.waveIndex >= cfg().waves.length) return;
    state.treeOpen = false;
    state.selectedId = null;
    state.mode = "playing";
    state.spawnQueue = buildSpawnQueue(currentWave());
    state.spawnCursor = 0;
    state.waveTime = 0;
    state.aliens = [];
    state.shots = [];
    flash("WAVE " + currentWave().id);
  }

  function finishWave() {
    if (state.waveIndex >= cfg().waves.length - 1) {
      state.mode = "won";
      state.message = "SECTOR CLEAR";
      return;
    }
    state.waveIndex += 1;
    state.mode = "upgrade";
    state.treeOpen = false;
    flash("UPGRADE TOWERS");
  }

  function loseLife(amount) {
    state.lives = Math.max(0, state.lives - amount);
    if (state.lives <= 0) {
      state.lives = 0;
      state.mode = "dead";
      state.message = "OUTPOST LOST";
    }
  }

  function pathPoint(alien) {
    const path = state.path;
    const i = clamp(alien.waypoint, 0, path.length - 1);
    const a = cellCenter(path[i].c, path[i].r);
    const next = path[Math.min(i + 1, path.length - 1)];
    const b = cellCenter(next.c, next.r);
    return { a, b };
  }

  function moveAlien(alien, dt) {
    if (alien.freezeTimer > 0) return;
    const path = state.path;
    if (alien.waypoint >= path.length - 1) {
      const end = cellCenter(path[path.length - 1].c, path[path.length - 1].r);
      const dx = end.x + cellSize() - alien.x;
      const dy = end.y - alien.y;
      const dist = Math.hypot(dx, dy);
      const step = alien.speed * alien.slowMul * dt;
      if (dist <= step) {
        alien.hp = 0;
        alien.leaked = true;
        loseLife(alien.leak);
        burst(alien.x, alien.y, 8);
      } else {
        alien.x += (dx / dist) * step;
        alien.y += (dy / dist) * step;
      }
      return;
    }
    const pts = pathPoint(alien);
    const dx = pts.b.x - alien.x;
    const dy = pts.b.y - alien.y;
    const dist = Math.hypot(dx, dy) || 1;
    const step = alien.speed * (alien.slowTimer > 0 ? alien.slowMul : 1) * dt;
    const nx = -dy / dist;
    const ny = dx / dist;
    if (dist <= step + 1.5) {
      alien.waypoint += 1;
      alien.x = pts.b.x + nx * alien.offset;
      alien.y = pts.b.y + ny * alien.offset;
    } else {
      alien.x += (dx / dist) * step;
      alien.y += (dy / dist) * step;
      alien.x += nx * alien.offset * 0.04;
      alien.y += ny * alien.offset * 0.04;
    }
  }

  function pickTarget(tower, range) {
    let best = null;
    let bestProg = -1;
    state.aliens.forEach((alien) => {
      if (alien.hp <= 0) return;
      const d = Math.hypot(alien.x - tower.x, alien.y - tower.y);
      if (d > range) return;
      const prog = alien.waypoint + 1 - Math.hypot(alien.x - tower.x, alien.y - tower.y) / 1000;
      if (prog > bestProg) {
        bestProg = prog;
        best = alien;
      }
    });
    return best;
  }

  function fireTower(tower) {
    const stats = towerStats(tower);
    const target = pickTarget(tower, stats.range);
    if (!target) return;
    tower.aim = Math.atan2(target.y - tower.y, target.x - tower.x);
    const count = stats.shots;
    for (let i = 0; i < count; i += 1) {
      const spread = count === 1 ? 0 : (i === 0 ? -0.12 : 0.12);
      const ang = tower.aim + spread;
      state.shots.push({
        x: tower.x + Math.cos(ang) * 12,
        y: tower.y + Math.sin(ang) * 12,
        vx: Math.cos(ang) * stats.projectileSpeed,
        vy: Math.sin(ang) * stats.projectileSpeed,
        targetId: target,
        damage: stats.damage,
        splash: stats.splash,
        tankBonus: stats.tankBonus,
        slowMul: stats.slowMul,
        slowTime: stats.slowTime,
        freezeChance: stats.freezeChance,
        freezeTime: stats.freezeTime,
        freezeBonus: stats.freezeBonus,
        burnDps: stats.burnDps,
        burnTime: stats.burnTime,
        burnSpread: stats.burnSpread,
        speed: stats.projectileSpeed,
        w: stats.splash ? 7 : 4,
        h: stats.splash ? 7 : 4,
      });
    }
  }

  function applyHit(alien, shot) {
    if (alien.hp <= 0) return;
    let dmg = shot.damage;
    if (alien.type === "tank") dmg += shot.tankBonus;
    if (alien.freezeTimer > 0 && shot.freezeBonus) dmg *= 1 + shot.freezeBonus;
    alien.hp -= dmg;
    alien.hitFlash = 0.12;
    if (shot.slowTime > 0) {
      alien.slowTimer = Math.max(alien.slowTimer, shot.slowTime);
      alien.slowMul = Math.min(alien.slowMul, shot.slowMul);
    }
    if (shot.freezeChance > 0 && Math.random() < shot.freezeChance) {
      alien.freezeTimer = Math.max(alien.freezeTimer, shot.freezeTime);
    }
    if (shot.burnTime > 0) {
      alien.burnTimer = Math.max(alien.burnTimer, shot.burnTime);
      alien.burnDps = Math.max(alien.burnDps, shot.burnDps);
      alien.burnSpread = alien.burnSpread || shot.burnSpread;
    }
    burst(alien.x, alien.y, 3);
    if (alien.hp <= 0) {
      state.money += alien.bounty;
      state.score += alien.bounty * 10;
      burst(alien.x, alien.y, 9);
      if (alien.burnSpread) spreadBurn(alien);
    }
  }

  function spreadBurn(source) {
    let nearest = null;
    let best = 46;
    state.aliens.forEach((alien) => {
      if (alien === source || alien.hp <= 0) return;
      const d = Math.hypot(alien.x - source.x, alien.y - source.y);
      if (d < best) {
        best = d;
        nearest = alien;
      }
    });
    if (!nearest) return;
    nearest.burnTimer = Math.max(nearest.burnTimer, source.burnTimer || 2);
    nearest.burnDps = Math.max(nearest.burnDps, source.burnDps);
    nearest.burnSpread = true;
  }

  function update(dt) {
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    state.particles.forEach((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    });
    state.particles = state.particles.filter((pt) => pt.life > 0);

    if (state.mode !== "playing") return;

    state.waveTime += dt;
    while (
      state.spawnCursor < state.spawnQueue.length &&
      state.spawnQueue[state.spawnCursor].at <= state.waveTime
    ) {
      spawnAlien(state.spawnQueue[state.spawnCursor].type);
      state.spawnCursor += 1;
    }

    state.towers.forEach((tower) => {
      const stats = towerStats(tower);
      tower.cooldown = Math.max(0, tower.cooldown - dt);
      if (stats.slowAura > 0) {
        state.aliens.forEach((alien) => {
          if (alien.hp <= 0) return;
          if (Math.hypot(alien.x - tower.x, alien.y - tower.y) <= stats.slowAura) {
            alien.slowTimer = Math.max(alien.slowTimer, 0.2);
            alien.slowMul = Math.min(alien.slowMul, 0.62);
          }
        });
      }
      if (tower.burstLeft > 0 && tower.cooldown <= 0) {
        fireTower(tower);
        tower.burstLeft -= 1;
        tower.cooldown = tower.burstLeft > 0 ? 0.08 : stats.cooldown;
      } else if (tower.cooldown <= 0) {
        const target = pickTarget(tower, stats.range);
        if (target) {
          fireTower(tower);
          if (stats.burst > 1) {
            tower.burstLeft = stats.burst - 1;
            tower.cooldown = 0.08;
          } else {
            tower.cooldown = stats.cooldown;
          }
        }
      }
    });

    state.shots.forEach((shot) => {
      const target = shot.targetId;
      if (target && target.hp > 0) {
        const ang = Math.atan2(target.y - shot.y, target.x - shot.x);
        shot.vx = Math.cos(ang) * shot.speed;
        shot.vy = Math.sin(ang) * shot.speed;
      }
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
    });

    state.shots = state.shots.filter((shot) => {
      const target = shot.targetId;
      if (target && target.hp > 0 && Math.hypot(target.x - shot.x, target.y - shot.y) < 10) {
        if (shot.splash > 0) {
          state.aliens.forEach((alien) => {
            if (alien.hp > 0 && Math.hypot(alien.x - target.x, alien.y - target.y) <= shot.splash) {
              applyHit(alien, shot);
            }
          });
        } else {
          applyHit(target, shot);
        }
        return false;
      }
      return shot.x > -20 && shot.y > -20 && shot.x < W + 20 && shot.y < H + 20;
    });

    state.aliens.forEach((alien) => {
      if (alien.hp <= 0) return;
      alien.hitFlash = Math.max(0, alien.hitFlash - dt);
      alien.freezeTimer = Math.max(0, alien.freezeTimer - dt);
      alien.slowTimer = Math.max(0, alien.slowTimer - dt);
      if (alien.slowTimer <= 0) alien.slowMul = 1;
      if (alien.burnTimer > 0) {
        alien.burnTimer -= dt;
        alien.hp -= alien.burnDps * dt;
        if (alien.hp <= 0) {
          state.money += alien.bounty;
          state.score += alien.bounty * 10;
          burst(alien.x, alien.y, 8);
          if (alien.burnSpread) spreadBurn(alien);
        }
      }
      moveAlien(alien, dt);
    });

    state.aliens = state.aliens.filter((alien) => alien.hp > 0 && !alien.leaked);

    if (state.mode !== "playing") return;
    if (state.spawnCursor >= state.spawnQueue.length && state.aliens.length === 0) {
      finishWave();
    }
  }

  function drawAlien(alien) {
    ctx.save();
    ctx.translate(Math.round(alien.x), Math.round(alien.y));
    ctx.fillStyle = alien.hitFlash > 0 ? INK : PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(-alien.w / 2, -alien.h / 2, alien.w, alien.h);
    ctx.strokeRect(-alien.w / 2, -alien.h / 2, alien.w, alien.h);
    ctx.fillStyle = INK;
    ctx.fillRect(-alien.w / 2 - 3, -2, 3, 3);
    ctx.fillRect(alien.w / 2, -2, 3, 3);
    ctx.fillRect(-2, -alien.h / 2 - 4, 4, 4);
    if (alien.freezeTimer > 0) {
      ctx.strokeRect(-alien.w / 2 - 3, -alien.h / 2 - 3, alien.w + 6, alien.h + 6);
    }
    if (alien.slowTimer > 0) {
      ctx.fillRect(-6, alien.h / 2 + 2, 12, 2);
    }
    if (alien.burnTimer > 0) {
      ctx.fillRect(-2, -alien.h / 2 - 8, 4, 4);
    }
    const pct = clamp(alien.hp / alien.maxHp, 0, 1);
    ctx.fillStyle = INK;
    ctx.fillRect(-alien.w / 2, alien.h / 2 + 5, alien.w, 2);
    ctx.fillStyle = PAPER;
    ctx.fillRect(-alien.w / 2, alien.h / 2 + 5, alien.w * pct, 2);
    ctx.restore();
  }

  function drawTower(tower, ghost) {
    const tree = tower.nodes ? towerTree(tower) : null;
    ctx.save();
    ctx.translate(Math.round(tower.x), Math.round(tower.y));
    ctx.globalAlpha = ghost ? 0.45 : 1;
    ctx.fillStyle = INK;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.fillStyle = PAPER;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.save();
    ctx.rotate(tower.aim || 0);
    ctx.fillStyle = INK;
    if (tree === "rapid") {
      ctx.fillRect(4, -2, 16, 3);
    } else if (tree === "heavy") {
      ctx.fillRect(3, -5, 16, 10);
    } else if (tree === "elemental") {
      ctx.fillRect(4, -3, 14, 6);
      ctx.fillStyle = PAPER;
      if (tower.status === "slow") ctx.fillRect(9, -1, 5, 2);
      else if (tower.status === "freeze") ctx.fillRect(8, -2, 6, 4);
      else if (tower.status === "burn") ctx.fillRect(10, -5, 3, 10);
      else ctx.fillRect(9, -1, 4, 3);
    } else {
      ctx.fillRect(4, -2, 12, 4);
    }
    ctx.restore();
    ctx.restore();
  }

  function drawHud() {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, W, 38);
    ctx.fillStyle = PAPER;
    ctx.font = "12px Courier New, monospace";
    ctx.textAlign = "left";
    ctx.fillText("LIVES " + state.lives, 12, 16);
    ctx.fillText("CASH $" + state.money, 12, 31);
    ctx.textAlign = "right";
    ctx.fillText("SCORE " + state.score, W - 12, 16);
    const wave = currentWave();
    const mode = displayMode();
    const label =
      mode === "upgrade"
        ? "UPGRADE  NEXT " + (wave ? wave.id : "--")
        : "WAVE " + (wave ? wave.id + " " + wave.name.toUpperCase() : "--");
    ctx.fillText(label, W - 12, 31);
  }

  function drawMap() {
    const cols = mapCfg().cols;
    const rows = mapCfg().rows;
    const size = cellSize();
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = INK;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if ((c + r) % 2 === 0) ctx.fillRect(MAP_X + c * size + 2, MAP_Y + r * size + 2, 2, 2);
      }
    }
    ctx.strokeStyle = "rgba(17,17,17,0.18)";
    ctx.lineWidth = 1;
    for (let c = 0; c <= cols; c += 1) {
      ctx.beginPath();
      ctx.moveTo(MAP_X + c * size, MAP_Y);
      ctx.lineTo(MAP_X + c * size, MAP_Y + rows * size);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r += 1) {
      ctx.beginPath();
      ctx.moveTo(MAP_X, MAP_Y + r * size);
      ctx.lineTo(MAP_X + cols * size, MAP_Y + r * size);
      ctx.stroke();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 18;
    ctx.lineJoin = "miter";
    ctx.lineCap = "square";
    ctx.beginPath();
    state.path.forEach((cell, i) => {
      const p = cellCenter(cell.c, cell.r);
      if (i === 0) ctx.moveTo(p.x - size, p.y);
      ctx.lineTo(p.x, p.y);
      if (i === state.path.length - 1) ctx.lineTo(p.x + size, p.y);
    });
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = "10px Courier New, monospace";
    ctx.textAlign = "center";
    const start = cellCenter(state.path[0].c, state.path[0].r);
    const end = cellCenter(state.path[state.path.length - 1].c, state.path[state.path.length - 1].r);
    ctx.fillText("IN", start.x - size, start.y - 14);
    ctx.fillText("OUT", end.x + size, end.y - 14);
  }

  function drawOverlay(title, sub) {
    ctx.fillStyle = "rgba(17,17,17,0.72)";
    ctx.fillRect(80, H / 2 - 70, W - 160, 140);
    ctx.fillStyle = PAPER;
    ctx.textAlign = "center";
    ctx.font = "20px Courier New, monospace";
    ctx.fillText(title, W / 2, H / 2 - 18);
    ctx.font = "13px Courier New, monospace";
    ctx.fillText(sub, W / 2, H / 2 + 16);
  }

  function drawTreeNode(x, y, w, h, node, status) {
    state.treeHits.push({ x, y, w, h, id: node.id });
    if (status === "owned") {
      ctx.fillStyle = PAPER;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = INK;
    } else if (status === "locked") {
      ctx.strokeStyle = "rgba(243,240,230,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = "rgba(243,240,230,0.4)";
    } else {
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = PAPER;
    }
    ctx.font = "10px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.fillText(node.name, x + w / 2, y + Math.floor(h / 2) - 2);
    ctx.fillText("$" + node.cost, x + w / 2, y + Math.floor(h / 2) + 12);
  }

  function drawSkillTree(tower) {
    state.treeHits = [];
    ctx.fillStyle = "#111111";
    ctx.fillRect(0, 38, W, H - 38);
    ctx.fillStyle = PAPER;
    ctx.font = "14px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.fillText("TOWER SKILL TREE", W / 2, 72);
    ctx.font = "11px Courier New, monospace";
    ctx.fillText("BUY A NODE    FIRST PICK LOCKS THE OTHER TREES    CLICK OUTSIDE TO CLOSE", W / 2, 90);

    const columns = [
      { name: "RAPID", x: 40, tree: "rapid", nodes: cfg().trees.rapid },
      { name: "HEAVY", x: 196, tree: "heavy", nodes: cfg().trees.heavy },
    ];
    columns.forEach((col) => {
      ctx.fillStyle = PAPER;
      ctx.textAlign = "center";
      ctx.font = "12px Courier New, monospace";
      ctx.fillText(col.name, col.x + 66, 114);
      col.nodes.forEach((node, i) => {
        const y = 126 + i * 78;
        if (i > 0) {
          ctx.strokeStyle = PAPER;
          ctx.beginPath();
          ctx.moveTo(col.x + 66, y - 16);
          ctx.lineTo(col.x + 66, y);
          ctx.stroke();
        }
        drawTreeNode(col.x, y, 132, 52, node, nodeState(tower, node, col.tree, null));
      });
    });

    const ex = 368;
    ctx.fillStyle = PAPER;
    ctx.font = "12px Courier New, monospace";
    ctx.fillText("ELEMENTAL", ex + 156, 114);
    const root = cfg().trees.elemental.root;
    drawTreeNode(ex + 90, 126, 132, 44, root, nodeState(tower, root, "elemental", null));

    ["slow", "freeze", "burn"].forEach((status, i) => {
      const x = ex + i * 104;
      ctx.strokeStyle = PAPER;
      ctx.beginPath();
      ctx.moveTo(ex + 156, 170);
      ctx.lineTo(x + 48, 188);
      ctx.stroke();
      ctx.fillStyle = PAPER;
      ctx.font = "10px Courier New, monospace";
      ctx.fillText(status.toUpperCase(), x + 48, 202);
      cfg().trees.elemental[status].forEach((node, rank) => {
        const y = 210 + rank * 70;
        if (rank > 0) {
          ctx.strokeStyle = PAPER;
          ctx.beginPath();
          ctx.moveTo(x + 48, y - 16);
          ctx.lineTo(x + 48, y);
          ctx.stroke();
        }
        drawTreeNode(x, y, 96, 48, node, nodeState(tower, node, "elemental", status));
      });
    });
  }

  function draw() {
    drawMap();
    if (state.mode !== "title") drawHud();

    if (hover.inside && canBuild() && !state.treeOpen) {
      const cell = pixelToCell(hover.x, hover.y);
      if (cell) {
        const size = cellSize();
        const occupied = state.pathSet.has(cellKey(cell.c, cell.r)) || towerAt(cell.c, cell.r);
        ctx.strokeStyle = occupied ? "rgba(17,17,17,0.35)" : INK;
        ctx.lineWidth = 2;
        ctx.strokeRect(MAP_X + cell.c * size + 2, MAP_Y + cell.r * size + 2, size - 4, size - 4);
        if (!occupied) {
          const pos = cellCenter(cell.c, cell.r);
          drawTower({ x: pos.x, y: pos.y, nodes: [], status: null, aim: 0 }, true);
          ctx.strokeStyle = "rgba(17,17,17,0.45)";
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, cfg().tower.range, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    state.towers.forEach((tower) => {
      drawTower(tower, false);
      if (!state.treeOpen && (state.selectedId === tower.id || displayMode() === "upgrade")) {
        ctx.strokeStyle = "rgba(17,17,17,0.4)";
        ctx.beginPath();
        ctx.arc(tower.x, tower.y, towerStats(tower).range, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    state.aliens.forEach(drawAlien);
    state.shots.forEach((shot) => {
      ctx.fillStyle = INK;
      ctx.fillRect(shot.x - shot.w / 2, shot.y - shot.h / 2, shot.w, shot.h);
    });
    state.particles.forEach((pt) => {
      ctx.fillStyle = INK;
      ctx.fillRect(pt.x, pt.y, 3, 3);
    });

    state.nextWaveHit = null;
    if (!state.treeOpen && (displayMode() === "build" || displayMode() === "upgrade")) {
      const label = state.mode === "build" ? "START WAVE" : "NEXT WAVE";
      const bw = 132;
      const bh = 28;
      const bx = W - bw - 16;
      const by = H - bh - 12;
      state.nextWaveHit = { x: bx, y: by, w: bw, h: bh };
      ctx.fillStyle = INK;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = PAPER;
      ctx.font = "12px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText(label, bx + bw / 2, by + 18);
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      ctx.fillText(
        displayMode() === "upgrade" ? "CLICK A TOWER TO UPGRADE" : "PLACE TURRETS, THEN START",
        16,
        H - 20
      );
    }

    if (state.message && state.messageTimer > 0 && state.mode !== "title" && !state.treeOpen) {
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.font = "14px Courier New, monospace";
      ctx.fillText(state.message, W / 2, 56);
    }

    if (state.treeOpen) {
      const tower = state.towers.find((t) => t.id === state.selectedId);
      if (tower) drawSkillTree(tower);
      else state.treeOpen = false;
    }

    if (state.mode === "title") {
      drawOverlay("ALIEN OUTPOST", "PRESS ENTER OR SPACE");
    } else if (state.mode === "paused") {
      drawOverlay("PAUSED", "PRESS P TO RESUME");
    } else if (state.mode === "dead") {
      drawOverlay("OUTPOST LOST", "PRESS ENTER TO RETRY");
    } else if (state.mode === "won") {
      drawOverlay("SECTOR CLEAR", "SCORE " + state.score);
    }
  }

  function loop(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state.mode === "paused") {
      state.mode = state.resumeMode;
      return;
    }
    if (state.mode === "playing" || state.mode === "build" || state.mode === "upgrade") {
      state.resumeMode = state.mode;
      state.mode = "paused";
    }
  }

  function canvasPoint(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) * W) / rect.width,
      y: ((ev.clientY - rect.top) * H) / rect.height,
    };
  }

  function hitRect(pt, rect) {
    return rect && pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  function onCanvasClick(ev) {
    canvas.focus();
    const pt = canvasPoint(ev);
    if (state.mode === "title" || state.mode === "dead" || state.mode === "won") {
      startRun();
      return;
    }
    if (state.mode === "paused") return;

    if (state.treeOpen) {
      const hit = state.treeHits.find((node) => hitRect(pt, node));
      if (hit) {
        const tower = state.towers.find((t) => t.id === state.selectedId);
        buyNode(tower, hit.id);
        return;
      }
      state.treeOpen = false;
      return;
    }

    if (hitRect(pt, state.nextWaveHit)) {
      startWave();
      return;
    }

    const cell = pixelToCell(pt.x, pt.y);
    if (!cell) return;
    const existing = towerAt(cell.c, cell.r);
    if (existing && state.mode === "upgrade") {
      state.selectedId = existing.id;
      state.treeOpen = true;
      return;
    }
    tryPlace(cell.c, cell.r);
  }

  window.addEventListener("keydown", (ev) => {
    if ([" ", "Spacebar", "Enter"].includes(ev.key)) ev.preventDefault();
    keys.add(ev.key);
    if (ev.repeat) return;
    if (ev.key === "Enter" || ev.key === " ") {
      if (state.mode === "title" || state.mode === "dead" || state.mode === "won") startRun();
      else if (state.mode === "build" || state.mode === "upgrade") startWave();
    }
    if (ev.key === "n" || ev.key === "N") startWave();
    if (ev.key === "p" || ev.key === "P") togglePause();
  });
  window.addEventListener("keyup", (ev) => keys.delete(ev.key));

  startBtn.addEventListener("mousedown", (ev) => ev.preventDefault());
  pauseBtn.addEventListener("mousedown", (ev) => ev.preventDefault());
  waveBtn.addEventListener("mousedown", (ev) => ev.preventDefault());
  startBtn.addEventListener("click", () => {
    startRun();
    canvas.focus();
  });
  pauseBtn.addEventListener("click", () => {
    togglePause();
    canvas.focus();
  });
  waveBtn.addEventListener("click", () => {
    startWave();
    canvas.focus();
  });

  canvas.addEventListener("mousemove", (ev) => {
    const pt = canvasPoint(ev);
    hover = { x: pt.x, y: pt.y, inside: true };
  });
  canvas.addEventListener("mouseleave", () => {
    hover.inside = false;
  });
  canvas.addEventListener("click", onCanvasClick);

  window.ALIEN_OUTPOST_DEBUG = {
    getState: () => state,
    startRun,
    startWave,
    giveMoney: (n) => {
      state.money += n;
    },
    placeTower: (c, r) => tryPlace(c, r),
    buyNode: (towerId, nodeId) => {
      const tower = state.towers.find((t) => t.id === towerId) || state.towers[0];
      return buyNode(tower, nodeId);
    },
    killAll: () => {
      state.aliens.forEach((alien) => {
        if (alien.hp > 0) {
          state.money += alien.bounty;
          alien.hp = 0;
        }
      });
      state.aliens = [];
      state.spawnCursor = state.spawnQueue.length;
    },
    leakOne: () => {
      if (!state.aliens.length) spawnAlien("runner");
      const alien = state.aliens[0];
      if (!alien) return;
      alien.hp = 0;
      alien.leaked = true;
      loseLife(alien.leak);
    },
    skipToUpgrade: () => {
      if (state.mode === "title" || state.mode === "dead" || state.mode === "won") startRun();
      if (state.mode === "build") startWave();
      state.aliens = [];
      state.spawnCursor = state.spawnQueue.length;
      finishWave();
    },
    forceWin: () => {
      if (state.mode === "title") startRun();
      state.waveIndex = cfg().waves.length - 1;
      state.mode = "playing";
      finishWave();
    },
    forceLose: () => {
      if (state.mode === "title") startRun();
      state.lives = 0;
      state.mode = "dead";
      state.message = "OUTPOST LOST";
    },
    getPath: () => state.path.slice(),
  };

  requestAnimationFrame(loop);
})();
