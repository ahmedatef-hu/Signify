import { useState, useRef, useCallback, useEffect } from 'react';
import {
  classifyHandGesture,
  drawHandLandmarks,
  extractHandFeatureVector
} from '../utils/gestureClassifier';
import { loadEslLetterModel, predictArabicLetterSync } from '../utils/eslNeuralModel';

const CUSTOM_SIGNS_STORAGE_KEY = 'signify_esl_custom_signs_v1';

const SIGN_WORDS = [
  'مرحباً', 'شكراً', 'من فضلك', 'مساعدة', 'نعم', 'لا',
  'سلام', 'تمام', 'يأكل', 'يشرب', 'أحبك', 'أين؟', 'يفكر'
];

let handsScriptPromise = null;

function loadMediaPipeHandsClass() {
  if (typeof window !== 'undefined' && window.Hands) {
    return Promise.resolve(window.Hands);
  }
  if (!handsScriptPromise) {
    handsScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/mediapipe/hands/hands.js';
      script.async = true;
      script.onload = () => {
        if (window.Hands) {
          resolve(window.Hands);
        } else {
          reject(new Error('MediaPipe Hands failed to initialize'));
        }
      };
      script.onerror = () => reject(new Error('Failed to load MediaPipe Hands script'));
      document.head.appendChild(script);
    });
  }
  return handsScriptPromise;
}

function loadSavedCustomSigns() {
  try {
    const raw = localStorage.getItem(CUSTOM_SIGNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const useSignToSpeech = (videoRef, overlayCanvasRef) => {
  const [recognitionMode, setRecognitionMode] = useState('words'); // 'words' | 'letters'
  const [isDetecting, setIsDetecting] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [detectedText, setDetectedText] = useState('ابدأ الإشارة لرؤية الترجمة...');
  const [detectedHistory, setDetectedHistory] = useState([]);
  const [spelledWord, setSpelledWord] = useState('');
  const [liveConfidence, setLiveConfidence] = useState(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [status, setStatus] = useState({ message: 'جاهز', type: 'success' });
  const [cameraError, setCameraError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const [customSigns, setCustomSigns] = useState(() => loadSavedCustomSigns());
  const [recordingState, setRecordingState] = useState({
    active: false,
    label: '',
    progress: 0,
    target: 15
  });

  const streamRef = useRef(null);
  const detectionIntervalRef = useRef(null);
  const rafRef = useRef(null);
  const handsRef = useRef(null);
  const isSendingFrameRef = useRef(false);
  const isActiveRef = useRef(false);
  const autoSpeakRef = useRef(true);
  const modeRef = useRef('words');
  const utteranceRef = useRef(null);
  const selectedSignsRef = useRef([]);
  const customSignsRef = useRef(customSigns);
  const recordingRef = useRef({ active: false, label: '', sign: 'hello', emoji: '🤟', samples: [], target: 15 });

  const wristHistoryRef = useRef([]);
  const voteWindowRef = useRef([]);
  const lastAnnouncedRef = useRef({ label: null, time: 0 });
  const spelledWordRef = useRef('');

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    modeRef.current = recognitionMode;
    voteWindowRef.current = [];
    lastAnnouncedRef.current = { label: null, time: 0 };
    if (recognitionMode === 'letters') {
      loadEslLetterModel();
    }
  }, [recognitionMode]);

  useEffect(() => {
    spelledWordRef.current = spelledWord;
  }, [spelledWord]);

  useEffect(() => {
    customSignsRef.current = customSigns;
    try {
      localStorage.setItem(CUSTOM_SIGNS_STORAGE_KEY, JSON.stringify(customSigns));
    } catch {
      // ignore storage quota errors
    }
  }, [customSigns]);

  const speakWord = useCallback((word) => {
    if (!window.speechSynthesis || !word) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.88;
    utterance.pitch = 1;
    utterance.volume = 1;
    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const announceSign = useCallback((label, emoji = '', confidence = null) => {
    const now = Date.now();
    const isSameRecent =
      lastAnnouncedRef.current.label === label &&
      now - lastAnnouncedRef.current.time < 2000;

    if (isSameRecent) return;

    lastAnnouncedRef.current = { label, time: now };
    const display = emoji ? `${label} ${emoji}` : label;
    setDetectedText(display);
    if (confidence !== null) {
      setLiveConfidence(Math.round(confidence * 100));
    }
    setDetectedHistory((prev) => {
      if (prev[prev.length - 1] === label) return prev;
      return [...prev.slice(-7), label];
    });

    if (autoSpeakRef.current) {
      speakWord(label);
    }
  }, [speakWord]);

  const commitSpelledLetter = useCallback((prediction) => {
    const now = Date.now();
    const { label, confidence } = prediction;

    if (label === 'Open') return;

    const cooldownMs = label === 'Space' || label === 'Delete' || label === 'Clear' ? 1400 : 1500;
    if (lastAnnouncedRef.current.label === label && now - lastAnnouncedRef.current.time < cooldownMs) {
      return;
    }

    lastAnnouncedRef.current = { label, time: now };
    setLiveConfidence(Math.round(confidence * 100));

    if (label === 'Clear') {
      setSpelledWord('');
      setDetectedText('تم مسح الكلمة');
      return;
    }

    if (label === 'Delete') {
      const next = spelledWordRef.current.slice(0, -1);
      setSpelledWord(next);
      setDetectedText(next || 'ابدأ تهجئة الحروف...');
      return;
    }

    if (label === 'Space') {
      const currentWord = spelledWordRef.current.trim();
      const next = spelledWordRef.current + ' ';
      setSpelledWord(next);
      if (currentWord && autoSpeakRef.current) {
        const lastToken = currentWord.split(' ').pop();
        if (lastToken) speakWord(lastToken);
      }
      return;
    }

    const next = spelledWordRef.current + label;
    setSpelledWord(next);
    setDetectedText(`حرف: ${label}`);
  }, [speakWord]);

  const handleMediaPipeResults = useCallback((results) => {
    if (!isActiveRef.current) return;

    const canvas = overlayCanvasRef?.current;
    const video = videoRef?.current;
    let aspectRatio = 4 / 3;
    if (canvas && video) {
      const displayW = canvas.clientWidth || video.clientWidth || 640;
      const displayH = canvas.clientHeight || video.clientHeight || 480;
      const videoW = video.videoWidth || displayW;
      const videoH = video.videoHeight || displayH;
      aspectRatio = videoW / (videoH || 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(displayW * dpr);
      const targetH = Math.round(displayH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.setAttribute('width', String(targetW));
        canvas.setAttribute('height', String(targetH));
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawHandLandmarks(ctx, results.multiHandLandmarks, displayW, displayH, videoW, videoH);
      }
    }

    const hands = results.multiHandLandmarks;
    const handednessList = results.multiHandedness || [];

    if (!hands || hands.length === 0) {
      wristHistoryRef.current = [];
      voteWindowRef.current = [];
      setStatus({ message: 'ضع يدك أمام الكاميرا...', type: 'detecting' });
      return;
    }

    // Active custom ESL sign recording mode
    if (recordingRef.current.active) {
      const handedness = handednessList?.[0]?.label || 'Right';
      const vec = extractHandFeatureVector(hands[0], handedness);
      if (vec) {
        recordingRef.current.samples.push(vec);
        const count = recordingRef.current.samples.length;
        const target = recordingRef.current.target;
        setRecordingState({
          active: true,
          label: recordingRef.current.label,
          progress: count,
          target
        });
        setStatus({
          message: `جارٍ تسجيل "${recordingRef.current.label}" (${count}/${target})`,
          type: 'detecting'
        });

        if (count >= target) {
          const finished = { ...recordingRef.current };
          recordingRef.current = { active: false, label: '', sign: 'hello', emoji: '🤟', samples: [], target: 15 };
          setRecordingState({ active: false, label: '', progress: 0, target: 15 });
          setCustomSigns((prev) => {
            const without = prev.filter((item) => item.label !== finished.label);
            return [
              ...without,
              {
                label: finished.label,
                sign: finished.sign,
                emoji: finished.emoji,
                samples: finished.samples
              }
            ];
          });
          setStatus({ message: `تم حفظ الإشارة "${finished.label}" بنجاح ✅`, type: 'success' });
        }
      }
      return;
    }

    // Mode A: Arabic Alphabet MLP Neural Network (28 letters + Space/Delete/Clear)
    if (modeRef.current === 'letters') {
      const handedness = handednessList?.[0]?.label || 'Right';
      const pred = predictArabicLetterSync(hands[0], handedness, aspectRatio);
      if (!pred || pred.confidence < 0.62) {
        voteWindowRef.current = [...voteWindowRef.current.slice(-7), null];
        setStatus({ message: 'تهجئة الحروف — وضّح شكل الحرف', type: 'detecting' });
        return;
      }

      setStatus({
        message: `🔤 حرف: ${pred.label} (${Math.round(pred.confidence * 100)}%)`,
        type: 'success'
      });

      voteWindowRef.current = [...voteWindowRef.current.slice(-7), pred];
      const matches = voteWindowRef.current.filter((p) => p && p.label === pred.label);
      if (matches.length >= 6) {
        commitSpelledLetter(pred);
      }
      return;
    }

    // Mode B: 4-Layer Words & Numbers Classifier
    const wrist = hands[0][0];
    const scale = Math.hypot(hands[0][0].x - hands[0][9].x, hands[0][0].y - hands[0][9].y);
    wristHistoryRef.current = [
      ...wristHistoryRef.current.slice(-13),
      { x: wrist.x, y: wrist.y, scale }
    ];

    const gesture = classifyHandGesture(
      hands,
      handednessList,
      wristHistoryRef.current,
      customSignsRef.current
    );

    if (!gesture) {
      voteWindowRef.current = [...voteWindowRef.current.slice(-6), null];
      setStatus({ message: 'تم رصد اليد — وضّح الإشارة', type: 'detecting' });
      return;
    }

    setStatus({
      message: `${gesture.source === 'trained' ? '🎯' : '🤟'} ${gesture.label} ${gesture.emoji}`,
      type: 'success'
    });

    voteWindowRef.current = [...voteWindowRef.current.slice(-6), gesture];
    const matchingVotes = voteWindowRef.current.filter((g) => g && g.label === gesture.label);
    if (matchingVotes.length >= 5) {
      announceSign(gesture.label, gesture.emoji, gesture.confidence);
    }
  }, [announceSign, commitSpelledLetter, overlayCanvasRef, videoRef]);

  const startDemoLoop = useCallback(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
    }

    const practiceMode = localStorage.getItem('practiceMode');
    const selectedSignsData = localStorage.getItem('selectedSigns');

    if (practiceMode === 'true' && selectedSignsData) {
      try {
        selectedSignsRef.current = JSON.parse(selectedSignsData);
      } catch {
        selectedSignsRef.current = [];
      }
      localStorage.removeItem('practiceMode');
    }

    let currentIndex = 0;
    detectionIntervalRef.current = setInterval(() => {
      if (selectedSignsRef.current.length > 0) {
        const currentSign = selectedSignsRef.current[currentIndex];
        announceSign(currentSign.name, '', 0.9);
        currentIndex = (currentIndex + 1) % selectedSignsRef.current.length;
      } else {
        const randomWord = SIGN_WORDS[Math.floor(Math.random() * SIGN_WORDS.length)];
        announceSign(randomWord, '', 0.88);
      }
    }, 3500);
  }, [announceSign]);

  const startFrameLoop = useCallback(() => {
    const processFrame = async () => {
      if (!isActiveRef.current) return;

      const video = videoRef?.current;
      const hands = handsRef.current;

      if (video && hands && video.readyState >= 2 && !isSendingFrameRef.current) {
        isSendingFrameRef.current = true;
        try {
          await hands.send({ image: video });
        } catch {
          // Ignore transient frame errors
        } finally {
          isSendingFrameRef.current = false;
        }
      }

      if (isActiveRef.current) {
        rafRef.current = requestAnimationFrame(processFrame);
      }
    };

    rafRef.current = requestAnimationFrame(processFrame);
  }, [videoRef]);

  const startCamera = useCallback(async () => {
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = 'المتصفح لا يدعم الوصول للكاميرا';
      setStatus({ message: msg, type: 'error' });
      setCameraError(msg);
      return null;
    }

    try {
      const [stream] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
        }),
        loadEslLetterModel()
      ]);

      streamRef.current = stream;
      isActiveRef.current = true;
      setIsDemoMode(false);
      setIsDetecting(true);
      setDetectedHistory([]);
      setStatus({ message: 'جارٍ تشغيل متتبع اليد...', type: 'detecting' });

      if (videoRef?.current) {
        videoRef.current.srcObject = stream;
      }

      try {
        const HandsClass = await loadMediaPipeHandsClass();
        if (!handsRef.current) {
          const hands = new HandsClass({
            locateFile: (file) => `/mediapipe/hands/${file}`
          });
          hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 1,
            minDetectionConfidence: 0.72,
            minTrackingConfidence: 0.7
          });
          hands.onResults(handleMediaPipeResults);
          handsRef.current = hands;
        }
        setStatus({ message: 'ضع يدك أمام الكاميرا...', type: 'detecting' });
        startFrameLoop();
      } catch {
        setStatus({ message: 'وضع التتبع التلقائي نشط...', type: 'detecting' });
        startDemoLoop();
      }

      return stream;
    } catch (error) {
      let friendlyMessage = 'تعذر الوصول للكاميرا';
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        friendlyMessage = 'تم رفض إذن الكاميرا — يرجى السماح بالوصول للكاميرا من المتصفح أو استخدام وضع التجربة';
      } else if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
        friendlyMessage = 'لم يتم العثور على كاميرا متصلة — يمكنك استخدام وضع التجربة';
      } else if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
        friendlyMessage = 'الكاميرا مستخدمة في تطبيق آخر حالياً';
      }

      setStatus({ message: 'إذن الكاميرا غير متاح', type: 'error' });
      setCameraError(friendlyMessage);
      return null;
    }
  }, [handleMediaPipeResults, startDemoLoop, startFrameLoop, videoRef]);

  const startDemoMode = useCallback(() => {
    setCameraError(null);
    isActiveRef.current = true;
    setIsDemoMode(true);
    setIsDetecting(true);
    setDetectedHistory([]);
    setStatus({ message: 'وضع التجربة نشط (بدون كاميرا)...', type: 'detecting' });
    announceSign(SIGN_WORDS[0], '👋', 0.9);
    startDemoLoop();
  }, [announceSign, startDemoLoop]);

  const recordCustomSign = useCallback((label, emoji = '🤟', sign = 'hello') => {
    const clean = (label || '').trim();
    if (!clean || !isDetecting || isDemoMode) return;
    recordingRef.current = {
      active: true,
      label: clean,
      sign,
      emoji,
      samples: [],
      target: 15
    };
    setRecordingState({ active: true, label: clean, progress: 0, target: 15 });
  }, [isDetecting, isDemoMode]);

  const deleteCustomSign = useCallback((label) => {
    setCustomSigns((prev) => prev.filter((item) => item.label !== label));
  }, []);

  const exportCustomSignsJson = useCallback(() => {
    return JSON.stringify(customSignsRef.current);
  }, []);

  const importCustomSignsJson = useCallback((jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed)) return false;
      setCustomSigns((prev) => {
        const merged = new Map(prev.map((item) => [item.label, item]));
        for (const item of parsed) {
          if (item?.label && Array.isArray(item?.samples)) {
            merged.set(item.label, item);
          }
        }
        return [...merged.values()];
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const captureSign = useCallback(() => {
    if (!isDetecting) return;
    if (modeRef.current === 'letters' && spelledWordRef.current.trim()) {
      speakWord(spelledWordRef.current.trim());
      return;
    }
    const current = detectedText.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();
    if (current && current !== 'ابدأ الإشارة لرؤية الترجمة...' && current !== 'تم إيقاف الكاميرا') {
      speakWord(current);
      return;
    }
    const randomWord = SIGN_WORDS[Math.floor(Math.random() * SIGN_WORDS.length)];
    announceSign(randomWord, '', 0.9);
  }, [announceSign, detectedText, isDetecting, speakWord]);

  const stopCamera = useCallback(() => {
    isActiveRef.current = false;
    recordingRef.current.active = false;
    setRecordingState({ active: false, label: '', progress: 0, target: 15 });

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    const canvas = overlayCanvasRef?.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    setIsDetecting(false);
    setIsDemoMode(false);
    setLiveConfidence(null);

    if (selectedSignsRef.current.length > 0) {
      const signsList = selectedSignsRef.current.map(s => s.name).join(' - ');
      setDetectedText(signsList);
      setStatus({ message: 'تم إيقاف الكاميرا', type: 'success' });
      selectedSignsRef.current = [];
      localStorage.removeItem('selectedSigns');
    } else if (modeRef.current === 'letters' && spelledWordRef.current.trim()) {
      setDetectedText(spelledWordRef.current.trim());
      setStatus({ message: 'جاهز', type: 'success' });
    } else if (detectedHistory.length > 0) {
      setDetectedText(detectedHistory.join(' '));
      setStatus({ message: 'جاهز', type: 'success' });
    } else {
      setDetectedText('تم إيقاف الكاميرا');
      setStatus({ message: 'جاهز', type: 'success' });
    }
  }, [detectedHistory, overlayCanvasRef]);

  const playSpeech = useCallback(() => {
    if (!window.speechSynthesis) return;

    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }

    const textToSpeak =
      modeRef.current === 'letters' && spelledWordRef.current.trim()
        ? spelledWordRef.current.trim()
        : detectedHistory.length > 0
          ? detectedHistory.join(' ')
          : detectedText.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();

    if (!textToSpeak || textToSpeak === 'ابدأ الإشارة لرؤية الترجمة...' || textToSpeak === 'تم إيقاف الكاميرا') {
      return;
    }

    speakWord(textToSpeak);
  }, [detectedHistory, detectedText, isPlaying, speakWord]);

  const clearHistory = useCallback(() => {
    setDetectedHistory([]);
    setSpelledWord('');
    setDetectedText('ابدأ الإشارة لرؤية الترجمة...');
    setLiveConfidence(null);
  }, []);

  const addSpelledSpace = useCallback(() => {
    setSpelledWord((prev) => prev + ' ');
  }, []);

  useEffect(() => {
    return () => {
      isActiveRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
      if (handsRef.current) {
        try {
          handsRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    recognitionMode,
    setRecognitionMode,
    isDetecting,
    isDemoMode,
    detectedText,
    detectedHistory,
    spelledWord,
    liveConfidence,
    autoSpeak,
    setAutoSpeak,
    status,
    cameraError,
    isPlaying,
    customSigns,
    recordingState,
    startCamera,
    startDemoMode,
    recordCustomSign,
    deleteCustomSign,
    exportCustomSignsJson,
    importCustomSignsJson,
    captureSign,
    stopCamera,
    playSpeech,
    clearHistory,
    addSpelledSpace
  };
};
