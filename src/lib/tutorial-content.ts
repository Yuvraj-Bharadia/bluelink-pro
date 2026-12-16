// Tutorial captions shared by the on-page guide and the read-aloud audio route.
export const TUTORIAL_LANGS = [
  { code: "en", label: "English", speech: "en-US", rtl: false },
  { code: "ar", label: "العربية", speech: "ar-SA", rtl: true },
  { code: "hi", label: "हिन्दी", speech: "hi-IN", rtl: false },
  { code: "ur", label: "اردو", speech: "ur-PK", rtl: true },
  { code: "tl", label: "Tagalog", speech: "fil-PH", rtl: false },
] as const;

export type TutorialLang = (typeof TUTORIAL_LANGS)[number]["code"];
export type TutorialText = Record<TutorialLang, string>;
export type TutorialStep = { id: string; target: string; text: TutorialText };
export type TutorialTourId = "site" | "search" | "client" | "provider";

export function isTutorialLang(value: unknown): value is TutorialLang {
  return TUTORIAL_LANGS.some((l) => l.code === value);
}

export const TUTORIAL_UI: Record<
  "title" | "next" | "back" | "done" | "listen" | "stop" | "language" | "close" | "audioError",
  TutorialText
> = {
  title: { en: "Tutorial", ar: "الجولة التعليمية", hi: "ट्यूटोरियल", ur: "رہنمائی", tl: "Tutorial" },
  next: { en: "Next", ar: "التالي", hi: "आगे", ur: "اگلا", tl: "Susunod" },
  back: { en: "Back", ar: "السابق", hi: "पीछे", ur: "پچھلا", tl: "Bumalik" },
  done: { en: "Done", ar: "تم", hi: "हो गया", ur: "مکمل", tl: "Tapos" },
  listen: { en: "Listen", ar: "استمع", hi: "सुनें", ur: "سنیں", tl: "Pakinggan" },
  stop: { en: "Stop", ar: "إيقاف", hi: "रोकें", ur: "روکیں", tl: "Ihinto" },
  language: { en: "Language", ar: "اللغة", hi: "भाषा", ur: "زبان", tl: "Wika" },
  close: { en: "Close tutorial", ar: "إغلاق الجولة", hi: "ट्यूटोरियल बंद करें", ur: "رہنمائی بند کریں", tl: "Isara ang tutorial" },
  audioError: {
    en: "Couldn't play the audio. Please try again.",
    ar: "تعذّر تشغيل الصوت. حاول مرة أخرى.",
    hi: "ऑडियो नहीं चल सका। कृपया फिर कोशिश करें।",
    ur: "آواز نہیں چل سکی۔ دوبارہ کوشش کریں۔",
    tl: "Hindi mapatugtog ang audio. Pakisubukan muli.",
  },
};

const s = (id: string, target: string, text: TutorialText): TutorialStep => ({ id, target, text });

const SWITCH = s("switch", "dash-switch", {
  en: "Use this button to switch between booking as a client and offering services.",
  ar: "استخدم هذا الزر للتبديل بين الحجز كعميل وتقديم الخدمات.",
  hi: "इस बटन से आप ग्राहक के रूप में बुकिंग और सेवा देने के बीच बदल सकते हैं।",
  ur: "اس بٹن سے آپ کلائنٹ کے طور پر بکنگ اور سروس دینے کے درمیان بدل سکتے ہیں۔",
  tl: "Gamitin ang button na ito para lumipat sa pagitan ng pag-book bilang kliyente at pag-aalok ng serbisyo.",
});

export const TUTORIAL_TOURS: Record<TutorialTourId, TutorialStep[]> = {
  site: [
    s("find", "nav-find", {
      en: "Tap “Find a Service” to browse every service provider near you.",
      ar: "اضغط على “Find a Service” لتصفّح جميع مقدّمي الخدمات القريبين منك.",
      hi: "अपने आस-पास के सभी सेवा प्रदाताओं को देखने के लिए “Find a Service” दबाएँ।",
      ur: "اپنے قریب تمام سروس فراہم کرنے والوں کو دیکھنے کے لیے “Find a Service” دبائیں۔",
      tl: "Pindutin ang “Find a Service” para makita ang lahat ng service provider na malapit sa iyo.",
    }),
    s("become", "nav-provider", {
      en: "Do you offer a service yourself? Tap “Become a Provider” to create your free account.",
      ar: "هل تقدّم خدمة؟ اضغط على “Become a Provider” لإنشاء حسابك المجاني.",
      hi: "क्या आप खुद सेवा देते हैं? अपना मुफ़्त खाता बनाने के लिए “Become a Provider” दबाएँ।",
      ur: "کیا آپ خود کوئی سروس دیتے ہیں؟ اپنا مفت اکاؤنٹ بنانے کے لیے “Become a Provider” دبائیں۔",
      tl: "Nag-aalok ka ba ng serbisyo? Pindutin ang “Become a Provider” para gumawa ng libreng account.",
    }),
    s("refer", "nav-refer", {
      en: "“Refer & Win” gives you a personal link. Invite others for a chance to win AED 500.",
      ar: "“Refer & Win” يمنحك رابطًا خاصًا بك. ادعُ الآخرين لتحصل على فرصة للفوز بـ 500 درهم.",
      hi: "“Refer & Win” आपको अपना निजी लिंक देता है। दूसरों को बुलाएँ और 500 दिरहम जीतने का मौका पाएँ।",
      ur: "“Refer & Win” آپ کو اپنا ذاتی لنک دیتا ہے۔ دوسروں کو دعوت دیں اور 500 درہم جیتنے کا موقع پائیں۔",
      tl: "Binibigyan ka ng “Refer & Win” ng sarili mong link. Mag-imbita ng iba para magkaroon ng pagkakataong manalo ng AED 500.",
    }),
    s("home-search", "home-search", {
      en: "Type what you need help with here, such as cleaning or plumbing, then press search.",
      ar: "اكتب هنا ما تحتاج إليه، مثل التنظيف أو السباكة، ثم اضغط على بحث.",
      hi: "यहाँ लिखें कि आपको किस काम में मदद चाहिए, जैसे सफ़ाई या प्लंबिंग, फिर खोज दबाएँ।",
      ur: "یہاں لکھیں کہ آپ کو کس کام میں مدد چاہیے، جیسے صفائی یا پلمبنگ، پھر تلاش دبائیں۔",
      tl: "I-type dito ang kailangan mong tulong, gaya ng paglilinis o pagtutubero, tapos pindutin ang search.",
    }),
    s("home-categories", "home-categories", {
      en: "Or pick a service category to see providers who do that job.",
      ar: "أو اختر فئة خدمة لترى مقدّمي الخدمات الذين يقومون بهذا العمل.",
      hi: "या कोई सेवा श्रेणी चुनें और वह काम करने वाले प्रदाताओं को देखें।",
      ur: "یا کوئی سروس کی قسم چنیں اور وہ کام کرنے والوں کو دیکھیں۔",
      tl: "O pumili ng kategorya ng serbisyo para makita ang mga provider na gumagawa nito.",
    }),
    s("home-providers", "home-providers", {
      en: "These are trusted providers. Tap one to see their profile, price and reviews.",
      ar: "هؤلاء مقدّمو خدمات موثوقون. اضغط على أحدهم لترى ملفه وسعره وتقييماته.",
      hi: "ये भरोसेमंद सेवा प्रदाता हैं। किसी एक पर दबाकर उसकी प्रोफ़ाइल, कीमत और समीक्षाएँ देखें।",
      ur: "یہ قابلِ اعتماد سروس فراہم کرنے والے ہیں۔ کسی ایک کو دبا کر اس کا پروفائل، قیمت اور جائزے دیکھیں۔",
      tl: "Ito ang mga pinagkakatiwalaang provider. Pindutin ang isa para makita ang profile, presyo at mga review.",
    }),
    s("home-how", "home-how", {
      en: "BlueLink works in three simple steps, from finding a service to leaving a review.",
      ar: "يعمل BlueLink في ثلاث خطوات بسيطة، من العثور على خدمة إلى كتابة تقييم.",
      hi: "BlueLink तीन आसान चरणों में काम करता है, सेवा खोजने से लेकर समीक्षा लिखने तक।",
      ur: "BlueLink تین آسان مرحلوں میں کام کرتا ہے، سروس تلاش کرنے سے لے کر جائزہ لکھنے تک۔",
      tl: "Tatlong simpleng hakbang lang ang BlueLink, mula sa paghahanap ng serbisyo hanggang sa pag-iwan ng review.",
    }),
    s("home-join", "home-provider-cta", {
      en: "Service providers can join for free here and start receiving requests.",
      ar: "يمكن لمقدّمي الخدمات الانضمام مجانًا من هنا والبدء في استقبال الطلبات.",
      hi: "सेवा प्रदाता यहाँ से मुफ़्त में जुड़ सकते हैं और अनुरोध पाना शुरू कर सकते हैं।",
      ur: "سروس فراہم کرنے والے یہاں سے مفت شامل ہو سکتے ہیں اور درخواستیں وصول کرنا شروع کر سکتے ہیں۔",
      tl: "Dito puwedeng sumali nang libre ang mga service provider at magsimulang tumanggap ng mga request.",
    }),
    s("account", "header-account", {
      en: "Your account lives here: sign in, create an account or open your dashboard.",
      ar: "حسابك هنا: سجّل الدخول أو أنشئ حسابًا أو افتح لوحة التحكم.",
      hi: "आपका खाता यहाँ है: साइन इन करें, नया खाता बनाएँ या अपना डैशबोर्ड खोलें।",
      ur: "آپ کا اکاؤنٹ یہاں ہے: سائن ان کریں، نیا اکاؤنٹ بنائیں یا اپنا ڈیش بورڈ کھولیں۔",
      tl: "Nandito ang account mo: mag-sign in, gumawa ng account o buksan ang iyong dashboard.",
    }),
  ],
  search: [
    s("box", "search-box", {
      en: "Search by skill or keyword to narrow the list.",
      ar: "ابحث بالمهارة أو بكلمة مفتاحية لتضييق القائمة.",
      hi: "सूची छोटी करने के लिए कौशल या शब्द से खोजें।",
      ur: "فہرست مختصر کرنے کے لیے مہارت یا لفظ سے تلاش کریں۔",
      tl: "Maghanap gamit ang kasanayan o keyword para paikliin ang listahan.",
    }),
    s("filters", "search-filters", {
      en: "Use these buttons to filter by type of service.",
      ar: "استخدم هذه الأزرار للتصفية حسب نوع الخدمة.",
      hi: "इन बटनों से सेवा के प्रकार के अनुसार छाँटें।",
      ur: "ان بٹنوں سے سروس کی قسم کے مطابق چھانٹیں۔",
      tl: "Gamitin ang mga button na ito para i-filter ayon sa uri ng serbisyo.",
    }),
    s("results", "search-results", {
      en: "Each card is a service provider. Tap a card to see details and send a request.",
      ar: "كل بطاقة تمثّل مقدّم خدمة. اضغط على البطاقة لترى التفاصيل وترسل طلبًا.",
      hi: "हर कार्ड एक सेवा प्रदाता है। विवरण देखने और अनुरोध भेजने के लिए कार्ड दबाएँ।",
      ur: "ہر کارڈ ایک سروس فراہم کرنے والا ہے۔ تفصیل دیکھنے اور درخواست بھیجنے کے لیے کارڈ دبائیں۔",
      tl: "Bawat card ay isang service provider. Pindutin ang card para makita ang detalye at magpadala ng request.",
    }),
  ],
  client: [
    s("overview", "nav-overview", {
      en: "“Overview” shows your upcoming bookings and requests at a glance.",
      ar: "“Overview” تعرض حجوزاتك وطلباتك القادمة في لمحة.",
      hi: "“Overview” में आपकी आने वाली बुकिंग और अनुरोध एक नज़र में दिखते हैं।",
      ur: "“Overview” میں آپ کی آنے والی بکنگ اور درخواستیں ایک نظر میں دکھائی دیتی ہیں۔",
      tl: "Ipinapakita ng “Overview” ang mga paparating mong booking at request sa isang tingin.",
    }),
    s("find", "nav-search", {
      en: "“Find professionals” opens the search so you can choose a provider.",
      ar: "“Find professionals” يفتح البحث لتختار مقدّم خدمة.",
      hi: "“Find professionals” खोज खोलता है ताकि आप प्रदाता चुन सकें।",
      ur: "“Find professionals” تلاش کھولتا ہے تاکہ آپ فراہم کرنے والا چن سکیں۔",
      tl: "Binubuksan ng “Find professionals” ang paghahanap para makapili ka ng provider.",
    }),
    s("bookings", "nav-bookings", {
      en: "“Bookings” lists every request you sent and whether it was accepted.",
      ar: "“Bookings” تعرض كل طلب أرسلته وهل تم قبوله.",
      hi: "“Bookings” में आपका भेजा हर अनुरोध दिखता है और यह भी कि वह स्वीकार हुआ या नहीं।",
      ur: "“Bookings” میں آپ کی بھیجی ہوئی ہر درخواست ہوتی ہے اور یہ بھی کہ وہ قبول ہوئی یا نہیں۔",
      tl: "Nakalista sa “Bookings” ang bawat request na ipinadala mo at kung tinanggap ito.",
    }),
    s("messages", "nav-messages", {
      en: "“Messages” is where you chat with your service providers.",
      ar: "“Messages” هي المكان الذي تتحدث فيه مع مقدّمي الخدمات.",
      hi: "“Messages” में आप अपने सेवा प्रदाताओं से बात करते हैं।",
      ur: "“Messages” میں آپ اپنے سروس فراہم کرنے والوں سے بات کرتے ہیں۔",
      tl: "Sa “Messages” ka nakikipag-chat sa mga service provider mo.",
    }),
    s("favorites", "nav-favorites", {
      en: "“Favorites” keeps the providers you saved for later.",
      ar: "“Favorites” تحفظ مقدّمي الخدمات الذين اخترتهم للرجوع إليهم لاحقًا.",
      hi: "“Favorites” में वे प्रदाता रहते हैं जिन्हें आपने बाद के लिए सहेजा है।",
      ur: "“Favorites” میں وہ فراہم کرنے والے ہوتے ہیں جنہیں آپ نے بعد کے لیے محفوظ کیا ہے۔",
      tl: "Nasa “Favorites” ang mga provider na sinave mo para sa susunod.",
    }),
    s("referrals", "nav-referrals", {
      en: "“Refer & win” gives you your own link to invite friends into the AED 500 draw.",
      ar: "“Refer & win” يعطيك رابطك الخاص لدعوة أصدقائك إلى سحب 500 درهم.",
      hi: "“Refer & win” आपको अपना लिंक देता है, जिससे आप दोस्तों को 500 दिरहम के ड्रॉ के लिए बुला सकते हैं।",
      ur: "“Refer & win” آپ کو اپنا لنک دیتا ہے تاکہ آپ دوستوں کو 500 درہم کی قرعہ اندازی کے لیے دعوت دے سکیں۔",
      tl: "Binibigyan ka ng “Refer & win” ng sarili mong link para imbitahan ang mga kaibigan sa AED 500 na raffle.",
    }),
    s("settings", "nav-settings", {
      en: "“Settings” is where you update your name and contact details.",
      ar: "“Settings” هي المكان الذي تحدّث فيه اسمك وبيانات الاتصال.",
      hi: "“Settings” में आप अपना नाम और संपर्क जानकारी बदल सकते हैं।",
      ur: "“Settings” میں آپ اپنا نام اور رابطے کی معلومات بدل سکتے ہیں۔",
      tl: "Sa “Settings” mo binabago ang pangalan at contact details mo.",
    }),
    SWITCH,
  ],
  provider: [
    s("overview", "nav-overview", {
      en: "“Overview” shows new requests and upcoming jobs at a glance.",
      ar: "“Overview” تعرض الطلبات الجديدة والأعمال القادمة في لمحة.",
      hi: "“Overview” में नए अनुरोध और आने वाले काम एक नज़र में दिखते हैं।",
      ur: "“Overview” میں نئی درخواستیں اور آنے والے کام ایک نظر میں دکھائی دیتے ہیں۔",
      tl: "Ipinapakita ng “Overview” ang mga bagong request at paparating na trabaho sa isang tingin.",
    }),
    s("requests", "nav-requests", {
      en: "“Requests” is where you accept or decline what clients ask for, and chat with them on WhatsApp.",
      ar: "في “Requests” تقبل أو ترفض ما يطلبه العملاء، وتتحدث معهم عبر واتساب.",
      hi: "“Requests” में आप ग्राहकों के अनुरोध स्वीकार या अस्वीकार करते हैं और उनसे WhatsApp पर बात करते हैं।",
      ur: "“Requests” میں آپ کلائنٹس کی درخواستیں قبول یا مسترد کرتے ہیں اور ان سے WhatsApp پر بات کرتے ہیں۔",
      tl: "Sa “Requests” mo tinatanggap o tinatanggihan ang hiling ng mga kliyente, at nakikipag-chat sa kanila sa WhatsApp.",
    }),
    s("jobs", "nav-jobs", {
      en: "“Jobs” lists the work you accepted. Mark a job complete when you finish.",
      ar: "“Jobs” تعرض الأعمال التي قبلتها. علّم العمل كمكتمل عندما تنتهي.",
      hi: "“Jobs” में आपके स्वीकार किए गए काम दिखते हैं। काम पूरा होने पर उसे पूरा चिह्नित करें।",
      ur: "“Jobs” میں آپ کے قبول کیے ہوئے کام ہوتے ہیں۔ کام ختم ہونے پر اسے مکمل نشان زد کریں۔",
      tl: "Nakalista sa “Jobs” ang mga tinanggap mong trabaho. Markahan itong tapos kapag natapos mo na.",
    }),
    s("calendar", "nav-calendar", {
      en: "“Calendar” shows all your booked jobs by date.",
      ar: "“Calendar” يعرض جميع أعمالك المحجوزة حسب التاريخ.",
      hi: "“Calendar” में आपके सभी बुक किए गए काम तारीख़ के अनुसार दिखते हैं।",
      ur: "“Calendar” میں آپ کے تمام بک شدہ کام تاریخ کے حساب سے دکھائی دیتے ہیں۔",
      tl: "Ipinapakita ng “Calendar” ang lahat ng naka-book mong trabaho ayon sa petsa.",
    }),
    s("availability", "nav-availability", {
      en: "“Availability” is where you set the days and hours you can work.",
      ar: "في “Availability” تحدّد الأيام والساعات التي تستطيع العمل فيها.",
      hi: "“Availability” में आप वे दिन और घंटे तय करते हैं जब आप काम कर सकते हैं।",
      ur: "“Availability” میں آپ وہ دن اور اوقات طے کرتے ہیں جب آپ کام کر سکتے ہیں۔",
      tl: "Sa “Availability” mo itinatakda ang mga araw at oras na puwede kang magtrabaho.",
    }),
    s("messages", "nav-messages", {
      en: "“Messages” is where you chat with your clients.",
      ar: "“Messages” هي المكان الذي تتحدث فيه مع عملائك.",
      hi: "“Messages” में आप अपने ग्राहकों से बात करते हैं।",
      ur: "“Messages” میں آپ اپنے کلائنٹس سے بات کرتے ہیں۔",
      tl: "Sa “Messages” ka nakikipag-chat sa mga kliyente mo.",
    }),
    s("earnings", "nav-earnings", {
      en: "“Earnings” shows what you have earned from completed jobs.",
      ar: "“Earnings” تعرض ما كسبته من الأعمال المكتملة.",
      hi: "“Earnings” में पूरे किए गए कामों से आपकी कमाई दिखती है।",
      ur: "“Earnings” میں مکمل کیے گئے کاموں سے آپ کی کمائی دکھائی دیتی ہے۔",
      tl: "Ipinapakita ng “Earnings” ang kinita mo mula sa mga natapos na trabaho.",
    }),
    s("profile", "nav-profile", {
      en: "“Profile” is where you set your services, areas and price so clients can find you.",
      ar: "في “Profile” تحدّد خدماتك ومناطقك وسعرك ليجدك العملاء.",
      hi: "“Profile” में आप अपनी सेवाएँ, इलाक़े और कीमत तय करते हैं ताकि ग्राहक आपको ढूँढ सकें।",
      ur: "“Profile” میں آپ اپنی سروسز، علاقے اور قیمت طے کرتے ہیں تاکہ کلائنٹس آپ کو ڈھونڈ سکیں۔",
      tl: "Sa “Profile” mo itinatakda ang mga serbisyo, lugar at presyo mo para mahanap ka ng mga kliyente.",
    }),
    SWITCH,
  ],
};

export function tutorialTourForPath(pathname: string): TutorialTourId {
  if (pathname.startsWith("/dashboard/client")) return "client";
  if (pathname.startsWith("/dashboard/worker")) return "provider";
  if (pathname.startsWith("/search")) return "search";
  return "site";
}

export function tutorialCaption(tour: string, stepId: string, lang: TutorialLang): string | null {
  if (!Object.hasOwn(TUTORIAL_TOURS, tour)) return null;
  const step = TUTORIAL_TOURS[tour as TutorialTourId].find((x) => x.id === stepId);
  return step ? step.text[lang] : null;
}
