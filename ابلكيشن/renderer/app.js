"use strict";
/* Call Copilot — local-first. Keys live only in this browser's localStorage. */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem("cc_" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { localStorage.setItem("cc_" + k, JSON.stringify(v)); }
};

const I18N = {
  ar: { appName:"مساعد المكالمات اللحظي", navSession:"الجلسة", navProfile:"البروفايل", navHistory:"السجل",
    navSettings:"الإعدادات", timer:"المؤقت", langPair:"زوج اللغات", status:"الحالة", volume:"مستوى الصوت",
    demoSession:"جلسة تجريبية", startCall:"ابدأ الالتقاط", endCall:"إنهاء الجلسة",
    tabCustomer:"كلام العميل", tabReply:"الرد", customerSays:"العميل بيقول", translation:"الترجمة",
    stallPhrases:"ردود كسب وقت فورية", suggestedReply:"الرد المقترح", copy:"نسخ", alternatives:"بدائل",
    imSpeaking:"أنا بتكلم", holdToTalk:"اضغط واتكلم — بيوقف معالجة كلام العميل",
    whoSpeaks:"مين بيتكلم؟", customer:"العميل", me:"أنا",
    captureHint:"الالتقاط: اختار تاب المكالمة وفعّل «مشاركة صوت التاب»، والمايك لصوتك انت.",
    callSummary:"ملخص الجلسة", tasks:"المهام", fullTranscript:"النص الكامل",
    profileTitle:"بروفايل الشغل", profileHint:"الردود بتتبني على البريف ده. املاه مرة واحدة واحفظه كبروفايل.",
    fName:"الاسم", fJob:"الوظيفة", fField:"المجال", fTone:"نبرة الكلام",
    fProducts:"المنتجات / الخدمات", fPrices:"الأسعار", fForbidden:"ممنوعات (حاجات متتقالش أبدًا)",
    fFaq:"أسئلة متكررة وإجاباتها", saveProfile:"حفظ البروفايل", newProfile:"بروفايل جديد", deleteProfile:"حذف",
    historyTitle:"سجل المكالمات", settingsTitle:"الإعدادات — مزود الذكاء الاصطناعي",
    keyHint:"المفتاح بيتحفظ لوكال على جهازك بس (localStorage) ومبيتبعتش لأي مكان غير مزود الخدمة نفسه. مش موجود في الكود ولا بيترفع على GitHub.",
    provider:"المزود", model:"الموديل", apiKey:"مفتاح الـ API", customerLang:"لغة العميل", myLang:"لغتي",
    replyKey:"مفتاح توليد الردود (OpenAI أو Gemini) — اختياري لو مزود التفريغ مختلف",
    replyProvider:"مزود الردود", saveSettings:"حفظ الإعدادات", testConnection:"اختبر الاتصال",
    providerNotes:"ملاحظات المزودين" },
  en: { appName:"Live Call Copilot", navSession:"Session", navProfile:"Profile", navHistory:"History",
    navSettings:"Settings", timer:"Timer", langPair:"Languages", status:"Status", volume:"Audio level",
    demoSession:"Demo session", startCall:"Start capture", endCall:"End session",
    tabCustomer:"Customer", tabReply:"Reply", customerSays:"Customer is saying", translation:"Translation",
    stallPhrases:"Instant stall phrases", suggestedReply:"Suggested reply", copy:"Copy", alternatives:"Alternatives",
    imSpeaking:"I'm speaking", holdToTalk:"Hold while you talk — pauses customer processing",
    whoSpeaks:"Who is speaking?", customer:"Customer", me:"Me",
    captureHint:"Capture: pick the call tab and enable “Share tab audio”; your mic is your voice.",
    callSummary:"Session summary", tasks:"Tasks", fullTranscript:"Full transcript",
    profileTitle:"Work profile", profileHint:"Replies are built on this brief. Fill it once and save it as a profile.",
    fName:"Name", fJob:"Job", fField:"Field", fTone:"Tone",
    fProducts:"Products / services", fPrices:"Prices", fForbidden:"Never say",
    fFaq:"Frequent questions & answers", saveProfile:"Save profile", newProfile:"New profile", deleteProfile:"Delete",
    historyTitle:"Call history", settingsTitle:"Settings — AI provider",
    keyHint:"Your key is stored only in this browser (localStorage) and sent only to the provider itself. It is never in the code or on GitHub.",
    provider:"Provider", model:"Model", apiKey:"API key", customerLang:"Customer language", myLang:"My language",
    replyKey:"Reply-generation key (OpenAI or Gemini) — optional if transcription provider differs",
    replyProvider:"Reply provider", saveSettings:"Save settings", testConnection:"Test connection",
    providerNotes:"Provider notes" }
};
let uiLang = store.get("uiLang", "ar");
function applyLang() {
  document.documentElement.lang = uiLang;
  document.documentElement.dir = uiLang === "ar" ? "rtl" : "ltr";
  $$("[data-i18n]").forEach(el => { const v = I18N[uiLang][el.dataset.i18n]; if (v) el.textContent = v; });
  $("#langToggle").textContent = uiLang === "ar" ? "EN" : "عربي";
  renderStall(); updateModeBadge(); updateLangPair();
}
$("#langToggle").onclick = () => { uiLang = uiLang === "ar" ? "en" : "ar"; store.set("uiLang", uiLang); applyLang(); };

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add("hidden"), 2600);
}

/* ---------- navigation ---------- */
$$("#mainNav .navbtn").forEach(b => b.onclick = () => showView(b.dataset.view));
function showView(name) {
  $$("#mainNav .navbtn").forEach(b => b.classList.toggle("active", b.dataset.view === name));
  $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
  if (name === "history") renderHistory();
}
$$("#mobileTabs .mtab").forEach(b => b.onclick = () => {
  $$("#mobileTabs .mtab").forEach(x => x.classList.toggle("active", x === b));
  $$(".col[data-pane]").forEach(c => c.classList.toggle("pane-active", c.dataset.pane === b.dataset.tab));
});
document.querySelector('.col[data-pane="customer"]').classList.add("pane-active");

/* ---------- settings ---------- */
const MODELS = {
  deepgram: ["nova-3", "nova-2", "enhanced"],
  openai: ["gpt-4o-mini", "gpt-4o", "whisper-1"],
  gemini: ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro"],
  elevenlabs: ["scribe_v1"]
};
let settings = store.get("settings", { provider:"deepgram", model:"nova-3", key:"",
  customerLang:"en", myLang:"ar", replyProvider:"openai", replyKey:"" });
function fillModels() {
  const p = $("#st_provider").value;
  $("#st_model").innerHTML = MODELS[p].map(m => `<option>${m}</option>`).join("");
  if (MODELS[p].includes(settings.model)) $("#st_model").value = settings.model;
}
function loadSettingsUI() {
  $("#st_provider").value = settings.provider; fillModels();
  $("#st_key").value = settings.key || "";
  $("#st_customerLang").value = settings.customerLang;
  $("#st_myLang").value = settings.myLang;
  $("#st_replyProvider").value = settings.replyProvider;
  $("#st_replyKey").value = settings.replyKey || "";
}
$("#st_provider").onchange = fillModels;
$("#btnSaveSettings").onclick = () => {
  settings = { provider:$("#st_provider").value, model:$("#st_model").value,
    key:$("#st_key").value.trim(), customerLang:$("#st_customerLang").value,
    myLang:$("#st_myLang").value, replyProvider:$("#st_replyProvider").value,
    replyKey:$("#st_replyKey").value.trim() };
  store.set("settings", settings);
  $("#settingsSaved").classList.remove("hidden");
  setTimeout(() => $("#settingsSaved").classList.add("hidden"), 2000);
  updateModeBadge(); updateLangPair(); toast(uiLang === "ar" ? "اتحفظت الإعدادات لوكال" : "Settings saved locally");
};
function updateModeBadge() {
  const live = !!(settings.key || settings.replyKey);
  const b = $("#modeBadge");
  b.textContent = live ? (uiLang === "ar" ? "وضع حقيقي — مفتاح محفوظ" : "Live — key saved")
                       : (uiLang === "ar" ? "وضع الديمو" : "Demo mode");
  b.className = "badge " + (live ? "badge-live" : "badge-demo");
}
const LANG_NAMES = { en:"EN", ar:"عربي", fr:"FR", de:"DE", es:"ES", it:"IT" };
function updateLangPair() {
  $("#langPairLabel").textContent = `${LANG_NAMES[settings.customerLang]} ← ${LANG_NAMES[settings.myLang]}`;
}
$("#btnTest").onclick = async () => {
  const box = $("#testResult"); box.classList.remove("hidden", "test-ok", "test-bad");
  const provider = $("#st_provider").value, key = $("#st_key").value.trim();
  if (!key) { box.classList.add("test-bad");
    box.textContent = uiLang === "ar" ? "حط المفتاح الأول وبعدين اختبر." : "Enter a key first."; return; }
  box.textContent = uiLang === "ar" ? "بيختبر الاتصال…" : "Testing…";
  try {
    let ok = false, detail = "";
    if (provider === "openai") {
      const r = await fetch("https://api.openai.com/v1/models", { headers:{ Authorization:"Bearer " + key } });
      ok = r.ok; detail = "HTTP " + r.status;
    } else if (provider === "gemini") {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?key=" + encodeURIComponent(key));
      ok = r.ok; detail = "HTTP " + r.status;
    } else if (provider === "elevenlabs") {
      const r = await fetch("https://api.elevenlabs.io/v1/user", { headers:{ "xi-api-key": key } });
      ok = r.ok; detail = "HTTP " + r.status;
    } else if (provider === "deepgram") {
      const r = await fetch("https://api.deepgram.com/v1/projects", { headers:{ Authorization:"Token " + key } });
      ok = r.ok; detail = "HTTP " + r.status;
    }
    box.classList.add(ok ? "test-ok" : "test-bad");
    box.textContent = ok ? `✓ ${provider} — الاتصال شغال (${detail})`
                         : `✗ ${provider} — الاتصال فشل (${detail}). اتأكد من المفتاح.`;
  } catch (e) {
    box.classList.add("test-bad");
    box.textContent = "✗ " + (uiLang === "ar" ? "معرفش يوصل للمزود: " : "Could not reach provider: ") + e.message;
  }
};

/* ---------- profiles ---------- */
let profiles = store.get("profiles", []);
let activeProfileId = store.get("activeProfileId", null);
const PF = ["name","job","field","tone","products","prices","forbidden","faq"];
function blankProfile() { return { id:"p"+Date.now(), name:"", job:"", field:"", tone:"", products:"", prices:"", forbidden:"", faq:"" }; }
if (!profiles.length) {
  const demo = blankProfile();
  Object.assign(demo, { name:"محمد", job:"مندوب مبيعات", field:"خدمات أتمتة ومواقع للشركات",
    tone:"ودودة واحترافية، جمل قصيرة وواضحة",
    products:"منصة أتمتة عربية، مواقع ومتاجر إلكترونية، أنظمة حجز للعيادات",
    prices:"الموقع يبدأ من 15,900 جنيه، الأتمتة حسب حجم الشغل",
    forbidden:"متوعدش بنتائج مضمونة، متقولش سعر نهائي قبل فهم الاحتياج",
    faq:"س: التنفيذ بياخد قد إيه؟ ج: من أسبوعين لأربعة حسب الحجم.\nس: فيه دعم بعد التسليم؟ ج: أيوه، دعم وصيانة شهرية." });
  profiles = [demo]; activeProfileId = demo.id;
  store.set("profiles", profiles); store.set("activeProfileId", activeProfileId);
}
function currentProfile() { return profiles.find(p => p.id === activeProfileId) || profiles[0]; }
function renderProfileSelect() {
  $("#profileSelect").innerHTML = profiles.map(p =>
    `<option value="${p.id}" ${p.id===activeProfileId?"selected":""}>${(p.name||"بروفايل") + (p.field ? " — " + p.field : "")}</option>`).join("");
}
function loadProfileUI() { const p = currentProfile(); PF.forEach(f => $("#pf_"+f).value = p[f] || ""); renderProfileSelect(); }
$("#profileSelect").onchange = e => { activeProfileId = e.target.value; store.set("activeProfileId", activeProfileId); loadProfileUI(); };
$("#btnSaveProfile").onclick = () => {
  const p = currentProfile(); PF.forEach(f => p[f] = $("#pf_"+f).value.trim());
  store.set("profiles", profiles); renderProfileSelect();
  $("#profileSaved").classList.remove("hidden");
  setTimeout(() => $("#profileSaved").classList.add("hidden"), 2000);
  toast(uiLang === "ar" ? "اتحفظ البروفايل" : "Profile saved");
};
$("#btnNewProfile").onclick = () => {
  const p = blankProfile(); profiles.push(p); activeProfileId = p.id;
  store.set("profiles", profiles); store.set("activeProfileId", activeProfileId); loadProfileUI();
};
$("#btnDeleteProfile").onclick = () => {
  if (profiles.length <= 1) { toast(uiLang === "ar" ? "لازم يفضل بروفايل واحد على الأقل" : "Keep at least one profile"); return; }
  profiles = profiles.filter(p => p.id !== activeProfileId);
  activeProfileId = profiles[0].id;
  store.set("profiles", profiles); store.set("activeProfileId", activeProfileId); loadProfileUI();
};

/* ---------- stall phrases ---------- */
const STALL = [
  { en:"That's a great question — let me check that for you right away.", ar:"سؤال ممتاز، خليني أتأكد لك منه دلوقتي.", pron:"ذاتس أ جريت كويستشن، ليت مي تشيك ذات فور يو رايت أواي" },
  { en:"One moment please, I'm pulling up your details.", ar:"لحظة واحدة، بجيب بياناتك.", pron:"وان مومنت بليز، آيم بولينج أب يور ديتيلز" },
  { en:"Just to make sure I understood you correctly…", ar:"عشان أتأكد إني فهمتك صح…", pron:"جاست تو ميك شور آي أندرستود يو كوريكتلي" },
  { en:"Let me confirm that with my team and get back to you.", ar:"خليني أأكد ده مع الفريق وأرجع لك.", pron:"ليت مي كونفيرم ذات وذ ماي تيم آند جيت باك تو يو" },
  { en:"Could you repeat that last part, please?", ar:"ممكن تعيد آخر جزء؟", pron:"كود يو ريبيت ذات لاست بارت بليز؟" },
  { en:"Absolutely, we can definitely look into that.", ar:"أكيد، نقدر نشوف الموضوع ده.", pron:"أبسولوتلي، وي كان ديفينيتلي لوك إنتو ذات" }
];
function renderStall() {
  $("#stallList").innerHTML = STALL.map((s,i) =>
    `<button class="stall" data-i="${i}">${s.en}<small>${s.ar}</small></button>`).join("");
  $$("#stallList .stall").forEach(b => b.onclick = () => {
    const s = STALL[+b.dataset.i];
    showReply({ main:s.en, meaning:s.ar, pron:s.pron, alts:[] });
  });
}

/* ---------- reply card ---------- */
function showReply(r) {
  $("#replyMain").textContent = r.main || "—";
  $("#replyMeaning").textContent = r.meaning || "";
  $("#replyPron").textContent = r.pron ? "🗣 " + r.pron : "";
  $("#replyAlts").innerHTML = (r.alts || []).map(a =>
    `<button class="alt" dir="auto">${a}</button>`).join("");
  $$("#replyAlts .alt").forEach(b => b.onclick = () => {
    const cur = $("#replyMain").textContent;
    $("#replyMain").textContent = b.textContent; b.textContent = cur;
  });
}
$("#btnCopy").onclick = () => copyText($("#replyMain").textContent);
function copyText(t) {
  if (!t || t === "—") return;
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
    .then(() => toast(uiLang === "ar" ? "اتنسخ الرد" : "Reply copied"))
    .catch(() => toast(t));
}

/* ---------- session state ---------- */
let session = null; // {startedAt, utterances:[{who,text,translation}], demo, timers:[]}
let timerInt = null;
function setStatus(text, cls) { const s = $("#sessionStatus"); s.textContent = text; s.className = "sb-value " + (cls||""); }
function startTimer() {
  const t0 = Date.now();
  timerInt = setInterval(() => {
    const s = Math.floor((Date.now()-t0)/1000);
    $("#timer").textContent = String(Math.floor(s/60)).padStart(2,"0") + ":" + String(s%60).padStart(2,"0");
  }, 500);
}
function beginSession(demo) {
  session = { startedAt:new Date().toISOString(), utterances:[], demo:!!demo, timers:[] };
  $("#transcript").innerHTML = ""; $("#partial").textContent = ""; $("#translation").textContent = "";
  $("#summaryCard").classList.add("hidden");
  showReply({ main:"—", meaning:"", pron:"", alts:[] });
  $("#btnStop").disabled = false; $("#btnStart").disabled = true; $("#btnDemo").disabled = true;
  $("#btnSpeaking").disabled = false; $("#liveDot").classList.remove("hidden");
  startTimer();
}
function addUtterance(who, text, translation) {
  if (!session) return;
  session.utterances.push({ who, text, translation: translation || "" });
  const d = document.createElement("div");
  d.className = "utt" + (who === "me" ? " me" : "");
  d.innerHTML = `<span class="who">${who === "me" ? (uiLang==="ar"?"أنا":"Me") : (uiLang==="ar"?"العميل":"Customer")}</span>`;
  d.appendChild(document.createTextNode(text));
  $("#transcript").appendChild(d);
  $("#transcript").scrollTop = $("#transcript").scrollHeight;
  if (translation) $("#translation").textContent = translation;
}
let speakingHeld = false, speakerMode = "customer";
$$("#speakerSeg .segbtn").forEach(b => b.onclick = () => {
  speakerMode = b.dataset.speaker;
  $$("#speakerSeg .segbtn").forEach(x => x.classList.toggle("active", x === b));
});
const btnSpeaking = $("#btnSpeaking");
function holdStart(e) { e.preventDefault(); if (btnSpeaking.disabled) return;
  speakingHeld = true; btnSpeaking.classList.add("holding");
  setStatus(uiLang === "ar" ? "انت بتتكلم — معالجة العميل واقفة" : "You are speaking — customer paused", "status-warn"); }
function holdEnd() { if (!speakingHeld) return; speakingHeld = false; btnSpeaking.classList.remove("holding");
  if (session) setStatus(session.demo ? "ديمو شغال" : "بيسمع العميل…", "status-live"); }
btnSpeaking.addEventListener("pointerdown", holdStart);
["pointerup","pointerleave","pointercancel"].forEach(ev => btnSpeaking.addEventListener(ev, holdEnd));

/* ---------- demo mode ---------- */
const DEMO_SCRIPT = [
  { text:"Hi, I saw your automation platform and I wanted to ask how it works for a small clinic.",
    tr:"أهلًا، شفت منصة الأتمتة بتاعتكم وعايز أسأل بتشتغل إزاي لعيادة صغيرة.",
    reply:{ main:"Hello! For a small clinic, it handles appointment booking, reminders, and patient follow-ups automatically — so your team saves hours every day.",
      meaning:"أهلًا! للعيادة الصغيرة، هي بتتولى الحجز والتذكير ومتابعة المرضى تلقائيًا، ففريقك بيوفّر ساعات كل يوم.",
      pron:"هالو! فور أ سمول كلينك، إت هاندلز أبوينتمنت بوكينج، ريمايندرز، آند بيشنت فولو-أبس أوتوماتيكالي",
      alts:["Hi there! It automates bookings and reminders for clinics of any size.",
            "Welcome! Think of it as a digital receptionist that never sleeps."] } },
  { text:"That sounds good. How much does it cost, and how long does the setup take?",
    tr:"ده يبدو كويس. تكلفته كام، والإعداد بياخد وقت قد إيه؟",
    reply:{ main:"Setup usually takes about two weeks, and the price depends on the size of your operation. Can I ask how many doctors you have, so I give you an exact number?",
      meaning:"الإعداد بياخد حوالي أسبوعين، والسعر حسب حجم الشغل. ممكن أعرف عدد الدكاترة عشان أديك رقم دقيق؟",
      pron:"سيت أب يوجوالي تيكس أباوت تو ويكس، آند ذا برايس ديبندز أون ذا سايز أوف يور أوبريشن",
      alts:["It starts with a quick setup in about two weeks — pricing depends on your clinic's size.",
            "Let me understand your needs first, then I'll give you the exact price."] } },
  { text:"We have three doctors. And do you provide support after launch?",
    tr:"عندنا تلات دكاترة. وبتقدموا دعم بعد الإطلاق؟",
    reply:{ main:"Perfect, three doctors is a great fit. And yes — we provide monthly support and maintenance after launch, so you're never on your own.",
      meaning:"ممتاز، تلات دكاترة مناسب جدًا. وأيوه، بنقدم دعم وصيانة شهرية بعد الإطلاق، فمش هتكون لوحدك أبدًا.",
      pron:"بيرفكت، ثري دكتورز إز أ جريت فيت. آند يس، وي بروفايد منثلي سبورت آند مينتنانس أفتر لونش",
      alts:["Three doctors works perfectly, and support is included every month.",
            "Yes, ongoing support is part of the package."] } },
  { text:"Great. Can you send me a proposal by email today?",
    tr:"تمام. ممكن تبعتلي عرض بالإيميل النهاردة؟",
    reply:{ main:"Absolutely. I'll send you a detailed proposal today. Could you share the best email address for it?",
      meaning:"أكيد. هبعتلك عرض مفصّل النهاردة. ممكن تديني أفضل إيميل أبعته عليه؟",
      pron:"أبسولوتلي. آيل سيند يو أ ديتييلد بروبوزال توداي. كود يو شير ذا بيست إيميل أدريس فور إت؟",
      alts:["Of course — the proposal will be in your inbox today.",
            "Sure thing. What's the best email to send it to?"] } }
];
function runDemo() {
  showView("session"); beginSession(true);
  setStatus(uiLang === "ar" ? "ديمو شغال" : "Demo running", "status-live");
  let i = 0;
  const nextUtterance = () => {
    if (!session || !session.demo) return;
    if (i >= DEMO_SCRIPT.length) { endSession(); return; }
    const item = DEMO_SCRIPT[i++];
    const words = item.text.split(" ");
    let w = 0;
    const typeInt = setInterval(() => {
      if (!session || !session.demo) { clearInterval(typeInt); return; }
      if (speakingHeld) return;
      w++;
      $("#partial").textContent = words.slice(0, w).join(" ");
      $("#meterFill").style.width = (35 + Math.random() * 55) + "%";
      if (w >= words.length) {
        clearInterval(typeInt);
        $("#partial").textContent = ""; $("#meterFill").style.width = "0%";
        addUtterance("customer", item.text, item.tr);
        setTimeout(() => { if (session && session.demo) showReply(item.reply); }, 650);
        session.timers.push(setTimeout(nextUtterance, 5200));
      }
    }, 190);
    session.timers.push(typeInt);
  };
  session.timers.push(setTimeout(nextUtterance, 700));
}
$("#btnDemo").onclick = runDemo;
$("#btnDemo2").onclick = runDemo;

/* ---------- live capture + Deepgram streaming ---------- */
let audioCtx = null, mediaStreams = [], dgSocket = null, processor = null;
async function startCapture() {
  if (!settings.key && settings.provider === "deepgram") {
    toast(uiLang === "ar" ? "حط مفتاح Deepgram في الإعدادات، أو شغّل الجلسة التجريبية" : "Add a Deepgram key in Settings, or run the demo");
    showView("settings"); return;
  }
  if (settings.provider !== "deepgram") {
    toast(uiLang === "ar" ? "البث اللحظي شغال بـ Deepgram. اختاره مزود تفريغ من الإعدادات." : "Live streaming runs on Deepgram — select it in Settings.");
    showView("settings"); return;
  }
  try {
    setStatus(uiLang === "ar" ? "بيطلب مشاركة التاب…" : "Requesting tab share…", "status-warn");
    const display = await navigator.mediaDevices.getDisplayMedia({ video:true, audio:true });
    if (!display.getAudioTracks().length) {
      display.getTracks().forEach(t => t.stop());
      toast(uiLang === "ar" ? "مفيش صوت تاب — فعّل «مشاركة صوت التاب» وانت بتختار" : "No tab audio — enable “Share tab audio”");
      setStatus(uiLang === "ar" ? "جاهز" : "Ready", "status-idle"); return;
    }
    display.getVideoTracks().forEach(t => t.stop());
    const mic = await navigator.mediaDevices.getUserMedia({ audio:true }).catch(() => null);
    mediaStreams = [display, mic].filter(Boolean);
    beginSession(false);
    connectDeepgram(display);
    startMeter(display);
    setStatus(uiLang === "ar" ? "بيسمع العميل…" : "Listening to customer…", "status-live");
  } catch (e) {
    setStatus(uiLang === "ar" ? "جاهز" : "Ready", "status-idle");
    toast((uiLang === "ar" ? "الالتقاط اتلغى أو فشل: " : "Capture cancelled/failed: ") + e.message);
  }
}
function connectDeepgram(stream) {
  const lang = settings.customerLang;
  const url = "wss://api.deepgram.com/v1/listen?model=" + encodeURIComponent(settings.model || "nova-3")
    + "&language=" + encodeURIComponent(lang) + "&interim_results=true&punctuate=true&smart_format=true"
    + "&encoding=linear16&sample_rate=16000&channels=1&endpointing=350";
  dgSocket = new WebSocket(url, ["token", settings.key]);
  dgSocket.binaryType = "arraybuffer";
  dgSocket.onmessage = ev => {
    if (speakingHeld || speakerMode === "me") return;
    try {
      const msg = JSON.parse(ev.data);
      const alt = msg.channel && msg.channel.alternatives && msg.channel.alternatives[0];
      if (!alt || !alt.transcript) return;
      if (msg.is_final) {
        $("#partial").textContent = "";
        onCustomerFinal(alt.transcript.trim());
      } else {
        $("#partial").textContent = alt.transcript;
        maybePrebuildReply(alt.transcript);
      }
    } catch {}
  };
  dgSocket.onerror = () => toast(uiLang === "ar" ? "اتصال Deepgram فشل — اتأكد من المفتاح" : "Deepgram connection failed — check the key");
  audioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
  const source = audioCtx.createMediaStreamSource(stream);
  processor = audioCtx.createScriptProcessor(4096, 1, 1);
  processor.onaudioprocess = e => {
    if (!dgSocket || dgSocket.readyState !== WebSocket.OPEN || speakingHeld) return;
    const input = e.inputBuffer.getChannelData(0);
    const pcm = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) pcm[i] = Math.max(-1, Math.min(1, input[i])) * 0x7fff;
    dgSocket.send(pcm.buffer);
  };
  source.connect(processor); processor.connect(audioCtx.destination);
}
function startMeter(stream) {
  try {
    const ctx = audioCtx || new AudioContext();
    const analyser = ctx.createAnalyser(); analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      if (!session || session.demo) { $("#meterFill").style.width = "0%"; return; }
      analyser.getByteTimeDomainData(data);
      let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
      $("#meterFill").style.width = Math.min(100, peak * 1.4) + "%";
      requestAnimationFrame(tick);
    };
    tick();
  } catch {}
}
$("#btnStart").onclick = startCapture;
$("#btnStop").onclick = () => endSession();

/* ---------- reply generation ---------- */
let prebuildFor = "", replyBusy = false;
function maybePrebuildReply(partialText) {
  // Start preparing once the sentence is long enough to guess its intent.
  if (partialText.split(" ").length >= 9 && partialText !== prebuildFor) {
    prebuildFor = partialText;
    generateReply(partialText, true);
  }
}
async function onCustomerFinal(text) {
  if (!text) return;
  addUtterance("customer", text, "");
  generateReply(text, false);
}
function replyCreds() {
  if (settings.replyKey) return { provider: settings.replyProvider, key: settings.replyKey };
  if ((settings.provider === "openai" || settings.provider === "gemini") && settings.key)
    return { provider: settings.provider, key: settings.key };
  return null;
}
async function generateReply(customerText, isPrebuild) {
  const creds = replyCreds();
  if (!creds) {
    if (!isPrebuild) $("#translation").textContent =
      uiLang === "ar" ? "(حط مفتاح OpenAI أو Gemini في الإعدادات عشان الترجمة والرد يطلعوا لحظيًا)"
                      : "(Add an OpenAI or Gemini key in Settings for live translation and replies)";
    return;
  }
  if (replyBusy && isPrebuild) return;
  replyBusy = true;
  const p = currentProfile();
  const history = session ? session.utterances.slice(-6).map(u => (u.who === "me" ? "Me: " : "Customer: ") + u.text).join("\n") : "";
  const prompt = `You are a live call copilot. The agent's brief:
Name: ${p.name}; Job: ${p.job}; Field: ${p.field}; Tone: ${p.tone}
Products/services: ${p.products}
Prices: ${p.prices}
Never say: ${p.forbidden}
FAQ: ${p.faq}
Recent conversation:
${history}
Customer just said (${settings.customerLang}): "${customerText}"
Reply with ONLY valid JSON, no markdown:
{"translation":"Arabic translation of what the customer said","main":"one ready-to-say reply in the customer's language, max 2 short sentences","meaning":"Arabic meaning of the reply","pron":"pronunciation of the reply written in Arabic letters","alts":["alternative reply 1","alternative reply 2"]}`;
  try {
    let text = "";
    if (creds.provider === "openai") {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method:"POST", headers:{ "Content-Type":"application/json", Authorization:"Bearer " + creds.key },
        body: JSON.stringify({ model:"gpt-4o-mini", temperature:0.4,
          messages:[{ role:"user", content:prompt }] }) });
      const j = await r.json();
      text = j.choices?.[0]?.message?.content || "";
    } else {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(creds.key), {
        method:"POST", headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ contents:[{ parts:[{ text:prompt }] }] }) });
      const j = await r.json();
      text = j.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    if (parsed.translation) $("#translation").textContent = parsed.translation;
    showReply({ main:parsed.main, meaning:parsed.meaning, pron:parsed.pron, alts:parsed.alts || [] });
  } catch (e) {
    if (!isPrebuild) toast((uiLang === "ar" ? "توليد الرد فشل: " : "Reply generation failed: ") + e.message);
  } finally { replyBusy = false; }
}

/* ---------- end session, summary, history ---------- */
function localSummary(utts) {
  const cust = utts.filter(u => u.who === "customer").map(u => u.text);
  return {
    summary: cust.length
      ? "العميل اتكلم عن: " + cust.map(t => "«" + t + "»").join("، ") + "."
      : "جلسة من غير كلام مسجل من العميل.",
    tasks: ["متابعة العميل حسب ما اتفقتوا عليه في المكالمة", "إرسال أي عرض أو ملخص وعدت بيه"]
  };
}
async function endSession() {
  if (!session) return;
  const done = session; session = null;
  done.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
  clearInterval(timerInt);
  if (dgSocket) { try { dgSocket.close(); } catch {} dgSocket = null; }
  if (processor) { try { processor.disconnect(); } catch {} processor = null; }
  mediaStreams.forEach(s => s.getTracks().forEach(t => t.stop())); mediaStreams = [];
  if (audioCtx) { try { audioCtx.close(); } catch {} audioCtx = null; }
  $("#meterFill").style.width = "0%"; $("#partial").textContent = "";
  $("#liveDot").classList.add("hidden");
  $("#btnStop").disabled = true; $("#btnStart").disabled = false; $("#btnDemo").disabled = false;
  $("#btnSpeaking").disabled = true;
  setStatus(uiLang === "ar" ? "انتهت الجلسة" : "Session ended", "status-idle");

  const transcript = done.utterances.map(u => (u.who === "me" ? "أنا: " : "العميل: ") + u.text).join("\n");
  let { summary, tasks } = localSummary(done.utterances);
  const creds = replyCreds();
  if (creds && done.utterances.length) {
    try {
      const prompt = `Summarize this sales call in Arabic in 3 short lines, then list follow-up tasks. Reply ONLY JSON: {"summary":"...","tasks":["...","..."]}\n\n${transcript}`;
      let text = "";
      if (creds.provider === "openai") {
        const r = await fetch("https://api.openai.com/v1/chat/completions", {
          method:"POST", headers:{ "Content-Type":"application/json", Authorization:"Bearer " + creds.key },
          body: JSON.stringify({ model:"gpt-4o-mini", messages:[{ role:"user", content:prompt }] }) });
        text = (await r.json()).choices?.[0]?.message?.content || "";
      } else {
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(creds.key), {
          method:"POST", headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ contents:[{ parts:[{ text:prompt }] }] }) });
        text = (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text || "";
      }
      const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
      if (parsed.summary) { summary = parsed.summary; tasks = parsed.tasks || tasks; }
    } catch {}
  }
  $("#summaryText").textContent = summary;
  $("#summaryTasks").innerHTML = tasks.map(t => `<li>${t}</li>`).join("");
  $("#summaryTranscript").textContent = transcript || "—";
  $("#summaryCard").classList.remove("hidden");
  $("#summaryCard").scrollIntoView({ behavior:"smooth", block:"start" });

  const history = store.get("history", []);
  history.unshift({ id:"h"+Date.now(), at:done.startedAt, demo:done.demo,
    duration:$("#timer").textContent, summary, tasks, transcript });
  store.set("history", history.slice(0, 100));
}
$("#btnCopySummary").onclick = () =>
  copyText($("#summaryText").textContent + "\n\n" + $("#summaryTranscript").textContent);

function renderHistory() {
  const history = store.get("history", []);
  const list = $("#historyList");
  $("#historyDetail").classList.add("hidden");
  if (!history.length) {
    list.innerHTML = `<div class="empty">${uiLang === "ar" ? "لسه مفيش مكالمات متسجلة. شغّل جلسة تجريبية أو ابدأ التقاط." : "No calls yet. Run a demo session or start capture."}</div>`;
    return;
  }
  list.innerHTML = history.map(h => `
    <button class="hist-item" data-id="${h.id}">
      <span class="grow"><span class="hist-title">${new Date(h.at).toLocaleString(uiLang === "ar" ? "ar-EG" : "en-GB")}${h.demo ? " — ديمو" : ""}</span>
      <span class="hist-sub">${(h.summary || "").replace(/</g,"&lt;")}</span></span>
      <span class="mono">${h.duration || ""}</span>
    </button>`).join("");
  $$("#historyList .hist-item").forEach(b => b.onclick = () => {
    const h = history.find(x => x.id === b.dataset.id);
    const d = $("#historyDetail");
    d.classList.remove("hidden");
    d.innerHTML = `<h3>${uiLang === "ar" ? "الملخص" : "Summary"}</h3><div class="summary-text"></div>
      <h3>${uiLang === "ar" ? "المهام" : "Tasks"}</h3><ul class="tasks">${(h.tasks||[]).map(t=>`<li>${t}</li>`).join("")}</ul>
      <h3>${uiLang === "ar" ? "النص الكامل" : "Full transcript"}</h3>
      <div class="summary-transcript" dir="auto"></div>
      <div class="form-actions"><button class="btn btn-danger-ghost" id="btnDelHist">${uiLang === "ar" ? "حذف المكالمة" : "Delete call"}</button></div>`;
    d.querySelector(".summary-text").textContent = h.summary || "";
    d.querySelector(".summary-transcript").textContent = h.transcript || "—";
    $("#btnDelHist").onclick = () => {
      store.set("history", store.get("history", []).filter(x => x.id !== h.id));
      renderHistory(); toast(uiLang === "ar" ? "اتحذفت" : "Deleted");
    };
    d.scrollIntoView({ behavior:"smooth" });
  });
}

/* ---------- init ---------- */
loadSettingsUI();
loadProfileUI();
applyLang();
setStatus(uiLang === "ar" ? "جاهز" : "Ready", "status-idle");
