const $ = (sel) => document.querySelector(sel);
const src = (p) => encodeURI(p.img);
const brl = (v) => v.toLocaleString(LOCALES[LANG], { style: "currency", currency: "BRL" });
const optName = (o) => tn(`opt.${o.id}`, o.name);
const stepTitle = (s) => tn(`step.${s.id}.title`, s.title);
const groupLabel = (g) => tn(`group.${g.key}`, g.label);

// ---------- Catálogo por tipo ----------
let currentType = "militar";
const typeProducts = (type) => PRODUCTS.filter((p) => p.type === type);
const feats = (type) => [1, 2, 3, 4].map((i) => t(`type.${type}.c${i}`));

function renderCollection(type) {
  currentType = type;
  $("#collection").innerHTML = `
    <div class="collection__info">
      <h3>${t(`type.${type}`)}</h3>
      <p>${t(`type.${type}.desc`)}</p>
      <h4>${t("detail.features")}</h4>
      <ul>${feats(type).map((f) => `<li>${f}</li>`).join("")}</ul>
    </div>
    <div class="collection__imgs">
      ${typeProducts(type)
        .slice(0, 2)
        .map(
          (p) => `
        <button class="collection__card" data-id="${p.id}">
          <img src="${src(p)}" alt="${p.name}" loading="lazy" />
          <span>${p.name}</span>
        </button>`
        )
        .join("")}
    </div>`;
}

document.querySelectorAll(".filter").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderCollection(btn.dataset.filter);
  })
);

// ---------- Detalhe do modelo ----------
// Enquanto as fotos de outros ângulos não existem, gera placeholders SVG.
// Para usar fotos reais, adicione imgs: ["foto1.png", "foto2.png", ...] ao produto em data.js.
const uri = (s) => (s.startsWith("data:") ? s : encodeURI(s));
const ph = (label) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#14171a"/><text x="200" y="205" fill="#596068" font-family="sans-serif" font-size="17" text-anchor="middle">${label}</text></svg>`
  );
const photosOf = (p) => p.imgs ?? [p.img, ph(`${p.name} — ${t("detail.placeholder", { n: 2 })}`), ph(`${p.name} — ${t("detail.placeholder", { n: 3 })}`)];

let detailList = [],
  detailIdx = 0,
  photoIdx = 0;

// Sincroniza o detalhe com a URL (#produto=<id>): link direto por modelo
// e botão voltar/avançar do navegador abrindo e fechando a tela.
const productFromHash = () => {
  if (!location.hash.startsWith("#produto=")) return null;
  const id = location.hash.slice(9);
  return PRODUCTS.some((p) => p.id === id) ? id : null;
};

function openDetail(id, push = true) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return;
  detailList = typeProducts(p.type);
  detailIdx = Math.max(0, detailList.findIndex((x) => x.id === id));
  photoIdx = 0;
  renderDetail();
  $("#detail").hidden = false;
  document.body.style.overflow = "hidden";
  if (push && productFromHash() !== id) history.pushState(null, "", `#produto=${id}`);
}

const closeDetail = (back = true) => {
  if ($("#detail").hidden) return;
  $("#detail").hidden = true;
  document.body.style.overflow = "";
  if (back && productFromHash()) history.back();
};

const navDetail = (dir) => {
  detailIdx = (detailIdx + dir + detailList.length) % detailList.length;
  photoIdx = 0;
  renderDetail();
  history.replaceState(null, "", `#produto=${detailList[detailIdx].id}`);
};

// Botão voltar/avançar e edição manual do hash mantêm o detalhe em sincronia
const syncFromHash = () => {
  const id = productFromHash();
  if (id) openDetail(id, false);
  else closeDetail(false);
};
window.addEventListener("popstate", syncFromHash);
window.addEventListener("hashchange", syncFromHash);

function renderDetail() {
  const p = detailList[detailIdx];
  const photos = photosOf(p);
  $("#detail-img").src = uri(photos[photoIdx]);
  $("#detail-img").alt = p.name;
  $("#detail-photos").innerHTML = photos
    .map((f, i) => `<button class="thumb ${i === photoIdx ? "active" : ""}" data-photo="${i}"><img src="${uri(f)}" alt="" /></button>`)
    .join("");
  $("#detail-tag").textContent = t(`type.${p.type}`);
  $("#detail-name").textContent = p.name;
  $("#detail-desc").textContent = t(`type.${p.type}.desc`);
  $("#detail-feats").innerHTML = feats(p.type).map((f) => `<li>${f}</li>`).join("");
  $("#detail-quote").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t("wa.quote", { name: p.name }))}`;
}

const openLightbox = (source, caption) => {
  $("#lightbox-img").src = source;
  $("#lightbox-caption").textContent = caption;
  $("#lightbox").hidden = false;
};

$("#collection").addEventListener("click", (e) => {
  const card = e.target.closest(".collection__card");
  if (card) openDetail(card.dataset.id);
});
$("#detail-close").addEventListener("click", closeDetail);
$("#detail-prev").addEventListener("click", () => navDetail(-1));
$("#detail-next").addEventListener("click", () => navDetail(1));
$("#detail").addEventListener("click", (e) => e.target === $("#detail") && closeDetail());
$("#detail-photos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-photo]");
  if (b) {
    photoIdx = +b.dataset.photo;
    renderDetail();
  }
});
$("#detail-img").addEventListener("click", () => openLightbox($("#detail-img").src, detailList[detailIdx].name));

$("#lightbox").addEventListener("click", (e) => {
  if (e.target.id !== "lightbox-img") $("#lightbox").hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!$("#lightbox").hidden) $("#lightbox").hidden = true;
    else if (!$("#detail").hidden) closeDetail();
  }
  if (!$("#detail").hidden && $("#lightbox").hidden) {
    if (e.key === "ArrowLeft") navDetail(-1);
    if (e.key === "ArrowRight") navDetail(1);
  }
});

// ---------- Monte o seu relógio ----------
const GROUPS = BUILDER_STEPS.flatMap((step, si) => step.groups.map((g) => ({ ...g, step, si, key: `${step.id}.${g.id}` })));
const LAYERS = GROUPS.filter((g) => g.layer).sort((a, b) => a.layer - b.layer);
const groupOf = (key) => GROUPS.find((g) => g.key === key);
const state = {};
let activeStep = 0;

const CHEVRON = `<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" /></svg>`;

function optionHTML(g, o) {
  const visual = g.kind === "image" ? `<span class="opt__img"><img src="${src(o)}" alt="" loading="lazy" /></span>` : "";
  const price = o.price ? `<span class="opt__price">+ ${brl(o.price)}</span>` : "";
  return `<button class="opt opt--${g.kind}" data-key="${g.key}" data-id="${o.id}" title="${optName(o)}">
      ${visual}<span class="opt__label">${optName(o)}</span>${g.kind === "image" ? price : ""}
    </button>`;
}

function groupHTML(g) {
  const opts = `<div class="opts opts--${g.kind} ${g.zoom ? "opts--zoom" : ""}">${g.options.map((o) => optionHTML(g, o)).join("")}</div>`;
  return `<div class="group ${g.wide ? "group--wide" : ""}">
      <h4>${groupLabel(g)}</h4>
      ${g.kind === "image" ? `<div class="carousel">${opts}<button class="carousel__next" aria-label="${t("carousel.more")}">${CHEVRON}</button></div>` : opts}
    </div>`;
}

// Empilha as camadas selecionadas (pulseira, caixa, dial, ponteiros)
// O dial é encaixado na janela (borda interna do bezel) da caixa escolhida e os ponteiros no centro do dial.
// Retorna [x, y, escala] com x/y em fração da largura do canvas (2:3).
const FRAME = GROUPS.find((g) => g.frame);
function fit(g, o) {
  const frame = state[FRAME.key];
  const s = frame?.scale ?? 1;
  if (g === FRAME) return [0, 0, s];
  const [wx, wy, wd] = frame?.window ?? [0, 0, 0.55];
  if (o.disc) {
    const [dx, dy, dd] = o.disc;
    const k = (s * wd) / dd;
    return [s * wx - k * dx, s * wy - k * dy, k];
  }
  if (o.pivot) {
    const [px, py, pr] = o.pivot;
    const k = (s * wd * 0.46) / pr;
    return [s * wx - k * px, s * wy - k * py, k];
  }
  return [0, 0, o.scale ?? 1];
}

const watchHTML = () =>
  LAYERS.filter((g) => state[g.key])
    .map((g) => {
      const o = state[g.key];
      const [x, y, k] = fit(g, o);
      const t = `transform:translate(${(x * 100).toFixed(3)}%,${((y * 200) / 3).toFixed(3)}%) scale(${k.toFixed(4)})`;
      return `<img src="${src(o)}" alt="${optName(o)}" style="z-index:${g.layer};${t}" />`;
    })
    .join("");

function renderBuilder() {
  $("#stepper").innerHTML = BUILDER_STEPS.map(
    (s, i) => `<li><button class="stepper__item" data-step="${i}"><span class="stepper__num">${i + 1}</span>${stepTitle(s)}</button></li>`
  ).join(`<li class="stepper__sep" aria-hidden="true">${CHEVRON}</li>`);

  $("#steps").innerHTML = BUILDER_STEPS.map(
    (s, i) => `
    <article class="step open" id="step-${s.id}" data-step="${i}">
      <header class="step__head">
        <div><h3 class="serif">${i + 1}. ${stepTitle(s)}</h3><p class="muted">${tn(`step.${s.id}.desc`, s.desc)}</p></div>
        <span class="step__chev">${CHEVRON}</span>
      </header>
      <div class="step__body"><div class="groups">${GROUPS.filter((g) => g.si === i).map(groupHTML).join("")}</div></div>
    </article>`
  ).join("");
}

function goToStep(i) {
  activeStep = i;
  const el = document.querySelectorAll(".step")[i];
  el.classList.add("open");
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  update();
}

function update() {
  document.querySelectorAll(".opt").forEach((b) => b.classList.toggle("selected", state[b.dataset.key]?.id === b.dataset.id));

  document.querySelectorAll(".stepper__item").forEach((b, i) => {
    b.classList.toggle("active", i === activeStep);
    b.classList.toggle("done", GROUPS.filter((g) => g.si === i).every((g) => state[g.key]));
  });
  document.querySelectorAll(".step").forEach((el, i) => el.classList.toggle("active", i === activeStep));

  // Visualização em camadas
  const layers = LAYERS.filter((g) => state[g.key]);
  $("#viewer-watch").innerHTML = $("#bar-watch").innerHTML = watchHTML();
  $("#viewer-empty").hidden = layers.length > 0;
  $("#viewer-thumbs").innerHTML = [...layers]
    .sort((a, b) => a.si - b.si)
    .map(
      (g) => `<button class="thumb ${g.zoom ? "thumb--zoom" : ""}" data-step="${g.si}" title="${stepTitle(g.step)}: ${optName(state[g.key])}">
        <img src="${src(state[g.key])}" alt="" /></button>`
    )
    .join("");

  // Barra de resumo
  const chosen = GROUPS.filter((g) => state[g.key]);
  const text = (g) => (g.prefix ? `${tn(`prefix.${g.key}`, g.prefix)} ${optName(state[g.key]).toLowerCase()}` : optName(state[g.key]));
  $("#bar-list").innerHTML = chosen.length ? chosen.map((g) => `<li>${text(g)}</li>`).join("") : `<li>${t("list.empty")}</li>`;

  const total = chosen.reduce((sum, g) => sum + (state[g.key].price || 0), 0);
  $("#bar-total").textContent = total ? brl(total) : t("price.consult");

  const next = $("#bar-next");
  const last = activeStep === BUILDER_STEPS.length - 1;
  const ready = GROUPS.filter((g) => g.required).every((g) => state[g.key]);
  next.textContent = last ? t("bar.order") : t("bar.next");
  next.classList.toggle("disabled", last && !ready);
  if (last && ready) {
    const lines = chosen.map((g) => `- ${stepTitle(g.step)} / ${groupLabel(g)}: ${optName(state[g.key])}`).join("\n");
    const msg = `${t("wa.greeting")}\n${lines}\nTotal: ${$("#bar-total").textContent}`;
    next.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  } else next.removeAttribute("href");
}

// Modelo inicial: primeira opção de cada peça (o tamanho usa 40 mm se existir)
function setDefaults() {
  GROUPS.forEach((g) => (state[g.key] = g.options.find((o) => o.id === "40") || g.options[0]));
  activeStep = 0;
  update();
}

function clearBuilder() {
  Object.keys(state).forEach((k) => delete state[k]);
  activeStep = 0;
  update();
}

$("#steps").addEventListener("click", (e) => {
  const opt = e.target.closest(".opt");
  if (opt) {
    const g = groupOf(opt.dataset.key);
    state[g.key] = g.options.find((o) => o.id === opt.dataset.id);
    activeStep = g.si;
    return update();
  }
  const arrow = e.target.closest(".carousel__next");
  if (arrow) {
    const track = arrow.previousElementSibling;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    return track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + track.clientWidth, behavior: "smooth" });
  }
  const head = e.target.closest(".step__head");
  if (head) head.parentElement.classList.toggle("open");
});

$("#stepper").addEventListener("click", (e) => {
  const item = e.target.closest(".stepper__item");
  if (item) goToStep(+item.dataset.step);
});

$("#viewer-thumbs").addEventListener("click", (e) => {
  const t = e.target.closest(".thumb");
  if (t) goToStep(+t.dataset.step);
});

const toggleZoom = () => $(".viewer").classList.toggle("viewer--zoom");
$("#viewer-stage").addEventListener("click", toggleZoom);
$("#tool-zoom").addEventListener("click", toggleZoom);
$("#tool-reset").addEventListener("click", setDefaults);
$("#bar-clear").addEventListener("click", clearBuilder);
$("#bar-next").addEventListener("click", () => {
  if (activeStep < BUILDER_STEPS.length - 1) goToStep(activeStep + 1);
});

// ---------- Tema claro/escuro ----------
const root = document.documentElement;
const themeBtn = $("#theme-toggle");
const paintToggle = () => (themeBtn.textContent = root.dataset.theme === "dark" ? "☀" : "☾");
themeBtn.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
  paintToggle();
});
paintToggle();

// ---------- Idioma ----------
document.addEventListener("langchange", () => {
  renderCollection(currentType);
  if (!$("#detail").hidden) renderDetail();
  renderBuilder();
  update();
});

$("#year").textContent = new Date().getFullYear();
renderCollection(currentType);
renderBuilder();
setDefaults();

// URL já veio com #produto=<id>: abre o detalhe e prepara o "voltar" para a coleção
const initialId = productFromHash();
if (initialId) {
  history.replaceState(null, "", location.pathname + location.search);
  history.pushState(null, "", `#produto=${initialId}`);
}
syncFromHash();
