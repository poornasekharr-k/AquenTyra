import type { LanguageCode } from "./types";

export interface TranslationPack {
  languageName: string;
  tagline: string;
  nav: {
    dashboard: string;
    water: string;
    medicines: string;
    activity: string;
    family: string;
    caregivers: string;
    reminders: string;
    analytics: string;
    wearables: string;
    privacy: string;
    settings: string;
    more: string;
  };
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    close: string;
    online: string;
    offline: string;
    demoBadge: string;
    medicalDisclaimer: string;
    viewAll: string;
    quickActions: string;
    signIn: string;
    getStarted: string;
    exportCsv: string;
    printReport: string;
    skip: string;
    next: string;
    back: string;
    finish: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  dashboard: {
    todayOverview: string;
    waterProgress: string;
    medicinesToday: string;
    activityDuration: string;
    estimatedEnergy: string;
    weeklyProgress: string;
    upcomingReminders: string;
    gentleWins: string;
    customizeCards: string;
    logWater: string;
    logWaterPhoto: string;
    addMedicine: string;
    logActivity: string;
  };
  validation: {
    required: string;
    positiveNumber: string;
    invalidTime: string;
    imageTooLarge: string;
    invalidImageType: string;
  };
  reminderMessages: {
    waterTitle: string;
    waterBody: string;
    medicinePrivateTitle: string;
    medicinePrivateBody: string;
    refillTitle: string;
    refillBody: string;
    activityTitle: string;
    activityBody: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationPack> = {
  en: {
    languageName: "English",
    tagline: "Small Habits. Healthier Days.",
    nav: {
      dashboard: "Dashboard",
      water: "Water",
      medicines: "Medicines",
      activity: "Activity",
      family: "Family",
      caregivers: "Caregivers",
      reminders: "Reminders",
      analytics: "Analytics",
      wearables: "Wearables",
      privacy: "Privacy & Safety",
      settings: "Settings",
      more: "More",
    },
    common: {
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      add: "Add",
      close: "Close",
      online: "Online",
      offline: "Offline",
      demoBadge: "Demo Mode",
      medicalDisclaimer:
        "AQUENTYRA helps you organize and track your wellness routines. It does not provide medical diagnosis, prescriptions or treatment and is not a substitute for professional medical advice.",
      viewAll: "View all",
      quickActions: "Quick Actions",
      signIn: "Sign In",
      getStarted: "Get Started",
      exportCsv: "Export CSV",
      printReport: "Print Report",
      skip: "Skip for now",
      next: "Next",
      back: "Back",
      finish: "Finish Setup",
    },
    greetings: {
      morning: "Good morning",
      afternoon: "Good afternoon",
      evening: "Good evening",
    },
    dashboard: {
      todayOverview: "Today's Wellness Overview",
      waterProgress: "Hydration Progress",
      medicinesToday: "Medicine Routines",
      activityDuration: "Activity Duration",
      estimatedEnergy: "Estimated Expenditure",
      weeklyProgress: "Weekly Progress",
      upcomingReminders: "Upcoming Reminders",
      gentleWins: "Gentle Milestones",
      customizeCards: "Edit cards",
      logWater: "Add Water",
      logWaterPhoto: "Water photo",
      addMedicine: "Add Medicine",
      logActivity: "Log Activity",
    },
    validation: {
      required: "This field is required.",
      positiveNumber: "Please enter a valid positive number.",
      invalidTime: "Please enter a valid time (HH:mm).",
      imageTooLarge: "Image must be under 8 MB before compression.",
      invalidImageType: "Please choose a JPG, PNG, or WebP image.",
    },
    reminderMessages: {
      waterTitle: "Gentle hydration check-in",
      waterBody: "Take a moment for a comfortable sip of water if you need one.",
      medicinePrivateTitle: "Scheduled wellness reminder",
      medicinePrivateBody: "You have a scheduled medicine routine ready to review in AQUENTYRA.",
      refillTitle: "Medicine refill check-in",
      refillBody: "One of your tracked items is at or below your refill threshold.",
      activityTitle: "Movement break reminder",
      activityBody: "If you feel well today, a short comfortable stretch or walk might feel nice.",
    },
  },
  te: {
    languageName: "తెలుగు",
    tagline: "చిన్న అలవాట్లు. ఆరోగ్యకరమైన రోజులు.",
    nav: {
      dashboard: "డాష్‌బోర్డ్",
      water: "నీరు",
      medicines: "మందులు",
      activity: "వ్యాయామం",
      family: "కుటుంబం",
      caregivers: "సంరక్షకులు",
      reminders: "జ్ఞాపికలు",
      analytics: "విశ్లేషణ",
      wearables: "పరికరాలు",
      privacy: "గోప్యత & భద్రత",
      settings: "సెట్టింగ్‌లు",
      more: "మరిన్ని",
    },
    common: {
      save: "సేవ్ చేయి",
      cancel: "రద్దు చేయి",
      delete: "తొలగించు",
      edit: "సవరించు",
      add: "జోడించు",
      close: "మూసివేయి",
      online: "ఆన్‌లైన్",
      offline: "ఆఫ్‌లైన్",
      demoBadge: "డెమో మోడ్",
      medicalDisclaimer:
        "AQUENTYRA మీ రోజువారీ ఆరోగ్య అలవాట్లను నిర్వహించడంలో సహాయపడుతుంది. ఇది వైద్య నిర్ధారణ, ప్రిస్క్రిప్షన్లు లేదా చికిత్సను అందించదు మరియు వైద్య సలహాకు ప్రత్యామ్నాయం కాదు.",
      viewAll: "అన్నీ చూడండి",
      quickActions: "త్వరిత చర్యలు",
      signIn: "సైన్ ఇన్",
      getStarted: "ప్రారంభించండి",
      exportCsv: "CSV ఎగుమతి",
      printReport: "నివేదిక ప్రింట్",
      skip: "ఇప్పుడు దాటవేయండి",
      next: "తదుపరి",
      back: "వెనుకకు",
      finish: "పూర్తి చేయండి",
    },
    greetings: {
      morning: "శుభోదయం",
      afternoon: "శుభ మధ్యాహ్నం",
      evening: "శుభ సాయంత్రం",
    },
    dashboard: {
      todayOverview: "నేటి ఆరోగ్య సారాంశం",
      waterProgress: "నీటి పురోగతి",
      medicinesToday: "మందుల దినచర్య",
      activityDuration: "వ్యాయామ సమయం",
      estimatedEnergy: "అంచనా క్యాలరీలు",
      weeklyProgress: "వారపు పురోగతి",
      upcomingReminders: "రాబోయే జ్ఞాపికలు",
      gentleWins: "మైలురాళ్లు",
      customizeCards: "కార్డులను మార్చండి",
      logWater: "నీరు జోడించు",
      logWaterPhoto: "ఫోటోతో నీరు నమోదు",
      addMedicine: "మందు జోడించు",
      logActivity: "వ్యాయామం నమోదు",
    },
    validation: {
      required: "ఈ వివరం అవసరం.",
      positiveNumber: "దయచేసి సరైన ధన సంఖ్యను నమోదు చేయండి.",
      invalidTime: "సరైన సమయాన్ని (HH:mm) నమోదు చేయండి.",
      imageTooLarge: "ఫోటో 8 MB లోపు ఉండాలి.",
      invalidImageType: "దయచేసి JPG, PNG లేదా WebP ఫోటో ఎంచుకోండి.",
    },
    reminderMessages: {
      waterTitle: "నీటి జ్ఞాపిక",
      waterBody: "అవసరమైతే సౌకర్యవంతంగా కొంచెం నీరు త్రాగండి.",
      medicinePrivateTitle: "షెడ్యూల్ చేసిన ఆరోగ్య జ్ఞాపిక",
      medicinePrivateBody: "AQUENTYRA లో సమీక్షించడానికి మీకు ఒక జ్ఞాపిక సిద్ధంగా ఉంది.",
      refillTitle: "మందుల స్టాక్ జ్ఞాపిక",
      refillBody: "మీరు ట్రాక్ చేస్తున్న మందుల నిల్వ తక్కువ స్థాయికి చేరింది.",
      activityTitle: "కదలిక విరామ జ్ఞాపిక",
      activityBody: "మీకు ఆరోగ్యంగా అనిపిస్తే చిన్న నడక లేదా స్ట్రెచ్ ప్రయత్నించండి.",
    },
  },
  hi: {
    languageName: "हिन्दी",
    tagline: "छोटी आदतें। बेहतर दिन।",
    nav: {
      dashboard: "डैशबोर्ड",
      water: "पानी",
      medicines: "दवाइयाँ",
      activity: "गतिविधि",
      family: "परिवार",
      caregivers: "देखभालकर्ता",
      reminders: "रिमाइंडर",
      analytics: "विश्लेषण",
      wearables: "वियरेबल्स",
      privacy: "गोपनीयता और सुरक्षा",
      settings: "सेटिंग्स",
      more: "अधिक",
    },
    common: {
      save: "सहेजें",
      cancel: "रद्द करें",
      delete: "हटाएँ",
      edit: "संपादित करें",
      add: "जोड़ें",
      close: "बंद करें",
      online: "ऑनलाइन",
      offline: "ऑफ़लाइन",
      demoBadge: "डेमो मोड",
      medicalDisclaimer:
        "AQUENTYRA आपकी दैनिक वेलनेस दिनचर्या को व्यवस्थित और ट्रैक करने में मदद करता है। यह चिकित्सकीय निदान, नुस्खे या उपचार प्रदान नहीं करता और पेशेवर चिकित्सा सलाह का विकल्प नहीं है।",
      viewAll: "सभी देखें",
      quickActions: "त्वरित कार्य",
      signIn: "साइन इन",
      getStarted: "शुरू करें",
      exportCsv: "CSV निर्यात",
      printReport: "रिपोर्ट प्रिंट",
      skip: "अभी छोड़ें",
      next: "आगे",
      back: "पीछे",
      finish: "सेटअप पूरा करें",
    },
    greetings: {
      morning: "सुप्रभात",
      afternoon: "शुभ दोपहर",
      evening: "शुभ संध्या",
    },
    dashboard: {
      todayOverview: "आज का वेलनेस सारांश",
      waterProgress: "जल सेवन प्रगति",
      medicinesToday: "दवा दिनचर्या",
      activityDuration: "गतिविधि समय",
      estimatedEnergy: "अनुमानित व्यय",
      weeklyProgress: "साप्ताहिक प्रगति",
      upcomingReminders: "आगामी रिमाइंडर",
      gentleWins: "छोटी उपलब्धियाँ",
      customizeCards: "कार्ड चुनें",
      logWater: "पानी जोड़ें",
      logWaterPhoto: "फ़ोटो के साथ पानी दर्ज करें",
      addMedicine: "दवा जोड़ें",
      logActivity: "गतिविधि दर्ज करें",
    },
    validation: {
      required: "यह फ़ील्ड आवश्यक है।",
      positiveNumber: "कृपया एक सही सकारात्मक संख्या दर्ज करें।",
      invalidTime: "कृपया सही समय (HH:mm) दर्ज करें।",
      imageTooLarge: "फ़ोटो 8 MB से कम होनी चाहिए।",
      invalidImageType: "कृपया JPG, PNG, या WebP छवि चुनें।",
    },
    reminderMessages: {
      waterTitle: "सौम्य पानी रिमाइंडर",
      waterBody: "यदि आपको आवश्यकता हो, तो आराम से थोड़ा पानी पिएँ।",
      medicinePrivateTitle: "निर्धारित वेलनेस रिमाइंडर",
      medicinePrivateBody: "AQUENTYRA में आपकी एक निर्धारित दवा दिनचर्या तैयार है।",
      refillTitle: "दवा रीफ़िल जाँच",
      refillBody: "आपकी ट्रैक की गई किसी दवा का स्टॉक निर्धारित सीमा तक पहुँच गया है।",
      activityTitle: "हल्की गतिविधि रिमाइंडर",
      activityBody: "यदि आप अच्छा महसूस कर रहे हैं, तो थोड़ी टहल या स्ट्रेच करें।",
    },
  },
};

export function getTranslations(lang: LanguageCode): TranslationPack {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}
