import { useState, useRef, useCallback, useEffect } from 'react';

export const useSpeechToSign = (onRecognized) => {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('اضغط "ابدأ الاستماع" للبدء...');
  const [currentAnimation, setCurrentAnimation] = useState(null);

  const recognitionRef = useRef(null);

  useEffect(() => {
    if (currentAnimation && onRecognized) {
      onRecognized(currentAnimation);
    }
  }, [currentAnimation, onRecognized]);

  const startListening = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setRecognizedText('المتصفح لا يدعم التعرف على الصوت — يمكنك استخدام مدخل النص أدناه');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.lang = 'ar-SA';
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;

    recognitionRef.current.onstart = () => {
      setIsListening(true);
      setRecognizedText('جارٍ الاستماع...');
    };

    recognitionRef.current.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        setRecognizedText(finalTranscript);
        setCurrentAnimation(finalTranscript);
      } else if (interimTranscript) {
        setRecognizedText(interimTranscript + '...');
      }
    };

    recognitionRef.current.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setRecognizedText('تم رفض إذن الميكروفون — يرجى السماح بالوصول للميكروفون أو كتابة النص أدناه');
      } else if (event.error === 'no-speech') {
        setRecognizedText('لم يتم التقاط صوت — حاول التحدث بوضوح أو اكتب النص أدناه');
      } else {
        setRecognizedText('تعذر التعرف على الصوت — يمكنك كتابة النص أدناه');
      }
    };

    recognitionRef.current.onend = () => {
      setIsListening(false);
    };

    try {
      recognitionRef.current.start();
    } catch {
      setIsListening(false);
      setRecognizedText('تعذر بدء الاستماع — يمكنك كتابة النص أدناه');
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, []);

  const convertTextToSign = useCallback((text) => {
    if (!text.trim()) return;
    setCurrentAnimation(text);
  }, []);

  return {
    isListening,
    recognizedText,
    currentAnimation,
    startListening,
    stopListening,
    convertTextToSign
  };
};
