// Symptom to specialty mapping that powers the "find the right doctor"
// recommendation endpoint. Every entry carries the English phrase plus
// Persian (Farsi) aliases, so patients get a match in either language.
// Values are specialties from the Doctor model enum.

export const SYMPTOM_GUIDE = [
  { symptom: 'chest pain', aliases: ['درد قفسه سینه', 'درد سینه'], specialties: ['Cardiology'] },
  { symptom: 'palpitations', aliases: ['تپش قلب'], specialties: ['Cardiology'] },
  { symptom: 'high blood pressure', aliases: ['فشار خون بالا'], specialties: ['Cardiology'] },
  { symptom: 'rash', aliases: ['جوش پوستی', 'خارش پوستی'], specialties: ['Dermatology'] },
  { symptom: 'acne', aliases: ['آکنه', 'جوش صورت'], specialties: ['Dermatology'] },
  { symptom: 'skin allergy', aliases: ['حساسیت پوستی'], specialties: ['Dermatology'] },
  { symptom: 'hair loss', aliases: ['ریزش مو'], specialties: ['Dermatology'] },
  { symptom: 'fever', aliases: ['تب'], specialties: ['General Medicine', 'Pediatrics'] },
  { symptom: 'cough', aliases: ['سرفه'], specialties: ['General Medicine'] },
  { symptom: 'cold and flu', aliases: ['سرماخوردگی', 'آنفولانزا'], specialties: ['General Medicine'] },
  { symptom: 'annual checkup', aliases: ['چکاپ سالانه', 'معاینه سالانه'], specialties: ['General Medicine'] },
  { symptom: 'child illness', aliases: ['بیماری کودک', 'بیماری کودکان'], specialties: ['Pediatrics'] },
  { symptom: 'vaccination', aliases: ['واکسیناسیون', 'واکسن'], specialties: ['Pediatrics'] },
  { symptom: 'headache', aliases: ['سردرد'], specialties: ['Neurology', 'General Medicine'] },
  { symptom: 'migraine', aliases: ['میگرن'], specialties: ['Neurology'] },
  { symptom: 'dizziness', aliases: ['سرگیجه'], specialties: ['Neurology', 'ENT'] },
  { symptom: 'numbness', aliases: ['بی حسی'], specialties: ['Neurology'] },
  { symptom: 'back pain', aliases: ['کمردرد', 'درد کمر'], specialties: ['Orthopedics'] },
  { symptom: 'joint pain', aliases: ['درد مفاصل', 'درد مفصل'], specialties: ['Orthopedics'] },
  { symptom: 'knee injury', aliases: ['آسیب زانو'], specialties: ['Orthopedics'] },
  { symptom: 'sports injury', aliases: ['آسیب ورزشی'], specialties: ['Orthopedics'] },
  { symptom: 'anxiety', aliases: ['اضطراب', 'استرس'], specialties: ['Psychiatry'] },
  { symptom: 'depression', aliases: ['افسردگی'], specialties: ['Psychiatry'] },
  { symptom: 'sleep problems', aliases: ['اختلال خواب', 'بی خوابی'], specialties: ['Psychiatry', 'Neurology'] },
  { symptom: 'blurred vision', aliases: ['تاری دید'], specialties: ['Ophthalmology'] },
  { symptom: 'eye pain', aliases: ['درد چشم'], specialties: ['Ophthalmology'] },
  { symptom: 'ear pain', aliases: ['درد گوش', 'گوش درد'], specialties: ['ENT'] },
  { symptom: 'sore throat', aliases: ['گلودرد', 'درد گلو'], specialties: ['ENT', 'General Medicine'] },
  { symptom: 'sinusitis', aliases: ['سینوزیت'], specialties: ['ENT'] },
  { symptom: 'hearing loss', aliases: ['کاهش شنوایی'], specialties: ['ENT'] },
  { symptom: 'pregnancy', aliases: ['بارداری'], specialties: ['Gynecology'] },
  { symptom: 'irregular cycle', aliases: ['بی نظمی قاعدگی'], specialties: ['Gynecology'] },
  { symptom: 'toothache', aliases: ['دندان درد', 'دنداندرد'], specialties: ['Dentistry'] },
  { symptom: 'gum bleeding', aliases: ['خونریزی لثه'], specialties: ['Dentistry'] },
  { symptom: 'diabetes', aliases: ['دیابت', 'قند خون'], specialties: ['Endocrinology'] },
  { symptom: 'thyroid problems', aliases: ['مشکل تیروئید', 'تیروئید'], specialties: ['Endocrinology'] },
  { symptom: 'weight gain', aliases: ['افزایش وزن', 'اضافه وزن'], specialties: ['Endocrinology'] }
];

// Normalizes a free-text query: lowercase, strip punctuation but keep letters
// of any script (Latin and Arabic/Persian), collapse whitespace and
// normalize Arabic/Persian letter variants (ي->ی, ك->ک).
function normalizeQuery(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[^\p{L}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function phraseMatches(normalized, phrase) {
  const phraseNorm = normalizeQuery(phrase);
  if (!phraseNorm) return false;
  return normalized.includes(phraseNorm) || (phraseNorm.includes(normalized) && normalized.length >= 4);
}

// Returns the specialties that best match a free-text symptom query plus the
// matched phrases, so the client can explain the recommendation. Matching is
// bilingual: an English phrase or its Persian aliases all hit the same entry.
export function matchSpecialties(query) {
  const normalized = normalizeQuery(query);

  if (!normalized) {
    return { matched: [], specialties: [] };
  }

  const matched = [];
  const specialties = new Set();

  for (const entry of SYMPTOM_GUIDE) {
    const hit =
      phraseMatches(normalized, entry.symptom) ||
      entry.aliases.some((alias) => phraseMatches(normalized, alias));
    if (hit) {
      matched.push(entry.symptom);
      for (const specialty of entry.specialties) specialties.add(specialty);
    }
  }

  // Fall back to general medicine so the user always gets a useful answer.
  if (specialties.size === 0) {
    specialties.add('General Medicine');
  }

  return { matched, specialties: [...specialties] };
}
