import { useRef, useCallback, useState } from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Features from '../components/Features';
import Learn from '../components/Learn';
import About from '../components/About';
import Footer from '../components/Footer';
import { useSignToSpeech } from '../hooks/useSignToSpeech';
import { useSpeechToSign } from '../hooks/useSpeechToSign';
import { useAvatar } from '../hooks/useAvatar';
import { signConverter } from '../utils/signLanguageConverter';

const ESL_PRESET_LABELS = [
  { label: 'أهلاً', emoji: '👋', sign: 'hello' },
  { label: 'شكراً', emoji: '🙏', sign: 'thank-you' },
  { label: 'من فضلك', emoji: '🤲', sign: 'please' },
  { label: 'نعم', emoji: '👍', sign: 'yes' },
  { label: 'لا', emoji: '🙅', sign: 'no' },
  { label: 'أم', emoji: '👩', sign: 'mother' },
  { label: 'أب', emoji: '👨', sign: 'father' },
  { label: 'أنا', emoji: '👆', sign: 'me' },
  { label: 'يأكل', emoji: '🍽️', sign: 'eat' },
  { label: 'يشرب', emoji: '🥤', sign: 'drink' },
  { label: 'ينام', emoji: '😴', sign: 'sleep' },
  { label: 'يحب', emoji: '❤️', sign: 'love' },
  { label: 'يساعد', emoji: '🤝', sign: 'help' },
  { label: 'هاتف', emoji: '📞', sign: 'phone' },
  { label: 'بيت', emoji: '🏠', sign: 'home' }
];

const QUICK_AVATAR_SIGNS = [
  { sign: 'hello', label: 'أهلاً 👋' },
  { sign: 'thank-you', label: 'شكراً 🙏' },
  { sign: 'please', label: 'من فضلك 🤲' },
  { sign: 'yes', label: 'نعم 👍' },
  { sign: 'no', label: 'لا 🙅' },
  { sign: 'help', label: 'يساعد 🤝' },
  { sign: 'love', label: 'يحب ❤️' },
  { sign: 'eat', label: 'يأكل 🍽️' },
  { sign: 'drink', label: 'يشرب 🥤' },
  { sign: 'sleep', label: 'ينام 😴' },
  { sign: 'phone', label: 'هاتف 📞' },
  { sign: 'home', label: 'بيت 🏠' },
  { sign: 'think', label: 'يفكر 🤔' },
  { sign: 'hear', label: 'يسمع 👂' },
  { sign: 'me', label: 'أنا 👆' },
  { sign: 'book', label: 'كتاب 📖' }
];

const Home = () => {
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const canvasRef = useRef(null);
  const textInputRef = useRef(null);

  const [showTrainer, setShowTrainer] = useState(false);
  const [customLabelInput, setCustomLabelInput] = useState('أهلاً');
  const [trainerMessage, setTrainerMessage] = useState('');

  const { avatarStatus, playSignAnimation, playSignSequence } = useAvatar(canvasRef);

  const handleRecognizedSpeech = useCallback((text) => {
    const sequence = signConverter.textToSignSequence(text);
    playSignSequence(sequence);
  }, [playSignSequence]);

  const {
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
  } = useSignToSpeech(videoRef, overlayCanvasRef);

  const {
    isListening,
    recognizedText,
    startListening,
    stopListening,
    convertTextToSign
  } = useSpeechToSign(handleRecognizedSpeech);

  const handleStartCamera = async () => {
    const stream = await startCamera();
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  };

  const handleStopCamera = () => {
    stopCamera();
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleConvertText = () => {
    const text = textInputRef.current?.value;
    if (text && text.trim()) {
      convertTextToSign(text);
      const sequence = signConverter.textToSignSequence(text);
      playSignSequence(sequence);
    }
  };

  const handleSignButtonClick = (signType) => {
    playSignAnimation(signType);
  };

  const handleStartRecording = () => {
    const label = customLabelInput.trim();
    if (!label) return;
    if (!isDetecting || isDemoMode) {
      setTrainerMessage('افتح الكاميرا أولاً لتسجيل الإشارة الحقيقية.');
      return;
    }
    setTrainerMessage('');
    const preset = ESL_PRESET_LABELS.find((p) => p.label === label);
    recordCustomSign(label, preset?.emoji || '🤟', preset?.sign || 'hello');
  };

  const handleExportTraining = () => {
    const json = exportCustomSignsJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'egyptian-sign-dataset.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTraining = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importCustomSignsJson(String(reader.result || ''));
      setTrainerMessage(ok ? 'تم استيراد بيانات الإشارات بنجاح ✅' : 'ملف غير صالح');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <Navbar />
      <Hero />
      <Features />

      {/* Sign to Speech Section */}
      <section id="sign-to-speech" className="sign-to-speech">
        <div className="container">
          <h2 className="section-title">ترجمة لغة الإشارة إلى صوت</h2>
          <div className="translation-container">
            <div className="camera-section">
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setRecognitionMode('words')}
                  className={`btn ${recognitionMode === 'words' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <i className="fas fa-hands"></i> كلمات وأرقام (40+)
                </button>
                <button
                  type="button"
                  onClick={() => setRecognitionMode('letters')}
                  className={`btn ${recognitionMode === 'letters' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <i className="fas fa-font"></i> حروف الهجاء (28 حرفاً)
                </button>
              </div>
              <div className="camera-preview">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    transform: 'scaleX(-1)'
                  }}
                ></video>
                <canvas
                  ref={overlayCanvasRef}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                    transform: 'scaleX(-1)'
                  }}
                ></canvas>
                {isDemoMode && (
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#e2e8f0',
                    gap: '0.5rem',
                    pointerEvents: 'none'
                  }}>
                    <i className="fas fa-hands fa-3x" style={{ color: '#60a5fa' }}></i>
                    <span>وضع التجربة بدون كاميرا نشط</span>
                  </div>
                )}
                <div className="camera-overlay">
                  <div className="detection-box"></div>
                  <div className="status-indicator">
                    <i className="fas fa-circle" style={{
                      color: status.type === 'success' ? '#4ade80' :
                             status.type === 'error' ? '#ef4444' :
                             status.type === 'detecting' ? '#3b82f6' : '#f59e0b'
                    }}></i>
                    <span>{status.message}</span>
                  </div>
                </div>
              </div>
              {cameraError && (
                <div style={{
                  marginTop: '12px',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#dc2626',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  alignItems: 'center'
                }}>
                  <span>{cameraError}</span>
                  <button
                    type="button"
                    onClick={startDemoMode}
                    className="btn btn-accent"
                  >
                    <i className="fas fa-play-circle"></i> تجربة بدون كاميرا
                  </button>
                </div>
              )}
              <div className="camera-controls">
                <button
                  onClick={handleStartCamera}
                  disabled={isDetecting}
                  className="btn btn-primary btn-play"
                  aria-label="بدء الكاميرا"
                >
                  <i className="fas fa-play fa-lg"></i> ابدأ
                </button>
                <button
                  onClick={handleStopCamera}
                  disabled={!isDetecting}
                  className="btn btn-secondary btn-stop"
                  aria-label="إيقاف الكاميرا"
                >
                  <i className="fas fa-stop fa-lg"></i> توقف
                </button>
                <button
                  onClick={captureSign}
                  disabled={!isDetecting}
                  className="btn btn-accent"
                  aria-label="التقاط الإشارة"
                >
                  <i className="fas fa-hand-paper fa-lg"></i> نطق الآن
                </button>
              </div>
              <div style={{ textAlign: 'center', marginTop: '15px' }}>
                <a href="/sign-guide" target="_blank" rel="noopener noreferrer" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 600, display: 'inline-block', margin: '5px 10px', fontSize: '1.1em' }}>
                  <i className="fas fa-book-open"></i> دليل الإشارات
                </a>
              </div>
            </div>
            <div className="translation-output">
              <div className="output-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h3 style={{ margin: 0 }}>
                    {recognitionMode === 'letters' ? 'الحروف والكلمة المُتهجأة' : 'النص المُكتشف'}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                    {liveConfidence !== null && (
                      <span style={{ color: '#22c55e', fontWeight: 600 }}>دقة {liveConfidence}%</span>
                    )}
                    {(detectedHistory.length > 0 || spelledWord.length > 0) && (
                      <button
                        type="button"
                        onClick={clearHistory}
                        style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.85rem' }}
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-output">
                  <div>{detectedText}</div>
                  {recognitionMode === 'letters' && (
                    <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#3b82f6' }}>
                        الكلمة: {spelledWord || '—'}
                      </div>
                      <button
                        type="button"
                        onClick={addSpelledSpace}
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '0.85rem' }}
                      >
                        مسافة
                      </button>
                    </div>
                  )}
                  {recognitionMode === 'words' && detectedHistory.length > 1 && (
                    <div style={{ marginTop: '8px', fontSize: '0.9rem', opacity: 0.75 }}>
                      الجملة: {detectedHistory.join(' ')}
                    </div>
                  )}
                </div>
              </div>
              <div className="output-section">
                <h3>مخرج الصوت</h3>
                <div className="speech-controls">
                  <button
                    onClick={playSpeech}
                    disabled={!isDetecting && detectedText === 'ابدأ الإشارة لرؤية الترجمة...' && !spelledWord}
                    className="btn btn-primary btn-play"
                    aria-label="تشغيل الصوت"
                  >
                    <i className={`fas fa-${isPlaying ? 'pause' : 'volume-up'} fa-lg`}></i> {isPlaying ? 'إيقاف' : 'نطق'}
                  </button>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.95rem' }}>
                    <input
                      type="checkbox"
                      checked={autoSpeak}
                      onChange={(e) => setAutoSpeak(e.target.checked)}
                    />
                    نطق تلقائي
                  </label>
                </div>
                <div className={`audio-visualizer ${isPlaying ? 'playing' : ''}`}>
                  <div className="sound-wave"></div>
                  <div className="sound-wave"></div>
                  <div className="sound-wave"></div>
                  <div className="sound-wave"></div>
                  <div className="sound-wave"></div>
                </div>
              </div>

              {/* Egyptian Sign Language Few-Shot Trainer */}
              <div className="output-section" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  onClick={() => setShowTrainer((v) => !v)}
                  className="btn btn-secondary"
                  style={{ width: '100%', justifyContent: 'space-between' }}
                >
                  <span><i className="fas fa-sliders-h"></i> تدريب ومعايرة إشارات مصرية ({customSigns.length})</span>
                  <i className={`fas fa-chevron-${showTrainer ? 'up' : 'down'}`}></i>
                </button>

                {showTrainer && (
                  <div style={{
                    marginTop: '12px',
                    padding: '14px',
                    borderRadius: '10px',
                    background: 'var(--primary-blue)',
                    border: '1px solid var(--medium-gray)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <p style={{ fontSize: '0.9rem', margin: 0, opacity: 0.85 }}>
                      سجّل أي إشارة مصرية قدام الكاميرا (15 لقطة في ثانية واحدة) ليتعرف عليها الموقع بدقة عالية:
                    </p>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={customLabelInput}
                        onChange={(e) => setCustomLabelInput(e.target.value)}
                        list="esl-presets"
                        placeholder="اكتب الكلمة (مثال: أهلاً، شكراً، بيت)"
                        style={{
                          flex: '1 1 160px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--medium-gray)',
                          background: 'var(--surface-1)',
                          color: 'var(--text-dark)'
                        }}
                      />
                      <datalist id="esl-presets">
                        {ESL_PRESET_LABELS.map((item) => (
                          <option key={item.label} value={item.label} />
                        ))}
                      </datalist>
                      <button
                        type="button"
                        onClick={handleStartRecording}
                        disabled={recordingState.active}
                        className="btn btn-primary"
                      >
                        <i className="fas fa-record-vinyl"></i>{' '}
                        {recordingState.active
                          ? `جاري التسجيل (${recordingState.progress}/${recordingState.target})`
                          : 'تسجيل الإشارة'}
                      </button>
                    </div>

                    {trainerMessage && (
                      <div style={{ fontSize: '0.88rem', color: '#3b82f6' }}>{trainerMessage}</div>
                    )}

                    {customSigns.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {customSigns.map((item) => (
                          <span
                            key={item.label}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 10px',
                              borderRadius: '8px',
                              background: 'var(--surface-1)',
                              border: '1px solid var(--medium-gray)',
                              fontSize: '0.85rem'
                            }}
                          >
                            {item.emoji} {item.label}
                            <button
                              type="button"
                              onClick={() => deleteCustomSign(item.label)}
                              aria-label={`حذف ${item.label}`}
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 700 }}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.85rem' }}>
                      {customSigns.length > 0 && (
                        <button type="button" onClick={handleExportTraining} className="btn btn-secondary">
                          <i className="fas fa-download"></i> تصدير البيانات
                        </button>
                      )}
                      <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                        <i className="fas fa-upload"></i> استيراد ملف إشارات
                        <input type="file" accept=".json" onChange={handleImportTraining} style={{ display: 'none' }} />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Speech to Sign Section */}
      <section id="speech-to-sign" className="speech-to-sign">
        <div className="container">
          <h2 className="section-title">ترجمة الصوت إلى لغة الإشارة</h2>
          <div className="translation-container reverse">
            <div className="avatar-section">
              <canvas ref={canvasRef} style={{ width: '100%', height: '500px', display: 'block' }}></canvas>
              <div className="avatar-status" style={{ position: 'absolute', top: '15px', left: '15px', background: 'rgba(255, 255, 255, 0.92)', color: '#1e293b', padding: '0.5rem 1rem', borderRadius: '20px' }}>
                <i className="fas fa-circle" style={{ color: '#4ade80' }}></i>
                <span>{avatarStatus}</span>
              </div>
              <div className="avatar-controls">
                <button
                  onClick={startListening}
                  disabled={isListening}
                  className="btn btn-primary btn-play"
                  aria-label="بدء الاستماع"
                >
                  <i className="fas fa-microphone fa-lg"></i> ابدأ الاستماع
                </button>
                <button
                  onClick={stopListening}
                  disabled={!isListening}
                  className="btn btn-secondary btn-stop"
                  aria-label="إيقاف الاستماع"
                >
                  <i className="fas fa-stop fa-lg"></i> توقف
                </button>
                <button
                  onClick={() => playSignAnimation('hello')}
                  className="btn btn-accent"
                  aria-label="تحريك الأفاتار"
                >
                  <i className="fas fa-play-circle fa-lg"></i> تجربة
                </button>
              </div>
              <div className="sign-dictionary">
                <h4>إشارات سريعة (40+ كلمة وأرقام 0-10 مدعومة)</h4>
                <div className="sign-buttons">
                  {QUICK_AVATAR_SIGNS.map((item) => (
                    <button
                      key={item.sign}
                      onClick={() => handleSignButtonClick(item.sign)}
                      className="sign-btn"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="speech-input">
              <div className="input-section">
                <h3>مدخل الصوت</h3>
                <div className={`microphone-visualizer ${isListening ? 'listening' : ''}`}>
                  <div
                    className={`mic-circle ${isListening ? 'active' : ''}`}
                    onClick={() => isListening ? stopListening() : startListening()}
                    style={{ cursor: 'pointer' }}
                  >
                    <i className="fas fa-microphone"></i>
                  </div>
                  <div className="sound-rings">
                    <div className="ring"></div>
                    <div className="ring"></div>
                    <div className="ring"></div>
                  </div>
                </div>
                <div className="recognition-status">
                  {recognizedText}
                </div>
              </div>
              <div className="input-section">
                <h3>مدخل النص</h3>
                <textarea
                  ref={textInputRef}
                  className="text-input-area"
                  placeholder="اكتب رسالتك هنا لتحويلها إلى لغة الإشارة (مثال: أهلاً أنا أكل ماء شكراً)..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleConvertText();
                    }
                  }}
                ></textarea>
                <button
                  onClick={handleConvertText}
                  className="btn btn-primary btn-play"
                  aria-label="تحويل إلى الإشارة"
                >
                  <i className="fas fa-hands fa-lg"></i> ترجم للإشارة
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Learn />
      <About />
      <Footer />
    </>
  );
};

export default Home;
