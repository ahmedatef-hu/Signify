// 4-Layer Egyptian & Unified Arabic Sign Language Classifier (Handshape, Palm Orientation, Zone, Motion)

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
];

function sub3D(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) };
}

function dot3D(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross3D(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  };
}

function norm3D(v) {
  return Math.hypot(v.x, v.y, v.z);
}

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function dist3D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

function jointAngleDeg(a, b, c) {
  const v1 = sub3D(a, b);
  const v2 = sub3D(c, b);
  const mag = norm3D(v1) * norm3D(v2);
  if (mag < 1e-6) return 180;
  const cos = Math.min(1, Math.max(-1, dot3D(v1, v2) / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

function getFingerCurl(lm, mcp, pip, dip, tip) {
  const a1 = jointAngleDeg(lm[0], lm[mcp], lm[pip]);
  const a2 = jointAngleDeg(lm[mcp], lm[pip], lm[dip]);
  const a3 = jointAngleDeg(lm[pip], lm[dip], lm[tip]);
  const avg = a1 * 0.2 + a2 * 0.45 + a3 * 0.35;
  return Math.min(1, Math.max(0, (168 - avg) / 85));
}

function getThumbCurl(lm) {
  const angle1 = jointAngleDeg(lm[1], lm[2], lm[3]);
  const angle2 = jointAngleDeg(lm[2], lm[3], lm[4]);
  const avg = (angle1 + angle2) * 0.5;
  const palmScale = dist3D(lm[0], lm[9]) || 0.15;
  const thumbOut = dist3D(lm[4], lm[5]) / palmScale;
  const angleCurl = Math.min(1, Math.max(0, (165 - avg) / 70));
  const tuckedCurl = thumbOut < 0.45 ? 0.85 : 0;
  return Math.max(angleCurl, tuckedCurl);
}

function getPalmNormal(lm, handednessLabel = 'Right') {
  const vIndex = sub3D(lm[5], lm[0]);
  const vPinky = sub3D(lm[17], lm[0]);
  let n = cross3D(vIndex, vPinky);
  if (handednessLabel === 'Left') {
    n = { x: -n.x, y: -n.y, z: -n.z };
  }
  const len = norm3D(n) || 1;
  return { x: n.x / len, y: n.y / len, z: n.z / len };
}

export function extractHandFeatureVector(lm, handednessLabel = 'Right') {
  if (!lm || lm.length < 21) return null;
  const wrist = lm[0];
  const scale = dist3D(wrist, lm[9]) || 0.15;
  const mirrorX = handednessLabel === 'Left' ? -1 : 1;

  const features = [];
  for (let i = 0; i < 21; i++) {
    features.push(((lm[i].x - wrist.x) * mirrorX) / scale);
    features.push((lm[i].y - wrist.y) / scale);
    features.push(((lm[i].z || 0) - (wrist.z || 0)) / scale);
  }

  features.push(getThumbCurl(lm));
  features.push(getFingerCurl(lm, 5, 6, 7, 8));
  features.push(getFingerCurl(lm, 9, 10, 11, 12));
  features.push(getFingerCurl(lm, 13, 14, 15, 16));
  features.push(getFingerCurl(lm, 17, 18, 19, 20));

  const normal = getPalmNormal(lm, handednessLabel);
  features.push(normal.x * mirrorX, normal.y, normal.z);

  return features;
}

function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum / a.length);
}

export function matchCustomSignKNN(featureVec, customDataset) {
  if (!featureVec || !Array.isArray(customDataset) || customDataset.length === 0) {
    return null;
  }

  const scored = [];
  for (const entry of customDataset) {
    if (!entry?.samples?.length) continue;
    for (const sample of entry.samples) {
      if (sample.length !== featureVec.length) continue;
      const dist = euclideanDistance(featureVec, sample);
      scored.push({ label: entry.label, sign: entry.sign || 'hello', emoji: entry.emoji || '🤟', dist });
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => a.dist - b.dist);

  const k = Math.min(5, scored.length);
  const topK = scored.slice(0, k);
  const best = topK[0];

  if (best.dist > 0.34) return null;

  const votes = {};
  for (const item of topK) {
    if (item.dist <= 0.38) {
      const weight = 1 / (item.dist + 0.05);
      votes[item.label] = (votes[item.label] || 0) + weight;
    }
  }

  let winnerLabel = best.label;
  let maxVote = -1;
  for (const [lbl, score] of Object.entries(votes)) {
    if (score > maxVote) {
      maxVote = score;
      winnerLabel = lbl;
    }
  }

  const winnerItem = topK.find((x) => x.label === winnerLabel) || best;
  const confidence = Math.min(0.99, Math.max(0.75, 1 - winnerItem.dist * 1.4));

  return {
    label: winnerItem.label,
    sign: winnerItem.sign,
    emoji: winnerItem.emoji,
    confidence,
    source: 'trained'
  };
}

function getHandFlags(lm, handednessLabel = 'Right') {
  const thumbCurl = getThumbCurl(lm);
  const indexCurl = getFingerCurl(lm, 5, 6, 7, 8);
  const middleCurl = getFingerCurl(lm, 9, 10, 11, 12);
  const ringCurl = getFingerCurl(lm, 13, 14, 15, 16);
  const pinkyCurl = getFingerCurl(lm, 17, 18, 19, 20);

  return {
    thumbCurl,
    indexCurl,
    middleCurl,
    ringCurl,
    pinkyCurl,
    thumbOpen: thumbCurl < 0.42,
    indexOpen: indexCurl < 0.36,
    middleOpen: middleCurl < 0.36,
    ringOpen: ringCurl < 0.36,
    pinkyOpen: pinkyCurl < 0.36,
    thumbClosed: thumbCurl > 0.55,
    indexClosed: indexCurl > 0.55,
    middleClosed: middleCurl > 0.55,
    ringClosed: ringCurl > 0.55,
    pinkyClosed: pinkyCurl > 0.55,
    palmNormal: getPalmNormal(lm, handednessLabel)
  };
}

/**
 * 4-Layer Classifier (Handshape + Palm Orientation + Body/Face Zone + Motion Trajectory)
 */
export function classifyHandGesture(
  multiHandLandmarks,
  multiHandedness = [],
  wristHistory = [],
  customDataset = []
) {
  if (!multiHandLandmarks || multiHandLandmarks.length === 0) {
    return null;
  }

  const primaryLm = multiHandLandmarks[0];
  const handedness = multiHandedness?.[0]?.label || 'Right';

  // 1. User-calibrated KNN signs have highest priority
  if (customDataset && customDataset.length > 0) {
    const vec = extractHandFeatureVector(primaryLm, handedness);
    const knnHit = matchCustomSignKNN(vec, customDataset);
    if (knnHit) return knnHit;
  }

  // 2. Two-hand signs from the 4-layer table
  if (multiHandLandmarks.length >= 2) {
    const h0 = getHandFlags(multiHandLandmarks[0], multiHandedness?.[0]?.label || 'Right');
    const h1 = getHandFlags(multiHandLandmarks[1], multiHandedness?.[1]?.label || 'Left');
    const wristDist = dist2D(multiHandLandmarks[0][0], multiHandLandmarks[1][0]);

    const h0AllOpen = h0.indexOpen && h0.middleOpen && h0.ringOpen && h0.pinkyOpen;
    const h1AllOpen = h1.indexOpen && h1.middleOpen && h1.ringOpen && h1.pinkyOpen;
    const h0Fist = h0.indexClosed && h0.middleClosed && h0.ringClosed && h0.pinkyClosed;
    const h1Fist = h1.indexClosed && h1.middleClosed && h1.ringClosed && h1.pinkyClosed;

    // سيارة (Car): two fists alternating at chest height
    if (h0Fist && h1Fist && wristDist > 0.16 && wristDist < 0.48) {
      return { label: 'سيارة', sign: 'car', emoji: '🚗', confidence: 0.88 };
    }

    // متى؟ (When): one fist + one index finger touching wrist
    if ((h0Fist && h1.indexOpen && h1.middleClosed) || (h1Fist && h0.indexOpen && h0.middleClosed)) {
      if (wristDist < 0.25) {
        return { label: 'متى؟', sign: 'when', emoji: '📅', confidence: 0.88 };
      }
    }

    // بيت (Home): one flat palm + one fist tapping
    if ((h0AllOpen && h1Fist) || (h1AllOpen && h0Fist)) {
      if (wristDist < 0.25) {
        return { label: 'بيت', sign: 'home', emoji: '🏠', confidence: 0.87 };
      }
    }

    if (h0AllOpen && h1AllOpen) {
      // كتاب (Book) / يساعد (Help): two palms close together facing up/inward
      if (wristDist < 0.2) {
        if (h0.palmNormal.y < -0.35 && h1.palmNormal.y < -0.35) {
          return { label: 'يساعد', sign: 'help', emoji: '🤝', confidence: 0.91 };
        }
        return { label: 'كتاب', sign: 'book', emoji: '📖', confidence: 0.89 };
      }
      // صديق (Friend): hands crossed/interlocked on chest
      if (multiHandLandmarks[0][0].y > 0.55 && wristDist < 0.28) {
        return { label: 'صديق', sign: 'friend', emoji: '🫂', confidence: 0.88 };
      }
      // يفتح / يقفل / أهلاً وسهلاً
      if (h0.palmNormal.z < -0.3 && h1.palmNormal.z < -0.3) {
        return { label: 'أهلاً وسهلاً', sign: 'hello', emoji: '👋', confidence: 0.9 };
      }
      return { label: 'يساعد', sign: 'help', emoji: '🆘', confidence: 0.89 };
    }
  }

  // 3. Single-hand 4-layer analysis
  const lm = primaryLm;
  const palmSize = dist3D(lm[0], lm[9]) || 0.15;
  const f = getHandFlags(lm, handedness);

  // Palm orientation flags
  const palmFacingSigner = f.palmNormal.z > 0.32;
  const palmFacingCamera = f.palmNormal.z < -0.25;
  const palmFacingUp = f.palmNormal.y < -0.42;

  // Body & face vertical zones (0 = top/forehead, 1 = bottom/chest)
  const wristY = lm[0].y;
  const tipY = lm[12].y;
  const wristX = lm[0].x;
  const isFaceZone = wristY < 0.58;
  const isSideFaceZone = wristY < 0.6 && (wristX < 0.36 || wristX > 0.64);
  const isChestZone = wristY >= 0.58;

  // Motion trajectory over recent frames
  let dxTotal = 0;
  let dyTotal = 0;
  let lateralRange = 0;
  let verticalRange = 0;
  let scaleDelta = 0;
  if (wristHistory.length >= 6) {
    const first = wristHistory[0];
    const last = wristHistory[wristHistory.length - 1];
    dxTotal = last.x - first.x;
    dyTotal = last.y - first.y;
    const xs = wristHistory.map((p) => p.x);
    const ys = wristHistory.map((p) => p.y);
    lateralRange = Math.max(...xs) - Math.min(...xs);
    verticalRange = Math.max(...ys) - Math.min(...ys);
    if (first.scale && last.scale) {
      scaleDelta = (last.scale - first.scale) / first.scale;
    }
  }

  const thumbTip = lm[4];
  const indexTip = lm[8];
  const middleTip = lm[12];
  const ringTip = lm[16];
  const thumbIndexDist = dist3D(thumbTip, indexTip) / palmSize;

  // هاتف (Phone) vs أحبك / ي: Thumb + Pinky extended
  if (f.thumbOpen && f.indexClosed && f.middleClosed && f.ringClosed && f.pinkyOpen) {
    if (isSideFaceZone || isFaceZone) {
      return { label: 'هاتف', sign: 'phone', emoji: '📞', confidence: 0.92 };
    }
    return { label: 'أحبك', sign: 'love', emoji: '🤟', confidence: 0.89 };
  }

  // أم (Mother) / ماذا؟ (What): Pinky extended alone
  if (f.thumbClosed && f.indexClosed && f.middleClosed && f.ringClosed && f.pinkyOpen) {
    if (isFaceZone && palmFacingSigner) {
      return { label: 'أم', sign: 'mother', emoji: '👩', confidence: 0.9 };
    }
    return { label: 'ماذا؟', sign: 'what', emoji: '❔', confidence: 0.87 };
  }

  // OK / صفر (Zero) / ف: Thumb tip + Index tip circle
  if (thumbIndexDist < 0.38 && f.middleOpen && f.ringOpen && f.pinkyOpen) {
    return { label: 'تمام', sign: 'ok', emoji: '👌', confidence: 0.92 };
  }

  // يأكل (Eat) / صفر (Zero): all fingertips pinched toward thumb
  const pinchCluster =
    (dist3D(thumbTip, indexTip) + dist3D(thumbTip, middleTip) + dist3D(thumbTip, ringTip)) /
    (3 * palmSize);
  if (pinchCluster < 0.45 && f.pinkyClosed) {
    if (isFaceZone) {
      return { label: 'يأكل', sign: 'eat', emoji: '🍽️', confidence: 0.91 };
    }
    if (palmFacingSigner) {
      return { label: 'صفر', sign: '0', emoji: '0️⃣', confidence: 0.88 };
    }
  }

  // يشرب (Drink): C-shape near mouth/chest rising toward face
  const isCShape =
    f.thumbCurl > 0.22 && f.thumbCurl < 0.72 &&
    f.indexCurl > 0.28 && f.indexCurl < 0.75 &&
    f.middleCurl > 0.28 && f.middleCurl < 0.75 &&
    thumbIndexDist > 0.38 && thumbIndexDist < 0.95;
  if (isCShape && (isFaceZone || dyTotal < -0.05)) {
    return { label: 'يشرب', sign: 'drink', emoji: '🥤', confidence: 0.87 };
  }

  // ماء (Water) / ستة (6) / نعم (Yes): Thumb open + 4 fingers closed
  if (f.thumbOpen && f.indexClosed && f.middleClosed && f.ringClosed && f.pinkyClosed) {
    const dyThumb = lm[4].y - lm[2].y;
    if (isFaceZone && palmFacingSigner && Math.abs(dxTotal) < 0.1) {
      // Near mouth -> ماء (Water), beside face -> ستة (6)
      if (wristX > 0.35 && wristX < 0.65 && wristY < 0.55) {
        return { label: 'ماء', sign: 'water', emoji: '💧', confidence: 0.9 };
      }
      return { label: 'ستة', sign: '6', emoji: '6️⃣', confidence: 0.89 };
    }
    if (dyThumb < -palmSize * 0.25) {
      return { label: 'نعم', sign: 'yes', emoji: '👍', confidence: 0.94 };
    }
    if (dyThumb > palmSize * 0.22) {
      return { label: 'لا', sign: 'no', emoji: '👎', confidence: 0.93 };
    }
  }

  // أحبك (ILY): thumb + index + pinky open
  if (f.thumbOpen && f.indexOpen && f.middleClosed && f.ringClosed && f.pinkyOpen) {
    return { label: 'أحبك', sign: 'love', emoji: '🤟', confidence: 0.91 };
  }

  // سبعة (7): thumb + index open (L-shape) beside face
  if (f.thumbOpen && f.indexOpen && f.middleClosed && f.ringClosed && f.pinkyClosed) {
    if (isFaceZone && palmFacingSigner) {
      return { label: 'سبعة', sign: '7', emoji: '7️⃣', confidence: 0.89 };
    }
  }

  // ثمانية (8): thumb + index + middle open beside face
  if (f.thumbOpen && f.indexOpen && f.middleOpen && f.ringClosed && f.pinkyClosed) {
    if (isFaceZone && palmFacingSigner) {
      return { label: 'ثمانية', sign: '8', emoji: '8️⃣', confidence: 0.89 };
    }
  }

  // تسعة (9): thumb + index + middle + ring open beside face
  if (f.thumbOpen && f.indexOpen && f.middleOpen && f.ringOpen && f.pinkyClosed) {
    if (isFaceZone && palmFacingSigner) {
      return { label: 'تسعة', sign: '9', emoji: '9️⃣', confidence: 0.88 };
    }
  }

  // اثنان (2) / يمشي (Walk) / سلام (Peace): index + middle open
  if (!f.thumbOpen && f.indexOpen && f.middleOpen && f.ringClosed && f.pinkyClosed) {
    // Pointing downward -> يمشي (Walk)
    if (lm[8].y > lm[5].y + palmSize * 0.35) {
      return { label: 'يمشي', sign: 'walk', emoji: '🚶', confidence: 0.9 };
    }
    if (palmFacingSigner && isFaceZone) {
      return { label: 'اثنان', sign: '2', emoji: '2️⃣', confidence: 0.9 };
    }
    return { label: 'سلام', sign: 'peace', emoji: '✌️', confidence: 0.91 };
  }

  // ثلاثة (3): index + middle + ring open
  if (f.thumbClosed && f.indexOpen && f.middleOpen && f.ringOpen && f.pinkyClosed) {
    return { label: 'ثلاثة', sign: '3', emoji: '3️⃣', confidence: 0.9 };
  }

  // أربعة (4) vs من فضلك (Please): 4 fingers open, thumb closed
  if (f.thumbClosed && f.indexOpen && f.middleOpen && f.ringOpen && f.pinkyOpen) {
    if (palmFacingUp) {
      return { label: 'من فضلك', sign: 'please', emoji: '🤲', confidence: 0.89 };
    }
    if (palmFacingSigner && isFaceZone) {
      return { label: 'أربعة', sign: '4', emoji: '4️⃣', confidence: 0.9 };
    }
    return { label: 'من فضلك', sign: 'please', emoji: '🤲', confidence: 0.87 };
  }

  // Index finger only: لا / يفكر / أنا / أنت / واحد / عشرة / أين؟
  if (f.indexOpen && f.middleClosed && f.ringClosed && f.pinkyClosed) {
    // Shaking left-right -> لا (No) or أين؟
    if (lateralRange > 0.085) {
      return { label: 'لا', sign: 'no', emoji: '🙅', confidence: 0.9 };
    }
    // Sweeping down & across chest -> عشرة (10)
    if (dyTotal > 0.12 && Math.abs(dxTotal) > 0.08) {
      return { label: 'عشرة', sign: '10', emoji: '🔟', confidence: 0.86 };
    }
    // Near temple -> يفكر (Think)
    if (isSideFaceZone && tipY < 0.45) {
      return { label: 'يفكر', sign: 'think', emoji: '🤔', confidence: 0.89 };
    }
    // Beside face palm toward body -> واحد (1)
    if (isFaceZone && palmFacingSigner) {
      return { label: 'واحد', sign: '1', emoji: '1️⃣', confidence: 0.9 };
    }
    // Chest zone palm inward -> أنا (Me), palm forward -> أنتَ (You)
    if (isChestZone && palmFacingSigner) {
      return { label: 'أنا', sign: 'me', emoji: '👆', confidence: 0.89 };
    }
    if (palmFacingCamera) {
      return { label: 'أنتَ', sign: 'you', emoji: '👉', confidence: 0.88 };
    }
    return { label: 'انتبه', sign: 'attention', emoji: '☝️', confidence: 0.89 };
  }

  // Open palm (all 5 fingers open): خمسة / أب / ينام / يسمع / شكراً / مرحباً / يذهب / يحب
  if (f.thumbOpen && f.indexOpen && f.middleOpen && f.ringOpen && f.pinkyOpen) {
    // Cupped/open hand behind side of head -> يسمع (Hear) or ينام (Sleep)
    if (isSideFaceZone && palmFacingSigner) {
      return { label: 'ينام', sign: 'sleep', emoji: '😴', confidence: 0.87 };
    }
    if (isSideFaceZone && palmFacingCamera) {
      return { label: 'يسمع', sign: 'hear', emoji: '👂', confidence: 0.87 };
    }
    // شكراً (Thank you): hand starts near forehead/chin and moves forward
    if (wristY < 0.56 && (scaleDelta > 0.1 || dyTotal > 0.08)) {
      return { label: 'شكراً', sign: 'thank-you', emoji: '🙏', confidence: 0.91 };
    }
    // أب (Father): open palm steady below chin
    if (wristY >= 0.42 && wristY <= 0.6 && palmFacingSigner && lateralRange < 0.05) {
      return { label: 'أب', sign: 'father', emoji: '👨', confidence: 0.86 };
    }
    // خمسة (5): open palm beside face facing signer
    if (isFaceZone && palmFacingSigner && lateralRange < 0.07) {
      return { label: 'خمسة', sign: '5', emoji: '5️⃣', confidence: 0.9 };
    }
    // يحب (Love): open palm steady on chest facing inward
    if (isChestZone && palmFacingSigner && lateralRange < 0.06) {
      return { label: 'يحب', sign: 'love', emoji: '❤️', confidence: 0.88 };
    }
    // يذهب (Go): outward arc motion
    if (scaleDelta > 0.14) {
      return { label: 'يذهب', sign: 'go', emoji: '🚶', confidence: 0.87 };
    }
    if (palmFacingUp) {
      return { label: 'من فضلك', sign: 'please', emoji: '🤲', confidence: 0.88 };
    }
    if (lateralRange > 0.07 || palmFacingCamera) {
      return { label: 'مرحباً', sign: 'hello', emoji: '👋', confidence: 0.93 };
    }
    return { label: 'مرحباً', sign: 'hello', emoji: '👋', confidence: 0.89 };
  }

  // Closed fist: متى / كم الساعة / شكراً
  if (f.thumbClosed && f.indexClosed && f.middleClosed && f.ringClosed && f.pinkyClosed) {
    if (lateralRange > 0.06 || verticalRange > 0.06) {
      return { label: 'كم الساعة؟', sign: 'time', emoji: '🕐', confidence: 0.85 };
    }
    return { label: 'جد', sign: 'grandfather', emoji: '👴', confidence: 0.82 };
  }

  return null;
}

export function drawHandLandmarks(
  ctx,
  multiHandLandmarks,
  displayWidth,
  displayHeight,
  videoWidth = displayWidth,
  videoHeight = displayHeight
) {
  ctx.clearRect(0, 0, displayWidth, displayHeight);
  if (!multiHandLandmarks || multiHandLandmarks.length === 0) return;

  const vw = videoWidth || displayWidth;
  const vh = videoHeight || displayHeight;
  const videoRatio = vw / vh;
  const boxRatio = displayWidth / displayHeight;

  let drawW = displayWidth;
  let drawH = displayHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (videoRatio > boxRatio) {
    drawH = displayHeight;
    drawW = displayHeight * videoRatio;
    offsetX = (displayWidth - drawW) / 2;
  } else {
    drawW = displayWidth;
    drawH = displayWidth / videoRatio;
    offsetY = (displayHeight - drawH) / 2;
  }

  for (const landmarks of multiHandLandmarks) {
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.95)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = landmarks[startIdx];
      const b = landmarks[endIdx];
      ctx.beginPath();
      ctx.moveTo(offsetX + a.x * drawW, offsetY + a.y * drawH);
      ctx.lineTo(offsetX + b.x * drawW, offsetY + b.y * drawH);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.beginPath();
      ctx.arc(offsetX + lm.x * drawW, offsetY + lm.y * drawH, isTip ? 5 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isTip ? '#34d399' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}
