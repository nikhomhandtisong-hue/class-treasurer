firebase.initializeApp({
  apiKey:"AIzaSyCTez_LUKb6QXbx9Rxj1Zh33vt_jRWqoqk",
  authDomain:"class-treasurer.firebaseapp.com",
  projectId:"class-treasurer",
  appId:"1:1095080725532:web:bc946487fce312789623d9"
});

const auth = firebase.auth();
const db = firebase.firestore();
const ref = db.doc("class/data");
const MANAGER = "treasurer@class.app", STAFF = "staff@class.app";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const val = x => (x?.c || 0) + (x?.t || 0);
const fm = n => Number(n || 0).toLocaleString("th-TH");
const store = {
  get: k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
};

let D = null, live = false, role = "", me = store.get("me"), pid = "", q = "", flt = "all";
const openTabs = new Set();
const hooks = [];
window.onAppRender = fn => hooks.push(fn);

const PET_AVATARS = [
  "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="50" fill="#fde68a"/><circle cx="50" cy="56" r="28" fill="#fff"/><polygon points="26,42 34,18 46,34" fill="#fff"/><polygon points="74,42 66,18 54,34" fill="#fff"/><circle cx="40" cy="54" r="4" fill="#111"/><circle cx="60" cy="54" r="4" fill="#111"/><polygon points="47,61 53,61 50,66" fill="#fb7185"/></svg>'),
  "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="50" fill="#bae6fd"/><circle cx="50" cy="55" r="29" fill="#f59e0b"/><ellipse cx="26" cy="48" rx="10" ry="18" fill="#b45309"/><ellipse cx="74" cy="48" rx="10" ry="18" fill="#b45309"/><circle cx="40" cy="52" r="4" fill="#111"/><circle cx="60" cy="52" r="4" fill="#111"/><ellipse cx="50" cy="63" rx="7" ry="5" fill="#111"/></svg>'),
  "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="50" fill="#fbcfe8"/><ellipse cx="38" cy="28" rx="9" ry="22" fill="#fff"/><ellipse cx="62" cy="28" rx="9" ry="22" fill="#fff"/><circle cx="50" cy="58" r="26" fill="#fff"/><circle cx="41" cy="56" r="3.8" fill="#111"/><circle cx="59" cy="56" r="3.8" fill="#111"/><circle cx="50" cy="63" r="3.5" fill="#f472b6"/></svg>'),
  "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="50" fill="#ddd6fe"/><circle cx="50" cy="54" r="28" fill="#a78bfa"/><circle cx="40" cy="50" r="4.5" fill="#111"/><circle cx="60" cy="50" r="4.5" fill="#111"/><path d="M42 64q8 8 16 0" stroke="#111" stroke-width="4" fill="none" stroke-linecap="round"/></svg>')
];

function avatarOf(s) {
  const custom = D?.profiles?.[s.id]?.avatar;
  if (custom) return custom;
  const idx = ((Number(s.n) || 0) + String(s.id).charCodeAt(0)) % PET_AVATARS.length;
  return PET_AVATARS[idx];
}

function nickOf(s) {
  return D?.profiles?.[s.id]?.nick || "";
}

document.head.insertAdjacentHTML("beforeend", `<style>
.pc{background:var(--card);border-radius:16px;border-left:10px solid var(--red);padding:10px;margin:8px 0}.pc.g{border-color:var(--green)}.pc.y{border-color:var(--gold)}
.funds{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.funds button{margin:0;min-height:64px}
.pin{border-width:5px;background:linear-gradient(135deg,#fffdf5,#fef3c7);box-shadow:0 8px 22px #0003}.pin b{font-size:2.6rem;display:block;color:#b91c1c;text-shadow:0 2px 0 #fde68a;line-height:1.15}
.tx{border-bottom:1px solid #ddd;padding:6px 0}.in{color:var(--green);font-weight:700}.out{color:var(--red);font-weight:700}
.on{background:var(--red);color:#fff}
.bar{height:10px;background:#ffffff44;border-radius:9px;overflow:hidden}.bar i{display:block;height:100%;width:40%;background:var(--gold);animation:run 1.2s linear infinite}
@keyframes run{from{margin-left:-40%}to{margin-left:100%}}
#shot{position:fixed;inset:0;background:#000d;z-index:20;overflow:auto;padding:12px;text-align:center}#shot img{max-width:100%}
dialog{width:min(94vw,420px);border-radius:16px}dialog input,dialog select,dialog textarea{width:100%}
</style>`);
document.body.insertAdjacentHTML("beforeend", '<dialog id="dlg"></dialog>');

const t0 = Date.now();
$("#app").innerHTML = '<div id="load" style="color:#fff;text-align:center"><h2>🎆 กำลังโหลดข้อมูล</h2><div class="bar"><i></i></div><p id="lt">0 วินาที</p></div>';
const timer = setInterval(() => {
  const s = Math.round((Date.now() - t0) / 1000), el = $("#lt"), n = $("#net");
  const msg = s + " วินาที · " + (s < 6 ? "ปกติใช้ไม่กี่วินาที" : s < 15 ? "เน็ตช้า รออีกนิด" : "นานผิดปกติ ลองรีเฟรชหรือเปิดใน Chrome");
  if (el) el.textContent = msg;
  if (n) n.textContent = "🔄 กำลังอัปเดต " + msg;
  if (live) clearInterval(timer);
}, 1000);

const isPool = p => p.kind === "pool";
const txs = p => (D.pools || []).filter(x => x.pid === p.id);
const due = (p, s) => p.funds.reduce((a, f) => {
  const x = p.pay[s.id]?.[f.id];
  return a + (x?.x ? 0 : Math.max(0, f.amt - val(x)));
}, 0);
const paid = (p, s) => p.funds.reduce((a, f) => a + val(p.pay[s.id]?.[f.id]), 0);
const state = (p, s) => p.funds.length && !due(p, s) ? "g" : paid(p, s) ? "y" : "r";

function sum(p) {
  let c = 0, t = 0;
  const add = (w, v) => w === "t" ? t += v : c += v;
  if (isPool(p)) {
    txs(p).forEach(x => add(x.way, x.type === "in" ? +x.amt : -x.amt));
  } else {
    p.funds.forEach(f => Object.values(p.pay).forEach(m => {
      c += m[f.id]?.c || 0;
      t += m[f.id]?.t || 0;
    }));
    D.ledger.filter(l => l.pid === p.id || (!l.pid && D.projects[0]?.id === p.id))
      .forEach(l => add(l.way, l.type === "out" ? -l.amt : +l.amt));
  }
  return { c, t, all: c + t };
}

const students = () => D.students.slice().sort((a, b) => a.n - b.n);
const current = () => D.projects.find(p => p.id === pid) || D.projects.find(p => p.id === D.pinnedId) || D.projects.find(p => !p.archived) || D.projects[0];

function card(p, s) {
  const d = due(p, s);
  const nk = nickOf(s);
  return `<div class="pc ${state(p, s)}"><div class="profile-row"><img class="avatar" src="${esc(avatarOf(s))}" alt=""><div><b>${s.n}. ${esc(s.name)}</b>${nk ? ` <small>(${esc(nk)})</small>` : ""}<br>${d ? "ค้าง " + fm(d) + " บาท" : "🥳 ครบ"}</div></div><div class="funds">${p.funds.map(f => {
    const x = p.pay[s.id]?.[f.id], v = val(x);
    const ids = `data-p="${esc(p.id)}" data-s="${esc(s.id)}" data-f="${esc(f.id)}"`;
    const [c, t] = x?.x ? ["skip", "🚫 ไม่ต้องจ่าย"]
      : v >= f.amt ? (x?.c && x?.t ? ["ok", "💵📲 ครบ"] : x?.t ? ["bank", "📲 โอน " + v] : ["ok", "💵 สด " + v])
      : v ? ["part", "⏳ " + v + "/" + f.amt] : ["no", "❌ ค้าง " + f.amt];
    return `<button class="${c}" ${role ? 'data-a="tap" ' + ids : ""}>${esc(f.name)}<br>${t}</button>` +
      (role ? `<button data-a="type" ${ids}>✏️ พิมพ์ยอด</button>` : "");
  }).join("")}</div>${role === "m" ? `<button data-a="rename" data-s="${esc(s.id)}">แก้ชื่อ</button><button data-a="nick" data-s="${esc(s.id)}">ตั้งชื่อเล่น</button><button data-a="delstu" data-s="${esc(s.id)}">ลบ</button>` : ""}</div>`;
}

function history(p) {
  let bal = 0;
  return txs(p).map(x => {
    bal += x.type === "in" ? +x.amt : -x.amt;
    return `<div class="tx">${esc(x.date)} · ${esc(x.note)}<br><span class="${x.type === "in" ? "in" : "out"}">${x.type === "in" ? "เข้า +" : "ออก −"}${fm(x.amt)}</span> ${x.way === "t" ? "📲 บัญชี" : "💵 เงินสด"} · เหลือ ${fm(bal)}${role ? ` <button data-a="deltx" data-s="${esc(x.id)}">ลบ</button>` : ""}</div>`;
  }).reverse().join("") || "ยังไม่มีรายการ";
}

function pinned() {
  const p = D.projects.find(o => o.id === D.pinnedId);
  if (!p) return "";
  const m = sum(p), last = isPool(p) ? txs(p).slice(-1)[0] : null;
  return `<div class="box pin"><span class="badge warn">📌 ปักหมุด</span> <b>${esc(p.name)}</b><b>${fm(m.all)} บาท</b>💵 เงินสด ${fm(m.c)} · 📲 ในบัญชี ${fm(m.t)}${last ? `<br><small>ล่าสุด ${esc(last.date)}: ${esc(last.note)} ${last.type === "in" ? "+" : "−"}${fm(last.amt)}</small>` : ""}<br><button data-a="see" data-s="${esc(p.id)}">ดูรายละเอียด</button></div>`;
}

function people(p) {
  return students().filter(s => (!q || (/^\d+$/.test(q) ? s.n === +q : s.name.includes(q) || nickOf(s).includes(q))) && (flt === "all" || state(p, s) === flt))
    .map(s => card(p, s)).join("") || "ไม่พบรายชื่อ";
}

function view(p) {
  if (!p) return "ยังไม่มีโปรเจกต์";
  const m = sum(p);
  let h = `<div class="box"><b>${esc(p.name)}</b> · รวม ${fm(m.all)} บาท (สด ${fm(m.c)} / โอน ${fm(m.t)})<br><button class="main" data-a="shot">🖼️ บันทึกรูปรายงาน</button>${role === "m" ? `<button data-a="pin">${D.pinnedId === p.id ? "เลิกปักหมุด" : "📌 ปักหมุด"}</button>` : ""}`;
  if (isPool(p)) return h + (role ? '<button data-a="pin_in">➕ ฝากเข้า</button><button data-a="pin_out">➖ ถอนออก</button>' : "") + history(p) + "</div>";
  return h + `</div><input class="wide" id="q" placeholder="🔍 ค้นหาเลขที่ ชื่อ หรือชื่อเล่น" value="${esc(q)}">
  <div>${[["all", "ทั้งหมด"], ["g", "🥳 ครบ"], ["y", "🐣 ไม่ครบ"], ["r", "🥺 ยังไม่จ่าย"]].map(([k, t]) => `<button data-a="flt" data-s="${k}" class="${flt === k ? "on" : ""}">${t} ${students().filter(s => k === "all" || state(p, s) === k).length}</button>`).join("")}</div><div id="list">${people(p)}</div>`;
}

function profileBox(s) {
  const active = D.projects.filter(o => !isPool(o) && !o.archived);
  const totalDue = active.reduce((a, o) => a + due(o, s), 0);
  const totalPaid = active.reduce((a, o) => a + paid(o, s), 0);
  const statusBadge = !active.length
    ? `<span class="badge ok">ไม่มีรายการค้าง</span>`
    : totalDue <= 0
      ? `<span class="badge ok">🥳 จ่ายครบแล้ว</span>`
      : totalPaid > 0
        ? `<span class="badge warn">⏳ ค้าง ${fm(totalDue)} บาท</span>`
        : `<span class="badge due">❌ ยังไม่จ่าย (${fm(totalDue)} บาท)</span>`;
  const nk = nickOf(s);
  return `<div class="box">
    <div class="profile-row">
      <img class="avatar" src="${esc(avatarOf(s))}" alt="โปรไฟล์">
      <div style="flex:1">
        <div><b>${s.n}. ${esc(s.name)}</b> ${statusBadge}</div>
        <div><small>ชื่อเล่นในระบบ: ${nk ? esc(nk) : "ยังไม่ได้ตั้ง (ผู้จัดการตั้งให้ได้)"}</small></div>
      </div>
    </div>
    <div style="margin-top:8px">
      <label><small>🖼️ เปลี่ยนรูปโปรไฟล์ของฉัน:</small> <input type="file" id="myAvatar" accept="image/*"></label>
      ${D?.profiles?.[s.id]?.avatar ? '<button data-a="clearAvatar">ลบรูป (กลับไปสุ่มสัตว์/การ์ตูน)</button>' : ""}
    </div>
  </div>`;
}

function render() {
  if (!D) return;
  const s = D.students.find(o => o.id === me), p = current();
  let h = (live ? "" : '<div class="box" id="net">🔄 กำลังอัปเดตข้อมูล…</div>') +
    `<div class="box">${role === "m" ? "👑 ผู้จัดการ" : role ? "🧝 ผู้ดูแล" : "🙂 ผู้ชม"}
    ${s ? '<button data-a="switch">เปลี่ยนคน</button>' : ""}<button data-a="${role ? "logout" : "admin"}">${role ? "ออกจากระบบ" : "🔑 ผู้ดูแล"}</button></div>` + pinned();
  if (!s && !role) {
    $("#app").innerHTML = h + '<div class="box"><h2>🥂 คุณคือใคร?</h2><input class="wide" id="name" placeholder="พิมพ์ชื่อ เลขที่ หรือชื่อเล่น"><div id="found"></div></div>';
    hooks.forEach(fn => fn());
    return;
  }
  if (s) {
    const mine = D.projects.filter(o => !isPool(o) && !o.archived);
    const total = mine.reduce((a, o) => a + due(o, s), 0);
    h += profileBox(s) +
      `<div class="box hero">${esc(s.name)}<b>${total ? "ค้าง " + fm(total) + " บาท" : "🎉 จ่ายครบแล้ว"}</b></div>` +
      mine.map(o => `<b style="color:#fff">🎁 ${esc(o.name)}</b>${card(o, s)}`).join("");
  }
  const qr = p?.qr;
  h += `<details class="box" data-k="qr" ${openTabs.has("qr") ? "open" : ""}><summary>📸 QR พร้อมเพย์</summary>${qr ? `<img src="${esc(qr)}" alt="QR"><a href="${esc(qr)}" download="qr.png">💾 บันทึกรูป</a>` : "ยังไม่มีรูป"}${role === "m" ? '<input type="file" id="qr" accept="image/*">' : ""}</details>
  <details data-k="all" ${openTabs.has("all") || role ? "open" : ""}><summary class="box">👥 ดูของทุกคน / โปรเจกต์อื่น</summary>
  <select class="wide" id="proj">${D.projects.map(o => `<option value="${esc(o.id)}" ${o === p ? "selected" : ""}>${o.archived ? "📦 " : isPool(o) ? "🏦 " : "📁 "}${esc(o.name)}</option>`).join("")}</select>${view(p)}</details>`;
  if (role === "m") {
    h += `<div class="box"><b>⚙️ จัดการ</b><br><button data-a="newp">โปรเจกต์เก็บเงิน</button><button data-a="newpool">สมุดฝาก-ถอน</button><button data-a="newf">เพิ่มกอง</button><button data-a="editf">แก้ยอดกอง</button><button data-a="arch">เก็บ/นำออกจากคลัง</button><button data-a="addstu">เพิ่มชื่อ</button><button data-a="backup">สำรองข้อมูล</button></div>`;
  }
  $("#app").innerHTML = h;
  hooks.forEach(fn => fn());
}

function save() {
  if (!live) return alert("ยังอัปเดตข้อมูลไม่เสร็จ รอสักครู่");
  ref.set({ json: JSON.stringify(D) }).catch(e => alert("บันทึกไม่สำเร็จ: " + e.message));
  render();
}

function form(title, fields, ok) {
  const d = $("#dlg");
  d.innerHTML = `<form method="dialog"><h3>${esc(title)}</h3>${fields.map(([l, t, v], i) => `<label>${esc(l)}${Array.isArray(t) ? `<select id="i${i}">${t.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>` : t === "textarea" ? `<textarea id="i${i}" rows="3" required>${esc(v ?? "")}</textarea>` : `<input id="i${i}" type="${t}" min="0" value="${esc(v ?? "")}" required>`}</label>`).join("")}<button class="main" value="ok">ตกลง</button><button value="no" formnovalidate>ยกเลิก</button></form>`;
  d.returnValue = "";
  d.onclose = () => { if (d.returnValue === "ok") ok(...fields.map((_, i) => $("#i" + i).value.trim())); };
  d.showModal();
}
window.appForm = form;
window.appState = () => ({ D, role, me, render, save, esc, fm, uid, avatarOf, nickOf });

const WAY = ["เก็บเป็น", [["c", "💵 เงินสด"], ["t", "📲 บัญชี"]]];

function report(p) {
  const m = sum(p);
  let rows, head, w;
  if (isPool(p)) {
    let b = 0;
    head = ["วันที่", "มาจาก / ไปไหน", "เข้า", "ออก", "เก็บเป็น", "คงเหลือ"];
    w = [100, 300, 80, 80, 90, 100];
    rows = txs(p).map(x => {
      b += x.type === "in" ? +x.amt : -x.amt;
      return [x.date, x.note, x.type === "in" ? fm(x.amt) : "", x.type === "in" ? "" : fm(x.amt), x.way === "t" ? "บัญชี" : "เงินสด", fm(b)];
    });
  } else {
    head = ["เลขที่", "ชื่อ-สกุล", ...p.funds.map(f => f.name + " (" + f.amt + ")"), "จ่ายแล้ว", "ค้าง"];
    w = [60, 250, ...p.funds.map(() => 130), 90, 80];
    rows = students().map(s => [
      s.n, s.name,
      ...p.funds.map(f => {
        const x = p.pay[s.id]?.[f.id];
        return x?.x ? "ยกเว้น" : val(x) + (x?.t && x?.c ? " ผสม" : x?.t ? " โอน" : x?.c ? " สด" : "");
      }),
      paid(p, s), due(p, s)
    ]);
  }
  const W = w.reduce((a, b) => a + b, 40), H = rows.length * 30 + 260;
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = W; c.height = H;
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#14532d"; g.font = "bold 24px sans-serif"; g.fillText("รายงาน: " + p.name, 20, 38);
  g.fillStyle = "#222"; g.font = "16px sans-serif";
  g.fillText("ณ " + new Date().toLocaleString("th-TH"), 20, 66);
  g.fillText(`คงเหลือ ${fm(m.all)} บาท (เงินสด ${fm(m.c)} / บัญชี ${fm(m.t)})`, 20, 92);
  [head, ...rows].forEach((r, i) => {
    let x = 20; const y = 110 + i * 30;
    if (!i) { g.fillStyle = "#dcefe3"; g.fillRect(20, y, W - 40, 30); }
    r.forEach((v, j) => {
      g.strokeStyle = "#999"; g.strokeRect(x, y, w[j], 30);
      g.fillStyle = "#111"; g.fillText(String(v ?? ""), x + 6, y + 21, w[j] - 10);
      x += w[j];
    });
  });
  g.fillText("ลงชื่อ ........................ เหรัญญิก", 20, H - 60);
  g.fillText("ลงชื่อ ........................ ครูที่ปรึกษา", W / 2, H - 60);
  const url = c.toDataURL("image/png");
  document.body.insertAdjacentHTML("beforeend", `<div id="shot"><button data-a="close">✖ ปิด</button><a href="${url}" download="report.png"><button>💾 บันทึกรูป</button></a><button id="share">📤 แชร์เข้า LINE</button><p style="color:#fff">ถ้าปุ่มไม่ทำงาน ให้กดค้างที่รูป</p><img src="${url}"></div>`);
  $("#share").onclick = () => c.toBlob(b => {
    const f = new File([b], "report.png", { type: "image/png" });
    navigator.canShare?.({ files: [f] }) ? navigator.share({ files: [f] }).catch(() => {}) : alert("เครื่องนี้แชร์ตรงไม่ได้ ให้บันทึกรูปแล้วส่งใน LINE");
  });
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const { a, p: pi, s: si, f: fi } = b.dataset;
  const p = D && (D.projects.find(o => o.id === pi) || current());
  if (a === "close") return $("#shot")?.remove();
  if (a === "pick") { me = si; store.set("me", me); return render(); }
  if (a === "switch") { me = ""; store.set("me", ""); return render(); }
  if (a === "logout") return auth.signOut();
  if (a === "admin") return form("เข้าระบบ", [["สิทธิ์", [[MANAGER, "👑 ผู้จัดการ"], [STAFF, "🧝 ผู้ดูแล"]]], ["รหัส", "password"]], (m, pw) => auth.signInWithEmailAndPassword(m, pw).catch(() => alert("รหัสไม่ถูก หรือเน็ตมีปัญหา")));
  if (a === "flt") { flt = si; return render(); }
  if (a === "see") { pid = si; openTabs.add("all"); render(); return $("#proj")?.scrollIntoView() || ($("#name") && alert("เลือกชื่อของคุณก่อน แล้วจะดูรายละเอียดได้")); }
  if (a === "shot") return report(p);
  if (a === "clearAvatar" && me) {
    D.profiles ??= {};
    D.profiles[me] = { ...(D.profiles[me] || {}), avatar: "" };
    return save();
  }
  if (!role) return;
  if (!live) return alert("รอข้อมูลอัปเดตก่อน");
  if (a === "tap") {
    const f = p.funds.find(o => o.id === fi), m = p.pay[si] ??= {}, r = m[fi] || {}, v = val(r);
    if (r.x) m[fi] = { c: 0, t: 0 };
    else if (v < f.amt) m[fi] = { c: (r.c || 0) + f.amt - v, t: r.t || 0 };
    else if (r.c && !r.t) m[fi] = { c: 0, t: v };
    else if (!r.c) m[fi] = { c: 0, t: 0, x: true };
    else { if (!confirm("ล้างยอดผสมช่องนี้?")) return; m[fi] = { c: 0, t: 0 }; }
    return save();
  }
  if (a === "type") {
    const r = p.pay[si]?.[fi] || {};
    return form("จ่ายแล้วเท่าไร", [["เงินสด", "number", r.c || 0], ["เงินโอน", "number", r.t || 0]], (c, t) => { (p.pay[si] ??= {})[fi] = { c: +c, t: +t }; save(); });
  }
  if (a === "pin_in" || a === "pin_out") {
    return form(a === "pin_in" ? "ฝากเงินเข้า" : "ถอนเงินออก", [[a === "pin_in" ? "เงินมาจากไหน" : "เอาไปทำอะไร", "text"], ["จำนวนบาท", "number"], WAY], (note, amt, way) => {
      if (!(+amt > 0)) return;
      (D.pools ??= []).push({ id: uid(), pid: p.id, type: a === "pin_in" ? "in" : "out", note, amt: +amt, way, date: new Date().toLocaleDateString("th-TH") });
      save();
    });
  }
  if (a === "deltx") { if (confirm("ลบรายการนี้?")) { D.pools = D.pools.filter(x => x.id !== si); save(); } return; }
  if (role !== "m") return;
  if (a === "pin") { D.pinnedId = D.pinnedId === p.id ? "" : p.id; save(); }
  else if (a === "newp" || a === "newpool") form("ชื่อโปรเจกต์", [["ชื่อ", "text"]], n => { pid = uid(); D.projects.push({ id: pid, name: n, funds: [], pay: {}, ...(a === "newpool" && { kind: "pool" }) }); save(); });
  else if (a === "newf") { if (!isPool(p)) form("เพิ่มกองใน " + p.name, [["ชื่อกอง", "text"], ["คนละกี่บาท", "number"]], (name, amt) => { p.funds.push({ id: uid(), name, amt: +amt }); save(); }); }
  else if (a === "editf") { if (p.funds.length) form("แก้ยอดกอง", [["กอง", p.funds.map(f => [f.id, f.name])], ["ยอดใหม่", "number"]], (id, amt) => { p.funds.find(f => f.id === id).amt = +amt; save(); }); }
  else if (a === "arch") { p.archived = !p.archived; save(); }
  else if (a === "addstu") form("เพิ่มชื่อ", [["เลขที่", "number"], ["ชื่อ-สกุล", "text"]], (n, name) => { D.students.push({ id: uid(), n: +n, name }); save(); });
  else if (a === "rename") { const s = D.students.find(o => o.id === si); form("แก้ชื่อ", [["ชื่อ", "text", s.name]], n => { s.name = n; save(); }); }
  else if (a === "nick") {
    const s = D.students.find(o => o.id === si);
    form("ตั้งชื่อเล่น (ล็อกไม่ให้คนทั่วไปแก้เอง)", [["ชื่อเล่น", "text", nickOf(s)]], n => {
      D.profiles ??= {};
      D.profiles[s.id] = { ...(D.profiles[s.id] || {}), nick: n };
      save();
    });
  }
  else if (a === "delstu") { if (confirm("ลบคนนี้?")) { D.students = D.students.filter(o => o.id !== si); save(); } }
  else if (a === "backup") { const l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([JSON.stringify(D)])); l.download = "backup.json"; l.click(); }
});

document.addEventListener("input", e => {
  const v = e.target.value.trim();
  if (e.target.id === "q") { q = v; $("#list").innerHTML = people(current()); }
  if (e.target.id === "name") {
    $("#found").innerHTML = (v ? students().filter(s => /^\d+$/.test(v) ? s.n === +v : s.name.includes(v) || nickOf(s).includes(v)).slice(0, 5) : [])
      .map(s => `<button class="wide main" data-a="pick" data-s="${esc(s.id)}">ใช่ฉันเอง: ${s.n}. ${esc(s.name)}${nickOf(s) ? ` (${esc(nickOf(s))})` : ""}</button>`).join("") || (v ? "ไม่พบชื่อ" : "");
  }
});

document.addEventListener("toggle", e => {
  const k = e.target.dataset?.k;
  if (k) e.target.open ? openTabs.add(k) : openTabs.delete(k);
}, true);

async function fileToDataUrl(file, maxSize, quality) {
  const i = await createImageBitmap(file);
  const z = Math.min(1, maxSize / Math.max(i.width, i.height));
  const c = document.createElement("canvas");
  c.width = i.width * z; c.height = i.height * z;
  c.getContext("2d").drawImage(i, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}

document.addEventListener("change", async e => {
  if (e.target.id === "proj") { pid = e.target.value; q = ""; flt = "all"; return render(); }
  if (e.target.id === "myAvatar" && me && e.target.files[0]) {
    const url = await fileToDataUrl(e.target.files[0], 220, .82);
    D.profiles ??= {};
    D.profiles[me] = { ...(D.profiles[me] || {}), avatar: url };
    return save();
  }
  if (e.target.id !== "qr" || role !== "m" || !e.target.files[0]) return;
  current().qr = await fileToDataUrl(e.target.files[0], 600, .9);
  save();
});

function load(json) {
  D = JSON.parse(json);
  D.ledger ??= [];
  D.pools ??= [];
  D.profiles ??= {};
  D.projects.forEach(p => { p.funds ??= []; p.pay ??= {}; });
}

try { const c = store.get("cache"); if (c) { load(c); render(); } } catch {}

ref.onSnapshot({ includeMetadataChanges: true }, s => {
  if (!s.exists || (s.metadata.fromCache && live)) return;
  load(s.data().json);
  if (!s.metadata.fromCache) { live = true; store.set("cache", s.data().json); }
  if (!$("#dlg").open && !(document.activeElement?.id === "name" && document.activeElement.value)) render();
}, () => { $("#app").innerHTML = '<div class="box">โหลดไม่สำเร็จ ลองรีเฟรช</div>'; });

auth.onAuthStateChanged(u => {
  role = u?.email === MANAGER ? "m" : u?.email === STAFF ? "s" : "";
  render();
});

for (let i = 0; i < 18; i++) {
  const x = document.createElement("span");
  x.className = "snow";
  x.textContent = ["🎆", "✨", "🎉", "⭐"][i % 4];
  x.style.left = Math.random() * 95 + "vw";
  x.style.animationDuration = 7 + Math.random() * 4 + "s";
  x.style.animationDelay = Math.random() * 8 + "s";
  document.body.appendChild(x);
}
