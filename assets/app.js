/* Поведінка прототипу: меню, дані з site.config.js, демо-форми, відео-вікно, нотатки. */
{
  const C = window.SITE_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /** Text in [brackets] is a placeholder the expert still has to fill in: show it as such. */
  const txt = (v) => esc(v).replace(/\[([^\]]+)\]/g, '<span class="ph-t">[$1]</span>');
  const cur = C.currency || "€";
  const price = (p) => (p == null || p === "" ? txt("[ціна — уточнити]") : `${esc(p)} ${esc(cur)}`);
  const dur = (d) => (d == null || d === "" ? txt("[тривалість — уточнити]") : esc(d));

  /* ---------- name, contacts ---------- */
  $$("[data-cfg=name]").forEach((el) => (el.innerHTML = txt(C.expert?.name || "[Ім'я Прізвище]")));
  const contactsHtml = (C.contacts || [])
    .map((c) => {
      const val = c.href && /^https?:\/\//.test(c.href) ? `<a href="${esc(c.href)}" target="_blank" rel="noopener">${txt(c.value)}</a>` : txt(c.value);
      return `<li><span class="k">${esc(c.label)}</span><span>${val}</span></li>`;
    })
    .join("");
  $$("[data-cfg=contacts]").forEach((el) => (el.innerHTML = contactsHtml));
  $$("[data-cfg=contacts-inline]").forEach(
    (el) => (el.innerHTML = (C.contacts || []).map((c) => `<span>${esc(c.label)}: ${txt(c.value)}</span>`).join("")),
  );

  /* ---------- header: active page and mobile menu ---------- */
  const page = document.body.dataset.page;
  $$(".nav a").forEach((a) => {
    if (a.dataset.page === page) a.setAttribute("aria-current", "page");
  });
  const burger = $(".burger");
  const nav = $(".nav");
  burger?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
  });
  nav?.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      nav.classList.remove("open");
      burger?.setAttribute("aria-expanded", "false");
    }
  });

  /* ---------- prototype notes toggle ---------- */
  const notesBtn = $(".notes-btn");
  let notes = true;
  try {
    notes = localStorage.getItem("proto-notes") !== "off";
  } catch {}
  const setNotes = (on) => {
    document.body.classList.toggle("notes", on);
    notesBtn?.setAttribute("aria-pressed", String(on));
    try {
      localStorage.setItem("proto-notes", on ? "on" : "off");
    } catch {}
  };
  setNotes(notes);
  notesBtn?.addEventListener("click", () => setNotes(!document.body.classList.contains("notes")));

  /* ---------- coaching: formats ---------- */
  const formats = C.coachingFormats || [];
  const fmtBox = $("#formats");
  if (fmtBox) {
    fmtBox.innerHTML = formats
      .map(
        (f, i) => `
      <article class="fmt">
        <p class="eyebrow">Формат ${i + 1}</p>
        <h3>${txt(f.title)}</h3>
        ${f.note ? `<span class="tag">${esc(f.note)}</span>` : ""}
        <p class="muted">${txt(f.description)}</p>
        <dl>
          <div><dt>Для кого підходить</dt><dd>${txt(f.forWhom)}</dd></div>
          <div><dt>Очікуваний результат</dt><dd>${txt(f.result)}</dd></div>
          <div><dt>Тривалість</dt><dd>${dur(f.duration)}</dd></div>
        </dl>
        <div class="meta"><span class="muted small">Вартість</span><span class="price">${price(f.price)}</span></div>
        <button type="button" class="btn" data-book="${esc(f.id)}">Записатися на сесію</button>
      </article>`,
      )
      .join("");
  }

  /* ---------- coaching: promo (hidden when disabled or expired) ---------- */
  const promo = C.promo || {};
  const promoOn = (() => {
    if (!promo.enabled) return false;
    if (!promo.endsAt) return true;
    const end = new Date(`${promo.endsAt}T23:59:59`);
    return isNaN(end) ? true : new Date() <= end;
  })();
  const promoSec = $("#promo");
  if (promoSec) {
    if (!promoOn) promoSec.hidden = true;
    else {
      $("#promo-title").innerHTML = txt(promo.title);
      $("#promo-text").innerHTML = txt(promo.text);
      $("#promo-cond").innerHTML = txt(promo.conditions);
      $("#promo-price").textContent = `${promo.price} ${cur}`;
      if (promo.endsAt) $("#promo-end").textContent = `Діє до ${new Date(promo.endsAt + "T12:00:00").toLocaleDateString("uk-UA")}`;
    }
  }

  /* ---------- coaching: reviews ---------- */
  const rev = C.reviews || {};
  const revSec = $("#reviews");
  if (revSec) {
    if (rev.show === false) revSec.hidden = true;
    else {
      const items = rev.items?.length
        ? rev.items
        : [1, 2, 3].map((n) => ({ name: `[Ім'я клієнта ${n}]`, role: "[Хто це: сфера, проєкт]", text: "[Текст реального відгуку, опублікований з дозволу клієнта]", ph: true }));
      $("#review-list").innerHTML = items
        .map(
          (r) => `
        <figure class="review">
          <blockquote style="margin:0">${txt(r.text)}</blockquote>
          <figcaption class="who"><span class="ph ava" aria-hidden="true"></span><span><strong>${txt(r.name)}</strong><br><span class="muted small">${txt(r.role)}</span></span></figcaption>
        </figure>`,
        )
        .join("");
      if (!rev.items?.length) $("#review-note").hidden = false;
    }
  }

  /* ---------- coaching: booking form select ---------- */
  const sel = $("#b-format");
  if (sel) {
    sel.innerHTML =
      `<option value="">Оберіть формат</option>` +
      formats.map((f) => `<option value="${esc(f.id)}">${esc(f.title.replace(/[[\]]/g, ""))}</option>`).join("") +
      `<option value="unsure">Ще не визначилася / не визначився</option>`;
  }
  const promoRow = $("#b-promo-row");
  if (promoRow) promoRow.hidden = !promoOn;
  if (promoOn && $("#b-promo-label")) $("#b-promo-label").textContent = `Скористатися пропозицією «${promo.title}» (${promo.price} ${cur})`;

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-book]");
    if (!b) return;
    const target = $("#zapys");
    if (!target) return;
    if (sel && b.dataset.book && b.dataset.book !== "promo") sel.value = b.dataset.book;
    if (b.dataset.book === "promo" && $("#b-promo")) $("#b-promo").checked = true;
    target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setTimeout(() => $("#b-name")?.focus({ preventScroll: true }), 450);
  });

  /* ---------- video: formats and portfolio ---------- */
  const vf = $("#video-formats");
  if (vf) {
    vf.innerHTML = (C.videoFormats || [])
      .map(
        (f, i) => `
      <article class="card">
        <p class="eyebrow">Формат ${i + 1}</p>
        <h3>${txt(f.title)}</h3>
        <p class="muted">${txt(f.description)}</p>
        <p class="small"><span class="muted">Вартість: </span>${f.price == null ? txt("[за домовленістю — уточнити]") : price(f.price)}</p>
      </article>`,
      )
      .join("");
  }
  const pfSel = $("#v-format");
  if (pfSel) {
    pfSel.innerHTML =
      `<option value="">Оберіть формат</option>` +
      (C.videoFormats || []).map((f) => `<option value="${esc(f.id)}">${esc(f.title)}</option>`).join("") +
      `<option value="other">Інше</option>`;
  }
  const pf = $("#portfolio-list");
  const items = C.portfolio || [];
  if (pf) {
    pf.innerHTML = items
      .map(
        (p, i) => `
      <button type="button" class="pf-item" data-video="${i}" aria-label="Відкрити відео: ${esc(p.title.replace(/[[\]]/g, ""))}">
        <span class="ph r169 play"><span>Прев'ю відео ${i + 1} (16:9)</span></span>
        <span class="muted small">${txt(p.type)}</span>
        <h3>${txt(p.title)}</h3>
        <span class="muted">${txt(p.description)}</span>
      </button>`,
      )
      .join("");
  }
  const dlg = $("#video-modal");
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-video]");
    if (!b || !dlg) return;
    const p = items[Number(b.dataset.video)];
    $("#vm-title").innerHTML = txt(p.title);
    $("#vm-desc").innerHTML = txt(p.description);
    const link = $("#vm-link");
    if (p.videoUrl) {
      link.hidden = false;
      link.href = p.videoUrl;
    } else link.hidden = true;
    dlg.showModal();
  });
  $("#vm-close")?.addEventListener("click", () => dlg.close());
  dlg?.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });

  /* ---------- demo forms: validate, show confirmation, send nothing ---------- */
  $$("form.demo").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      $$("[data-req]", form).forEach((f) => {
        const bad = f.type === "checkbox" ? !f.checked : !f.value.trim();
        f.setAttribute("aria-invalid", String(bad));
        const err = f.closest(".field, .check")?.querySelector(".err");
        if (err) err.hidden = !bad;
        if (bad && ok) {
          f.focus();
          ok = false;
        }
      });
      if (!ok) return;
      const done = document.getElementById(form.dataset.done);
      form.hidden = true;
      if (done) {
        done.hidden = false;
        done.focus();
      }
      form.reset();
    });
  });
  $$("[data-again]").forEach((b) =>
    b.addEventListener("click", () => {
      const form = document.getElementById(b.dataset.again);
      b.closest(".done").hidden = true;
      form.hidden = false;
      form.querySelector("input")?.focus();
    }),
  );
}
