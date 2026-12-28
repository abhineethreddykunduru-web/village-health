import type {
  ContextType,
  FollowUpOutcome,
  LanguageName,
  ReporterType,
  Symptom,
  Tier,
} from "./types";

export interface UiStrings {
  subtitle: string;
  demoBadge: string;
  demoBadgeShort: string;
  checkingVoice: string;
  sarvamLive: string;
  demoVoice: string;
  simVoice: string;
  tabs: {
    report: string;
    reportShort: string;
    map: string;
    mapShort: string;
    asha: string;
    ashaShort: string;
    emergency: string;
    wellness: string;
    wellnessShort: string;
    firstaid: string;
    firstaidShort: string;
  };
  kpi: {
    villages: string;
    people: string;
    houses: string;
    queue: string;
  };
  tiers: Record<Tier, { label: string; sub: string }>;
  symptoms: Record<Symptom, string>;
  reporters: Record<ReporterType, string>;
  contexts: Record<ContextType, string>;
  report: {
    modeVoice: string;
    modeVoiceShort: string;
    modeRegister: string;
    modeRegisterShort: string;
    modePhone: string;
    modePhoneShort: string;
    micSubLive: string;
    micSubDemo: string;
    sample: string;
    transcriptLabel: string;
    transcriptPlaceholder: string;
    brainTitle: string;
    followUpLabel: string;
    village: string;
    symptom: string;
    people: string;
    houses: string;
    reporter: string;
    context: string;
    dangerSign: string;
    understandBtn: string;
    readbackTitle: string;
    listen: string;
    speaking: string;
    yesSave: string;
    noEdit: string;
    safetyNote: string;
    signalLevel: string;
    whyFlagged: string;
    whyEmpty: string;
    explain105b: string;
    translate: string;
    demoFlowTitle: string;
    demoSteps: [string, string, string, string, string];
    reportsToday: string;
    resetDemo: string;
    peopleWord: string;
    housesWord: string;
  };
  map: {
    title: string;
    subtitle: string;
    privacyPill: string;
    selectedVillage: string;
    people: string;
    houses: string;
    reporters: string;
    topSymptom: string;
    status: string;
    connectedLanes: string;
    activeCorridor: string;
    noneYet: string;
  };
  asha: {
    title: string;
    active: string;
    description: string;
    queueEmpty: string;
    statusPrefix: string;
    verify: string;
    closeFalse: string;
    escalate: string;
    dictateNote: string;
    stopDictation: string;
    savingNote: string;
    dictatedNotes: string;
    followUp48h: string;
    outcomes: Record<FollowUpOutcome, string>;
  };
  emergency: {
    title: string;
    subtitle: string;
    call108: string;
    tellAmbulance: string;
    tellItems: [string, string, string];
    safeDesignNote: string;
    alertFamilyDemo: string;
    listen: string;
    speaking: string;
  };
  wellness: {
    title: string;
    subtitle: string;
    listen: string;
    speaking: string;
  };
  firstaid: {
    title: string;
    subtitle: string;
    listen: string;
    speaking: string;
  };
  register: {
    title: string;
    subtitle: string;
    liveOcr: string;
    demoOcr: string;
    uploadBtn: string;
    sampleBtn: string;
    extractedTitle: string;
  };
  phone: {
    title: string;
    tagline: string;
    demoBadge: string;
    steps: [string, string, string, string, string];
    introText: string;
    giveMissedCall: string;
    noNumberNote: string;
    missedBadge: string;
    ringingTitle: string;
    ringingSub: string;
    answerCall: string;
    cancel: string;
    keypadTitle: string;
    liveBadge: string;
    autoDetect: string;
    changeKey: string;
    languageLabel: string;
    speakReport: string;
    stopSpeaking: string;
    simulateDemo: string;
    queuedTitle: string;
    replyLang: string;
    openQueue: string;
    loadForm: string;
    newDemoCall: string;
    transcriptTitle: string;
    demoNotice: string;
    pressPrefix: string;
    listen: string;
  };
  footer: {
    line1: string;
    line2: string;
  };
}

export const UI_TEXT: Record<LanguageName, UiStrings> = {
  English: {
    subtitle: "Voice, register photo & phone alerts → verified early signal.",
    demoBadge: "SYNTHETIC DEMO DATA",
    demoBadgeShort: "DEMO DATA",
    checkingVoice: "Checking voice…",
    sarvamLive: "Sarvam Live",
    demoVoice: "Demo Voice Mode",
    simVoice: "Sim Voice",
    tabs: {
      report: "Report",
      reportShort: "Report",
      map: "Village Map",
      mapShort: "Map",
      asha: "ASHA Queue",
      ashaShort: "ASHA",
      emergency: "Emergency",
      wellness: "Wellness",
      wellnessShort: "Wellness",
      firstaid: "First Aid",
      firstaidShort: "First Aid",
    },
    kpi: {
      villages: "Active Villages",
      people: "People Reported",
      houses: "Different Houses",
      queue: "ASHA Queue",
    },
    tiers: {
      Log: { label: "LOG", sub: "record only" },
      Watch: { label: "WATCH", sub: "rising" },
      Verify: { label: "VERIFY", sub: "ASHA check" },
      Alert: { label: "ALERT", sub: "officer action" },
    },
    symptoms: {
      Fever: "Fever",
      Diarrhoea: "Diarrhoea",
      "Fever + cough": "Fever + cough",
      "Fever + rash": "Fever + rash",
      Vomiting: "Vomiting",
      "Chest pain": "Chest pain",
      "Breathing trouble": "Breathing trouble",
    },
    reporters: {
      "ASHA worker": "ASHA worker",
      Villager: "Villager",
      "School teacher": "School teacher",
      "Anganwadi worker": "Anganwadi worker",
    },
    contexts: {
      None: "None",
      "Same water source": "Same water source",
      "Many school children absent": "Many school children absent",
      "Nearby villages also rising": "Nearby villages also rising",
      "Festival / migration crowd": "Festival / migration crowd",
    },
    report: {
      modeVoice: "Voice Mic",
      modeVoiceShort: "Voice",
      modeRegister: "Register Photo",
      modeRegisterShort: "Register",
      modePhone: "Phone Agent",
      modePhoneShort: "Phone",
      micSubLive:
        "Live Sarvam pipeline: Saaras STT → Mayura Translate → Sarvam 105B Brain → Bulbul TTS.",
      micSubDemo:
        "Demo voice mode. Tap mic for a sample report, or type below.",
      sample: "Sample",
      transcriptLabel: "Voice transcript / type report",
      transcriptPlaceholder:
        "Example: Mahbubnagar, 5 people fever, 3 houses, since yesterday",
      brainTitle: "Sarvam 105B Brain",
      followUpLabel: "Follow-up check:",
      village: "Village",
      symptom: "Symptom",
      people: "People sick",
      houses: "Different houses",
      reporter: "Reporter",
      context: "Context",
      dangerSign:
        "Danger sign: blood in stool, fits, confusion, child not drinking, or death",
      understandBtn: "Understand report → read back",
      readbackTitle: "Read-back",
      listen: "Listen",
      speaking: "Speaking…",
      yesSave: "Yes, save",
      noEdit: "No, edit",
      safetyNote:
        "Safety: no diagnosis, no medicine name, no dose, no cure promise. Basic care only — water/ORS, rest, and PHC or 108 for danger signs.",
      signalLevel: "Signal level",
      whyFlagged: "Why flagged?",
      whyEmpty:
        "Submit a report. The reason will show here in plain words — count, houses, time, place, and severity. No black-box claim.",
      explain105b: "105B Explain",
      translate: "Translate",
      demoFlowTitle: "Demo flow",
      demoSteps: [
        "3 fever → Log, officer not disturbed.",
        "More houses report → Watch.",
        "Diarrhoea + same water source → Verify.",
        "ASHA verifies in queue → Alert.",
        "Chest pain → Emergency Mode.",
      ],
      reportsToday: "Reports today",
      resetDemo: "Reset demo",
      peopleWord: "people",
      housesWord: "houses",
    },
    map: {
      title: "Village corridor map",
      subtitle:
        "Highway & feeder lanes highlight shared movement and active watch/alert corridors.",
      privacyPill: "village level only · no names · no exact houses",
      selectedVillage: "Selected Village",
      people: "People",
      houses: "Houses",
      reporters: "Reporters",
      topSymptom: "Top symptom",
      status: "Status",
      connectedLanes: "Connected lanes",
      activeCorridor: "Active corridor",
      noneYet: "None yet",
    },
    asha: {
      title: "ASHA verification queue",
      active: "active",
      description:
        "AI detects signal fast. Human verifies truth. Dictate field notes, verify to alert officer, or log 48-hour follow-up.",
      queueEmpty:
        "Queue empty. New Watch, Verify, or Alert reports will appear here.",
      statusPrefix: "Status",
      verify: "Verify",
      closeFalse: "Close false",
      escalate: "Escalate",
      dictateNote: "Dictate note",
      stopDictation: "Stop dictation",
      savingNote: "Saving note…",
      dictatedNotes: "Dictated ASHA notes",
      followUp48h: "48h follow-up",
      outcomes: {
        better: "Better",
        same: "Same",
        worse: "Worse",
        hospital: "Hospital",
      },
    },
    emergency: {
      title: "Emergency Mode",
      subtitle:
        "Chest pain, breathing trouble, fits, confusion, or heavy bleeding?",
      call108: "CALL 108",
      tellAmbulance: "Tell the ambulance:",
      tellItems: [
        "Age and main problem",
        "Village name and nearest landmark",
        "Your phone number",
      ],
      safeDesignNote:
        "Websites cannot silently auto-call — one huge tap is the safe design.",
      alertFamilyDemo: "Alert family + ASHA (demo)",
      listen: "Listen",
      speaking: "Speaking…",
    },
    wellness: {
      title: "Daily Village Wellness",
      subtitle:
        "General food and lifestyle tips only. No cure promise, no medicine name, no dose.",
      listen: "Listen",
      speaking: "Speaking…",
    },
    firstaid: {
      title: "First Aid",
      subtitle:
        "Basic immediate steps only. No medicine name, no dose, no cure promise. For danger signs, go to the PHC or call 108 right away.",
      listen: "Listen",
      speaking: "Speaking…",
    },
    register: {
      title: "Document AI · Register Photo",
      subtitle:
        "Snap an ASHA / sub-centre register page or upload a PDF to pre-fill the alert.",
      liveOcr: "LIVE OCR",
      demoOcr: "DEMO OCR",
      uploadBtn: "Snap / Upload Register",
      sampleBtn: "Try Sample Register",
      extractedTitle: "Extracted register text",
    },
    phone: {
      title: "Missed Call Phone Agent",
      tagline: "No app, no internet, no reading.",
      demoBadge: "SIMULATED DEMO CALL",
      steps: [
        "Missed Call",
        "Callback Ringing",
        "Press 1–7",
        "Speak Report",
        "ASHA Queue",
      ],
      introText:
        "Tap once to simulate a villager giving a missed call to +91 1800-XXX-XXXX.",
      giveMissedCall: "Give Missed Call",
      noNumberNote: "No phone number required · Demo callback on this screen",
      missedBadge: "SIMULATED · MISSED CALL LOGGED",
      ringingTitle: "Callback Ringing…",
      ringingSub: "Village Health calling back (+91 1800-XXX-XXXX)",
      answerCall: "Answer Call",
      cancel: "Cancel",
      keypadTitle: "Choose language on keypad",
      liveBadge: "Live",
      autoDetect: "Auto-detect spoken language",
      changeKey: "Change key",
      languageLabel: "Language",
      speakReport: "Speak Report",
      stopSpeaking: "Stop Speaking",
      simulateDemo: "Simulate Demo Report",
      queuedTitle: "Sent to ASHA Queue",
      replyLang: "Reply language",
      openQueue: "Open ASHA Queue",
      loadForm: "Load into Form",
      newDemoCall: "New Demo Call",
      transcriptTitle: "Call transcript",
      demoNotice:
        "Simulated demo only — no real phone call is placed. Safety: no medicine name, no dose, no cure promise; chest pain / breathing trouble triggers 108.",
      pressPrefix: "Press",
      listen: "Listen",
    },
    footer: {
      line1: "Village Health · Synthetic demo data · Saaras · Mayura · 105B · Bulbul",
      line2:
        "Easy voice front door for ASHA and villagers, not a replacement for government IDSP or clinical care. No medicine names, no doses, no cure promises.",
    },
  },
  Telugu: {
    subtitle: "వాయిస్, రిజిస్టర్ ఫోటో & ఫోన్ అలర్ట్ → ధృవీకరించిన ముందస్తు సంకేతం.",
    demoBadge: "నమూనా డేటా",
    demoBadgeShort: "నమూనా",
    checkingVoice: "వాయిస్ తనిఖీ…",
    sarvamLive: "సరళ లైవ్",
    demoVoice: "డెమో వాయిస్",
    simVoice: "డెమో వాయిస్",
    tabs: {
      report: "నివేదిక",
      reportShort: "నివేదిక",
      map: "గ్రామ మ్యాప్",
      mapShort: "మ్యాప్",
      asha: "ASHA జాబితా",
      ashaShort: "ASHA",
      emergency: "అత్యవసరం",
      wellness: "ఆరోగ్యం",
      wellnessShort: "ఆరోగ్యం",
      firstaid: "ప్రథమ చికిత్స",
      firstaidShort: "చికిత్స",
    },
    kpi: {
      villages: "సక్రియ గ్రామాలు",
      people: "నమోదైన వ్యక్తులు",
      houses: "వేర్వేరు ఇళ్లు",
      queue: "ASHA జాబితా",
    },
    tiers: {
      Log: { label: "నమోదు", sub: "రికార్డు మాత్రమే" },
      Watch: { label: "గమనిక", sub: "పెరుగుతోంది" },
      Verify: { label: "తనిఖీ", sub: "ASHA తనిఖీ" },
      Alert: { label: "హెచ్చరిక", sub: "అధికారి చర్య" },
    },
    symptoms: {
      Fever: "జ్వరం",
      Diarrhoea: "విరేచనాలు",
      "Fever + cough": "జ్వరం + దగ్గు",
      "Fever + rash": "జ్వరం + దద్దుర్లు",
      Vomiting: "వాంతులు",
      "Chest pain": "ఛాతీ నొప్పి",
      "Breathing trouble": "శ్వాస ఇబ్బంది",
    },
    reporters: {
      "ASHA worker": "ASHA కార్యకర్త",
      Villager: "గ్రామస్తుడు",
      "School teacher": "పాఠశాల ఉపాధ్యాయుడు",
      "Anganwadi worker": "అంగన్‌వాడీ కార్యకర్త",
    },
    contexts: {
      None: "ఏదీ లేదు",
      "Same water source": "ఒకే నీటి వనరు",
      "Many school children absent": "చాలా మంది పిల్లలు గైర్హాజరు",
      "Nearby villages also rising": "సమీప గ్రామాలలోనూ పెరుగుదల",
      "Festival / migration crowd": "జాతర / వలస రద్దీ",
    },
    report: {
      modeVoice: "వాయిస్ మైక్",
      modeVoiceShort: "వాయిస్",
      modeRegister: "రిజిస్టర్ ఫోటో",
      modeRegisterShort: "ఫోటో",
      modePhone: "ఫోన్ ఏజెంట్",
      modePhoneShort: "ఫోన్",
      micSubLive: "మైక్ నొక్కి మీ భాషలో మాట్లాడండి. సమాధానం అదే భాషలో వినిపిస్తుంది.",
      micSubDemo: "డెమో మోడ్. నమూనా బటన్ నొక్కండి లేదా క్రింద టైప్ చేయండి.",
      sample: "నమూనా",
      transcriptLabel: "వాయిస్ పాఠ్యం / టైప్ నివేదిక",
      transcriptPlaceholder: "ఉదాహరణ: మహబూబ్‌నగర్, 5 మందికి జ్వరం, 3 ఇళ్లు, నిన్నటి నుంచి",
      brainTitle: "సమాధానం / విశ్లేషణ",
      followUpLabel: "ఐచ్ఛిక ప్రశ్న:",
      village: "గ్రామం",
      symptom: "లక్షణం",
      people: "అనారోగ్యంతో ఉన్నవారు",
      houses: "వేర్వేరు ఇళ్లు",
      reporter: "నివేదించినవారు",
      context: "సందర్భం",
      dangerSign: "ప్రమాద సంకేతం: మలంలో రక్తం, మూర్ఛ, గందరగోళం, బిడ్డ నీరు తాగకపోవడం లేదా మరణం",
      understandBtn: "నివేదిక అర్థం చేసుకో → మళ్లీ చదువు",
      readbackTitle: "మళ్లీ చదవడం",
      listen: "వినండి",
      speaking: "చెబుతోంది…",
      yesSave: "అవును, సేవ్ చేయి",
      noEdit: "కాదు, మార్చు",
      safetyNote: "భద్రత: రోగ నిర్ధారణ లేదు, మందు పేరు లేదు, మోతాదు లేదు, నయం హామీ లేదు. నీరు/ORS, విశ్రాంతి, ప్రమాద సంకేతాలకు PHC లేదా 108.",
      signalLevel: "సంకేత స్థాయి",
      whyFlagged: "ఎందుకు గుర్తించారు?",
      whyEmpty: "నివేదిక పంపండి. కారణం స్పష్టమైన మాటలలో ఇక్కడ కనిపిస్తుంది.",
      explain105b: "వివరణ",
      translate: "అనువదించు",
      demoFlowTitle: "డెమో దశలు",
      demoSteps: [
        "3 జ్వరం → నమోదు మాత్రమే.",
        "మరిన్ని ఇళ్లు → గమనిక.",
        "విరేచనాలు + ఒకే నీరు → తనిఖీ.",
        "ASHA ధృవీకరణ → హెచ్చరిక.",
        "ఛాతీ నొప్పి → అత్యవసర 108.",
      ],
      reportsToday: "నేటి నివేదికలు",
      resetDemo: "డెమో రీసెట్",
      peopleWord: "మంది",
      housesWord: "ఇళ్లు",
    },
    map: {
      title: "గ్రామ మార్గాల మ్యాప్",
      subtitle: "ప్రధాన మార్గాలు మరియు సక్రియ హెచ్చరిక ప్రాంతాలను చూపుతుంది.",
      privacyPill: "గ్రామ స్థాయి మాత్రమే · పేర్లు లేవు",
      selectedVillage: "ఎంచుకున్న గ్రామం",
      people: "వ్యక్తులు",
      houses: "ఇళ్లు",
      reporters: "నివేదకులు",
      topSymptom: "ప్రధాన లక్షణం",
      status: "స్థితి",
      connectedLanes: "కలిపిన మార్గాలు",
      activeCorridor: "సక్రియ మార్గం",
      noneYet: "ఇంకా లేదు",
    },
    asha: {
      title: "ASHA తనిఖీ జాబితా",
      active: "సక్రియం",
      description: "ముందస్తు సంకేతాన్ని త్వరగా గుర్తిస్తుంది. ASHA ధృవీకరించి అధికారికి పంపుతుంది.",
      queueEmpty: "జాబితా ఖాళీగా ఉంది.",
      statusPrefix: "స్థితి",
      verify: "ధృవీకరించు",
      closeFalse: "తప్పు అని మూసివేయి",
      escalate: "పై అధికారికి పంపు",
      dictateNote: "గమనిక మాట్లాడు",
      stopDictation: "ఆపండి",
      savingNote: "సేవ్ అవుతోంది…",
      dictatedNotes: "ASHA గమనికలు",
      followUp48h: "48 గం. తదుపరి తనిఖీ",
      outcomes: {
        better: "మెరుగు",
        same: "అలాగే ఉంది",
        worse: "క్షీణించింది",
        hospital: "ఆసుపత్రి",
      },
    },
    emergency: {
      title: "అత్యవసర స్థితి",
      subtitle: "ఛాతీ నొప్పి, శ్వాస ఇబ్బంది, మూర్ఛ, గందరగోళం లేదా తీవ్ర రక్తస్రావం?",
      call108: "108 కు కాల్ చేయండి",
      tellAmbulance: "అంబులెన్స్‌కు చెప్పండి:",
      tellItems: [
        "వయస్సు మరియు ప్రధాన సమస్య",
        "గ్రామం పేరు మరియు సమీప గుర్తు",
        "మీ ఫోన్ నంబర్",
      ],
      safeDesignNote: "వెబ్‌సైట్ దానంతట అదే కాల్ చేయదు — ఒక్క పెద్ద బటన్ నొక్కడం సురక్షితం.",
      alertFamilyDemo: "కుటుంబం + ASHA కు అలర్ట్ (డెమో)",
      listen: "వినండి",
      speaking: "చెబుతోంది…",
    },
    wellness: {
      title: "రోజువారీ గ్రామ ఆరోగ్యం",
      subtitle: "సాధారణ ఆహారం మరియు జీవనశైలి సూచనలు మాత్రమే. మందు పేరు, మోతాదు, నయం హామీ లేదు.",
      listen: "వినండి",
      speaking: "చెబుతోంది…",
    },
    firstaid: {
      title: "ప్రథమ చికిత్స",
      subtitle: "ప్రాథమిక తక్షణ చర్యలు మాత్రమే. మందు పేరు, మోతాదు లేదు. ప్రమాద సంకేతాలకు వెంటనే PHC లేదా 108.",
      listen: "వినండి",
      speaking: "చెబుతోంది…",
    },
    register: {
      title: "రిజిస్టర్ ఫోటో స్కాన్",
      subtitle: "ASHA రిజిస్టర్ పేజీ ఫోటో లేదా PDF అప్‌లోడ్ చేయండి.",
      liveOcr: "లైవ్ OCR",
      demoOcr: "డెమో OCR",
      uploadBtn: "ఫోటో / అప్‌లోడ్",
      sampleBtn: "నమూనా రిజిస్టర్",
      extractedTitle: "చదివిన రిజిస్టర్ పాఠ్యం",
    },
    phone: {
      title: "మిస్డ్ కాల్ ఫోన్ ఏజెంట్",
      tagline: "యాప్ లేదు, ఇంటర్నెట్ లేదు, చదవడం అవసరం లేదు.",
      demoBadge: "సిమ్యులేటెడ్ డెమో కాల్",
      steps: ["మిస్డ్ కాల్", "కాల్ బ్యాక్ రింగ్", "1–7 నొక్కండి", "మాట్లాడండి", "ASHA జాబితా"],
      introText: "+91 1800-XXX-XXXX కు ఉచిత మిస్డ్ కాల్ డెమో చూడటానికి ఒక్కసారి నొక్కండి.",
      giveMissedCall: "మిస్డ్ కాల్ ఇవ్వండి",
      noNumberNote: "ఫోన్ నంబర్ అవసరం లేదు · ఇక్కడే డెమో కాల్ బ్యాక్",
      missedBadge: "డెమో కాల్ · మిస్డ్ కాల్ నమోదైంది",
      ringingTitle: "కాల్ బ్యాక్ రింగ్ అవుతోంది…",
      ringingSub: "Village Health తిరిగి కాల్ చేస్తోంది (+91 1800-XXX-XXXX)",
      answerCall: "కాల్ ఎత్తండి",
      cancel: "రద్దు",
      keypadTitle: "కీప్యాడ్‌పై భాష ఎంచుకోండి",
      liveBadge: "లైవ్",
      autoDetect: "మాట్లాడిన భాష స్వయంగా గుర్తించు",
      changeKey: "భాష మార్చు",
      languageLabel: "భాష",
      speakReport: "నివేదిక మాట్లాడండి",
      stopSpeaking: "ఆపండి",
      simulateDemo: "డెమో నివేదిక పంపు",
      queuedTitle: "ASHA జాబితాకు చేరింది",
      replyLang: "సమాధాన భాష",
      openQueue: "ASHA జాబితా తెరువు",
      loadForm: "ఫారమ్‌లో పెట్టు",
      newDemoCall: "కొత్త డెమో కాల్",
      transcriptTitle: "కాల్ సంభాషణ",
      demoNotice: "ఇది డెమో కాల్ మాత్రమే. మందు పేరు, మోతాదు లేదు; ఛాతీ నొప్పికి 108.",
      pressPrefix: "నొక్కండి",
      listen: "వినండి",
    },
    footer: {
      line1: "Village Health · నమూనా డేటా",
      line2: "ASHA మరియు గ్రామస్తులకు సులభ వాయిస్ వేదిక. మందు పేర్లు, మోతాదులు, నయం హామీలు లేవు.",
    },
  },
  Hindi: {
    subtitle: "आवाज, रजिस्टर फोटो और फोन अलर्ट → सत्यापित शुरुआती संकेत।",
    demoBadge: "नमूना डेटा",
    demoBadgeShort: "नमूना",
    checkingVoice: "आवाज जांच…",
    sarvamLive: "लाइव आवाज",
    demoVoice: "डेमो आवाज",
    simVoice: "डेमो आवाज",
    tabs: {
      report: "रिपोर्ट",
      reportShort: "रिपोर्ट",
      map: "गांव का नक्शा",
      mapShort: "नक्शा",
      asha: "ASHA सूची",
      ashaShort: "ASHA",
      emergency: "आपातकाल",
      wellness: "सेहत",
      wellnessShort: "सेहत",
      firstaid: "प्राथमिक मदद",
      firstaidShort: "मदद",
    },
    kpi: {
      villages: "सक्रिय गांव",
      people: "रिपोर्ट किए गए लोग",
      houses: "अलग घर",
      queue: "ASHA सूची",
    },
    tiers: {
      Log: { label: "दर्ज", sub: "केवल रिकॉर्ड" },
      Watch: { label: "नजर", sub: "बढ़ रहा है" },
      Verify: { label: "जांच", sub: "ASHA जांच" },
      Alert: { label: "चेतावनी", sub: "अधिकारी कार्रवाई" },
    },
    symptoms: {
      Fever: "बुखार",
      Diarrhoea: "दस्त",
      "Fever + cough": "बुखार + खांसी",
      "Fever + rash": "बुखार + दाने",
      Vomiting: "उल्टी",
      "Chest pain": "छाती में दर्द",
      "Breathing trouble": "सांस में तकलीफ",
    },
    reporters: {
      "ASHA worker": "ASHA कार्यकर्ता",
      Villager: "ग्रामीण",
      "School teacher": "स्कूल शिक्षक",
      "Anganwadi worker": "आंगनवाड़ी कार्यकर्ता",
    },
    contexts: {
      None: "कोई नहीं",
      "Same water source": "एक ही पानी का स्रोत",
      "Many school children absent": "कई बच्चे स्कूल से अनुपस्थित",
      "Nearby villages also rising": "पास के गांवों में भी बढ़ोतरी",
      "Festival / migration crowd": "त्योहार / भीड़",
    },
    report: {
      modeVoice: "वॉइस माइक",
      modeVoiceShort: "माइक",
      modeRegister: "रजिस्टर फोटो",
      modeRegisterShort: "फोटो",
      modePhone: "फोन एजेंट",
      modePhoneShort: "फोन",
      micSubLive: "माइक दबाकर बोलें। जवाब उसी भाषा में बोलकर मिलेगा।",
      micSubDemo: "डेमो मोड। नमूना बटन दबाएं या नीचे लिखें।",
      sample: "नमूना",
      transcriptLabel: "आवाज का पाठ / रिपोर्ट लिखें",
      transcriptPlaceholder: "उदाहरण: महबूबनगर, 5 लोगों को बुखार, 3 घर, कल से",
      brainTitle: "जवाब / विश्लेषण",
      followUpLabel: "वैकल्पिक सवाल:",
      village: "गांव",
      symptom: "लक्षण",
      people: "बीमार लोग",
      houses: "अलग घर",
      reporter: "रिपोर्ट कर्ता",
      context: "स्थिति",
      dangerSign: "खतरे का संकेत: मल में खून, दौरे, भ्रम, बच्चा पानी न पिए या मृत्यु",
      understandBtn: "रिपोर्ट समझें → वापस सुनें",
      readbackTitle: "पुनः पुष्टि",
      listen: "सुनें",
      speaking: "बोल रहा है…",
      yesSave: "हाँ, सेव करें",
      noEdit: "नहीं, बदलें",
      safetyNote: "सुरक्षा: कोई निदान, दवा नाम, खुराक या इलाज का वादा नहीं। पानी/ORS, आराम और खतरे पर PHC या 108।",
      signalLevel: "संकेत स्तर",
      whyFlagged: "क्यों चिह्नित?",
      whyEmpty: "रिपोर्ट भेजें। कारण यहां साफ शब्दों में दिखेगा।",
      explain105b: "समझाएं",
      translate: "अनुवाद",
      demoFlowTitle: "डेमो क्रम",
      demoSteps: [
        "3 बुखार → केवल दर्ज।",
        "ज्यादा घर → नजर।",
        "दस्त + एक ही पानी → जांच।",
        "ASHA पुष्टि → चेतावनी।",
        "छाती दर्द → आपातकाल 108।",
      ],
      reportsToday: "आज की रिपोर्ट",
      resetDemo: "डेमो रीसेट",
      peopleWord: "लोग",
      housesWord: "घर",
    },
    map: {
      title: "गांव मार्ग नक्शा",
      subtitle: "प्रमुख रास्ते और सक्रिय चेतावनी क्षेत्र दिखाता है।",
      privacyPill: "केवल गांव स्तर · कोई नाम नहीं",
      selectedVillage: "चुना गया गांव",
      people: "लोग",
      houses: "घर",
      reporters: "रिपोर्ट कर्ता",
      topSymptom: "मुख्य लक्षण",
      status: "स्थिति",
      connectedLanes: "जुड़े रास्ते",
      activeCorridor: "सक्रिय मार्ग",
      noneYet: "अभी नहीं",
    },
    asha: {
      title: "ASHA जांच सूची",
      active: "सक्रिय",
      description: "संकेत जल्दी मिलता है। ASHA जांचकर अधिकारी को भेजती है।",
      queueEmpty: "सूची खाली है।",
      statusPrefix: "स्थिति",
      verify: "पुष्टि करें",
      closeFalse: "गलत बंद करें",
      escalate: "आगे भेजें",
      dictateNote: "नोट बोलें",
      stopDictation: "रोकें",
      savingNote: "सेव हो रहा…",
      dictatedNotes: "ASHA नोट्स",
      followUp48h: "48 घंटे बाद जांच",
      outcomes: {
        better: "बेहतर",
        same: "वैसा ही",
        worse: "बिगड़ा",
        hospital: "अस्पताल",
      },
    },
    emergency: {
      title: "आपातकाल मोड",
      subtitle: "छाती में दर्द, सांस की तकलीफ, दौरे, भ्रम या भारी खून बहना?",
      call108: "108 पर कॉल करें",
      tellAmbulance: "एम्बुलेंस को बताएं:",
      tellItems: [
        "उम्र और मुख्य समस्या",
        "गांव का नाम और पास का निशान",
        "आपका फोन नंबर",
      ],
      safeDesignNote: "वेबसाइट खुद कॉल नहीं कर सकती — एक बड़ा टैप सुरक्षित तरीका है।",
      alertFamilyDemo: "परिवार + ASHA अलर्ट (डेमो)",
      listen: "सुनें",
      speaking: "बोल रहा है…",
    },
    wellness: {
      title: "दैनिक ग्राम सेहत",
      subtitle: "केवल सामान्य भोजन और जीवनशैली सुझाव। कोई दवा नाम, खुराक या इलाज का वादा नहीं।",
      listen: "सुनें",
      speaking: "बोल रहा है…",
    },
    firstaid: {
      title: "प्राथमिक मदद",
      subtitle: "केवल तुरंत के बुनियादी कदम। कोई दवा नाम या खुराक नहीं। खतरे पर तुरंत PHC या 108।",
      listen: "सुनें",
      speaking: "बोल रहा है…",
    },
    register: {
      title: "रजिस्टर फोटो स्कैन",
      subtitle: "ASHA रजिस्टर के पन्ने की फोटो या PDF अपलोड करें।",
      liveOcr: "लाइव OCR",
      demoOcr: "डेमो OCR",
      uploadBtn: "फोटो / अपलोड",
      sampleBtn: "नमूना रजिस्टर",
      extractedTitle: "पढ़ा गया रजिस्टर पाठ",
    },
    phone: {
      title: "मिस्ड कॉल फोन एजेंट",
      tagline: "कोई ऐप नहीं, इंटरनेट नहीं, पढ़ना जरूरी नहीं।",
      demoBadge: "सिम्युलेटेड डेमो कॉल",
      steps: ["मिस्ड कॉल", "कॉल बैक घंटी", "1–7 दबाएं", "रिपोर्ट बोलें", "ASHA सूची"],
      introText: "+91 1800-XXX-XXXX पर मुफ्त मिस्ड कॉल डेमो के लिए एक बार टैप करें।",
      giveMissedCall: "मिस्ड कॉल दें",
      noNumberNote: "फोन नंबर की जरूरत नहीं · यहीं डेमो कॉल बैक",
      missedBadge: "डेमो कॉल · मिस्ड कॉल दर्ज",
      ringingTitle: "कॉल बैक घंटी बज रही है…",
      ringingSub: "Village Health वापस कॉल कर रहा है (+91 1800-XXX-XXXX)",
      answerCall: "कॉल उठाएं",
      cancel: "रद्द करें",
      keypadTitle: "कीपैड से भाषा चुनें",
      liveBadge: "लाइव",
      autoDetect: "बोली गई भाषा खुद पहचानें",
      changeKey: "भाषा बदलें",
      languageLabel: "भाषा",
      speakReport: "रिपोर्ट बोलें",
      stopSpeaking: "रोकें",
      simulateDemo: "डेमो रिपोर्ट भेजें",
      queuedTitle: "ASHA सूची में गया",
      replyLang: "जवाब भाषा",
      openQueue: "ASHA सूची खोलें",
      loadForm: "फॉर्म में डालें",
      newDemoCall: "नई डेमो कॉल",
      transcriptTitle: "कॉल बातचीत",
      demoNotice: "केवल डेमो कॉल। कोई दवा नाम या खुराक नहीं; छाती दर्द पर 108।",
      pressPrefix: "दबाएं",
      listen: "सुनें",
    },
    footer: {
      line1: "Village Health · नमूना डेटा",
      line2: "ASHA और ग्रामीणों के लिए सरल आवाज सेवा। कोई दवा नाम, खुराक या इलाज का वादा नहीं।",
    },
  },
  Marathi: {
    subtitle: "आवाज, रजिस्टर फोटो आणि फोन अलर्ट → पडताळलेला पूर्वसूचना संकेत.",
    demoBadge: "नमुना डेटा",
    demoBadgeShort: "नमुना",
    checkingVoice: "आवाज तपासणी…",
    sarvamLive: "लाइव्ह आवाज",
    demoVoice: "डेमो आवाज",
    simVoice: "डेमो आवाज",
    tabs: {
      report: "नोंद",
      reportShort: "नोंद",
      map: "गाव नकाशा",
      mapShort: "नकाशा",
      asha: "ASHA यादी",
      ashaShort: "ASHA",
      emergency: "आणीबाणी",
      wellness: "आरोग्य",
      wellnessShort: "आरोग्य",
      firstaid: "प्रथम उपचार",
      firstaidShort: "मदत",
    },
    kpi: {
      villages: "सक्रिय गावे",
      people: "नोंदवलेले लोक",
      houses: "वेगळी घरे",
      queue: "ASHA यादी",
    },
    tiers: {
      Log: { label: "नोंद", sub: "फक्त नोंद" },
      Watch: { label: "लक्ष", sub: "वाढत आहे" },
      Verify: { label: "तपासणी", sub: "ASHA तपासणी" },
      Alert: { label: "इशारा", sub: "अधिकारी कृती" },
    },
    symptoms: {
      Fever: "ताप",
      Diarrhoea: "जुलाब",
      "Fever + cough": "ताप + खोकला",
      "Fever + rash": "ताप + पुरळ",
      Vomiting: "उलट्या",
      "Chest pain": "छातीत दुखणे",
      "Breathing trouble": "श्वास घ्यायला त्रास",
    },
    reporters: {
      "ASHA worker": "ASHA कार्यकर्ती",
      Villager: "गावकरी",
      "School teacher": "शाळा शिक्षक",
      "Anganwadi worker": "अंगणवाडी कार्यकर्ती",
    },
    contexts: {
      None: "काही नाही",
      "Same water source": "एकच पाण्याचा स्रोत",
      "Many school children absent": "अनेक शाळेची मुले गैरहजर",
      "Nearby villages also rising": "जवळच्या गावांतही वाढ",
      "Festival / migration crowd": "यात्रा / गर्दी",
    },
    report: {
      modeVoice: "व्हॉइस माइक",
      modeVoiceShort: "माइक",
      modeRegister: "रजिस्टर फोटो",
      modeRegisterShort: "फोटो",
      modePhone: "फोन एजंट",
      modePhoneShort: "फोन",
      micSubLive: "माइक दाबून बोला. उत्तर त्याच भाषेत ऐकू येईल.",
      micSubDemo: "डेमो मोड. नमुना बटण दाबा किंवा खाली लिहा.",
      sample: "नमुना",
      transcriptLabel: "आवाजाचा मजकूर / नोंद लिहा",
      transcriptPlaceholder: "उदाहरण: महबूबनगर, 5 लोकांना ताप, 3 घरे, कालपासून",
      brainTitle: "उत्तर / विश्लेषण",
      followUpLabel: "ऐच्छिक प्रश्न:",
      village: "गाव",
      symptom: "लक्षण",
      people: "आजारी लोक",
      houses: "वेगळी घरे",
      reporter: "नोंदवणारे",
      context: "संदर्भ",
      dangerSign: "धोक्याचे चिन्ह: शौचातून रक्त, झटके, गोंधळ, मूल पाणी न पिणे किंवा मृत्यू",
      understandBtn: "नोंद समजून घ्या → पुन्हा ऐका",
      readbackTitle: "पुनःवाचन",
      listen: "ऐका",
      speaking: "बोलत आहे…",
      yesSave: "होय, जतन करा",
      noEdit: "नाही, बदला",
      safetyNote: "सुरक्षा: निदान नाही, औषधाचे नाव नाही, डोस नाही, बरे होण्याचे आश्वासन नाही. पाणी/ORS, विश्रांती व धोक्यासाठी PHC किंवा 108.",
      signalLevel: "संकेत पातळी",
      whyFlagged: "का चिन्हांकित केले?",
      whyEmpty: "नोंद पाठवा. कारण येथे सोप्या शब्दांत दिसेल.",
      explain105b: "स्पष्टीकरण",
      translate: "भाषांतर",
      demoFlowTitle: "डेमो क्रम",
      demoSteps: [
        "3 ताप → फक्त नोंद.",
        "अधिक घरे → लक्ष.",
        "जुलाब + एकच पाणी → तपासणी.",
        "ASHA पडताळणी → इशारा.",
        "छातीत दुखणे → आणीबाणी 108.",
      ],
      reportsToday: "आजच्या नोंदी",
      resetDemo: "डेमो रीसेट",
      peopleWord: "लोक",
      housesWord: "घरे",
    },
    map: {
      title: "गाव मार्ग नकाशा",
      subtitle: "प्रमुख रस्ते आणि सक्रिय इशारा क्षेत्र दाखवतो.",
      privacyPill: "फक्त गाव पातळी · नावे नाहीत",
      selectedVillage: "निवडलेले गाव",
      people: "लोक",
      houses: "घरे",
      reporters: "नोंदवणारे",
      topSymptom: "मुख्य लक्षण",
      status: "स्थिती",
      connectedLanes: "जोडलेले रस्ते",
      activeCorridor: "सक्रिय मार्ग",
      noneYet: "अजून नाही",
    },
    asha: {
      title: "ASHA तपासणी यादी",
      active: "सक्रिय",
      description: "संकेत लवकर मिळतो. ASHA पडताळणी करून अधिकाऱ्याला कळवते.",
      queueEmpty: "यादी रिकामी आहे.",
      statusPrefix: "स्थिती",
      verify: "पडताळा",
      closeFalse: "चुकीचे बंद करा",
      escalate: "पुढे पाठवा",
      dictateNote: "नोंद बोला",
      stopDictation: "थांबवा",
      savingNote: "जतन होत आहे…",
      dictatedNotes: "ASHA नोंदी",
      followUp48h: "48 तासांनी तपासणी",
      outcomes: {
        better: "बरे",
        same: "तसेच",
        worse: "खालावले",
        hospital: "रुग्णालय",
      },
    },
    emergency: {
      title: "आणीबाणी मोड",
      subtitle: "छातीत दुखणे, श्वास घेण्यास त्रास, झटके, गोंधळ किंवा जास्त रक्तस्त्राव?",
      call108: "108 वर कॉल करा",
      tellAmbulance: "रुग्णवाहिकेला सांगा:",
      tellItems: [
        "वय आणि मुख्य त्रास",
        "गावाचे नाव आणि जवळची खूण",
        "तुमचा फोन नंबर",
      ],
      safeDesignNote: "वेबसाइट स्वतः कॉल करू शकत नाही — एक मोठे बटण सुरक्षित आहे.",
      alertFamilyDemo: "कुटुंब + ASHA अलर्ट (डेमो)",
      listen: "ऐका",
      speaking: "बोलत आहे…",
    },
    wellness: {
      title: "दैनिक ग्राम आरोग्य",
      subtitle: "फक्त सामान्य अन्न आणि जीवनशैली सल्ले. औषधाचे नाव, डोस नाही.",
      listen: "ऐका",
      speaking: "बोलत आहे…",
    },
    firstaid: {
      title: "प्रथम उपचार",
      subtitle: "फक्त प्राथमिक तात्काळ उपाय. औषधाचे नाव किंवा डोस नाही. धोक्यासाठी लगेच PHC किंवा 108.",
      listen: "ऐका",
      speaking: "बोलत आहे…",
    },
    register: {
      title: "रजिस्टर फोटो स्कॅन",
      subtitle: "ASHA रजिस्टर पानाचा फोटो किंवा PDF अपलोड करा.",
      liveOcr: "लाइव्ह OCR",
      demoOcr: "डेमो OCR",
      uploadBtn: "फोटो / अपलोड",
      sampleBtn: "नमुना रजिस्टर",
      extractedTitle: "वाचलेला रजिस्टर मजकूर",
    },
    phone: {
      title: "मिस्ड कॉल फोन एजंट",
      tagline: "अॅप नाही, इंटरनेट नाही, वाचण्याची गरज नाही.",
      demoBadge: "सिम्युलेटेड डेमो कॉल",
      steps: ["मिस्ड कॉल", "कॉल बॅक रिंग", "1–7 दाबा", "माहिती बोला", "ASHA यादी"],
      introText: "+91 1800-XXX-XXXX वर मोफत मिस्ड कॉल डेमोसाठी एकदा दाबा.",
      giveMissedCall: "मिस्ड कॉल द्या",
      noNumberNote: "फोन नंबरची गरज नाही · येथेच डेमो कॉल बॅक",
      missedBadge: "डेमो कॉल · मिस्ड कॉल नोंदवला",
      ringingTitle: "कॉल बॅक वाजत आहे…",
      ringingSub: "Village Health परत कॉल करत आहे (+91 1800-XXX-XXXX)",
      answerCall: "कॉल उचला",
      cancel: "रद्द करा",
      keypadTitle: "कीपॅडवर भाषा निवडा",
      liveBadge: "लाइव्ह",
      autoDetect: "बोललेली भाषा आपोआप ओळखा",
      changeKey: "भाषा बदला",
      languageLabel: "भाषा",
      speakReport: "माहिती बोला",
      stopSpeaking: "थांबवा",
      simulateDemo: "डेमो नोंद पाठवा",
      queuedTitle: "ASHA यादीत पाठवले",
      replyLang: "उत्तर भाषा",
      openQueue: "ASHA यादी उघडा",
      loadForm: "फॉर्ममध्ये भरा",
      newDemoCall: "नवीन डेमो कॉल",
      transcriptTitle: "कॉल संभाषण",
      demoNotice: "फक्त डेमो कॉल. औषधाचे नाव किंवा डोस नाही; छातीत दुखण्यासाठी 108.",
      pressPrefix: "दाबा",
      listen: "ऐका",
    },
    footer: {
      line1: "Village Health · नमुना डेटा",
      line2: "ASHA आणि गावकऱ्यांसाठी सोपी आवाज सेवा. औषधांची नावे, डोस किंवा बरे होण्याचे आश्वासन नाही.",
    },
  },
  Tamil: {
    subtitle: "குரல், பதிவேடு புகைப்படம் & தொலைபேசி எச்சரிக்கை → உறுதிசெய்த ஆரம்ப சமிக்ஞை.",
    demoBadge: "மாதிரி தரவு",
    demoBadgeShort: "மாதிரி",
    checkingVoice: "குரல் சரிபார்ப்பு…",
    sarvamLive: "நேரடி குரல்",
    demoVoice: "மாதிரி குரல்",
    simVoice: "மாதிரி குரல்",
    tabs: {
      report: "புகார்",
      reportShort: "புகார்",
      map: "கிராம வரைபடம்",
      mapShort: "வரைபடம்",
      asha: "ASHA பட்டியல்",
      ashaShort: "ASHA",
      emergency: "அவசரம்",
      wellness: "நலன்",
      wellnessShort: "நலன்",
      firstaid: "முதலுதவி",
      firstaidShort: "உதவி",
    },
    kpi: {
      villages: "செயலில் உள்ள கிராமங்கள்",
      people: "பதிவான மக்கள்",
      houses: "வேறு வீடுகள்",
      queue: "ASHA பட்டியல்",
    },
    tiers: {
      Log: { label: "பதிவு", sub: "பதிவு மட்டும்" },
      Watch: { label: "கவனிப்பு", sub: "உயர்கிறது" },
      Verify: { label: "சரிபார்ப்பு", sub: "ASHA சரிபார்ப்பு" },
      Alert: { label: "எச்சரிக்கை", sub: "அதிகாரி நடவடிக்கை" },
    },
    symptoms: {
      Fever: "காய்ச்சல்",
      Diarrhoea: "வயிற்றுப்போக்கு",
      "Fever + cough": "காய்ச்சல் + இருமல்",
      "Fever + rash": "காய்ச்சல் + தடிப்பு",
      Vomiting: "வாந்தி",
      "Chest pain": "நெஞ்சு வலி",
      "Breathing trouble": "மூச்சுத்திணறல்",
    },
    reporters: {
      "ASHA worker": "ASHA பணியாளர்",
      Villager: "கிராமத்தவர்",
      "School teacher": "பள்ளி ஆசிரியர்",
      "Anganwadi worker": "அங்கன்வாடி பணியாளர்",
    },
    contexts: {
      None: "ஏதுமில்லை",
      "Same water source": "ஒரே நீர் மூலம்",
      "Many school children absent": "பல பள்ளி குழந்தைகள் வரவில்லை",
      "Nearby villages also rising": "அருகிலுள்ள கிராமங்களிலும் உயர்வு",
      "Festival / migration crowd": "திருவிழா / கூட்டம்",
    },
    report: {
      modeVoice: "குரல் மைக்",
      modeVoiceShort: "குரல்",
      modeRegister: "பதிவேடு புகைப்படம்",
      modeRegisterShort: "புகைப்படம்",
      modePhone: "போன் முகவர்",
      modePhoneShort: "போன்",
      micSubLive: "மைக்கை அழுத்திப் பேசுங்கள். பதில் அதே மொழியில் ஒலிக்கும்.",
      micSubDemo: "மாதிரி பயன்முறை. மாதிரி பொத்தானை அழுத்தவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
      sample: "மாதிரி",
      transcriptLabel: "குரல் உரை / புகார் எழுதவும்",
      transcriptPlaceholder: "எ.கா: Mahbubnagar, 5 பேருக்கு காய்ச்சல், 3 வீடுகள்",
      brainTitle: "பதில் / பகுப்பாய்வு",
      followUpLabel: "விருப்பக் கேள்வி:",
      village: "கிராமம்",
      symptom: "அறிகுறி",
      people: "பாதிக்கப்பட்டவர்கள்",
      houses: "வேறு வீடுகள்",
      reporter: "தெரிவித்தவர்",
      context: "சூழல்",
      dangerSign: "ஆபத்து அறிகுறி: மலத்தில் இரத்தம், வலிப்பு, குழப்பம், குழந்தை குடிக்காமை அல்லது மரணம்",
      understandBtn: "புகாரைப் புரிந்துகொள் → மீண்டும் கேள்",
      readbackTitle: "மீண்டும் படித்தல்",
      listen: "கேள்",
      speaking: "பேசுகிறது…",
      yesSave: "ஆம், சேமி",
      noEdit: "இல்லை, மாற்று",
      safetyNote: "பாதுகாப்பு: மருந்து பெயர், அளவு, குணமாகும் உறுதிமொழி இல்லை. தண்ணீர்/ORS, ஓய்வு மற்றும் ஆபத்துக்கு PHC அல்லது 108.",
      signalLevel: "சமிக்ஞை நிலை",
      whyFlagged: "ஏன் குறிக்கப்பட்டது?",
      whyEmpty: "புகாரை அனுப்புங்கள். காரணம் தெளிவாக இங்கே தோன்றும்.",
      explain105b: "விளக்கம்",
      translate: "மொழிபெயர்",
      demoFlowTitle: "மாதிரி படிநிலைகள்",
      demoSteps: [
        "3 காய்ச்சல் → பதிவு மட்டும்.",
        "அதிக வீடுகள் → கவனிப்பு.",
        "வயிற்றுப்போக்கு + ஒரே நீர் → சரிபார்ப்பு.",
        "ASHA உறுதி → எச்சரிக்கை.",
        "நெஞ்சு வலி → அவசரம் 108.",
      ],
      reportsToday: "இன்றைய புகார்கள்",
      resetDemo: "மாதிரி மீட்டமை",
      peopleWord: "பேர்",
      housesWord: "வீடுகள்",
    },
    map: {
      title: "கிராம வழித்தட வரைபடம்",
      subtitle: "முக்கிய சாலைகளையும் செயலில் உள்ள எச்சரிக்கை பாதைகளையும் காட்டுகிறது.",
      privacyPill: "கிராம அளவு மட்டும் · பெயர்கள் இல்லை",
      selectedVillage: "தேர்ந்த கிராமம்",
      people: "மக்கள்",
      houses: "வீடுகள்",
      reporters: "தகவல் அளித்தவர்",
      topSymptom: "முக்கிய அறிகுறி",
      status: "நிலை",
      connectedLanes: "இணைந்த பாதைகள்",
      activeCorridor: "செயலில் உள்ள பாதை",
      noneYet: "இன்னும் இல்லை",
    },
    asha: {
      title: "ASHA சரிபார்ப்பு பட்டியல்",
      active: "செயலில்",
      description: "சமிக்ஞையை விரைவில் கண்டறியும். ASHA சரிபார்த்து அதிகாரிக்கு அனுப்பும்.",
      queueEmpty: "பட்டியல் காலியாக உள்ளது.",
      statusPrefix: "நிலை",
      verify: "உறுதி செய்",
      closeFalse: "தவறென மூடு",
      escalate: "மேலே அனுப்பு",
      dictateNote: "குறிப்பு பேசு",
      stopDictation: "நிறுத்து",
      savingNote: "சேமிக்கிறது…",
      dictatedNotes: "ASHA குறிப்புகள்",
      followUp48h: "48 மணி நேர தொடர்ச்சி",
      outcomes: {
        better: "மேம்பாடு",
        same: "அதே நிலை",
        worse: "மோசம்",
        hospital: "மருத்துவமனை",
      },
    },
    emergency: {
      title: "அவசர நிலை",
      subtitle: "நெஞ்சு வலி, மூச்சுத்திணறல், வலிப்பு, குழப்பம் அல்லது அதிக இரத்தப்போக்கு?",
      call108: "108 அழைக்கவும்",
      tellAmbulance: "ஆம்புலன்ஸிடம் சொல்லவும்:",
      tellItems: [
        "வயது மற்றும் முக்கிய பிரச்சனை",
        "கிராமம் மற்றும் அருகிலுள்ள அடையாளம்",
        "உங்கள் தொலைபேசி எண்",
      ],
      safeDesignNote: "இணையதளம் தானாக அழைக்காது — ஒரு பெரிய தட்டல் பாதுகாப்பானது.",
      alertFamilyDemo: "குடும்பம் + ASHA எச்சரிக்கை (மாதிரி)",
      listen: "கேள்",
      speaking: "பேசுகிறது…",
    },
    wellness: {
      title: "தினசரி கிராம நலன்",
      subtitle: "பொது உணவு மற்றும் வாழ்க்கை முறை குறிப்புகள் மட்டுமே. மருந்து பெயர், அளவு இல்லை.",
      listen: "கேள்",
      speaking: "பேசுகிறது…",
    },
    firstaid: {
      title: "முதலுதவி",
      subtitle: "அடிப்படை உடனடி படிகள் மட்டுமே. மருந்து பெயர், அளவு இல்லை. ஆபத்திற்கு உடனே PHC அல்லது 108.",
      listen: "கேள்",
      speaking: "பேசுகிறது…",
    },
    register: {
      title: "பதிவேடு புகைப்பட ஸ்கேன்",
      subtitle: "ASHA பதிவேட்டுப் பக்கப் புகைப்படம் அல்லது PDF பதிவேற்றவும்.",
      liveOcr: "நேரடி OCR",
      demoOcr: "மாதிரி OCR",
      uploadBtn: "புகைப்படம் / பதிவேற்று",
      sampleBtn: "மாதிரி பதிவேடு",
      extractedTitle: "படிக்கப்பட்ட பதிவேட்டு உரை",
    },
    phone: {
      title: "மிஸ்டு கால் போன் முகவர்",
      tagline: "செயலி இல்லை, இணையம் இல்லை, படிக்கத் தேவையில்லை.",
      demoBadge: "மாதிரி சிமுலேட் அழைப்பு",
      steps: ["மிஸ்டு கால்", "திரும்ப அழைப்பு", "1–7 அழுத்து", "புகார் பேசு", "ASHA பட்டியல்"],
      introText: "+91 1800-XXX-XXXX-க்கு இலவச மிஸ்டு கால் மாதிரிக்காக ஒருமுறை தட்டவும்.",
      giveMissedCall: "மிஸ்டு கால் கொடு",
      noNumberNote: "தொலைபேசி எண் தேவையில்லை · இங்கே மாதிரி அழைப்பு",
      missedBadge: "மாதிரி அழைப்பு · மிஸ்டு கால் பதிவானது",
      ringingTitle: "திரும்ப அழைப்பு ஒலிக்கிறது…",
      ringingSub: "Village Health அழைக்கிறது (+91 1800-XXX-XXXX)",
      answerCall: "அழைப்பை எடு",
      cancel: "ரத்து",
      keypadTitle: "விசைப்பலகையில் மொழியைத் தேர்க",
      liveBadge: "நேரடி",
      autoDetect: "பேசிய மொழியைத் தானாகக் கண்டறி",
      changeKey: "மொழி மாற்று",
      languageLabel: "மொழி",
      speakReport: "புகார் பேசு",
      stopSpeaking: "நிறுத்து",
      simulateDemo: "மாதிரி புகார் அனுப்பு",
      queuedTitle: "ASHA பட்டியலுக்குச் சென்றது",
      replyLang: "பதில் மொழி",
      openQueue: "ASHA பட்டியல் திற",
      loadForm: "படிவத்தில் இடு",
      newDemoCall: "புதிய மாதிரி அழைப்பு",
      transcriptTitle: "அழைப்பு உரையாடல்",
      demoNotice: "மாதிரி அழைப்பு மட்டும். மருந்து பெயர்/அளவு இல்லை; நெஞ்சு வலிக்கு 108.",
      pressPrefix: "அழுத்து",
      listen: "கேள்",
    },
    footer: {
      line1: "Village Health · மாதிரி தரவு",
      line2: "ASHA மற்றும் கிராம மக்களுக்கான எளிய குரல் சேவை. மருந்து பெயர்கள், அளவுகள் இல்லை.",
    },
  },
  Kannada: {
    subtitle: "ಧ್ವನಿ, ರಿಜಿಸ್ಟರ್ ಫೋಟೋ ಮತ್ತು ಫೋನ್ ಎಚ್ಚರಿಕೆ → ದೃಢೀಕರಿಸಿದ ಆರಂಭಿಕ ಸಂಕೇತ.",
    demoBadge: "ಮಾದರಿ ಡೇಟಾ",
    demoBadgeShort: "ಮಾದರಿ",
    checkingVoice: "ಧ್ವನಿ ಪರಿಶೀಲನೆ…",
    sarvamLive: "ಲೈವ್ ಧ್ವನಿ",
    demoVoice: "ಡೆಮೊ ಧ್ವನಿ",
    simVoice: "ಡೆಮೊ ಧ್ವನಿ",
    tabs: {
      report: "ವರದಿ",
      reportShort: "ವರದಿ",
      map: "ಗ್ರಾಮ ನಕ್ಷೆ",
      mapShort: "ನಕ್ಷೆ",
      asha: "ASHA ಪಟ್ಟಿ",
      ashaShort: "ASHA",
      emergency: "ತುರ್ತು",
      wellness: "ಆರೋಗ್ಯ",
      wellnessShort: "ಆರೋಗ್ಯ",
      firstaid: "ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ",
      firstaidShort: "ಚಿಕಿತ್ಸೆ",
    },
    kpi: {
      villages: "ಸಕ್ರಿಯ ಗ್ರಾಮಗಳು",
      people: "ವರದಿಯಾದ ಜನರು",
      houses: "ಬೇರೆ ಮನೆಗಳು",
      queue: "ASHA ಪಟ್ಟಿ",
    },
    tiers: {
      Log: { label: "ದಾಖಲೆ", sub: "ದಾಖಲೆ ಮಾತ್ರ" },
      Watch: { label: "ಗಮನ", sub: "ಏರುತ್ತಿದೆ" },
      Verify: { label: "ಪರಿಶೀಲನೆ", sub: "ASHA ತಪಾಸಣೆ" },
      Alert: { label: "ಎಚ್ಚರಿಕೆ", sub: "ಅಧಿಕಾರಿ ಕ್ರಮ" },
    },
    symptoms: {
      Fever: "ಜ್ವರ",
      Diarrhoea: "ಭೇದಿ",
      "Fever + cough": "ಜ್ವರ + ಕೆಮ್ಮು",
      "Fever + rash": "ಜ್ವರ + ದದ್ದು",
      Vomiting: "ವಾಂತಿ",
      "Chest pain": "ಎದೆ ನೋವು",
      "Breathing trouble": "ಉಸಿರಾಟದ ತೊಂದರೆ",
    },
    reporters: {
      "ASHA worker": "ASHA ಕಾರ್ಯಕರ್ತೆ",
      Villager: "ಗ್ರಾಮಸ್ಥರು",
      "School teacher": "ಶಾಲಾ ಶಿಕ್ಷಕರು",
      "Anganwadi worker": "ಅಂಗನವಾಡಿ ಕಾರ್ಯಕರ್ತೆ",
    },
    contexts: {
      None: "ಯಾವುದೂ ಇಲ್ಲ",
      "Same water source": "ಒಂದೇ ನೀರಿನ ಮೂಲ",
      "Many school children absent": "ಹಲವು ಮಕ್ಕಳು ಗೈರುಹಾಜರು",
      "Nearby villages also rising": "ಹತ್ತಿರದ ಗ್ರಾಮಗಳಲ್ಲೂ ಏರಿಕೆ",
      "Festival / migration crowd": "ಜಾತ್ರೆ / ಜನಸಂದಣಿ",
    },
    report: {
      modeVoice: "ಧ್ವನಿ ಮೈಕ್",
      modeVoiceShort: "ಧ್ವನಿ",
      modeRegister: "ರಿಜಿಸ್ಟರ್ ಫೋಟೋ",
      modeRegisterShort: "ಫೋಟೋ",
      modePhone: "ಫೋನ್ ಏಜೆಂಟ್",
      modePhoneShort: "ಫೋನ್",
      micSubLive: "ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ. ಉತ್ತರ ಅದೇ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿಸುತ್ತದೆ.",
      micSubDemo: "ಡೆಮೊ ಮೋಡ್. ಮಾದರಿ ಬಟನ್ ಒತ್ತಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
      sample: "ಮಾದರಿ",
      transcriptLabel: "ಧ್ವನಿ ಪಠ್ಯ / ವರದಿ ಟೈಪ್ ಮಾಡಿ",
      transcriptPlaceholder: "ಉದಾಹರಣೆ: Mahbubnagar, 5 ಜನರಿಗೆ ಜ್ವರ, 3 ಮನೆಗಳು",
      brainTitle: "ಉತ್ತರ / ವಿಶ್ಲೇಷಣೆ",
      followUpLabel: "ಐಚ್ಛಿಕ ಪ್ರಶ್ನೆ:",
      village: "ಗ್ರಾಮ",
      symptom: "ಲಕ್ಷಣ",
      people: "ಅನಾರೋಗ್ಯ ಪೀಡಿತರು",
      houses: "ಬೇರೆ ಮನೆಗಳು",
      reporter: "ವರದಿಗಾರರು",
      context: "ಸಂದರ್ಭ",
      dangerSign: "ಅಪಾಯದ ಚಿಹ್ನೆ: ಮಲದಲ್ಲಿ ರಕ್ತ, ಸೆಳೆತ, ಗೊಂದಲ, ಮಗು ನೀರು ಕುಡಿಯದಿರುವುದು ಅಥವಾ ಸಾವು",
      understandBtn: "ವರದಿ ಅರ್ಥಮಾಡಿಕೋ → ಮತ್ತೆ ಓದು",
      readbackTitle: "ಮರು ಓದು",
      listen: "ಕೇಳಿ",
      speaking: "ಹೇಳುತ್ತಿದೆ…",
      yesSave: "ಹೌದು, ಉಳಿಸು",
      noEdit: "ಬೇಡ, ಬದಲಿಸು",
      safetyNote: "ಸುರಕ್ಷತೆ: ಔಷಧಿ ಹೆಸರು, ಪ್ರಮಾಣ, ಗುಣವಾಗುವ ಭರವಸೆ ಇಲ್ಲ. ನೀರು/ORS, ವಿಶ್ರಾಂತಿ ಮತ್ತು ಅಪಾಯಕ್ಕೆ PHC ಅಥವಾ 108.",
      signalLevel: "ಸಂಕೇತ ಮಟ್ಟ",
      whyFlagged: "ಏಕೆ ಗುರುತಿಸಲಾಗಿದೆ?",
      whyEmpty: "ವರದಿ ಕಳುಹಿಸಿ. ಕಾರಣ ಇಲ್ಲಿ ಸರಳ ಪದಗಳಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.",
      explain105b: "ವಿವರಣೆ",
      translate: "ಅನುವಾದ",
      demoFlowTitle: "ಡೆಮೊ ಹಂತಗಳು",
      demoSteps: [
        "3 ಜ್ವರ → ದಾಖಲೆ ಮಾತ್ರ.",
        "ಹೆಚ್ಚು ಮನೆಗಳು → ಗಮನ.",
        "ಭೇದಿ + ಒಂದೇ ನೀರು → ಪರಿಶೀಲನೆ.",
        "ASHA ದೃಢೀಕರಣ → ಎಚ್ಚರಿಕೆ.",
        "ಎದೆ ನೋವು → ತುರ್ತು 108.",
      ],
      reportsToday: "ಇಂದಿನ ವರದಿಗಳು",
      resetDemo: "ಡೆಮೊ ಮರುಹೊಂದಿಸು",
      peopleWord: "ಜನರು",
      housesWord: "ಮನೆಗಳು",
    },
    map: {
      title: "ಗ್ರಾಮ ಮಾರ್ಗ ನಕ್ಷೆ",
      subtitle: "ಪ್ರಮುಖ ರಸ್ತೆಗಳು ಮತ್ತು ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆ ಪ್ರದೇಶಗಳನ್ನು ತೋರಿಸುತ್ತದೆ.",
      privacyPill: "ಗ್ರಾಮ ಮಟ್ಟ ಮಾತ್ರ · ಹೆಸರುಗಳಿಲ್ಲ",
      selectedVillage: "ಆಯ್ದ ಗ್ರಾಮ",
      people: "ಜನರು",
      houses: "ಮನೆಗಳು",
      reporters: "ವರದಿಗಾರರು",
      topSymptom: "ಮುಖ್ಯ ಲಕ್ಷಣ",
      status: "ಸ್ಥಿತಿ",
      connectedLanes: "ಸಂಪರ್ಕ ರಸ್ತೆಗಳು",
      activeCorridor: "ಸಕ್ರಿಯ ಮಾರ್ಗ",
      noneYet: "ಇನ್ನೂ ಇಲ್ಲ",
    },
    asha: {
      title: "ASHA ಪರಿಶೀಲನಾ ಪಟ್ಟಿ",
      active: "ಸಕ್ರಿಯ",
      description: "ಸಂಕೇತ ಬೇಗ ಸಿಗುತ್ತದೆ. ASHA ಪರಿಶೀಲಿಸಿ ಅಧಿಕಾರಿಗೆ ಕಳುಹಿಸುತ್ತದೆ.",
      queueEmpty: "ಪಟ್ಟಿ ಖಾಲಿಯಾಗಿದೆ.",
      statusPrefix: "ಸ್ಥಿತಿ",
      verify: "ದೃಢೀಕರಿಸು",
      closeFalse: "ತಪ್ಪೆಂದು ಮುಚ್ಚು",
      escalate: "ಮೇಲಧಿಕಾರಿಗೆ ಕಳುಹಿಸು",
      dictateNote: "ಟಿಪ್ಪಣಿ ಮಾತನಾಡು",
      stopDictation: "ನಿಲ್ಲಿಸು",
      savingNote: "ಉಳಿಸುತ್ತಿದೆ…",
      dictatedNotes: "ASHA ಟಿಪ್ಪಣಿಗಳು",
      followUp48h: "48 ಗಂಟೆಗಳ ಮರುತಪಾಸಣೆ",
      outcomes: {
        better: "ಉತ್ತಮ",
        same: "ಅದೇ ಸ್ಥಿತಿ",
        worse: "ಹದಗೆಟ್ಟಿದೆ",
        hospital: "ಆಸ್ಪತ್ರೆ",
      },
    },
    emergency: {
      title: "ತುರ್ತು ಸ್ಥಿತಿ",
      subtitle: "ಎದೆ ನೋವು, ಉಸಿರಾಟದ ತೊಂದರೆ, ಸೆಳೆತ, ಗೊಂದಲ ಅಥವಾ ಭಾರೀ ರಕ್ತಸ್ರಾವ?",
      call108: "108 ಗೆ ಕರೆ ಮಾಡಿ",
      tellAmbulance: "ಆಂಬ್ಯುಲೆನ್ಸ್‌ಗೆ ತಿಳಿಸಿ:",
      tellItems: [
        "ವಯಸ್ಸು ಮತ್ತು ಮುಖ್ಯ ಸಮಸ್ಯೆ",
        "ಗ್ರಾಮದ ಹೆಸರು ಮತ್ತು ಹತ್ತಿರದ ಗುರುತು",
        "ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆ",
      ],
      safeDesignNote: "ವೆಬ್‌ಸೈಟ್ ತಾನಾಗಿ ಕರೆ ಮಾಡದು — ಒಂದು ದೊಡ್ಡ ಟ್ಯಾಪ್ ಸುರಕ್ಷಿತವಾಗಿದೆ.",
      alertFamilyDemo: "ಕುಟುಂಬ + ASHA ಎಚ್ಚರಿಕೆ (ಡೆಮೊ)",
      listen: "ಕೇಳಿ",
      speaking: "ಹೇಳುತ್ತಿದೆ…",
    },
    wellness: {
      title: "ದೈನಂದಿನ ಗ್ರಾಮ ಆರೋಗ್ಯ",
      subtitle: "ಸಾಮಾನ್ಯ ಆಹಾರ ಮತ್ತು ಜೀವನಶೈಲಿ ಸಲಹೆ ಮಾತ್ರ. ಔಷಧಿ ಹೆಸರು, ಪ್ರಮಾಣ ಇಲ್ಲ.",
      listen: "ಕೇಳಿ",
      speaking: "ಹೇಳುತ್ತಿದೆ…",
    },
    firstaid: {
      title: "ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ",
      subtitle: "ಮೂಲಭೂತ ತಕ್ಷಣದ ಕ್ರಮಗಳು ಮಾತ್ರ. ಔಷಧಿ ಹೆಸರು, ಪ್ರಮಾಣ ಇಲ್ಲ. ಅಪಾಯಕ್ಕೆ ತಕ್ಷಣ PHC ಅಥವಾ 108.",
      listen: "ಕೇಳಿ",
      speaking: "ಹೇಳುತ್ತಿದೆ…",
    },
    register: {
      title: "ರಿಜಿಸ್ಟರ್ ಫೋಟೋ ಸ್ಕ್ಯಾನ್",
      subtitle: "ASHA ರಿಜಿಸ್ಟರ್ ಪುಟದ ಫೋಟೋ ಅಥವಾ PDF ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
      liveOcr: "ಲೈವ್ OCR",
      demoOcr: "ಡೆಮೊ OCR",
      uploadBtn: "ಫೋಟೋ / ಅಪ್‌ಲೋಡ್",
      sampleBtn: "ಮಾದರಿ ರಿಜಿಸ್ಟರ್",
      extractedTitle: "ಓದಿದ ರಿಜಿಸ್ಟರ್ ಪಠ್ಯ",
    },
    phone: {
      title: "ಮಿಸ್ಡ್ ಕಾಲ್ ಫೋನ್ ಏಜೆಂಟ್",
      tagline: "ಆಪ್ ಇಲ್ಲ, ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ, ಓದುವ ಅಗತ್ಯವಿಲ್ಲ.",
      demoBadge: "ಮಾದರಿ ಸಿಮ್ಯುಲೇಟೆಡ್ ಕರೆ",
      steps: ["ಮಿಸ್ಡ್ ಕಾಲ್", "ಕಾಲ್ ಬ್ಯಾಕ್ ರಿಂಗ್", "1–7 ಒತ್ತಿ", "ವರದಿ ಮಾತನಾಡಿ", "ASHA ಪಟ್ಟಿ"],
      introText: "+91 1800-XXX-XXXX ಗೆ ಉಚಿತ ಮಿಸ್ಡ್ ಕಾಲ್ ಡೆಮೊಗಾಗಿ ಒಮ್ಮೆ ಒತ್ತಿ.",
      giveMissedCall: "ಮಿಸ್ಡ್ ಕಾಲ್ ನೀಡಿ",
      noNumberNote: "ಫೋನ್ ಸಂಖ್ಯೆ ಬೇಕಿಲ್ಲ · ಇಲ್ಲೇ ಡೆಮೊ ಕಾಲ್ ಬ್ಯಾಕ್",
      missedBadge: "ಡೆಮೊ ಕಾಲ್ · ಮಿಸ್ಡ್ ಕಾಲ್ ದಾಖಲಾಗಿದೆ",
      ringingTitle: "ಕಾಲ್ ಬ್ಯಾಕ್ ರಿಂಗ್ ಆಗುತ್ತಿದೆ…",
      ringingSub: "Village Health ಮರಳಿ ಕರೆ ಮಾಡುತ್ತಿದೆ (+91 1800-XXX-XXXX)",
      answerCall: "ಕರೆ ಸ್ವೀಕರಿಸಿ",
      cancel: "ರದ್ದು",
      keypadTitle: "ಕೀಪ್ಯಾಡ್‌ನಲ್ಲಿ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ",
      liveBadge: "ಲೈವ್",
      autoDetect: "ಮಾತನಾಡಿದ ಭಾಷೆಯನ್ನು ತಾನಾಗಿಯೇ ಗುರುತಿಸು",
      changeKey: "ಭಾಷೆ ಬದಲಿಸು",
      languageLabel: "ಭಾಷೆ",
      speakReport: "ವರದಿ ಮಾತನಾಡಿ",
      stopSpeaking: "ನಿಲ್ಲಿಸು",
      simulateDemo: "ಡೆಮೊ ವರದಿ ಕಳುಹಿಸು",
      queuedTitle: "ASHA ಪಟ್ಟಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ",
      replyLang: "ಉತ್ತರ ಭಾಷೆ",
      openQueue: "ASHA ಪಟ್ಟಿ ತೆರೆಯಿರಿ",
      loadForm: "ಫಾರ್ಮ್‌ಗೆ ಹಾಕಿ",
      newDemoCall: "ಹೊಸ ಡೆಮೊ ಕಾಲ್",
      transcriptTitle: "ಕರೆ ಸಂಭಾಷಣೆ",
      demoNotice: "ಡೆಮೊ ಕಾಲ್ ಮಾತ್ರ. ಔಷಧಿ ಹೆಸರು/ಪ್ರಮಾಣ ಇಲ್ಲ; ಎದೆ ನೋವಿಗೆ 108.",
      pressPrefix: "ಒತ್ತಿ",
      listen: "ಕೇಳಿ",
    },
    footer: {
      line1: "Village Health · ಮಾದರಿ ಡೇಟಾ",
      line2: "ASHA ಮತ್ತು ಗ್ರಾಮಸ್ಥರಿಗೆ ಸುಲಭ ಧ್ವನಿ ಸೇವೆ. ಔಷಧಿ ಹೆಸರುಗಳು, ಪ್ರಮಾಣಗಳಿಲ್ಲ.",
    },
  },
  Malayalam: {
    subtitle: "ശബ്ദം, രജിസ്റ്റർ ഫോട്ടോ, ഫോൺ അലർട്ട് → ഉറപ്പിച്ച പ്രാരംഭ സൂചന.",
    demoBadge: "മാതൃകാ ഡാറ്റ",
    demoBadgeShort: "മാതൃക",
    checkingVoice: "ശബ്ദം പരിശോധിക്കുന്നു…",
    sarvamLive: "ലൈവ് ശബ്ദം",
    demoVoice: "ഡെമോ ശബ്ദം",
    simVoice: "ഡെമോ ശബ്ദം",
    tabs: {
      report: "റിപ്പോർട്ട്",
      reportShort: "റിപ്പോർട്ട്",
      map: "ഗ്രാമ ഭൂപടം",
      mapShort: "ഭൂപടം",
      asha: "ASHA പട്ടിക",
      ashaShort: "ASHA",
      emergency: "അടിയന്തരം",
      wellness: "ആരോഗ്യം",
      wellnessShort: "ആരോഗ്യം",
      firstaid: "പ്രഥമശുശ്രൂഷ",
      firstaidShort: "സഹായം",
    },
    kpi: {
      villages: "സജീവ ഗ്രാമങ്ങൾ",
      people: "റിപ്പോർട്ട് ചെയ്തവർ",
      houses: "വ്യത്യസ്ത വീടുകൾ",
      queue: "ASHA പട്ടിക",
    },
    tiers: {
      Log: { label: "രേഖ", sub: "രേഖപ്പെടുത്തൽ മാത്രം" },
      Watch: { label: "ശ്രദ്ധ", sub: "വർദ്ധിക്കുന്നു" },
      Verify: { label: "പരിശോധന", sub: "ASHA പരിശോധന" },
      Alert: { label: "മുന്നറിയിപ്പ്", sub: "ഉദ്യോഗസ്ഥ നടപടി" },
    },
    symptoms: {
      Fever: "പനി",
      Diarrhoea: "വയറിളക്കം",
      "Fever + cough": "പനി + ചുമ",
      "Fever + rash": "പനി + ചുണങ്ങ്",
      Vomiting: "ഛർദ്ദി",
      "Chest pain": "നെഞ്ചുവേദന",
      "Breathing trouble": "ശ്വാസതടസ്സം",
    },
    reporters: {
      "ASHA worker": "ASHA പ്രവർത്തക",
      Villager: "ഗ്രാമവാസി",
      "School teacher": "സ്കൂൾ അധ്യാപകൻ",
      "Anganwadi worker": "അംഗൻവാടി പ്രവർത്തക",
    },
    contexts: {
      None: "ഒന്നുമില്ല",
      "Same water source": "ഒരേ കുടിവെള്ള സ്രോതസ്സ്",
      "Many school children absent": "കൂടുതൽ കുട്ടികൾ സ്കൂളിൽ വന്നിട്ടില്ല",
      "Nearby villages also rising": "സമീപ ഗ്രാമങ്ങളിലും വർദ്ധന",
      "Festival / migration crowd": "ഉത്സവം / തിരക്ക്",
    },
    report: {
      modeVoice: "വോയ്‌സ് മൈക്ക്",
      modeVoiceShort: "ശബ്ദം",
      modeRegister: "രജിസ്റ്റർ ഫോട്ടോ",
      modeRegisterShort: "ഫോട്ടോ",
      modePhone: "ഫോൺ ഏജന്റ്",
      modePhoneShort: "ഫോൺ",
      micSubLive: "മൈക്ക് അമർത്തി സംസാരിക്കുക. മറുപടി അതേ ഭാഷയിൽ കേൾക്കാം.",
      micSubDemo: "ഡെമോ മോഡ്. മാതൃക ബട്ടൺ അമർത്തുക അല്ലെങ്കിൽ താഴെ ടൈപ്പ് ചെയ്യുക.",
      sample: "മാതൃക",
      transcriptLabel: "ശബ്ദ വാചകം / റിപ്പോർട്ട് എഴുതുക",
      transcriptPlaceholder: "ഉദാ: Mahbubnagar, 5 പേർക്ക് പനി, 3 വീടുകൾ",
      brainTitle: "മറുപടി / വിശകലനം",
      followUpLabel: "ഐച്ഛിക ചോദ്യം:",
      village: "ഗ്രാമം",
      symptom: "ലക്ഷണം",
      people: "രോഗികൾ",
      houses: "വ്യത്യസ്ത വീടുകൾ",
      reporter: "റിപ്പോർട്ട് ചെയ്തവർ",
      context: "സാഹചര്യം",
      dangerSign: "അപായ സൂചന: മലത്തിൽ രക്തം, അപസ്മാരം, ആശയക്കുഴപ്പം, കുട്ടി വെള്ളം കുടിക്കാതിരിക്കൽ അല്ലെങ്കിൽ മരണം",
      understandBtn: "റിപ്പോർട്ട് മനസ്സിലാക്കുക → വീണ്ടും കേൾക്കൂ",
      readbackTitle: "വീണ്ടും വായന",
      listen: "കേൾക്കൂ",
      speaking: "പറയുന്നു…",
      yesSave: "അതെ, സേവ് ചെയ്യുക",
      noEdit: "വേണ്ട, മാറ്റുക",
      safetyNote: "സുരക്ഷ: മരുന്ന് പേര്, അളവ്, രോഗം മാറും എന്ന ഉറപ്പ് ഇല്ല. വെള്ളം/ORS, വിശ്രമം, അപകടത്തിന് PHC അല്ലെങ്കിൽ 108.",
      signalLevel: "സൂചനാ നില",
      whyFlagged: "എന്തുകൊണ്ട് അടയാളപ്പെടുത്തി?",
      whyEmpty: "റിപ്പോർട്ട് അയയ്ക്കുക. കാരണം ഇവിടെ വ്യക്തമായി കാണാം.",
      explain105b: "വിശദീകരണം",
      translate: "പരിഭാഷ",
      demoFlowTitle: "ഡെമോ ഘട്ടങ്ങൾ",
      demoSteps: [
        "3 പനി → രേഖ മാത്രം.",
        "കൂടുതൽ വീടുകൾ → ശ്രദ്ധ.",
        "വയറിളക്കം + ഒരേ വെള്ളം → പരിശോധന.",
        "ASHA സ്ഥിരീകരണം → മുന്നറിയിപ്പ്.",
        "നെഞ്ചുവേദന → അടിയന്തരം 108.",
      ],
      reportsToday: "ഇന്നത്തെ റിപ്പോർട്ടുകൾ",
      resetDemo: "ഡെമോ റീസെറ്റ്",
      peopleWord: "പേർ",
      housesWord: "വീടുകൾ",
    },
    map: {
      title: "ഗ്രാമ പാതാ ഭൂപടം",
      subtitle: "പ്രധാന റോഡുകളും സജീവ മുന്നറിയിപ്പ് പാതകളും കാണിക്കുന്നു.",
      privacyPill: "ഗ്രാമ തലം മാത്രം · പേരുകളില്ല",
      selectedVillage: "തിരഞ്ഞെടുത്ത ഗ്രാമം",
      people: "പേർ",
      houses: "വീടുകൾ",
      reporters: "റിപ്പോർട്ടർമാർ",
      topSymptom: "പ്രധാന ലക്ഷണം",
      status: "നില",
      connectedLanes: "ബന്ധപ്പെട്ട റോഡുകൾ",
      activeCorridor: "സജീവ പാത",
      noneYet: "ഇതുവരെ ഇല്ല",
    },
    asha: {
      title: "ASHA പരിശോധനാ പട്ടിക",
      active: "സജീവം",
      description: "സൂചന വേഗത്തിൽ കണ്ടെത്തുന്നു. ASHA ഉറപ്പിച്ച് ഉദ്യോഗസ്ഥനെ അറിയിക്കുന്നു.",
      queueEmpty: "പട്ടിക ശൂന്യമാണ്.",
      statusPrefix: "നില",
      verify: "ഉറപ്പാക്കുക",
      closeFalse: "തെറ്റാണെന്ന് അടയ്ക്കുക",
      escalate: "മേലധികാരിക്ക് അയയ്ക്കുക",
      dictateNote: "കുറിപ്പ് പറയുക",
      stopDictation: "നിർത്തുക",
      savingNote: "സേവ് ചെയ്യുന്നു…",
      dictatedNotes: "ASHA കുറിപ്പുകൾ",
      followUp48h: "48 മണിക്കൂർ തുടർപരിശോധന",
      outcomes: {
        better: "മെച്ചം",
        same: "അതേ നില",
        worse: "മോശം",
        hospital: "ആശുപത്രി",
      },
    },
    emergency: {
      title: "അടിയന്തര ഘട്ടം",
      subtitle: "നെഞ്ചുവേദന, ശ്വാസതടസ്സം, അപസ്മാരം, ആശയക്കുഴപ്പം അല്ലെങ്കിൽ കടുത്ത രക്തസ്രാവം?",
      call108: "108-ൽ വിളിക്കൂ",
      tellAmbulance: "ആംബുലൻസിനോട് പറയുക:",
      tellItems: [
        "പ്രായവും പ്രധാന പ്രശ്നവും",
        "ഗ്രാമത്തിന്റെ പേരും അടുത്തുള്ള അടയാളവും",
        "നിങ്ങളുടെ ഫോൺ നമ്പർ",
      ],
      safeDesignNote: "വെബ്സൈറ്റിന് തനിയെ വിളിക്കാനാകില്ല — ഒരു വലിയ ബട്ടൺ സുരക്ഷിതമാണ്.",
      alertFamilyDemo: "കുടുംബം + ASHA അലർട്ട് (ഡെമോ)",
      listen: "കേൾക്കൂ",
      speaking: "പറയുന്നു…",
    },
    wellness: {
      title: "ദൈനംദിന ഗ്രാമ ആരോഗ്യം",
      subtitle: "പൊതുവായ ഭക്ഷണ, ജീവിതശൈലി നിർദ്ദേശങ്ങൾ മാത്രം. മരുന്ന് പേര്, അളവ് ഇല്ല.",
      listen: "കേൾക്കൂ",
      speaking: "പറയുന്നു…",
    },
    firstaid: {
      title: "പ്രഥമശുശ്രൂഷ",
      subtitle: "അടിസ്ഥാന പ്രഥമ നടപടികൾ മാത്രം. മരുന്ന് പേര്, അളവ് ഇല്ല. അപകടത്തിന് ഉടൻ PHC അല്ലെങ്കിൽ 108.",
      listen: "കേൾക്കൂ",
      speaking: "പറയുന്നു…",
    },
    register: {
      title: "രജിസ്റ്റർ ഫോട്ടോ സ്കാൻ",
      subtitle: "ASHA രജിസ്റ്റർ പേജിന്റെ ഫോട്ടോ അല്ലെങ്കിൽ PDF അപ്‌ലോഡ് ചെയ്യുക.",
      liveOcr: "ലൈവ് OCR",
      demoOcr: "ഡെമോ OCR",
      uploadBtn: "ഫോട്ടോ / അപ്‌ലോഡ്",
      sampleBtn: "മാതൃകാ രജിസ്റ്റർ",
      extractedTitle: "വായിച്ച രജിസ്റ്റർ വാചകം",
    },
    phone: {
      title: "മിസ്ഡ് കോൾ ഫോൺ ഏജന്റ്",
      tagline: "ആപ്പ് ഇല്ല, ഇന്റർനെറ്റ് ഇല്ല, വായിക്കേണ്ടതില്ല.",
      demoBadge: "സിമുലേറ്റഡ് ഡെമോ കോൾ",
      steps: ["മിസ്ഡ് കോൾ", "കോൾ ബാക്ക് റിംഗ്", "1–7 അമർത്തുക", "റിപ്പോർട്ട് പറയുക", "ASHA പട്ടിക"],
      introText: "+91 1800-XXX-XXXX-ലേക്ക് സൗജന്യ മിസ്ഡ് കോൾ ഡെമോയ്ക്കായി ഒരിക്കൽ അമർത്തുക.",
      giveMissedCall: "മിസ്ഡ് കോൾ നൽകുക",
      noNumberNote: "ഫോൺ നമ്പർ ആവശ്യമില്ല · ഇവിടെത്തന്നെ ഡെമോ കോൾ ബാക്ക്",
      missedBadge: "ഡെമോ കോൾ · മിസ്ഡ് കോൾ രേഖപ്പെടുത്തി",
      ringingTitle: "കോൾ ബാക്ക് അടിക്കുന്നു…",
      ringingSub: "Village Health തിരിച്ചു വിളിക്കുന്നു (+91 1800-XXX-XXXX)",
      answerCall: "കോൾ എടുക്കുക",
      cancel: "റദ്ദാക്കുക",
      keypadTitle: "കീപാഡിൽ ഭാഷ തിരഞ്ഞെടുക്കുക",
      liveBadge: "ലൈവ്",
      autoDetect: "സംസാരിച്ച ഭാഷ തനിയെ തിരിച്ചറിയുക",
      changeKey: "ഭാഷ മാറ്റുക",
      languageLabel: "ഭാഷ",
      speakReport: "റിപ്പോർട്ട് പറയുക",
      stopSpeaking: "നിർത്തുക",
      simulateDemo: "ഡെമോ റിപ്പോർട്ട് അയയ്ക്കുക",
      queuedTitle: "ASHA പട്ടികയിൽ ചേർത്തു",
      replyLang: "മറുപടി ഭാഷ",
      openQueue: "ASHA പട്ടിക തുറക്കുക",
      loadForm: "ഫോമിൽ ചേർക്കുക",
      newDemoCall: "പുതിയ ഡെമോ കോൾ",
      transcriptTitle: "കോൾ സംഭാഷണം",
      demoNotice: "ഡെമോ കോൾ മാത്രം. മരുന്ന് പേര്/അളവ് ഇല്ല; നെഞ്ചുവേദനയ്ക്ക് 108.",
      pressPrefix: "അമർത്തുക",
      listen: "കേൾക്കൂ",
    },
    footer: {
      line1: "Village Health · മാതൃകാ ഡാറ്റ",
      line2: "ASHA-യ്ക്കും ഗ്രാമവാസികൾക്കുമുള്ള ലളിതമായ ശബ്ദ സേവനം. മരുന്ന് പേരുകളോ അളവുകളോ ഇല്ല.",
    },
  },
};

const REPORT_STATUS_LABELS: Record<
  LanguageName,
  {
    Recorded: string;
    Watching: string;
    "Needs ASHA verification": string;
    "Verified by ASHA → officer alerted": string;
    "Closed false": string;
    "Escalated — no response timer crossed": string;
    followUpDone: string;
  }
> = {
  English: {
    Recorded: "Recorded",
    Watching: "Watching",
    "Needs ASHA verification": "Needs ASHA verification",
    "Verified by ASHA → officer alerted": "Verified by ASHA → officer alerted",
    "Closed false": "Closed false",
    "Escalated — no response timer crossed":
      "Escalated — no response timer crossed",
    followUpDone: "48-hour follow-up done",
  },
  Telugu: {
    Recorded: "నమోదు చేయబడింది",
    Watching: "గమనిస్తున్నాము",
    "Needs ASHA verification": "ASHA ధృవీకరణ అవసరం",
    "Verified by ASHA → officer alerted":
      "ASHA ధృవీకరించారు → అధికారికి సమాచారం పంపబడింది",
    "Closed false": "తప్పు నివేదికగా మూసివేయబడింది",
    "Escalated — no response timer crossed":
      "పై అధికారికి పంపబడింది — గడువు దాటింది",
    followUpDone: "48 గంటల తదుపరి పరిశీలన పూర్తయింది",
  },
  Hindi: {
    Recorded: "दर्ज किया गया",
    Watching: "निगरानी में",
    "Needs ASHA verification": "ASHA जांच आवश्यक",
    "Verified by ASHA → officer alerted":
      "ASHA द्वारा सत्यापित → अधिकारी को सूचित किया गया",
    "Closed false": "गलत रिपोर्ट मानकर बंद",
    "Escalated — no response timer crossed":
      "उच्च अधिकारी को भेजा गया — समय सीमा समाप्त",
    followUpDone: "48 घंटे का फॉलो-अप पूरा",
  },
  Marathi: {
    Recorded: "नोंदवले",
    Watching: "निरीक्षणाखाली",
    "Needs ASHA verification": "ASHA पडताळणी आवश्यक",
    "Verified by ASHA → officer alerted":
      "ASHA ने पडताळले → अधिकाऱ्यास कळवले",
    "Closed false": "चुकीची नोंद म्हणून बंद",
    "Escalated — no response timer crossed":
      "वरिष्ठांकडे पाठवले — वेळ मर्यादा ओलांडली",
    followUpDone: "48 तासांचा पाठपुरावा पूर्ण",
  },
  Tamil: {
    Recorded: "பதிவு செய்யப்பட்டது",
    Watching: "கண்காணிப்பில்",
    "Needs ASHA verification": "ASHA சரிபார்ப்பு தேவை",
    "Verified by ASHA → officer alerted":
      "ASHA சரிபார்த்தார் → அதிகாரிக்கு தெரிவிக்கப்பட்டது",
    "Closed false": "தவறான தகவல் என மூடப்பட்டது",
    "Escalated — no response timer crossed":
      "மேல் அதிகாரிக்கு அனுப்பப்பட்டது — நேர வரம்பு கடந்தது",
    followUpDone: "48 மணி நேர தொடர் கண்காணிப்பு முடிந்தது",
  },
  Kannada: {
    Recorded: "ದಾಖಲಿಸಲಾಗಿದೆ",
    Watching: "ಗಮನಿಸಲಾಗುತ್ತಿದೆ",
    "Needs ASHA verification": "ASHA ಪರಿಶೀಲನೆ ಅಗತ್ಯ",
    "Verified by ASHA → officer alerted":
      "ASHA ಪರಿಶೀಲಿಸಿದ್ದಾರೆ → ಅಧಿಕಾರಿಗೆ ತಿಳಿಸಲಾಗಿದೆ",
    "Closed false": "ತಪ್ಪು ವರದಿ ಎಂದು ಮುಚ್ಚಲಾಗಿದೆ",
    "Escalated — no response timer crossed":
      "ಮೇಲಧಿಕಾರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ — ಸಮಯ ಮೀರಿದೆ",
    followUpDone: "48 ಗಂಟೆಗಳ ನಂತರದ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಂಡಿದೆ",
  },
  Malayalam: {
    Recorded: "രേഖപ്പെടുത്തി",
    Watching: "നിരീക്ഷണത്തിൽ",
    "Needs ASHA verification": "ASHA പരിശോധന ആവശ്യമാണ്",
    "Verified by ASHA → officer alerted":
      "ASHA പരിശോധിച്ചു → ഉദ്യോഗസ്ഥനെ അറിയിച്ചു",
    "Closed false": "തെറ്റായ റിപ്പോർട്ട് എന്ന് അടച്ചു",
    "Escalated — no response timer crossed":
      "ഉയർന്ന ഉദ്യോഗസ്ഥന് കൈമാറി — സമയപരിധി കഴിഞ്ഞു",
    followUpDone: "48 മണിക്കൂർ തുടർപരിശോധന പൂർത്തിയായി",
  },
};

export function translateReportStatus(
  status: string,
  lang: LanguageName
): string {
  const labels = REPORT_STATUS_LABELS[lang];
  if (status in labels && status !== "followUpDone") {
    return labels[status as Exclude<keyof typeof labels, "followUpDone">];
  }
  const followPrefix = "48-hour follow-up done: ";
  if (status.startsWith(followPrefix)) {
    const rawOutcome = status.slice(followPrefix.length).trim() as FollowUpOutcome;
    const translatedOutcome =
      UI_TEXT[lang].asha.outcomes[rawOutcome] ?? rawOutcome;
    return `${labels.followUpDone}: ${translatedOutcome}`;
  }
  return status;
}

const FACTOR_LABELS: Record<
  LanguageName,
  {
    danger: string;
    emergencySuffix: string;
    diarrhoeaCluster: string;
    feverRash: string;
    lowBaseline: string;
    peopleWord: string;
    housesWord: string;
  }
> = {
  English: {
    danger: "Danger sign reported (immediate verify)",
    emergencySuffix: "reported (emergency escalation)",
    diarrhoeaCluster: "Diarrhoea cluster of 4+ people (+2)",
    feverRash: "Fever + rash pattern (+2)",
    lowBaseline: "Low single-report baseline (+0)",
    peopleWord: "people",
    housesWord: "different houses",
  },
  Telugu: {
    danger: "ప్రమాద సంకేతం నమోదైంది (తక్షణ పరిశీలన)",
    emergencySuffix: "నమోదైంది (అత్యవసర స్థాయి)",
    diarrhoeaCluster: "4+ మందికి విరేచనాల సమూహం (+2)",
    feverRash: "జ్వరం + దద్దుర్లు నమూనా (+2)",
    lowBaseline: "తక్కువ సాధారణ స్థాయి (+0)",
    peopleWord: "మంది",
    housesWord: "వేర్వేరు ఇళ్లు",
  },
  Hindi: {
    danger: "खतरे का संकेत दर्ज (तुरंत जांच)",
    emergencySuffix: "दर्ज (आपातकालीन स्तर)",
    diarrhoeaCluster: "4+ लोगों में दस्त का समूह (+2)",
    feverRash: "बुखार + चकत्ते पैटर्न (+2)",
    lowBaseline: "सामान्य कम स्तर (+0)",
    peopleWord: "लोग",
    housesWord: "अलग घर",
  },
  Marathi: {
    danger: "धोक्याचे लक्षण नोंदवले (त्वरित पडताळणी)",
    emergencySuffix: "नोंदवले (तातडीचा स्तर)",
    diarrhoeaCluster: "4+ लोकांना जुलाबाचा समूह (+2)",
    feverRash: "ताप + पुरळ नमुना (+2)",
    lowBaseline: "कमी सामान्य स्तर (+0)",
    peopleWord: "लोक",
    housesWord: "वेगळी घरे",
  },
  Tamil: {
    danger: "ஆபத்து அறிகுறி பதிவு (உடனடி சரிபார்ப்பு)",
    emergencySuffix: "பதிவு (அவசர நிலை)",
    diarrhoeaCluster: "4+ பேருக்கு வயிற்றுப்போக்கு தொகுப்பு (+2)",
    feverRash: "காய்ச்சல் + தடிப்பு வடிவம் (+2)",
    lowBaseline: "குறைந்த வழக்கமான நிலை (+0)",
    peopleWord: "பேர்",
    housesWord: "வேறு வீடுகள்",
  },
  Kannada: {
    danger: "ಅಪಾಯದ ಚಿಹ್ನೆ ದಾಖಲು (ತಕ್ಷಣ ಪರಿಶೀಲನೆ)",
    emergencySuffix: "ದಾಖಲು (ತುರ್ತು ಮಟ್ಟ)",
    diarrhoeaCluster: "4+ ಜನರಲ್ಲಿ ಭೇದಿ ಗುಂಪು (+2)",
    feverRash: "ಜ್ವರ + ದದ್ದು ಮಾದರಿ (+2)",
    lowBaseline: "ಕಡಿಮೆ ಸಾಮಾನ್ಯ ಮಟ್ಟ (+0)",
    peopleWord: "ಜನರು",
    housesWord: "ಬೇರೆ ಮನೆಗಳು",
  },
  Malayalam: {
    danger: "അപകട ലക്ഷണം രേഖപ്പെടുത്തി (ഉടൻ പരിശോധന)",
    emergencySuffix: "രേഖപ്പെടുത്തി (അടിയന്തര നില)",
    diarrhoeaCluster: "4+ പേർക്ക് വയറിളക്ക കൂട്ടം (+2)",
    feverRash: "പനി + ചുണങ്ങ് പാറ്റേൺ (+2)",
    lowBaseline: "കുറഞ്ഞ സാധാരണ നില (+0)",
    peopleWord: "പേർ",
    housesWord: "വ്യത്യസ്ത വീടുകൾ",
  },
};

export function translateWhyFactor(factor: string, lang: LanguageName): string {
  if (lang === "English") return factor;
  const f = FACTOR_LABELS[lang];
  const ctx = UI_TEXT[lang].contexts;
  const sym = UI_TEXT[lang].symptoms;

  if (factor === "Danger sign reported (immediate verify)") return f.danger;
  if (factor === "Diarrhoea cluster of 4+ people (+2)") return f.diarrhoeaCluster;
  if (factor === "Fever + rash pattern (+2)") return f.feverRash;
  if (factor === "Low single-report baseline (+0)") return f.lowBaseline;

  const peopleMatch = factor.match(/^(\d+)\s+people(?:\s+sick)?\s*\(([^)]+)\)$/);
  if (peopleMatch) {
    return `${peopleMatch[1]} ${f.peopleWord} (${peopleMatch[2]})`;
  }
  const housesMatch = factor.match(/^(\d+)\s+different houses\s*\(([^)]+)\)$/);
  if (housesMatch) {
    return `${housesMatch[1]} ${f.housesWord} (${housesMatch[2]})`;
  }
  const ctxMatch = factor.match(/^(.+?)\s*\(([+-]\d+)\)$/);
  if (ctxMatch) {
    const key = ctxMatch[1].trim() as ContextType;
    if (key in ctx) return `${ctx[key]} (${ctxMatch[2]})`;
  }
  const emMatch = factor.match(/^(.+?)\s+reported\s+\(emergency escalation\)$/);
  if (emMatch) {
    const key = emMatch[1].trim() as Symptom;
    return `${sym[key] ?? key} ${f.emergencySuffix}`;
  }
  return factor;
}
