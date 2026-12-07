// Sign Language Animation Converter covering 40 core Arabic/Egyptian signs + numbers 0-10

export class SignLanguageConverter {
  constructor() {
    this.signDatabase = {
      // Family (الأسرة)
      'أم': { sign: 'mother', duration: 1300 },
      'ام': { sign: 'mother', duration: 1300 },
      'أمي': { sign: 'mother', duration: 1300 },
      'ماما': { sign: 'mother', duration: 1300 },
      'أب': { sign: 'father', duration: 1300 },
      'اب': { sign: 'father', duration: 1300 },
      'أبي': { sign: 'father', duration: 1300 },
      'بابا': { sign: 'father', duration: 1300 },
      'أخ': { sign: 'brother', duration: 1200 },
      'اخ': { sign: 'brother', duration: 1200 },
      'أخت': { sign: 'sister', duration: 1400 },
      'اخت': { sign: 'sister', duration: 1400 },
      'جد': { sign: 'grandfather', duration: 1400 },
      'جدة': { sign: 'grandmother', duration: 1500 },

      // Pronouns & Questions (ضمائر وأسئلة)
      'أنا': { sign: 'me', duration: 1100 },
      'انا': { sign: 'me', duration: 1100 },
      'أنت': { sign: 'you', duration: 1100 },
      'انت': { sign: 'you', duration: 1100 },
      'أنتَ': { sign: 'you', duration: 1100 },
      'هو': { sign: 'he', duration: 1100 },
      'هي': { sign: 'she', duration: 1300 },
      'أين': { sign: 'where', duration: 1300 },
      'فين': { sign: 'where', duration: 1300 },
      'ماذا': { sign: 'what', duration: 1200 },
      'ايه': { sign: 'what', duration: 1200 },
      'لماذا': { sign: 'why', duration: 1400 },
      'ليه': { sign: 'why', duration: 1400 },
      'كيف': { sign: 'how', duration: 1300 },
      'إزاي': { sign: 'how', duration: 1300 },
      'ازاي': { sign: 'how', duration: 1300 },
      'متى': { sign: 'when', duration: 1300 },
      'إمتى': { sign: 'when', duration: 1300 },
      'امتى': { sign: 'when', duration: 1300 },
      'كم': { sign: 'how-many', duration: 1300 },
      'كام': { sign: 'how-many', duration: 1300 },

      // Greetings & Responses (تحيات وتعارف)
      'أهلاً وسهلاً': { sign: 'hello', duration: 1400 },
      'أهلاً': { sign: 'hello', duration: 1400 },
      'اهلا': { sign: 'hello', duration: 1400 },
      'مرحباً': { sign: 'hello', duration: 1400 },
      'مرحبا': { sign: 'hello', duration: 1400 },
      'إزيك': { sign: 'hello', duration: 1400 },
      'ازيك': { sign: 'hello', duration: 1400 },
      'صباح الخير': { sign: 'hello', duration: 1400 },
      'مساء الخير': { sign: 'hello', duration: 1400 },
      'شكراً': { sign: 'thank-you', duration: 1400 },
      'شكرا': { sign: 'thank-you', duration: 1400 },
      'متشكر': { sign: 'thank-you', duration: 1400 },
      'الحمد لله': { sign: 'thank-you', duration: 1400 },
      'صديق': { sign: 'friend', duration: 1300 },
      'صاحبي': { sign: 'friend', duration: 1300 },
      'من فضلك': { sign: 'please', duration: 1400 },
      'لو سمحت': { sign: 'please', duration: 1400 },
      'عايز': { sign: 'please', duration: 1400 },
      'نعم': { sign: 'yes', duration: 1100 },
      'أيوة': { sign: 'yes', duration: 1100 },
      'ايوه': { sign: 'yes', duration: 1100 },
      'فاهم': { sign: 'yes', duration: 1100 },
      'لا': { sign: 'no', duration: 1200 },
      'لأ': { sign: 'no', duration: 1200 },
      'مش فاهم': { sign: 'no', duration: 1200 },
      'سلام': { sign: 'peace', duration: 1100 },
      'تمام': { sign: 'ok', duration: 1100 },
      'ممتاز': { sign: 'ok', duration: 1100 },

      // Daily Verbs (أفعال يومية)
      'يأكل': { sign: 'eat', duration: 1200 },
      'أكل': { sign: 'eat', duration: 1200 },
      'اكل': { sign: 'eat', duration: 1200 },
      'طعام': { sign: 'eat', duration: 1200 },
      'يشرب': { sign: 'drink', duration: 1300 },
      'شرب': { sign: 'drink', duration: 1300 },
      'ينام': { sign: 'sleep', duration: 1400 },
      'نوم': { sign: 'sleep', duration: 1400 },
      'نام': { sign: 'sleep', duration: 1400 },
      'يذهب': { sign: 'go', duration: 1200 },
      'ذهب': { sign: 'go', duration: 1200 },
      'راح': { sign: 'go', duration: 1200 },
      'روح': { sign: 'go', duration: 1200 },
      'يحب': { sign: 'love', duration: 1300 },
      'أحبك': { sign: 'love', duration: 1300 },
      'حب': { sign: 'love', duration: 1300 },
      'يساعد': { sign: 'help', duration: 1400 },
      'مساعدة': { sign: 'help', duration: 1400 },
      'ساعدني': { sign: 'help', duration: 1400 },
      'يمشي': { sign: 'walk', duration: 1300 },
      'مشي': { sign: 'walk', duration: 1300 },
      'يسمع': { sign: 'hear', duration: 1300 },
      'اسمع': { sign: 'hear', duration: 1300 },
      'يفتح': { sign: 'open', duration: 1300 },
      'افتح': { sign: 'open', duration: 1300 },
      'يقفل': { sign: 'close', duration: 1300 },
      'اقفل': { sign: 'close', duration: 1300 },
      'يفكر': { sign: 'think', duration: 1300 },
      'فكر': { sign: 'think', duration: 1300 },
      'يشتري': { sign: 'buy', duration: 1400 },
      'اشتري': { sign: 'buy', duration: 1400 },

      // Objects & Places (أشياء وأماكن)
      'بيت': { sign: 'home', duration: 1300 },
      'منزل': { sign: 'home', duration: 1300 },
      'ماء': { sign: 'water', duration: 1200 },
      'مية': { sign: 'water', duration: 1200 },
      'كتاب': { sign: 'book', duration: 1300 },
      'هاتف': { sign: 'phone', duration: 1300 },
      'تليفون': { sign: 'phone', duration: 1300 },
      'موبايل': { sign: 'phone', duration: 1300 },
      'سيارة': { sign: 'car', duration: 1400 },
      'عربية': { sign: 'car', duration: 1400 },
      'مدرسة': { sign: 'school', duration: 1300 },
      'طبيب': { sign: 'doctor', duration: 1400 },
      'دكتور': { sign: 'doctor', duration: 1400 },
      'مستشفى': { sign: 'hospital', duration: 1400 },
      'الساعة': { sign: 'time', duration: 1300 },
      'وقت': { sign: 'time', duration: 1300 },

      // Numbers 0-10 (الأرقام)
      'صفر': { sign: '0', duration: 1100 }, '0': { sign: '0', duration: 1100 }, '٠': { sign: '0', duration: 1100 },
      'واحد': { sign: '1', duration: 1100 }, '1': { sign: '1', duration: 1100 }, '١': { sign: '1', duration: 1100 },
      'اثنان': { sign: '2', duration: 1100 }, 'اتنين': { sign: '2', duration: 1100 }, '2': { sign: '2', duration: 1100 }, '٢': { sign: '2', duration: 1100 },
      'ثلاثة': { sign: '3', duration: 1100 }, 'تلاتة': { sign: '3', duration: 1100 }, '3': { sign: '3', duration: 1100 }, '٣': { sign: '3', duration: 1100 },
      'أربعة': { sign: '4', duration: 1100 }, 'اربعة': { sign: '4', duration: 1100 }, '4': { sign: '4', duration: 1100 }, '٤': { sign: '4', duration: 1100 },
      'خمسة': { sign: '5', duration: 1100 }, '5': { sign: '5', duration: 1100 }, '٥': { sign: '5', duration: 1100 },
      'ستة': { sign: '6', duration: 1100 }, '6': { sign: '6', duration: 1100 }, '٦': { sign: '6', duration: 1100 },
      'سبعة': { sign: '7', duration: 1100 }, '7': { sign: '7', duration: 1100 }, '٧': { sign: '7', duration: 1100 },
      'ثمانية': { sign: '8', duration: 1100 }, 'تمانية': { sign: '8', duration: 1100 }, '8': { sign: '8', duration: 1100 }, '٨': { sign: '8', duration: 1100 },
      'تسعة': { sign: '9', duration: 1100 }, '9': { sign: '9', duration: 1100 }, '٩': { sign: '9', duration: 1100 },
      'عشرة': { sign: '10', duration: 1300 }, '10': { sign: '10', duration: 1300 }, '١٠': { sign: '10', duration: 1300 },

      // English equivalents
      'hello': { sign: 'hello', duration: 1400 },
      'hi': { sign: 'hello', duration: 1400 },
      'thank': { sign: 'thank-you', duration: 1400 },
      'thanks': { sign: 'thank-you', duration: 1400 },
      'please': { sign: 'please', duration: 1400 },
      'yes': { sign: 'yes', duration: 1100 },
      'no': { sign: 'no', duration: 1200 },
      'help': { sign: 'help', duration: 1400 },
      'friend': { sign: 'friend', duration: 1300 },
      'mother': { sign: 'mother', duration: 1300 },
      'father': { sign: 'father', duration: 1300 },
      'eat': { sign: 'eat', duration: 1200 },
      'drink': { sign: 'drink', duration: 1300 },
      'sleep': { sign: 'sleep', duration: 1400 },
      'love': { sign: 'love', duration: 1300 },
      'water': { sign: 'water', duration: 1200 },
      'home': { sign: 'home', duration: 1300 },
      'book': { sign: 'book', duration: 1300 },
      'phone': { sign: 'phone', duration: 1300 },
      'car': { sign: 'car', duration: 1400 },
      'school': { sign: 'school', duration: 1300 },
      'doctor': { sign: 'doctor', duration: 1400 },
      'hospital': { sign: 'hospital', duration: 1400 },
      'where': { sign: 'where', duration: 1300 },
      'what': { sign: 'what', duration: 1200 },
      'when': { sign: 'when', duration: 1300 },
      'why': { sign: 'why', duration: 1400 },
      'how': { sign: 'how', duration: 1300 }
    };
  }

  normalizeText(text) {
    return (text || '')
      .toLowerCase()
      .replace(/[؟?!.,،؛:]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  textToSign(text) {
    const seq = this.textToSignSequence(text);
    return seq[0] || 'hello';
  }

  textToSignSequence(text) {
    const normalized = this.normalizeText(text);
    if (!normalized) return ['hello'];

    if (this.signDatabase[normalized]) {
      return [this.signDatabase[normalized].sign];
    }

    const matchedSigns = [];
    const tokens = normalized.split(' ');
    let i = 0;

    while (i < tokens.length) {
      let matched = false;

      if (i + 1 < tokens.length) {
        const pair = `${tokens[i]} ${tokens[i + 1]}`;
        if (this.signDatabase[pair]) {
          matchedSigns.push(this.signDatabase[pair].sign);
          i += 2;
          matched = true;
        }
      }

      if (!matched) {
        const token = tokens[i];
        if (this.signDatabase[token]) {
          matchedSigns.push(this.signDatabase[token].sign);
        } else {
          for (const [key, value] of Object.entries(this.signDatabase)) {
            if (token.length >= 2 && (token.includes(key) || key.includes(token))) {
              matchedSigns.push(value.sign);
              break;
            }
          }
        }
        i += 1;
      }
    }

    return matchedSigns.length > 0 ? matchedSigns : ['hello'];
  }

  getAvailableSigns() {
    return [...new Set(Object.values(this.signDatabase).map(item => item.sign))];
  }
}

export const signConverter = new SignLanguageConverter();
