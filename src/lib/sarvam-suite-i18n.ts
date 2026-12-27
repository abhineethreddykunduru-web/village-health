import type { LanguageName } from "./types";

export interface SarvamSuiteStrings {
  tabLabel: string;
  tabShort: string;
  heading: string;
  subtitle: string;
  liveOnlyBadge: string;
  sections: {
    tokenFactory: string;
    prism: string;
    studio: string;
    cowork: string;
  };
  tf: {
    title: string;
    desc: string;
    loadCatalog: string;
    loading: string;
    catalogCount: string;
    modelLabel: string;
    promptLabel: string;
    fillReports: string;
    runBtn: string;
    running: string;
    outputTitle: string;
    tokensLabel: string;
  };
  prism: {
    title: string;
    desc: string;
    inputLabel: string;
    placeholder: string;
    runBtn: string;
    running: string;
    emergencyRisk: string;
    triageRoute: string;
    severityScale: string;
  };
  studio: {
    title: string;
    desc: string;
    scriptLabel: string;
    speakerLabel: string;
    paceLabel: string;
    generateBtn: string;
    generating: string;
    playBtn: string;
    downloadWav: string;
    dubbingTitle: string;
    dubbingDesc: string;
    jobNameLabel: string;
    srcLangLabel: string;
    createJobBtn: string;
    creatingJob: string;
    jobCreated: string;
  };
  cowork: {
    title: string;
    desc: string;
    skillTitle: string;
    skillDesc: string;
    downloadSkill: string;
    agentsTitle: string;
    loadAgents: string;
    loadingAgents: string;
    emptyAgents: string;
  };
  defaultBroadcastScript: string;
}

export const SARVAM_SUITE_TEXT: Record<LanguageName, SarvamSuiteStrings> = {
  English: {
    tabLabel: "Sarvam AI",
    tabShort: "Sarvam",
    heading: "Sarvam AI Platform Suite",
    subtitle:
      "Genuine live API calls only — zero mock scores, zero fake jobs. Every action calls Sarvam's documented REST endpoints.",
    liveOnlyBadge: "LIVE API · NO FAKE",
    sections: {
      tokenFactory: "Token Factory",
      prism: "Prism",
      studio: "Content Studio",
      cowork: "Cowork",
    },
    tf: {
      title: "Token Factory · Live Models & Brief",
      desc: "Loads the real public catalog from GET /v2/models and runs a safety-checked signal brief via POST /v2/chat/completions.",
      loadCatalog: "Refresh Live Models",
      loading: "Loading…",
      catalogCount: "live models loaded from api.sarvam.ai/v2/models",
      modelLabel: "Model ID",
      promptLabel: "Prompt for signal brief",
      fillReports: "Use Active Reports",
      runBtn: "Generate Safe Brief",
      running: "Calling Token Factory…",
      outputTitle: "Token Factory Output",
      tokensLabel: "Tokens used",
    },
    prism: {
      title: "Prism · System-1 Decision Triage",
      desc: "Calls POST /v2/systemone with sarvam-prism for calibrated probabilities (no text generation, no fake numbers).",
      inputLabel: "Report or villager message",
      placeholder:
        "Example: Suryapet, 6 people diarrhoea in 4 houses near the same handpump since yesterday",
      runBtn: "Evaluate with Prism",
      running: "Scoring…",
      emergencyRisk: "Emergency 108 Risk",
      triageRoute: "Triage Route",
      severityScale: "Severity Scale",
    },
    studio: {
      title: "Content Studio · Broadcast Voiceover & Dubbing",
      desc: "Creates downloadable WAV awareness audio using bulbul:v4-flash and initiates real multilingual Dubbing API jobs.",
      scriptLabel: "Awareness announcement script",
      speakerLabel: "v4 Speaker ID",
      paceLabel: "Pace",
      generateBtn: "Generate Voiceover",
      generating: "Generating WAV…",
      playBtn: "Play Preview",
      downloadWav: "Download WAV",
      dubbingTitle: "Dubbing API Job Creator",
      dubbingDesc:
        "Calls POST /dubbing/jobs to receive a real job_id and upload_url from Sarvam.",
      jobNameLabel: "Job name",
      srcLangLabel: "Source language",
      createJobBtn: "Create Real Dubbing Job",
      creatingJob: "Creating job…",
      jobCreated: "Real Sarvam dubbing job returned:",
    },
    cowork: {
      title: "Cowork · Managed Agents & SKILL.md",
      desc: "Connects to Sarvam Cowork Managed Agents (GET /v2/agents) and exports a real upload-ready SKILL.md bundle.",
      skillTitle: "Village Health SKILL.md Bundle",
      skillDesc:
        "Upload this real Markdown skill into Sarvam Cowork to give agents the 7-language triage rubric and strict no-medicine safety rules.",
      downloadSkill: "Download SKILL.md",
      agentsTitle: "Live Workspace Agents",
      loadAgents: "Fetch Cowork Agents",
      loadingAgents: "Fetching…",
      emptyAgents: "No agents returned by this workspace.",
    },
    defaultBroadcastScript:
      "Village Health notice: Drink clean boiled or safe water, wash hands with soap, and inform ASHA if three or more houses have fever or diarrhoea. For chest pain or breathing trouble, call 108 immediately.",
  },
  Telugu: {
    tabLabel: "Sarvam AI",
    tabShort: "Sarvam",
    heading: "Sarvam AI వేదిక సాధనాలు",
    subtitle:
      "నిజమైన లైవ్ API కాల్స్ మాత్రమే — నకిలీ స్కోర్లు లేవు, నకిలీ పనులు లేవు.",
    liveOnlyBadge: "లైవ్ API · నకిలీ లేదు",
    sections: {
      tokenFactory: "Token Factory",
      prism: "Prism",
      studio: "Content Studio",
      cowork: "Cowork",
    },
    tf: {
      title: "Token Factory · లైవ్ మోడల్స్",
      desc: "GET /v2/models నుండి నిజమైన మోడల్స్ లోడ్ చేసి, POST /v2/chat/completions ద్వారా సురక్షిత నివేదికను పొందండి.",
      loadCatalog: "మోడల్స్ రీఫ్రెష్",
      loading: "లోడ్ అవుతోంది…",
      catalogCount: "లైవ్ మోడల్స్ లోడ్ అయ్యాయి",
      modelLabel: "మోడల్ ID",
      promptLabel: "సారాంశ సూచన",
      fillReports: "ప్రస్తుత నివేదికలు వాడు",
      runBtn: "సురక్షిత నివేదిక",
      running: "పనిచేస్తోంది…",
      outputTitle: "Token Factory ఫలితం",
      tokensLabel: "వాడిన టోకెన్లు",
    },
    prism: {
      title: "Prism · ఖచ్చితమైన నిర్ణయ విశ్లేషణ",
      desc: "sarvam-prism ద్వారా నిజమైన సంభావ్యత స్కోర్లను పొందండి (నకిలీ సంఖ్యలు లేవు).",
      inputLabel: "నివేదిక లేదా సందేశం",
      placeholder: "ఉదా: సూర్యాపేటలో ఒకే నీటి వనరు దగ్గర 6 మందికి విరేచనాలు",
      runBtn: "Prism విశ్లేషణ",
      running: "లెక్కిస్తోంది…",
      emergencyRisk: "108 అత్యవసర ప్రమాదం",
      triageRoute: "సూచించిన స్థాయి",
      severityScale: "తీవ్రత స్థాయి",
    },
    studio: {
      title: "Content Studio · వాయిస్‌ఓవర్ & డబ్బింగ్",
      desc: "bulbul:v4-flash తో డౌన్‌లోడ్ చేయగల WAV ప్రకటన ఆడియో మరియు నిజమైన Dubbing జాబ్‌లను సృష్టించండి.",
      scriptLabel: "అవగాహన ప్రకటన పాఠ్యం",
      speakerLabel: "v4 స్పీకర్ ID",
      paceLabel: "వేగం",
      generateBtn: "వాయిస్‌ఓవర్ తయారు చేయి",
      generating: "తయారవుతోంది…",
      playBtn: "వినండి",
      downloadWav: "WAV డౌన్‌లోడ్",
      dubbingTitle: "Dubbing API జాబ్",
      dubbingDesc: "Sarvam నుండి నిజమైన job_id మరియు upload_url పొందండి.",
      jobNameLabel: "జాబ్ పేరు",
      srcLangLabel: "మూల భాష",
      createJobBtn: "నిజమైన Dubbing జాబ్",
      creatingJob: "సృష్టిస్తోంది…",
      jobCreated: "నిజమైన Sarvam జాబ్ వచ్చింది:",
    },
    cowork: {
      title: "Cowork · ఏజెంట్లు & SKILL.md",
      desc: "నిజమైన Sarvam Cowork ఏజెంట్లను చూసి, అప్‌లోడ్ చేయగల SKILL.md ను డౌన్‌లోడ్ చేసుకోండి.",
      skillTitle: "Village Health SKILL.md",
      skillDesc: "7 భాషల నియమాలు మరియు మందుల పేరు లేని భద్రతా నియమాలతో కూడిన SKILL.md.",
      downloadSkill: "SKILL.md డౌన్‌లోడ్",
      agentsTitle: "లైవ్ వర్క్‌స్పేస్ ఏజెంట్లు",
      loadAgents: "ఏజెంట్లు పొందు",
      loadingAgents: "తెస్తోంది…",
      emptyAgents: "ఏజెంట్లు కనపడలేదు.",
    },
    defaultBroadcastScript:
      "Village Health ప్రకటన: శుభ్రమైన కాచిన నీరు తాగండి, చేతులు సబ్బుతో కడుక్కోండి. మూడు లేదా అంతకంటే ఎక్కువ ఇళ్లలో జ్వరం లేదా విరేచనాలు ఉంటే ASHA కు తెలియజేయండి. ఛాతీ నొప్పి లేదా శ్వాస ఇబ్బందికి వెంటనే 108 కి కాల్ చేయండి.",
  },
  Hindi: {
    tabLabel: "Sarvam AI",
    tabShort: "Sarvam",
    heading: "Sarvam AI प्लेटफ़ॉर्म टूल",
    subtitle: "केवल असली लाइव API कॉल — कोई नकली स्कोर या नकली कार्य नहीं।",
    liveOnlyBadge: "लाइव API · असली",
    sections: {
      tokenFactory: "Token Factory",
      prism: "Prism",
      studio: "Content Studio",
      cowork: "Cowork",
    },
    tf: {
      title: "Token Factory · लाइव मॉडल",
      desc: "GET /v2/models से असली मॉडल सूची लोड करें और सुरक्षित सारांश तैयार करें।",
      loadCatalog: "मॉडल रीफ़्रेश",
      loading: "लोड हो रहा है…",
      catalogCount: "लाइव मॉडल लोड हुए",
      modelLabel: "मॉडल ID",
      promptLabel: "सारांश निर्देश",
      fillReports: "सक्रिय रिपोर्ट भरें",
      runBtn: "सुरक्षित सारांश बनाएं",
      running: "चल रहा है…",
      outputTitle: "Token Factory परिणाम",
      tokensLabel: "उपयोग टोकन",
    },
    prism: {
      title: "Prism · सिस्टम-1 निर्णय जांच",
      desc: "sarvam-prism से असली प्रायिकता स्कोर पाएं (कोई नकली डेटा नहीं)।",
      inputLabel: "रिपोर्ट या संदेश",
      placeholder: "उदाहरण: सूर्यापेट में एक ही पानी स्रोत से 6 लोगों को दस्त",
      runBtn: "Prism जांच करें",
      running: "जांच जारी…",
      emergencyRisk: "108 आपात जोखिम",
      triageRoute: "सुझाया गया स्तर",
      severityScale: "गंभीरता स्तर",
    },
    studio: {
      title: "Content Studio · वॉइसओवर व डबिंग",
      desc: "bulbul:v4-flash से WAV ऑडियो घोषणाएं और असली Dubbing जॉब बनाएं।",
      scriptLabel: "जागरूकता संदेश स्क्रिप्ट",
      speakerLabel: "v4 स्पीकर ID",
      paceLabel: "गति",
      generateBtn: "वॉइसओवर बनाएं",
      generating: "बन रहा है…",
      playBtn: "सुनें",
      downloadWav: "WAV डाउनलोड",
      dubbingTitle: "Dubbing API जॉब",
      dubbingDesc: "Sarvam से असली job_id और upload_url प्राप्त करें।",
      jobNameLabel: "जॉब नाम",
      srcLangLabel: "मूल भाषा",
      createJobBtn: "असली Dubbing जॉब बनाएं",
      creatingJob: "बना रहा है…",
      jobCreated: "असली Sarvam जॉब मिला:",
    },
    cowork: {
      title: "Cowork · एजेंट और SKILL.md",
      desc: "असली Sarvam Cowork एजेंट देखें और SKILL.md फ़ाइल डाउनलोड करें।",
      skillTitle: "Village Health SKILL.md",
      skillDesc: "7 भाषाओं और बिना दवा-नाम सुरक्षा नियमों के साथ तैयार SKILL.md।",
      downloadSkill: "SKILL.md डाउनलोड",
      agentsTitle: "लाइव वर्कस्पेस एजेंट",
      loadAgents: "एजेंट लाएं",
      loadingAgents: "ला रहा है…",
      emptyAgents: "कोई एजेंट नहीं मिला।",
    },
    defaultBroadcastScript:
      "Village Health सूचना: साफ उबला पानी पिएं और हाथ साबुन से धोएं। तीन या अधिक घरों में बुखार या दस्त हों तो ASHA को बताएं। सीने में दर्द या सांस की परेशानी में तुरंत 108 पर कॉल करें।",
  },
  Marathi: {
    tabLabel: "Sarvam AI",
    tabShort: "Sarvam",
    heading: "Sarvam AI साधने",
    subtitle: "फक्त खरे लाइव्ह API कॉल — बनावट स्कोअर किंवा खोटे काम नाही.",
    liveOnlyBadge: "लाइव्ह API · खरे",
    sections: {
      tokenFactory: "Token Factory",
      prism: "Prism",
      studio: "Content Studio",
      cowork: "Cowork",
    },
    tf: {
      title: "Token Factory · लाइव्ह मॉडेल्स",
      desc: "GET /v2/models मधून खरी मॉडेल यादी घ्या आणि सुरक्षित सारांश तयार करा.",
      loadCatalog: "मॉडेल्स रिफ्रेश",
      loading: "लोड होत आहे…",
      catalogCount: "लाइव्ह मॉडेल्स लोड झाले",
      modelLabel: "मॉडेल ID",
      promptLabel: "सारांश सूचना",
      fillReports: "सक्रिय नोंदी वापरा",
      runBtn: "सुरक्षित सारांश",
      running: "सुरू आहे…",
      outputTitle: "Token Factory उत्तर",
      tokensLabel: "वापरलेले टोकन",
    },
    prism: {
      title: "Prism · निर्णय पडताळणी",
      desc: "sarvam-prism द्वारे खरी संभाव्यता आकडेवारी मिळवा.",
      inputLabel: "नोंद किंवा संदेश",
      placeholder: "उदा: एकाच पाण्याच्या स्रोताजवळ 6 जणांना जुलाब",
      runBtn: "Prism तपासणी",
      running: "तपासत आहे…",
      emergencyRisk: "108 आणीबाणी धोका",
      triageRoute: "शिफारस केलेला स्तर",
      severityScale: "तीव्रता स्तर",
    },
    studio: {
      title: "Content Studio · व्हॉइसओव्हर व डबिंग",
      desc: "bulbul:v4-flash ने WAV घोषणा आणि खरे Dubbing जॉब तयार करा.",
      scriptLabel: "जागरूकता संदेश",
      speakerLabel: "v4 स्पीकर ID",
      paceLabel: "गती",
      generateBtn: "व्हॉइसओव्हर तयार करा",
      generating: "तयार होत आहे…",
      playBtn: "ऐका",
      downloadWav: "WAV डाउनलोड",
      dubbingTitle: "Dubbing API जॉब",
      dubbingDesc: "Sarvam कडून खरा job_id आणि upload_url मिळवा.",
      jobNameLabel: "जॉब नाव",
      srcLangLabel: "मूळ भाषा",
      createJobBtn: "खरा Dubbing जॉब",
      creatingJob: "तयार होत आहे…",
      jobCreated: "खरा Sarvam जॉब मिळाला:",
    },
    cowork: {
      title: "Cowork · एजंट आणि SKILL.md",
      desc: "खरे Sarvam Cowork एजंट पहा आणि SKILL.md डाउनलोड करा.",
      skillTitle: "Village Health SKILL.md",
      skillDesc: "7 भाषा आणि औषध-नाव नसलेल्या सुरक्षितता नियमांसह SKILL.md.",
      downloadSkill: "SKILL.md डाउनलोड",
      agentsTitle: "लाइव्ह वर्कस्पेस एजंट",
      loadAgents: "एजंट आणा",
      loadingAgents: "आणत आहे…",
      emptyAgents: "कोणतेही एजंट आढळले नाहीत.",
    },
    defaultBroadcastScript:
      "Village Health सूचना: स्वच्छ उकळलेले पाणी प्या आणि हात साबणाने धुवा. तीन किंवा अधिक घरांत ताप किंवा जुलाब असल्यास ASHA ला कळवा. छातीत दुखणे किंवा श्वास घेण्यास त्रास असल्यास त्वरित 108 ला कॉल करा.",
  },
  Tamil: {
    tabLabel: "Sarvam AI",
    tabShort: "Sarvam",
    heading: "Sarvam AI தள கருவிகள்",
    subtitle: "உண்மையான நேரடி API அழைப்புகள் மட்டுமே — போலி மதிப்பெண்கள் இல்லை.",
    liveOnlyBadge: "நேரடி API · உண்மை",
    sections: {
      tokenFactory: "Token Factory",
      prism: "Prism",
      studio: "Content Studio",
      cowork: "Cowork",
    },
    tf: {
      title: "Token Factory · நேரடி மாதிரிகள்",
      desc: "GET /v2/models மூலம் நேரடி மாதிரிகளைப் பெற்று பாதுகாப்பான சுருக்கத்தை உருவாக்கவும்.",
      loadCatalog: "மாதிரிகள் புதுப்பி",
      loading: "ஏற்றுகிறது…",
      catalogCount: "நேரடி மாதிரிகள் ஏற்றப்பட்டன",
      modelLabel: "மாதிரி ID",
      promptLabel: "சுருக்கக் கட்டளை",
      fillReports: "செயலில் உள்ள புகார்கள்",
      runBtn: "பாதுகாப்பான சுருக்கம்",
      running: "இயங்குகிறது…",
      outputTitle: "Token Factory முடிவு",
      tokensLabel: "பயன்படுத்திய டோக்கன்கள்",
    },
    prism: {
      title: "Prism · முடிவுப் பகுப்பாய்வு",
      desc: "sarvam-prism மூலம் உண்மையான நிகழ்தகவு மதிப்புகளைப் பெறுங்கள்.",
      inputLabel: "புகார் அல்லது செய்தி",
      placeholder: "உதா: ஒரே நீர் மூலத்தில் 6 பேருக்கு வயிற்றுப்போக்கு",
      runBtn: "Prism சோதனை",
      running: "மதிப்பிடுகிறது…",
      emergencyRisk: "108 அவசர அபாயம்",
      triageRoute: "பரிந்துரைத்த நிலை",
      severityScale: "தீவிர நிலை",
    },
    studio: {
      title: "Content Studio · குரல் பதிவு & டப்பிங்",
      desc: "bulbul:v4-flash மூலம் WAV அறிவிப்புகள் மற்றும் உண்மையான Dubbing பணிகளை உருவாக்கவும்.",
      scriptLabel: "விழிப்புணர்வு அறிவிப்பு உரை",
      speakerLabel: "v4 குரல் ID",
      paceLabel: "வேகம்",
      generateBtn: "குரல் உருவாக்கு",
      generating: "உருவாக்குகிறது…",
      playBtn: "கேளுங்கள்",
      downloadWav: "WAV பதிவிறக்கம்",
      dubbingTitle: "Dubbing API பணி",
      dubbingDesc: "Sarvam இலிருந்து உண்மையான job_id மற்றும் upload_url பெறுங்கள்.",
      jobNameLabel: "பணி பெயர்",
      srcLangLabel: "மூல மொழி",
      createJobBtn: "உண்மையான Dubbing பணி",
      creatingJob: "உருவாக்குகிறது…",
      jobCreated: "உண்மையான Sarvam பணி கிடைத்தது:",
    },
    cowork: {
      title: "Cowork · முகவர்கள் & SKILL.md",
      desc: "உண்மையான Sarvam Cowork முகவர்களைப் பார்த்து SKILL.md பதிவிறக்கவும்.",
      skillTitle: "Village Health SKILL.md",
      skillDesc: "7 மொழிகள் மற்றும் மருந்து-பெயர் இல்லாத பாதுகாப்பு விதிகளுடன் SKILL.md.",
      downloadSkill: "SKILL.md பதிவிறக்கம்",
      agentsTitle: "நேரடி முகவர்கள்",
      loadAgents: "முகவர்களைப் பெறு",
      loadingAgents: "பெறுகிறது…",
      emptyAgents: "முகவர்கள் எதுவும் இல்லை.",
    },
    defaultBroadcastScript:
      "Village Health அறிவிப்பு: சுத்தமான காய்ச்சிய நீரை குடியுங்கள், கைகளை சோப்பால் கழுவுங்கள். மூன்று அல்லது அதற்கு மேற்பட்ட வீடுகளில் காய்ச்சல் அல்லது வயிற்றுப்போக்கு இருந்தால் ASHA இடம் தெரிவிக்கவும். நெஞ்சு வலி அல்லது மூச்சுத் திணறலுக்கு உடனே 108 ஐ அழைக்கவும்.",
  },
  Kannada: {
    tabLabel: "Sarvam AI",
    tabShort: "Sarvam",
    heading: "Sarvam AI ವೇದಿಕೆ ಸಾಧನಗಳು",
    subtitle: "ನಿಜವಾದ ಲೈವ್ API ಕರೆಗಳು ಮಾತ್ರ — ನಕಲಿ ಸ್ಕೋರ್‌ಗಳಿಲ್ಲ.",
    liveOnlyBadge: "ಲೈವ್ API · ನೈಜ",
    sections: {
      tokenFactory: "Token Factory",
      prism: "Prism",
      studio: "Content Studio",
      cowork: "Cowork",
    },
    tf: {
      title: "Token Factory · ಲೈವ್ ಮಾಡೆಲ್‌ಗಳು",
      desc: "GET /v2/models ನಿಂದ ನೈಜ ಮಾಡೆಲ್‌ಗಳನ್ನು ಪಡೆದು ಸುರಕ್ಷಿತ ಸಾರಾಂಶ ರಚಿಸಿ.",
      loadCatalog: "ಮಾಡೆಲ್‌ಗಳ ನವೀಕರಣ",
      loading: "ಲೋಡ್ ಆಗುತ್ತಿದೆ…",
      catalogCount: "ಲೈವ್ ಮಾಡೆಲ್‌ಗಳು ಲೋಡ್ ಆಗಿವೆ",
      modelLabel: "ಮಾಡೆಲ್ ID",
      promptLabel: "ಸಾರಾಂಶ ಸೂಚನೆ",
      fillReports: "ಸಕ್ರಿಯ ವರದಿ ಬಳಸಿ",
      runBtn: "ಸುರಕ್ಷಿತ ಸಾರಾಂಶ",
      running: "ನಡೆಯುತ್ತಿದೆ…",
      outputTitle: "Token Factory ಫಲಿತಾಂಶ",
      tokensLabel: "ಬಳಸಿದ ಟೋಕನ್‌ಗಳು",
    },
    prism: {
      title: "Prism · ನಿರ್ಧಾರ ಪರಿಶೀಲನೆ",
      desc: "sarvam-prism ಮೂಲಕ ನೈಜ ಸಂಭವನೀಯತೆ ಸ್ಕೋರ್‌ಗಳನ್ನು ಪಡೆಯಿರಿ.",
      inputLabel: "ವರದಿ ಅಥವಾ ಸಂದೇಶ",
      placeholder: "ಉದಾ: ಒಂದೇ ನೀರಿನ ಮೂಲದ ಬಳಿ 6 ಜನರಿಗೆ ಭೇದಿ",
      runBtn: "Prism ಪರಿಶೀಲನೆ",
      running: "ಲೆಕ್ಕಿಸುತ್ತಿದೆ…",
      emergencyRisk: "108 ತುರ್ತು ಅಪಾಯ",
      triageRoute: "ಶಿಫಾರಸು ಮಟ್ಟ",
      severityScale: "ತೀವ್ರತೆ ಮಟ್ಟ",
    },
    studio: {
      title: "Content Studio · ಧ್ವನಿ & ಡಬ್ಬಿಂಗ್",
      desc: "bulbul:v4-flash ಬಳಸಿ WAV ಪ್ರಕಟಣೆಗಳು ಮತ್ತು ನೈಜ Dubbing ಕೆಲಸಗಳನ್ನು ರಚಿಸಿ.",
      scriptLabel: "ಜಾಗೃತಿ ಪ್ರಕಟಣೆ ಪಠ್ಯ",
      speakerLabel: "v4 ಧ್ವನಿ ID",
      paceLabel: "ವೇಗ",
      generateBtn: "ಧ್ವನಿ ರಚಿಸಿ",
      generating: "ರಚಿಸುತ್ತಿದೆ…",
      playBtn: "ಕೇಳಿ",
      downloadWav: "WAV ಡೌನ್‌ಲೋಡ್",
      dubbingTitle: "Dubbing API ಕೆಲಸ",
      dubbingDesc: "Sarvam ನಿಂದ ನೈಜ job_id ಮತ್ತು upload_url ಪಡೆಯಿರಿ.",
      jobNameLabel: "ಕೆಲಸದ ಹೆಸರು",
      srcLangLabel: "ಮೂಲ ಭಾಷೆ",
      createJobBtn: "ನೈಜ Dubbing ಕೆಲಸ",
      creatingJob: "ರಚಿಸುತ್ತಿದೆ…",
      jobCreated: "ನೈಜ Sarvam ಕೆಲಸ ಸಿಕ್ಕಿದೆ:",
    },
    cowork: {
      title: "Cowork · ಏಜೆಂಟ್‌ಗಳು & SKILL.md",
      desc: "ನೈಜ Sarvam Cowork ಏಜೆಂಟ್‌ಗಳನ್ನು ನೋಡಿ ಮತ್ತು SKILL.md ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.",
      skillTitle: "Village Health SKILL.md",
      skillDesc: "7 ಭಾಷೆಗಳು ಮತ್ತು ಔಷಧ ಹೆಸರಿಲ್ಲದ ಸುರಕ್ಷತಾ ನಿಯಮಗಳ SKILL.md.",
      downloadSkill: "SKILL.md ಡೌನ್‌ಲೋಡ್",
      agentsTitle: "ಲೈವ್ ಏಜೆಂಟ್‌ಗಳು",
      loadAgents: "ಏಜೆಂಟ್‌ಗಳನ್ನು ಪಡೆಯಿರಿ",
      loadingAgents: "ತರುತ್ತಿದೆ…",
      emptyAgents: "ಯಾವುದೇ ಏಜೆಂಟ್‌ಗಳು ಸಿಗಲಿಲ್ಲ.",
    },
    defaultBroadcastScript:
      "Village Health ಪ್ರಕಟಣೆ: ಶುದ್ಧ ಕುದಿಸಿದ ನೀರು ಕುಡಿಯಿರಿ, ಕೈಗಳನ್ನು ಸಾಬೂನಿನಿಂದ ತೊಳೆಯಿರಿ. ಮೂರು ಅಥವಾ ಹೆಚ್ಚು ಮನೆಗಳಲ್ಲಿ ಜ್ವರ ಅಥವಾ ಭೇದಿ ಇದ್ದರೆ ASHA ಗೆ ತಿಳಿಸಿ. ಎದೆ ನೋವು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆಗೆ ತಕ್ಷಣ 108 ಗೆ ಕರೆ ಮಾಡಿ.",
  },
  Malayalam: {
    tabLabel: "Sarvam AI",
    tabShort: "Sarvam",
    heading: "Sarvam AI പ്ലാറ്റ്‌ഫോം ഉപകരണങ്ങൾ",
    subtitle: "യഥാർത്ഥ ലൈവ് API കോളുകൾ മാത്രം — വ്യാജ സ്കോറുകളില്ല.",
    liveOnlyBadge: "ലൈവ് API · യഥാർത്ഥം",
    sections: {
      tokenFactory: "Token Factory",
      prism: "Prism",
      studio: "Content Studio",
      cowork: "Cowork",
    },
    tf: {
      title: "Token Factory · ലൈവ് മോഡലുകൾ",
      desc: "GET /v2/models-ൽ നിന്ന് യഥാർത്ഥ മോഡലുകൾ ലോഡ് ചെയ്ത് സുരക്ഷിത സംഗ്രഹം തയ്യാറാക്കുക.",
      loadCatalog: "മോഡലുകൾ പുതുക്കുക",
      loading: "ലോഡ് ചെയ്യുന്നു…",
      catalogCount: "ലൈവ് മോഡലുകൾ ലോഡ് ചെയ്തു",
      modelLabel: "മോഡൽ ID",
      promptLabel: "സംഗ്രഹ നിർദ്ദേശം",
      fillReports: "നിലവിലെ റിപ്പോർട്ടുകൾ",
      runBtn: "സുരക്ഷിത സംഗ്രഹം",
      running: "പ്രവർത്തിക്കുന്നു…",
      outputTitle: "Token Factory ഫലം",
      tokensLabel: "ഉപയോഗിച്ച ടോക്കണുകൾ",
    },
    prism: {
      title: "Prism · തീരുമാന പരിശോധന",
      desc: "sarvam-prism വഴി യഥാർത്ഥ സംഭാവ്യത മൂല്യങ്ങൾ നേടുക.",
      inputLabel: "റിപ്പോർട്ട് അല്ലെങ്കിൽ സന്ദേശം",
      placeholder: "ഉദാ: ഒരേ കുടിവെള്ള സ്രോതസ്സിൽ 6 പേർക്ക് വയറിളക്കം",
      runBtn: "Prism പരിശോധന",
      running: "കണക്കാക്കുന്നു…",
      emergencyRisk: "108 അടിയന്തര അപകടം",
      triageRoute: "നിർദ്ദേശിച്ച നില",
      severityScale: "തീവ്രത നില",
    },
    studio: {
      title: "Content Studio · വോയ്‌സ്‌ഓവർ & ഡബ്ബിംഗ്",
      desc: "bulbul:v4-flash ഉപയോഗിച്ച് WAV അറിയിപ്പുകളും യഥാർത്ഥ Dubbing ജോബുകളും സൃഷ്ടിക്കുക.",
      scriptLabel: "ബോധവൽക്കരണ അറിയിപ്പ്",
      speakerLabel: "v4 ശബ്ദ ID",
      paceLabel: "വേഗത",
      generateBtn: "വോയ്‌സ്‌ഓവർ ഉണ്ടാക്കുക",
      generating: "ഉണ്ടാക്കുന്നു…",
      playBtn: "കേൾക്കുക",
      downloadWav: "WAV ഡൗൺലോഡ്",
      dubbingTitle: "Dubbing API ജോബ്",
      dubbingDesc: "Sarvam-ൽ നിന്ന് യഥാർത്ഥ job_id ഉം upload_url ഉം നേടുക.",
      jobNameLabel: "ജോബ് പേര്",
      srcLangLabel: "മൂല ഭാഷ",
      createJobBtn: "യഥാർത്ഥ Dubbing ജോബ്",
      creatingJob: "സൃഷ്ടിക്കുന്നു…",
      jobCreated: "യഥാർത്ഥ Sarvam ജോബ് ലഭിച്ചു:",
    },
    cowork: {
      title: "Cowork · ഏജന്റുകൾ & SKILL.md",
      desc: "യഥാർത്ഥ Sarvam Cowork ഏജന്റുകൾ കണ്ട് SKILL.md ഡൗൺലോഡ് ചെയ്യുക.",
      skillTitle: "Village Health SKILL.md",
      skillDesc: "7 ഭാഷകളും മരുന്ന്-പേര് ഇല്ലാത്ത സുരക്ഷാ നിയമങ്ങളും അടങ്ങിയ SKILL.md.",
      downloadSkill: "SKILL.md ഡൗൺലോഡ്",
      agentsTitle: "ലൈവ് ഏജന്റുകൾ",
      loadAgents: "ഏജന്റുകൾ നേടുക",
      loadingAgents: "ശേഖരിക്കുന്നു…",
      emptyAgents: "ഏജന്റുകൾ ഒന്നും ലഭിച്ചില്ല.",
    },
    defaultBroadcastScript:
      "Village Health അറിയിപ്പ്: തിളപ്പിച്ചാറിയ ശുദ്ധജലം കുടിക്കുക, കൈകൾ സോപ്പിട്ട് കഴുകുക. മൂന്നോ അതിലധികമോ വീടുകളിൽ പനിയോ വയറിളക്കമോ ഉണ്ടെങ്കിൽ ASHA-യെ അറിയിക്കുക. നെഞ്ചുവേദനയോ ശ്വാസതടസ്സമോ ഉണ്ടെങ്കിൽ ഉടൻ 108-ൽ വിളിക്കുക.",
  },
};
