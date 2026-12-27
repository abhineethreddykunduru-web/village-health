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
    if (
      MARATHI_MARKERS.test(text) &&
      !/\bहै\b|\bहैं\b|क्या कर|हो रहा|हो रही/.test(text)
    ) {
      return "Marathi";
    }
    if (HINDI_MARKERS.test(text)) {
      return "Hindi";
    }
    return "Hindi";
  }

  // Romanized hints for quick voice/text auto-detection
  const low = text.toLowerCase();
  if (
    /\b(naaku|naku|gundello|chati noppi|jwaram|virechanalu|mokallu|mokali|em cheyali|daggu|talanoppi)\b/.test(
      low
    )
  ) {
    return "Telugu";
  }
  if (
    /\b(chaati mein dard|seene mein dard|bukhar|dast|kya karu|kya karoon|ghutne|khansi|sar dard)\b/.test(
      low
    )
  ) {
    return "Hindi";
  }
  if (
    /\b(chhatit dukht|taap aahe|julab|kay karave|gudgha|khokla|doke dukht)\b/.test(
      low
    )
  ) {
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

export const FEVER_CARE_REPLIES: Record<LanguageName, string> = {
  Telugu:
    "పూర్తిగా విశ్రాంతి తీసుకోండి, శుభ్రమైన నీరు, ORS లేదా గోరువెచ్చని తేలికపాటి ఆహారం తీసుకోండి. చల్లని, గాలి బాగా వచ్చే గదిలో ఉండండి. జ్వరం ఎక్కువగా ఉంటే, 2 రోజుల కంటే ఎక్కువ కొనసాగితే, దద్దుర్లు లేదా తీవ్రమైన బలహీనత ఉంటే PHC లేదా డాక్టర్‌ను సంప్రదించండి.",
  Hindi:
    "पूरा आराम करें, साफ पानी, ORS या हल्का गर्म खाना लें। हवादार और आरामदायक जगह पर रहें। अगर बुखार तेज हो, 2 दिन से ज्यादा रहे, दाने निकलें या बहुत कमजोरी हो तो नजदीकी PHC या डॉक्टर से मिलें।",
  Marathi:
    "पूर्ण विश्रांती घ्या, स्वच्छ पाणी, ORS किंवा हलका गरम आहार घ्या. हवेशीर आणि आरामदायी खोलीत राहा. ताप जास्त असल्यास, 2 दिवसांपेक्षा जास्त राहिल्यास, पुरळ आल्यास किंवा खूप अशक्तपणा असल्यास PHC किंवा डॉक्टरांना भेटा.",
  English:
    "Rest well, drink clean water or ORS, and take light warm food. Stay in a cool, airy room. Visit your nearest PHC or doctor if the fever is high, lasts more than 2 days, or comes with rash or severe weakness.",
};

export const STOMACH_CARE_REPLIES: Record<LanguageName, string> = {
  Telugu:
    "నీటి నష్టం తగ్గించేందుకు కొంచెం కొంచెంగా ORS లేదా కాచి చల్లార్చిన శుభ్రమైన నీరు తరచుగా తాగండి. తేలికపాటి ఆహారం తీసుకోండి, చేతులను సబ్బుతో కడుక్కోండి. మలంలో రక్తం, ఎక్కువ వాంతులు, బిడ్డ నీరు తాగకపోవడం లేదా తీవ్రమైన బలహీనత ఉంటే వెంటనే PHC లేదా 108 కు వెళ్లండి.",
  Hindi:
    "शरीर में पानी की कमी न हो इसके लिए थोड़ा-थोड़ा करके ORS या उबालकर ठंडा किया साफ पानी बार-बार पिएं। हल्का खाना खाएं और हाथ साबुन से धोएं। मल में खून, बार-बार उल्टी, बच्चा पानी न पिए या बहुत कमजोरी हो तो तुरंत PHC या 108 से संपर्क करें।",
  Marathi:
    "पाण्याची कमतरता टाळण्यासाठी थोडे थोडे ORS किंवा उकळून थंड केलेले स्वच्छ पाणी वारंवार प्या. हलका आहार घ्या आणि हात साबणाने धुवा. शौचातून रक्त, सतत उलट्या, मूल पाणी न पिणे किंवा खूप अशक्तपणा असल्यास लगेच PHC किंवा 108 कडे जा.",
  English:
    "Sip ORS or boiled-and-cooled clean water frequently to stay hydrated. Eat light food and wash hands with soap. Go to the PHC or call 108 right away if there is blood in stool, repeated vomiting, a child not drinking, or severe weakness.",
};

export const COUGH_CARE_REPLIES: Record<LanguageName, string> = {
  Telugu:
    "గోరువెచ్చని నీరు తాగండి, పూర్తిగా విశ్రాంతి తీసుకోండి మరియు పొగ, దుమ్ముకు దూరంగా ఉండండి. దగ్గు ఎక్కువ రోజులు ఉంటే, జ్వరంతో కలిసి వస్తే లేదా శ్వాస తీసుకోవడంలో ఇబ్బంది ఉంటే వెంటనే PHC లేదా 108 ను సంప్రదించండి.",
  Hindi:
    "गुनगुना पानी पिएं, आराम करें और धुएं तथा धूल से दूर रहें। अगर खांसी कई दिनों तक रहे, बुखार के साथ हो या सांस लेने में तकलीफ हो तो तुरंत PHC या 108 से संपर्क करें।",
  Marathi:
    "कोमट पाणी प्या, विश्रांती घ्या आणि धूर व धुळीपासून दूर राहा. खोकला अनेक दिवस राहिल्यास, तापासोबत असल्यास किंवा श्वास घेण्यास त्रास झाल्यास लगेच PHC किंवा 108 कडे जा.",
  English:
    "Drink warm water, get plenty of rest, and stay away from smoke and dust. Visit a PHC if cough lasts several days or comes with fever, or call 108 immediately for breathing trouble.",
};

export const HEADACHE_CARE_REPLIES: Record<LanguageName, string> = {
  Telugu:
    "ప్రశాంతమైన చల్లని గదిలో విశ్రాంతి తీసుకోండి, తగినంత శుభ్రమైన నీరు తాగండి మరియు నుదుటిపై చల్లని తడి గుడ్డ పెట్టుకోండి. ఆకస్మిక తీవ్రమైన తలనొప్పి, గందరగోళం, మూర్ఛ, దృష్టి సమస్యలు లేదా జ్వరం ఉంటే వెంటనే PHC లేదా 108 ను సంప్రదించండి.",
  Hindi:
    "शांत और ठंडी जगह पर आराम करें, साफ पानी पिएं और माथे पर ठंडी गीली पट्टी रखें। अचानक तेज सिरदर्द, भ्रम, दौरे, देखने में परेशानी या बुखार हो तो तुरंत PHC या 108 से संपर्क करें।",
  Marathi:
    "शांत आणि थंड जागी विश्रांती घ्या, स्वच्छ पाणी प्या आणि कपाळावर थंड ओले कापड ठेवा. अचानक तीव्र डोकेदुखी, गोंधळ, झटके, दृष्टीचा त्रास किंवा ताप असल्यास लगेच PHC किंवा 108 कडे जा.",
  English:
    "Rest in a quiet, cool room, drink clean water, and place a cool damp cloth on your forehead. Go to a PHC or call 108 right away for sudden severe headache, confusion, fits, vision changes, or fever.",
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

export function getPersonalCareReply(
  text: string,
  lang: LanguageName
): string {
  if (isKneeOrJointMessage(text)) return KNEE_CARE_REPLIES[lang];
  if (/\b(diarrh|loose motion|vomit|stomach|dehydrat)\b|విరేచన|వాంతు|కడుపు|दस्त|उल्टी|पेट|जुलाब|उलट|पोट/i.test(text)) {
    return STOMACH_CARE_REPLIES[lang];
  }
  if (/\b(fever|temperature|chills)\b|జ్వరం|బుखार|बुखार|ताप/i.test(text)) {
    return FEVER_CARE_REPLIES[lang];
  }
  if (/\b(cough|cold|sore throat)\b|దగ్గు|జలుబు|खांसी|जुकाम|खोकला|सर्दी/i.test(text)) {
    return COUGH_CARE_REPLIES[lang];
  }
  if (/\b(headache|head pain|migraine)\b|తలనొప్పి|సिरदर्द|सिरदर्द|डोकेदुखी/i.test(text)) {
    return HEADACHE_CARE_REPLIES[lang];
  }
  return GENERAL_CARE_REPLIES[lang];
}

export function isEmergencyMessage(text: string): boolean {
  return /\b(chest pain|chest tightness|heart attack|breathing trouble|can'?t breathe|cannot breathe|shortness of breath|unconscious|fits|seizure|heavy bleeding|stroke)\b|ఛాతీ|శ్వాస|గుండెపోటు|మూర్ఛ|రక్తస్రావం|छाती|सांस|बेहोश|दौरे|छातीत|श्वास|चक्कर|बेशुद्ध/i.test(
    text
  );
}

export function isPersonalCareMessage(text: string): boolean {
  return /\b(i'?m getting|i have|my |what should i do|what to do|home care|how to treat|hurts|pain|ache|knee|joint|back pain|headache|swelling|burn|sprain)\b|నొప్పి|మోకాలు|మోకాలి|ఏం చేయాలి|తలనొప్పి|వాపు|జ్వరం|విరేచన|దగ్గు|दर्द|घुटना|घुटने|क्या करूं|क्या करें|सिरदर्द|सूजन|बुखार|दस्त|खांसी|दुखत|गुडघा|गुडघे|काय करावे|डोकेदुखी|सूज|ताप|जुलाब|खोकला/i.test(
    text
  );
}

export function isKneeOrJointMessage(text: string): boolean {
  return /\b(knee|joint|leg|ankle|swelling)\b|మోకాలు|మోకాలి|కీళ్ల|వాపు|घुटना|घुटने|जोड़|सूजन|गुडघा|गुडघे|सांधे|सूज/i.test(
    text
  );
}

export interface LocalizedInfoItem {
  title: string;
  text: string;
}

export const WELLNESS_ITEMS_BY_LANG: Record<LanguageName, LocalizedInfoItem[]> = {
  English: [
    {
      title: "Knee / body pain",
      text: "Gentle walking, warm compress, steady healthy weight, ragi, dal, milk, and leafy vegetables.",
    },
    {
      title: "Low blood feeling",
      text: "Get a blood test first at the PHC. Food support: ragi, dates, groundnuts, leafy vegetables, and lemon or amla with meals.",
    },
    {
      title: "Weight increasing",
      text: "Use less oil and sugar, add more vegetables and dal, and keep a daily walking routine.",
    },
    {
      title: "Digestion / sleep / weakness",
      text: "Keep regular meal times, clean drinking water, and a steady sleep routine. If the problem stays, visit the PHC.",
    },
  ],
  Telugu: [
    {
      title: "మోకాలు / ఒంటి నొప్పి",
      text: "మెల్లగా నడవడం, వెచ్చని కాపడం, ఆరోగ్యకరమైన బరువు, రాగులు, పప్పు, పాలు మరియు ఆకుకూరలు తీసుకోండి.",
    },
    {
      title: "రక్తహీనత భావన",
      text: "ముందుగా PHC లో రక్త పరీక్ష చేయించుకోండి. ఆహార సాయం: రాగులు, ఖర్జూరం, వేరుశనగ, ఆకుకూరలు, భోజనంతో నిమ్మ లేదా ఉసిరి.",
    },
    {
      title: "బరువు పెరగడం",
      text: "నూనె మరియు చక్కెర తగ్గించండి, కూరగాయలు మరియు పప్పు పెంచండి, రోజూ నడవండి.",
    },
    {
      title: "జీర్ణక్రియ / నిద్ర / బలహీనత",
      text: "సమయానికి భోజనం, శుభ్రమైన నీరు మరియు మంచి నిద్ర అలవాటు చేసుకోండి. సమస్య కొనసాగితే PHC ని సంప్రదించండి.",
    },
  ],
  Hindi: [
    {
      title: "घुटना / शरीर दर्द",
      text: "हल्की सैर, गुनगुनी सिंकाई, संतुलित वजन, रागी, दाल, दूध और हरी पत्तेदार सब्जियां लें।",
    },
    {
      title: "खून की कमी महसूस होना",
      text: "पहले PHC में खून की जांच कराएं। भोजन सहयोग: रागी, खजूर, मूंगफली, हरी सब्जियां और खाने के साथ नींबू या आंवला।",
    },
    {
      title: "वजन बढ़ना",
      text: "तेल और चीनी कम करें, सब्जियां और दाल बढ़ाएं, और रोजाना टहलें।",
    },
    {
      title: "पाचन / नींद / कमजोरी",
      text: "नियमित समय पर भोजन, साफ पानी और अच्छी नींद की आदत रखें। समस्या बनी रहे तो PHC जाएं।",
    },
  ],
  Marathi: [
    {
      title: "गुडघा / अंगदुखी",
      text: "हलके चालणे, कोमट शेक, संतुलित वजन, नाचणी, डाळ, दूध आणि पालेभाज्या घ्या.",
    },
    {
      title: "रक्त कमी वाटणे",
      text: "आधी PHC मध्ये रक्ताची तपासणी करा. आहार मदत: नाचणी, खजूर, शेंगदाणे, पालेभाज्या आणि जेवणासोबत लिंबू किंवा आवळा.",
    },
    {
      title: "वजन वाढणे",
      text: "तेल आणि साखर कमी करा, भाज्या आणि डाळ वाढवा आणि दररोज चालण्याचा सराव ठेवा.",
    },
    {
      title: "पचन / झोप / अशक्तपणा",
      text: "वेळेवर जेवण, स्वच्छ पाणी आणि नियमित झोप घ्या. त्रास राहिल्यास PHC ला भेट द्या.",
    },
  ],
};

export const FIRST_AID_ITEMS_BY_LANG: Record<LanguageName, LocalizedInfoItem[]> = {
  English: [
    {
      title: "Swelling / injury",
      text: "Rest the area, place an ice pack wrapped in clean cloth, and gently raise the hand or leg.",
    },
    {
      title: "Bleeding",
      text: "Press a clean cloth firmly on the wound until help arrives.",
    },
    {
      title: "Burn",
      text: "Hold under cool running water gently. Do not apply grease or paste.",
    },
    {
      title: "Possible fracture",
      text: "Do not move the injured limb; support it gently until trained care arrives.",
    },
    {
      title: "Go to PHC / call 108 now",
      text: "Severe pain, numbness, bleeding that will not stop, head injury, breathing trouble, or swelling with fever.",
    },
  ],
  Telugu: [
    {
      title: "వాపు / గాయం",
      text: "విశ్రాంతి ఇవ్వండి, శుభ్రమైన బట్టలో చుట్టిన ఐస్ ప్యాక్ పెట్టండి మరియు చేయి లేదా కాలును మెల్లగా పైకి ఎత్తండి.",
    },
    {
      title: "రక్తస్రావం",
      text: "సాయం వచ్చే వరకు గాయంపై శుభ్రమైన బట్టను గట్టిగా నొక్కి పట్టుకోండి.",
    },
    {
      title: "కాలిన గాయం",
      text: "చల్లని నీటి కింద మెల్లగా ఉంచండి. నూనె లేదా పేస్ట్ రాయవద్దు.",
    },
    {
      title: "ఎముక విరిగిన అనుమానం",
      text: "గాయపడిన భాగాన్ని కదపవద్దు; శిక్షణ పొందిన సాయం వచ్చే వరకు మెల్లగా ఆధారం ఇవ్వండి.",
    },
    {
      title: "వెంటనే PHC / 108 కు వెళ్లండి",
      text: "తీవ్రమైన నొప్పి, మొద్దుబారడం, ఆగని రక్తస్రావం, తల గాయం, శ్వాస ఇబ్బంది లేదా జ్వరంతో వాపు.",
    },
  ],
  Hindi: [
    {
      title: "सूजन / चोट",
      text: "आराम दें, साफ कपड़े में लिपटा बर्फ का पैक रखें और हाथ या पैर को धीरे से ऊपर उठाएं।",
    },
    {
      title: "खून बहना",
      text: "मदद आने तक घाव पर साफ कपड़ा कसकर दबाए रखें।",
    },
    {
      title: "जलना",
      text: "धीरे से ठंडे बहते पानी के नीचे रखें। तेल या कोई पेस्ट न लगाएं।",
    },
    {
      title: "हड्डी टूटने की आशंका",
      text: "चोट वाले हिस्से को न हिलाएं; मदद आने तक धीरे से सहारा दें।",
    },
    {
      title: "तुरंत PHC / 108 जाएं",
      text: "तेज दर्द, सुन्नपन, न रुकने वाला खून, सिर की चोट, सांस लेने में तकलीफ या बुखार के साथ सूजन।",
    },
  ],
  Marathi: [
    {
      title: "सूज / दुखापत",
      text: "विश्रांती द्या, स्वच्छ कापडात गुंडाळलेला बर्फाचा पॅक ठेवा आणि हात किंवा पाय हळूच वर उचला.",
    },
    {
      title: "रक्तस्त्राव",
      text: "मदत येईपर्यंत जखमेवर स्वच्छ कापड घट्ट दाबून ठेवा.",
    },
    {
      title: "भाजणे",
      text: "थंड वाहत्या पाण्याखाली हळूच धरा. तेल किंवा कोणतीही पेस्ट लावू नका.",
    },
    {
      title: "हाड मोडल्याचा संशय",
      text: "दुखापत झालेला अवयव हलवू नका; मदत येईपर्यंत हळूच आधार द्या.",
    },
    {
      title: "लगेच PHC / 108 कडे जा",
      text: "तीव्र वेदना, बधिरपणा, न थांबणारा रक्तस्त्राव, डोक्याला दुखापत, श्वास घ्यायला त्रास किंवा तापासह सूज.",
    },
  ],
};
