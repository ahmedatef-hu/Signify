import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

const SIGN_LABELS = {
  'hello': 'أهلاً / مرحباً 👋',
  'thank-you': 'شكراً 🙏',
  'yes': 'نعم 👍',
  'no': 'لا 🙅',
  'please': 'من فضلك 🤲',
  'help': 'يساعد / مساعدة 🤝',
  'friend': 'صديق 🫂',
  'peace': 'سلام ✌️',
  'ok': 'تمام 👌',
  'attention': 'انتبه ☝️',
  'mother': 'أم 👩',
  'father': 'أب 👨',
  'brother': 'أخ 🧑',
  'sister': 'أخت 👩',
  'grandfather': 'جد 👴',
  'grandmother': 'جدة 👵',
  'me': 'أنا 👆',
  'you': 'أنتَ 👉',
  'he': 'هو 👉',
  'she': 'هي 👉',
  'where': 'أين؟ 📍',
  'what': 'ماذا؟ ❔',
  'why': 'لماذا؟ ❓',
  'how': 'كيف؟ ❓',
  'when': 'متى؟ 📅',
  'how-many': 'كم؟ 🔢',
  'eat': 'يأكل 🍽️',
  'drink': 'يشرب 🥤',
  'sleep': 'ينام 😴',
  'go': 'يذهب / راح 🚶',
  'love': 'يحب / أحبك ❤️',
  'walk': 'يمشي 🚶',
  'hear': 'يسمع 👂',
  'open': 'يفتح 👐',
  'close': 'يقفل 🙏',
  'think': 'يفكر 🤔',
  'buy': 'يشتري 🛍️',
  'home': 'بيت 🏠',
  'water': 'ماء 💧',
  'book': 'كتاب 📖',
  'phone': 'هاتف 📞',
  'car': 'سيارة 🚗',
  'school': 'مدرسة 🏫',
  'doctor': 'طبيب 🩺',
  'hospital': 'مستشفى 🏥',
  'time': 'كم الساعة؟ 🕐',
  '0': 'صفر 0️⃣', '1': 'واحد 1️⃣', '2': 'اثنان 2️⃣', '3': 'ثلاثة 3️⃣', '4': 'أربعة 4️⃣',
  '5': 'خمسة 5️⃣', '6': 'ستة 6️⃣', '7': 'سبعة 7️⃣', '8': 'ثمانية 8️⃣', '9': 'تسعة 9️⃣', '10': 'عشرة 🔟'
};

function applyFingerCurl(poseMap, side, finger, amount) {
  if (amount <= 0) return;
  const sign = side === 'Right' ? -1 : 1;
  const angle1 = sign * amount * 0.9;
  const angle2 = sign * amount * 1.1;
  const angle3 = sign * amount * 0.8;

  if (finger === 'Thumb') {
    poseMap[`${side}HandThumb1`] = [sign * amount * 0.35, 0, sign * amount * 0.45];
    poseMap[`${side}HandThumb2`] = [sign * amount * 0.55, 0, 0];
    poseMap[`${side}HandThumb3`] = [sign * amount * 0.55, 0, 0];
    return;
  }

  poseMap[`${side}Hand${finger}1`] = [angle1, 0, 0];
  poseMap[`${side}Hand${finger}2`] = [angle2, 0, 0];
  poseMap[`${side}Hand${finger}3`] = [angle3, 0, 0];
}

function curlAllFingers(poseMap, side, thumb = 0.85, index = 0.9, middle = 0.9, ring = 0.9, pinky = 0.9) {
  applyFingerCurl(poseMap, side, 'Thumb', thumb);
  applyFingerCurl(poseMap, side, 'Index', index);
  applyFingerCurl(poseMap, side, 'Middle', middle);
  applyFingerCurl(poseMap, side, 'Ring', ring);
  applyFingerCurl(poseMap, side, 'Pinky', pinky);
}

// 4-Layer authentic skeletal poses for 40 core words + numbers 0-10
function getSignPose(signType, t) {
  const pose = { world: {}, local: {} };
  const ease = Math.sin(Math.min(Math.max(t, 0), 1) * Math.PI);

  switch (signType) {
    // --- التحيات والتعارف ---
    case 'hello': {
      // أهلاً وسهلاً: من الجبهة إلى أمام الصدر واليسرى تنفتح للجانب
      const openOut = Math.min(t * 1.3, 1);
      pose.world.RightArm = [-1.05 + openOut * 0.25, 0.2 - openOut * 0.2, -0.35];
      pose.world.RightForeArm = [-1.3 + openOut * 0.5, 0, 0.2];
      pose.world.LeftArm = [-0.65, -0.25 - openOut * 0.35, 0.35];
      pose.world.LeftForeArm = [-0.85, 0, -0.2];
      pose.world.Head = [0.06 * ease, 0, 0];
      break;
    }
    case 'thank-you': {
      // شكراً: كف مفرود من الجبهة إلى الأمام واليمين
      const fwd = Math.min(t * 1.4, 1);
      pose.world.RightArm = [-1.25 + fwd * 0.25, 0.35 - fwd * 0.35, -0.2];
      pose.world.RightForeArm = [-1.45 + fwd * 0.8, 0.2, 0.15];
      pose.world.RightHand = [-0.2 + fwd * 0.35, 0, 0];
      pose.world.Head = [0.12 * ease, 0, 0];
      break;
    }
    case 'friend': {
      // صديق: كفان متشابكان أمام أعلى الصدر
      pose.world.RightArm = [-0.75, 0.55, -0.05];
      pose.world.RightForeArm = [-1.1, 0.2, 0.3];
      pose.world.LeftArm = [-0.75, -0.55, 0.05];
      pose.world.LeftForeArm = [-1.1, -0.2, -0.3];
      pose.world.Head = [0.06 * ease, 0, 0];
      break;
    }
    case 'no': {
      // لا: السبابة مفرودة أمام الذقن تهتز يمينًا ويسارًا + نفي بالرأس
      const shake = Math.sin(t * Math.PI * 5) * 0.32;
      pose.world.Head = [0, shake, 0];
      pose.world.RightArm = [-0.95, 0.25, -0.2];
      pose.world.RightForeArm = [-1.25, 0, 0.15 + shake * 0.8];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      break;
    }
    case 'yes': {
      const nod = Math.sin(t * Math.PI * 4) * 0.22;
      pose.world.Head = [nod, 0, 0];
      pose.world.RightArm = [-0.85, 0.2, -0.15];
      pose.world.RightForeArm = [-1.05, 0, 0.1];
      pose.world.RightHand = [0, 0.4, 0.2];
      curlAllFingers(pose.local, 'Right', 0, 0.95, 0.95, 0.95, 0.95);
      break;
    }
    case 'please': {
      const pulse = Math.sin(t * Math.PI * 2) * 0.1;
      pose.world.RightArm = [-0.65, 0.35, -0.1 + pulse];
      pose.world.RightForeArm = [-0.95, 0.15, 0.25];
      pose.world.RightHand = [0.25, 0.4, 0];
      pose.world.LeftArm = [-0.65, -0.35, 0.1 - pulse];
      pose.world.LeftForeArm = [-0.95, -0.15, -0.25];
      pose.world.LeftHand = [0.25, -0.4, 0];
      break;
    }
    case 'peace': {
      pose.world.RightArm = [-0.95, 0.15, -0.25];
      pose.world.RightForeArm = [-1.15, 0, 0.15];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0, 0.95, 0.95);
      break;
    }
    case 'ok': {
      pose.world.RightArm = [-0.9, 0.2, -0.2];
      pose.world.RightForeArm = [-1.1, 0, 0.15];
      curlAllFingers(pose.local, 'Right', 0.65, 0.85, 0, 0, 0);
      break;
    }

    // --- الأسرة ---
    case 'mother': {
      // أم: الخنصر ممدود وحده عند الفم من الجهة اليمنى
      pose.world.RightArm = [-1.0, 0.4, -0.15];
      pose.world.RightForeArm = [-1.45, 0.2, 0.15];
      curlAllFingers(pose.local, 'Right', 0.85, 0.95, 0.95, 0.95, 0);
      pose.world.Head = [0.06 * ease, -0.05, 0];
      break;
    }
    case 'father': {
      // أب: كف مفرود أسفل الذقن (دلالة اللحية)
      pose.world.RightArm = [-0.95, 0.45, -0.1];
      pose.world.RightForeArm = [-1.4, 0.25, 0.15];
      pose.world.Head = [0.05 * ease, 0, 0];
      break;
    }
    case 'brother': {
      // أخ: أطراف الأصابع مثنية أعلى الصدر تحت الذقن
      pose.world.RightArm = [-0.75, 0.5, -0.08];
      pose.world.RightForeArm = [-1.3, 0.25, 0.2];
      curlAllFingers(pose.local, 'Right', 0.5, 0.55, 0.55, 0.55, 0.55);
      break;
    }
    case 'sister': {
      // أخت: كف مفرود ينزل من الصدغ إلى الخد
      const down = Math.min(t * 1.4, 1);
      pose.world.RightArm = [-1.15 + down * 0.2, 0.35, -0.25];
      pose.world.RightForeArm = [-1.5 + down * 0.25, 0.2, 0.1];
      break;
    }
    case 'grandfather':
    case 'grandmother': {
      // جد / جدة: قبضة أسفل الذقن ثم نزول مع انحناء الرأس
      const drop = Math.min(t * 1.3, 1);
      pose.world.RightArm = [-0.95 + drop * 0.2, 0.45, -0.1];
      pose.world.RightForeArm = [-1.4 + drop * 0.3, 0.2, 0.15];
      curlAllFingers(pose.local, 'Right', 0.85, 0.95, 0.95, 0.95, 0.95);
      pose.world.Head = [0.16 * ease, 0, 0];
      break;
    }

    // --- الضمائر والأسئلة ---
    case 'me': {
      // أنا: السبابة تشير لوسط الصدر
      pose.world.RightArm = [-0.75, 0.55, -0.05];
      pose.world.RightForeArm = [-1.35, 0.25, 0.2];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      break;
    }
    case 'you':
    case 'he':
    case 'she': {
      // أنتَ / هو / هي: السبابة للأمام أو بجانب الكتف
      const side = signType === 'you' ? 0.1 : -0.45;
      pose.world.RightArm = [-1.05, 0.05, side];
      pose.world.RightForeArm = [-0.55, 0, 0.05];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      break;
    }
    case 'where': {
      // أين؟: اليسرى مفتوحة للأعلى، اليمنى تتقلب بجانب الصدر
      const flip = Math.sin(t * Math.PI * 3) * 0.45;
      pose.world.LeftArm = [-0.65, -0.35, 0.1];
      pose.world.LeftForeArm = [-0.95, -0.2, -0.2];
      pose.world.RightArm = [-0.85, 0.15, -0.3];
      pose.world.RightForeArm = [-1.05, 0, 0.2 + flip];
      pose.world.Head = [-0.05, 0.08, 0.1 * ease];
      break;
    }
    case 'what': {
      // ماذا؟: الخنصر مرفوع ثم فرد الأصابع مع تعبير سؤال
      const openF = Math.min(t * 1.5, 1);
      pose.world.RightArm = [-0.85, 0.15, -0.25];
      pose.world.RightForeArm = [-1.05, 0, 0.2];
      pose.world.RightHand = [0, 0, openF * 0.4];
      curlAllFingers(pose.local, 'Right', 0.8 * (1 - openF), 0.9 * (1 - openF), 0.9 * (1 - openF), 0.9 * (1 - openF), 0);
      pose.world.Head = [-0.06, 0.06, 0.1 * ease];
      break;
    }
    case 'why':
    case 'how':
    case 'how-many': {
      const turn = Math.sin(t * Math.PI * 2) * 0.4;
      pose.world.RightArm = [-0.9, 0.15, -0.3];
      pose.world.RightForeArm = [-1.1, 0, 0.2 + turn];
      pose.world.Head = [-0.06, 0.08, 0.1 * ease];
      break;
    }
    case 'when':
    case 'time': {
      // متى؟: قبضة يسرى أمام الصدر وسبابة يمنى تلمس ظهر الرسغ
      const tap = Math.sin(t * Math.PI * 3) * 0.12;
      pose.world.LeftArm = [-0.7, -0.45, 0.1];
      pose.world.LeftForeArm = [-0.95, -0.3, -0.2];
      curlAllFingers(pose.local, 'Left', 0.85, 0.95, 0.95, 0.95, 0.95);
      pose.world.RightArm = [-0.75, 0.45, -0.05];
      pose.world.RightForeArm = [-1.05 + tap, 0.2, 0.2];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      pose.world.Head = [0.12 * ease, 0, 0];
      break;
    }

    // --- الأفعال اليومية ---
    case 'eat': {
      const tap = Math.abs(Math.sin(t * Math.PI * 2)) * 0.2;
      pose.world.RightArm = [-1.05, 0.45, -0.1];
      pose.world.RightForeArm = [-1.5 + tap, 0.2, 0.15];
      curlAllFingers(pose.local, 'Right', 0.55, 0.65, 0.65, 0.7, 0.8);
      break;
    }
    case 'drink':
    case 'water': {
      const tilt = Math.sin(t * Math.PI) * 0.45;
      pose.world.RightArm = [-1.0, 0.4, -0.1];
      pose.world.RightForeArm = [-1.4 - tilt * 0.25, 0.2, 0.15];
      pose.world.RightHand = [-tilt, 0, 0];
      if (signType === 'water') {
        curlAllFingers(pose.local, 'Right', 0, 0.95, 0.95, 0.95, 0.95);
      } else {
        curlAllFingers(pose.local, 'Right', 0.4, 0.55, 0.55, 0.55, 0.55);
      }
      pose.world.Head = [-0.14 * ease, 0, 0];
      break;
    }
    case 'sleep': {
      // ينام: كف مفرود على الخد الأيمن مع إمالة الرأس
      pose.world.RightArm = [-1.1, 0.25, -0.35];
      pose.world.RightForeArm = [-1.55, 0.15, 0.1];
      pose.world.Head = [0.08 * ease, 0, -0.32 * ease];
      break;
    }
    case 'go': {
      // يذهب: قوس للخارج ولأعلى نحو اليمين
      const arc = Math.min(t * 1.4, 1);
      pose.world.RightArm = [-0.85 - arc * 0.3, 0.25 - arc * 0.5, -0.2 - arc * 0.35];
      pose.world.RightForeArm = [-1.0 + arc * 0.55, 0, 0.15];
      break;
    }
    case 'love': {
      // يحب: كفان مفرودان على القلب في يسار الصدر
      pose.world.RightArm = [-0.75, 0.65, -0.05];
      pose.world.RightForeArm = [-1.3, 0.2, 0.25];
      pose.world.LeftArm = [-0.75, -0.35, 0.05];
      pose.world.LeftForeArm = [-1.3, -0.2, -0.2];
      pose.world.Head = [0.08 * ease, 0, 0.08 * ease];
      break;
    }
    case 'help': {
      // يساعد: كفان مفرودان باطنهما لأعلى يتقاربان
      const closeIn = Math.sin(t * Math.PI) * 0.2;
      pose.world.RightArm = [-0.75, 0.25 + closeIn, -0.15];
      pose.world.RightForeArm = [-1.0, 0.1, 0.2];
      pose.world.RightHand = [0.2, 0.4, 0];
      pose.world.LeftArm = [-0.75, -0.25 - closeIn, 0.15];
      pose.world.LeftForeArm = [-1.0, -0.1, -0.2];
      pose.world.LeftHand = [0.2, -0.4, 0];
      break;
    }
    case 'walk': {
      // يمشي: السبابة والوسطى لأسفل تتبادلان الحركة للأمام
      const step = Math.sin(t * Math.PI * 5) * 0.2;
      pose.world.RightArm = [-0.85, 0.1, -0.2];
      pose.world.RightForeArm = [-0.75 + step * 0.4, 0, 0.1];
      pose.world.RightHand = [0.65, 0, 0];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0, 0.95, 0.95);
      break;
    }
    case 'hear': {
      // يسمع: كف مقوس خلف الأذن اليمنى
      pose.world.RightArm = [-1.15, 0.15, -0.45];
      pose.world.RightForeArm = [-1.55, 0.1, 0.15];
      pose.world.Head = [0, 0.18 * ease, -0.08 * ease];
      break;
    }
    case 'open': {
      // يفتح: كفان متجاوران ينفتحان للجانبين
      const apart = Math.min(t * 1.4, 1);
      pose.world.RightArm = [-0.85, 0.35 - apart * 0.65, -0.15 - apart * 0.35];
      pose.world.RightForeArm = [-1.05, 0, 0.15];
      pose.world.LeftArm = [-0.85, -0.35 + apart * 0.65, 0.15 + apart * 0.35];
      pose.world.LeftForeArm = [-1.05, 0, -0.15];
      break;
    }
    case 'close': {
      // يقفل: كفان على الجانبين ينغلقان نحو الوسط
      const together = Math.min(t * 1.4, 1);
      pose.world.RightArm = [-0.85, -0.3 + together * 0.65, -0.5 + together * 0.35];
      pose.world.RightForeArm = [-1.05, 0, 0.15];
      pose.world.LeftArm = [-0.85, 0.3 - together * 0.65, 0.5 - together * 0.35];
      pose.world.LeftForeArm = [-1.05, 0, -0.15];
      break;
    }
    case 'think': {
      // يفكر: السبابة عند الصدغ الأيمن بحركة دائرية
      const circ = Math.sin(t * Math.PI * 4) * 0.12;
      pose.world.RightArm = [-1.15, 0.25, -0.35];
      pose.world.RightForeArm = [-1.55 + circ, 0.15, 0.1 + circ];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      pose.world.Head = [0.05 * ease, 0, -0.06 * ease];
      break;
    }
    case 'buy': {
      const pull = Math.sin(t * Math.PI) * 0.3;
      pose.world.RightArm = [-0.95 + pull * 0.3, 0.15, -0.2];
      pose.world.RightForeArm = [-0.85 - pull * 0.4, 0, 0.15];
      break;
    }

    // --- أشياء وأماكن ---
    case 'home': {
      // بيت: قبضة يمنى تطرق بخفيف على باطن اليسرى
      const tap = Math.abs(Math.sin(t * Math.PI * 3)) * 0.18;
      pose.world.LeftArm = [-0.7, -0.45, 0.1];
      pose.world.LeftForeArm = [-1.0, -0.2, -0.2];
      pose.world.RightArm = [-0.75, 0.45, -0.1];
      pose.world.RightForeArm = [-1.05 + tap, 0.2, 0.2];
      curlAllFingers(pose.local, 'Right', 0.85, 0.95, 0.95, 0.95, 0.95);
      break;
    }
    case 'book': {
      // كتاب: كفان متلاصقان ينفتحان للأعلى
      const openBook = Math.sin(t * Math.PI) * 0.35;
      pose.world.RightArm = [-0.75, 0.35 - openBook * 0.4, -0.15];
      pose.world.RightForeArm = [-1.0, 0.1, 0.2];
      pose.world.LeftArm = [-0.75, -0.35 + openBook * 0.4, 0.15];
      pose.world.LeftForeArm = [-1.0, -0.1, -0.2];
      break;
    }
    case 'phone': {
      // هاتف: الإبهام عند الأذن والخنصر نحو الفم (حرف ي)
      pose.world.RightArm = [-1.05, 0.3, -0.3];
      pose.world.RightForeArm = [-1.5, 0.15, 0.15];
      curlAllFingers(pose.local, 'Right', 0, 0.95, 0.95, 0.95, 0);
      pose.world.Head = [0, 0.08 * ease, -0.1 * ease];
      break;
    }
    case 'car': {
      // سيارة: قبضتان تديران المقود بالتناوب
      const steer = Math.sin(t * Math.PI * 4) * 0.22;
      pose.world.RightArm = [-0.85 + steer * 0.4, 0.2, -0.2];
      pose.world.RightForeArm = [-1.05 + steer, 0, 0.15];
      pose.world.LeftArm = [-0.85 - steer * 0.4, -0.2, 0.2];
      pose.world.LeftForeArm = [-1.05 - steer, 0, -0.15];
      curlAllFingers(pose.local, 'Right', 0.85, 0.95, 0.95, 0.95, 0.95);
      curlAllFingers(pose.local, 'Left', 0.85, 0.95, 0.95, 0.95, 0.95);
      break;
    }
    case 'school': {
      const tap = Math.sin(t * Math.PI * 3) * 0.12;
      pose.world.RightArm = [-1.0, 0.4, -0.15];
      pose.world.RightForeArm = [-1.45 + tap, 0.2, 0.15];
      curlAllFingers(pose.local, 'Right', 0.4, 0.5, 0.5, 0.5, 0.5);
      break;
    }
    case 'doctor': {
      // طبيب: لمس ظهر الرسغ الأيسر كجسّ النبض
      pose.world.LeftArm = [-0.7, -0.45, 0.1];
      pose.world.LeftForeArm = [-0.95, -0.3, -0.2];
      pose.world.RightArm = [-0.75, 0.45, -0.05];
      pose.world.RightForeArm = [-1.05, 0.2, 0.2];
      curlAllFingers(pose.local, 'Right', 0.4, 0.3, 0.3, 0.9, 0.9);
      break;
    }
    case 'hospital': {
      // مستشفى: لمس أعلى الذراع الأيسر بالسبابة
      pose.world.RightArm = [-0.8, 0.55, -0.05];
      pose.world.RightForeArm = [-1.25, 0.2, 0.25];
      curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      break;
    }

    // --- الأرقام من صفر إلى عشرة (بجانب الوجه، الباطن نحو الجسم) ---
    case '0': case '1': case '2': case '3': case '4':
    case '5': case '6': case '7': case '8': case '9': case '10': {
      pose.world.RightArm = [-1.05, 0.2, -0.32];
      pose.world.RightForeArm = [-1.35, 0.1, 0.15];
      pose.world.RightHand = [0, 0.5, 0]; // palm inward toward body
      if (signType === '0') curlAllFingers(pose.local, 'Right', 0.55, 0.7, 0.7, 0.7, 0.7);
      if (signType === '1') curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      if (signType === '2') curlAllFingers(pose.local, 'Right', 0.85, 0, 0, 0.95, 0.95);
      if (signType === '3') curlAllFingers(pose.local, 'Right', 0.85, 0, 0, 0, 0.95);
      if (signType === '4') curlAllFingers(pose.local, 'Right', 0.85, 0, 0, 0, 0);
      if (signType === '5') curlAllFingers(pose.local, 'Right', 0, 0, 0, 0, 0);
      if (signType === '6') curlAllFingers(pose.local, 'Right', 0, 0.95, 0.95, 0.95, 0.95);
      if (signType === '7') curlAllFingers(pose.local, 'Right', 0, 0, 0.95, 0.95, 0.95);
      if (signType === '8') curlAllFingers(pose.local, 'Right', 0, 0, 0, 0.95, 0.95);
      if (signType === '9') curlAllFingers(pose.local, 'Right', 0, 0, 0, 0, 0.95);
      if (signType === '10') {
        const sweep = Math.min(t * 1.3, 1);
        pose.world.RightArm = [-0.85 + sweep * 0.2, 0.2 + sweep * 0.4, -0.25];
        pose.world.RightForeArm = [-1.25 + sweep * 0.3, 0.1, 0.15 + sweep * 0.3];
        curlAllFingers(pose.local, 'Right', 0.85, 0, 0.95, 0.95, 0.95);
      }
      break;
    }

    default: {
      const wave = Math.sin(t * Math.PI * 4) * 0.2;
      pose.world.RightArm = [-1.0, 0.15, -0.35 + wave * 0.3];
      pose.world.RightForeArm = [-1.1, 0, 0.2 + wave];
      break;
    }
  }

  return pose;
}

export const useAvatar = (canvasRef) => {
  const [avatarStatus, setAvatarStatus] = useState('⏳ جاري تحميل الأفاتار...');
  const [isLoaded, setIsLoaded] = useState(false);

  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const avatarRef = useRef(null);
  const mixerRef = useRef(null);
  const clockRef = useRef(new THREE.Clock());
  const animationFrameRef = useRef(null);
  const bonesRef = useRef({});
  const restLocalRef = useRef({});
  const restWorldRef = useRef({});

  const signQueueRef = useRef([]);
  const activeSignRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = canvas.clientWidth || 480;
    const height = canvas.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f7fb);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.45, 1.85);
    camera.lookAt(0, 1.32, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
    keyLight.position.set(2, 3, 2.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.5);
    fillLight.position.set(-2, 2, 1.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.6);
    rimLight.position.set(0, 2.5, -3);
    scene.add(rimLight);

    const loader = new GLTFLoader();
    loader.load(
      '/691f406abcfe438b1863e4d2.glb',
      (gltf) => {
        avatarRef.current = gltf.scene;
        avatarRef.current.updateMatrixWorld(true);

        avatarRef.current.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
            if (node.material) {
              if (node.material.map) {
                node.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
              }
              node.material.needsUpdate = true;
            }
          }

          if (node.name) {
            bonesRef.current[node.name] = node;
            restLocalRef.current[node.name] = node.quaternion.clone();
            const wq = new THREE.Quaternion();
            node.getWorldQuaternion(wq);
            restWorldRef.current[node.name] = wq;
          }
        });

        if (gltf.animations && gltf.animations.length > 0) {
          mixerRef.current = new THREE.AnimationMixer(avatarRef.current);
        }

        scene.add(avatarRef.current);
        setIsLoaded(true);
        setAvatarStatus('✅ جاهز');
      },
      (progress) => {
        if (progress.total > 0) {
          const percent = Math.round((progress.loaded / progress.total) * 100);
          setAvatarStatus(`⏳ جاري التحميل... ${percent}%`);
        }
      },
      () => {
        createSimpleAvatar(scene, bonesRef, restLocalRef, restWorldRef);
        setIsLoaded(true);
        setAvatarStatus('✅ جاهز (وضع بسيط)');
      }
    );

    const tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
    const tmpWorldDelta = new THREE.Quaternion();
    const tmpWorldInv = new THREE.Quaternion();
    const tmpLocalDelta = new THREE.Quaternion();
    const tmpTargetQuat = new THREE.Quaternion();

    const applyTargets = (pose, lerpAlpha) => {
      const bones = bonesRef.current;
      const restLocal = restLocalRef.current;
      const restWorld = restWorldRef.current;

      for (const boneName of Object.keys(restLocal)) {
        const bone = bones[boneName];
        if (!bone) continue;

        const worldRot = pose?.world?.[boneName];
        const localRot = pose?.local?.[boneName];

        if (worldRot) {
          tmpEuler.set(worldRot[0], worldRot[1], worldRot[2], 'XYZ');
          tmpWorldDelta.setFromEuler(tmpEuler);
          tmpWorldInv.copy(restWorld[boneName]).invert();
          tmpLocalDelta.copy(tmpWorldInv).multiply(tmpWorldDelta).multiply(restWorld[boneName]);
          tmpTargetQuat.copy(restLocal[boneName]).multiply(tmpLocalDelta);
          bone.quaternion.slerp(tmpTargetQuat, lerpAlpha);
        } else if (localRot) {
          tmpEuler.set(localRot[0], localRot[1], localRot[2], 'XYZ');
          tmpLocalDelta.setFromEuler(tmpEuler);
          tmpTargetQuat.copy(restLocal[boneName]).multiply(tmpLocalDelta);
          bone.quaternion.slerp(tmpTargetQuat, lerpAlpha);
        } else {
          bone.quaternion.slerp(restLocal[boneName], lerpAlpha * 0.75);
        }
      }
    };

    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);
      const delta = Math.min(clockRef.current.getDelta(), 0.05);
      const elapsed = clockRef.current.getElapsedTime();

      if (mixerRef.current) {
        mixerRef.current.update(delta);
      }

      if (!activeSignRef.current && signQueueRef.current.length > 0) {
        const next = signQueueRef.current.shift();
        activeSignRef.current = { ...next, startTime: performance.now() };
        setAvatarStatus(`🤟 يتم تشغيل: ${SIGN_LABELS[next.sign] || next.sign}`);
      }

      if (activeSignRef.current) {
        const { sign, duration, startTime } = activeSignRef.current;
        const progress = (performance.now() - startTime) / duration;

        if (progress >= 1) {
          activeSignRef.current = null;
          if (signQueueRef.current.length === 0) {
            setAvatarStatus('✅ جاهز');
          }
        } else {
          const pose = getSignPose(sign, progress);
          applyTargets(pose, Math.min(delta * 10, 0.35));
        }
      } else {
        const breath = Math.sin(elapsed * 1.6) * 0.02;
        const idlePose = {
          world: {
            Spine2: [breath, 0, 0],
            Head: [breath * 0.5, Math.sin(elapsed * 0.45) * 0.04, 0],
            RightArm: [0, 0, -0.02 + breath * 0.5],
            LeftArm: [0, 0, 0.02 - breath * 0.5]
          },
          local: {}
        };
        applyTargets(idlePose, Math.min(delta * 5, 0.2));
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!canvasRef.current) return;
      const w = canvasRef.current.clientWidth || 480;
      const h = canvasRef.current.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      renderer.dispose();
    };
  }, [canvasRef]);

  const playSignAnimation = useCallback((signType) => {
    signQueueRef.current = [];
    activeSignRef.current = { sign: signType, duration: 1500, startTime: performance.now() };
    setAvatarStatus(`🤟 يتم تشغيل: ${SIGN_LABELS[signType] || signType}`);
  }, []);

  const playSignSequence = useCallback((signs) => {
    if (!Array.isArray(signs) || signs.length === 0) return;
    const [first, ...rest] = signs;
    activeSignRef.current = { sign: first, duration: 1400, startTime: performance.now() };
    signQueueRef.current = rest.map((sign) => ({ sign, duration: 1400 }));
    setAvatarStatus(`🤟 يتم تشغيل: ${SIGN_LABELS[first] || first}`);
  }, []);

  return { avatarStatus, playSignAnimation, playSignSequence, isLoaded };
};

const createSimpleAvatar = (scene, bonesRef, restLocalRef, restWorldRef) => {
  const avatar = new THREE.Group();
  const skinMaterial = new THREE.MeshLambertMaterial({ color: 0xffdbac });
  const shirtMaterial = new THREE.MeshLambertMaterial({ color: 0x3b82f6 });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 24), skinMaterial);
  head.position.set(0, 1.65, 0);
  avatar.add(head);
  bonesRef.current.Head = head;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 16), shirtMaterial);
  body.position.set(0, 1.2, 0);
  avatar.add(body);
  bonesRef.current.Spine2 = body;

  const armGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 12);
  const leftArm = new THREE.Mesh(armGeo, skinMaterial);
  leftArm.position.set(0.28, 1.25, 0);
  avatar.add(leftArm);
  bonesRef.current.LeftArm = leftArm;

  const rightArm = new THREE.Mesh(armGeo, skinMaterial);
  rightArm.position.set(-0.28, 1.25, 0);
  avatar.add(rightArm);
  bonesRef.current.RightArm = rightArm;

  scene.add(avatar);
  avatar.updateMatrixWorld(true);
  for (const name of ['Head', 'Spine2', 'LeftArm', 'RightArm']) {
    restLocalRef.current[name] = bonesRef.current[name].quaternion.clone();
    const wq = new THREE.Quaternion();
    bonesRef.current[name].getWorldQuaternion(wq);
    restWorldRef.current[name] = wq;
  }
};
