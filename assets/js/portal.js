/* 365 Kids LLC Provider Portal: small progressive enhancements (the portal works without JavaScript). */
(function () {
  "use strict";
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Ask before destructive actions (delete, remove access).
  $$("form[data-confirm]").forEach((form) =>
    form.addEventListener("submit", (e) => {
      if (!window.confirm(form.dataset.confirm)) e.preventDefault();
    })
  );

  // Show / hide password.
  $$("[data-password-toggle]").forEach((btn) => {
    const input = document.getElementById(btn.getAttribute("aria-controls"));
    if (!input) return;
    btn.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      btn.querySelector(".icon-eye").hidden = show;
      btn.querySelector(".icon-eye-off").hidden = !show;
    });
  });

  // Sidebar menu: collapsed by default on small screens, always open on large ones.
  const menu = document.querySelector("[data-pnav]");
  if (menu) {
    const mq = window.matchMedia("(max-width: 960px)");
    const sync = () => { menu.open = !mq.matches; };
    sync();
    mq.addEventListener("change", sync);
  }

  // Move focus to the error summary so screen reader users hear what to fix.
  const summary = document.querySelector("[data-error-summary]");
  if (summary) summary.focus();

  // Select one-time passwords / links for easy copying.
  $$("[data-select-on-focus]").forEach((el) => {
    el.addEventListener("focus", () => el.select());
    el.addEventListener("click", () => el.select());
  });

  // Prevent double submissions (for example, a large upload clicked twice).
  $$("form.pform").forEach((form) =>
    form.addEventListener("submit", () => {
      const btn = form.querySelector('[type="submit"]');
      if (btn) setTimeout(() => { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }, 0);
    })
  );
})();
