// Browser inference for the 42->64->32->32 MLP trained on Hana-Shamel/ESL MediaPipe data (28 Arabic letters + controls)

let cachedModel = null;
let loadPromise = null;

export async function loadEslLetterModel() {
  if (cachedModel) return cachedModel;
  if (!loadPromise) {
    loadPromise = fetch('/esl-letter-model.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load ESL letter model');
        return res.json();
      })
      .then((data) => {
        cachedModel = {
          arch: data.arch,
          labels: data.labels,
          W1: new Float32Array(data.W1),
          b1: new Float32Array(data.b1),
          W2: new Float32Array(data.W2),
          b2: new Float32Array(data.b2),
          W3: new Float32Array(data.W3),
          b3: new Float32Array(data.b3)
        };
        return cachedModel;
      })
      .catch(() => {
        loadPromise = null;
        return null;
      });
  }
  return loadPromise;
}

function preprocessLandmarksForMLP(landmarks, handednessLabel = 'Right', aspectRatio = 4 / 3) {
  const wrist = landmarks[0];
  const vec = new Float32Array(42);
  // Training dataset used selfie-flipped Right-hand pixel coordinates.
  // In unflipped browser video: Right hand X must be mirrored (-dx), Left hand X stays (+dx).
  const xSign = handednessLabel === 'Left' ? 1 : -1;

  let maxAbs = 1e-6;
  for (let i = 0; i < 21; i++) {
    const dx = (landmarks[i].x - wrist.x) * aspectRatio * xSign;
    const dy = landmarks[i].y - wrist.y;
    vec[i * 2] = dx;
    vec[i * 2 + 1] = dy;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (ax > maxAbs) maxAbs = ax;
    if (ay > maxAbs) maxAbs = ay;
  }

  for (let i = 0; i < 42; i++) {
    vec[i] /= maxAbs;
  }
  return vec;
}

export function predictArabicLetterSync(landmarks, handednessLabel = 'Right', aspectRatio = 4 / 3) {
  if (!cachedModel || !landmarks || landmarks.length < 21) return null;

  const { arch, labels, W1, b1, W2, b2, W3, b3 } = cachedModel;
  const [IN, H1, H2, OUT] = arch;
  const x = preprocessLandmarksForMLP(landmarks, handednessLabel, aspectRatio);

  const h1 = new Float32Array(H1);
  for (let j = 0; j < H1; j++) {
    let s = b1[j];
    for (let i = 0; i < IN; i++) s += x[i] * W1[i * H1 + j];
    h1[j] = s > 0 ? s : 0;
  }

  const h2 = new Float32Array(H2);
  for (let j = 0; j < H2; j++) {
    let s = b2[j];
    for (let i = 0; i < H1; i++) s += h1[i] * W2[i * H2 + j];
    h2[j] = s > 0 ? s : 0;
  }

  const logits = new Float32Array(OUT);
  let maxL = -Infinity;
  for (let j = 0; j < OUT; j++) {
    let s = b3[j];
    for (let i = 0; i < H2; i++) s += h2[i] * W3[i * OUT + j];
    logits[j] = s;
    if (s > maxL) maxL = s;
  }

  let sumExp = 0;
  let bestIdx = 0;
  let bestExp = 0;
  for (let j = 0; j < OUT; j++) {
    const e = Math.exp(logits[j] - maxL);
    sumExp += e;
    if (e > bestExp) {
      bestExp = e;
      bestIdx = j;
    }
  }

  const confidence = bestExp / (sumExp || 1);
  const rawLabel = labels[bestIdx] || '';
  const displayLabel = rawLabel === 'ھ' ? 'ه' : rawLabel;

  return {
    index: bestIdx,
    label: displayLabel,
    confidence,
    isControl: bestIdx === 0 || bestIdx >= 29
  };
}
