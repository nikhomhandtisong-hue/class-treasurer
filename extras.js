(() => {
  const db = firebase.firestore();
  const wishes = db.collection("wishes");
  const bdays = db.collection("birthdays");
  const reports = db.collection("reports");
  const MONTHS = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
  const M_FULL = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
  const days = Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]);
  const months = MONTHS.map((t, i) => [i + 1, t]);
  const valid = (m, d) => +d <= new Date(2024, +m, 0).getDate();
  const opts = a => a.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  const DEF = { top: "", other: "วันนี้วันเกิดของ {name} มาอวยพรกันเถอะ 🎉", mine: "สุขสันต์วันเกิดน้าา {name} 🥳 ขอให้มีความสุขมาก ๆ" };

  const near = {};
  let wishList = [], reportList = [], watchDay = "", stopReports = null;

  const bkk = n => new Date(Date.now() + (7 + 24 * n) * 3600000);
  const day = () => bkk(0).toISOString().slice(0, 10);

  const fab = document.createElement("button");
  fab.id = "fab";
  fab.textContent = "🚨 แจ้ง";
  document.body.appendChild(fab);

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
    if (role) {
      app.insertAdjacentHTML("beforeend", `<div class="box"><button data-bd="set">🎂 ตั้ง/แก้วันเกิด</button><button data-bd="all">📅 วันเกิดทั้งห้อง</button>${role === "m" ? '<button data-bd="edit">✏️ แต่งข้อความวันเกิด</button>' : ""}</div>`);
    } else if (me) {
      app.insertAdjacentHTML("beforeend", '<div class="box"><button data-bd="mine">✏️ แก้วันเกิดของฉัน</button></div>');
    }
    paintReports();
  });

  document.addEventListener("click", async e => {
    const { D, me, role, esc, save } = window.appState();
    if (!D) return;
    const a = e.target.dataset.bd, del = e.target.dataset.wd, rp = e.target.dataset.rp;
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
    if (a === "all" && role) {
      let q;
      try { q = await bdays.get(); } catch { return alert("ดูไม่ได้ เช็ก Rules"); }
      const got = Object.fromEntries(q.docs.map(x => [x.id, x.data()]));
      const row = (s, d) => `<div style="display:flex;gap:10px;align-items:center;background:#f3edff;border-radius:12px;padding:8px;margin:6px 0;text-align:left"><b style="background:#6d35d4;color:#fff;border-radius:10px;min-width:44px;text-align:center;padding:4px">${d}</b><span>${s.n}. ${esc(s.name)}</span></div>`;
      const groups = M_FULL.map((name, i) => {
        const list = D.students.filter(s => got[s.id]?.m === i + 1).sort((x, y) => got[x.id].d - got[y.id].d);
        return list.length ? `<h3>🎈 ${name}</h3>${list.map(s => row(s, got[s.id].d)).join("")}` : "";
      }).join("");
      const none = D.students.filter(s => !got[s.id]).sort((x, y) => x.n - y.n);
      const box = document.createElement("div");
      box.style.cssText = "position:fixed;inset:0;z-index:55;background:#000c;overflow:auto;padding:14px";
      box.innerHTML = `<div class="box" style="max-width:480px;margin:auto;text-align:center"><div style="text-align:right"><button>✖</button></div><h2>🎂 วันเกิดเพื่อนในห้อง</h2><p>กรอกแล้ว ${D.students.length - none.length}/${D.students.length} คน</p>${groups}<details><summary>⏳ ยังไม่กรอก ${none.length} คน</summary>${none.map(s => row(s, "–")).join("")}</details></div>`;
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
      <a href="${link}" style="background:#f7c948;color:#222;padding:16px 28px;border-radius:16px;font-size:1.3rem;font-weight:700;text-decoration:none">👉 เปิดใน Chrome</a>
      <p>ถ้ากดแล้วไม่ไป ให้กด ⋯ หรือ ⋮ มุมขวาบน<br>แล้วเลือก "เปิดในเบราว์เซอร์ภายนอก"</p>
      <small style="text-decoration:underline">เปิดไม่ได้ ขอดูในนี้ก่อน</small>`;
    box.querySelector("small").onclick = () => box.remove();
    document.body.appendChild(box);
    if (android) location.href = link;
  })();
})();
