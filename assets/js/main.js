/* ==========================================================================
   365 Kids LLC — Site scripts (no dependencies)
   ========================================================================== */

/* --------------------------------------------------------------------------
   SITE CONFIGURATION: edit these values when you go live.
   formEndpoints: where each form is sent. The included Node.js server handles
   /api/forms/... (it validates, stores and emails the office). When the pages are
   opened straight from disk (file://) nothing is sent; visitors are asked to call
   or email instead, so no message is silently lost.
   PRIVACY: the website's forms are for general questions and job applications
   only. They intentionally do not ask for a child's name, date of birth,
   diagnosis or other medical information. Referrals go directly to the county
   or NYC Early Intervention Program (see refer.html).
   -------------------------------------------------------------------------- */
const SITE_CONFIG = {
  phone: "(212) 335-2860",
  phoneHref: "+12123352860",
  email: "hmarkan@365kidsllc.com",
  formEndpoints: {
    inquiry: "/api/forms/inquiry",
    contact: "/api/forms/contact",
    careers: "/api/forms/careers",
  },
  jobsEndpoint: "/api/jobs",
};

(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Header shadow on scroll + back-to-top ---------- */
  const header = $("[data-header]");
  const toTop = $("[data-to-top]");
  const onScroll = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (toTop) toTop.classList.toggle("is-visible", y > 700);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      const skip = $("#main");
      if (skip) skip.focus({ preventScroll: true });
    });
  }

  /* ---------- Mobile navigation drawer ---------- */
  const toggle = $(".nav-toggle");
  const nav = $("#primary-nav");
  const backdrop = $(".nav-backdrop");
  const mq = window.matchMedia("(max-width: 1279px)");

  function setNav(open) {
    if (!toggle || !nav) return;
    root.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (backdrop) backdrop.hidden = !open;
    if (open) {
      const first = nav.querySelector("a");
      if (first) setTimeout(() => first.focus(), 60);
    }
  }
  if (toggle && nav) {
    toggle.addEventListener("click", () => setNav(toggle.getAttribute("aria-expanded") !== "true"));
    if (backdrop) backdrop.addEventListener("click", () => setNav(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && root.classList.contains("nav-open")) {
        setNav(false);
        toggle.focus();
      }
      // keep keyboard focus inside the open drawer
      if (e.key === "Tab" && root.classList.contains("nav-open") && mq.matches) {
        const items = [toggle, ...$$("a, button", nav)].filter((el) => el.offsetParent !== null);
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
    mq.addEventListener("change", (e) => { if (!e.matches) setNav(false); });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window && !reduceMotion) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const end = parseInt(el.dataset.count, 10);
        const start = performance.now();
        const dur = 1400;
        const tick = (now) => {
          const p = Math.min((now - start) / dur, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        co.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => co.observe(el));
  }

  /* ---------- Tabs (WAI-ARIA tabs pattern) ---------- */
  $$("[data-tabs]").forEach((tabs) => {
    const tabList = $$('[role="tab"]', tabs);
    const select = (tab, focus) => {
      tabList.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    };
    tabList.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab, false));
      tab.addEventListener("keydown", (e) => {
        let idx = null;
        if (e.key === "ArrowRight") idx = (i + 1) % tabList.length;
        if (e.key === "ArrowLeft") idx = (i - 1 + tabList.length) % tabList.length;
        if (e.key === "Home") idx = 0;
        if (e.key === "End") idx = tabList.length - 1;
        if (idx !== null) { e.preventDefault(); select(tabList[idx], true); }
      });
    });
  });

  /* ---------- Careers: searchable, filterable job listings ---------- */
  const online = /^https?:$/.test(location.protocol);
  const jobSearch = $("[data-job-search]");
  const jobsWrap = $("[data-jobs]");
  if (jobSearch && jobsWrap) {
    const countEl = $("[data-job-count]");
    const emptyEl = $("[data-jobs-empty]");
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const TONES = { Therapy: "t-coral", "Special Education": "t-butter", ABA: "t-lav", "Service Coordination": "t-mint" };
    // Reuse the icons already in the page for jobs loaded from the server.
    const iconFor = {};
    $$("[data-job]", jobsWrap).forEach((j) => { iconFor[j.dataset.discipline] = iconFor[j.dataset.discipline] || $(".icon-badge", j).innerHTML; });
    const grab = (sel) => { const t = $(sel, jobsWrap); return t ? t.outerHTML : ""; };
    const tagIcon = grab(".job__tags .t-sky .icon");
    const pinIcon = grab(".job__loc .icon");

    const filter = () => {
      const q = jobSearch.q.value.trim().toLowerCase();
      const d = jobSearch.discipline.value, l = jobSearch.location.value, t = jobSearch.type.value;
      let shown = 0;
      const jobs = $$("[data-job]", jobsWrap);
      jobs.forEach((job) => {
        const ok = (!q || job.textContent.toLowerCase().includes(q)) && (!d || job.dataset.discipline === d) &&
          (!l || job.dataset.locations.split(", ").includes(l)) && (!t || job.dataset.type === t);
        job.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = `Showing ${shown} of ${jobs.length} open position${jobs.length === 1 ? "" : "s"}`;
      if (emptyEl) emptyEl.hidden = shown > 0;
    };

    const render = (jobs) => {
      jobsWrap.innerHTML = jobs.map((j) => {
        const tone = TONES[j.discipline] || "t-teal";
        const locs = String(j.locations).split(",").map((x) => x.trim()).filter(Boolean).join(", ");
        const reqs = String(j.requirements || "").split("\n").filter((r) => r.trim()).map((r) => `<li>${esc(r)}</li>`).join("");
        return `<article class="job job--full" data-job data-discipline="${esc(j.discipline)}" data-type="${esc(j.employment_type)}" data-locations="${esc(locs)}">
          <span class="icon-badge ${tone}">${iconFor[j.discipline] || Object.values(iconFor)[0] || ""}</span>
          <div class="job__main"><h3>${esc(j.title)}</h3>
            <div class="job__tags"><span class="tag ${tone}">${esc(j.discipline)}</span><span class="tag t-sky">${tagIcon} ${esc(j.employment_type)}</span></div>
            <p class="job__loc">${pinIcon}<span>${esc(locs)}</span></p><p>${esc(j.summary)}</p>
            ${reqs ? `<details class="job__reqs"><summary>Requirements</summary><ul class="checklist checklist--compact">${reqs}</ul></details>` : ""}</div>
          <a class="btn btn--primary btn--sm" href="#apply" data-apply-role="${esc(j.title)}">Apply<span class="sr-only"> for ${esc(j.title)}</span></a></article>`;
      }).join("");
      filter();
    };

    jobSearch.addEventListener("input", filter);
    jobSearch.addEventListener("change", filter);
    jobSearch.addEventListener("submit", (e) => e.preventDefault());
    jobSearch.addEventListener("reset", () => setTimeout(filter, 0));
    $$("[data-show-discipline]").forEach((a) => a.addEventListener("click", () => {
      jobSearch.reset();
      jobSearch.discipline.value = a.dataset.showDiscipline;
      filter();
    }));
    filter();

    // Load the current postings (managed in the admin dashboard) when served by the website's server.
    if (online && SITE_CONFIG.jobsEndpoint) {
      fetch(SITE_CONFIG.jobsEndpoint, { headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data) => { if (data && Array.isArray(data.jobs)) render(data.jobs); })
        .catch(() => {}); // keep the listings built into the page
    }
  }

  // "Apply" on a job listing fills in the position and discipline on the application form.
  const DISCIPLINE_MATCH = [
    [/speech/i, "Speech-Language Pathologist"], [/occupational/i, "Occupational Therapist"], [/physical/i, "Physical Therapist"],
    [/special education|special instruction/i, "Special Education Teacher"], [/assistant|cbaa/i, "ABA Provider (Certified Behavior Analyst Assistant)"],
    [/behavior analyst|aba/i, "ABA Provider (Licensed Behavior Analyst)"], [/coordinat/i, "Service Coordinator"],
  ];
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-apply-role]");
    if (!link) return;
    const role = link.dataset.applyRole;
    const pos = $("#c-position");
    if (pos) pos.value = role;
    const sel = $("#c-discipline");
    const m = DISCIPLINE_MATCH.find(([re]) => re.test(role));
    if (sel && m) sel.value = m[1];
  });

  /* ---------- Language Help: "Translate this website" links (opt-in, opens Google Translate) ---------- */
  const tList = $("[data-translate-list]");
  if (tList) {
    const live = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname);
    const home = location.origin + "/";
    $$("[data-tl]", tList).forEach((a) => {
      if (live) {
        a.href = `https://translate.google.com/translate?sl=en&tl=${a.dataset.tl}&u=${encodeURIComponent(home)}`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.insertAdjacentHTML("beforeend", '<span class="sr-only"> (opens Google Translate in a new tab)</span>');
      } else {
        a.removeAttribute("href");
        a.setAttribute("aria-disabled", "true");
      }
    });
    const note = $("[data-translate-note]");
    if (note) note.hidden = live;
  }

  /* ---------- Password visibility ---------- */
  $$("[data-password-toggle]").forEach((btn) => {
    const input = document.getElementById(btn.getAttribute("aria-controls"));
    btn.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      $(".icon-eye", btn).hidden = show;
      $(".icon-eye-off", btn).hidden = !show;
    });
  });
  $$("[data-reveal-target]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.revealTarget);
      if (!target) return;
      target.hidden = !target.hidden;
      btn.setAttribute("aria-expanded", String(!target.hidden));
    })
  );

  /* ---------- Forms: validation + submission ---------- */
  const ERROR_ICON =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>';

  const labelFor = (field, form) => {
    if (field.dataset.label) return field.dataset.label;
    const lbl = form.querySelector(`label[for="${field.id}"]`);
    return lbl ? lbl.textContent.replace("*", "").replace(/\(optional\)/i, "").trim() : field.name;
  };

  function ageInMonths(dob) {
    const now = new Date();
    let months = (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth());
    if (now.getDate() < dob.getDate()) months--;
    return months;
  }

  function validateField(field) {
    const v = (field.value || "").trim();
    if (field.type === "checkbox" && field.required && !field.checked) return field.dataset.msgRequired || "Please check this box to continue.";
    if (field.required && !v)
      return field.dataset.msgRequired ||
        `Please ${field.tagName === "SELECT" ? "select" : "enter"} ${field.dataset.article || "your"} ${labelFor(field, field.form).toLowerCase()}.`;
    if (!v) return "";
    if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Please enter a valid email address, like name@example.com.";
    if (field.type === "tel" && v.replace(/\D/g, "").length < 10) return "Please enter a 10-digit phone number, including area code.";
    if (field.dataset.validate === "zip" && !/^\d{5}(-\d{4})?$/.test(v)) return "Please enter a 5-digit ZIP code.";
    if (field.dataset.validate === "dob") {
      const d = new Date(v + "T00:00:00");
      if (isNaN(d)) return "Please enter a valid date of birth.";
      if (d > new Date()) return "The date of birth can't be in the future.";
      if (ageInMonths(d) >= 36)
        return "Early Intervention serves children under age 3. For children 3 and older, contact your school district's Committee on Preschool Special Education (CPSE) — or call us and we'll point you in the right direction.";
    }
    if (field.dataset.validate === "no-private" && /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/.test(v))
      return "For your family's privacy, please remove dates (such as a date of birth) from your message. We'll talk about details privately.";
    if (field.type === "file" && field.files && field.files[0]) {
      const file = field.files[0];
      if (file.size > 5 * 1024 * 1024) return "Please upload a file smaller than 5 MB.";
      if (!/\.(pdf|docx?|rtf)$/i.test(file.name)) return "Please upload a PDF or Word document.";
    }
    return "";
  }

  function validateGroup(group) {
    const inputs = $$("input", group);
    if (group.dataset.required !== undefined && !inputs.some((i) => i.checked)) {
      return group.dataset.msgRequired || "Please choose an option.";
    }
    return "";
  }

  function showError(el, msg) {
    const id = (el.id || el.dataset.groupId) + "-error";
    let err = document.getElementById(id);
    const container = el.closest(".field, .choice-group, .checkbox") || el.parentElement;
    if (msg) {
      if (!err) {
        err = document.createElement("p");
        err.className = "field-error";
        err.id = id;
        const anchor = el.classList.contains("choice-group") ? el : el.type === "checkbox" ? container.parentElement : container;
        anchor.appendChild(err);
      }
      err.innerHTML = ERROR_ICON + "<span></span>";
      err.lastChild.textContent = msg;
      el.setAttribute("aria-invalid", "true");
      const describedBy = (el.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
      if (!describedBy.includes(id)) el.setAttribute("aria-describedby", describedBy.concat(id).join(" "));
      if (el.type === "checkbox") container.classList.add("checkbox--invalid");
    } else {
      if (err) err.remove();
      el.removeAttribute("aria-invalid");
      const describedBy = (el.getAttribute("aria-describedby") || "").split(" ").filter((x) => x && x !== id);
      if (describedBy.length) el.setAttribute("aria-describedby", describedBy.join(" "));
      else el.removeAttribute("aria-describedby");
      if (el.type === "checkbox") container.classList.remove("checkbox--invalid");
    }
  }

  function validateForm(form) {
    const errors = [];
    $$("input, select, textarea", form).forEach((field) => {
      if (field.type === "radio" || field.closest(".choice-group") || field.type === "hidden" || field.type === "submit") return;
      const msg = validateField(field);
      showError(field, msg);
      if (msg) errors.push({ el: field, msg, label: labelFor(field, form) });
    });
    $$(".choice-group", form).forEach((group) => {
      const msg = validateGroup(group);
      showError(group, msg);
      if (msg) errors.push({ el: $("input", group), msg, label: group.dataset.label || "Selection" });
    });
    return errors;
  }

  function setAlert(form, type, html) {
    const alert = $("[data-form-alert]", form);
    if (!alert) return;
    alert.className = `form-alert form-alert--${type}`;
    alert.innerHTML = html;
    alert.hidden = false;
    alert.setAttribute("tabindex", "-1");
    alert.focus({ preventScroll: true });
    alert.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
  }

  const ICONS = {
    error: ERROR_ICON,
    info: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    success: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
  };
  const contactLine = () =>
    `call us at <a href="tel:${SITE_CONFIG.phoneHref}">${SITE_CONFIG.phone}</a> or email <a href="mailto:${SITE_CONFIG.email}">${SITE_CONFIG.email}</a>`;

  let pointerIsDown = false;
  document.addEventListener("pointerdown", () => { pointerIsDown = true; }, true);
  document.addEventListener("pointerup", () => { pointerIsDown = false; }, true);
  document.addEventListener("pointercancel", () => { pointerIsDown = false; }, true);

  $$("form[data-form]").forEach((form) => {
    const kind = form.dataset.form;
    let attempted = false;

    form.addEventListener("input", (e) => {
      if (!attempted) return;
      const t = e.target;
      const group = t.closest(".choice-group");
      if (group) showError(group, validateGroup(group));
      else showError(t, validateField(t));
    });
    form.addEventListener("change", (e) => {
      const group = e.target.closest(".choice-group");
      if (attempted && group) showError(group, validateGroup(group));
      if (attempted && e.target.type === "file") showError(e.target, validateField(e.target));
    });
    $$("input, select, textarea", form).forEach((f) =>
      f.addEventListener("blur", () => {
        if (f.closest(".choice-group") || f.type === "checkbox") return;
        if (!f.value.trim()) return;
        // If the field lost focus because of a mouse/touch press, wait until the press ends,
        // so a message appearing (and moving the layout) can't make that click miss.
        const run = () => showError(f, validateField(f));
        if (pointerIsDown) document.addEventListener("pointerup", () => setTimeout(run, 0), { once: true });
        else run();
      })
    );

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      attempted = true;
      const errors = validateForm(form);
      if (errors.length) {
        const items = errors
          .map((er) => `<li><a href="#${er.el.id}" data-jump="${er.el.id}">${er.label}</a></li>`)
          .join("");
        setAlert(
          form,
          "error",
          `${ICONS.error}<div><strong>Please check ${errors.length === 1 ? "1 field" : errors.length + " fields"} below.</strong><ul>${items}</ul></div>`
        );
        $$("[data-jump]", form).forEach((a) =>
          a.addEventListener("click", (ev) => {
            ev.preventDefault();
            const target = document.getElementById(a.dataset.jump);
            if (target) { target.focus(); target.scrollIntoView({ block: "center" }); }
          })
        );
        return;
      }

      const endpoint = /^https?:$/.test(location.protocol) ? SITE_CONFIG.formEndpoints[kind] : "";
      if (!endpoint) {
        setAlert(
          form,
          "info",
          `${ICONS.info}<div><strong>Thank you — your details look good, but online submissions aren't switched on yet, so this form has not been sent.</strong> To make sure we receive your ${kind === "careers" ? "application" : kind === "inquiry" ? "inquiry" : "message"}, please ${contactLine()}.</div>`
        );
        return;
      }

      const btn = $('[type="submit"]', form);
      const btnHtml = btn.innerHTML;
      btn.classList.add("is-loading");
      btn.textContent = "Sending…";
      try {
        const res = await fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" }, credentials: "same-origin" });
        let data = {};
        try { data = await res.json(); } catch (_) { /* not JSON */ }
        const clean = (t) => String(t).replace(/[<>&]/g, "");
        if (!res.ok) {
          if (res.status === 400 && data.errors) {
            // Show the server's messages next to the matching fields.
            const items = Object.entries(data.errors).map(([name, msg]) => {
              const input = form.querySelector(`[name="${name}"]`);
              const target = input ? input.closest(".choice-group") || input : null;
              if (target) showError(target, msg);
              const id = target ? target.id : "";
              return `<li>${id ? `<a href="#${id}">` : ""}${clean(msg)}${id ? "</a>" : ""}</li>`;
            }).join("");
            setAlert(form, "error", `${ICONS.error}<div><strong>Please check the following:</strong><ul>${items}</ul></div>`);
            return;
          }
          if (data.message) {
            setAlert(form, "error", `${ICONS.error}<div><strong>${clean(data.message)}</strong> You can also ${contactLine()}.</div>`);
            return;
          }
          throw new Error("Request failed: " + res.status);
        }
        const success = $("[data-form-success]", form.parentElement);
        if (success) {
          form.hidden = true;
          success.hidden = false;
          success.setAttribute("tabindex", "-1");
          success.focus();
          success.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
        } else {
          setAlert(form, "success", `${ICONS.success}<div><strong>Thank you!</strong> We received your message and will be in touch soon.</div>`);
          form.reset();
        }
      } catch (err) {
        setAlert(form, "error", `${ICONS.error}<div><strong>Sorry — something went wrong sending your form.</strong> Please try again, or ${contactLine()}.</div>`);
      } finally {
        btn.classList.remove("is-loading");
        btn.innerHTML = btnHtml;
      }
    });
  });

  /* ---------- Date inputs: don't allow future dates ---------- */
  $$('input[type="date"][data-validate="dob"]').forEach((input) => {
    const t = new Date();
    input.max = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  });

  /* "Print this page" buttons (hidden until JavaScript is available) */
  $$("[data-print]").forEach((btn) => {
    btn.hidden = false;
    btn.addEventListener("click", () => window.print());
  });
})();
