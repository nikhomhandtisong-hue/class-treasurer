(() => {
  const db = firebase.firestore();
  const wishes = db.collection("wishes");
  const bdays = db.collection("birthdays");
  const reports = db.collection("reports");
  const festCards = db.collection("festCards");
  const MONTHS = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
  const M_FULL = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
  const THEMES = [
    ["newyear", "🎆 ปีใหม่"],
    ["valentine", "💘 วาเลนไทน์"],
    ["halloween", "🎃 ฮาโลวีน"],
    ["songkran", "💦 สงกรานต์"],
    ["other", "✨ อื่นๆ"]
  ];
  const days = Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]);
  const months = MONTHS.map((t, i) => [i + 1, t]);
  const valid = (m, d) => +d <= new Date(2024, +m, 0).getDate();
  const opts = a => a.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  const DEF = { top: "", other: "วันนี้วันเกิดของ {name} มาอวยพรกันเถอะ 🎉", mine: "สุขสันต์วันเกิดน้าา {name} 🥳 ขอให้มีความสุขมาก ๆ" };

  const near = {};
  let wishList = [], reportList = [], cardList = [], watchDay = "", stopReports = null, startedCards = false;
  const dismissedFloat = new Set();

  const bkk = n => new Date(Date.now() + (7 + 24 * n) * 3600000);
  const day = () => bkk(0).toISOString().slice(0, 10);

  const fab = document.createElement("button");
  fab.id = "fab";
  fab.textContent = "🚨 แจ้ง";
  document.body.appendChild(fab);

  function leftDaysLabel(expiresAt) {
    if (!expiresAt) return "";
    const diff = expiresAt - Date.now();
    if (diff <= 0) return "หมดอายุแล้ว";
    const d = Math.ceil(diff / 86400000);
    return d <= 1 ? "เหลือไม่ถึง 1 วัน" : `เหลืออีก ${d} วัน`;
  }

  function paintWishes() {
    const { role, esc } = window.appState();
    document.querySelectorAll("[data-wishes]").forEach(el => {
      el.innerHTML = wishList.filter(w => w.to === el.dataset.wishes)
        .map(w => `<div class="tx">💌 <b>${esc(w.from)}</b>: ${esc(w.text)}${role ? ` <button data-wd="${esc(w.id)}">ลบ</button>` : ""}</div>`).join("") || "ยังไม่มีคำอวยพร เป็นคนแรกเลย!";
    });
  }

  function confetti() {
    for (let i = 0; i < 30; i++) {
      const x = document.createElement("span");
      x.className = "snow";
      x.textContent = ["🎈", "🎉", "🎂", "🎁"][i % 4];
      x.style.left = Math.random() * 95 + "vw";
      x.style.animationDuration = 3 + Math.random() * 3 + "s";
      x.style.animationIterationCount = 1;
      x.style.zIndex = 70;
      document.body.appendChild(x);
      setTimeout(() => x.remove(), 7000);
    }
  }

  function upcoming(D) {
    return [0, 1, 2, 3].flatMap(n => (near[n] || []).map(id => ({ n, s: D.students.find(o => o.id === id) }))).filter(x => x.s);
  }

  function openGift() {
    const { D, me, esc } = window.appState();
    const text = k => D.bdText?.[k] ?? DEF[k];
    const fill = (k, s) => esc(text(k).replaceAll("{name}", s.name));
    document.getElementById("bd")?.remove();
    const all = upcoming(D);
    if (!all.length) return;
    const box = document.createElement("div");
    box.id = "bd";
    box.style.cssText = "position:fixed;inset:0;z-index:50;background:#000d;overflow:auto;padding:16px";
    box.innerHTML = `<div class="box" style="max-width:480px;margin:6vh auto;text-align:center">
      <div style="text-align:right"><button data-bd="close">✖</button></div>
      <div id="gift"><div style="font-size:6rem">🎁</div><button class="main" data-bd="gift">แตะเปิดของขวัญ</button></div>
      <div id="inside" style="display:none">${text("top") ? `<p><b>📣 ${esc(text("top"))}</b></p>` : ""}${all.map(({ n, s }) => n
        ? `<p>⏰ อีก ${n} วัน จะถึงวันเกิด <b>${esc(s.name)}</b></p>`
        : `<h2>🎂 Happy Birthday 🎉</h2><h3>${fill(s.id === me ? "mine" : "other", s)}</h3>
           <div data-wishes="${esc(s.name)}" style="text-align:left"></div>
           ${s.id === me ? "" : `<div data-form="${esc(s.name)}"><input class="wide" maxlength="40" placeholder="ชื่อคนอวยพร"><input class="wide" maxlength="200" placeholder="เขียนคำอวยพร"><button class="main" data-bd="send">💌 ส่งคำอวยพร</button></div>`}<hr>`).join("")}</div></div>`;
    document.body.appendChild(box);
    paintWishes();
  }

  function needBirthday(D, me, role, esc) {
    const s = D.students.find(o => o.id === me);
    if (role || !s || document.getElementById("need")) return;
    try { if (localStorage.getItem("bd-" + s.id)) return; } catch { return; }
    const box = document.createElement("div");
    box.id = "need";
    box.style.cssText = "position:fixed;inset:0;z-index:60;background:#000e;padding:16px;overflow:auto";
    box.innerHTML = `<div class="box" style="max-width:420px;margin:15vh auto;text-align:center"><h2>🎂 กรอกวันเกิดก่อนนะ</h2><p>${esc(s.name)}</p>
      <select id="nd">${opts([["", "วัน"], ...days])}</select><select id="nm">${opts([["", "เดือน"], ...months])}</select><br>
      <button class="main">บันทึก</button><br><button id="notme">ไม่ใช่ฉัน เปลี่ยนคน</button></div>`;
    document.body.appendChild(box);
    const done = () => { try { localStorage.setItem("bd-" + s.id, "1"); } catch {} box.remove(); };
    box.querySelector("#notme").onclick = () => { box.remove(); localStorage.removeItem("me"); location.reload(); };
    box.querySelector(".main").onclick = () => {
      const d = box.querySelector("#nd").value, m = box.querySelector("#nm").value;
      if (!d || !m || !valid(m, d)) return alert("เลือกวันและเดือนให้ถูกต้อง");
      bdays.doc(s.id).set({ m: +m, d: +d }).then(done).catch(e => {
        if (e.code === "permission-denied") { alert("ชื่อนี้กรอกไว้แล้ว ถ้าผิดให้บอกผู้ดูแล"); done(); }
        else alert("บันทึกไม่สำเร็จ ลองใหม่");
      });
    };
  }

  function renderFestCards() {
    const { D, me, role, esc, nickOf } = window.appState();
    const meStu = D?.students.find(o => o.id === me);
    const myLabel = meStu ? (nickOf(meStu) || meStu.name) : "เพื่อนในห้อง";
    const now = Date.now();

    const visible = cardList.filter(c => {
      if (c.expiresAt && now > c.expiresAt) return false;
      if (c.targetType === "user") return role === "m" || c.targetId === me;
      return true;
    });

    const floatCard = visible.find(c => c.targetType === "float" && !dismissedFloat.has(c.id));
    document.getElementById("festFloat")?.remove();
    if (floatCard) {
      const f = document.createElement("div");
      f.id = "festFloat";
      f.className = `fest-banner fest-float fest-${esc(floatCard.theme || "other")}`;
      const left = leftDaysLabel(floatCard.expiresAt);
      f.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <b>${esc(floatCard.themeLabel || "✨ การ์ด")}${left ? ` · <small>${esc(left)}</small>` : ""}</b>
        <button data-fc-hide="${esc(floatCard.id)}">✖</button>
      </div>
      <div style="margin-top:6px">${esc(floatCard.text)}</div>`;
      document.body.appendChild(f);
    }

    const host = document.getElementById("festHost");
    if (!host) return;
    host.innerHTML = visible.filter(c => c.targetType !== "float").map(c => {
      const toText = c.targetType === "all"
        ? `ถึงทุกคน (เปิดอ่าน: ${esc(myLabel)})`
        : `ถึง ${esc(c.targetName || "เฉพาะคน")}`;
      const left = leftDaysLabel(c.expiresAt);
      const replies = Array.isArray(c.replies) ? c.replies : [];
      return `<div class="fest-banner fest-${esc(c.theme || "other")}">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
          <b>${esc(c.themeLabel || "✨ การ์ด")} · ${toText}${left ? ` · <span class="badge warn">${esc(left)}</span>` : ""}</b>
          ${role === "m" ? `<button data-fc-del="${esc(c.id)}">ลบ</button>` : ""}
        </div>
        <p style="margin:8px 0">${esc(c.text)}</p>
        <div style="background:#0004;border-radius:12px;padding:8px">
          ${replies.map(r => `<div class="tx" style="border-color:#fff2">💬 <b>${esc(r.from)}</b>: ${esc(r.text)}</div>`).join("") || "<small>ยังไม่มีคนตอบกลับ</small>"}
          <div class="fest-reply-box" data-fc-reply="${esc(c.id)}">
            <input maxlength="160" placeholder="พิมพ์ตอบกลับการ์ดนี้...">
            <button class="main" data-fc-send="${esc(c.id)}">💬 ตอบกลับ</button>
          </div>
        </div>
      </div>`;
    }).join("");
  }

  function startWatch() {
    watchDay = day();
    for (const k in near) delete near[k];
    [0, 1, 2, 3].forEach(n => {
      const t = bkk(n);
      bdays.where("m", "==", t.getUTCMonth() + 1).where("d", "==", t.getUTCDate()).onSnapshot(
        s => { near[n] = s.docs.map(x => x.id); window.appState().render(); },
        () => { near[n] = []; window.appState().render(); }
      );
    });
    wishes.where("day", "==", watchDay).onSnapshot(s => {
      wishList = s.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, c) => a.at - c.at);
      paintWishes();
    }, () => {});
    if (!startedCards) {
      startedCards = true;
      festCards.orderBy("at", "desc").limit(20).onSnapshot(s => {
        cardList = s.docs.map(x => ({ id: x.id, ...x.data() }));
        renderFestCards();
      }, () => {});
    }
  }

  function syncReports(role) {
    if (role && !stopReports) {
      stopReports = reports.onSnapshot(s => {
        reportList = s.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => b.at - a.at);
        if (reportList.length) navigator.vibrate?.(200);
        paintReports();
      }, () => {});
    }
    if (!role && stopReports) { stopReports(); stopReports = null; reportList = []; }
  }

  function paintReports() {
    const { D, role, esc } = window.appState();
    document.getElementById("rp")?.remove();
    const app = document.getElementById("app");
    if (!D || !role || !reportList.length) return;
    app.insertAdjacentHTML("afterbegin", `<details class="box" id="rp" open style="border-color:#e33"><summary>🔴 มีคนแจ้งปัญหา ${reportList.length} เรื่อง</summary>${reportList.map(r => `<div class="tx"><b>${esc(r.from)}</b>: ${esc(r.text)} <button data-rp="del" data-id="${esc(r.id)}">✅ แก้แล้ว</button></div>`).join("")}</details>`);
  }

  window.onAppRender(() => {
    const { D, me, role, esc } = window.appState();
    fab.style.display = role ? "none" : "";
    if (!D) return;
    if (watchDay !== day()) startWatch();
    needBirthday(D, me, role, esc);
    syncReports(role);

    const app = document.getElementById("app");
    const all = upcoming(D);
    const text = k => D.bdText?.[k] ?? DEF[k];
    const fill = (k, s) => esc(text(k).replaceAll("{name}", s.name));
    if (all.length) {
      app.insertAdjacentHTML("afterbegin", `<div class="box hero">${text("top") ? `📣 ${esc(text("top"))}<br>` : ""}${all.map(({ n, s }) => n ? `⏰ อีก ${n} วัน วันเกิด ${esc(s.name)}` : `🎂 ${fill(s.id === me ? "mine" : "other", s)}`).join("<br>")}<br><button data-bd="open">🎁 เปิดกล่องของขวัญ</button></div>`);
    }

    app.insertAdjacentHTML("beforeend", `<div class="box" id="festBox">
      <b>🎪 การ์ดเทศกาล</b>
      ${role === "m" ? '<button class="main" data-fc="new">✉️ สร้างการ์ดเทศกาล</button>' : ""}
      <div id="festHost"></div>
    </div>`);

    const btns = [`<button data-bd="all">📅 วันเกิดทั้งห้อง</button>`];
    if (role) {
      btns.push(`<button data-bd="set">🎂 ตั้ง/แก้วันเกิด</button>`);
      if (role === "m") btns.push(`<button data-bd="edit">✏️ แต่งข้อความวันเกิด</button>`);
    } else if (me) {
      btns.push(`<button data-bd="mine">✏️ แก้วันเกิดของฉัน</button>`);
    }
    app.insertAdjacentHTML("beforeend", `<div class="box">${btns.join("")}</div>`);
    paintReports();
    renderFestCards();
  });

  document.addEventListener("click", async e => {
    const { D, me, role, esc, save, nickOf } = window.appState();
    if (!D) return;
    const a = e.target.dataset.bd, del = e.target.dataset.wd, rp = e.target.dataset.rp;
    const fc = e.target.dataset.fc, fcHide = e.target.dataset.fcHide, fcDel = e.target.dataset.fcDel, fcSend = e.target.dataset.fcSend;

    if (fcHide) { dismissedFloat.add(fcHide); return renderFestCards(); }
    if (fcDel && role === "m" && confirm("ลบการ์ดนี้?")) return festCards.doc(fcDel).delete();
    if (fcSend) {
      const wrap = e.target.closest("[data-fc-reply]");
      const inp = wrap?.querySelector("input");
      const txt = inp?.value.trim();
      if (!txt) return alert("พิมพ์ข้อความตอบกลับก่อนนะ");
      const s = D.students.find(o => o.id === me);
      const from = s ? (nickOf(s) || s.name) : (role ? "ผู้ดูแล" : "เพื่อนในห้อง");
      const reply = { from, text: txt, at: Date.now() };
      return festCards.doc(fcSend).update({
        replies: firebase.firestore.FieldValue.arrayUnion(reply)
      }).then(() => { inp.value = ""; }).catch(() => alert("ส่งตอบกลับไม่สำเร็จ เช็ก Rules"));
    }
    if (fc === "new" && role === "m") {
      return window.appForm("สร้างการ์ดเทศกาล (ผู้จัดการ)", [
        ["เทศกาล", THEMES, "newyear"],
        ["รูปแบบการส่ง", [["all", "ระบุทุกคน (โชว์ชื่อคนเปิดอ่าน)"], ["user", "ระบุเจาะจงบางคน"], ["float", "แจ้งเตือนลอยๆ ไม่ระบุตัวตน"]], "all"],
        ["เลือกคน (กรณีระบุเจาะจง)", [["", "- ไม่ระบุ -"], ...D.students.map(s => [s.id, s.n + ". " + s.name])], ""],
        ["อยู่กี่วัน (0 = ไม่จำกัด)", "number", "7"],
        ["ข้อความอวยพร / ประกาศ", "textarea", ""]
      ], (theme, targetType, targetId, daysLife, text) => {
        if (!text) return;
        const d = Math.max(0, Number(daysLife) || 0);
        const expiresAt = d > 0 ? Date.now() + d * 86400000 : 0;
        const tObj = THEMES.find(x => x[0] === theme) || ["other", "✨ อื่นๆ"];
        const stu = D.students.find(s => s.id === targetId);
        festCards.add({
          theme,
          themeLabel: tObj[1],
          targetType,
          targetId: targetType === "user" ? targetId : "",
          targetName: targetType === "user" ? (stu?.name || "") : "",
          text,
          daysLife: d,
          expiresAt,
          replies: [],
          at: Date.now()
        }).catch(() => alert("สร้างการ์ดไม่สำเร็จ เช็ก Rules"));
      });
    }

    if (a === "open") openGift();
    if (a === "close") document.getElementById("bd")?.remove();
    if (a === "gift") {
      document.getElementById("gift")?.remove();
      const inside = document.getElementById("inside");
      if (inside) inside.style.display = "block";
      confetti();
    }
    if (a === "send") {
      const f = e.target.closest("[data-form]"), [from, msg] = [...f.querySelectorAll("input")];
      if (!from.value.trim() || !msg.value.trim()) return alert("ใส่ชื่อและคำอวยพรก่อนนะ");
      wishes.add({ day: day(), to: f.dataset.form, from: from.value.trim(), text: msg.value.trim(), at: Date.now() })
        .then(() => { msg.value = ""; })
        .catch(() => alert("ส่งไม่สำเร็จ เช็ก Rules"));
    }
    if (a === "edit" && role === "m") {
      const text = k => D.bdText?.[k] ?? DEF[k];
      window.appForm("แต่งข้อความ (ใช้ {name} แทนชื่อ)", [
        ["ประกาศบนสุด (ใส่ - ถ้าไม่ใช้)", "text", text("top") || "-"],
        ["ข้อความที่คนอื่นเห็น", "text", text("other")],
        ["ข้อความของเจ้าของวันเกิด", "text", text("mine")]
      ], (top, other, mine) => { D.bdText = { top: top === "-" ? "" : top, other, mine }; save(); });
    }
    if (a === "set" && role) {
      window.appForm("ตั้งวันเกิด", [
        ["ชื่อ", D.students.map(s => [s.id, s.n + ". " + s.name])],
        ["วัน", days], ["เดือน", months]
      ], (id, d, m) => {
        if (!valid(m, d)) return alert("วันที่ไม่ถูกต้อง");
        bdays.doc(id).set({ m: +m, d: +d }).then(() => alert("บันทึกแล้ว")).catch(() => alert("บันทึกไม่สำเร็จ เช็ก Rules"));
      });
    }
    if (a === "mine" && me) {
      window.appForm("🎂 แก้วันเกิดของฉัน", [["วัน", days], ["เดือน", M_FULL.map((t, i) => [i + 1, t])]], (d, m) => {
        if (!valid(m, d)) return alert("วันที่ไม่ถูกต้อง");
        bdays.doc(me).set({ m: +m, d: +d }).then(() => alert("แก้วันเกิดแล้ว 🎉")).catch(() => alert("บันทึกไม่สำเร็จ เช็ก Rules"));
      });
    }
    if (a === "all") {
      let q;
      try { q = await bdays.get(); } catch { return alert("ดูไม่ได้ เช็ก Rules"); }
      const got = Object.fromEntries(q.docs.map(x => [x.id, x.data()]));
      const row = (s, d) => `<div style="display:flex;gap:10px;align-items:center;background:#f3edff;border-radius:12px;padding:8px;margin:6px 0;text-align:left"><b style="background:#6d35d4;color:#fff;border-radius:10px;min-width:44px;text-align:center;padding:4px">${d}</b><img class="avatar" style="width:36px;height:36px" src="${esc(window.appState().avatarOf(s))}" alt=""><span>${s.n}. ${esc(s.name)}</span></div>`;
      const groups = M_FULL.map((name, i) => {
        const list = D.students.filter(s => got[s.id]?.m === i + 1).sort((x, y) => got[x.id].d - got[y.id].d);
        return list.length ? `<h3>🎈 ${name}</h3>${list.map(s => row(s, got[s.id].d)).join("")}` : "";
      }).join("");
      const none = D.students.filter(s => !got[s.id]).sort((x, y) => x.n - y.n);
      const box = document.createElement("div");
      box.style.cssText = "position:fixed;inset:0;z-index:55;background:#000c;overflow:auto;padding:14px";
      box.innerHTML = `<div class="box" style="max-width:480px;margin:auto;text-align:center"><div style="text-align:right"><button>✖</button></div><h2>🎂 วันเกิดเพื่อนในห้อง</h2><p>กรอกแล้ว ${D.students.length - none.length}/${D.students.length} คน</p>${groups}<details open><summary>⏳ ยังไม่กรอก ${none.length} คน</summary>${none.map(s => row(s, "–")).join("")}</details></div>`;
      box.querySelector("button").onclick = () => box.remove();
      document.body.appendChild(box);
    }
    if (del && role && confirm("ลบคำอวยพรนี้?")) wishes.doc(del).delete();
    if (rp === "del" && role && confirm("ปิดเรื่องนี้?")) reports.doc(e.target.dataset.id).delete();
  });

  fab.onclick = () => {
    const { D, me } = window.appState();
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;z-index:58;background:#000b;overflow:auto;padding:16px";
    box.innerHTML = `<div class="box" style="max-width:420px;margin:10vh auto"><h3>🚨 แจ้งเหรัญญิก</h3>
      <input class="wide" maxlength="40" placeholder="ชื่อของคุณ">
      <div>${["ฉันจ่ายแล้วนะ", "ยอดของฉันผิด", "โอนแล้วยังไม่ขึ้น", "วันเกิดผิด"].map(t => `<button data-q>${t}</button>`).join("")}</div>
      <textarea class="wide" rows="3" maxlength="200" placeholder="พิมพ์บอกเพิ่มเติม"></textarea>
      <button class="main" data-send>ส่ง</button><button data-x>ยกเลิก</button></div>`;
    const name = box.querySelector("input"), msg = box.querySelector("textarea");
    name.value = D?.students.find(s => s.id === me)?.name || "";
    box.onclick = e => {
      const b = e.target;
      if (b.hasAttribute("data-q")) msg.value = b.textContent;
      if (b.hasAttribute("data-x")) box.remove();
      if (!b.hasAttribute("data-send")) return;
      const from = name.value.trim(), text = msg.value.trim();
      if (!from || !text) return alert("ใส่ชื่อและเรื่องที่แจ้งก่อนนะ");
      b.disabled = true;
      reports.add({ from, text, at: Date.now() })
        .then(() => { box.remove(); alert("ส่งให้เหรัญญิกแล้ว ✅"); })
        .catch(() => { b.disabled = false; alert("ส่งไม่สำเร็จ เช็ก Rules"); });
    };
    document.body.appendChild(box);
  };

  (() => {
    const ua = navigator.userAgent;
    if (!/FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly|; wv\)/i.test(ua)) return;
    const url = location.host + location.pathname, android = /Android/i.test(ua);
    const link = android ? "intent://" + url + "#Intent;scheme=https;package=com.android.chrome;end" : "googlechromes://" + url;
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;z-index:999;background:#120f33;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center";
    box.innerHTML = `<h2>🎆 เปิดใน Chrome ก่อนนะ</h2>
      <a href="${link}" styl
