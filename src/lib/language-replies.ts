import type { LanguageName, SarvamLangCode } from "./types";

export const LANGUAGE_TO_CODE: Record<LanguageName, SarvamLangCode> = {
  English: "en-IN",
  Telugu: "te-IN",
  Hindi: "hi-IN",
  Marathi: "mr-IN",
  Tamil: "ta-IN",
  Kannada: "kn-IN",
  Malayalam: "ml-IN",
};

const MARATHI_MARKERS =
  /[\u0933]|मध्ये|आहे|आहेत|नाही|दुखत|दुखते|छातीत|जुलाब|पाण्याचा|पाणी|घरे|लोकांना|लोकांचे|मला|माझ्या|गुडघा|गुडघे|काय|करावे|करावं|खोकला|अनेक|गैरहजर|वृद्धाला|झाल्यास|असल्यास/;

const HINDI_MARKERS =
  /है|हैं|में|को|के|की|का|क्या|करें|करना|मुझे|मेरे|दर्द|बुखार|दस्त|छाती|घुटने|घुटना|पानी|घर|लोगों|खांसी|बच्चे|बुजुर्ग|तुरंत|हो रही|हो रहा/;

export function detectLanguageFromText(text: string): LanguageName | null {
  if (!text || !text.trim()) return null;

  // Distinct Indic Unicode blocks
  if (/[\u0C00-\u0C7F]/.test(text)) return "Telugu";
  if (/[\u0B80-\u0BFF]/.test(text)) return "Tamil";
  if (/[\u0C80-\u0CFF]/.test(text)) return "Kannada";
  if (/[\u0D00-\u0D7F]/.test(text)) return "Malayalam";

  // Devanagari Unicode block (disambiguate Marathi vs Hindi)
  if (/[\u0900-\u097F]/.test(text)) {
    if (
      MARATHI_MARKERS.test(text) &&
      !/\bहै\b|\bहैं\b|क्या कर|हो रहा|हो रही/.test(text)
    ) {
      return "Marathi";
    }
    if (HINDI_MARKERS.test(text)) return "Hindi";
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
  if (/\b(nenju vali|kaichal|kaachal|vayitrupokku|mutti vali|enna seiyanum)\b/.test(low)) {
    return "Tamil";
  }
  if (/\b(ede novu|jwara|bhedi|mandi novu|ena madbeku)\b/.test(low)) {
    return "Kannada";
  }
  if (/\b(nenjuvedana|pani|vayirilakkam|mutt vedana|enthu cheyyanam)\b/.test(low)) {
    return "Malayalam";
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
  if (low.startsWith("ta")) return "Tamil";
  if (low.startsWith("kn")) return "Kannada";
  if (low.startsWith("ml")) return "Malayalam";
  if (low.startsWith("en")) return "English";
  return null;
}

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
  English:
    "Emergency. Sit down. Do not walk. Call 108 now. Tell the ambulance your age, the problem, your village, a landmark, and your phone number.",
  Telugu:
    "అత్యవసరం. కూర్చోండి. నడవకండి. వెంటనే 108 కు కాల్ చేయండి. అంబులెన్స్‌కు మీ వయస్సు, సమస్య, గ్రామం, సమీప గుర్తు మరియు ఫోన్ నంబర్ చెప్పండి.",
  Hindi:
    "आपातकाल। बैठ जाइए। चलिए मत। तुरंत 108 पर कॉल करें। एम्बुलेंस को अपनी उम्र, समस्या, गांव, पास का निशान और फोन नंबर बताइए।",
  Marathi:
    "आणीबाणी. बसा. चालू नका. लगेच 108 वर कॉल करा. रुग्णवाहिकेला तुमचे वय, त्रास, गाव, जवळची खूण आणि फोन नंबर सांगा.",
  Tamil:
    "அவசரம். உட்காருங்கள். நடக்காதீர்கள். உடனே 108-க்கு அழைக்கவும். ஆம்புலன்ஸிடம் உங்கள் வயது, பிரச்சனை, கிராமம், அருகிலுள்ள அடையாளம், தொலைபேசி எண்ணைச் சொல்லுங்கள்.",
  Kannada:
    "ತುರ್ತು ಪರಿಸ್ಥಿತಿ. ಕುಳಿತುಕೊಳ್ಳಿ. ನಡೆಯಬೇಡಿ. ತಕ್ಷಣ 108 ಕ್ಕೆ ಕರೆ ಮಾಡಿ. ಆಂಬ್ಯುಲೆನ್ಸ್‌ಗೆ ನಿಮ್ಮ ವಯಸ್ಸು, ಸಮಸ್ಯೆ, ಗ್ರಾಮ, ಹತ್ತಿರದ ಗುರುತು ಮತ್ತು ಫೋನ್ ಸಂಖ್ಯೆ ತಿಳಿಸಿ.",
  Malayalam:
    "അടിയന്തരം. ഇരിക്കൂ. നടക്കരുത്. ഉടൻ 108-ൽ വിളിക്കൂ. ആംബുലൻസിനോട് നിങ്ങളുടെ പ്രായം, പ്രശ്നം, ഗ്രാമം, അടുത്തുള്ള അടയാളം, ഫോൺ നമ്പർ എന്നിവ പറയുക.",
};

export const KNEE_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "Rest the knee and avoid heavy strain. You can try a cloth-wrapped ice pack for swelling or a warm compress for stiffness, with gentle movement when comfortable. Please see a doctor or PHC if there is strong swelling, fever, numbness, or you cannot walk.",
  Telugu:
    "మోకాలికి విశ్రాంతి ఇవ్వండి, ఎక్కువ శ్రమ పెట్టకండి. ముందుగా ప్రాథమిక చికిత్సగా వాపు ఉంటే శుభ్రమైన బట్టలో చుట్టిన చల్లని ఐస్ ప్యాక్, లేదా బిగుతుగా ఉంటే వెచ్చని కాపడం పెట్టండి. నొప్పి తగ్గినప్పుడు మెల్లగా కదలిక చేయండి. ఎక్కువ వాపు, జ్వరం, మొద్దుబారడం లేదా నడవలేకపోతే వెంటనే దగ్గరలోని ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి.",
  Hindi:
    "घुटने को आराम दें और भारी काम न करें। सूजन हो तो कपड़े में लिपटा बर्फ का पैक या अकड़न हो तो गुनगुनी सिंकाई कर सकते हैं। आराम होने पर हल्का चलें। ज्यादा सूजन, बुखार, सुन्नपन हो या चल न पाएं तो तुरंत डॉक्टर या PHC जाएं।",
  Marathi:
    "गुडघ्याला विश्रांती द्या आणि जास्त ताण देऊ नका. सूज असल्यास कापडात गुंडाळलेला बर्फाचा पॅक किंवा ताठरपणा असल्यास कोमट शेक घेऊ शकता. बरे वाटल्यास हलकी हालचाल करा. जास्त सूज, ताप, बधिरपणा किंवा चालता न आल्यास लगेच डॉक्टर किंवा PHC ला दाखवा.",
  Tamil:
    "முட்டிக்கு ஓய்வு கொடுங்கள், கடுமையான வேலைகளைத் தவிர்க்கவும். வீக்கம் இருந்தால் துணியில் சுற்றிய ஐஸ் கட்டியையும், இறுக்கம் இருந்தால் வெதுவெதுப்பான ஒத்தடத்தையும் பயன்படுத்தலாம். வசதியாக இருக்கும்போது மெதுவாக நடக்கவும். அதிக வீக்கம், காய்ச்சல், மரத்துப்போதல் அல்லது நடக்க முடியாவிட்டால் உடனே மருத்துவர் அல்லது PHC-க்குச் செல்லவும்.",
  Kannada:
    "ಮೊಣಕಾಲಿಗೆ ವಿಶ್ರಾಂತಿ ನೀಡಿ, ಭಾರೀ ಕೆಲಸವನ್ನು ತಪ್ಪಿಸಿ. ಊತವಿದ್ದರೆ ಬಟ್ಟೆಯಲ್ಲಿ ಸುತ್ತಿದ ಐಸ್ ಪ್ಯಾಕ್ ಅಥವಾ ಗಟ್ಟಿಯಾಗಿದ್ದರೆ ಬೆಚ್ಚಗಿನ ಶಾಖ ನೀಡಬಹುದು. ಆರಾಮವಾದಾಗ ಮೆಲ್ಲನೆ ಚಲನೆ ಮಾಡಿ. ಹೆಚ್ಚು ಊತ, ಜ್ವರ, ಮರಗಟ್ಟುವಿಕೆ ಅಥವಾ ನಡೆಯಲು ಆಗದಿದ್ದರೆ ತಕ್ಷಣ ವೈದ್ಯರು ಅಥವಾ PHC ಗೆ ಭೇಟಿ ನೀಡಿ.",
  Malayalam:
    "മുട്ടിന് വിശ്രമം നൽകുക, കഠിനമായ ജോലികൾ ഒഴിവാക്കുക. നീരുണ്ടെങ്കിൽ തുണിയിൽ പൊതിഞ്ഞ ഐസ് പാക്കോ, പിടിത്തമുണ്ടെങ്കിൽ ചെറുചൂട് പിടിക്കലോ ഉപയോഗിക്കാം. സുഖം തോന്നുമ്പോൾ പതുക്കെ ചലിപ്പിക്കുക. കൂടുതൽ നീര്, പനി, മരവിപ്പ് അല്ലെങ്കിൽ നടക്കാൻ കഴിയാത്ത അവസ്ഥയുണ്ടെങ്കിൽ ഉടൻ ഡോക്ടറെയോ PHC-യോ കാണുക.",
};

export const FEVER_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "Rest well, drink clean water or ORS, and take light warm food. Stay in a cool, airy room. Visit your nearest PHC or doctor if the fever is high, lasts more than 2 days, or comes with rash or severe weakness.",
  Telugu:
    "ముందుగా ప్రాథమిక జాగ్రత్తగా పూర్తిగా విశ్రాంతి తీసుకోండి, శుభ్రమైన నీరు లేదా ఓఆర్ఎస్ నీరు తాగి గోరువెచ్చని తేలికపాటి ఆహారం తీసుకోండి. చల్లని, గాలి బాగా వచ్చే గదిలో ఉండండి. జ్వరం ఎక్కువగా ఉన్నా, రెండు రోజులకు మించి కొనసాగినా, దద్దుర్లు లేదా తీవ్రమైన బలహీనత ఉన్నా వెంటనే దగ్గరలోని ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి.",
  Hindi:
    "पूरा आराम करें, साफ पानी, ORS या हल्का गर्म खाना लें। हवादार और आरामदायक जगह पर रहें। अगर बुखार तेज हो, 2 दिन से ज्यादा रहे, दाने निकलें या बहुत कमजोरी हो तो नजदीकी PHC या डॉक्टर से मिलें।",
  Marathi:
    "पूर्ण विश्रांती घ्या, स्वच्छ पाणी, ORS किंवा हलका गरम आहार घ्या. हवेशीर आणि आरामदायी खोलीत राहा. ताप जास्त असल्यास, 2 दिवसांपेक्षा जास्त राहिल्यास, पुरळ आल्यास किंवा खूप अशक्तपणा असल्यास PHC किंवा डॉक्टरांना भेटा.",
  Tamil:
    "நன்கு ஓய்வெடுங்கள், சுத்தமான தண்ணீர் அல்லது ORS குடித்து லேசான வெதுவெதுப்பான உணவை எடுத்துக்கொள்ளுங்கள். காற்றோட்டமான அறையில் இருங்கள். காய்ச்சல் அதிகமாக இருந்தாலோ, 2 நாட்களுக்கு மேல் நீடித்தாலோ, தடிப்பு அல்லது அதிக சோர்வு இருந்தாலோ PHC அல்லது மருத்துவரைப் பாருங்கள்.",
  Kannada:
    "ಚೆನ್ನಾಗಿ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ, ಶುದ್ಧ ನೀರು ಅಥವಾ ORS ಕುಡಿಯಿರಿ ಮತ್ತು ಹಗುರವಾದ ಬಿಸಿ ಆಹಾರ ಸೇವಿಸಿ. ಗಾಳಿಯಾಡುವ ತಂಪಾದ ಕೋಣೆಯಲ್ಲಿ ಇರಿ. ಜ್ವರ ಹೆಚ್ಚಿದ್ದರೆ, 2 ದಿನಕ್ಕಿಂತ ಹೆಚ್ಚು ಇದ್ದರೆ, ದದ್ದು ಅಥವಾ ತೀವ್ರ ನಿಶ್ಯಕ್ತಿ ಇದ್ದರೆ PHC ಅಥವಾ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.",
  Malayalam:
    "നന്നായി വിശ്രമിക്കുക, ശുദ്ധമായ വെള്ളമോ ORS-ഓ കുടിക്കുക, ലഘുവായ ചൂടുള്ള ഭക്ഷണം കഴിക്കുക. നല്ല വായുസഞ്ചാരമുള്ള മുറിയിൽ കഴിയുക. പനി കടുത്തതാണെങ്കിലോ, 2 ദിവസത്തിലധികം നീണ്ടുനിന്നാലോ, ചുണങ്ങോ കടുത്ത ക്ഷീണമോ ഉണ്ടെങ്കിലോ PHC അല്ലെങ്കിൽ ഡോക്ടറെ സമീപിക്കുക.",
};

export const STOMACH_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "Sip ORS or boiled-and-cooled clean water frequently to stay hydrated. Eat light food and wash hands with soap. Go to the PHC or call 108 right away if there is blood in stool, repeated vomiting, a child not drinking, or severe weakness.",
  Telugu:
    "ముందుగా ప్రాథమిక జాగ్రత్తగా నీటి నష్టం తగ్గించేందుకు ఓఆర్ఎస్ నీరు లేదా కాచి చల్లార్చిన శుభ్రమైన నీటిని తరచుగా కొంచెం కొంచెంగా తాగండి. తేలికపాటి ఆహారం తీసుకుని చేతులను సబ్బుతో కడుక్కోండి. మలంలో రక్తం, ఎక్కువ వాంతులు, బిడ్డ నీరు తాగకపోవడం లేదా తీవ్రమైన బలహీనత ఉంటే వెంటనే ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి లేదా 108 కు కాల్ చేయండి.",
  Hindi:
    "शरीर में पानी की कमी न हो इसके लिए थोड़ा-थोड़ा करके ORS या उबालकर ठंडा किया साफ पानी बार-बार पिएं। हल्का खाना खाएं और हाथ साबुन से धोएं। मल में खून, बार-बार उल्टी, बच्चा पानी न पिए या बहुत कमजोरी हो तो तुरंत PHC या 108 से संपर्क करें।",
  Marathi:
    "पाण्याची कमतरता टाळण्यासाठी थोडे थोडे ORS किंवा उकळून थंड केलेले स्वच्छ पाणी वारंवार प्या. हलका आहार घ्या आणि हात साबणाने धुवा. शौचातून रक्त, सतत उलट्या, मूल पाणी न पिणे किंवा खूप अशक्तपणा असल्यास लगेच PHC किंवा 108 कडे जा.",
  Tamil:
    "நீர்ச்சத்து குறையாமல் இருக்க ORS அல்லது காய்ச்சி ஆறவைத்த சுத்தமான தண்ணீரை அடிக்கடி கொஞ்சம் கொஞ்சமாகக் குடியுங்கள். லேசான உணவு சாப்பிட்டு கைகளை சோப்பால் கழுவுங்கள். மலத்தில் இரத்தம், தொடர் வாந்தி, குழந்தை தண்ணீர் குடிக்காமை அல்லது அதிக சோர்வு இருந்தால் உடனே PHC அல்லது 108-ஐ அணுகவும்.",
  Kannada:
    "ನಿರ್ಜಲೀಕರಣ ತಡೆಯಲು ORS ಅಥವಾ ಕುದಿಸಿ ಆರಿಸಿದ ಶುದ್ಧ ನೀರನ್ನು ಆಗಾಗ ಸ್ವಲ್ಪ ಸ್ವಲ್ಪ ಕುಡಿಯಿರಿ. ಹಗುರ ಆಹಾರ ಸೇವಿಸಿ ಮತ್ತು ಕೈಗಳನ್ನು ಸಾಬೂನಿನಿಂದ ತೊಳೆಯಿರಿ. ಮಲದಲ್ಲಿ ರಕ್ತ, ನಿರಂತರ ವಾಂತಿ, ಮಗು ನೀರು ಕುಡಿಯದಿರುವುದು ಅಥವಾ ತೀವ್ರ ನಿಶ್ಯಕ್ತಿ ಇದ್ದರೆ ತಕ್ಷಣ PHC ಅಥವಾ 108 ಗೆ ಭೇಟಿ ನೀಡಿ.",
  Malayalam:
    "നിർജലീകരണം തടയാൻ ORS അല്ലെങ്കിൽ തിളപ്പിച്ചാറ്റിയ ശുദ്ധമായ വെള്ളം ഇടയ്ക്കിടെ കുറേശ്ശെയായി കുടിക്കുക. ലഘുവായ ഭക്ഷണം കഴിക്കുകയും കൈകൾ സോപ്പിട്ട് കഴുകുകയും ചെയ്യുക. മലത്തിൽ രക്തം, തുടർച്ചയായ ഛർദ്ദി, കുട്ടി വെള്ളം കുടിക്കാതിരിക്കുക അല്ലെങ്കിൽ കടുത്ത ക്ഷീണം ഉണ്ടെങ്കിൽ ഉടൻ PHC അല്ലെങ്കിൽ 108-ൽ ബന്ധപ്പെടുക.",
};

export const COUGH_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "Drink warm water, get plenty of rest, and stay away from smoke and dust. Visit a PHC if cough lasts several days or comes with fever, or call 108 immediately for breathing trouble.",
  Telugu:
    "ముందుగా ప్రాథమిక జాగ్రత్తగా గోరువెచ్చని నీరు తాగండి, పూర్తిగా విశ్రాంతి తీసుకోండి మరియు పొగ, దుమ్ముకు దూరంగా ఉండండి. దగ్గు ఎక్కువ రోజులు కొనసాగినా లేదా జ్వరంతో కలిసినా ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి. శ్వాస తీసుకోవడంలో ఇబ్బంది ఉంటే వెంటనే 108 కు కాల్ చేయండి.",
  Hindi:
    "गुनगुना पानी पिएं, आराम करें और धुएं तथा धूल से दूर रहें। अगर खांसी कई दिनों तक रहे, बुखार के साथ हो या सांस लेने में तकलीफ हो तो तुरंत PHC या 108 से संपर्क करें।",
  Marathi:
    "कोमट पाणी प्या, विश्रांती घ्या आणि धूर व धुळीपासून दूर राहा. खोकला अनेक दिवस राहिल्यास, तापासोबत असल्यास किंवा श्वास घेण्यास त्रास झाल्यास लगेच PHC किंवा 108 कडे जा.",
  Tamil:
    "வெதுவெதுப்பான தண்ணீர் குடியுங்கள், ஓய்வெடுங்கள், புகை மற்றும் தூசியிலிருந்து விலகி இருங்கள். இருமல் பல நாட்கள் நீடித்தாலோ காய்ச்சலுடன் வந்தாலோ PHC-க்குச் செல்லுங்கள்; மூச்சுத்திணறல் இருந்தால் உடனே 108-க்கு அழைக்கவும்.",
  Kannada:
    "ಬೆಚ್ಚಗಿನ ನೀರು ಕುಡಿಯಿರಿ, ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ ಮತ್ತು ಹೊಗೆ ಹಾಗೂ ಧೂಳಿನಿಂದ ದೂರವಿರಿ. ಕೆಮ್ಮು ಹಲವು ದಿನಗಳವರೆಗೆ ಇದ್ದರೆ ಅಥವಾ ಜ್ವರದೊಂದಿಗೆ ಇದ್ದರೆ PHC ಗೆ ಭೇಟಿ ನೀಡಿ; ಉಸಿರಾಟದ ತೊಂದರೆಗೆ ತಕ್ಷಣ 108 ಕ್ಕೆ ಕರೆ ಮಾಡಿ.",
  Malayalam:
    "ചെറുചൂടുവെള്ളം കുടിക്കുക, നന്നായി വിശ്രമിക്കുക, പുകയും പൊടിയും ഒഴിവാക്കുക. ചുമ ഏതാനും ദിവസങ്ങൾ നീണ്ടുനിന്നാലോ പനിയോടൊപ്പമുണ്ടെങ്കിലോ PHC-യിൽ കാണിക്കുക; ശ്വാസതടസ്സമുണ്ടെങ്കിൽ ഉടൻ 108-ൽ വിളിക്കുക.",
};

export const HEADACHE_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "Rest in a quiet, cool room, drink clean water, and place a cool damp cloth on your forehead. Go to a PHC or call 108 right away for sudden severe headache, confusion, fits, vision changes, or fever.",
  Telugu:
    "ముందుగా ప్రాథమిక జాగ్రత్తగా ప్రశాంతమైన చల్లని గదిలో విశ్రాంతి తీసుకోండి, శుభ్రమైన నీరు తాగి నుదుటిపై చల్లని తడి గుడ్డ పెట్టుకోండి. ఆకస్మిక తీవ్రమైన తలనొప్పి, గందరగోళం, మూర్ఛ, చూపు సమస్య లేదా జ్వరం ఉంటే వెంటనే ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి లేదా 108 కు కాల్ చేయండి.",
  Hindi:
    "शांत और ठंडी जगह पर आराम करें, साफ पानी पिएं और माथे पर ठंडी गीली पट्टी रखें। अचानक तेज सिरदर्द, भ्रम, दौरे, देखने में परेशानी या बुखार हो तो तुरंत PHC या 108 से संपर्क करें।",
  Marathi:
    "शांत आणि थंड जागी विश्रांती घ्या, स्वच्छ पाणी प्या आणि कपाळावर थंड ओले कापड ठेवा. अचानक तीव्र डोकेदुखी, गोंधळ, झटके, दृष्टीचा त्रास किंवा ताप असल्यास लगेच PHC किंवा 108 कडे जा.",
  Tamil:
    "அமைதியான, குளிர்ச்சியான அறையில் ஓய்வெடுங்கள், சுத்தமான தண்ணீர் குடித்து நெற்றியில் குளிர்ந்த ஈரத் துணி வையுங்கள். திடீர் கடுமையான தலைவலி, குழப்பம், வலிப்பு, பார்வை மாற்றம் அல்லது காய்ச்சல் இருந்தால் உடனே PHC அல்லது 108-ஐ அணுகவும்.",
  Kannada:
    "ಶಾಂತವಾದ ತಂಪಾದ ಕೋಣೆಯಲ್ಲಿ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ, ಶುದ್ಧ ನೀರು ಕುಡಿಯಿರಿ ಮತ್ತು ಹಣೆಯ ಮೇಲೆ ತಂಪಾದ ಒದ್ದೆ ಬಟ್ಟೆ ಇಡಿ. ಹಠಾತ್ ತೀವ್ರ ತಲೆನೋವು, ಗೊಂದಲ, ಸೆಳೆತ, ದೃಷ್ಟಿ ಬದಲಾವಣೆ ಅಥವಾ ಜ್ವರ ಇದ್ದರೆ ತಕ್ಷಣ PHC ಅಥವಾ 108 ಗೆ ಭೇಟಿ ನೀಡಿ.",
  Malayalam:
    "ശാന്തവും തണുപ്പുള്ളതുമായ മുറിയിൽ വിശ്രമിക്കുക, ശുദ്ധമായ വെള്ളം കുടിക്കുക, നെറ്റിയിൽ തണുത്ത നനഞ്ഞ തുണി വയ്ക്കുക. പെട്ടെന്നുള്ള കടുത്ത തലവേദന, ആശയക്കുഴപ്പം, അപസ്മാരം, കാഴ്ചമാറ്റം അല്ലെങ്കിൽ പനി ഉണ്ടെങ്കിൽ ഉടൻ PHC അല്ലെങ്കിൽ 108-ൽ ബന്ധപ്പെടുക.",
};

export const GENERAL_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "Rest, drink clean water or ORS, and avoid heavy strain. Please visit a doctor or your nearest PHC if symptoms worsen, last more than a couple of days, or come with fever or severe pain.",
  Telugu:
    "ముందుగా ప్రాథమిక జాగ్రత్తగా విశ్రాంతి తీసుకోండి, శుభ్రమైన నీరు లేదా ఓఆర్ఎస్ నీరు తాగి ఎక్కువ శ్రమ పెట్టకండి. సమస్య పెరిగినా, రెండు రోజుల కంటే ఎక్కువ ఉన్నా, జ్వరం లేదా తీవ్రమైన నొప్పి వచ్చినా వెంటనే దగ్గరలోని ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి.",
  Hindi:
    "आराम करें, साफ पानी या ORS पिएं और भारी काम न करें। अगर परेशानी बढ़े, दो दिन से ज्यादा रहे या बुखार या तेज दर्द हो तो नजदीकी PHC या डॉक्टर से मिलें।",
  Marathi:
    "विश्रांती घ्या, स्वच्छ पाणी किंवा ORS प्या आणि जास्त ताण देऊ नका. त्रास वाढल्यास, दोन दिवसांपेक्षा जास्त राहिल्यास किंवा ताप/तीव्र वेदना असल्यास जवळच्या PHC किंवा डॉक्टरांना भेटा.",
  Tamil:
    "ஓய்வெடுங்கள், சுத்தமான தண்ணீர் அல்லது ORS குடியுங்கள், கடுமையான வேலைகளைத் தவிர்க்கவும். அறிகுறிகள் அதிகரித்தாலோ, இரண்டு நாட்களுக்கு மேல் நீடித்தாலோ, காய்ச்சல் அல்லது கடுமையான வலி இருந்தாலோ PHC அல்லது மருத்துவரைப் பாருங்கள்.",
  Kannada:
    "ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ, ಶುದ್ಧ ನೀರು ಅಥವಾ ORS ಕುಡಿಯಿರಿ ಮತ್ತು ಭಾರೀ ಶ್ರಮವನ್ನು ತಪ್ಪಿಸಿ. ಲಕ್ಷಣಗಳು ಹೆಚ್ಚಾದರೆ, ಎರಡು ದಿನಕ್ಕಿಂತ ಹೆಚ್ಚು ಇದ್ದರೆ ಅಥವಾ ಜ್ವರ/ತೀವ್ರ ನೋವು ಇದ್ದರೆ PHC ಅಥವಾ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.",
  Malayalam:
    "വിശ്രമിക്കുക, ശുദ്ധമായ വെള്ളമോ ORS-ഓ കുടിക്കുക, കഠിനമായ ജോലി ഒഴിവാക്കുക. ലക്ഷണങ്ങൾ കൂടുകയോ, രണ്ടു ദിവസത്തിലധികം നീണ്ടുനിൽക്കുകയോ, പനിയോ കടുത്ത വേദനയോ ഉണ്ടെങ്കിലോ PHC അല്ലെങ്കിൽ ഡോക്ടറെ കാണുക.",
};

export const OPTIONAL_FOLLOW_UPS: Record<LanguageName, string> = {
  English:
    "Optional: if others in your village have this too, you can share your village name and how many people.",
  Telugu:
    "ఐచ్ఛికం: మీ గ్రామంలో ఇతరులకు కూడా ఇదే సమస్య ఉంటే మీ గ్రామం పేరు మరియు ఎంత మందో చెప్పవచ్చు.",
  Hindi:
    "वैकल्पिक: अगर आपके गांव में और लोगों को भी यही परेशानी है तो गांव का नाम और संख्या बता सकते हैं।",
  Marathi:
    "ऐच्छिक: तुमच्या गावात इतरांनाही हाच त्रास असल्यास गावाचे नाव आणि किती लोक ते सांगू शकता.",
  Tamil:
    "விருப்பம்: உங்கள் கிராமத்தில் மற்றவர்களுக்கும் இதே பிரச்சனை இருந்தால், கிராமத்தின் பெயர் மற்றும் எத்தனை பேர் என்று சொல்லலாம்.",
  Kannada:
    "ಐಚ್ಛಿಕ: ನಿಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ ಇತರರಿಗೂ ಇದೇ ಸಮಸ್ಯೆ ಇದ್ದರೆ ಗ್ರಾಮದ ಹೆಸರು ಮತ್ತು ಎಷ್ಟು ಜನ ಎಂಬುದನ್ನು ತಿಳಿಸಬಹುದು.",
  Malayalam:
    "ഐച്ഛികം: നിങ്ങളുടെ ഗ്രാമത്തിൽ മറ്റുള്ളവർക്കും ഇതേ പ്രശ്നമുണ്ടെങ്കിൽ ഗ്രാമത്തിന്റെ പേരും എത്ര പേരുണ്ടെന്നും പറയാം.",
};

export function hasEnglishWords(text: string): boolean {
  return /[A-Za-z]{2,}/.test(text);
}

const TELUGU_SYMPTOM_MAP: Record<string, string> = {
  Fever: "జ్వరం",
  Diarrhoea: "విరేచనాలు",
  "Fever + cough": "జ్వరం మరియు దగ్గు",
  "Fever + rash": "జ్వరం మరియు దద్దుర్లు",
  Vomiting: "వాంతులు",
  "Chest pain": "ఛాతీ నొప్పి",
  "Breathing trouble": "శ్వాస ఇబ్బంది",
};

const TELUGU_VILLAGE_MAP: Record<string, string> = {
  Mahbubnagar: "మహబూబ్‌నగర్",
  Suryapet: "సూర్యాపేట",
  Nalgonda: "నల్గొండ",
  Warangal: "వరంగల్",
  Karimnagar: "కరీంనగర్",
  Vikarabad: "వికారాబాద్",
  Sangareddy: "సంగారెడ్డి",
  Khammam: "ఖమ్మం",
};

export function formatTeluguReadback(
  village: string,
  symptom: string,
  people: number,
  houses: number
): string {
  const v = TELUGU_VILLAGE_MAP[village] ?? village;
  const s = TELUGU_SYMPTOM_MAP[symptom] ?? symptom;
  const pLabel = people === 1 ? "1 వ్యక్తికి" : `${people} మందికి`;
  const hLabel = houses === 1 ? "1 ఇల్లు" : `${houses} వేర్వేరు ఇళ్లు`;
  return `నాకు అర్థమైనది: ${v} లో ${pLabel} ${s}, ${hLabel}. ముందుగా ప్రాథమిక జాగ్రత్తగా విశ్రాంతి, శుభ్రమైన నీరు లేదా ఓఆర్ఎస్ నీరు తీసుకోండి, సమస్య పెరిగితే ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి. ఇది సరైనదేనా?`;
}

const TELUGU_TIER_NAME: Record<string, string> = {
  Log: "నమోదు",
  Watch: "గమనింపు",
  Verify: "ధృవీకరణ",
  Alert: "హెచ్చరిక",
};

export function formatTeluguWhyText(
  tier: string,
  village: string,
  symptom: string,
  people: number,
  houses: number,
  isPreview = false
): string {
  const t = TELUGU_TIER_NAME[tier] ?? "నమోదు";
  const v = TELUGU_VILLAGE_MAP[village] ?? village;
  const s = TELUGU_SYMPTOM_MAP[symptom] ?? symptom;
  const guidance = isPreview
    ? tier === "Log"
      ? "సేవ్ చేసిన తర్వాత సాధారణ స్థాయిగా నమోదు చేయబడుతుంది."
      : tier === "Watch"
        ? "సేవ్ చేసిన తర్వాత గమనింపు స్థాయిగా నమోదు చేయబడుతుంది."
        : "సేవ్ చేసిన తర్వాత ఆశా ధృవీకరణ పని సృష్టించబడుతుంది; అత్యవసరమైతే 108 కు కాల్ చేయండి."
    : tier === "Log"
      ? "సాధారణ స్థాయి. కేవలం నమోదు మాత్రమే."
      : tier === "Watch"
        ? "పెరుగుతున్న నమూనా. ఆశా కార్యకర్త మళ్లీ పరిశీలిస్తారు."
        : "అసాధారణ సంకేతం. ఆశా కార్యకర్త వెంటనే ధృవీకరిస్తారు; అత్యవసరమైతే 108 కు కాల్ చేయండి.";
  const pLabel = people === 1 ? "1 వ్యక్తికి" : `${people} మందికి`;
  const hLabel = houses === 1 ? "1 ఇల్లు" : `${houses} వేర్వేరు ఇళ్లు`;
  return `${t} — ${v} లో ${pLabel} ${s}, ${hLabel}. ${guidance}`;
}

export function localizeMsg(
  lang: LanguageName,
  english: string,
  telugu: string
): string {
  return lang === "Telugu" ? telugu : english;
}

export const INJURY_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "First aid: rest the injured area, apply a clean cloth-wrapped ice pack for swelling or press a clean cloth firmly for bleeding. Then visit your nearest PHC to have it checked. Call 108 if bleeding will not stop or pain is severe.",
  Telugu:
    "ముందుగా ప్రాథమిక చికిత్సగా గాయపడిన భాగానికి విశ్రాంతి ఇవ్వండి, వాపు ఉంటే శుభ్రమైన బట్టలో చుట్టిన ఐస్ ప్యాక్ పెట్టండి, రక్తం వస్తుంటే శుభ్రమైన బట్టను గట్టిగా నొక్కి పట్టుకోండి. ఆ తర్వాత దగ్గరలోని ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లి చూపించుకోండి. రక్తం ఆగకపోతే లేదా నొప్పి ఎక్కువగా ఉంటే 108 కు కాల్ చేయండి.",
  Hindi:
    "प्राथमिक उपचार: चोट वाली जगह को आराम दें, सूजन हो तो कपड़े में लिपटा बर्फ का पैक रखें और खून बहे तो साफ कपड़ा दबाएं। फिर नजदीकी PHC जाकर जांच कराएं। खून न रुके तो 108 पर कॉल करें।",
  Marathi:
    "प्रथमोपचार: दुखापत झालेल्या भागास विश्रांती द्या, सूज असल्यास कापडात बर्फ ठेवा आणि रक्त येत असल्यास स्वच्छ कापड दाबा. नंतर जवळच्या PHC मध्ये तपासणी करा. रक्त न थांबल्यास 108 वर कॉल करा.",
  Tamil:
    "முதலுதவி: காயமடைந்த பகுதிக்கு ஓய்வு கொடுங்கள், வீக்கத்திற்கு துணியில் சுற்றிய ஐஸ் வைக்கவும், இரத்தப்போக்கிற்கு சுத்தமான துணியை அழுத்தவும். பின்னர் அருகிலுள்ள PHC-ல் பரிசோதிக்கவும். இரத்தம் நிற்காவிட்டால் 108-ஐ அழைக்கவும்.",
  Kannada:
    "ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ: ಗಾಯಗೊಂಡ ಭಾಗಕ್ಕೆ ವಿಶ್ರಾಂತಿ ನೀಡಿ, ಊತಕ್ಕೆ ಬಟ್ಟೆಯಲ್ಲಿ ಸುತ್ತಿದ ಐಸ್ ಇಡಿ ಮತ್ತು ರಕ್ತ ಬಂದರೆ ಶುದ್ಧ ಬಟ್ಟೆ ಒತ್ತಿ ಹಿಡಿಯಿರಿ. ನಂತರ ಹತ್ತಿರದ PHC ಗೆ ಭೇಟಿ ನೀಡಿ. ರಕ್ತ ನಿಲ್ಲದಿದ್ದರೆ 108 ಕ್ಕೆ ಕರೆ ಮಾಡಿ.",
  Malayalam:
    "പ്രഥമശുശ്രൂഷ: പരിക്കേറ്റ ഭാഗത്തിന് വിശ്രമം നൽകുക, നീരിന് തുണിയിൽ പൊതിഞ്ഞ ഐസ് വയ്ക്കുക, രക്തസ്രാവമുണ്ടെങ്കിൽ വൃത്തിയുള്ള തുണി അമർത്തുക. തുടർന്ന് അടുത്തുള്ള PHC-ൽ കാണിക്കുക. രക്തം നിന്നില്ലെങ്കിൽ 108-ൽ വിളിക്കുക.",
};

export const BURN_CARE_REPLIES: Record<LanguageName, string> = {
  English:
    "First aid: gently hold the burn under cool running water for several minutes. Do not apply oil, butter, or paste. Then visit your nearest PHC, or call 108 if the burn is large or severe.",
  Telugu:
    "ముందుగా ప్రాథమిక చికిత్సగా కాలిన భాగాన్ని కొన్ని నిమిషాల పాటు చల్లని నీటి కింద మెల్లగా ఉంచండి. నూనె, వెన్న లేదా పేస్ట్ రాయకండి. ఆ తర్వాత దగ్గరలోని ప్రాథమిక ఆరోగ్య కేంద్రానికి వెళ్లండి. గాయం పెద్దదైనా లేదా తీవ్రమైనా వెంటనే 108 కు కాల్ చేయండి.",
  Hindi:
    "प्राथमिक उपचार: जली जगह को कुछ मिनट ठंडे बहते पानी के नीचे रखें। तेल, घी या कोई पेस्ट न लगाएं। फिर नजदीकी PHC जाएं, बड़ा या गंभीर जलने पर 108 पर कॉल करें।",
  Marathi:
    "प्रथमोपचार: भाजलेली जागा काही मिनिटे थंड वाहत्या पाण्याखाली धरा. तेल किंवा पेस्ट लावू नका. नंतर जवळच्या PHC मध्ये जा; मोठे भाजल्यास 108 ला कॉल करा.",
  Tamil:
    "முதலுதவி: தீக்காயத்தைச் சில நிமிடங்கள் குளிர்ந்த ஓடும் நீரின் கீழ் வைக்கவும். எண்ணெய் அல்லது பசை தடவ வேண்டாம். பின்னர் PHC-க்குச் செல்லவும்; பெரிய தீக்காயத்திற்கு 108-ஐ அழைக்கவும்.",
  Kannada:
    "ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ: ಸುಟ್ಟ ಭಾಗವನ್ನು ಕೆಲವು ನಿಮಿಷ ತಂಪಾದ ಹರಿಯುವ ನೀರಿನ ಕೆಳಗೆ ಹಿಡಿಯಿರಿ. ಎಣ್ಣೆ ಅಥವಾ ಪೇಸ್ಟ್ ಹಚ್ಚಬೇಡಿ. ನಂತರ PHC ಗೆ ಹೋಗಿ; ದೊಡ್ಡ ಗಾಯಕ್ಕೆ 108 ಕ್ಕೆ ಕರೆ ಮಾಡಿ.",
  Malayalam:
    "പ്രഥമശുശ്രൂഷ: പൊള്ളിയ ഭാഗം കുറച്ച് മിനിറ്റ് തണുത്ത ഒഴുകുന്ന വെള്ളത്തിനടിയിൽ പിടിക്കുക. എണ്ണയോ പേസ്റ്റോ പുരട്ടരുത്. തുടർന്ന് PHC-ൽ കാണിക്കുക; വലിയ പൊള്ളലിന് 108-ൽ വിളിക്കുക.",
};

export function getPersonalCareReply(
  text: string,
  lang: LanguageName
): string {
  // Check knee/joint BEFORE burn so Telugu "మోకాలి" (knee) never matches bare "కాలి".
  if (isKneeOrJointMessage(text)) return KNEE_CARE_REPLIES[lang];
  if (
    /\b(burn|scald|fire)\b|కాలిన|కాలిపో|కాల్చి|అగ్ని\s*గాయం|మంట\s*గాయం|जलन|जल गया|भाज|தீக்காயம்|ಸುಟ್ಟ|പൊള്ളൽ/i.test(
      text
    )
  ) {
    return BURN_CARE_REPLIES[lang];
  }
  if (/\b(cut|bleed|bleeding|wound|sprain|fall|injury|bruise)\b|గాయం|దెబ్బ|రక్తం|चोट|घाव|जख्म|खून|दुखापत|காயம்|ಗಾಯ|പരിക്ക്/i.test(text)) {
    return INJURY_CARE_REPLIES[lang];
  }
  if (
    /\b(diarrh|loose motion|vomit|stomach|dehydrat)\b|విరేచన|వాంతు|కడుపు|दस्त|उल्टी|पेट|जुलाब|उलट|पोट|வயிற்றுப்போக்கு|வாந்தி|வயிறு|ಭೇದಿ|ವಾಂತಿ|ಹೊಟ್ಟೆ|വയറിളക്കം|ഛർദ്ദി|വയറ്/i.test(
      text
    )
  ) {
    return STOMACH_CARE_REPLIES[lang];
  }
  if (
    /\b(fever|temperature|chills)\b|జ్వరం|बुखार|ताप|காய்ச்சல்|ಜ್ವರ|പനി/i.test(
      text
    )
  ) {
    return FEVER_CARE_REPLIES[lang];
  }
  if (
    /\b(cough|cold|sore throat)\b|దగ్గు|జలుబు|खांसी|जुकाम|खोकला|सर्दी|இருமல்|சளி|ಕೆಮ್ಮು|ಶೀತ|ചുമ|ജലദോഷം/i.test(
      text
    )
  ) {
    return COUGH_CARE_REPLIES[lang];
  }
  if (
    /\b(headache|head pain|migraine)\b|తలనొప్పి|सिरदर्द|डोकेदुखी|தலைவலி|ತಲೆನೋವು|തലവേദന/i.test(
      text
    )
  ) {
    return HEADACHE_CARE_REPLIES[lang];
  }
  return GENERAL_CARE_REPLIES[lang];
}

export function isEmergencyMessage(text: string): boolean {
  return /\b(chest pain|chest tightness|heart attack|breathing trouble|can'?t breathe|cannot breathe|shortness of breath|unconscious|fits|seizure|heavy bleeding|stroke)\b|ఛాతీ|శ్వాస|గుండెపోటు|మూర్ఛ|రక్తస్రావం|छाती|सांस|बेहोश|दौरे|छातीत|श्वास|चक्कर|बेशुद्ध|நெஞ்சு|மூச்சு|வலிப்பு|மயக்கம்|ಎದೆ|ಉಸಿರು|ಸೆಳೆತ|ಮೂರ್ಛೆ|നെഞ്ച്|നെഞ്ചു|ശ്വാസം|അപസ്മാരം|ബോധം/i.test(
    text
  );
}

export const GREETING_REPLIES: Record<LanguageName, string> = {
  English:
    "Hello! Welcome to Village Health. Please tell me your symptom question or a village health report — I am ready to listen.",
  Telugu:
    "నమస్కారం! మీరు ఎలా ఉన్నారు? మీకు ఏ ఆరోగ్య సందేహం ఉన్నా లేదా గ్రామంలో ఎవరికైనా ఆరోగ్య సమస్య ఉంటే చెప్పండి, నేను సహాయం చేయడానికి సిద్ధంగా ఉన్నాను.",
  Hindi:
    "नमस्ते! Village Health में आपका स्वागत है। कृपया अपनी स्वास्थ्य बात या गांव की रिपोर्ट बताएं — मैं सुनने के लिए तैयार हूं।",
  Marathi:
    "नमस्कार! Village Health मध्ये तुमचे स्वागत आहे. कृपया तुमचा आरोग्य प्रश्न किंवा गावाची माहिती सांगा — मी ऐकण्यासाठी तयार आहे.",
  Tamil:
    "வணக்கம்! Village Health-க்கு வரவேற்கிறோம். உங்கள் நலக் கேள்வி அல்லது கிராம அறிக்கையைச் சொல்லுங்கள் — கேட்கத் தயாராக இருக்கிறேன்.",
  Kannada:
    "ನಮಸ್ಕಾರ! Village Health ಗೆ ಸ್ವಾಗತ. ನಿಮ್ಮ ಆರೋಗ್ಯ ಪ್ರಶ್ನೆ ಅಥವಾ ಗ್ರಾಮದ ವರದಿಯನ್ನು ತಿಳಿಸಿ — ಕೇಳಲು ಸಿದ್ಧನಾಗಿದ್ದೇನೆ.",
  Malayalam:
    "നമസ്കാരം! Village Health-ലേക്ക് സ്വാഗതം. നിങ്ങളുടെ ആരോഗ്യ ചോദ്യമോ ഗ്രാമ റിപ്പോർട്ടോ പറയൂ — കേൾക്കാൻ തയ്യാറാണ്.",
};

/**
 * Returns true ONLY when the message is a simple greeting / pleasantry / mic
 * test with NO emergency, NO personal symptom, and NO village-count report.
 */
export function isGreetingMessage(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (isEmergencyMessage(clean) || isPersonalCareMessage(clean)) return false;
  if (/\d/.test(clean)) return false;
  if (
    /fever|cough|diarrh|loose\s+motion|vomit|rash|pain|ache|headache|burn|wound|cut|bleed|injur|swelling|sick|ill|hospital|doctor\s+needed|జ్వరం|దగ్గు|విరేచన|వాంతు|దద్దుర్|నొప్పి|గాయం|వాపు|बुखार|खांसी|दस्त|उल्टी|दर्द|चोट|सूजन|ताप|खोकला|जुलाब|दुखापत|காய்ச்சல்|இருமல்|வலி|வீக்கம்|ಜ್ವರ|ಕೆಮ್ಮು|ನೋವು|ಊತ|പനി|ചുമ|വേദന|നീര്/i.test(
      clean
    )
  ) {
    return false;
  }

  // Strip punctuation so multi-part greetings like "hello, how are you?" match cleanly
  const normalized = clean
    .toLowerCase()
    .replace(/[.,!?;:"'()।–—-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return false;

  const greetingPhraseRe =
    /^(?:hi|hello|hey|yo|namaste|namaskaram|namaskara|vanakkam|salaam|good\s+(?:morning|afternoon|evening|night)|how\s+are\s+you|how\s+is\s+it\s+going|i\s+am\s+(?:fine|good|well)|im\s+(?:fine|good|well)|thanks|thank\s+you|so\s+much|a\s+lot|bye|goodbye|see\s+you|ok|okay|welcome|please|sir|madam|maam|doctor|asha|ji|garu|there|everyone|everybody|all|friends?|team|buddy|test|testing|mic\s+test|checking\s+mic|check|can\s+you\s+hear\s+me|are\s+you\s+there|నమస్కారం|నమస్తే|హలో|హాయ్|అండి|గారు|సార్|అందరికీ|ఎలా|ఉన్నారు|బాగున్నారా|బాగున్నాను|ధన్యవాదాలు|వినిపిస్తోందా|పరీక్ష|नमस्ते|नमस्कार|हैलो|हेलो|आप|कैसे|हैं|हो|सभी|को|धन्यवाद|शुक्रिया|जी|सर|कसे|आहात|सर्व|வணக்கம்|ஹலோ|அனைவருக்கும்|நன்றி|ನಮಸ್ಕಾರ|ಹಲೋ|ಎಲ್ಲರಿಗೂ|ಧನ್ಯವಾದಗಳು|നമസ്കാരം|ഹലോ|എല്ലാവർക്കും|നന്ദി)(?:\s+(?:hi|hello|hey|yo|namaste|namaskaram|namaskara|vanakkam|salaam|good\s+(?:morning|afternoon|evening|night)|how\s+are\s+you|how\s+is\s+it\s+going|i\s+am\s+(?:fine|good|well)|im\s+(?:fine|good|well)|thanks|thank\s+you|so\s+much|a\s+lot|bye|goodbye|see\s+you|ok|okay|welcome|please|sir|madam|maam|doctor|asha|ji|garu|there|everyone|everybody|all|friends?|team|buddy|test|testing|mic\s+test|checking\s+mic|check|can\s+you\s+hear\s+me|are\s+you\s+there|నమస్కారం|నమస్తే|హలో|హాయ్|అండి|గారు|సార్|అందరికీ|ఎలా|ఉన్నారు|బాగున్నారా|బాగున్నాను|ధన్యవాదాలు|వినిపిస్తోందా|పరీక్ష|नमस्ते|नमस्कार|हैलो|हेलो|आप|कैसे|हैं|हो|सभी|को|धन्यवाद|शुक्रिया|जी|सर|कसे|आहात|सर्व|வணக்கம்|ஹலோ|அனைவருக்கும்|நன்றி|ನಮಸ್ಕಾರ|ಹಲೋ|ಎಲ್ಲರಿಗೂ|ಧನ್ಯವಾದಗಳು|നമസ്കാരം|ഹലോ|എല്ലാവർക്കും|നന്ദി))*$/i;

  return greetingPhraseRe.test(normalized);
}

export const MISSING_COUNTS_REPLIES: Record<LanguageName, string> = {
  English:
    "Please share how many people are sick and how many different houses are affected before saving this report.",
  Telugu:
    "ఈ నివేదికను సేవ్ చేసే ముందు ఎంత మందికి అనారోగ్యంగా ఉంది మరియు ఎన్ని వేర్వేరు ఇళ్లు ప్రభావితమయ్యాయో చెప్పండి.",
  Hindi:
    "इस रिपोर्ट को सेव करने से पहले कृपया बताएं कि कितने लोग बीमार हैं और कितने अलग घर प्रभावित हैं।",
  Marathi:
    "ही माहिती जतन करण्यापूर्वी किती लोक आजारी आहेत आणि किती वेगळी घरे बाधित आहेत ते सांगा.",
  Tamil:
    "இந்தப் புகாரைச் சேமிக்கும் முன் எத்தனை பேர் நோய்வாய்ப்பட்டுள்ளனர், எத்தனை வெவ்வேறு வீடுகள் பாதிக்கப்பட்டுள்ளன என்பதைச் சொல்லுங்கள்.",
  Kannada:
    "ಈ ವರದಿಯನ್ನು ಉಳಿಸುವ ಮೊದಲು ಎಷ್ಟು ಜನರಿಗೆ ಅನಾರೋಗ್ಯವಾಗಿದೆ ಮತ್ತು ಎಷ್ಟು ಬೇರೆ ಮನೆಗಳು ಬಾಧಿತವಾಗಿವೆ ಎಂದು ತಿಳಿಸಿ.",
  Malayalam:
    "ഈ റിപ്പോർട്ട് സേവ് ചെയ്യുന്നതിന് മുമ്പ് എത്ര പേർക്ക് അസുഖമുണ്ട്, എത്ര വ്യത്യസ്ത വീടുകൾ ബാധിക്കപ്പെട്ടിട്ടുണ്ട് എന്ന് പറയൂ.",
};

export const NO_ILLNESS_REPLIES: Record<LanguageName, string> = {
  English:
    "Okay, no illness report saved. Share a symptom or village count anytime you need help.",
  Telugu:
    "సరే, ఎలాంటి అనారోగ్య నివేదిక సేవ్ చేయలేదు. అవసరం ఉన్నప్పుడు మీ సమస్య లేదా గ్రామ సంఖ్య చెప్పండి.",
  Hindi:
    "ठीक है, कोई बीमारी रिपोर्ट सेव नहीं की गई। ज़रूरत होने पर कभी भी बताएं।",
  Marathi:
    "ठीक आहे, कोणतीही आजाराची नोंद जतन केलेली नाही. गरज असल्यास केव्हाही सांगा.",
  Tamil:
    "சரி, எந்த நோய் புகாரும் சேமிக்கப்படவில்லை. தேவைப்படும் போது எப்போது வேண்டுமானாலும் சொல்லுங்கள்.",
  Kannada:
    "ಸರಿ, ಯಾವುದೇ ಅನಾರೋಗ್ಯ ವರದಿ ಉಳಿಸಿಲ್ಲ. ಅಗತ್ಯವಿದ್ದಾಗ ಯಾವಾಗ ಬೇಕಾದರೂ ತಿಳಿಸಿ.",
  Malayalam:
    "ശരി, അസുഖ റിപ്പോർട്ട് ഒന്നും സേവ് ചെയ്തിട്ടില്ല. ആവശ്യമുള്ളപ്പോൾ എപ്പോൾ വേണമെങ്കിലും പറയുക.",
};

/**
 * Detects negation / "all fine" / "nobody sick" statements so we never falsely
 * prompt saving a Fever or illness alert.
 */
export function isNegationOrNoIllnessMessage(text: string): boolean {
  const clean = text.trim();
  if (!clean) return true;
  if (isEmergencyMessage(clean)) return false;
  return /\b(no\s+(?:fever|cough|diarrhoea|diarrhea|vomiting|pain|illness|problem|symptoms?|cases?|sick)|nobody\s+(?:is\s+)?sick|no\s+one\s+(?:is\s+)?sick|nothing\s+(?:wrong|to\s+report)|all\s+(?:fine|good|well)|everyone\s+is\s+(?:fine|well|healthy)|i\s+am\s+fine|zero\s+cases?|none)\b|జ్వరం\s+లేదు|దగ్గు\s+లేదు|నొప్పి\s+లేదు|విరేచనాలు\s+లేవు|సమస్య\s+లేదు|ఎవరూ\s+లేరు|అనారోగ్యం\s+లేదు|అంతా\s+బాగుంది|बुखार\s+नहीं|कोई\s+बीमार\s+नहीं|सब\s+ठीक|ताप\s+नाही|कोणी\s+आजारी\s+नाही|काही\s+नाही|காய்ச்சல்\s+இல்லை|யாரும்\s+நோய்வாய்ப்படவில்லை|ಜ್ವರ\s+ಇಲ್ಲ|ಯಾರೂ\s+ಅನಾರೋಗ್ಯ|പനി\s+ഇല്ല|എല്ലാവരും\s+സുഖം/i.test(
    clean
  );
}

export function isPersonalCareMessage(text: string): boolean {
  return /\b(i'?m getting|i have|my |what should i do|what to do|home care|how to treat|hurts?|pains?|aches?|knees?|joints?|legs?|back pain|headache|swelling|burns?|sprains?|cuts?|wounds?)\b|నొప్పి|మోకాలు|మోకాలి|మోకాళ్ల|మోకాళ్ళ|కాలు|కాలి\s*నొప్పి|కీళ్ల|ఏం చేయాలి|తలనొప్పి|వాపు|జ్వరం|విరేచన|దగ్గు|दर्द|घुटना|घुटने|जोड़|क्या करूं|क्या करें|सिरदर्द|सूजन|बुखार|दस्त|खांसी|दुखत|गुडघा|गुडघे|गुडघेदुखी|काय करावे|डोकेदुखी|सूज|ताप|जुलाब|खोकला|வலி|முட்டி|மூட்டு|கால்|தலைவலி|வீக்கம்|காய்ச்சல்|வயிற்றுப்போக்கு|இருமல்|என்ன செய்ய|ನೋವು|ಮೊಣಕಾಲು|ಕೀಲು|ತಲೆನೋವು|ಊತ|ಜ್ವರ|ಭೇದಿ|ಕೆಮ್ಮು|ಏನು ಮಾಡಬೇಕು|വേദന|മുട്ട്|സന്ധി|തലവേദന|നീര്|പനി|വയറിളക്കം|ചുമ|എന്ത് ചെയ്യണം/i.test(
    text
  );
}

export function isKneeOrJointMessage(text: string): boolean {
  return /\b(knees?|knee\s+cap|kneecap|joints?|legs?|ankles?|thighs?|calves|calf|swelling|swollen|shoulders?|necks?|heels?|back\s+pain|body\s+pain)\b|మోకాలు|మోకాలి|మోకాళ్ల|మోకాళ్ళ|కాలు|కాలి\s*నొప్పి|కాలికి\s*వాపు|కీళ్ల|కీళ్ళు|వాపు|నడుము|భుజం|घुटना|घुटने|घुटनों|जोड़|जोड़ों|सूजन|कमर|पीठ|पैर|गुडघा|गुडघे|गुडघेदुखी|सांधे|सूज|முட்டி|மூட்டு|வீக்கம்|கழுத்து|முதுகு|ಮೊಣಕಾಲು|ಕೀಲು|ಊತ|ಕುತ್ತಿಗೆ|ಬೆನ್ನು|മുട്ട്|സന്ധി|നീര്|കഴുത്ത്|പുറം/i.test(
    text
  );
}

/**
 * True only when the message explicitly describes a multi-person / village /
 * outbreak signal (people, houses, households, ward, water source, school).
 */
export function isExplicitOutbreakMessage(text: string): boolean {
  return /\b(people|persons?|houses?|homes?|households?|families|villagers|outbreak|cluster|ward|same\s+water|school\s+children|children\s+absent|many\s+cases|several\s+cases)\b|మంది|ఇళ్లు|ఇళ్ళు|కుటుంబ|వార్డు|పాఠశాల|నీటి\s*వనరు|लोग|लोगों|घर|घरों|परिवार|वार्ड|स्कूल|लोक|लोकांना|घरे|பேர்|வீடுகள்|குடும்பம்|பள்ளி|ಜನ|ಜನರಿಗೆ|ಮನೆಗಳು|ಕುಟುಂಬ|ಶಾಲೆ|പേർ|പേർക്ക്|വീടുകൾ|കുടുംബം|സ്കൂൾ/i.test(
    text
  );
}

/**
 * Guarantees knee/joint/body-pain queries stay non-outbreak personal care
 * even if they mention a duration like "for 3 days".
 */
export function isNonOutbreakPersonalMessage(text: string): boolean {
  if (!text.trim() || isEmergencyMessage(text)) return false;
  return isKneeOrJointMessage(text) && !isExplicitOutbreakMessage(text);
}

export interface LocalizedInfoItem {
  title: string;
  text: string;
}

export const WELLNESS_ITEMS_BY_LANG: Record<LanguageName, LocalizedInfoItem[]> = {
  English: [
    { title: "Knee / body pain", text: "Gentle walking, warm compress, steady healthy weight, ragi, dal, milk, and leafy vegetables." },
    { title: "Low blood feeling", text: "Get a blood test first at the PHC. Food support: ragi, dates, groundnuts, leafy vegetables, and lemon or amla with meals." },
    { title: "Weight increasing", text: "Use less oil and sugar, add more vegetables and dal, and keep a daily walking routine." },
    { title: "Digestion / sleep / weakness", text: "Keep regular meal times, clean drinking water, and a steady sleep routine. If the problem stays, visit the PHC." },
  ],
  Telugu: [
    { title: "మోకాలు / ఒంటి నొప్పి", text: "మెల్లగా నడవడం, వెచ్చని కాపడం, ఆరోగ్యకరమైన బరువు, రాగులు, పప్పు, పాలు మరియు ఆకుకూరలు తీసుకోండి." },
    { title: "రక్తహీనత భావన", text: "ముందుగా PHC లో రక్త పరీక్ష చేయించుకోండి. ఆహార సాయం: రాగులు, ఖర్జూరం, వేరుశనగ, ఆకుకూరలు, భోజనంతో నిమ్మ లేదా ఉసిరి." },
    { title: "బరువు పెరగడం", text: "నూనె మరియు చక్కెర తగ్గించండి, కూరగాయలు మరియు పప్పు పెంచండి, రోజూ నడవండి." },
    { title: "జీర్ణక్రియ / నిద్ర / బలహీనత", text: "సమయానికి భోజనం, శుభ్రమైన నీరు మరియు మంచి నిద్ర అలవాటు చేసుకోండి. సమస్య కొనసాగితే PHC ని సంప్రదించండి." },
  ],
  Hindi: [
    { title: "घुटना / शरीर दर्द", text: "हल्की सैर, गुनगुनी सिंकाई, संतुलित वजन, रागी, दाल, दूध और हरी पत्तेदार सब्जियां लें।" },
    { title: "खून की कमी महसूस होना", text: "पहले PHC में खून की जांच कराएं। भोजन सहयोग: रागी, खजूर, मूंगफली, हरी सब्जियां और खाने के साथ नींबू या आंवला।" },
    { title: "वजन बढ़ना", text: "तेल और चीनी कम करें, सब्जियां और दाल बढ़ाएं, और रोजाना टहलें।" },
    { title: "पाचन / नींद / कमजोरी", text: "नियमित समय पर भोजन, साफ पानी और अच्छी नींद की आदत रखें। समस्या बनी रहे तो PHC जाएं।" },
  ],
  Marathi: [
    { title: "गुडघा / अंगदुखी", text: "हलके चालणे, कोमट शेक, संतुलित वजन, नाचणी, डाळ, दूध आणि पालेभाज्या घ्या." },
    { title: "रक्त कमी वाटणे", text: "आधी PHC मध्ये रक्ताची तपासणी करा. आहार मदत: नाचणी, खजूर, शेंगदाणे, पालेभाज्या आणि जेवणासोबत लिंबू किंवा आवळा." },
    { title: "वजन वाढणे", text: "तेल आणि साखर कमी करा, भाज्या आणि डाळ वाढवा आणि दररोज चालण्याचा सराव ठेवा." },
    { title: "पचन / झोप / अशक्तपणा", text: "वेळेवर जेवण, स्वच्छ पाणी आणि नियमित झोप घ्या. त्रास राहिल्यास PHC ला भेट द्या." },
  ],
  Tamil: [
    { title: "முட்டி / உடல் வலி", text: "மெதுவான நடை, வெதுவெதுப்பான ஒத்தடம், சமநிலையான எடை, ராகி, பருப்பு, பால் மற்றும் கீரைகள் எடுத்துக்கொள்ளுங்கள்." },
    { title: "இரத்தக் குறைவு உணர்வு", text: "முதலில் PHC-ல் இரத்தப் பரிசோதனை செய்யுங்கள். உணவு ஆதரவு: ராகி, பேரீச்சம்பழம், வேர்க்கடலை, கீரைகள், உணவோடு எலுமிச்சை அல்லது நெல்லிக்காய்." },
    { title: "எடை அதிகரிப்பு", text: "எண்ணெய் மற்றும் சர்க்கரையைக் குறைத்து, காய்கறிகள் மற்றும் பருப்பை அதிகரித்து தினமும் நடக்கவும்." },
    { title: "செரிமானம் / தூக்கம் / சோர்வு", text: "சரியான நேரத்திற்கு உணவு, சுத்தமான தண்ணீர் மற்றும் நல்ல தூக்கப் பழக்கம் வைத்துக்கொள்ளுங்கள். பிரச்சனை நீடித்தால் PHC-க்குச் செல்லவும்." },
  ],
  Kannada: [
    { title: "ಮೊಣಕಾಲು / ದೇಹದ ನೋವು", text: "ಮೆಲ್ಲನೆ ನಡೆಯುವುದು, ಬೆಚ್ಚಗಿನ ಶಾಖ, ಸಮತೋಲಿತ ತೂಕ, ರಾಗಿ, ಬೇಳೆ, ಹಾಲು ಮತ್ತು ಸೊಪ್ಪುಗಳನ್ನು ಸೇವಿಸಿ." },
    { title: "ರಕ್ತ ಕಡಿಮೆ ಅನಿಸಿಕೆ", text: "ಮೊದಲು PHC ಯಲ್ಲಿ ರಕ್ತ ಪರೀಕ್ಷೆ ಮಾಡಿಸಿ. ಆಹಾರ ಬೆಂಬಲ: ರಾಗಿ, ಖರ್ಜೂರ, ಶೇಂಗಾ, ಸೊಪ್ಪು ಮತ್ತು ಊಟದೊಂದಿಗೆ ನಿಂಬೆ ಅಥವಾ ನೆಲ್ಲಿಕಾಯಿ." },
    { title: "ತೂಕ ಹೆಚ್ಚಾಗುವುದು", text: "ಎಣ್ಣೆ ಮತ್ತು ಸಕ್ಕರೆ ಕಡಿಮೆ ಮಾಡಿ, ತರಕಾರಿ ಮತ್ತು ಬೇಳೆ ಹೆಚ್ಚಿಸಿ ಮತ್ತು ದಿನವೂ ನಡೆಯಿರಿ." },
    { title: "ಜೀರ್ಣಕ್ರಿಯೆ / ನಿದ್ರೆ / ನಿಶ್ಯಕ್ತಿ", text: "ನಿಯಮಿತ ಊಟದ ಸಮಯ, ಶುದ್ಧ ನೀರು ಮತ್ತು ಉತ್ತಮ ನಿದ್ರೆ ಅಭ್ಯಾಸ ಇಟ್ಟುಕೊಳ್ಳಿ. ಸಮಸ್ಯೆ ಮುಂದುವರಿದರೆ PHC ಗೆ ಭೇಟಿ ನೀಡಿ." },
  ],
  Malayalam: [
    { title: "മുട്ട് / ശരീര വേദന", text: "പതുക്കെയുള്ള നടത്തം, ചെറുചൂട് പിടിക്കൽ, ആരോഗ്യകരമായ ഭാരം, റാഗി, പരിപ്പ്, പാൽ, ഇലക്കറികൾ എന്നിവ കഴിക്കുക." },
    { title: "രക്തക്കുറവ് തോന്നൽ", text: "ആദ്യം PHC-ൽ രക്തപരിശോധന നടത്തുക. ഭക്ഷണ പിന്തുണ: റാഗി, ഈന്തപ്പഴം, നിലക്കടല, ഇലക്കറികൾ, ഭക്ഷണത്തോടൊപ്പം നാരങ്ങ അല്ലെങ്കിൽ നെല്ലിക്ക." },
    { title: "ഭാരം കൂടുന്നത്", text: "എണ്ണയും പഞ്ചസാരയും കുറയ്ക്കുക, പച്ചക്കറികളും പരിപ്പും കൂട്ടുക, ദിവസവും നടക്കുക." },
    { title: "ദഹനം / ഉറക്കം / ക്ഷീണം", text: "കൃത്യസമയത്ത് ഭക്ഷണം, ശുദ്ധജലം, നല്ല ഉറക്കം എന്നിവ ശീലിക്കുക. പ്രശ്നം തുടർന്നാൽ PHC-ൽ കാണിക്കുക." },
  ],
};

export const FIRST_AID_ITEMS_BY_LANG: Record<LanguageName, LocalizedInfoItem[]> = {
  English: [
    { title: "Swelling / injury", text: "Rest the area, place an ice pack wrapped in clean cloth, and gently raise the hand or leg." },
    { title: "Bleeding", text: "Press a clean cloth firmly on the wound until help arrives." },
    { title: "Burn", text: "Hold under cool running water gently. Do not apply grease or paste." },
    { title: "Possible fracture", text: "Do not move the injured limb; support it gently until trained care arrives." },
    { title: "Go to PHC / call 108 now", text: "Severe pain, numbness, bleeding that will not stop, head injury, breathing trouble, or swelling with fever." },
  ],
  Telugu: [
    { title: "వాపు / గాయం", text: "విశ్రాంతి ఇవ్వండి, శుభ్రమైన బట్టలో చుట్టిన ఐస్ ప్యాక్ పెట్టండి మరియు చేయి లేదా కాలును మెల్లగా పైకి ఎత్తండి." },
    { title: "రక్తస్రావం", text: "సాయం వచ్చే వరకు గాయంపై శుభ్రమైన బట్టను గట్టిగా నొక్కి పట్టుకోండి." },
    { title: "కాలిన గాయం", text: "చల్లని నీటి కింద మెల్లగా ఉంచండి. నూనె లేదా పేస్ట్ రాయవద్దు." },
    { title: "ఎముక విరిగిన అనుమానం", text: "గాయపడిన భాగాన్ని కదపవద్దు; శిక్షణ పొందిన సాయం వచ్చే వరకు మెల్లగా ఆధారం ఇవ్వండి." },
    { title: "వెంటనే PHC / 108 కు వెళ్లండి", text: "తీవ్రమైన నొప్పి, మొద్దుబారడం, ఆగని రక్తస్రావం, తల గాయం, శ్వాస ఇబ్బంది లేదా జ్వరంతో వాపు." },
  ],
  Hindi: [
    { title: "सूजन / चोट", text: "आराम दें, साफ कपड़े में लिपटा बर्फ का पैक रखें और हाथ या पैर को धीरे से ऊपर उठाएं।" },
    { title: "खून बहना", text: "मदद आने तक घाव पर साफ कपड़ा कसकर दबाए रखें।" },
    { title: "जलना", text: "धीरे से ठंडे बहते पानी के नीचे रखें। तेल या कोई पेस्ट न लगाएं।" },
    { title: "हड्डी टूटने की आशंका", text: "चोट वाले हिस्से को न हिलाएं; मदद आने तक धीरे से सहारा दें।" },
    { title: "तुरंत PHC / 108 जाएं", text: "तेज दर्द, सुन्नपन, न रुकने वाला खून, सिर की चोट, सांस लेने में तकलीफ या बुखार के साथ सूजन।" },
  ],
  Marathi: [
    { title: "सूज / दुखापत", text: "विश्रांती द्या, स्वच्छ कापडात गुंडाळलेला बर्फाचा पॅक ठेवा आणि हात किंवा पाय हळूच वर उचला." },
    { title: "रक्तस्त्राव", text: "मदत येईपर्यंत जखमेवर स्वच्छ कापड घट्ट दाबून ठेवा." },
    { title: "भाजणे", text: "थंड वाहत्या पाण्याखाली हळूच धरा. तेल किंवा कोणतीही पेस्ट लावू नका." },
    { title: "हाड मोडल्याचा संशय", text: "दुखापत झालेला अवयव हलवू नका; मदत येईपर्यंत हळूच आधार द्या." },
    { title: "लगेच PHC / 108 कडे जा", text: "तीव्र वेदना, बधिरपणा, न थांबणारा रक्तस्त्राव, डोक्याला दुखापत, श्वास घ्यायला त्रास किंवा तापासह सूज." },
  ],
  Tamil: [
    { title: "வீக்கம் / காயம்", text: "ஓய்வு கொடுங்கள், சுத்தமான துணியில் சுற்றிய ஐஸ் பை வைக்கவும், கை அல்லது காலை மெதுவாக உயர்த்தவும்." },
    { title: "இரத்தப்போக்கு", text: "உதவி வரும் வரை காயத்தின் மீது சுத்தமான துணியை இறுக்கமாக அழுத்திப் பிடிக்கவும்." },
    { title: "தீக்காயம்", text: "குளிர்ந்த ஓடும் நீரின் கீழ் மெதுவாக வைக்கவும். எண்ணெய் அல்லது பசை தடவ வேண்டாம்." },
    { title: "எலும்பு முறிவு சந்தேகம்", text: "காயமடைந்த பகுதியை அசைக்க வேண்டாம்; உதவி வரும் வரை மெதுவாக ஆதரவு கொடுங்கள்." },
    { title: "உடனே PHC / 108-க்குச் செல்லவும்", text: "கடுமையான வலி, மரத்துப்போதல், நிற்காத இரத்தப்போக்கு, தலைக்காயம், மூச்சுத்திணறல் அல்லது காய்ச்சலுடன் வீக்கம்." },
  ],
  Kannada: [
    { title: "ಊತ / ಗಾಯ", text: "ವಿಶ್ರಾಂತಿ ನೀಡಿ, ಶುದ್ಧ ಬಟ್ಟೆಯಲ್ಲಿ ಸುತ್ತಿದ ಐಸ್ ಪ್ಯಾಕ್ ಇಡಿ ಮತ್ತು ಕೈ ಅಥವಾ ಕಾಲನ್ನು ಮೆಲ್ಲನೆ ಮೇಲೆತ್ತಿ." },
    { title: "ರಕ್ತಸ್ರಾವ", text: "ಸಹಾಯ ಬರುವವರೆಗೆ ಗಾಯದ ಮೇಲೆ ಶುದ್ಧ ಬಟ್ಟೆಯನ್ನು ಗಟ್ಟಿಯಾಗಿ ಒತ್ತಿ ಹಿಡಿಯಿರಿ." },
    { title: "ಸುಟ್ಟ ಗಾಯ", text: "ತಂಪಾದ ಹರಿಯುವ ನೀರಿನ ಕೆಳಗೆ ಮೆಲ್ಲನೆ ಹಿಡಿಯಿರಿ. ಎಣ್ಣೆ ಅಥವಾ ಪೇಸ್ಟ್ ಹಚ್ಚಬೇಡಿ." },
    { title: "ಮೂಳೆ ಮುರಿತದ ಶಂಕೆ", text: "ಗಾಯಗೊಂಡ ಭಾಗವನ್ನು ಅಲ್ಲಾಡಿಸಬೇಡಿ; ಸಹಾಯ ಬರುವವರೆಗೆ ಮೆಲ್ಲನೆ ಆಧಾರ ನೀಡಿ." },
    { title: "ತಕ್ಷಣ PHC / 108 ಗೆ ಹೋಗಿ", text: "ತೀವ್ರ ನೋವು, ಮರಗಟ್ಟುವಿಕೆ, ನಿಲ್ಲದ ರಕ್ತಸ್ರಾವ, ತಲೆ ಗಾಯ, ಉಸಿರಾಟದ ತೊಂದರೆ ಅಥವಾ ಜ್ವರದೊಂದಿಗೆ ಊತ." },
  ],
  Malayalam: [
    { title: "നീര് / പരിക്ക്", text: "വിശ്രമം നൽകുക, വൃത്തിയുള്ള തുണിയിൽ പൊതിഞ്ഞ ഐസ് പായ്ക്ക് വയ്ക്കുക, കൈ അല്ലെങ്കിൽ കാൽ പതുക്കെ ഉയർത്തുക." },
    { title: "രക്തസ്രാവം", text: "സഹായം എത്തുന്നതുവരെ മുറിവിൽ വൃത്തിയുള്ള തുണി ശക്തിയായി അമർത്തി പിടിക്കുക." },
    { title: "പൊള്ളൽ", text: "തണുത്ത ഒഴുകുന്ന വെള്ളത്തിനടിയിൽ പതുക്കെ പിടിക്കുക. എണ്ണയോ പേസ്റ്റോ പുരട്ടരുത്." },
    { title: "എല്ലൊടിഞ്ഞ സംശയം", text: "പരിക്കേറ്റ ഭാഗം ചലിപ്പിക്കരുത്; സഹായം എത്തുന്നതുവരെ പതുക്കെ താങ്ങിക്കൊടുക്കുക." },
    { title: "ഉടൻ PHC / 108-ൽ പോകുക", text: "കടുത്ത വേദന, മരവിപ്പ്, നിൽക്കാത്ത രക്തസ്രാവം, തലയ്ക്ക് പരിക്ക്, ശ്വാസതടസ്സം അല്ലെങ്കിൽ പനിയോടൊപ്പമുള്ള നീര്." },
  ],
};
