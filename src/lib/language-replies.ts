import type { LanguageName, SarvamLangCode } from "./types";

export const LANGUAGE_TO_CODE: Record<LanguageName, SarvamLangCode> = {
  English: "en-IN",
  Telugu: "te-IN",
  Hindi: "hi-IN",
  Marathi: "mr-IN",
};

const MARATHI_MARKERS =
  /[\u0933]|मध्ये|आहे|आहेत|नाही|दुखत|दुखते|छातीत|जुलाब|पाण्याचा|पाणी|घरे|लोकांना|लोकांचे|मला|माझ्या|गुडघा|गुडघे|काय|करावे|करावं|खोकला|अनेक|गैरहजर|वृद्धाला|झाल्यास|असल्यास/;

const HINDI_MARKERS =
  /है|हैं|में|को|के|की|का|क्या|करें|करना|मुझे|मेरे|दर्द|बुखार|दस्त|छाती|घुटने|घुटना|पानी|घर|लोगों|खांसी|बच्चे|बुजुर्ग|तुरंत|हो रही|हो रहा/;

export function detectLanguageFromText(text: string): LanguageName | null {
  if (!text || !text.trim()) return null;

  // Telugu Unicode block
  if (/[\u0C00-\u0C7F]/.test(text)) {
    return "Telugu";
  }

  // Devanagari Unicode block (disambiguate Marathi vs Hindi)
  if (/[\u0900-\u097F]/.test(text)) {
    if (MARATHI_MARKERS.test(text) && !/\bहै\b|\bहैं\b|क्या कर|हो रहा|हो रही/.test(text)) {
      return "Marathi";
    }
    if (HINDI_MARKERS.test(text)) {
      return "Hindi";
    }
    return "Hindi";
  }

  // Romanized quick detection hints (only if strong signal)
  const low = text.toLowerCase();
  if (/\b(naaku|naku|gundello|chati noppi|jwaram|virechanalu|mokallu|em cheyali)\b/.test(low)) {
    return "Telugu";
  }
  if (/\b(chaati mein dard|seene mein dard|bukhar|dast|kya karu|kya karoon|ghutne)\b/.test(low)) {
    return "Hindi";
  }
  if (/\b(chhatit dukht|taap aahe|julab|kay karave|gudgha)\b/.test(low)) {
    return "Marathi";
  }

  return null;
}

export function languageFromCode(
  code: string | null | undefined
): LanguageName | null {
  if (!code) return null;
  const low = code.toLowerCase();
  if (low.startsWith("te")) return "Telugu";
  if (low.startsWith("hi")) return "Hindi";
  if (low.startsWith("mr")) return "Marathi";
  if (low.startsWith("en")) return "English";
  return null;
}

/**
 * Resolves the spoken/typed language with script priority so Telugu/Hindi/Marathi
 * text always receives a reply in the exact same language.
 */
export function resolveSpokenLanguage(
  rawText: string,
  sttLangCode?: string | null,
  fallbackLang: LanguageName = "English"
): LanguageName {
  const fromScript = detectLanguageFromText(rawText);
  if (fromScript) return fromScript;

  const fromStt = languageFromCode(sttLangCode);
  if (fromStt) return fromStt;

  return fallbackLang;
}

export const EMERGENCY_REPLIES: Record<LanguageName, string> = {
  Telugu:
    "అత్యవసరం. కూర్చోండి. నడవకండి. వెంటనే 108 కు కాల్ చేయండి. అంబులెన్స్‌కు మీ వయస్సు, సమస్య, గ్రామం, సమీప గుర్తు మరియు ఫోన్ నంబర్ చెప్పండి.",
  Hindi:
    "आपातकाल। बैठ जाइए। चलिए मत। तुरंत 108 पर कॉल करें। एम्बुलेंस को अपनी उम्र, समस्या, गांव, पास का निशान और फोन नंबर बताइए।",
  Marathi:
    "आणीबाणी. बसा. चालू नका. लगेच 108 वर कॉल करा. रुग्णवाहिकेला तुमचे वय, त्रास, गाव, जवळची खूण आणि फोन नंबर सांगा.",
  English:
    "Emergency. Sit down. Do not walk. Call 108 now. Tell the ambulance your age, the problem, your village, a landmark, and your phone number.",
};

export const KNEE_CARE_REPLIES: Record<LanguageName, string> = {
  Telugu:
    "మోకాలికి విశ్రాంతి ఇవ్వండి, ఎక్కువ శ్రమ పెట్టకండి. వాపు ఉంటే బట్టలో చుట్టిన ఐస్ ప్యాక్ లేదా గట్టితనం ఉంటే వెచ్చని కాపడం పెట్టవచ్చు. నొప్పి తగ్గినప్పుడు మెల్లగా కదలిక చేయండి. ఎక్కువ వాపు, జ్వరం, మొద్దుబారడం లేదా నడవలేకపోతే వెంటనే డాక్టర్ లేదా PHC ని సంప్రదించండి.",
  Hindi:
    "घुटने को आराम दें और भारी काम न करें। सूजन हो तो कपड़े में लिपटा बर्फ का पैक या अकड़न हो तो गुनगुनी सिंकाई कर सकते हैं। आराम होने पर हल्का चलें। ज्यादा सूजन, बुखार, सुन्नपन हो या चल न पाएं तो तुरंत डॉक्टर या PHC जाएं।",
  Marathi:
    "गुडघ्याला विश्रांती द्या आणि जास्त ताण देऊ नका. सूज असल्यास कापडात गुंडाळलेला बर्फाचा पॅक किंवा ताठरपणा असल्यास कोमट शेक घेऊ शकता. बरे वाटल्यास हलकी हालचाल करा. जास्त सूज, ताप, बधिरपणा किंवा चालता न आल्यास लगेच डॉक्टर किंवा PHC ला दाखवा.",
  English:
    "Rest the knee and avoid heavy strain. You can try a cloth-wrapped ice pack for swelling or a warm compress for stiffness, with gentle movement when comfortable. Please see a doctor or PHC if there is strong swelling, fever, numbness, or you cannot walk.",
};

export const GENERAL_CARE_REPLIES: Record<LanguageName, string> = {
  Telugu:
    "విశ్రాంతి తీసుకోండి, శుభ్రమైన నీరు లేదా ORS తాగండి, ఎక్కువ శ్రమ పెట్టకండి. సమస్య పెరిగితే, రెండు రోజుల కంటే ఎక్కువ ఉంటే లేదా జ్వరం/తీవ్రమైన నొప్పి ఉంటే PHC లేదా డాక్టర్‌ను సంప్రదించండి.",
  Hindi:
    "आराम करें, साफ पानी या ORS पिएं और भारी काम न करें। अगर परेशानी बढ़े, दो दिन से ज्यादा रहे या बुखार या तेज दर्द हो तो नजदीकी PHC या डॉक्टर से मिलें।",
  Marathi:
    "विश्रांती घ्या, स्वच्छ पाणी किंवा ORS प्या आणि जास्त ताण देऊ नका. त्रास वाढल्यास, दोन दिवसांपेक्षा जास्त राहिल्यास किंवा ताप/तीव्र वेदना असल्यास जवळच्या PHC किंवा डॉक्टरांना भेटा.",
  English:
    "Rest, drink clean water or ORS, and avoid heavy strain. Please visit a doctor or your nearest PHC if symptoms worsen, last more than a couple of days, or come with fever or severe pain.",
};

export const OPTIONAL_FOLLOW_UPS: Record<LanguageName, string> = {
  Telugu:
    "ఐచ్ఛికం: మీ గ్రామంలో ఇతరులకు కూడా ఇదే సమస్య ఉంటే మీ గ్రామం పేరు మరియు ఎంత మందో చెప్పవచ్చు.",
  Hindi:
    "वैकल्पिक: अगर आपके गांव में और लोगों को भी यही परेशानी है तो गांव का नाम और संख्या बता सकते हैं।",
  Marathi:
    "ऐच्छिक: तुमच्या गावात इतरांनाही हाच त्रास असल्यास गावाचे नाव आणि किती लोक ते सांगू शकता.",
  English:
    "Optional: if others in your village have this too, you can share your village name and how many people.",
};

export function isEmergencyMessage(text: string): boolean {
  return /\b(chest pain|chest tightness|heart attack|breathing trouble|can'?t breathe|cannot breathe|shortness of breath|unconscious|fits|seizure|heavy bleeding|stroke)\b|ఛాతీ|శ్వాస|గుండెపోటు|మూర్ఛ|రక్తస్రావం|छाती|सांस|बेहोश|दौरे|छातीत|श्वास|चक्कर|बेशुद्ध/i.test(
    text
  );
}

export function isPersonalCareMessage(text: string): boolean {
  return /\b(i'?m getting|i have|my |what should i do|what to do|home care|how to treat|hurts|pain|ache|knee|joint|back pain|headache|swelling|burn|sprain)\b|నొప్పి|మోకాలు|మోకాలి|ఏం చేయాలి|తలనొప్పి|వాపు|दर्द|घुटना|घुटने|क्या करूं|क्या करें|सिरदर्द|सूजन|दुखत|गुडघा|गुडघे|काय करावे|डोकेदुखी|सूज/i.test(
    text
  );
}

export function isKneeOrJointMessage(text: string): boolean {
  return /\b(knee|joint|leg|ankle|swelling)\b|మోకాలు|మోకాలి|కీళ్ల|వాపు|घुटना|घुटने|जोड़|सूजन|गुडघा|गुडघे|सांधे|सूज/i.test(
    text
  );
}
