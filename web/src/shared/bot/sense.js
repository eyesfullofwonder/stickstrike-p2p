// Phase 1 (Sense): initialize per-bot state, build/cache nav graph, detect floor/hazards, create ctx.
import {
  getSolidPlatforms, hasSolidPlatformAt, isPointOverPlatform,
  hasSpikeNear, hasLowCeilingAbove, getGravReachMult, isThinPlat, hasBounceAt, isInOwnBase
} from "./geometry.js";
import {
  BOUNCE_LAND_SNAP, getBounceCap, getJumpCap, getPlatformIndexAt, buildNavGraph, findFirstPathEdge, makeDiagClimbPlan
} from "./nav.js";
import { DIFF_CFG, PERK_PROFILES, pickArchetypeForPerk, getWeaponCfg } from "./config.js";
import { getBakedNavGraph } from "./map_nav.js";

export function senseBot(bot, room, now) {
  const ctx = {
    bot, room, now,
    left: false, right: false, jump: false, crouch: false, dash: false,
    shoot: false, throwWep: false, isDiscardThrow: false, triggerEmote: null,
    incomingThreat: null, urgentMove: false, iceBreakAim: null, discardAimAngle: null,
    enemyOnScreen: false, enemyVisible: false
  };
  if (!bot || bot.isDead || bot.isSpectator) return;
  const stage = room.currentStage;
  if (!stage) return;

  const botDiff = bot.botDifficulty || room.botDifficulty || "normal";
  const cfg = DIFF_CFG[botDiff] || DIFF_CFG.normal;
  const prof = PERK_PROFILES[bot.perk] || PERK_PROFILES.none;
  const isOneHp = stage.mutator === "one_hp";
  const effDodge = Math.min(0.96, cfg.dodgeChance * prof.dodgeMult + (isOneHp ? 0.25 : 0));
  const hasOverdrive = (bot.buffOverdriveDashes || 0) > 0;
  const effDash = Math.min(0.95, cfg.dashChance * prof.dashMult * (hasOverdrive ? 2.4 : 1));

  if (!bot._ai) {
    bot._ai = {
      aimAngle: 0,
      archetype: pickArchetypeForPerk(bot.perk),
      lastCombatAt: now,
      lastHp: bot.health || 100,
      skirmishShots: 0,
      repositionUntil: 0,
      repositionDir: Math.random() < 0.5 ? -1 : 1,
      lastKills: bot.kills || 0,
      emoteUntil: 0,
      emoteCdUntil: 0,
      campUntil: 0,
      campCdUntil: 0,
      watchUntil: 0,
      watchCdUntil: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      nextStrafeAt: now + 900 + Math.random() * 900,
      stuckTicks: 0,
      lastX: bot.x || 0,
      idleTicks: 0,
      lastPosX: bot.x || 0,
      lastPosY: bot.y || 0,
      ignorePickupUntil: 0,
      ignorePickupKey: null,
      pickupStuckTicks: 0,
      lastPickupRef: null,
      hadCrateTarget: false,
      crateBreakNoJumpUntil: 0,
      discardedType: null,
      discardedUntil: 0,
      navEdge: null,
      navNextAt: 0,
      navGoalIdx: -1,
      navStartIdx: -1,
      navEdgeSince: 0,
      badEdges: new Map(),
      failedJumps: new Map(),
      lastJumpMeta: null,
      altTargetId: null,
      altTargetUntil: 0,
      blockedDir: 0,
      blockedPlat: null,
      blockedX: 0,
      blockedAt: 0,
      combatMode: "hold",
      meleeMoving: false,
      moveXActive: false,
      intent: "wander",
      intentUntil: 0,
      enemyCommitUntil: 0,
      wanderPauseUntil: 0,
      lastEnemyId: null,
      spottedEnemyId: null,
      spottedAt: 0,
      prevCanSee: false,
      seenThreats: new WeakMap(),
      capsuleReads: new WeakMap(),
      chargeReleaseUntil: 0,
      dashCdUntil: 0,
      dodgeCdUntil: 0,
      nextJumpAt: 0,
      dropCommitUntil: 0,
      swapCdUntil: 0,
      crossUntil: 0,
      crossDir: 0,
      crossTargetY: 0,
      climbBackX: 0,
      climbBackAt: 0,
      climbBackUntil: 0,
      climbHopDir: 0,
      climbCommitX: 0,
      climbCommitY: 0,
      climbCommitUntil: 0,
      climbSideDir: 0,
      climbSideUntil: 0,
      wallKickDir: 0,
      wallKickUntil: 0,
      bounceFlight: null,
      diagClimb: null,
      diagCdUntil: 0,
      bounceEscDir: 0,
      bounceEscUntil: 0,
      bounceEscPadX: 0,
      bounceEscPadW: 0,
      bounceAvoidUntil: 0,
      bounceLoopCount: 0,
      lastPadIdx: -1,
      lastPadBounceAt: 0,
      lastBounceAt: 0,
      floorPlat: null,
      jitterPhase: Math.random() * 100,
      routeSeed: 1 + Math.floor(Math.random() * 100000),
      laneOffset: Math.floor(Math.random() * 3),
      lastRoundTicks: 0,
      wanderX: (stage.width || 1600) * (0.25 + Math.random() * 0.5),
      nextWanderAt: now + 2200
    };
  }
  const ai = bot._ai;
  if (!ai.capsuleReads) ai.capsuleReads = new WeakMap();
  if (hasOverdrive && ai.dashCdUntil > now + 260) {
    ai.dashCdUntil = now + 260;
  }
  const curRoundTicks = room._roundTicks || 0;
  const isNewRound = curRoundTicks < (ai.lastRoundTicks || 0);
  if (ai.stageRef !== stage || isNewRound) {
    ai.stageRef = stage;
    ai.routeSeed = 1 + Math.floor(Math.random() * 100000);
    ai.laneOffset = Math.floor(Math.random() * 3);
    ai.navEdge = null;
    ai.navGoalIdx = -1;
    ai.navStartIdx = -1;
    ai.navEdgeSince = 0;
    ai.badEdges.clear();
    if (ai.failedJumps) ai.failedJumps.clear();
    else ai.failedJumps = new Map();
    ai.lastJumpMeta = null;
    ai.ignorePickupUntil = 0;
    ai.ignorePickupKey = null;
    ai.pickupStuckTicks = 0;
    ai.lastPickupRef = null;
    ai.hadCrateTarget = false;
    ai.crateBreakNoJumpUntil = 0;
    ai.discardedType = null;
    ai.discardedUntil = 0;
    ai.cachedPickup = null;
    ai.pickupRecalcAt = 0;
    ai.altTargetId = null;
    ai.altTargetUntil = 0;
    ai.blockedDir = 0;
    ai.blockedPlat = null;
    ai.blockedX = 0;
    ai.blockedAt = 0;
    ai.combatMode = "hold";
    ai.meleeMoving = false;
    ai.moveXActive = false;
    ai.intent = "wander";
    ai.intentUntil = 0;
    ai.enemyCommitUntil = 0;
    ai.wanderPauseUntil = 0;
    ai.lastEnemyId = null;
    ai.dropCommitUntil = 0;
    ai.emoteUntil = 0;
    ai.campUntil = 0;
    ai.watchUntil = 0;
    ai.bounceFlight = null;
    ai.bounceEscDir = 0;
    ai.bounceEscUntil = 0;
    ai.bounceAvoidUntil = 0;
    ai.bounceLoopCount = 0;
    ai.lastPadIdx = -1;
    ai.lastPadBounceAt = 0;
    ai.lastBounceAt = 0;
    ai.floorPlat = null;
    ai.climbCommitUntil = 0;
    ai.diagClimb = null;
    ai.diagCdUntil = 0;
  } else if (ai.badEdges.size > 24) {
    for (const [k, exp] of ai.badEdges) {
      if (now >= exp) ai.badEdges.delete(k);
    }
  }
  if (ai.failedJumps && ai.failedJumps.size > 24) {
    for (const [k, rec] of ai.failedJumps) {
      if (now >= (rec && rec.until ? rec.until : 0)) ai.failedJumps.delete(k);
    }
  }
  ai.lastRoundTicks = curRoundTicks;
  const curKills = bot.kills || 0;
  let justKilled = false;
  if (curKills < (ai.lastKills || 0)) {
    ai.lastKills = curKills;
  } else if (curKills > (ai.lastKills || 0)) {
    justKilled = true;
    ai.lastKills = curKills;
  }
  const bw = bot.w || (bot.isJuggernaut ? 48 : 32);
  const bh = bot.h || (bot.isJuggernaut ? 84 : 50);
  const cx = (bot.x || 0) + bw * 0.5;
  const cy = (bot.y || 0) + bh * 0.48;
  const feetY = (bot.y || 0) + bh;
  const worldW = stage.width || room.worldW || 1600;
  const worldH = stage.height || room.worldH || 800;
  const isDontJump = stage.mutator === "dont_jump" || stage.id === "dont_jump";
  const hasAirJump = (bot._jumpCount || 0) < 2 + (bot.extraJumps || 0);
  const curWType = bot.weapon ? bot.weapon.type : null;
  // Clear intent/pickup locks immediately when a weapon is picked up or dropped so bots don't pause afterwards.
  if (ai._prevWepType !== curWType) {
    ai._prevWepType = curWType;
    ai.intentUntil = 0;
    ai.pickupRecalcAt = 0;
    ai.cachedPickup = null;
    ai.pickupStuckTicks = 0;
    ai.stuckTicks = 0;
  }
  const curWepCfg = getWeaponCfg(curWType);
  const isLongGunRole = !!curWepCfg.longRole;
  const isCloseRole = !curWType || !!curWepCfg.closeRole || bot.perk === "martial_artist";
  if (room.modeType === "team" && bot.team && Array.isArray(room.fighters)) {
    // Balanced team lane assignment: ~40% upper (highground/camper/long-gun priority), ~20% mid, ~40% bottom.
    const mates = [];
    for (let i = 0; i < room.fighters.length; i++) {
      const f = room.fighters[i];
      if (!f || f.team !== bot.team || f.isSpectator) continue;
      const fw = f.weapon ? f.weapon.type : null;
      const fLong = !!getWeaponCfg(fw).longRole;
      const fArch = f._ai ? f._ai.archetype : "";
      const prio = (fArch === "highground" ? 3 : fArch === "camper" ? 2 : fLong ? 1 : 0);
      mates.push({ id: f.id, prio });
    }
    mates.sort((a, b) => (b.prio - a.prio) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const rank = Math.max(0, mates.findIndex((m) => m.id === bot.id));
    const upperSlots = Math.max(1, Math.round(mates.length * 0.4));
    const midSlots = mates.length >= 3 ? Math.max(1, Math.round(mates.length * 0.2)) : 0;
    const inBaseNow = isInOwnBase(cx, bot, stage, room);
    if (inBaseNow) {
      // Leave base horizontally toward mid instead of climbing spawn balconies.
      ai.laneY = worldH * 0.56;
      ai.laneWeight = 0.08;
    } else if (rank < upperSlots) {
      ai.laneY = worldH * 0.22;
      ai.laneWeight = 0.85;
    } else if (rank < upperSlots + midSlots) {
      ai.laneY = worldH * 0.52;
      ai.laneWeight = 0.45;
    } else {
      ai.laneY = worldH * 0.86;
      ai.laneWeight = 0.65;
    }
  } else {
    const ffaFracs = [0.22, 0.5, 0.78];
    ai.laneY = isLongGunRole ? worldH * 0.22 : worldH * ffaFracs[(ai.laneOffset || 0) % 3];
    ai.laneWeight = isLongGunRole ? 0.24 : 0.14;
  }
  const plats = getSolidPlatforms(stage, now);
  const bakedGraph = getBakedNavGraph(stage, plats.length);
  if (bakedGraph) {
    if (stage._navGraph !== bakedGraph || stage._navPlatCount !== plats.length) {
      stage._navPlats = plats;
      stage._navGraph = bakedGraph;
      stage._navPlatCount = plats.length;
      stage._navBuiltAt = now;
    } else {
      stage._navPlats = plats;
    }
  } else if (!stage._navGraph || !stage._navPlats || stage._navPlatCount !== plats.length || now - (stage._navBuiltAt || 0) > 1600) {
    stage._navPlats = plats;
    stage._navGraph = buildNavGraph(plats, stage);
    stage._navPlatCount = plats.length;
    stage._navBuiltAt = now;
  }
  const botJumpMult = bot._jumpMult || 1;
  const botExtraJumps = bot.extraJumps || 0;
  const botReachMult = (bot._speedMult || 1) * botJumpMult;
  const bounceCap = getBounceCap(stage, botJumpMult, botExtraJumps);
  const botMaxClimb = getJumpCap(stage, botJumpMult, botExtraJumps) + BOUNCE_LAND_SNAP;
  const navPlats = stage._navPlats;
  const navGraph = stage._navGraph;
  const myPlatIdx = getPlatformIndexAt(cx, feetY, navPlats, stage, bot.grounded ? 36 : 110);
  if (bot.grounded) {
    const prevFloor = ai.floorPlat;
    ai.floorPlat = (myPlatIdx >= 0 ? navPlats[myPlatIdx] : null) || isPointOverPlatform(cx, feetY, plats, 28, stage) || null;
    if (ai.floorPlat && ai.floorPlat.type === "thin" && prevFloor && prevFloor !== ai.floorPlat && prevFloor.y > ai.floorPlat.y + 30) {
      ai.climbedThinPlat = ai.floorPlat;
      ai.climbedThinUntil = now + 900;
    }
    if (ai.blockedDir && (ai.floorPlat !== ai.blockedPlat || Math.abs(cx - (ai.blockedX || 0)) > 48 || now - (ai.blockedAt || 0) > 1200)) {
      ai.blockedDir = 0;
    }
  } else if (ai.blockedDir) {
    ai.blockedDir = 0;
  }

  const followNavTo = (tx, ty) => {
    // Bounce pads are never walkable destinations: bots can't stand on them.
    const goalIdx = getPlatformIndexAt(tx, ty, navPlats, stage, 240, true);
    if (goalIdx < 0) {
      ai.navEdge = null;
      return false;
    }
    if (myPlatIdx >= 0 && myPlatIdx === goalIdx) {
      ai.navEdge = null;
      ai.navEdgeSince = 0;
      return false;
    }
    // Time spent airborne or in a hop/bounce flight is not "stuck on this edge":
    // keep resetting the timer so a detour (e.g. hopping over a pad) never
    // blacklists the edge we were planning to take next.
    if ((ai.bounceFlight || !bot.grounded) && ai.navEdgeSince > 0) ai.navEdgeSince = now;
    if (ai.navEdge && myPlatIdx >= 0 && bot.grounded && !ai.bounceFlight && myPlatIdx === ai.navStartIdx && ai.navEdgeSince > 0 && now - ai.navEdgeSince > 1800 && ai.navEdge.mode !== "diag") {
      ai.badEdges.set(`${ai.navStartIdx}_${ai.navEdge.to}_${ai.navEdge.mode}`, now + 6500);
      ai.navEdge = null;
      ai.navEdgeSince = 0;
      ai.navNextAt = 0;
    }
    if (myPlatIdx >= 0 && (!ai.navEdge || now > ai.navNextAt || ai.navStartIdx !== myPlatIdx || ai.navGoalIdx !== goalIdx)) {
      const nextEd = findFirstPathEdge(myPlatIdx, goalIdx, cx, navPlats, navGraph, ai.badEdges, now, ai.laneY, botReachMult, botJumpMult, ai.laneWeight || 0.24, bounceCap, ai.routeSeed || 0, getGravReachMult(stage));
      if (!ai.navEdge || !nextEd || ai.navEdge.to !== nextEd.to || ai.navEdge.mode !== nextEd.mode || ai.navStartIdx !== myPlatIdx) {
        ai.navEdgeSince = now;
      }
      ai.navEdge = nextEd;
      ai.navStartIdx = myPlatIdx;
      ai.navGoalIdx = goalIdx;
      ai.navNextAt = now + 750;
    }
    const ed = ai.navEdge;
    if (!ed) return false;
    const dstPlat = navPlats[ed.to];
    if (dstPlat && dstPlat.type === "rotating" && !hasSolidPlatformAt(dstPlat, ed.landX, stage)) {
      return true;
    }
    const distToEntry = Math.abs(ed.entryX - cx);
    if (ed.mode === "drop_thin") {
      const srcPlat = navPlats[myPlatIdx];
      // Prevent climb-then-immediately-drop yo-yoing when goal shifts right after climbing up.
      const justClimbedThisPlat = !!(srcPlat && (
        (ai.climbedThinPlat === srcPlat && now < (ai.climbedThinUntil || 0)) ||
        (ai.lastClimbedPlat === srcPlat && now < (ai.lastClimbedUntil || 0))
      ));
      if (justClimbedThisPlat && dstPlat && dstPlat.y > srcPlat.y + 40) {
        const upEdge = navGraph[myPlatIdx] && navGraph[myPlatIdx].find((e) => (e.mode === "jump_thin" || e.mode === "jump_edge") && navPlats[e.to] && navPlats[e.to].y < srcPlat.y - 30);
        if (upEdge) {
          ai.navEdge = upEdge;
          ai.navNextAt = now + 700;
          moveTowardX(upEdge.entryX, 14);
          return true;
        }
        return false;
      }
      const ovL = srcPlat && dstPlat ? Math.max(srcPlat.x + 14, dstPlat.x + 14) : -Infinity;
      const ovR = srcPlat && dstPlat ? Math.min(srcPlat.x + srcPlat.w - 14, dstPlat.x + dstPlat.w - 14) : Infinity;
      const overSafeSpot = !!(srcPlat && dstPlat && cx >= ovL && cx <= ovR && !hasBounceAt(cx, dstPlat.y, plats, 56) && !hasSpikeNear(cx, dstPlat.y, stage, 16));
      if (bot.grounded && overSafeSpot) {
        ctx.crouch = true;
        ai.dropCommitUntil = now + 520;
      } else if (bot.grounded) {
        moveTowardX(ed.entryX, 18);
        if (distToEntry < 32) {
          ctx.crouch = true;
          ai.dropCommitUntil = now + 520;
        }
      }
      return true;
    }
    if (ed.mode === "drop_edge") {
      moveTowardX(ed.entryX, 14);
      return true;
    }
    if (ed.mode === "mount") {
      moveTowardX(ed.entryX, 8);
      return true;
    }
    if (ed.mode === "bounce") {
      if (bot.grounded) {
        moveTowardX(ed.entryX, 10);
      } else {
        moveTowardX(ed.landX, 10);
      }
      return true;
    }
    if (ed.mode === "jump_thin") {
      const srcPlat = myPlatIdx >= 0 ? navPlats[myPlatIdx] : null;
      const minJumpX = dstPlat ? (srcPlat ? Math.max(srcPlat.x + 12, dstPlat.x + 22) : dstPlat.x + 22) : -Infinity;
      const maxJumpX = dstPlat ? (srcPlat ? Math.min(srcPlat.x + srcPlat.w - 12, dstPlat.x + dstPlat.w - 22) : dstPlat.x + dstPlat.w - 22) : Infinity;
      const hasBoxOnDstAt = (tx) => !!(dstPlat && Array.isArray(room.boxes) && room.boxes.some((b) => b && !b.broken && b.hp > 0 && Math.abs((b.y + (b.h || 50)) - dstPlat.y) <= 48 && tx >= b.x - 36 && tx <= b.x + (b.w || 50) + 36));
      const isSafeJumpX = (tx) => !!(dstPlat && tx >= minJumpX && tx <= maxJumpX && !hasBoxOnDstAt(tx) && !hasSpikeNear(tx, dstPlat.y, stage, 38) && !hasSpikeNear(tx, feetY, stage, 38));
      let targetEntryX = ed.entryX;
      if (dstPlat && !isSafeJumpX(targetEntryX)) {
        // Scan the srcPlat ∩ dstPlat overlap for the nearest safe jump point.
        let bestX = null;
        let bestD = Infinity;
        for (let sx = minJumpX; sx <= maxJumpX; sx += 24) {
          if (!isSafeJumpX(sx)) continue;
          const d = Math.abs(sx - cx);
          if (d < bestD) {
            bestD = d;
            bestX = sx;
          }
        }
        if (bestX !== null) targetEntryX = bestX;
      }
      const underSafeSpot = isSafeJumpX(cx);
      if (!underSafeSpot) {
        moveTowardX(targetEntryX, 16);
      }
      if ((underSafeSpot || (isSafeJumpX(targetEntryX) && Math.abs(targetEntryX - cx) < 32)) && !hasBoxOnDstAt(cx) && now > ai.dropCommitUntil) {
        if (bot.grounded && now > ai.nextJumpAt) {
          ctx.jump = true;
          ai.nextJumpAt = now + 900;
        } else if (hasAirJump && !bot.grounded && dstPlat && feetY > dstPlat.y + 8 && bot.dy < 4.5 && (bot.dy > 0.2 || (feetY - dstPlat.y > 110 && bot.dy > -1.8))) {
          ctx.jump = true;
        }
      }
      return true;
    }
    if (ed.mode === "hop_edge") {
      moveTowardX(ed.entryX, 14);
      if (distToEntry < 34 && bot.grounded && now > ai.nextJumpAt) {
        ctx.jump = true;
        ai.nextJumpAt = now + 460;
        ai.climbHopDir = ed.hopDir || (ed.entryX < ed.landX ? -1 : 1);
        ai.climbBackX = ed.landX;
        ai.climbBackAt = now + 220;
        ai.climbBackUntil = now + 760;
      }
      return true;
    }
    if (ed.mode === "diag") {
      // Diagonal under-ceiling climb: hand over to the dedicated controller.
      const dstP = navPlats[ed.to];
      const baseF = (bot.grounded ? ai.floorPlat : null) || (bot.grounded ? isPointOverPlatform(cx, feetY, plats, 28, stage) : null);
      if (bot.grounded && now >= (ai.diagCdUntil || 0)) {
        const plan = dstP ? makeDiagClimbPlan(ed.diagDir, dstP, baseF, now, bw, bh, botJumpMult, stage) : null;
        if (plan) {
          ai.diagClimb = plan;
          ai.climbCommitUntil = 0;
          ai.crossUntil = 0;
          ai.climbBackUntil = 0;
          ctx.urgentMove = true;
        } else {
          moveTowardX(ed.entryX - ed.diagDir * 60, 8);
        }
      } else {
        moveTowardX(ed.entryX - ed.diagDir * 60, 8);
      }
      return true;
    }
    const dstP = navPlats[ed.to];
    const isThickUp = !!(ed.mode === "jump_edge" && dstP && !isThinPlat(dstP) && dstP.y < feetY - 30);
    const edgeDir = ed.landX >= ed.entryX ? 1 : -1;
    // For thick solid upper platforms, take off far enough outside the corner so head/body never bonk the overhang.
    const takeoffX = isThickUp
      ? (edgeDir > 0 ? Math.min(ed.entryX, dstP.x - 36) : Math.max(ed.entryX, dstP.x + dstP.w + 36))
      : ed.entryX;
    const distToTakeoff = Math.abs(takeoffX - cx);
    const headClearForUp = !isThickUp || (edgeDir > 0 ? cx <= dstP.x - 24 : cx >= dstP.x + dstP.w + 24);
    const rotSafe = !dstP || dstP.type !== "rotating" || Math.abs(Math.sin(dstP._rotAngle || 0)) <= 0.35;
    const isWideGap = Math.abs(ed.landX - takeoffX) > 130;
    const takeoffTol = isWideGap ? Math.max(18, Math.round(18 * (bot._speedMult || 1))) : 34;
    moveTowardX(takeoffX, isWideGap ? 8 : 12);
    if (!isDontJump && headClearForUp && rotSafe && distToTakeoff < takeoffTol && bot.grounded && now > ai.nextJumpAt) {
      const edgeKey = `${myPlatIdx}_${ed.to}_${ed.mode}`;
      if (ai.lastJumpEdgeKey === edgeKey && now - (ai.lastJumpEdgeAt || 0) < 2600) {
        ai.jumpEdgeFails = (ai.jumpEdgeFails || 0) + 1;
      } else {
        ai.lastJumpEdgeKey = edgeKey;
        ai.jumpEdgeFails = 0;
      }
      ai.lastJumpEdgeAt = now;
      if (ai.jumpEdgeFails >= 2) {
        ai.badEdges.set(edgeKey, now + 5000);
        ai.navEdge = null;
        ai.navNextAt = 0;
        ai.jumpEdgeFails = 0;
        return false;
      }
      const dir = isThickUp ? edgeDir : (ed.landX >= cx ? 1 : -1);
      ctx.jump = true;
      ai.nextJumpAt = now + 440;
      ai.crossDir = dir;
      ai.crossTargetY = dstP ? dstP.y : feetY;
      ai.crossClimb = isThickUp;
      ai.crossEntryX = takeoffX;
      ai.crossLandX = ed.landX;
      ai.crossAirborne = false;
      ai.crossUntil = now + (isThickUp ? 950 : 620);
    }
    return true;
  };

  const sdMargin = room._suddenDeath ? (room._sdInset || 0) : 0;
  const hasSawWalls = stage.hazard === "saws" && room.hazards && room.hazards.wallL !== void 0 && room.hazards.wallR !== void 0;
  const sawWallL = hasSawWalls ? room.hazards.wallL : -200;
  const sawWallR = hasSawWalls ? room.hazards.wallR : worldW + 200;
  const safeMinX = Math.max(40, sdMargin + 95, hasSawWalls ? sawWallL + 135 : 0);
  const safeMaxX = Math.min(worldW - 40, worldW - sdMargin - 95, hasSawWalls ? sawWallR - 135 : worldW);

  let hazardY = null;
  if ((stage.hazard === "lava" || stage.hazard === "lava_rise") && room.hazards && room.hazards.lavaY !== void 0) {
    hazardY = room.hazards.lavaY;
  } else if ((stage.hazard === "poison_rise" || stage.id === "toxic_cage") && room.hazards && room.hazards.poisonY !== void 0) {
    hazardY = room.hazards.poisonY;
  }

  const moveTowardX = (tx, deadzone = 18) => {
    const adx = Math.abs(tx - cx);
    const enterDz = deadzone + 12;
    const exitDz = Math.max(8, deadzone - 6);
    if (ai.moveXActive) {
      if (adx < exitDz) { ai.moveXActive = false; return; }
    } else {
      if (adx <= enterDz) return;
      ai.moveXActive = true;
    }
    const wantDir = tx < cx ? -1 : 1;
    const navAllowsEdge = !!(ai.navEdge && (ai.navEdge.mode === "drop_edge" || ai.navEdge.mode === "gap" || ai.navEdge.mode === "jump_edge" || ai.navEdge.mode === "jump_thin" || ai.navEdge.mode === "bounce"));
    if (bot.grounded && ai.blockedDir === wantDir && !navAllowsEdge) return;
    if (wantDir < 0) ctx.left = true;
    else ctx.right = true;
  };

  ai._holdRangedPlat = false;
  const underPlat = isPointOverPlatform(cx, feetY, plats, 480, stage);

  Object.assign(ctx, {
    stage, botDiff, cfg, prof, effDodge, effDash, ai, justKilled,
    bw, bh, cx, cy, feetY, worldW, worldH, isDontJump, hasAirJump,
    isLongGunRole, plats, botJumpMult, botExtraJumps, botReachMult,
    bounceCap, botMaxClimb, navPlats, navGraph, myPlatIdx,
    followNavTo, sdMargin, hasSawWalls, sawWallL, sawWallR, safeMinX, safeMaxX, hazardY, moveTowardX, underPlat
  });
  return ctx;
}
