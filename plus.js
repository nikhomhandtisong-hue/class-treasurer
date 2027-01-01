(()=>{
document.head.insertAdjacentHTML("beforeend",`<style>
.fold{overflow:visible}
.fold:after{content:"👈 กดดูของเพื่อน";position:absolute;left:10px;top:60px;white-space:nowrap;font-size:.72rem;font-weight:800;background:#ffd54a;color:#222;border-radius:99px;padding:1px 8px}
.fold:before{content:"▼";position:absolute;right:-6px;bottom:-4px;width:24px;height:24px;line-height:24px;border-radius:50%;background:#ffd54a;color:#222;font-size:.8rem;border:2px solid #fff;animation:nudge 1s ease-in-out infinite}
@keyframes nudge{50%{transform:translateY(6px)}}
.payrow{cursor:pointer;transition:transform .2s}.payrow:active{transform:scale(.95)}
.payrow b:after{content:" ›";font-size:1.5rem;display:inline-block;animation:side 1.2s ease-in-out infinite}
@keyframes side{50%{transform:translateX(5px)}}
.pp{position:fixed;inset:0;z-index:80;background:#000b;display:flex;overflow:auto;padding:18px;animation:fade .25s}
.pp>div{margin:auto;max-width:370px;width:100%;text-align:center;animation:pop .45s cubic-bezier(.2,1.4,.4,1)}
.stamp{display:inline-block;border:5px solid #177a4b;color:#177a4b;border-radius:16px;padding:4px 22px;font-size:1.8rem;font-weight:900;animation:stamp .5s .25s both}
@keyframes stamp{from{transform:scale(3) rotate(25deg);opacity:0}to{transform:rotate(-9deg)}}
</style>`);
const mine=()=>{
  const s=D.students.find(o=>o.id===me),list=[];
  if(s)D.projects.filter(p=>!isPool(p)&&!p.archived&&inRoster(p,s)).forEach(p=>p.funds.forEach(f=>{
    const x=p.pay[s.id]?.[f.id];list.push({p,f,s,x,paid:val(x),owe:x?.x?0:Math.max(0,f.amt-val(x))});
  }));
  return list;
};
function popup(html){
  const w=document.createElement("div");w.className="pp";w.innerHTML=`<div class="box">${html}<button class="wide" data-close>ปิด</button></div>`;
  w.onclick=e=>{if(e.target===w||e.target.hasAttribute("data-close"))w.remove()};
  document.body.appendChild(w);return w;
}
function party(){
  for(let i=0;i<30;i++){
    const x=document.createElement("span");x.textContent=["🎉","🎊","⭐","💚"][i%4];
    x.style.cssText=`position:fixed;top:-30px;left:${Math.random()*95}vw;z-index:85;pointer-events:none;font-size:1.4rem;transition:transform ${1.2+Math.random()}s ease-in`;
    document.body.appendChild(x);requestAnimationFrame(()=>requestAnimationFrame(()=>x.style.transform="translateY(105vh) rotate(400deg)"));setTimeout(()=>x.remove(),2500);
  }
}
function detail(r){
  const total=mine().reduce((a,o)=>a+o.owe,0);
  const title=`<b style="font-size:1.2rem">${esc(r.f.name)}</b><br><small>${esc(r.p.name)}</small>`;
  if(!r.owe){
    popup(`<div style="font-size:4rem">${r.x?.x?"😎":"🥳"}</div>${title}<p><span class="stamp">${r.x?.x?"ไม่ต้องจ่าย":"คุณจ่ายแล้ว"}</span></p>${r.x?.x?"":`<p>💵 เงินสด ${fm(r.x?.c||0)} ฿ · 📲 โอน ${fm(r.x?.t||0)} ฿</p>`}${total?`<p style="color:#c62839">แต่ยังมีรายการอื่นค้างรวม ${fm(total)} ฿</p>`:"<p>ไม่มียอดค้างเลย เก่งมาก ✨</p>"}`);
    window.sfx?.("ok");return party();
  }
  const qr=r.p.qr||D.projects.find(p=>p.id===D.pinnedId)?.qr||D.projects.find(p=>p.qr)?.qr;
  const w=popup(`${title}<p style="margin:10px 0 0">ค่าชำระของ${esc(r.f.name)}</p><div style="font-size:3.2rem;font-weight:900;color:#c62839">${fm(r.owe)} ฿</div>
  <p style="background:#ffe0e3;border-radius:14px;padding:8px;font-weight:800">ยอดค้างทั้งหมด ${fm(total)} ฿</p>
  ${qr?`<img src="${esc(qr)}" alt="QR พร้อมเพย์" style="max-width:220px"><a class="btn" href="${esc(qr)}" download="qr.png" style="display:block;margin:6px">💾 บันทึกรูป QR</a>`:"<p>ยังไม่มีรูป QR ถามเหรัญญิกได้เลย</p>"}
  <button class="wide main" data-told>🙋 บอกเหรัญญิกว่าโอนแล้ว</button>`);
  window.sfx?.("open");
  const b=w.querySelector("[data-told]");
  b.onclick=()=>{
    b.disabled=true;
    firebase.firestore().collection("reports").add({from:r.s.name.slice(0,40),topic:"โอนแล้ว รอตรวจสอบ",text:`${r.f.name} ${r.owe} บาท`.slice(0,200),sid:r.s.id,status:"new",at:Date.now()})
      .then(()=>{w.remove();window.sfx?.("ok");alert("ส่งให้เหรัญญิกแล้ว ✅\nยอดจะเปลี่ยนเมื่อเหรัญญิกตรวจและบันทึก")})
      .catch(()=>{b.disabled=false;alert("ส่งไม่สำเร็จ ลองใหม่อีกครั้ง")});
  };
}
function guide(){
  const sec=(t,items,open)=>`<details ${open?"open":""} style="background:#f3edff;border-radius:14px;padding:10px;margin:8px 0;text-align:left"><summary>${t}</summary><ul style="padding-left:20px;margin:8px 0">${items.map(i=>`<li style="margin:6px 0">${i}</li>`).join("")}</ul></details>`;
  popup(`<h2>📖 คู่มือ</h2>`
  +sec("👋 เริ่มใช้",["พิมพ์ชื่อหรือเลขที่ แล้วกด <b>ยืนยัน</b>","เช็กชื่อ แล้วกด <b>ใช่ ยืนยัน</b>"],1)
  +sec("💰 ดูยอดและจ่ายเงิน",["กดรายการที่ <b>ครบ</b> จะบอกว่าคุณจ่ายแล้ว","กดรายการที่ <b>ค้าง</b> จะเห็นยอด ยอดรวม และ QR","โอนแล้วกด <b>บอกเหรัญญิกว่าโอนแล้ว</b> ยอดจะเปลี่ยนเมื่อเหรัญญิกบันทึก"])
  +sec("📂 ดูของเพื่อน / โปรเจกต์อื่น",["กดปุ่มแฟ้มสีม่วงบนโปรไฟล์ แล้วเลือกโปรเจกต์","กด <b>กลับโปรไฟล์ของฉัน</b> เพื่อกลับ"])
  +sec("🐼 แต่งโปรไฟล์",["แตะรูปเพื่อเปลี่ยนรูป แตะชื่อเพื่อตั้งชื่อเล่น","ทุกคนเห็นรูปและชื่อเล่น"])
  +sec("🚨 แจ้งปัญหา",["กดปุ่มแดง <b>แจ้ง</b> เลือกหัวข้อแล้วส่ง","สถานะ: ส่งแล้ว → 🟡 รับเรื่อง → 🟢 เสร็จสิ้น"])
  +sec("⚙️ ตั้งค่า และออนไลน์",["⚙️ มีคู่มือ เข้าระบบแอดมิน รีเฟรช และ <b>ออกจากระบบ</b>","ปุ่มเขียวมุมซ้ายบน ดูว่าใครออนไลน์"])
  +(role?sec("🧝 ผู้ดูแล / ผู้จัดการ",["ปุ่ม <b>⚙️ จัดการ</b> ใต้ชื่อโปรเจกต์ มีเครื่องมือของโปรเจกต์นั้น","แตะช่องกอง: สด → โอน → ไม่ต้องจ่าย → ล้าง","ปุ่ม <b>📬 เรื่องแจ้ง</b> ใช้รับเรื่อง ตรวจกับแอปธนาคารก่อนบันทึกยอด","<b>บันทึกรูปรายงาน</b> ได้หนังสือแจ้งยอด"]):""));
}
window.onAppRender(()=>{
  const help=[...document.body.children].find(x=>x.tagName==="BUTTON"&&x.textContent.includes("คู่มือ"));
  if(help)help.onclick=guide;
  const list=D&&me?mine():[];
  [...document.querySelectorAll("#app .big > div")].filter(d=>d.style.justifyContent==="space-between").forEach((d,i)=>{
    if(!list[i])return;d.classList.add("payrow");d.setAttribute("role","button");d.tabIndex=0;d.onclick=()=>detail(list[i]);d.onkeydown=e=>{if(e.key==="Enter")detail(list[i])};
  });
});
render();
})();
