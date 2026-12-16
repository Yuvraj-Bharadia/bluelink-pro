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
export type TutorialPath =
  | "/"
  | "/search"
  | `/dashboard/client/${"overview" | "bookings" | "messages" | "favorites" | "payments" | "referrals" | "settings"}`
  | `/dashboard/worker/${"overview" | "profile" | "availability" | "requests" | "jobs" | "calendar" | "messages" | "earnings" | "reviews" | "documents" | "referrals"}`;
// `path` is the page the step lives on; the tutorial opens it by itself. `minWidth` hides a step on narrower screens.
export type TutorialStep = { id: string; target: string; text: TutorialText; path?: TutorialPath; minWidth?: number };
export type TutorialTourId = "site" | "client" | "provider";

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

type Extra = { path?: TutorialPath; minWidth?: number };
const s = (id: string, target: string, text: TutorialText, extra: Extra = {}): TutorialStep => ({ id, target, text, ...extra });
const home: Extra = { path: "/" };
const find: Extra = { path: "/search" };
const c = (page: "overview" | "bookings" | "messages" | "favorites" | "payments" | "referrals" | "settings"): Extra => ({ path: `/dashboard/client/${page}` });
const w = (page: "overview" | "profile" | "availability" | "requests" | "jobs" | "calendar" | "messages" | "earnings" | "reviews" | "documents" | "referrals"): Extra => ({ path: `/dashboard/worker/${page}` });

const switchStep = (extra: Extra) => s("switch", "dash-switch", {
  en: "Use this button to switch between booking as a client and offering services.",
  ar: "استخدم هذا الزر للتبديل بين الحجز كعميل وتقديم الخدمات.",
  hi: "इस बटन से आप ग्राहक के रूप में बुकिंग और सेवा देने के बीच बदल सकते हैं।",
  ur: "اس بٹن سے آپ کلائنٹ کے طور پر بکنگ اور سروس دینے کے درمیان بدل سکتے ہیں۔",
  tl: "Gamitin ang button na ito para lumipat sa pagitan ng pag-book bilang kliyente at pag-aalok ng serbisyo.",
}, extra);

export const TUTORIAL_TOURS: Record<TutorialTourId, TutorialStep[]> = {
  site: [
    s("find", "nav-find", {
      en: "Tap “Find a Service” to browse every service provider near you.",
      ar: "اضغط على “Find a Service” لتصفّح جميع مقدّمي الخدمات القريبين منك.",
      hi: "अपने आस-पास के सभी सेवा प्रदाताओं को देखने के लिए “Find a Service” दबाएँ।",
      ur: "اپنے قریب تمام سروس فراہم کرنے والوں کو دیکھنے کے لیے “Find a Service” دبائیں۔",
      tl: "Pindutin ang “Find a Service” para makita ang lahat ng service provider na malapit sa iyo.",
    }, { ...home, minWidth: 1024 }),
    s("become", "nav-provider", {
      en: "Do you offer a service yourself? Tap “Become a Provider” to create your free account.",
      ar: "هل تقدّم خدمة؟ اضغط على “Become a Provider” لإنشاء حسابك المجاني.",
      hi: "क्या आप खुद सेवा देते हैं? अपना मुफ़्त खाता बनाने के लिए “Become a Provider” दबाएँ।",
      ur: "کیا آپ خود کوئی سروس دیتے ہیں؟ اپنا مفت اکاؤنٹ بنانے کے لیے “Become a Provider” دبائیں۔",
      tl: "Nag-aalok ka ba ng serbisyo? Pindutin ang “Become a Provider” para gumawa ng libreng account.",
    }, { ...home, minWidth: 1024 }),
    s("refer", "nav-refer", {
      en: "“Refer & Win” gives you a personal link. Invite others for a chance to win AED 500.",
      ar: "“Refer & Win” يمنحك رابطًا خاصًا بك. ادعُ الآخرين لتحصل على فرصة للفوز بـ 500 درهم.",
      hi: "“Refer & Win” आपको अपना निजी लिंक देता है। दूसरों को बुलाएँ और 500 दिरहम जीतने का मौका पाएँ।",
      ur: "“Refer & Win” آپ کو اپنا ذاتی لنک دیتا ہے۔ دوسروں کو دعوت دیں اور 500 درہم جیتنے کا موقع پائیں۔",
      tl: "Binibigyan ka ng “Refer & Win” ng sarili mong link. Mag-imbita ng iba para magkaroon ng pagkakataong manalo ng AED 500.",
    }, { ...home, minWidth: 1024 }),
    s("home-search", "home-search", {
      en: "Type what you need help with here, such as cleaning or plumbing, then press search.",
      ar: "اكتب هنا ما تحتاج إليه، مثل التنظيف أو السباكة، ثم اضغط على بحث.",
      hi: "यहाँ लिखें कि आपको किस काम में मदद चाहिए, जैसे सफ़ाई या प्लंबिंग, फिर खोज दबाएँ।",
      ur: "یہاں لکھیں کہ آپ کو کس کام میں مدد چاہیے، جیسے صفائی یا پلمبنگ، پھر تلاش دبائیں۔",
      tl: "I-type dito ang kailangan mong tulong, gaya ng paglilinis o pagtutubero, tapos pindutin ang search.",
    }, home),
    s("home-categories", "home-categories", {
      en: "Or pick a service category to see providers who do that job.",
      ar: "أو اختر فئة خدمة لترى مقدّمي الخدمات الذين يقومون بهذا العمل.",
      hi: "या कोई सेवा श्रेणी चुनें और वह काम करने वाले प्रदाताओं को देखें।",
      ur: "یا کوئی سروس کی قسم چنیں اور وہ کام کرنے والوں کو دیکھیں۔",
      tl: "O pumili ng kategorya ng serbisyo para makita ang mga provider na gumagawa nito.",
    }, home),
    s("home-providers", "home-providers", {
      en: "These are trusted providers. Tap one to see their profile, price and reviews.",
      ar: "هؤلاء مقدّمو خدمات موثوقون. اضغط على أحدهم لترى ملفه وسعره وتقييماته.",
      hi: "ये भरोसेमंद सेवा प्रदाता हैं। किसी एक पर दबाकर उसकी प्रोफ़ाइल, कीमत और समीक्षाएँ देखें।",
      ur: "یہ قابلِ اعتماد سروس فراہم کرنے والے ہیں۔ کسی ایک کو دبا کر اس کا پروفائل، قیمت اور جائزے دیکھیں۔",
      tl: "Ito ang mga pinagkakatiwalaang provider. Pindutin ang isa para makita ang profile, presyo at mga review.",
    }, home),
    s("home-how", "home-how", {
      en: "BlueLink works in three simple steps, from finding a service to leaving a review.",
      ar: "يعمل BlueLink في ثلاث خطوات بسيطة، من العثور على خدمة إلى كتابة تقييم.",
      hi: "BlueLink तीन आसान चरणों में काम करता है, सेवा खोजने से लेकर समीक्षा लिखने तक।",
      ur: "BlueLink تین آسان مرحلوں میں کام کرتا ہے، سروس تلاش کرنے سے لے کر جائزہ لکھنے تک۔",
      tl: "Tatlong simpleng hakbang lang ang BlueLink, mula sa paghahanap ng serbisyo hanggang sa pag-iwan ng review.",
    }, home),
    s("home-join", "home-provider-cta", {
      en: "Service providers can join for free here and start receiving requests.",
      ar: "يمكن لمقدّمي الخدمات الانضمام مجانًا من هنا والبدء في استقبال الطلبات.",
      hi: "सेवा प्रदाता यहाँ से मुफ़्त में जुड़ सकते हैं और अनुरोध पाना शुरू कर सकते हैं।",
      ur: "سروس فراہم کرنے والے یہاں سے مفت شامل ہو سکتے ہیں اور درخواستیں وصول کرنا شروع کر سکتے ہیں۔",
      tl: "Dito puwedeng sumali nang libre ang mga service provider at magsimulang tumanggap ng mga request.",
    }, home),
    s("account", "header-account", {
      en: "Your account lives here: sign in, create an account or open your dashboard.",
      ar: "حسابك هنا: سجّل الدخول أو أنشئ حسابًا أو افتح لوحة التحكم.",
      hi: "आपका खाता यहाँ है: साइन इन करें, नया खाता बनाएँ या अपना डैशबोर्ड खोलें।",
      ur: "آپ کا اکاؤنٹ یہاں ہے: سائن ان کریں، نیا اکاؤنٹ بنائیں یا اپنا ڈیش بورڈ کھولیں۔",
      tl: "Nandito ang account mo: mag-sign in, gumawa ng account o buksan ang iyong dashboard.",
    }, { ...home, minWidth: 640 }),
    s("search-box", "search-box", {
      en: "This is the search page. Search by skill or keyword to narrow the list.",
      ar: "هذه صفحة البحث. ابحث بالمهارة أو بكلمة مفتاحية لتضييق القائمة.",
      hi: "यह खोज का पेज है। सूची छोटी करने के लिए कौशल या शब्द से खोजें।",
      ur: "یہ تلاش کا صفحہ ہے۔ فہرست مختصر کرنے کے لیے مہارت یا لفظ سے تلاش کریں۔",
      tl: "Ito ang pahina ng paghahanap. Maghanap gamit ang kasanayan o keyword para paikliin ang listahan.",
    }, find),
    s("search-filters", "search-filters", {
      en: "Use these buttons to filter by type of service.",
      ar: "استخدم هذه الأزرار للتصفية حسب نوع الخدمة.",
      hi: "इन बटनों से सेवा के प्रकार के अनुसार छाँटें।",
      ur: "ان بٹنوں سے سروس کی قسم کے مطابق چھانٹیں۔",
      tl: "Gamitin ang mga button na ito para i-filter ayon sa uri ng serbisyo.",
    }, find),
    s("search-results", "search-results", {
      en: "Each card is a service provider. Tap a card to see their details, price and reviews.",
      ar: "كل بطاقة تمثّل مقدّم خدمة. اضغط على البطاقة لترى التفاصيل والسعر والتقييمات.",
      hi: "हर कार्ड एक सेवा प्रदाता है। विवरण, कीमत और समीक्षाएँ देखने के लिए कार्ड दबाएँ।",
      ur: "ہر کارڈ ایک سروس فراہم کرنے والا ہے۔ تفصیل، قیمت اور جائزے دیکھنے کے لیے کارڈ دبائیں۔",
      tl: "Bawat card ay isang service provider. Pindutin ang card para makita ang detalye, presyo at mga review.",
    }, find),
    s("search-book", "search-results", {
      en: "To book, open a provider, choose the time you need, add your WhatsApp number and send the request. The provider then accepts and contacts you.",
      ar: "للحجز، افتح صفحة مقدّم الخدمة، اختر الوقت الذي تحتاجه، أضف رقم واتساب وأرسل الطلب. بعدها يقبل مقدّم الخدمة ويتواصل معك.",
      hi: "बुक करने के लिए प्रदाता को खोलें, अपना समय चुनें, अपना WhatsApp नंबर डालें और अनुरोध भेजें। फिर प्रदाता स्वीकार करके आपसे संपर्क करता है।",
      ur: "بک کرنے کے لیے فراہم کرنے والے کو کھولیں، اپنا وقت چنیں، اپنا WhatsApp نمبر لکھیں اور درخواست بھیجیں۔ پھر وہ قبول کر کے آپ سے رابطہ کرتا ہے۔",
      tl: "Para mag-book, buksan ang provider, piliin ang oras na kailangan mo, ilagay ang WhatsApp number mo at ipadala ang request. Tatanggapin ito ng provider at kokontakin ka.",
    }, find),
  ],
  client: [
    s("overview", "nav-overview", {
      en: "This is your client dashboard. “Overview” shows your upcoming bookings and requests at a glance.",
      ar: "هذه لوحة العميل. “Overview” تعرض حجوزاتك وطلباتك القادمة في لمحة.",
      hi: "यह आपका ग्राहक डैशबोर्ड है। “Overview” में आपकी आने वाली बुकिंग और अनुरोध एक नज़र में दिखते हैं।",
      ur: "یہ آپ کا کلائنٹ ڈیش بورڈ ہے۔ “Overview” میں آپ کی آنے والی بکنگ اور درخواستیں ایک نظر میں دکھائی دیتی ہیں۔",
      tl: "Ito ang client dashboard mo. Ipinapakita ng “Overview” ang mga paparating mong booking at request sa isang tingin.",
    }, c("overview")),
    s("stats", "cl-stats", {
      en: "These boxes count requests waiting for an answer, upcoming bookings, completed bookings and saved professionals.",
      ar: "هذه المربعات تعدّ الطلبات التي تنتظر الرد، والحجوزات القادمة، والحجوزات المكتملة، والمحترفين المحفوظين.",
      hi: "ये बॉक्स जवाब का इंतज़ार कर रहे अनुरोध, आने वाली बुकिंग, पूरी हुई बुकिंग और सहेजे गए पेशेवर गिनते हैं।",
      ur: "یہ خانے جواب کی منتظر درخواستیں، آنے والی بکنگ، مکمل بکنگ اور محفوظ کیے گئے پروفیشنلز گنتے ہیں۔",
      tl: "Binibilang ng mga kahong ito ang mga request na naghihintay ng sagot, paparating na booking, tapos na booking at mga na-save na propesyonal.",
    }, c("overview")),
    s("find-button", "cl-find", {
      en: "Tap “Find professionals” to search for a provider and send a request with the time you need.",
      ar: "اضغط على “Find professionals” للبحث عن مقدّم خدمة وإرسال طلب بالوقت الذي تحتاجه.",
      hi: "प्रदाता खोजने और अपने समय के साथ अनुरोध भेजने के लिए “Find professionals” दबाएँ।",
      ur: "فراہم کرنے والا تلاش کرنے اور اپنے وقت کے ساتھ درخواست بھیجنے کے لیے “Find professionals” دبائیں۔",
      tl: "Pindutin ang “Find professionals” para maghanap ng provider at magpadala ng request na may oras na kailangan mo.",
    }, c("overview")),
    s("request", "cl-request", {
      en: "You can also start a new service request from here, or check the ones you already sent.",
      ar: "يمكنك أيضًا بدء طلب خدمة جديد من هنا، أو مراجعة الطلبات التي أرسلتها.",
      hi: "आप यहाँ से भी नया सेवा अनुरोध शुरू कर सकते हैं, या पहले भेजे गए अनुरोध देख सकते हैं।",
      ur: "آپ یہاں سے بھی نئی سروس کی درخواست شروع کر سکتے ہیں، یا پہلے بھیجی ہوئی درخواستیں دیکھ سکتے ہیں۔",
      tl: "Puwede ka ring magsimula ng bagong service request dito, o tingnan ang mga naipadala mo na.",
    }, c("overview")),
    s("find", "nav-search", {
      en: "“Find professionals” in the menu opens the same search at any time.",
      ar: "“Find professionals” في القائمة يفتح البحث نفسه في أي وقت.",
      hi: "मेनू में “Find professionals” किसी भी समय वही खोज खोलता है।",
      ur: "مینو میں “Find professionals” کسی بھی وقت وہی تلاش کھولتا ہے۔",
      tl: "Binubuksan ng “Find professionals” sa menu ang parehong paghahanap anumang oras.",
    }, c("overview")),
    s("bookings", "nav-bookings", {
      en: "“Bookings” lists every request you sent and whether it was accepted.",
      ar: "“Bookings” تعرض كل طلب أرسلته وهل تم قبوله.",
      hi: "“Bookings” में आपका भेजा हर अनुरोध दिखता है और यह भी कि वह स्वीकार हुआ या नहीं।",
      ur: "“Bookings” میں آپ کی بھیجی ہوئی ہر درخواست ہوتی ہے اور یہ بھی کہ وہ قبول ہوئی یا نہیں۔",
      tl: "Nakalista sa “Bookings” ang bawat request na ipinadala mo at kung tinanggap ito.",
    }, c("bookings")),
    s("bookings-requests", "bk-requests", {
      en: "Requests still waiting for the provider appear here. Once accepted, they move to your bookings below, where you can leave a review after the job.",
      ar: "الطلبات التي ما زالت تنتظر مقدّم الخدمة تظهر هنا. بعد قبولها تنتقل إلى حجوزاتك في الأسفل، حيث يمكنك كتابة تقييم بعد انتهاء العمل.",
      hi: "जो अनुरोध अभी प्रदाता के जवाब का इंतज़ार कर रहे हैं, वे यहाँ दिखते हैं। स्वीकार होने पर वे नीचे आपकी बुकिंग में आ जाते हैं, जहाँ काम के बाद आप समीक्षा लिख सकते हैं।",
      ur: "جو درخواستیں ابھی فراہم کرنے والے کے جواب کی منتظر ہیں وہ یہاں دکھائی دیتی ہیں۔ قبول ہونے پر وہ نیچے آپ کی بکنگ میں آ جاتی ہیں، جہاں کام کے بعد آپ جائزہ لکھ سکتے ہیں۔",
      tl: "Dito lumalabas ang mga request na naghihintay pa sa provider. Kapag tinanggap, lilipat ang mga ito sa mga booking mo sa ibaba, kung saan puwede kang mag-iwan ng review pagkatapos ng trabaho.",
    }, c("bookings")),
    s("messages", "nav-messages", {
      en: "“Messages” is where you chat with your service providers.",
      ar: "“Messages” هي المكان الذي تتحدث فيه مع مقدّمي الخدمات.",
      hi: "“Messages” में आप अपने सेवा प्रदाताओं से बात करते हैं।",
      ur: "“Messages” میں آپ اپنے سروس فراہم کرنے والوں سے بات کرتے ہیں۔",
      tl: "Sa “Messages” ka nakikipag-chat sa mga service provider mo.",
    }, c("messages")),
    s("favorites", "nav-favorites", {
      en: "“Favorites” keeps the providers you saved for later.",
      ar: "“Favorites” تحفظ مقدّمي الخدمات الذين اخترتهم للرجوع إليهم لاحقًا.",
      hi: "“Favorites” में वे प्रदाता रहते हैं जिन्हें आपने बाद के लिए सहेजा है।",
      ur: "“Favorites” میں وہ فراہم کرنے والے ہوتے ہیں جنہیں آپ نے بعد کے لیے محفوظ کیا ہے۔",
      tl: "Nasa “Favorites” ang mga provider na sinave mo para sa susunod.",
    }, c("favorites")),
    s("payments", "nav-payments", {
      en: "“Payments” keeps a record of the payments for your bookings.",
      ar: "“Payments” تحفظ سجلًا بمدفوعات حجوزاتك.",
      hi: "“Payments” में आपकी बुकिंग के भुगतानों का रिकॉर्ड रहता है।",
      ur: "“Payments” میں آپ کی بکنگ کی ادائیگیوں کا ریکارڈ رہتا ہے۔",
      tl: "Nasa “Payments” ang talaan ng mga bayad para sa mga booking mo.",
    }, c("payments")),
    s("referrals", "nav-referrals", {
      en: "“Refer & win” gives you your own link to invite friends into the AED 500 draw.",
      ar: "“Refer & win” يعطيك رابطك الخاص لدعوة أصدقائك إلى سحب 500 درهم.",
      hi: "“Refer & win” आपको अपना लिंक देता है, जिससे आप दोस्तों को 500 दिरहम के ड्रॉ के लिए बुला सकते हैं।",
      ur: "“Refer & win” آپ کو اپنا لنک دیتا ہے تاکہ آپ دوستوں کو 500 درہم کی قرعہ اندازی کے لیے دعوت دے سکیں۔",
      tl: "Binibigyan ka ng “Refer & win” ng sarili mong link para imbitahan ang mga kaibigan sa AED 500 na raffle.",
    }, c("referrals")),
    s("settings", "nav-settings", {
      en: "“Settings” is where you update your name and contact details.",
      ar: "“Settings” هي المكان الذي تحدّث فيه اسمك وبيانات الاتصال.",
      hi: "“Settings” में आप अपना नाम और संपर्क जानकारी बदल सकते हैं।",
      ur: "“Settings” میں آپ اپنا نام اور رابطے کی معلومات بدل سکتے ہیں۔",
      tl: "Sa “Settings” mo binabago ang pangalan at contact details mo.",
    }, c("settings")),
    switchStep(c("settings")),
  ],
  provider: [
    s("overview", "nav-overview", {
      en: "This is your service provider dashboard. “Overview” shows new requests and upcoming jobs at a glance.",
      ar: "هذه لوحة مقدّم الخدمة. “Overview” تعرض الطلبات الجديدة والأعمال القادمة في لمحة.",
      hi: "यह आपका सेवा प्रदाता डैशबोर्ड है। “Overview” में नए अनुरोध और आने वाले काम एक नज़र में दिखते हैं।",
      ur: "یہ آپ کا سروس فراہم کرنے والے کا ڈیش بورڈ ہے۔ “Overview” میں نئی درخواستیں اور آنے والے کام ایک نظر میں دکھائی دیتے ہیں۔",
      tl: "Ito ang dashboard mo bilang service provider. Ipinapakita ng “Overview” ang mga bagong request at paparating na trabaho sa isang tingin.",
    }, w("overview")),
    s("stats", "ov-stats", {
      en: "These boxes show requests waiting for your answer, scheduled jobs, completed jobs and your rating.",
      ar: "هذه المربعات تعرض الطلبات التي تنتظر ردّك، والأعمال المجدولة، والأعمال المكتملة، وتقييمك.",
      hi: "ये बॉक्स आपके जवाब का इंतज़ार कर रहे अनुरोध, तय किए गए काम, पूरे हुए काम और आपकी रेटिंग दिखाते हैं।",
      ur: "یہ خانے آپ کے جواب کی منتظر درخواستیں، طے شدہ کام، مکمل کام اور آپ کی ریٹنگ دکھاتے ہیں۔",
      tl: "Ipinapakita ng mga kahong ito ang mga request na naghihintay ng sagot mo, naka-iskedyul na trabaho, tapos na trabaho at rating mo.",
    }, w("overview")),
    s("profile", "nav-profile", {
      en: "First, set up your profile. This is what clients see before they book you. Let's fill it in step by step.",
      ar: "أولًا، جهّز ملفك الشخصي. هذا ما يراه العملاء قبل أن يحجزوك. لنملأه خطوة بخطوة.",
      hi: "सबसे पहले अपनी प्रोफ़ाइल बनाएँ। बुक करने से पहले ग्राहक यही देखते हैं। आइए इसे एक-एक कदम भरें।",
      ur: "سب سے پہلے اپنا پروفائل بنائیں۔ بک کرنے سے پہلے کلائنٹس یہی دیکھتے ہیں۔ آئیں اسے قدم بہ قدم بھریں۔",
      tl: "Una, ayusin ang profile mo. Ito ang nakikita ng mga kliyente bago ka nila i-book. Punan natin ito nang paisa-isa.",
    }, w("profile")),
    s("pf-personal", "pf-personal", {
      en: "Enter your full name and your phone number here.",
      ar: "اكتب اسمك الكامل ورقم هاتفك هنا.",
      hi: "यहाँ अपना पूरा नाम और फ़ोन नंबर लिखें।",
      ur: "یہاں اپنا پورا نام اور فون نمبر لکھیں۔",
      tl: "Ilagay dito ang buong pangalan at numero ng telepono mo.",
    }, w("profile")),
    s("pf-bio", "pf-bio", {
      en: "Write a short description of yourself: what work you do and how much experience you have.",
      ar: "اكتب وصفًا قصيرًا عن نفسك: ما العمل الذي تقوم به وكم لديك من الخبرة.",
      hi: "अपने बारे में छोटा विवरण लिखें: आप क्या काम करते हैं और आपको कितना अनुभव है।",
      ur: "اپنے بارے میں مختصر تعارف لکھیں: آپ کیا کام کرتے ہیں اور آپ کو کتنا تجربہ ہے۔",
      tl: "Sumulat ng maikling paglalarawan tungkol sa sarili mo: anong trabaho ang ginagawa mo at gaano kahaba ang karanasan mo.",
    }, w("profile")),
    s("pf-rates", "pf-rates", {
      en: "Set your price per hour or per day in AED, your years of experience and the languages you speak.",
      ar: "حدّد سعرك بالساعة أو باليوم بالدرهم، وسنوات خبرتك، واللغات التي تتحدثها.",
      hi: "अपनी प्रति घंटा या प्रति दिन की कीमत दिरहम में, अपने अनुभव के साल और जो भाषाएँ आप बोलते हैं, वे भरें।",
      ur: "اپنی فی گھنٹہ یا فی دن قیمت درہم میں، اپنے تجربے کے سال اور جو زبانیں آپ بولتے ہیں وہ لکھیں۔",
      tl: "Ilagay ang presyo mo kada oras o kada araw sa AED, ilang taon ang karanasan mo at ang mga wikang sinasalita mo.",
    }, w("profile")),
    s("pf-services", "pf-services", {
      en: "Choose every service you offer. Tap a service to select it and tap again to remove it. Clients find you through these.",
      ar: "اختر كل خدمة تقدّمها. اضغط على الخدمة لاختيارها واضغط مرة أخرى لإزالتها. العملاء يجدونك من خلالها.",
      hi: "आप जो भी सेवाएँ देते हैं, वे सब चुनें। चुनने के लिए सेवा पर दबाएँ और हटाने के लिए दोबारा दबाएँ। ग्राहक इन्हीं से आपको ढूँढते हैं।",
      ur: "آپ جو بھی سروسز دیتے ہیں وہ سب چنیں۔ چننے کے لیے سروس کو دبائیں اور ہٹانے کے لیے دوبارہ دبائیں۔ کلائنٹس انہی سے آپ کو ڈھونڈتے ہیں۔",
      tl: "Piliin ang lahat ng serbisyong inaalok mo. Pindutin ang serbisyo para piliin at pindutin ulit para alisin. Dito ka nahahanap ng mga kliyente.",
    }, w("profile")),
    s("pf-custom", "pf-custom", {
      en: "Can't find your skill in the list? Type it here and press the plus button to add it.",
      ar: "لم تجد مهارتك في القائمة؟ اكتبها هنا واضغط على زر الإضافة.",
      hi: "सूची में अपना कौशल नहीं मिला? उसे यहाँ लिखें और जोड़ने के लिए प्लस बटन दबाएँ।",
      ur: "فہرست میں اپنی مہارت نہیں ملی؟ اسے یہاں لکھیں اور شامل کرنے کے لیے پلس بٹن دبائیں۔",
      tl: "Wala sa listahan ang kasanayan mo? I-type ito dito at pindutin ang plus button para idagdag.",
    }, w("profile")),
    s("pf-whatsapp", "pf-whatsapp", {
      en: "Add your WhatsApp number. Turn on the switch if you want clients to see it on your profile.",
      ar: "أضف رقم واتساب الخاص بك. شغّل المفتاح إذا أردت أن يراه العملاء في ملفك.",
      hi: "अपना WhatsApp नंबर डालें। अगर आप चाहते हैं कि ग्राहक इसे आपकी प्रोफ़ाइल पर देखें तो स्विच चालू करें।",
      ur: "اپنا WhatsApp نمبر لکھیں۔ اگر آپ چاہتے ہیں کہ کلائنٹس اسے آپ کے پروفائل پر دیکھیں تو سوئچ آن کریں۔",
      tl: "Ilagay ang WhatsApp number mo. I-on ang switch kung gusto mong makita ito ng mga kliyente sa profile mo.",
    }, w("profile")),
    s("pf-areas", "pf-areas", {
      en: "Add the areas where you work. Type the area name, tap “Use my location”, set how many kilometres you travel, then tap “Add area”.",
      ar: "أضف المناطق التي تعمل فيها. اكتب اسم المنطقة، اضغط على “Use my location”، حدّد كم كيلومترًا تتنقل، ثم اضغط على “Add area”.",
      hi: "जिन इलाक़ों में आप काम करते हैं, वे जोड़ें। इलाक़े का नाम लिखें, “Use my location” दबाएँ, बताएँ कि आप कितने किलोमीटर तक जाते हैं, फिर “Add area” दबाएँ।",
      ur: "جن علاقوں میں آپ کام کرتے ہیں وہ شامل کریں۔ علاقے کا نام لکھیں، “Use my location” دبائیں، بتائیں کہ آپ کتنے کلومیٹر تک جاتے ہیں، پھر “Add area” دبائیں۔",
      tl: "Idagdag ang mga lugar kung saan ka nagtatrabaho. I-type ang pangalan ng lugar, pindutin ang “Use my location”, ilagay kung ilang kilometro ang kaya mong puntahan, tapos pindutin ang “Add area”.",
    }, w("profile")),
    s("pf-save", "pf-save", {
      en: "When you finish, press “Save profile” to keep your changes.",
      ar: "عندما تنتهي، اضغط على “Save profile” لحفظ تغييراتك.",
      hi: "पूरा होने पर अपने बदलाव सहेजने के लिए “Save profile” दबाएँ।",
      ur: "مکمل ہونے پر اپنی تبدیلیاں محفوظ کرنے کے لیے “Save profile” دبائیں۔",
      tl: "Kapag tapos ka na, pindutin ang “Save profile” para ma-save ang mga binago mo.",
    }, w("profile")),
    s("availability", "nav-availability", {
      en: "Next, “Availability”. This is where you tell clients which days and hours you can work.",
      ar: "بعد ذلك “Availability”. هنا تخبر العملاء بالأيام والساعات التي تستطيع العمل فيها.",
      hi: "अब “Availability”। यहाँ आप ग्राहकों को बताते हैं कि आप किन दिनों और घंटों में काम कर सकते हैं।",
      ur: "اب “Availability”۔ یہاں آپ کلائنٹس کو بتاتے ہیں کہ آپ کن دنوں اور اوقات میں کام کر سکتے ہیں۔",
      tl: "Sunod, ang “Availability”. Dito mo sinasabi sa mga kliyente kung anong mga araw at oras ka puwedeng magtrabaho.",
    }, w("availability")),
    s("av-weekly", "av-weekly", {
      en: "Choose a day, a start time and an end time, then press “Add”. Repeat this for every day you work.",
      ar: "اختر يومًا ووقت البداية ووقت النهاية، ثم اضغط على “Add”. كرّر ذلك لكل يوم تعمل فيه.",
      hi: "एक दिन, शुरू होने का समय और ख़त्म होने का समय चुनें, फिर “Add” दबाएँ। जिस-जिस दिन आप काम करते हैं, उसके लिए यह दोहराएँ।",
      ur: "ایک دن، شروع کا وقت اور ختم کا وقت چنیں، پھر “Add” دبائیں۔ جس جس دن آپ کام کرتے ہیں اس کے لیے یہ دہرائیں۔",
      tl: "Pumili ng araw, oras ng simula at oras ng tapos, tapos pindutin ang “Add”. Ulitin ito sa bawat araw na nagtatrabaho ka.",
    }, w("availability")),
    s("av-blocked", "av-blocked", {
      en: "Busy or away on a certain day? Block that date here so clients know you are not available.",
      ar: "مشغول أو مسافر في يوم معيّن؟ احجب ذلك التاريخ هنا ليعرف العملاء أنك غير متاح.",
      hi: "किसी दिन व्यस्त हैं या बाहर हैं? वह तारीख़ यहाँ ब्लॉक करें ताकि ग्राहकों को पता रहे कि आप उपलब्ध नहीं हैं।",
      ur: "کسی دن مصروف ہیں یا باہر ہیں؟ وہ تاریخ یہاں بلاک کریں تاکہ کلائنٹس کو پتا ہو کہ آپ دستیاب نہیں ہیں۔",
      tl: "Abala ka o wala sa isang araw? I-block ang petsang iyon dito para malaman ng mga kliyente na hindi ka available.",
    }, w("availability")),
    s("requests", "nav-requests", {
      en: "“Requests” is where you accept or decline what clients ask for, and chat with them on WhatsApp.",
      ar: "في “Requests” تقبل أو ترفض ما يطلبه العملاء، وتتحدث معهم عبر واتساب.",
      hi: "“Requests” में आप ग्राहकों के अनुरोध स्वीकार या अस्वीकार करते हैं और उनसे WhatsApp पर बात करते हैं।",
      ur: "“Requests” میں آپ کلائنٹس کی درخواستیں قبول یا مسترد کرتے ہیں اور ان سے WhatsApp پر بات کرتے ہیں۔",
      tl: "Sa “Requests” mo tinatanggap o tinatanggihan ang hiling ng mga kliyente, at nakikipag-chat sa kanila sa WhatsApp.",
    }, w("requests")),
    s("jobs", "nav-jobs", {
      en: "“Jobs” lists the work you accepted. Mark a job complete when you finish.",
      ar: "“Jobs” تعرض الأعمال التي قبلتها. علّم العمل كمكتمل عندما تنتهي.",
      hi: "“Jobs” में आपके स्वीकार किए गए काम दिखते हैं। काम पूरा होने पर उसे पूरा चिह्नित करें।",
      ur: "“Jobs” میں آپ کے قبول کیے ہوئے کام ہوتے ہیں۔ کام ختم ہونے پر اسے مکمل نشان زد کریں۔",
      tl: "Nakalista sa “Jobs” ang mga tinanggap mong trabaho. Markahan itong tapos kapag natapos mo na.",
    }, w("jobs")),
    s("calendar", "nav-calendar", {
      en: "“Calendar” shows all your booked jobs by date.",
      ar: "“Calendar” يعرض جميع أعمالك المحجوزة حسب التاريخ.",
      hi: "“Calendar” में आपके सभी बुक किए गए काम तारीख़ के अनुसार दिखते हैं।",
      ur: "“Calendar” میں آپ کے تمام بک شدہ کام تاریخ کے حساب سے دکھائی دیتے ہیں۔",
      tl: "Ipinapakita ng “Calendar” ang lahat ng naka-book mong trabaho ayon sa petsa.",
    }, w("calendar")),
    s("cal-actions", "cal-actions", {
      en: "Add jobs you got outside BlueLink, or block time, so your calendar always stays correct.",
      ar: "أضف الأعمال التي حصلت عليها خارج BlueLink، أو احجب وقتًا، ليبقى تقويمك صحيحًا دائمًا.",
      hi: "BlueLink के बाहर मिले काम जोड़ें या समय ब्लॉक करें, ताकि आपका कैलेंडर हमेशा सही रहे।",
      ur: "BlueLink سے باہر ملنے والے کام شامل کریں یا وقت بلاک کریں، تاکہ آپ کا کیلنڈر ہمیشہ درست رہے۔",
      tl: "Idagdag ang mga trabahong nakuha mo sa labas ng BlueLink, o mag-block ng oras, para laging tama ang kalendaryo mo.",
    }, w("calendar")),
    s("messages", "nav-messages", {
      en: "“Messages” is where you chat with your clients.",
      ar: "“Messages” هي المكان الذي تتحدث فيه مع عملائك.",
      hi: "“Messages” में आप अपने ग्राहकों से बात करते हैं।",
      ur: "“Messages” میں آپ اپنے کلائنٹس سے بات کرتے ہیں۔",
      tl: "Sa “Messages” ka nakikipag-chat sa mga kliyente mo.",
    }, w("messages")),
    s("earnings", "nav-earnings", {
      en: "“Earnings” shows what you have earned from completed jobs.",
      ar: "“Earnings” تعرض ما كسبته من الأعمال المكتملة.",
      hi: "“Earnings” में पूरे किए गए कामों से आपकी कमाई दिखती है।",
      ur: "“Earnings” میں مکمل کیے گئے کاموں سے آپ کی کمائی دکھائی دیتی ہے۔",
      tl: "Ipinapakita ng “Earnings” ang kinita mo mula sa mga natapos na trabaho.",
    }, w("earnings")),
    s("reviews", "nav-reviews", {
      en: "“Reviews” shows the ratings and comments your clients gave you.",
      ar: "“Reviews” تعرض التقييمات والتعليقات التي كتبها عملاؤك.",
      hi: "“Reviews” में आपके ग्राहकों की दी हुई रेटिंग और टिप्पणियाँ दिखती हैं।",
      ur: "“Reviews” میں آپ کے کلائنٹس کی دی ہوئی ریٹنگ اور تبصرے دکھائی دیتے ہیں۔",
      tl: "Ipinapakita ng “Reviews” ang mga rating at komentong ibinigay ng mga kliyente mo.",
    }, w("reviews")),
    s("documents", "nav-documents", {
      en: "“Verification” is where you upload your documents so our team can check them and mark you as verified.",
      ar: "في “Verification” ترفع مستنداتك ليراجعها فريقنا ويضع عليك علامة موثّق.",
      hi: "“Verification” में आप अपने दस्तावेज़ अपलोड करते हैं ताकि हमारी टीम उन्हें जाँचकर आपको सत्यापित कर सके।",
      ur: "“Verification” میں آپ اپنی دستاویزات اپلوڈ کرتے ہیں تاکہ ہماری ٹیم انہیں جانچ کر آپ کو تصدیق شدہ قرار دے سکے۔",
      tl: "Sa “Verification” mo ina-upload ang mga dokumento mo para masuri ng team namin at mamarkahan kang verified.",
    }, w("documents")),
    s("referrals", "nav-referrals", {
      en: "“Refer & win” gives you your own link. Invite other service providers for a chance to win AED 500.",
      ar: "“Refer & win” يعطيك رابطك الخاص. ادعُ مقدّمي خدمات آخرين لتحصل على فرصة للفوز بـ 500 درهم.",
      hi: "“Refer & win” आपको अपना लिंक देता है। दूसरे सेवा प्रदाताओं को बुलाएँ और 500 दिरहम जीतने का मौका पाएँ।",
      ur: "“Refer & win” آپ کو اپنا لنک دیتا ہے۔ دوسرے سروس فراہم کرنے والوں کو دعوت دیں اور 500 درہم جیتنے کا موقع پائیں۔",
      tl: "Binibigyan ka ng “Refer & win” ng sarili mong link. Mag-imbita ng ibang service provider para magkaroon ng pagkakataong manalo ng AED 500.",
    }, w("referrals")),
    switchStep(w("referrals")),
  ],
};

export function tutorialTourForPath(pathname: string): TutorialTourId {
  if (pathname.startsWith("/dashboard/client")) return "client";
  if (pathname.startsWith("/dashboard/worker")) return "provider";
  return "site";
}

export function tutorialCaption(tour: string, stepId: string, lang: TutorialLang): string | null {
  if (!Object.hasOwn(TUTORIAL_TOURS, tour)) return null;
  const step = TUTORIAL_TOURS[tour as TutorialTourId].find((x) => x.id === stepId);
  return step ? step.text[lang] : null;
}
