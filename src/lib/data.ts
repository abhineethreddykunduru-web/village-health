import type {
  ContextType,
  HealthReport,
  LanguageMeta,
  LanguageName,
  MapLane,
  ReporterType,
  Symptom,
  Village,
} from "./types";

export const LANGUAGE_CONFIG: Record<LanguageName, LanguageMeta> = {
  English: {
    name: "English",
    nativeLabel: "English",
    code: "en-IN",
    speak: "Tap and speak",
    listening: "Listening… tap again to stop",
    samples: [
      "Mahbubnagar, 3 people fever, 2 houses, since yesterday",
      "Suryapet, 5 people diarrhoea, 4 houses, same water source",
      "Old man has chest pain",
    ],
  },
  Telugu: {
    name: "Telugu",
    nativeLabel: "తెలుగు",
    code: "te-IN",
    speak: "నొక్కి మాట్లాడండి",
    listening: "వింటోంది… ఆపడానికి మళ్లీ నొక్కండి",
    samples: [
      "మహబూబ్‌నగర్‌లో 3 మందికి జ్వరం, 2 ఇళ్లు, నిన్నటి నుంచి",
      "సూర్యాపేటలో 5 మందికి విరేచనాలు, 4 ఇళ్లు, ఒకే నీటి వనరు",
      "వృద్ధుడికి ఛాతీ నొప్పి",
    ],
  },
  Hindi: {
    name: "Hindi",
    nativeLabel: "हिन्दी",
    code: "hi-IN",
    speak: "दबाकर बोलिए",
    listening: "सुन रहा है… रोकने के लिए फिर दबाएँ",
    samples: [
      "महबूबनगर में 3 लोगों को बुखार, 2 घर, कल से",
      "सूर्यापेट में 5 लोगों को दस्त, 4 घर, एक ही पानी का स्रोत",
      "बुजुर्ग को छाती में दर्द है",
    ],
  },
  Marathi: {
    name: "Marathi",
    nativeLabel: "मराठी",
    code: "mr-IN",
    speak: "दाबून बोला",
    listening: "ऐकत आहे… थांबवण्यासाठी पुन्हा दाबा",
    samples: [
      "महबूबनगरमध्ये 3 लोकांना ताप, 2 घरे, कालपासून",
      "सूर्यापेटमध्ये 5 लोकांना जुलाब, 4 घरे, एकच पाण्याचा स्रोत",
      "वृद्धाला छातीत दुखत आहे",
    ],
  },
};

export const VILLAGER_VOICE_COPY: Record<
  LanguageName,
  {
    spokenName: string;
    tapMicPrompt: string;
    savedPrompt: string;
    emergencyPrompt: string;
    call108: string;
    fever: string;
    diarrhoea: string;
    cough: string;
    firstAid: string;
    wellness: string;
    yes: string;
    retry: string;
    replay: string;
    speakTab: string;
    foodTab: string;
    aidTab: string;
    accentRing: string;
    accentBg: string;
  }
> = {
  Telugu: {
    spokenName: "తెలుగు",
    tapMicPrompt: "తెలుగు. మాట్లాడటానికి పెద్ద ఆకుపచ్చ బటన్ నొక్కండి.",
    savedPrompt: "మీ సమాచారం నమోదు అయింది. ఆశా కార్యకర్త చూస్తారు.",
    emergencyPrompt: "అత్యవసరం. కూర్చోండి. నడవకండి. వెంటనే 108 కు కాల్ చేయండి.",
    call108: "108",
    fever: "జ్వరం",
    diarrhoea: "విరేచనాలు",
    cough: "దగ్గు",
    firstAid: "ప్రథమ చికిత్స",
    wellness: "ఆహారం",
    yes: "అవును",
    retry: "మళ్లీ",
    replay: "వినండి",
    speakTab: "మాట్లాడు",
    foodTab: "ఆహారం",
    aidTab: "సాయం",
    accentRing: "border-emerald-400/60 hover:border-emerald-300",
    accentBg: "from-emerald-900/70 to-[#0a2334]",
  },
  Hindi: {
    spokenName: "हिन्दी",
    tapMicPrompt: "हिन्दी। बोलने के लिए बड़ा हरा बटन दबाइए।",
    savedPrompt: "आपकी सूचना दर्ज हो गई है। आशा दीदी देखेंगी।",
    emergencyPrompt: "आपातकाल। बैठ जाइए। चलिए मत। तुरंत 108 पर कॉल करें।",
    call108: "108",
    fever: "बुखार",
    diarrhoea: "दस्त",
    cough: "खांसी",
    firstAid: "मदद",
    wellness: "भोजन",
    yes: "हाँ",
    retry: "फिर से",
    replay: "सुनो",
    speakTab: "बोलें",
    foodTab: "भोजन",
    aidTab: "मदद",
    accentRing: "border-amber-400/60 hover:border-amber-300",
    accentBg: "from-amber-900/60 to-[#0a2334]",
  },
  Marathi: {
    spokenName: "मराठी",
    tapMicPrompt: "मराठी. बोलण्यासाठी मोठे हिरवे बटण दाबा.",
    savedPrompt: "तुमची माहिती नोंदवली आहे. आशा ताई पाहतील.",
    emergencyPrompt: "आणीबाणी. बसा. चालू नका. लगेच 108 वर कॉल करा.",
    call108: "108",
    fever: "ताप",
    diarrhoea: "जुलाब",
    cough: "खोकला",
    firstAid: "मदत",
    wellness: "अन्न",
    yes: "होय",
    retry: "पुन्हा",
    replay: "ऐका",
    speakTab: "बोला",
    foodTab: "अन्न",
    aidTab: "मदत",
    accentRing: "border-orange-400/60 hover:border-orange-300",
    accentBg: "from-orange-900/60 to-[#0a2334]",
  },
  English: {
    spokenName: "English",
    tapMicPrompt: "English. Tap the big green button and speak.",
    savedPrompt: "Your report is saved. The ASHA worker will check.",
    emergencyPrompt: "Emergency. Sit down. Do not walk. Call 108 now.",
    call108: "108",
    fever: "Fever",
    diarrhoea: "Stomach",
    cough: "Breath",
    firstAid: "Aid",
    wellness: "Food",
    yes: "Yes",
    retry: "Again",
    replay: "Listen",
    speakTab: "Speak",
    foodTab: "Food",
    aidTab: "Aid",
    accentRing: "border-sky-400/60 hover:border-sky-300",
    accentBg: "from-sky-900/65 to-[#0a2334]",
  },
};

export const LANGUAGE_LIST: LanguageName[] = [
  "Telugu",
  "Hindi",
  "Marathi",
  "English",
];

export const VILLAGES: Village[] = [
  { name: "Mahbubnagar", x: 245, y: 280, corridor: "NH-44 South" },
  { name: "Suryapet", x: 505, y: 222, corridor: "NH-65 East" },
  { name: "Nalgonda", x: 422, y: 256, corridor: "SH-2 Central" },
  { name: "Warangal", x: 495, y: 122, corridor: "NH-163 NE" },
  { name: "Karimnagar", x: 372, y: 74, corridor: "SH-1 North" },
  { name: "Vikarabad", x: 175, y: 196, corridor: "SH-4 West" },
  { name: "Sangareddy", x: 250, y: 132, corridor: "NH-65 West" },
  { name: "Khammam", x: 608, y: 252, corridor: "NH-365A East" },
];

export const MAP_HUB = { name: "PHC Hub", x: 332, y: 178 };

export const MAP_LANES: MapLane[] = [
  {
    id: "nh44-north",
    from: "Sangareddy",
    to: "PHC Hub",
    label: "NH-65",
    kind: "nh",
    path: "M 250 132 Q 286 154 332 178",
  },
  {
    id: "nh44-south",
    from: "PHC Hub",
    to: "Mahbubnagar",
    label: "NH-44",
    kind: "nh",
    path: "M 332 178 Q 292 228 245 280",
  },
  {
    id: "nh65-east",
    from: "PHC Hub",
    to: "Suryapet",
    label: "NH-65",
    kind: "nh",
    path: "M 332 178 Q 418 190 505 222",
  },
  {
    id: "nh365-khammam",
    from: "Suryapet",
    to: "Khammam",
    label: "NH-365A",
    kind: "nh",
    path: "M 505 222 Q 558 232 608 252",
  },
  {
    id: "nh163-warangal",
    from: "PHC Hub",
    to: "Warangal",
    label: "NH-163",
    kind: "nh",
    path: "M 332 178 Q 410 142 495 122",
  },
  {
    id: "sh1-karimnagar",
    from: "PHC Hub",
    to: "Karimnagar",
    label: "SH-1",
    kind: "sh",
    path: "M 332 178 Q 348 122 372 74",
  },
  {
    id: "sh4-vikarabad",
    from: "PHC Hub",
    to: "Vikarabad",
    label: "SH-4",
    kind: "sh",
    path: "M 332 178 Q 252 186 175 196",
  },
  {
    id: "sh2-nalgonda",
    from: "PHC Hub",
    to: "Nalgonda",
    label: "SH-2",
    kind: "sh",
    path: "M 332 178 Q 378 220 422 256",
  },
  {
    id: "feeder-kar-war",
    from: "Karimnagar",
    to: "Warangal",
    kind: "feeder",
    path: "M 372 74 Q 442 84 495 122",
  },
  {
    id: "feeder-nal-sur",
    from: "Nalgonda",
    to: "Suryapet",
    kind: "feeder",
    path: "M 422 256 Q 465 244 505 222",
  },
  {
    id: "feeder-war-sur",
    from: "Warangal",
    to: "Suryapet",
    kind: "feeder",
    path: "M 495 122 Q 512 170 505 222",
  },
  {
    id: "feeder-vik-mah",
    from: "Vikarabad",
    to: "Mahbubnagar",
    kind: "feeder",
    path: "M 175 196 Q 204 244 245 280",
  },
  {
    id: "feeder-san-vik",
    from: "Sangareddy",
    to: "Vikarabad",
    kind: "feeder",
    path: "M 250 132 Q 208 158 175 196",
  },
];

export const SAMPLE_REGISTER_OCR =
  "Sub-centre Daily Register (DEMO)\nVillage: Suryapet\nWard 3 · Same water source (handpump)\nCount: 6 people, Diarrhoea, 4 different houses\nSince: yesterday evening · Reported by ASHA worker";

export const SAMPLE_PHONE_CALL_SCRIPT = [
  { role: "agent", text: "Namaste! Village Health early-alert line. Tell me your village, symptom, how many people, and how many houses." },
  { role: "caller", text: "Namaste, this is Nalgonda. Five people have fever and cough in three different houses near the school. Many school children are absent." },
  { role: "agent", text: "Thank you. I heard Nalgonda, 5 people, Fever + cough, 3 houses, school children absent. Sending to ASHA verification queue. Call 108 for any chest pain or breathing trouble." },
] as const;

export const SAMPLE_PHONE_TRANSCRIPT =
  "Nalgonda, 5 people fever + cough, 3 houses, many school children absent";

export const SYMPTOMS: Symptom[] = [
  "Fever",
  "Diarrhoea",
  "Fever + cough",
  "Fever + rash",
  "Vomiting",
  "Chest pain",
  "Breathing trouble",
];

export const EMERGENCY_SYMPTOMS: Symptom[] = ["Chest pain", "Breathing trouble"];

export const REPORTERS: ReporterType[] = [
  "ASHA worker",
  "Villager",
  "School teacher",
  "Anganwadi worker",
];

export const CONTEXTS: ContextType[] = [
  "None",
  "Same water source",
  "Many school children absent",
  "Nearby villages also rising",
  "Festival / migration crowd",
];

export const INITIAL_REPORTS: HealthReport[] = [
  {
    id: "seed-mahbubnagar-1",
    village: "Mahbubnagar",
    symptom: "Fever",
    people: 3,
    houses: 2,
    reporter: "ASHA worker",
    context: "None",
    severity: false,
    tier: "Log",
    status: "Recorded",
    createdAt: "Seed demo report",
    whyFactors: ["3 people (+1)", "2 different houses (+1)"],
    whySummary:
      "LOG — 3 people, 2 different houses, 1 reporter type(s), Fever in Mahbubnagar, context: None.",
    whyGuidance: "Routine level. Record only — medical officer not disturbed.",
  },
  {
    id: "seed-karimnagar-1",
    village: "Karimnagar",
    symptom: "Fever",
    people: 3,
    houses: 3,
    reporter: "Villager",
    context: "None",
    severity: false,
    tier: "Watch",
    status: "Watching",
    createdAt: "Seed demo report",
    whyFactors: ["3 people (+1)", "3 different houses (+2)"],
    whySummary:
      "WATCH — 3 people, 3 different houses, 1 reporter type(s), Fever in Karimnagar, context: None.",
    whyGuidance: "Rising pattern. ASHA rechecks; no officer alarm yet.",
  },
];

export const WELLNESS_ITEMS = [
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
];

export const FIRST_AID_ITEMS = [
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
];
