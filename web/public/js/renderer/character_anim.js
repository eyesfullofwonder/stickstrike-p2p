function calculateCharacterPose(f, now, pState, cO, isLocomoting, isCrouching, perk) {
  // Ayrı zaman damgası: character.js'teki lastTimePremium ile çakışınca dt 0 / 1ms oluyordu.
  // İniş (landingTimer) takibi de sadece drawPremiumCharacterBody'de yapılıyor.
  const prevPoseTime = pState.lastPoseTime;
  const dt = prevPoseTime === void 0 ? 0.016 : Math.max(0, Math.min(0.1, (now - prevPoseTime) / 1e3));
  pState.lastPoseTime = now;
  const runPhase = f._walkPhase || now * 0.018;
  const quadFactor = 1.5;
  const rSin = Math.sin(runPhase);
  const rCos = Math.cos(runPhase);
  const qSin = Math.sqrt((1 + quadFactor * quadFactor) / (1 + quadFactor * quadFactor * rSin * rSin)) * rSin;
  const leftQuadSine = rCos < 0 ? qSin : rSin;
  const rightQuadSine = rCos > 0 ? qSin : rSin;
  const stride = 15;
  const liftL = isLocomoting ? Math.max(0, leftQuadSine) * 7.5 : 0;
  const liftR = isLocomoting ? Math.max(0, -rightQuadSine) * 7.5 : 0;
  const idleShift = Math.sin(now * 35e-4) * 0.7;
  let leftLeg = isLocomoting ? leftQuadSine * stride : -4 + idleShift;
  let rightLeg = isLocomoting ? -rightQuadSine * stride : 5 - idleShift;
  function calcKnee(hx, hy, fx, fy, bend, lift2 = 0) {
    return { x: (hx + fx) / 2 + bend * 5, y: (hy + fy) / 2 + 1 - lift2 * 0.42 };
  }
  function solve2BoneIK(hx, hy, fx, fy, l1, l2, bendDir) {
    const dx = fx - hx;
    const dy = fy - hy;
    const dist = Math.min(Math.max(Math.hypot(dx, dy), 1e-3), l1 + l2 - 0.1);
    const base = Math.atan2(dy, dx);
    const cosA = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
    const angle = base + bendDir * Math.acos(cosA);
    return {
      x: hx + Math.cos(angle) * l1,
      y: hy + Math.sin(angle) * l1
    };
  }
  const PI = Math.PI;
  function quadWave(i, b) {
    return Math.sqrt((1 + b * b) / (1 + b * b * i * i)) * i;
  }
  const idleCycleTheta = now * 3e-3;
  const idleSin = quadWave(Math.sin(idleCycleTheta), 1);
  const idleShoulderY = isLocomoting ? 0 : idleSin * -2 - 1;
  const idleHipY = isLocomoting ? 0 : idleSin * -1 - 0.5;
  const activeLocomotion = isLocomoting && f.grounded;
  const lift = activeLocomotion ? Math.abs(Math.cos(runPhase - 1)) * -14 + 7 : 0;
  const runBob = activeLocomotion ? lift : Math.sin(now * 3e-3) * 0.8;
  const ikBob = runBob;
  const aimPitch = Math.sin(f.angle || 0) * 2.2;
  const timeSinceFire = now - (f.lastFireTime || 0);
  const fireKickAmt = timeSinceFire < 120 ? Math.pow(1 - timeSinceFire / 120, 2) : 0;
  const fireBrace = f.weapon && f.weapon.type === "laser" ? 0 : fireKickAmt * 1.8;
  const legDir = 1;
  const armDir = 1;
  const armSwing = isLocomoting ? -rightQuadSine * 8 : Math.sin(now * 3e-3) * 1.2;
  let torsoPitch = 0;
  let headPitch = 0;
  let hipY = 12 + cO;
  let shoulderY = -8 + cO;
  let lFootX = 0, lFootY = 28, lKnee = { x: 0, y: 20 + cO };
  let rFootX = 0, rFootY = 28, rKnee = { x: 0, y: 20 + cO };
  let bShX = armDir * -4, bShY = shoulderY + 3;
  let bElbX = bShX + armDir * 1, bElbY = bShY + 8;
  let bHandX = bElbX + armDir * 0.5, bHandY = bElbY + 6;
  let fShX = armDir * 5, fShY = shoulderY + 3;
  let fElbX = fShX + armDir * 6, fElbY = fShY + 8 + armSwing * 0.5;
  let fHandX = fElbX + armDir * 2, fHandY = fElbY + 7;
  let targetTorsoPitch = 0;
  let targetHeadPitch = 0;
  let targetHipY = 12 + cO;
  let targetShoulderY = -8 + cO;
  let targetLFootX = 0, targetLFootY = 28, targetLKnee = { x: 0, y: 20 + cO };
  let targetRFootX = 0, targetRFootY = 28, targetRKnee = { x: 0, y: 20 + cO };
  let targetBShX = armDir * -4, targetBShY = targetShoulderY + 3;
  let targetBElbX = targetBShX + armDir * 1, targetBElbY = targetBShY + 8;
  let targetBHandX = targetBElbX + armDir * 0.5, targetBHandY = targetBElbY + 6;
  let targetFShX = armDir * 5, targetFShY = targetShoulderY + 3;
  let targetFElbX = targetFShX + armDir * 6, targetFElbY = targetFShY + 8 + armSwing * 0.5;
  let targetFHandX = targetFElbX + armDir * 2, targetFHandY = targetFElbY + 7;
  if (pState.lastDir !== void 0 && pState.lastDir !== f.dir && Math.abs(f.dx) > 2) {
    pState.turnT = now;
  }
  pState.lastDir = f.dir;
  const isTurning = now - (pState.turnT || 0) < 150 && f.grounded;
  const turnProgress = isTurning ? (now - pState.turnT) / 150 : 1;
  let legIK = 0;
  let footFollow = false;
  if (f._customPose) {
    const cp = f._customPose;
    targetTorsoPitch = cp.torsoPitch || 0;
    targetHeadPitch = cp.headPitch || 0;
    targetHipY = cp.hipY !== void 0 ? cp.hipY : 11;
    targetShoulderY = cp.shoulderY !== void 0 ? cp.shoulderY : targetHipY - 18;
    targetLFootX = cp.lFootX !== void 0 ? cp.lFootX : -8;
    targetLFootY = cp.lFootY !== void 0 ? cp.lFootY : 28;
    targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, targetLFootY - 2, 10.5, 10.5, -1);
    targetRFootX = cp.rFootX !== void 0 ? cp.rFootX : 8;
    targetRFootY = cp.rFootY !== void 0 ? cp.rFootY : 28;
    targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, targetRFootY - 2, 10.5, 10.5, -1);
    targetBShX = armDir * -3;
    targetBShY = targetShoulderY + 2;
    targetBHandX = cp.bHandX !== void 0 ? cp.bHandX : targetBShX - 6;
    targetBHandY = cp.bHandY !== void 0 ? cp.bHandY : targetBShY + 11;
    const bElb = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, 1);
    targetBElbX = bElb.x;
    targetBElbY = bElb.y;
    targetFShX = armDir * 3;
    targetFShY = targetShoulderY + 2;
    targetFHandX = targetFShX + 9;
    targetFHandY = targetFShY + 8;
    const fElb = solve2BoneIK(targetFShX, targetFShY, targetFHandX, targetFHandY, 7.5, 7.5, 1);
    targetFElbX = fElb.x;
    targetFElbY = fElb.y;
  } else if (["flip", "dance", "wave", "sit", "taunt", "bow", "flex", "laugh", "salute", "spin"].includes(f.emote)) {
    const em = f.emote;
    const emNow = em === "flip" ? now : now * 0.65;
    const maxTimer = 120;
    const prog = Number.isFinite(f._smoothEmoteProg) ? f._smoothEmoteProg : Math.min(1, Math.max(0, (maxTimer - (f.emoteT || 0)) / maxTimer));
    const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
    const sm = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
    const clampR = (sx, sy, tx, ty, maxLen) => {
      const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
      if (d <= maxLen || d < 1e-3) return [tx, ty];
      return [sx + dx / d * maxLen, sy + dy / d * maxLen];
    };
    let eHipY = 8.5, eShY = -10, eLFx = -6, eLFy = 28, eRFx = 6, eRFy = 28;
    let eBHx = 9, eBHy = 3, eFHx = -1, eFHy = 4, eBElbDir = 1, eFElbDir = 1;
    targetTorsoPitch = 0;
    targetHeadPitch = 0;
    if (em === "flip") {
      if (prog < 0.18) {
        const e = sm(prog / 0.18);
        targetTorsoPitch = 0.36 * e; targetHeadPitch = 0.18 * e;
        eHipY = 8.5 + e * 5.5; eShY = -10 + e * 5.5;
        eLFx = -7; eLFy = 28; eRFx = 7; eRFy = 28;
        eBHx = lerp(9, -7, e); eBHy = lerp(3, eShY + 11, e); eBElbDir = 1;
        eFHx = lerp(-1, -11, e); eFHy = lerp(4, eShY + 10, e); eFElbDir = 1;
      } else if (prog < 0.64) {
        const u = (prog - 0.18) / 0.46;
        const inB = sm(u / 0.22);
        targetTorsoPitch = 0.32; targetHeadPitch = 0.22;
        eHipY = lerp(14, 9, inB); eShY = lerp(-4.5, -7.5, inB);
        eLFx = lerp(-7, -4, inB); eLFy = lerp(28, 21, inB);
        eRFx = lerp(7, 3, inB); eRFy = lerp(28, 20, inB);
        eBHx = lerp(-7, 9, inB); eBHy = lerp(6.5, 2, inB); eBElbDir = 1;
        eFHx = lerp(-11, 5, inB); eFHy = lerp(5.5, 2, inB); eFElbDir = 1;
      } else if (prog < 0.80) {
        const u = (prog - 0.64) / 0.16;
        const inB = sm(u / 0.45);
        const sq = Math.sin(u * Math.PI);
        targetTorsoPitch = 0.32 * sq; targetHeadPitch = 0.14 * sq;
        eHipY = 8.5 + sq * 5.5; eShY = -10 + sq * 5.5;
        eLFx = lerp(-4, -9.5, inB); eLFy = lerp(21, 28, inB);
        eRFx = lerp(3, 9.5, inB); eRFy = lerp(20, 28, inB);
        eBHx = lerp(9, 13, inB); eBHy = lerp(2, 7, inB); eBElbDir = 1;
        eFHx = lerp(5, -11, inB); eFHy = lerp(2, -2, inB); eFElbDir = -1;
      } else {
        const u = (prog - 0.80) / 0.20, rise = sm(u / 0.55);
        const pulse = Math.sin(emNow * 0.022) * 1.2 * rise;
        targetTorsoPitch = -0.1 * rise; targetHeadPitch = -0.08 * rise;
        eHipY = 8.5; eShY = -10;
        eLFx = -8.5; eLFy = 28; eRFx = 8.5; eRFy = 28;
        eBHx = lerp(13, 14, rise); eBHy = lerp(7, -14.5, rise) - pulse; eBElbDir = 1;
        eFHx = lerp(-11, -13.5, rise); eFHy = lerp(-2, -14.5, rise) - pulse; eFElbDir = -1;
      }
    } else if (em === "dance") {
      const beat = emNow * 0.0125;
      const sway = Math.sin(beat);
      const bounce = Math.abs(Math.sin(beat * 2));
      const stepL = Math.max(0, Math.sin(beat));
      const stepR = Math.max(0, -Math.sin(beat));
      targetTorsoPitch = sway * 0.14;
      targetHeadPitch = -0.04 + bounce * 0.18;
      eHipY = 8.5 + (1 - bounce) * 3;
      eShY = -10 + (1 - bounce) * 2.5;
      eLFx = -7 - stepL * 3; eLFy = 28 - stepL * 3.5;
      eRFx = 7 + stepR * 3; eRFy = 28 - stepR * 3.5;
      eBHx = 12 + sway * 4; eBHy = -11 - stepR * 5; eBElbDir = 1;
      eFHx = -11.5 + sway * 4; eFHy = -11 - stepL * 5; eFElbDir = -1;
    } else if (em === "wave") {
      const w = Math.sin(emNow * 0.02);
      const tap = Math.abs(Math.sin(emNow * 0.01));
      targetTorsoPitch = -0.1 + w * 0.03;
      targetHeadPitch = -0.08 + w * 0.07;
      eHipY = 8.5; eShY = -10;
      eLFx = -6.5; eLFy = 28;
      eRFx = 7.5; eRFy = 28 - tap * 2;
      eBHx = 6.5; eBHy = 5.5; eBElbDir = 1;
      eFHx = -11.5 + w * 4.0; eFHy = -16.5 + Math.abs(w) * 1.5; eFElbDir = -1;
    } else if (em === "sit") {
      const settle = Math.min(1, prog / 0.24);
      const e = sm(settle);
      const kick = Math.sin(emNow * 0.013);
      targetTorsoPitch = -0.18 * e + Math.sin(emNow * 0.008) * 0.025;
      targetHeadPitch = 0.05 + Math.sin(emNow * 0.009) * 0.06;
      eHipY = 8.5 + e * 8.5; eShY = -10 + e * 8.5;
      eLFx = -6 * (1 - e) + 11 * e;
      eLFy = 28 * (1 - e) + (19 + Math.max(0, kick) * 1.2) * e;
      eRFx = 6 * (1 - e) + 14.5 * e;
      eRFy = 28 * (1 - e) + (18.5 - Math.max(0, -kick) * 2.5) * e;
      eBHx = 10; eBHy = 3 * (1 - e) + 10 * e; eBElbDir = 1;
      eFHx = -5 * (1 - e) - 10 * e; eFHy = 4 * (1 - e) + 15 * e; eFElbDir = -1;
    } else if (em === "taunt") {
      const slip = Math.sin(emNow * 0.02);
      const beckon = Math.max(0, Math.sin(emNow * 0.032));
      targetTorsoPitch = 0.2 + slip * 0.12;
      targetHeadPitch = -0.12 - slip * 0.1;
      eHipY = 11.5; eShY = -7;
      eLFx = -9; eLFy = 28; eRFx = 9; eRFy = 28;
      eBHx = 15 - beckon * 7; eBHy = -5 - beckon * 4.5; eBElbDir = 1;
      eFHx = 2; eFHy = -4; eFElbDir = 1;
    } else if (em === "bow") {
      const bCurve = prog < 0.24 ? prog / 0.24 : prog < 0.76 ? 1 : 1 - (prog - 0.76) / 0.24;
      const e = sm(bCurve);
      targetTorsoPitch = e * 0.6;
      targetHeadPitch = e * 0.34;
      eHipY = 8.5 + e * 2.5; eShY = -10 + e * 5.5;
      eLFx = -6 - e * 3; eLFy = 28; eRFx = 7; eRFy = 28;
      eFHx = 3.5; eFHy = -2 + e * 3; eFElbDir = 1;
      eBHx = 4 - e * 2; eBHy = 5.5 + e * 2.5; eBElbDir = 1;
    } else if (em === "flex") {
      const snap = Math.min(1, prog / 0.18), e = 1 - Math.pow(1 - snap, 3);
      const pumpL = Math.max(0, Math.sin(emNow * 0.02));
      const pumpR = Math.max(0, -Math.sin(emNow * 0.02));
      targetTorsoPitch = -0.1 * e;
      targetHeadPitch = -0.06 + (pumpR - pumpL) * 0.08;
      eHipY = 9.5; eShY = -9.5 - e * 0.8;
      eLFx = -9.5; eLFy = 28; eRFx = 9.5; eRFy = 28;
      eBHx = 14.5; eBHy = -12.5 - pumpR * 2.5; eBElbDir = 1;
      eFHx = -14.5; eFHy = -12.5 - pumpL * 2.5; eFElbDir = -1;
    } else if (em === "laugh") {
      const cyc = Math.sin(emNow * 0.024);
      const slap = Math.max(0, cyc), back = Math.max(0, -cyc);
      targetTorsoPitch = slap * 0.14 - back * 0.12;
      targetHeadPitch = slap * 0.12 - back * 0.34;
      eHipY = 9.5 + slap * 2.8; eShY = -9.5 + slap * 2.5 - back * 1.2;
      eLFx = -8; eLFy = 28; eRFx = 8.5; eRFy = 28;
      eBHx = 10; eBHy = 3 + slap * 8.5; eBElbDir = 1;
      eFHx = 1; eFHy = 3 + cyc * 1.5; eFElbDir = 1;
    } else if (em === "salute") {
      const whip = Math.min(1, Math.max(0, (prog - 0.1) / 0.14));
      const ew = 1 - Math.pow(1 - whip, 3);
      const release = prog > 0.86 ? (prog - 0.86) / 0.14 : 0;
      const hold = ew * (1 - release);
      targetTorsoPitch = -0.04 * hold; targetHeadPitch = -0.04 * hold;
      eHipY = 8.2; eShY = -10.5;
      eLFx = -3.5; eLFy = 28; eRFx = 3.5; eRFy = 28;
      eBHx = 5.5; eBHy = 5.5; eBElbDir = 1;
      eFHx = -4.5 + hold * 8.5; eFHy = 5.5 - hold * 21.0; eFElbDir = -1;
    } else if (em === "spin") {
      if (prog < 0.18) {
        eHipY = 9; eShY = -9;
        eLFx = -7; eLFy = 26; eRFx = 7; eRFy = 22;
        eBHx = 6; eBHy = -19; eBElbDir = 1;
        eFHx = -6; eFHy = -19; eFElbDir = -1;
      } else if (prog < 0.74) {
        const u = (prog - 0.18) / 0.56;
        const scis = Math.sin(u * Math.PI * 6);
        targetTorsoPitch = scis * 0.1;
        eHipY = 8.5; eShY = -9.5;
        eLFx = -12 + scis * 11; eLFy = 23 - Math.abs(scis) * 4;
        eRFx = 12 - scis * 11; eRFy = 23 - Math.abs(scis) * 4;
        eBHx = 5; eBHy = -20; eBElbDir = 1;
        eFHx = -5; eFHy = -20; eFElbDir = -1;
      } else {
        eHipY = 8.5; eShY = -10;
        eLFx = -8.5; eLFy = 28; eRFx = 8.5; eRFy = 28;
        eBHx = 15; eBHy = -7; eBElbDir = 1;
        eFHx = -11; eFHy = -12; eFElbDir = -1;
      }
    }
    targetHipY = eHipY + cO;
    targetShoulderY = eShY + cO;
    targetBShX = armDir * 4.5; targetBShY = targetShoulderY + 2;
    targetFShX = armDir * -4.5; targetFShY = targetShoulderY + 2;
    const [cLFx, cLFy] = clampR(-1.5, targetHipY, legDir * eLFx, eLFy + cO - 2, 18.6);
    const [cRFx, cRFy] = clampR(1.5, targetHipY, legDir * eRFx, eRFy + cO - 2, 18.6);
    const [cBHx, cBHy] = clampR(targetBShX, targetBShY, armDir * eBHx, eBHy + cO, 14.6);
    const [cFHx, cFHy] = clampR(targetFShX, targetFShY, armDir * eFHx, eFHy + cO, 14.6);
    targetLFootX = cLFx; targetLFootY = cLFy + 2;
    targetRFootX = cRFx; targetRFootY = cRFy + 2;
    targetLKnee = solve2BoneIK(-1.5, targetHipY, cLFx, cLFy, 9.5, 9.5, -1);
    targetRKnee = solve2BoneIK(1.5, targetHipY, cRFx, cRFy, 9.5, 9.5, -1);
    targetBHandX = cBHx; targetBHandY = cBHy;
    targetFHandX = cFHx; targetFHandY = cFHy;
    const bElb = solve2BoneIK(targetBShX, targetBShY, cBHx, cBHy, 7.5, 7.5, eBElbDir);
    const fElb = solve2BoneIK(targetFShX, targetFShY, cFHx, cFHy, 7.5, 7.5, eFElbDir);
    targetBElbX = bElb.x; targetBElbY = bElb.y;
    targetFElbX = fElb.x; targetFElbY = fElb.y;
  } else if (f.isDashing) {
    const dashSway = Math.sin(now * 0.05);
    targetTorsoPitch = 0.65 + dashSway * 0.05;
    targetHeadPitch = -0.15 + Math.cos(now * 0.05) * 0.02;
    targetHipY = 12 + cO + Math.sin(now * 0.08) * 0.5;
    targetShoulderY = -8 + cO - 2 + Math.sin(now * 0.08) * 0.5;
    targetLFootX = legDir * (-24 + Math.sin(now * 0.05) * 2);
    targetLFootY = 22 + Math.cos(now * 0.05) * 1.5;
    targetLKnee = { x: legDir * (-14 + Math.sin(now * 0.05) * 1), y: 16 + cO };
    targetRFootX = legDir * (16 + Math.cos(now * 0.05) * 2);
    targetRFootY = 28;
    targetRKnee = calcKnee(0, targetHipY, targetRFootX, targetRFootY, legDir * 0.4);
    targetBShX = armDir * -6;
    targetBShY = targetShoulderY + 3;
    targetBElbX = targetBShX - armDir * (8 + Math.sin(now * 0.06) * 1.5);
    targetBElbY = targetBShY - 1 + Math.cos(now * 0.06) * 1;
    targetBHandX = targetBElbX - armDir * (10 + Math.sin(now * 0.06) * 2);
    targetBHandY = targetBElbY - 3 + Math.cos(now * 0.06) * 1.5;
  } else if (!isCrouching && (f.anim === "punch" || f.anim === "heavy_punch" || f.anim === "sword_swing" || f.anim === "javelin_thrust")) {
    const duration = f.anim === "heavy_punch" ? 30 : f.anim === "sword_swing" ? 14 : f.anim === "javelin_thrust" ? 12 : 15;
    const attackProgress = Math.min(1, Math.max(0, (duration - (f.animT || 0)) / duration));
    const strikeFactor = Math.sin(attackProgress * Math.PI);
    targetTorsoPitch = strikeFactor * 0.34;
    targetHeadPitch = -strikeFactor * 0.12;
    const baseHip = isCrouching ? 16.5 : 11;
    const baseShoulder = isCrouching ? 1.5 : -6.8;
    targetHipY = baseHip + strikeFactor * 4.2;
    targetShoulderY = baseShoulder + strikeFactor * 3.8;
    if (isLocomoting) {
      if (isCrouching) {
        const cyc = f._walkPhase ? f._walkPhase * 0.55 : now * 68e-4;
        const s = Math.sin(cyc), c = Math.cos(cyc);
        targetRFootX = legDir * (s * 10.5);
        targetRFootY = 28 + Math.min(0, -c * 4.8);
        targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, targetRFootY - 2, 10.5, 10.5, -1);
        targetLFootX = legDir * (-s * 10.5);
        targetLFootY = 28 + Math.min(0, c * 4.8);
        targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, targetLFootY - 2, 10.5, 10.5, -1);
      } else {
        const thighLen = 10, calfLen = 10;
        const leftKneeAngle = leftQuadSine * 1.1 - 0.07;
        const lAnkleNorm = ((runPhase - Math.PI / 4) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const leftAnkleAngle = Math.max(0, Math.sin(lAnkleNorm * 0.66)) * 1.7;
        targetLKnee = {
          x: -Math.sin(leftKneeAngle) * thighLen * legDir,
          y: targetHipY + Math.cos(leftKneeAngle) * thighLen
        };
        targetLFootX = targetLKnee.x - Math.sin(leftKneeAngle + leftAnkleAngle) * calfLen * legDir;
        targetLFootY = targetLKnee.y + Math.cos(leftKneeAngle + leftAnkleAngle) * calfLen;
        const rightKneeAngle = -rightQuadSine * 1.1 - 0.07;
        const rAnkleNorm = ((runPhase - Math.PI / 4 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const rightAnkleAngle = Math.max(0, Math.sin(rAnkleNorm * 0.66)) * 1.7;
        targetRKnee = {
          x: -Math.sin(rightKneeAngle) * thighLen * legDir,
          y: targetHipY + Math.cos(rightKneeAngle) * thighLen
        };
        targetRFootX = targetRKnee.x - Math.sin(rightKneeAngle + rightAnkleAngle) * calfLen * legDir;
        targetRFootY = targetRKnee.y + Math.cos(rightKneeAngle + rightAnkleAngle) * calfLen;
        footFollow = true;
      }
    } else {
      const spread = isCrouching ? 2.5 : 5.5;
      targetLFootX = legDir * (-8.5 - strikeFactor * spread);
      targetLFootY = 28;
      targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, 26, 10.5, 10.5, -1);
      targetRFootX = legDir * (8.5 + strikeFactor * spread);
      targetRFootY = 28;
      targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, 26, 10.5, 10.5, -1);
    }
    targetBShX = armDir * -3;
    targetBShY = targetShoulderY + 2;
    targetBHandX = targetBShX - armDir * (4.5 + strikeFactor * 5);
    targetBHandY = targetBShY + 10.5 - strikeFactor * 1.5;
    const bElbM = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, targetBHandX < targetBShX ? -1 : 1);
    targetBElbX = bElbM.x;
    targetBElbY = bElbM.y;
  } else if (!f.grounded && f.dy < -0.5) {
    const dyStretch = Math.min(4.5, Math.max(0, -f.dy * 0.45));
    const airWiggle = Math.sin(now * 0.012) * 0.8;
    targetTorsoPitch = -0.06 - dyStretch * 0.012;
    targetHeadPitch = -0.05;
    targetHipY = 9.5 + cO - dyStretch * 0.35;
    targetShoulderY = -8.5 + cO - dyStretch * 0.5;
    targetLFootX = legDir * (-8.5 + airWiggle);
    targetLFootY = targetHipY + 11.5;
    targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, targetLFootY - 2, 10.5, 10.5, -1);
    targetRFootX = legDir * (8.5 - airWiggle);
    targetRFootY = targetHipY + 8.5;
    targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, targetRFootY - 2, 10.5, 10.5, -1);
    targetBShX = armDir * 4.5;
    targetBShY = targetShoulderY + 2;
    targetBHandX = targetBShX + armDir * 8.5;
    targetBHandY = targetBShY - 2 - dyStretch * 0.4;
    const bElb = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, 1);
    targetBElbX = bElb.x;
    targetBElbY = bElb.y;
    targetFShX = armDir * -4.5;
    targetFShY = targetShoulderY + 2;
    targetFHandX = targetFShX - armDir * 6.5;
    targetFHandY = targetFShY + 4 - dyStretch * 0.4;
    const fElb = solve2BoneIK(targetFShX, targetFShY, targetFHandX, targetFHandY, 7.5, 7.5, 1);
    targetFElbX = fElb.x;
    targetFElbY = fElb.y;
  } else if (!f.grounded && f.dy >= -0.5) {
    const dyFall = Math.min(5, Math.max(0, f.dy * 0.4));
    const airWiggle = Math.cos(now * 0.012) * 0.8;
    targetTorsoPitch = 0.14 + dyFall * 0.015;
    targetHeadPitch = -0.06;
    targetHipY = 10.5 + cO;
    targetShoulderY = -7.5 + cO - dyFall * 0.2;
    targetLFootX = legDir * (-8 + airWiggle);
    targetLFootY = targetHipY + 14.5;
    targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, targetLFootY - 2, 10.5, 10.5, -1);
    targetRFootX = legDir * (8.5 - airWiggle);
    targetRFootY = targetHipY + 12.5;
    targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, targetRFootY - 2, 10.5, 10.5, -1);
    targetBShX = armDir * 4.5;
    targetBShY = targetShoulderY + 2;
    targetBHandX = targetBShX + armDir * 8.5;
    targetBHandY = targetBShY - 1.5;
    const bElb = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, 1);
    targetBElbX = bElb.x;
    targetBElbY = bElb.y;
    targetFShX = armDir * -4.5;
    targetFShY = targetShoulderY + 2;
    targetFHandX = targetFShX - armDir * 7.5;
    targetFHandY = targetFShY + 2;
    const fElb = solve2BoneIK(targetFShX, targetFShY, targetFHandX, targetFHandY, 7.5, 7.5, 1);
    targetFElbX = fElb.x;
    targetFElbY = fElb.y;
  } else if (f.grounded && pState.landingTimer > 0) {
    const squatRatio = pState.landingTimer / 10;
    const easedSquat = Math.pow(squatRatio, 1.5);
    targetTorsoPitch = 0.08 + easedSquat * 0.24;
    targetHeadPitch = -0.06 * easedSquat;
    targetHipY = 11.5 + cO + easedSquat * 6.5;
    targetShoulderY = -6.5 + cO + easedSquat * 6;
    targetLFootX = legDir * -9.5;
    targetLFootY = 28;
    targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, targetLFootY - 2, 10.5, 10.5, -1);
    targetRFootX = legDir * 9.5;
    targetRFootY = 28;
    targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, targetRFootY - 2, 10.5, 10.5, -1);
    targetBShX = armDir * 4.5;
    targetBShY = targetShoulderY + 2;
    targetBHandX = targetBShX + armDir * 7.5;
    targetBHandY = targetBShY + 6;
    const bElb = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, 1);
    targetBElbX = bElb.x;
    targetBElbY = bElb.y;
    targetFShX = armDir * -4.5;
    targetFShY = targetShoulderY + 2;
    targetFHandX = targetFShX + armDir * 5.5;
    targetFHandY = targetFShY + 9;
    const fElb = solve2BoneIK(targetFShX, targetFShY, targetFHandX, targetFHandY, 7.5, 7.5, 1);
    targetFElbX = fElb.x;
    targetFElbY = fElb.y;
  } else if (isCrouching) {
    const tSec = now * 1e-3;
    if (isLocomoting) {
      const cyc = f._walkPhase ? f._walkPhase * 1.05 : tSec * 10;
      const s = Math.sin(cyc);
      const c = Math.cos(cyc);
      const bob = Math.sin(cyc * 2) * 1.2;
      targetHipY = 16.5 + bob;
      targetShoulderY = 1.5 + bob;
      targetTorsoPitch = 0.34 + Math.sin(cyc * 2) * 0.03;
      targetHeadPitch = -0.14;
      const strideX = 10.5;
      const liftY = 4.8;
      targetRFootX = legDir * (s * strideX);
      targetRFootY = 28 + Math.min(0, -c * liftY);
      targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, targetRFootY - 2, 10.5, 10.5, -1);
      targetLFootX = legDir * (-s * strideX);
      targetLFootY = 28 + Math.min(0, c * liftY);
      targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, targetLFootY - 2, 10.5, 10.5, -1);
      targetBShX = armDir * 4.5;
      targetBShY = targetShoulderY + 2;
      targetBHandX = targetBShX + armDir * (7.5 + s * 2);
      targetBHandY = targetBShY + 5.5;
      const bElb = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, 1);
      targetBElbX = bElb.x;
      targetBElbY = bElb.y;
      targetFShX = armDir * -4.5;
      targetFShY = targetShoulderY + 2;
      targetFHandX = targetFShX + armDir * (5 - s * 3.5);
      targetFHandY = targetFShY + 8.5;
      const fElb = solve2BoneIK(targetFShX, targetFShY, targetFHandX, targetFHandY, 7.5, 7.5, 1);
      targetFElbX = fElb.x;
      targetFElbY = fElb.y;
    } else {
      const b = Math.sin(tSec * 3.8);
      targetHipY = 16.5 + b * 0.6;
      targetShoulderY = 1.5 + b * 0.6;
      targetTorsoPitch = 0.24;
      targetHeadPitch = -0.08;
      targetLFootX = legDir * -9.5;
      targetLFootY = 28;
      targetLKnee = solve2BoneIK(-1.5, targetHipY, targetLFootX, targetLFootY - 2, 10.5, 10.5, -1);
      targetRFootX = legDir * 9.5;
      targetRFootY = 28;
      targetRKnee = solve2BoneIK(1.5, targetHipY, targetRFootX, targetRFootY - 2, 10.5, 10.5, -1);
      targetBShX = armDir * 4.5;
      targetBShY = targetShoulderY + 2;
      targetBHandX = targetBShX + armDir * 7.5;
      targetBHandY = targetBShY + 6 + b * 0.5;
      const bElb = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, 1);
      targetBElbX = bElb.x;
      targetBElbY = bElb.y;
      targetFShX = armDir * -4.5;
      targetFShY = targetShoulderY + 2;
      targetFHandX = targetFShX + armDir * 5.5;
      targetFHandY = targetFShY + 9 + b * 0.5;
      const fElb = solve2BoneIK(targetFShX, targetFShY, targetFHandX, targetFHandY, 7.5, 7.5, 1);
      targetFElbX = fElb.x;
      targetFElbY = fElb.y;
    }
  } else if (isTurning) {
    targetTorsoPitch = -0.5 * (1 - turnProgress);
    targetHeadPitch = -0.1;
    targetHipY = 12 + cO + 5;
    targetShoulderY = -8 + cO;
    targetLFootX = legDir * 16;
    targetLFootY = 28;
    targetLKnee = calcKnee(0, targetHipY, targetLFootX, targetLFootY, legDir * 0.8);
    targetRFootX = legDir * -4;
    targetRFootY = 28;
    targetRKnee = calcKnee(0, targetHipY, targetRFootX, targetRFootY, legDir * -0.4);
    targetBShX = armDir * -6;
    targetBShY = targetShoulderY + 3;
    targetBElbX = targetBShX - armDir * 6;
    targetBElbY = targetBShY + 5;
    targetBHandX = targetBElbX - armDir * 4;
    targetBHandY = targetBElbY + 4;
    targetFShX = armDir * 5;
    targetFShY = targetShoulderY + 3;
    targetFElbX = targetFShX + armDir * 8;
    targetFElbY = targetFShY + 5;
    targetFHandX = targetFElbX + armDir * 4;
    targetFHandY = targetFElbY + 6;
  } else if (isLocomoting) {
    const isHeavyClass = f.jg || perk === "tank" || perk === "demolition";
    const isStealthClass = perk === "ninja" || perk === "assassin";
    const isSpeedClass = perk === "sprinter" || perk === "acrobat";
    const hasSpeedBuff = (f.buffAdrenaline > 0) || (f._moveSpeed > 420);
    const baseLean = isHeavyClass ? 0.04 : isStealthClass ? 0.24 : isSpeedClass ? 0.15 : 0.08;
    const bounceMult = isHeavyClass ? 0.65 : isStealthClass ? 0.78 : isSpeedClass ? 1.08 : 1.0;
    const armAmp = (isHeavyClass ? 0.78 : isSpeedClass ? 1.12 : 1.0) * (hasSpeedBuff ? 1.12 : 1.0);
    const stealthSweep = isStealthClass ? 0.32 : 0;

    targetTorsoPitch = baseLean + (hasSpeedBuff ? 0.09 : 0) + Math.sin(runPhase) * 0.04;
    targetHeadPitch = (isStealthClass ? -0.14 : (hasSpeedBuff ? -0.09 : 0)) + Math.sin(runPhase - PI / 2) * -0.08;
    targetHipY = 12 + cO + ikBob * 0.55 * bounceMult + idleHipY;
    targetShoulderY = -8 + cO + ikBob * 0.35 * bounceMult + aimPitch - fireBrace + idleShoulderY;
    const thighLen = 10, calfLen = 10;
    const leftKneeAngle = leftQuadSine * 1.1 - 0.07;
    const lAnkleTheta = (runPhase - Math.PI / 4) % (Math.PI * 2);
    const lAnkleNorm = (lAnkleTheta + Math.PI * 2) % (Math.PI * 2);
    const leftAnkleAngle = Math.max(0, Math.sin(lAnkleNorm * 0.66)) * 1.7;
    targetLKnee = {
      x: -Math.sin(leftKneeAngle) * thighLen * legDir,
      y: targetHipY + Math.cos(leftKneeAngle) * thighLen
    };
    targetLFootX = targetLKnee.x - Math.sin(leftKneeAngle + leftAnkleAngle) * calfLen * legDir;
    targetLFootY = targetLKnee.y + Math.cos(leftKneeAngle + leftAnkleAngle) * calfLen;
    const rightKneeAngle = -rightQuadSine * 1.1 - 0.07;
    const rAnkleTheta = (runPhase - Math.PI / 4 + Math.PI) % (Math.PI * 2);
    const rAnkleNorm = (rAnkleTheta + Math.PI * 2) % (Math.PI * 2);
    const rightAnkleAngle = Math.max(0, Math.sin(rAnkleNorm * 0.66)) * 1.7;
    targetRKnee = {
      x: -Math.sin(rightKneeAngle) * thighLen * legDir,
      y: targetHipY + Math.cos(rightKneeAngle) * thighLen
    };
    targetRFootX = targetRKnee.x - Math.sin(rightKneeAngle + rightAnkleAngle) * calfLen * legDir;
    targetRFootY = targetRKnee.y + Math.cos(rightKneeAngle + rightAnkleAngle) * calfLen;
    footFollow = true;
    const armLen = 7.6;
    targetBShX = armDir * (4.5 + rightQuadSine * 1.4);
    targetBShY = targetShoulderY + 3;
    const bElbAng = rightQuadSine * 0.95 * armAmp + 1.65 + stealthSweep;
    targetBElbX = targetBShX + Math.cos(bElbAng) * armLen * armDir;
    targetBElbY = targetBShY + Math.sin(bElbAng) * armLen;
    const bWrAng = bElbAng + rightQuadSine * 0.38 * armAmp - Math.PI * (isStealthClass ? 0.24 : 0.48);
    targetBHandX = targetBElbX + Math.cos(bWrAng) * (armLen * 0.92) * armDir;
    targetBHandY = targetBElbY + Math.sin(bWrAng) * (armLen * 0.92);
    targetFShX = armDir * (-4.5 - leftQuadSine * 1.4);
    targetFShY = targetShoulderY + 3;
    const fElbAng = -leftQuadSine * 0.95 * armAmp + 1.65 + stealthSweep;
    targetFElbX = targetFShX + Math.cos(fElbAng) * armLen * armDir;
    targetFElbY = targetFShY + Math.sin(fElbAng) * armLen;
    const fWrAng = fElbAng - leftQuadSine * 0.38 * armAmp - Math.PI * (isStealthClass ? 0.24 : 0.48);
    targetFHandX = targetFElbX + Math.cos(fWrAng) * (armLen * 0.92) * armDir;
    targetFHandY = targetFElbY + Math.sin(fWrAng) * (armLen * 0.92);
  } else {
    const tSec = now * 1e-3;
    // Nefes + yavaş ağırlık aktarımı; ayaklar sabit, dizler hafif kırık.
    const b = Math.sin(tSec * 2.6);
    const sway = Math.sin(tSec * 1.3);
    targetTorsoPitch = 0.03 + b * 0.015;
    targetHeadPitch = Math.sin(tSec * 1.6) * 0.03;
    targetHipY = 9 + cO + b * 0.5;
    targetShoulderY = -9.6 + cO + aimPitch - fireBrace + b * 0.9;
    targetLFootX = legDir * -3.5;
    targetLFootY = 29.4;
    targetLKnee = solve2BoneIK(-1.5 + sway * 0.35, targetHipY, targetLFootX, targetLFootY - 2, 9.3, 9.3, -1);
    targetRFootX = legDir * 5.0;
    targetRFootY = 28.5;
    targetRKnee = solve2BoneIK(1.5 + sway * 0.35, targetHipY, targetRFootX, targetRFootY - 2, 9.0, 9.0, -1);
    legIK = 0;
    targetBShX = armDir * 4.5;
    targetBShY = targetShoulderY + 2.5;
    targetBHandX = targetBShX + armDir * 4.5;
    targetBHandY = targetBShY + 11.2 + b * 0.6;
    const bElb = solve2BoneIK(targetBShX, targetBShY, targetBHandX, targetBHandY, 7.5, 7.5, 1);
    targetBElbX = bElb.x;
    targetBElbY = bElb.y;
    targetFShX = armDir * -4.5;
    targetFShY = targetShoulderY + 2.5;
    targetFHandX = targetFShX + armDir * 6.0;
    targetFHandY = targetFShY + 11.4 + b * 0.6;
    const fElb = solve2BoneIK(targetFShX, targetFShY, targetFHandX, targetFHandY, 7.5, 7.5, 1);
    targetFElbX = fElb.x;
    targetFElbY = fElb.y;
  }
  const blendRate = 1 - Math.exp(-22 * dt);
  if (pState.blendTorsoPitch === void 0) pState.blendTorsoPitch = targetTorsoPitch;
  if (pState.blendHeadPitch === void 0) pState.blendHeadPitch = targetHeadPitch;
  if (pState.blendHipY === void 0) pState.blendHipY = targetHipY;
  if (pState.blendShoulderY === void 0) pState.blendShoulderY = targetShoulderY;
  if (pState.blendLFootX === void 0) pState.blendLFootX = targetLFootX;
  if (pState.blendLFootY === void 0) pState.blendLFootY = targetLFootY;
  if (pState.blendLKnee === void 0) pState.blendLKnee = { x: targetLKnee.x, y: targetLKnee.y };
  if (pState.blendRFootX === void 0) pState.blendRFootX = targetRFootX;
  if (pState.blendRFootY === void 0) pState.blendRFootY = targetRFootY;
  if (pState.blendRKnee === void 0) pState.blendRKnee = { x: targetRKnee.x, y: targetRKnee.y };
  if (pState.blendBShX === void 0) pState.blendBShX = targetBShX;
  if (pState.blendBShY === void 0) pState.blendBShY = targetBShY;
  if (pState.blendBElbX === void 0) pState.blendBElbX = targetBElbX;
  if (pState.blendBElbY === void 0) pState.blendBElbY = targetBElbY;
  if (pState.blendBHandX === void 0) pState.blendBHandX = targetBHandX;
  if (pState.blendBHandY === void 0) pState.blendBHandY = targetBHandY;
  if (pState.blendFShX === void 0) pState.blendFShX = targetFShX;
  if (pState.blendFShY === void 0) pState.blendFShY = targetFShY;
  if (pState.blendFElbX === void 0) pState.blendFElbX = targetFElbX;
  if (pState.blendFElbY === void 0) pState.blendFElbY = targetFElbY;
  if (pState.blendFHandX === void 0) pState.blendFHandX = targetFHandX;
  if (pState.blendFHandY === void 0) pState.blendFHandY = targetFHandY;
  pState.blendTorsoPitch += (targetTorsoPitch - pState.blendTorsoPitch) * blendRate;
  pState.blendHeadPitch += (targetHeadPitch - pState.blendHeadPitch) * blendRate;
  pState.blendHipY += (targetHipY - pState.blendHipY) * blendRate;
  pState.blendShoulderY += (targetShoulderY - pState.blendShoulderY) * blendRate;
  pState.blendLFootX += (targetLFootX - pState.blendLFootX) * blendRate;
  pState.blendLFootY += (targetLFootY - pState.blendLFootY) * blendRate;
  pState.blendLKnee.x += (targetLKnee.x - pState.blendLKnee.x) * blendRate;
  pState.blendLKnee.y += (targetLKnee.y - pState.blendLKnee.y) * blendRate;
  pState.blendRFootX += (targetRFootX - pState.blendRFootX) * blendRate;
  pState.blendRFootY += (targetRFootY - pState.blendRFootY) * blendRate;
  pState.blendRKnee.x += (targetRKnee.x - pState.blendRKnee.x) * blendRate;
  pState.blendRKnee.y += (targetRKnee.y - pState.blendRKnee.y) * blendRate;
  pState.blendBShX += (targetBShX - pState.blendBShX) * blendRate;
  pState.blendBShY += (targetBShY - pState.blendBShY) * blendRate;
  pState.blendBElbX += (targetBElbX - pState.blendBElbX) * blendRate;
  pState.blendBElbY += (targetBElbY - pState.blendBElbY) * blendRate;
  pState.blendBHandX += (targetBHandX - pState.blendBHandX) * blendRate;
  pState.blendBHandY += (targetBHandY - pState.blendBHandY) * blendRate;
  pState.blendFShX += (targetFShX - pState.blendFShX) * blendRate;
  pState.blendFShY += (targetFShY - pState.blendFShY) * blendRate;
  pState.blendFElbX += (targetFElbX - pState.blendFElbX) * blendRate;
  pState.blendFElbY += (targetFElbY - pState.blendFElbY) * blendRate;
  pState.blendFHandX += (targetFHandX - pState.blendFHandX) * blendRate;
  pState.blendFHandY += (targetFHandY - pState.blendFHandY) * blendRate;
  // Koşu/idle'da diz, yumuşatılmış kalça ve ayaktan yeniden çözülür (bacak boyu uzayıp kısalmaz).
  if (legIK) {
    pState.blendLKnee = solve2BoneIK(-1.5, pState.blendHipY, pState.blendLFootX, pState.blendLFootY - 2, legIK, legIK, -1);
    pState.blendRKnee = solve2BoneIK(1.5, pState.blendHipY, pState.blendRFootX, pState.blendRFootY - 2, legIK, legIK, -1);
  }
  return {
    torsoPitch: pState.blendTorsoPitch,
    headPitch: pState.blendHeadPitch,
    hipY: pState.blendHipY,
    shoulderY: pState.blendShoulderY,
    lFootX: pState.blendLFootX,
    lFootY: pState.blendLFootY,
    lKnee: pState.blendLKnee,
    rFootX: pState.blendRFootX,
    rFootY: pState.blendRFootY,
    rKnee: pState.blendRKnee,
    bShX: pState.blendBShX,
    bShY: pState.blendBShY,
    bElbX: pState.blendBElbX,
    bElbY: pState.blendBElbY,
    bHandX: pState.blendBHandX,
    bHandY: pState.blendBHandY,
    fShX: pState.blendFShX,
    fShY: pState.blendFShY,
    fElbX: pState.blendFElbX,
    fElbY: pState.blendFElbY,
    fHandX: pState.blendFHandX,
    fHandY: pState.blendFHandY,
    armDir,
    legDir,
    footFollow
  };
}
