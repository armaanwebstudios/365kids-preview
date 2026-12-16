/* ==========================================================================
   365 Kids LLC: "Sunny" chat assistant (no dependencies)
   Adds an "Ask Sunny" button to the bottom corner of every page. Clicking it opens a chat
   panel. Messages go to the website's own server (/api/chat), which answers with AI when it's
   set up (replies appear word by word), or with the quick answers staff manage in
   Admin › Chat assistant.

   Features: English and Spanish, suggested questions that match the page, "Talk to a person"
   buttons, helpful / not helpful votes, and the conversation follows the visitor from page to
   page until they close the browser tab.

   PRIVACY: the chat is for general questions only. Messages that look like personal or
   medical details (dates, phone numbers, emails, ID numbers, addresses, a child's name) are
   stopped here in the browser AND again on the server, so they are never sent anywhere.
   The conversation is kept only in this browser tab (sessionStorage), which the browser
   clears when the tab is closed. It is never saved on the server.

   To open the chat from any link or button:  <a href="#chat" data-open-chat>Chat with us</a>
   ========================================================================== */
(function () {
  "use strict";
  if (document.querySelector("[data-chatbot]")) return;

  const ENDPOINT = "/api/chat";
  const FEEDBACK = "/api/chat/feedback";
  const STORE_KEY = "sunny-chat-v2";
  const MAX_CHARS = 800;
  const MAX_SEND = 12;
  const MAX_KEEP = 40;
  const onServer = location.protocol === "http:" || location.protocol === "https:";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () => window.matchMedia("(max-width: 560px)").matches;
  // Office phone from the site settings in main.js, so it only needs changing in one place.
  const CFG = typeof SITE_CONFIG !== "undefined" ? SITE_CONFIG : {}; // eslint-disable-line no-undef

  /* ---------- Words in both languages ---------- */
  const STRINGS = {
    en: {
      ask: "Ask ",
      sub: "Your Early Intervention helper",
      subQuick: "Quick answers about Early Intervention",
      close: "Close chat",
      restart: "Start over",
      langBtn: "ES",
      langLabel: "Cambiar a español",
      langLabelLang: "es",
      noticeStrong: "General questions only.",
      notice: " Please don't share a child's name, birth date or medical details. Sunny is an automated assistant and can make mistakes. Chats are cleared when you close this tab and aren't saved by 365 Kids. ",
      privacyLink: "How chat privacy works",
      person: "Prefer a person?",
      call: "Call",
      contact: "Contact page",
      placeholder: "Type your question…",
      inputLabel: "Your question for Sunny",
      send: "Send message",
      suggestions: "Suggested questions",
      log: "Chat with Sunny",
      youSaid: "You said: ",
      sunnySaid: "Sunny said: ",
      typing: "Sunny is typing",
      helpful: "Was this helpful?",
      yes: "Helpful",
      no: "Not helpful",
      thanks: "Thanks for letting us know! 🌟",
      welcome:
        "Hi there, I'm Sunny! 🌟 I'm so glad you stopped by. I can answer general questions about Early Intervention and 365 Kids LLC: referrals, services, the areas we serve, languages, careers and more. What would you like to know?",
      privacyCheck: (what) =>
        "Privacy check: it looks like your message includes " + what + ". To keep your family's information safe, please take out personal or medical details and ask in general terms. Nothing was sent.",
      tooLong: "Please keep your question under " + MAX_CHARS + " characters.",
      offline: "I can only chat once the website is running on its server. 🌟 In the meantime, the [Contact page](contact.html) has every way to reach our friendly team!",
      network: "Oops, I couldn't connect just now. 😅 Please try again in a moment, or use the \"Talk to a person\" buttons above.",
      what: { date: "a date", dob: "a date of birth", email: "an email address", phone: "a phone number", ssn: "a Social Security number", cin: "a Medicaid (CIN) number", id: "an ID or account number", address: "a street address", name: "a child's name" },
    },
    es: {
      ask: "Pregunte a ",
      sub: "Su ayudante de Intervención Temprana",
      subQuick: "Respuestas rápidas sobre Intervención Temprana",
      close: "Cerrar el chat",
      restart: "Empezar de nuevo",
      langBtn: "EN",
      langLabel: "Switch to English",
      langLabelLang: "en",
      noticeStrong: "Solo preguntas generales.",
      notice: " Por favor, no comparta el nombre, la fecha de nacimiento ni detalles médicos de un niño. Sunny es un asistente automático y puede equivocarse. Los chats se borran al cerrar esta pestaña y 365 Kids no los guarda. ",
      privacyLink: "Cómo funciona la privacidad del chat",
      person: "¿Prefiere hablar con una persona?",
      call: "Llamar",
      contact: "Página de contacto",
      placeholder: "Escriba su pregunta…",
      inputLabel: "Su pregunta para Sunny",
      send: "Enviar mensaje",
      suggestions: "Preguntas sugeridas",
      log: "Chat con Sunny",
      youSaid: "Usted dijo: ",
      sunnySaid: "Sunny dijo: ",
      typing: "Sunny está escribiendo",
      helpful: "¿Le fue útil?",
      yes: "Útil",
      no: "No fue útil",
      thanks: "¡Gracias por decirnos! 🌟",
      welcome:
        "¡Hola, soy Sunny! 🌟 Me alegra mucho que nos visite. Puedo responder preguntas generales sobre la Intervención Temprana y 365 Kids LLC: referencias, servicios, las zonas que atendemos, idiomas, empleos y más. ¿Qué le gustaría saber?",
      privacyCheck: (what) =>
        "Revisión de privacidad: parece que su mensaje incluye " + what + ". Para proteger la información de su familia, quite los datos personales o médicos y pregunte en términos generales. No se envió nada.",
      tooLong: "Por favor escriba una pregunta de menos de " + MAX_CHARS + " caracteres.",
      offline: "Solo puedo chatear cuando el sitio web está funcionando en su servidor. 🌟 Mientras tanto, la [página de contacto](contact.html) tiene todas las formas de comunicarse con nuestro equipo.",
      network: "¡Uy, no pude conectarme! 😅 Intente de nuevo en un momento o use los botones de \"Hablar con una persona\" arriba.",
      what: { date: "una fecha", dob: "una fecha de nacimiento", email: "un correo electrónico", phone: "un número de teléfono", ssn: "un número de Seguro Social", cin: "un número de Medicaid (CIN)", id: "un número de identificación o de cuenta", address: "una dirección", name: "el nombre de un niño" },
    },
  };

  /* ---------- Suggested questions for each page ---------- */
  const SUGGEST = {
    home: {
      en: ["How do I make a referral?", "Is Early Intervention free?", "What services do you offer?", "Which areas do you serve?"],
      es: ["¿Cómo hago una referencia?", "¿La Intervención Temprana es gratis?", "¿Qué servicios ofrecen?", "¿Qué zonas atienden?"],
    },
    services: {
      en: ["What is speech therapy?", "What does occupational therapy help with?", "What is ABA?", "Is Early Intervention free?"],
      es: ["¿Qué es la terapia del habla?", "¿En qué ayuda la terapia ocupacional?", "¿Qué es ABA?", "¿La Intervención Temprana es gratis?"],
    },
    families: {
      en: ["Who qualifies for Early Intervention?", "What happens at an evaluation?", "What is an IFSP?", "What happens when my child turns 3?"],
      es: ["¿Quién califica para la Intervención Temprana?", "¿Qué pasa en una evaluación?", "¿Qué es un IFSP?", "¿Qué pasa cuando mi hijo cumple 3 años?"],
    },
    refer: {
      en: ["How do I make a referral?", "Do I need a diagnosis?", "Can I choose 365 Kids as our provider?", "Is it free?"],
      es: ["¿Cómo hago una referencia?", "¿Necesito un diagnóstico?", "¿Puedo elegir a 365 Kids como proveedor?", "¿Es gratis?"],
    },
    careers: {
      en: ["What positions are you hiring for?", "Do you hire bilingual providers?", "Can I work part-time?", "How do providers sign in to the portal?"],
      es: ["¿Qué puestos tienen disponibles?", "¿Contratan personal bilingüe?", "¿Puedo trabajar medio tiempo?", "¿Cómo inician sesión los proveedores?"],
    },
    contact: {
      en: ["What are your office hours?", "Which areas do you serve?", "Do you offer interpretation?", "How do I make a referral?"],
      es: ["¿Cuál es su horario?", "¿Qué zonas atienden?", "¿Ofrecen interpretación?", "¿Cómo hago una referencia?"],
    },
    languages: {
      en: ["Do you offer interpretation?", "Do you have Spanish-speaking providers?", "Is Early Intervention free?", "How do I make a referral?"],
      es: ["¿Ofrecen interpretación?", "¿Tienen proveedores que hablen español?", "¿La Intervención Temprana es gratis?", "¿Cómo hago una referencia?"],
    },
    learn: {
      en: ["What happens at an evaluation?", "Who qualifies for Early Intervention?", "What services do you offer?", "How do I make a referral?"],
      es: ["¿Qué pasa en una evaluación?", "¿Quién califica para la Intervención Temprana?", "¿Qué servicios ofrecen?", "¿Cómo hago una referencia?"],
    },
  };
  const pageKey = (() => {
    const file = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
    if (file.startsWith("article-") || file === "resources") return "learn";
    return SUGGEST[file] ? file : "home";
  })();

  /* ---------- Personal-information screen (kept in step with server/chatbot.js) ---------- */
  const MONTHS = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre";
  const KIN = "son|daughter|child|baby|kid|toddler|grandson|granddaughter|nephew|niece|hijo|hija|bebé|bebe|niño|niña|nieto|nieta|sobrino|sobrina";
  const PERSONAL = [
    [/\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/, "date"],
    [/\b\d{4}-\d{2}-\d{2}\b/, "date"],
    [new RegExp("\\b(?:" + MONTHS + ")\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+(?:de\\s+)?\\d{4}\\b", "i"), "date"],
    [new RegExp("\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+|de\\s+)?(?:" + MONTHS + ")\\.?,?\\s+(?:de\\s+|del\\s+)?\\d{4}\\b", "i"), "date"],
    [/\b(?:born|dob|date of birth|birthday|naci[óo]|nacimiento|cumpleaños)\b[^.?!]{0,30}\d/i, "dob"],
    [/[\w.+-]+@[\w-]+\.[\w.-]+/, "email"],
    [/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/, "phone"],
    [/\b\d{3}-\d{2}-\d{4}\b/, "ssn"],
    [/\b[A-Z]{2}\d{5}[A-Z]\b/i, "cin"],
    [/\b\d{7,}\b/, "id"],
    [/\b\d+\s+[A-Za-z0-9.' ]{2,30}\s(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|place|pl|court|ct|parkway|pkwy|terrace|ter)\b/i, "address"],
    [/\b(?:calle|avenida|ave)\s+[A-Za-z0-9.' ]{1,30}\s(?:#\s*)?\d+\b/i, "address"],
    [new RegExp("\\b(?:my|our|mi|mis|nuestro|nuestra)\\s+(?:" + KIN + ")(?:'s name)?\\s*(?:is\\s+|se\\s+)?(?:named|called|llama)\\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+", "i"), "name"],
    [new RegExp("\\b(?:[Mm]y|[Oo]ur|[Mm]i|[Nn]uestr[oa])\\s+(?:" + KIN + "),\\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+\\b"), "name"],
    [new RegExp("\\b(?:" + KIN + ")'s name is\\s+\\w+", "i"), "name"],
    [/\b(?:el nombre de mi|se llama)\s+\S+/i, "name"],
  ];
  const findPersonal = (t) => {
    for (const [re, code] of PERSONAL) if (re.test(t)) return code;
    return null;
  };

  /* ---------- Saved state (this browser tab only) ---------- */
  function load() {
    try {
      const s = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
      if (s && Array.isArray(s.items)) return s;
    } catch {
      /* storage unavailable or corrupt: start fresh */
    }
    return null;
  }
  const saved = load();
  const browserLang = (navigator.language || "en").toLowerCase().startsWith("es") || document.documentElement.lang === "es" || !!document.querySelector("main[lang=es]") ? "es" : "en";
  const state = {
    lang: saved && (saved.lang === "es" || saved.lang === "en") ? saved.lang : browserLang,
    open: !!(saved && saved.open),
    items: saved ? saved.items.slice(-MAX_KEEP) : [], // { role, text, source?, vote?, welcome?, local?, blocked? }
  };
  function save() {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ lang: state.lang, open: state.open, items: state.items.slice(-MAX_KEEP) }));
    } catch {
      /* private browsing with storage off: the chat still works on this page */
    }
  }
  const S = () => STRINGS[state.lang];

  /* ---------- Small helpers ---------- */
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids) if (kid != null) n.append(kid);
    return n;
  };
  const svg = (paths, cls) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    s.setAttribute("class", cls || "icon");
    s.innerHTML = paths; // static, trusted markup defined in this file only
    return s;
  };
  const ICON = {
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" stroke-width="2.6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
    up: '<path d="M7 10v12"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9Z"/>',
    down: '<path d="M17 14V2"/><path d="M9 18.1 10 14H4.2a2 2 0 0 1-1.9-2.6l2.3-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.8a2 2 0 0 0-1.8 1.1L12 22a3.1 3.1 0 0 1-3-3.9Z"/>',
  };

  // Safe text formatting: paragraphs, "- " lists, **bold** and links to this website's pages
  // (or to official .gov pages). Everything else is shown as plain text.
  const SAFE_LINK = /^(\/(?!\/)[\w\-./#?=&%]*|[\w-]+\.html(#[\w-]*)?|https:\/\/([\w-]+\.)*(ny\.gov|nyc\.gov|health\.ny\.gov|cdc\.gov)(\/[\w\-./#?=&%]*)?)$/i;
  function inline(text, parent) {
    const re = /\*\*([^*]+)\*\*|\[([^\]]{1,120})\]\(([^)\s]{1,300})\)/g;
    let last = 0;
    let m;
    while ((m = re.exec(text))) {
      if (m.index > last) parent.append(text.slice(last, m.index));
      if (m[1]) parent.append(el("strong", { text: m[1] }));
      else if (SAFE_LINK.test(m[3])) {
        const external = /^https:/i.test(m[3]);
        parent.append(el("a", { href: m[3], text: m[2], target: external ? "_blank" : null, rel: external ? "noopener noreferrer" : null }));
      } else parent.append(m[2]);
      last = re.lastIndex;
    }
    if (last < text.length) parent.append(text.slice(last));
  }
  function rich(text) {
    const frag = document.createDocumentFragment();
    for (const block of String(text).trim().split(/\n\s*\n/)) {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      let list = null;
      for (const line of lines) {
        const item = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
        if (item) {
          if (!list) frag.append((list = el("ul")));
          const li = el("li");
          inline(item[1], li);
          list.append(li);
        } else {
          list = null;
          const p = el("p");
          inline(line.replace(/^#+\s*/, ""), p);
          frag.append(p);
        }
      }
    }
    return frag;
  }
  const plain = (text) => String(text).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "");

  /* ---------- Build the widget ---------- */
  const launcherText = el("span", { class: "chatbot__launcher-text" });
  const launcher = el(
    "button",
    { class: "chatbot__launcher", type: "button", "aria-expanded": "false", "aria-controls": "chatbot-panel", "aria-haspopup": "dialog" },
    el("span", { class: "chatbot__launcher-icon" }, svg(ICON.chat)),
    launcherText,
    el("span", { class: "chatbot__launcher-dot", "aria-hidden": "true" })
  );

  const titleEl = el("h2", { id: "chatbot-title", class: "chatbot__title", text: "Sunny" });
  const subEl = el("p", { class: "chatbot__sub" });
  const langBtn = el("button", { class: "chatbot__hbtn chatbot__lang", type: "button" });
  const restartBtn = el("button", { class: "chatbot__hbtn", type: "button" }, svg(ICON.restart));
  const closeBtn = el("button", { class: "chatbot__hbtn", type: "button" }, svg(ICON.close));
  const head = el(
    "div",
    { class: "chatbot__head" },
    el("span", { class: "chatbot__avatar" }, svg(ICON.sun, "icon chatbot__sun")),
    el("div", { class: "chatbot__titles" }, titleEl, subEl),
    langBtn,
    restartBtn,
    closeBtn
  );

  const personText = el("span", { class: "chatbot__person-text" });
  const callLink = CFG.phoneHref ? el("a", { class: "chatbot__pbtn", href: "tel:" + CFG.phoneHref }) : null;
  const contactLink = el("a", { class: "chatbot__pbtn", href: onServer ? "/contact.html" : "contact.html" });
  const person = el("div", { class: "chatbot__person" }, personText, el("span", { class: "chatbot__pbtns" }, callLink, contactLink));

  const notice = el("p", { class: "chatbot__notice", id: "chatbot-notice" });
  const log = el("div", { class: "chatbot__log", role: "log", "aria-live": "off", tabindex: "0" });
  const announcer = el("div", { class: "sr-only", "aria-live": "polite", "aria-atomic": "true" });
  const chips = el("div", { class: "chatbot__chips", role: "group" });
  const alertBox = el("p", { class: "chatbot__alert", role: "alert", hidden: true });
  const input = el("textarea", {
    id: "chatbot-input",
    class: "chatbot__input",
    rows: "1",
    maxlength: String(MAX_CHARS),
    autocomplete: "off",
    "aria-describedby": "chatbot-notice",
    enterkeyhint: "send",
  });
  const inputLabel = el("label", { for: "chatbot-input", class: "sr-only" });
  const sendBtn = el("button", { class: "chatbot__send", type: "submit" }, svg(ICON.send));
  const form = el("form", { class: "chatbot__form", novalidate: true }, inputLabel, input, sendBtn);

  const panel = el(
    "section",
    { id: "chatbot-panel", class: "chatbot__panel", role: "dialog", "aria-modal": "false", "aria-labelledby": "chatbot-title", hidden: true },
    head,
    person,
    notice,
    log,
    chips,
    alertBox,
    form,
    announcer
  );

  const root = el("div", { class: "chatbot", "data-chatbot": "" }, panel, launcher);
  document.body.append(root);
  document.body.classList.add("has-chatbot");

  let aiMode = null; // null = unknown, true/false once the server says

  /* ---------- Text that changes with the language ---------- */
  function applyLanguage() {
    const s = S();
    panel.setAttribute("lang", state.lang);
    launcher.setAttribute("lang", state.lang);
    launcherText.replaceChildren(s.ask, el("strong", { text: "Sunny" }));
    subEl.textContent = aiMode === false ? s.subQuick : s.sub;
    langBtn.textContent = s.langBtn;
    langBtn.setAttribute("aria-label", s.langLabel);
    langBtn.setAttribute("lang", s.langLabelLang);
    restartBtn.setAttribute("aria-label", s.restart);
    restartBtn.title = s.restart;
    closeBtn.setAttribute("aria-label", s.close);
    personText.textContent = s.person;
    if (callLink) callLink.replaceChildren(svg(ICON.phone), " " + s.call + (CFG.phone ? " " + CFG.phone : ""));
    contactLink.replaceChildren(svg(ICON.mail), " " + s.contact);
    notice.replaceChildren(el("strong", { text: s.noticeStrong }), s.notice, el("a", { href: onServer ? "/privacy.html#chat" : "privacy.html#chat", text: s.privacyLink }));
    log.setAttribute("aria-label", s.log);
    chips.setAttribute("aria-label", s.suggestions);
    input.placeholder = s.placeholder;
    inputLabel.textContent = s.inputLabel;
    sendBtn.setAttribute("aria-label", s.send);
    renderChips();
    log.querySelectorAll("[data-fb]").forEach(updateFeedbackRow);
    log.querySelectorAll(".chatbot__msg .sr-only").forEach((n) => {
      n.textContent = n.parentElement.classList.contains("chatbot__msg--user") ? s.youSaid : s.sunnySaid;
    });
  }

  function renderChips() {
    chips.replaceChildren(...SUGGEST[pageKey][state.lang].map((q) => el("button", { type: "button", class: "chatbot__chip", text: q })));
    chips.hidden = state.items.some((i) => i.role === "user");
  }

  /* ---------- Messages ---------- */
  function feedbackRow(item) {
    const row = el("div", { class: "chatbot__fb", "data-fb": "" });
    row._item = item;
    const label = el("span", { class: "chatbot__fb-label" });
    const up = el("button", { type: "button", class: "chatbot__fb-btn", "data-vote": "up" }, svg(ICON.up));
    const down = el("button", { type: "button", class: "chatbot__fb-btn", "data-vote": "down" }, svg(ICON.down));
    row.append(label, up, down);
    updateFeedbackRow(row);
    return row;
  }
  function updateFeedbackRow(row) {
    const item = row._item;
    const s = S();
    const [label, up, down] = row.children;
    label.textContent = item.vote ? s.thanks : s.helpful;
    for (const [btn, vote, text] of [[up, "up", s.yes], [down, "down", s.no]]) {
      btn.setAttribute("aria-label", text);
      btn.title = text;
      btn.setAttribute("aria-pressed", item.vote === vote ? "true" : "false");
      btn.disabled = !!item.vote;
    }
  }

  function bubble(item) {
    const user = item.role === "user";
    const b = el("div", { class: "chatbot__msg chatbot__msg--" + (user ? "user" : "bot") });
    b.append(el("span", { class: "sr-only", text: user ? S().youSaid : S().sunnySaid }));
    const body = el("div", { class: "chatbot__body" });
    if (user) body.append(el("p", { text: item.text }));
    else body.append(rich(item.text));
    b.append(body);
    if (!user && item.source && onServer) b.append(feedbackRow(item));
    b._body = body;
    return b;
  }

  function addItem(item) {
    state.items.push(item);
    if (state.items.length > MAX_KEEP) state.items.splice(0, state.items.length - MAX_KEEP);
    const b = bubble(item);
    log.append(b);
    scrollDown();
    save();
    return b;
  }

  function renderAll() {
    log.replaceChildren(...state.items.map(bubble));
    renderChips();
    root.classList.toggle("has-history", state.items.some((i) => i.role === "user"));
  }

  function scrollDown() {
    log.scrollTop = log.scrollHeight;
  }

  function announce(text) {
    announcer.textContent = "";
    setTimeout(() => (announcer.textContent = text), 60);
  }

  function typing(on) {
    const existing = log.querySelector(".chatbot__typing");
    if (!on) return existing && existing.remove();
    if (existing) return;
    const t = el("div", { class: "chatbot__msg chatbot__msg--bot chatbot__typing" }, el("span", { class: "sr-only", text: S().typing }));
    for (let i = 0; i < 3; i++) t.append(el("span", { class: "chatbot__dot", "aria-hidden": "true" }));
    log.append(t);
    scrollDown();
    announce(S().typing);
  }

  function showAlert(msg) {
    alertBox.textContent = msg || "";
    alertBox.hidden = !msg;
  }

  let busy = false;
  function setBusy(on) {
    busy = on;
    sendBtn.disabled = on;
    form.setAttribute("aria-busy", on ? "true" : "false");
  }

  function ensureWelcome() {
    if (!state.items.length) addItem({ role: "assistant", text: S().welcome, welcome: true });
  }

  /** The conversation the server sees: no welcome, local notices or blocked messages. */
  const apiHistory = () =>
    state.items.filter((i) => !i.welcome && !i.local && !i.blocked).slice(-MAX_SEND).map((i) => ({ role: i.role, text: i.text }));

  async function send(text) {
    text = String(text || "").trim();
    if (!text || busy) return;
    const s = S();
    if (text.length > MAX_CHARS) return showAlert(s.tooLong);
    const personal = findPersonal(text);
    if (personal) {
      showAlert(s.privacyCheck(s.what[personal]));
      input.focus();
      return;
    }
    showAlert("");
    input.value = "";
    autoSize();
    const userItem = { role: "user", text };
    addItem(userItem);
    chips.hidden = true;
    root.classList.add("has-history");

    if (!onServer) {
      addItem({ role: "assistant", text: s.offline, local: true });
      announce(s.sunnySaid + plain(s.offline));
      return;
    }

    setBusy(true);
    typing(true);
    const item = { role: "assistant", text: "" };
    let b = null;
    let frame = 0;
    const paint = () => {
      frame = 0;
      if (!b) {
        typing(false);
        b = bubble(item);
        log.append(b);
      }
      b._body.replaceChildren(rich(item.text));
      scrollDown();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    let done = null;
    try {
      const res = await fetch(ENDPOINT + "?lang=" + state.lang, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson, application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ messages: apiHistory() }),
      });
      const type = res.headers.get("content-type") || "";
      if (!res.ok || !type.includes("ndjson") || !res.body) {
        const data = await res.json().catch(() => ({}));
        item.text = data.message || s.network;
        item.local = true;
      } else {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done: finished } = await reader.read();
          if (value) buf += decoder.decode(value, { stream: true });
          let nl;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line) continue;
            let ev;
            try {
              ev = JSON.parse(line);
            } catch {
              continue;
            }
            if (ev.type === "text") item.text += ev.text;
            else if (ev.type === "replace") item.text = ev.text;
            else if (ev.type === "done") done = ev;
            schedule();
          }
          if (finished) break;
        }
        if (!done) {
          if (!item.text) item.local = true;
          item.text = item.text ? item.text + "\n\n" + s.network : s.network;
        }
      }
    } catch {
      if (!item.text) item.local = true;
      item.text = item.text ? item.text + "\n\n" + s.network : s.network;
    }

    if (frame) cancelAnimationFrame(frame);
    typing(false);
    if (done) {
      if (done.source) item.source = done.source;
      if (done.mode === "privacy") {
        userItem.blocked = true; // never send it again
        item.local = true;
      }
    }
    // Replace the streamed bubble with the finished one (adds the feedback buttons).
    if (b) b.remove();
    state.items.push(item);
    if (state.items.length > MAX_KEEP) state.items.splice(0, state.items.length - MAX_KEEP);
    log.append(bubble(item));
    scrollDown();
    save();
    announce(S().sunnySaid + plain(item.text));
    setBusy(false);
    if (!isMobile()) input.focus();
  }

  async function vote(row, v) {
    const item = row._item;
    if (item.vote || !item.source) return;
    item.vote = v;
    updateFeedbackRow(row);
    save();
    announce(S().thanks);
    try {
      await fetch(FEEDBACK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ source: item.source, vote: v }),
      });
    } catch {
      /* a lost vote isn't worth bothering the visitor about */
    }
  }

  /* ---------- Open / close / start over / language ---------- */
  function checkMode() {
    if (!onServer || aiMode !== null) return;
    fetch("/api/chat/status", { headers: { Accept: "application/json" } })
      .then((r) => r.json())
      .then((d) => {
        aiMode = !!(d && d.mode === "ai");
        applyLanguage();
      })
      .catch(() => {});
  }

  function open(focus = true) {
    ensureWelcome();
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    launcher.classList.remove("is-bouncy");
    root.classList.add("is-open");
    if (isMobile()) document.documentElement.classList.add("chatbot-lock");
    state.open = true;
    save();
    checkMode();
    scrollDown();
    if (focus) requestAnimationFrame(() => input.focus());
  }

  function close() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    root.classList.remove("is-open");
    document.documentElement.classList.remove("chatbot-lock");
    state.open = false;
    save();
    launcher.focus();
  }

  function restart() {
    state.items = [];
    showAlert("");
    ensureWelcome();
    renderAll();
    root.classList.remove("has-history");
    save();
    input.focus();
  }

  function toggleLanguage() {
    state.lang = state.lang === "en" ? "es" : "en";
    // If nothing has been asked yet, greet again in the new language.
    if (!state.items.some((i) => i.role === "user")) {
      state.items = [];
      ensureWelcome();
      renderAll();
    }
    applyLanguage();
    save();
    langBtn.focus();
  }

  launcher.addEventListener("click", () => (panel.hidden ? open() : close()));
  closeBtn.addEventListener("click", close);
  restartBtn.addEventListener("click", restart);
  langBtn.addEventListener("click", toggleLanguage);
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  });
  chips.addEventListener("click", (e) => {
    const chip = e.target.closest(".chatbot__chip");
    if (chip) send(chip.textContent);
  });
  log.addEventListener("click", (e) => {
    const btn = e.target.closest(".chatbot__fb-btn");
    if (btn) return vote(btn.closest("[data-fb]"), btn.dataset.vote);
    // On phones the chat covers the page, so close it when a link takes the visitor to a page.
    if (e.target.closest("a") && isMobile()) {
      state.open = false;
      save();
    }
  });
  person.addEventListener("click", (e) => {
    if (e.target.closest("a") && isMobile()) {
      state.open = false;
      save();
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send(input.value);
    }
  });
  function autoSize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 140) + "px";
  }
  input.addEventListener("input", () => {
    autoSize();
    if (!alertBox.hidden && !findPersonal(input.value)) showAlert("");
  });

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open-chat]");
    if (t) {
      e.preventDefault();
      open();
    }
  });

  /* ---------- Start ---------- */
  renderAll();
  applyLanguage();
  if (state.open && !isMobile()) open(false); // carry an open chat over to the next page
  else if (!state.items.length && !reduceMotion) launcher.classList.add("is-bouncy");
})();
