/* =========================================================
   RaqamUZ — avtoraqam auksioni (sof JavaScript)
   ========================================================= */

// ---------- Ma'lumotlar ----------
const REGIONS = {
  "01": "Toshkent sh.", "10": "Toshkent vil.", "20": "Sirdaryo", "25": "Jizzax",
  "30": "Samarqand", "40": "Farg'ona", "50": "Namangan", "60": "Andijon",
  "70": "Qashqadaryo", "75": "Surxondaryo", "80": "Buxoro", "85": "Navoiy",
  "90": "Xorazm", "95": "Qoraqalpog'iston"
};

// hours — auksion tugashigacha qolgan soat
const PLATES = [
  { id: 1,  region: "01", number: "A 777 AA", price: 14000000, hours: 5.3 },
  { id: 2,  region: "01", number: "X 001 XX", price: 14000000, hours: 2.1 },
  { id: 3,  region: "10", number: "B 111 BB", price: 14000000, hours: 9.6 },
  { id: 4,  region: "30", number: "S 555 SS", price: 12000000, hours: 0.7 },
  { id: 5,  region: "40", number: "F 888 FA", price: 12000000, hours: 14.2 },
  { id: 6,  region: "80", number: "B 100 BX", price: 12000000, hours: 6.8 },
  { id: 7,  region: "60", number: "A 007 AN", price: 12000000, hours: 22.5 },
  { id: 8,  region: "50", number: "N 123 NA", price: 8000000,  hours: 3.4 },
  { id: 9,  region: "70", number: "Q 300 QQ", price: 8000000,  hours: 11.9 },
  { id: 10, region: "90", number: "X 909 XO", price: 8000000,  hours: 1.2 },
  { id: 11, region: "85", number: "N 085 NV", price: 8000000,  hours: 18.4 },
  { id: 12, region: "95", number: "K 222 KK", price: 8000000,  hours: 7.7 }
];

const START = Date.now();
PLATES.forEach(p => (p.endsAt = START + p.hours * 3600 * 1000));

const FLAG_SVG = `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#0099b5"/><rect y="6.7" width="30" height="6.6" fill="#fff"/><rect y="6.2" width="30" height=".6" fill="#ce1126"/><rect y="13.2" width="30" height=".6" fill="#ce1126"/><rect y="13.8" width="30" height="6.2" fill="#1eb53a"/><circle cx="5" cy="3.4" r="2" fill="#fff"/><circle cx="5.8" cy="3.4" r="1.7" fill="#0099b5"/></svg>`;

// ---------- Yordamchi funksiyalar ----------
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so'm";
const tier = price => price >= 14000000 ? ["VIP", "tier-vip"] : price >= 12000000 ? ["Premium", "tier-premium"] : ["Standart", "tier-standart"];

function plateHTML(p, size = "") {
  return `<div class="plate ${size}">
    <span class="p-region">${p.region}</span>
    <span class="p-main">${p.number}</span>
    <span class="p-flag">${FLAG_SVG}UZ</span>
  </div>`;
}

function timeLeft(end) {
  const ms = Math.max(0, end - Date.now());
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const pad = n => String(n).padStart(2, "0");
  return { text: ms ? `${pad(h)}:${pad(m)}:${pad(s)}` : "Yakunlandi", urgent: ms < 3600000 };
}

// localStorage (xatolarga chidamli)
const store = {
  get() { try { return JSON.parse(localStorage.getItem("raqamuz-cart")) || []; } catch { return []; } },
  set(v) { try { localStorage.setItem("raqamuz-cart", JSON.stringify(v)); } catch {} }
};

let cart = store.get().filter(id => PLATES.some(p => p.id === id));

// ---------- Toast ----------
function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  $("#toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); el.addEventListener("animationend", () => el.remove()); }, 2600);
}

// ---------- Ripple effekt ----------
document.addEventListener("pointerdown", e => {
  const btn = e.target.closest(".btn");
  if (!btn || btn.disabled) return;
  const r = btn.getBoundingClientRect();
  const size = Math.max(r.width, r.height);
  const ink = document.createElement("span");
  ink.className = "ripple-ink";
  ink.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  btn.appendChild(ink);
  ink.addEventListener("animationend", () => ink.remove());
});

// ---------- Katalog ----------
const grid = $("#grid");

function fillRegionFilter() {
  const used = [...new Set(PLATES.map(p => p.region))].sort();
  $("#regionFilter").insertAdjacentHTML("beforeend",
    used.map(r => `<option value="${r}">${r} — ${REGIONS[r]}</option>`).join(""));
}

function getFiltered() {
  const q = $("#search").value.trim().toUpperCase().replace(/\s+/g, "");
  const reg = $("#regionFilter").value;
  const price = +$("#priceFilter").value;
  const sort = $("#sortFilter").value;

  let list = PLATES.filter(p =>
    (!q || (p.region + p.number).replace(/\s+/g, "").includes(q)) &&
    (!reg || p.region === reg) &&
    (!price || p.price === price)
  );
  if (sort === "asc") list.sort((a, b) => a.price - b.price);
  if (sort === "desc") list.sort((a, b) => b.price - a.price);
  if (sort === "time") list.sort((a, b) => a.endsAt - b.endsAt);
  return list;
}

function renderGrid() {
  const list = getFiltered();
  $("#empty").hidden = list.length > 0;
  grid.innerHTML = list.map((p, i) => {
    const [label, cls] = tier(p.price);
    const inCart = cart.includes(p.id);
    const t = timeLeft(p.endsAt);
    return `<article class="card" style="--d:${i * 70}ms" data-id="${p.id}">
      <div class="card-top">
        <span class="badge ${cls}">${label}</span>
        <span class="timer ${t.urgent ? "urgent" : ""}" data-end="${p.endsAt}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>
          <span>${t.text}</span>
        </span>
      </div>
      ${plateHTML(p)}
      <div class="card-meta">
        <div><small>Viloyat</small><b>${REGIONS[p.region]}</b></div>
        <div style="text-align:right"><small>Narxi</small><b class="price">${fmt(p.price)}</b></div>
      </div>
      <button class="btn ${inCart ? "added" : "btn-primary"} add-btn" data-id="${p.id}">
        ${inCart ? "✓ Savatchada" : "Savatchaga qo'shish"}
      </button>
    </article>`;
  }).join("");
}

["#search", "#regionFilter", "#priceFilter", "#sortFilter"].forEach(s =>
  $(s).addEventListener(s === "#search" ? "input" : "change", renderGrid));

// Kartada sichqoncha bilan yorug'lik effekti
grid.addEventListener("pointermove", e => {
  const card = e.target.closest(".card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${e.clientX - r.left}px`);
  card.style.setProperty("--my", `${e.clientY - r.top}px`);
});

grid.addEventListener("click", e => {
  const btn = e.target.closest(".add-btn");
  if (!btn) return;
  const id = +btn.dataset.id;
  if (cart.includes(id)) { openCart(); return; }
  const p = PLATES.find(x => x.id === id);
  if (p.endsAt <= Date.now()) { toast("Bu lot bo'yicha auksion yakunlangan"); return; }
  flyToCart(btn.closest(".card").querySelector(".plate"));
  cart.push(id);
  saveCart();
  btn.className = "btn added add-btn";
  btn.textContent = "✓ Savatchada";
  toast(`${p.region} ${p.number} savatchaga qo'shildi`);
});

// ---------- Raqam savatchaga "uchib" boradi ----------
function flyToCart(plateEl) {
  const from = plateEl.getBoundingClientRect();
  const to = $("#cartBtn").getBoundingClientRect();
  const clone = plateEl.cloneNode(true);
  clone.classList.add("fly");
  clone.style.cssText += `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;`;
  document.body.appendChild(clone);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    clone.style.transform = `translate(${dx}px, ${dy}px) scale(.12) rotate(18deg)`;
    clone.style.opacity = ".3";
  }));
  setTimeout(() => {
    clone.remove();
    const cb = $("#cartBtn");
    cb.classList.remove("shake"); void cb.offsetWidth; cb.classList.add("shake");
  }, 800);
}

// ---------- Savatcha ----------
function saveCart() {
  store.set(cart);
  updateCount();
  renderCart();
}

function updateCount() {
  const el = $("#cartCount");
  el.textContent = cart.length;
  el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
}

function cartTotal() {
  return cart.reduce((s, id) => s + PLATES.find(p => p.id === id).price, 0);
}

function renderCart() {
  const box = $("#cartItems");
  if (!cart.length) {
    box.innerHTML = `<div class="cart-empty">
      <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 2H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg>
      <b>Savatcha bo'sh</b>
      <span>Katalogdan raqam tanlab, savatchaga qo'shing.</span>
    </div>`;
  } else {
    box.innerHTML = cart.map((id, i) => {
      const p = PLATES.find(x => x.id === id);
      return `<div class="cart-item" style="--d:${i * 60}ms" data-id="${id}">
        ${plateHTML(p, "plate-sm")}
        <div class="cart-item-info"><small>${REGIONS[p.region]}</small><b>${fmt(p.price)}</b></div>
        <button class="remove-btn" data-id="${id}">O'chirish</button>
      </div>`;
    }).join("");
  }
  $("#cartTotal").textContent = fmt(cartTotal());
  $("#checkoutBtn").disabled = !cart.length;
}

$("#cartItems").addEventListener("click", e => {
  const btn = e.target.closest(".remove-btn");
  if (!btn) return;
  const id = +btn.dataset.id;
  const item = btn.closest(".cart-item");
  item.classList.add("removing");
  item.addEventListener("animationend", () => {
    cart = cart.filter(x => x !== id);
    saveCart();
    renderGrid();
  }, { once: true });
});

function openCart() {
  $("#drawer").classList.add("open");
  $("#overlay").classList.add("show");
  renderCart();
}
function closeCart() {
  $("#drawer").classList.remove("open");
  $("#overlay").classList.remove("show");
}
$("#cartBtn").addEventListener("click", openCart);
$("#closeCart").addEventListener("click", closeCart);
$("#overlay").addEventListener("click", closeCart);

// ---------- Oformit modal ----------
const modal = $("#modal");
const form = $("#orderForm");

$("#checkoutBtn").addEventListener("click", () => {
  if (!cart.length) return;
  closeCart();
  form.hidden = false;
  $("#success").hidden = true;
  $("#orderSummary").textContent = `${cart.length} ta raqam · Jami: ${fmt(cartTotal())}`;
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  setTimeout(() => $("#fullName").focus(), 350);
});

function closeModal() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}
$("#closeModal").addEventListener("click", closeModal);
$("#successOk").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeModal(); closeCart(); }
});

// Maskalar
$("#passport").addEventListener("input", e => {
  const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const letters = v.slice(0, 2).replace(/[^A-Z]/g, "");
  const digits = v.slice(letters.length).replace(/\D/g, "").slice(0, 7);
  e.target.value = letters + (digits ? " " + digits : "");
});

$("#techPassport").addEventListener("input", e => {
  const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const letters = (v.match(/^[A-Z]{0,3}/) || [""])[0];
  const digits = v.slice(letters.length).replace(/\D/g, "").slice(0, 7);
  e.target.value = letters + (digits ? " " + digits : "");
});

const phone = $("#phone");
phone.addEventListener("focus", () => { if (!phone.value) phone.value = "+998 "; });
phone.addEventListener("input", () => {
  let d = phone.value.replace(/\D/g, "");
  if (!d.startsWith("998")) d = "998" + d.replace(/^9?9?8?/, "");
  d = d.slice(3, 12);
  let out = "+998";
  if (d.length) out += " (" + d.slice(0, 2);
  if (d.length >= 2) out += ")";
  if (d.length > 2) out += " " + d.slice(2, 5);
  if (d.length > 5) out += "-" + d.slice(5, 7);
  if (d.length > 7) out += "-" + d.slice(7, 9);
  phone.value = out;
});

// Validatsiya
const rules = {
  fullName: v => v.trim().split(/\s+/).length >= 2 && v.trim().length >= 5 || "Ism va familiyani to'liq kiriting",
  passport: v => /^[A-Z]{2}\d{7}$/.test(v.replace(/\s/g, "")) || "Format: AA 1234567 (2 harf + 7 raqam)",
  techPassport: v => /^[A-Z]{3}\d{7}$/.test(v.replace(/\s/g, "")) || "Format: AAF 1234567 (3 harf + 7 raqam)",
  phone: v => v.replace(/\D/g, "").length === 12 || "Telefon raqamini to'liq kiriting: +998 (90) 123-45-67"
};

function check(id) {
  const input = $("#" + id);
  const field = input.closest(".field");
  const res = rules[id](input.value);
  field.classList.remove("invalid");
  if (res !== true) {
    void field.offsetWidth; // shake animatsiyasini qayta ishga tushirish
    field.classList.add("invalid");
    field.classList.remove("valid");
    field.querySelector(".err").textContent = res;
    return false;
  }
  field.classList.add("valid");
  return true;
}

Object.keys(rules).forEach(id => {
  $("#" + id).addEventListener("blur", () => { if ($("#" + id).value.trim() && $("#" + id).value !== "+998 ") check(id); });
});

form.addEventListener("submit", e => {
  e.preventDefault();
  const ok = Object.keys(rules).map(check).every(Boolean);
  if (!ok) { toast("Iltimos, maydonlarni to'g'ri to'ldiring"); return; }

  // Buyurtma ma'lumotlari (bu yerda serverga yuborish mumkin)
  const order = {
    id: "UZ-" + Math.floor(100000 + Math.random() * 900000),
    plates: cart.map(id => PLATES.find(p => p.id === id)),
    total: cartTotal(),
    fullName: $("#fullName").value.trim(),
    passport: $("#passport").value,
    techPassport: $("#techPassport").value,
    phone: $("#phone").value
  };
  console.log("Yangi buyurtma:", order);

  $("#orderId").textContent = order.id;
  form.hidden = true;
  $("#success").hidden = false;
  form.reset();
  $$(".field").forEach(f => f.classList.remove("valid", "invalid"));
  cart = [];
  saveCart();
  renderGrid();
  confetti();
});

// ---------- Konfetti ----------
function confetti() {
  const c = $("#confetti");
  const ctx = c.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ["#22b8db", "#2fd17c", "#ffffff", "#ffc446", "#ce1126"];
  const parts = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2, y: innerHeight / 2,
    vx: (Math.random() - .5) * 16, vy: Math.random() * -14 - 4,
    w: 6 + Math.random() * 6, h: 4 + Math.random() * 4,
    r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  (function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach(p => {
      p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (++frame < 180) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })();
}

// ---------- Taymerlar ----------
setInterval(() => {
  $$(".timer").forEach(t => {
    const r = timeLeft(+t.dataset.end);
    t.querySelector("span").textContent = r.text;
    t.classList.toggle("urgent", r.urgent);
  });
}, 1000);

// ---------- Hero: 3D tilt ----------
const heroVisual = $("#heroVisual");
const tilt = $("#tilt");
heroVisual.addEventListener("pointermove", e => {
  const r = heroVisual.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - .5;
  const y = (e.clientY - r.top) / r.height - .5;
  tilt.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 18}deg)`;
});
heroVisual.addEventListener("pointerleave", () => (tilt.style.transform = ""));

// ---------- Statistika sanagichi ----------
$$("[data-count]").forEach(el => {
  const target = +el.dataset.count;
  const t0 = performance.now();
  (function step(now) {
    const k = Math.min(1, (now - t0) / 1400);
    const eased = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(target * eased).toLocaleString("ru-RU").replace(/ /g, " ") + (k === 1 && target > 1000 ? "+" : "");
    if (k < 1) requestAnimationFrame(step);
  })(t0);
});

// ---------- Scroll bilan paydo bo'lish ----------
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: .15 });
  $$(".step, .section-head, .filters").forEach(el => { el.classList.add("reveal"); io.observe(el); });
}

// ---------- Mobil menyu ----------
$("#burger").addEventListener("click", () => {
  $("#burger").classList.toggle("open");
  $("#nav").classList.toggle("open");
});
$$("#nav a").forEach(a => a.addEventListener("click", () => {
  $("#burger").classList.remove("open");
  $("#nav").classList.remove("open");
}));

// ---------- Ishga tushirish ----------
fillRegionFilter();
renderGrid();
renderCart();
$("#cartCount").textContent = cart.length;