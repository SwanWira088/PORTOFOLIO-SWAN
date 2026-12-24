import { firebaseConfig } from "./config.js";
import { safeUrl } from "./util.js";

const $ = (s) => document.querySelector(s);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Isi awal (semua bisa diedit admin) ---------- */
const DEFAULTS = {
  brand: "Portofolio",
  menu: { beranda: "Beranda", tentang: "Tentang", projek: "Projek", kontak: "Kontak" },
  greeting: "Halo, saya",
  name: "Nama Kamu",
  tagline: "Tulis satu kalimat tentang apa yang kamu kerjakan.",
  highlights: [
    { title: "Fokus", text: "Website dan antarmuka" },
    { title: "Sedang belajar", text: "HTML, CSS, JavaScript" },
    { title: "Status", text: "Terbuka untuk kolaborasi" },
  ],
  aboutTitle: "Tentang Saya",
  about: [
    { title: "Cerita singkat", text: "" },
    { title: "Pendidikan", text: "" },
    { title: "Keahlian", text: "" },
    { title: "Pengalaman", text: "" },
    { title: "Hal yang disukai", text: "" },
  ],
  projectTitle: "Projek",
  projects: [
    { title: "Timesales", url: "https://timesales.web.app", description: "Meja kerja untuk tim sales." },
    { title: "Presence Yadika", url: "https://presenceyadika.web.app", description: "" },
    { title: "Cerepresence", url: "https://cerepresence.web.app", description: "" },
  ],
  contactTitle: "Mari terhubung",
  contacts: [
    { title: "WhatsApp", url: "" },
    { title: "Email", url: "" },
    { title: "Instagram", url: "" },
    { title: "GitHub", url: "" },
    { title: "LinkedIn", url: "" },
  ],
  shapeHome: "square",
  shapeAbout: "circle",
};
const NEW_ITEM = {
  highlights: { title: "", text: "" }, about: { title: "", text: "" },
  projects: { title: "", url: "", description: "" }, contacts: { title: "", url: "" },
};
const LABEL = {
  brand: "Nama di pojok atas", menu: "Nama menu", greeting: "Sapaan", name: "Nama", tagline: "Kalimat singkat",
  highlights: "Kartu di Beranda", aboutTitle: "Judul halaman Tentang", about: "Bagian Tentang",
  projectTitle: "Judul halaman Projek", projects: "Daftar projek", contactTitle: "Judul halaman Kontak",
  contacts: "Kontak & media sosial", title: "Judul", text: "Isi", url: "Link", description: "Deskripsi",
  beranda: "Beranda", tentang: "Tentang", projek: "Projek", kontak: "Kontak",
};

/* ---------- Penyimpanan: Firebase, atau mode coba di komputer sendiri ---------- */
const cache = {
  get(k) { try { return JSON.parse(localStorage.getItem("porto:" + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem("porto:" + k, JSON.stringify(v)); } catch {} },
};
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
let api = null;

async function connect() {
  if (!firebaseConfig.projectId) return;
  const base = "https://www.gstatic.com/firebasejs/10.12.5/";
  const [{ initializeApp }, auth, fs] = await Promise.all(
    ["firebase-app.js", "firebase-auth.js", "firebase-firestore.js"].map((f) => import(base + f)),
  );
  const app = initializeApp(firebaseConfig);
  const a = auth.getAuth(app);
  const db = fs.getFirestore(app);
  api = {
    read: async (id) => (await fs.getDoc(fs.doc(db, "portfolio", id))).data(),
    write: (id, data) => fs.setDoc(fs.doc(db, "portfolio", id), data),
    login: (e, p) => auth.signInWithEmailAndPassword(a, e, p),
    logout: () => auth.signOut(a),
  };
  auth.onAuthStateChanged(a, (user) => setAdmin(Boolean(user)));
}

let content = { ...DEFAULTS, ...cache.get("content") };
const photos = { home: cache.get("home") || "", about: cache.get("about") || "" };
let isAdmin = false;

async function save(id, data) {
  if (api) await api.write(id, data);
  else if (!local) throw new Error("Firebase belum diisi.");
}

/* ---------- Render (selalu pakai textContent agar aman) ---------- */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children.filter(Boolean));
  return node;
}

function photo(key) {
  const shape = key === "home" ? content.shapeHome : content.shapeAbout;
  const frame = el("div", { className: `photo ${shape} tilt reveal` });
  if (photos[key]) frame.append(el("img", { src: photos[key], alt: "Foto profil" }));
  if (isAdmin) frame.append(el("button", { type: "button", className: "photo-edit", textContent: "✎", ariaLabel: "Ubah foto", onclick: () => openCrop(key) }));
  return frame;
}

const card = (title, text, extra) =>
  el("article", { className: "card tilt reveal" }, el("h3", { textContent: title }), text ? el("p", { textContent: text }) : null, extra);

const link = (url, text, className) => el("a", { href: url, textContent: text, className, target: "_blank", rel: "noopener noreferrer" });

const PAGES = {
  beranda: () => [
    el("section", { className: "hero" },
      el("div", {},
        el("p", { className: "kicker reveal", textContent: content.greeting }),
        el("h1", { className: "reveal", textContent: content.name }),
        el("p", { className: "lead reveal", textContent: content.tagline }),
        el("div", { className: "row reveal" },
          el("a", { className: "btn", href: "#projek", textContent: "Lihat projek" }),
          el("a", { className: "btn ghost", href: "#kontak", textContent: "Hubungi saya" }))),
      photo("home")),
    el("section", { className: "grid" }, ...content.highlights.map((h) => card(h.title, h.text))),
  ],
  tentang: () => [
    el("h1", { className: "reveal", textContent: content.aboutTitle }),
    photo("about"),
    el("section", { className: "stack" }, ...content.about.map((a) => {
      const d = el("details", { className: "card reveal" }, el("summary", { textContent: a.title }), el("p", { textContent: a.text }));
      return d;
    })),
  ],
  projek: () => [
    el("h1", { className: "reveal", textContent: content.projectTitle }),
    el("section", { className: "grid" }, ...content.projects.map((p) => {
      const url = safeUrl(p.url);
      return card(p.title, "", el("div", {},
        url ? link(url, url.replace(/^https?:\/\//, ""), "url") : null,
        el("p", { textContent: p.description }),
        url ? link(url, "Buka website ↗", "btn") : null));
    })),
  ],
  kontak: () => [
    el("h1", { className: "reveal", textContent: content.contactTitle }),
    el("section", { className: "grid" }, ...content.contacts.map((c) => {
      const url = safeUrl(c.url);
      return card(c.title, "", url ? link(url, "Buka ↗", "btn") : el("p", { className: "dim", textContent: "Belum diisi" }));
    })),
  ],
};

let observer;
function render() {
  const page = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "beranda";
  $("#brand").textContent = content.brand;
  document.title = `${content.name} · ${content.menu[page]}`;
  $("#nav").replaceChildren(...Object.keys(PAGES).map((k) =>
    el("a", { href: "#" + k, textContent: content.menu[k], className: k === page ? "on" : "", ariaCurrent: k === page ? "page" : "false" })));
  $("#main").replaceChildren(...PAGES[page]());
  observer?.disconnect();
  observer = new IntersectionObserver((list) => list.forEach((e) => e.isIntersecting && e.target.classList.add("in")));
  document.querySelectorAll(".reveal").forEach((node, i) => {
    node.style.setProperty("--d", `${Math.min(i * 70, 420)}ms`);
    observer.observe(node);
  });
}

addEventListener("hashchange", () => {
  scrollTo(0, 0);
  if (document.startViewTransition && !calm) document.startViewTransition(render);
  else render();
});

/* ---------- Admin ---------- */
function setAdmin(value) {
  isAdmin = value;
  $("#adminBar").hidden = !value;
  $("#mode").textContent = api ? "Mode admin" : "Mode coba (tersimpan di komputer ini saja)";
  render();
}

let toastTimer;
function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  if (t.showPopover) { if (t.matches(":popover-open")) t.hidePopover(); t.showPopover(); }
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.remove("show"); t.hidePopover?.(); }, 2600);
}

$("#admin").onclick = () => {
  if (isAdmin) return openEditor();
  if (api) return $("#loginDlg").showModal();
  if (local) return setAdmin(true);
  toast("Admin belum diatur.");
};
$("#loginForm").onsubmit = async (e) => {
  e.preventDefault();
  $("#loginError").textContent = "";
  try {
    await api.login($("#email").value.trim(), $("#password").value);
    e.target.reset();
    $("#loginDlg").close();
  } catch {
    $("#loginError").textContent = "Email atau password salah, atau koneksi bermasalah.";
  }
};
$("#logout").onclick = async () => { await api?.logout(); setAdmin(false); };
document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => b.closest("dialog").close()));

/* Editor dibuat otomatis dari bentuk datanya. */
let draft;
function fields(obj, key) {
  const value = obj[key];
  if (typeof value === "string") {
    const long = ["text", "description", "tagline"].includes(key);
    const input = el(long ? "textarea" : "input", { value, oninput: () => (obj[key] = input.value) });
    return el("label", { textContent: LABEL[key] || key }, input);
  }
  const box = el("fieldset", {}, el("legend", { textContent: LABEL[key] || key }));
  if (!Array.isArray(value)) {
    box.append(...Object.keys(value).map((k) => fields(value, k)));
    return box;
  }
  const redraw = () => box.replaceWith(fields(obj, key));
  value.forEach((item, i) => {
    const tool = (text, label, fn) => el("button", { type: "button", className: "icon", textContent: text, ariaLabel: label, onclick: () => { fn(); redraw(); } });
    box.append(el("div", { className: "item" },
      ...Object.keys(item).map((k) => fields(item, k)),
      el("div", { className: "row" },
        tool("↑", "Naikkan", () => i && value.splice(i - 1, 0, ...value.splice(i, 1))),
        tool("↓", "Turunkan", () => value.splice(i + 1, 0, ...value.splice(i, 1))),
        tool("✕", "Hapus", () => value.splice(i, 1)))));
  });
  box.append(el("button", { type: "button", className: "btn ghost", textContent: "+ Tambah", onclick: () => { value.push({ ...NEW_ITEM[key] }); redraw(); } }));
  return box;
}
function openEditor() {
  draft = structuredClone(content);
  $("#fields").replaceChildren(...Object.keys(DEFAULTS).filter((k) => !k.startsWith("shape")).map((k) => fields(draft, k)));
  $("#editDlg").showModal();
}
$("#editAll").onclick = openEditor;
$("#editForm").onsubmit = async (e) => {
  e.preventDefault();
  const button = e.submitter;
  button.disabled = true;
  try {
    await save("content", draft);
    content = draft;
    cache.set("content", content);
    $("#editDlg").close();
    render();
    toast("Tersimpan.");
  } catch (err) {
    toast("Gagal menyimpan: " + err.message);
  }
  button.disabled = false;
};

/* ---------- Pemotong foto: geser, cubit, perbesar ---------- */
const canvas = $("#crop");
const ctx = canvas.getContext("2d");
let img, cropKey, shape, zoom = 1, pos = { x: 0, y: 0 };
const pointers = new Map();

function draw() {
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 640, 640);
  if (!img) return;
  const s = Math.max(640 / img.width, 640 / img.height) * zoom;
  const w = img.width * s, h = img.height * s;
  pos.x = Math.min((w - 640) / 2, Math.max(-(w - 640) / 2, pos.x));
  pos.y = Math.min((h - 640) / 2, Math.max(-(h - 640) / 2, pos.y));
  ctx.drawImage(img, (640 - w) / 2 + pos.x, (640 - h) / 2 + pos.y, w, h);
}
const setZoom = (z) => { zoom = Math.min(4, Math.max(1, z)); $("#zoom").value = zoom; draw(); };
const setShape = (s) => {
  shape = s;
  $("#cropBox").className = "crop " + s;
  document.querySelectorAll("[data-shape]").forEach((b) => b.classList.toggle("active", b.dataset.shape === s));
};
function loadImage(src) {
  const next = new Image();
  next.onload = () => { img = next; pos = { x: 0, y: 0 }; setZoom(1); };
  next.onerror = () => toast("Foto tidak bisa dibaca. Coba JPG atau PNG.");
  next.src = src;
}
function openCrop(key) {
  cropKey = key;
  img = null;
  $("#file").value = "";
  setShape(key === "home" ? content.shapeHome : content.shapeAbout);
  draw();
  if (photos[key]) loadImage(photos[key]);
  $("#cropDlg").showModal();
}
$("#file").onchange = (e) => e.target.files[0] && loadImage(URL.createObjectURL(e.target.files[0]));
$("#zoom").oninput = (e) => setZoom(+e.target.value);
document.querySelectorAll("[data-shape]").forEach((b) => (b.onclick = () => setShape(b.dataset.shape)));
canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, e); };
canvas.onpointerup = canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
canvas.onpointermove = (e) => {
  const last = pointers.get(e.pointerId);
  if (!last) return;
  const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)?.[1];
  if (other) {
    const before = Math.hypot(last.clientX - other.clientX, last.clientY - other.clientY);
    const after = Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY);
    if (before) setZoom((zoom * after) / before);
  } else {
    const k = 640 / canvas.clientWidth;
    pos.x += (e.clientX - last.clientX) * k;
    pos.y += (e.clientY - last.clientY) * k;
    draw();
  }
  pointers.set(e.pointerId, e);
};
canvas.onwheel = (e) => { e.preventDefault(); setZoom(zoom - e.deltaY / 500); };
$("#savePhoto").onclick = async (e) => {
  if (!img) return toast("Pilih foto dulu.");
  e.target.disabled = true;
  const data = canvas.toDataURL("image/jpeg", 0.85);
  const next = { ...content, [cropKey === "home" ? "shapeHome" : "shapeAbout"]: shape };
  try {
    await save(cropKey, { image: data });
    await save("content", next);
    photos[cropKey] = data;
    content = next;
    cache.set(cropKey, data);
    cache.set("content", content);
    $("#cropDlg").close();
    render();
    toast("Foto tersimpan.");
  } catch (err) {
    toast("Gagal menyimpan: " + err.message);
  }
  e.target.disabled = false;
};

/* ---------- Interaksi: tema, riak tombol, kartu miring, latar garis ---------- */
$("#theme").onclick = () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("porto-theme", next); } catch {}
};

addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".btn, .icon, nav a");
  if (!b || calm) return;
  const r = b.getBoundingClientRect();
  const dot = el("i", { className: "ripple" });
  dot.style.left = e.clientX - r.left + "px";
  dot.style.top = e.clientY - r.top + "px";
  b.append(dot);
  setTimeout(() => dot.remove(), 600);
  navigator.vibrate?.(8);
});

let tilted;
const untilt = () => { tilted?.style.removeProperty("transform"); tilted = null; };
addEventListener("pointermove", (e) => {
  if (calm || e.pointerType !== "mouse") return;
  const t = e.target.closest?.(".tilt.in");
  if (t !== tilted) untilt();
  if (!t) return;
  tilted = t;
  const r = t.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  t.style.transform = `perspective(700px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) translateY(-4px)`;
});

const bg = $("#bg");
const g = bg.getContext("2d");
const mouse = { x: -999, y: -999, tx: -999, ty: -999 };
function size() {
  const d = Math.min(devicePixelRatio, 2);
  bg.width = innerWidth * d;
  bg.height = innerHeight * d;
  g.setTransform(d, 0, 0, d, 0, 0);
}
function waves(time) {
  mouse.x += (mouse.tx - mouse.x) * 0.08;
  mouse.y += (mouse.ty - mouse.y) * 0.08;
  g.clearRect(0, 0, innerWidth, innerHeight);
  g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--wine");
  g.globalAlpha = 0.22;
  for (let y = 40; y < innerHeight + 40; y += 46) {
    g.beginPath();
    for (let x = 0; x <= innerWidth + 16; x += 16) {
      const near = Math.exp(-((x - mouse.x) ** 2 + (y - mouse.y) ** 2) / 16000);
      g.lineTo(x, y + Math.sin(x / 140 + y / 90 + time / 1800) * 7 - near * 34);
    }
    g.stroke();
  }
  if (!calm) requestAnimationFrame(waves);
}
addEventListener("resize", () => { size(); if (calm) waves(0); });
["pointermove", "pointerdown"].forEach((t) => addEventListener(t, (e) => { mouse.tx = e.clientX; mouse.ty = e.clientY; }, { passive: true }));
size();
waves(0);

/* ---------- Mulai ---------- */
render();
try {
  await connect();
  if (api) {
    const [c, home, about] = await Promise.all(["content", "home", "about"].map(api.read));
    content = { ...DEFAULTS, ...c };
    photos.home = home?.image || "";
    photos.about = about?.image || "";
    cache.set("content", content);
    cache.set("home", photos.home);
    cache.set("about", photos.about);
    render();
  }
} catch (err) {
  console.error(err);
  toast("Data terbaru belum bisa dimuat.");
}
