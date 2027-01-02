// ล็อกรหัส 4 หลัก + ประวัติเข้าชม (ล็อกระดับหน้าจอ)
(()=>{
const boss=()=>role==="m";
let authReady=false,sub=null,subId="",pin,failed=false,seen="",reqs=[],stopReq=null,mode="";
const ok=(()=>{try{return JSON.parse(localStorage.getItem("pinok"))||{}}catch{return{}}})();
const keep=()=>{try{localStorage.setItem("pinok",JSON.stringify(ok))}catch{}};
const stamp=()=>firebase.firestore.FieldValue.serverTimestamp();
const hash=async(id,p)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(id+":"+p)))].map(b=>b.toString(16).padStart(2,"0")).join("");
const stu=id=>(D?.students||[]).find(s=>s.id===id);
const label=id=>{const s=stu(id);return s?s.n+". "+s.name:id};
const el=(tag,cls,html="")=>{const x=document.createElement(tag);x.className=cls;x.innerHTML=html;return x};
document.head.insertAdjacentHTML("beforeend",`<style>#lock,#boss{position:fixed;inset:0;z-index:9999;overflow:auto;padding:24px 16px;background:#150f33;color:#222}
#lock>div,#boss>div{max-width:360px;margin:auto;background:#fffdf6;border-radius:24px;padding:20px;text-align:center}
#lock input,#boss input{width:100%;box-sizing:border-box;margin:6px 0;padding:12px;font-size:1.2rem;text-align:center;border-radius:12px;border:1px solid #bbb}
#lock button,#boss button{margin:6px 4px}</style>`);
const VER="5"; // เพิ่มเลขนี้ทุกครั้งที่อัปเดตเว็บ
document.body.appendChild(el("div","","เวอร์ชัน "+VER)).style.cssText="position:fixed;right:8px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:10000;font:11px sans-serif;color:#fff;background:#0008;padding:2px 8px;border-radius:99px;pointer-events:none";
const lock=el("div","");lock.id="lock";
const panel=el("div","");panel.id="boss";

function draw(next){
  mode=next;
  const field=(id,t)=>`<input id="${id}" type="password" inputmode="numeric" maxlength="4" placeholder="${t}">`;
  const two=field("p1","รหัสใหม่ 4 หลัก")+field("p2","พิมพ์รหัสใหม่อีกครั้ง");
  lock.innerHTML=`<div><h2>🔒 ${esc(label(me))}</h2>`+
   (mode==="wait"?"<p>⏳ กำลังตรวจสอบ</p>":
    (mode==="new"?"<p>ตั้งรหัสของคุณ</p>"+two:mode==="enter"?"<p>ใส่รหัสของคุณ</p>"+field("p0","รหัส 4 หลัก"):"<p>เปลี่ยนรหัส</p>"+field("p0","รหัสเดิม")+two)+
    `<p id="perr" style="color:#c1121f"></p><button class="main" data-l="go">ตกลง</button>`+
    (mode==="enter"?`<button data-l="forgot">ลืมรหัส / มีคนตั้งแทน</button>`:"")+
    (mode==="change"&&!pin?.must?`<button data-l="close">ยกเลิก</button>`:""))+
   `<button data-l="notme">ไม่ใช่ฉัน</button></div>`;
  if(!lock.isConnected)document.body.appendChild(lock);
}
const close=()=>{mode="";lock.remove()};
const say=t=>lock.querySelector("#perr").textContent=t;

function check(){
  if(!authReady||!D)return;
  if(role||!me){close();return}
  if(subId!==me){
    sub?.();subId=me;pin=undefined;failed=false;
    sub=db.doc("pins/"+me).onSnapshot(s=>{
      if(!s.exists&&s.metadata.fromCache)return;
      pin=s.exists?s.data():null;check();
    },e=>{failed=e.code==="permission-denied";check()});
  }
  if(failed){close();return} // ยังไม่ได้ Publish กฎใหม่: ไม่ล็อก
  const want=pin===undefined?"wait":!pin?"new":ok[me]!==pin.hash?"enter":pin.must?"change":"";
  if(!want){
    if(mode!=="change")close();
    if(seen!==me){seen=me;db.collection("visits").add({sid:me,at:stamp()}).catch(()=>{})}
  }else if(mode!==want)draw(want);
}

lock.onclick=async e=>{
  const a=e.target.dataset.l;if(!a)return;
  const id=me,v=k=>lock.querySelector("#"+k)?.value||"";
  if(a==="close")return close();
  if(a==="notme"){me="";store.set("me","");close();render();return}
  try{
    if(a==="forgot"){await db.doc("pinreq/"+id).set({at:stamp()});return say("ส่งคำขอถึงผู้จัดการแล้ว รอรับรหัสใหม่")}
    if(mode!=="new"&&await hash(id,v("p0"))!==pin.hash)return say("รหัสไม่ถูกต้อง");
    if(mode==="enter"){ok[id]=pin.hash;keep();mode="";return check()}
    if(!/^\d{4}$/.test(v("p1")))return say("ใช้ตัวเลข 4 หลัก");
    if(v("p1")!==v("p2"))return say("รหัสใหม่สองช่องไม่ตรงกัน");
    const h=await hash(id,v("p1"));
    if(h===pin?.hash)return say("ต้องไม่ซ้ำรหัสเดิม");
    ok[id]=h;keep();
    await db.doc("pins/"+id).set({hash:h,must:false});
    close();check();
  }catch{say("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง")}
};

async function openPanel(){
  panel.innerHTML="<div>⏳ กำลังโหลด</div>";document.body.appendChild(panel);
  let log="";
  try{
    const q=await db.collection("visits").orderBy("at","desc").limit(50).get();
    log=q.docs.map(d=>{const x=d.data();return`<div>${esc(label(x.sid))} <small>${x.at?x.at.toDate().toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"}):""}</small></div>`}).join("")||"ยังไม่มี";
  }catch{log="โหลดไม่ได้ ตรวจว่า Publish กฎใหม่แล้ว"}
  panel.innerHTML=`<div><button data-b="x">✖ ปิด</button><h3>🙋 คำขอรหัสใหม่</h3>${reqs.map(id=>`<div>${esc(label(id))} <button data-b="reset" data-id="${esc(id)}">🎲 สุ่มรหัส</button></div>`).join("")||"ไม่มี"}
  <h3>👀 ดูมุมของเพื่อน</h3><input id="as" placeholder="🔍 พิมพ์ชื่อ ชื่อเล่น หรือเลขที่" autocomplete="off"><div id="hits"></div>
  <h3>🕒 ประวัติเข้าชมล่าสุด</h3>${log}</div>`;
}
panel.oninput=e=>{
  if(e.target.id!=="as")return;
  const v=e.target.value.trim().toLowerCase();
  const found=v?(D.students||[]).filter(x=>/^\d+$/.test(v)?String(x.n)===v:(x.name+" "+(window.nickOf?.(x.id)||"")).toLowerCase().includes(v)).slice(0,8):[];
  panel.querySelector("#hits").innerHTML=found.map(x=>`<button data-b="see" data-id="${esc(x.id)}">${esc(label(x.id))}${window.nickOf?.(x.id)?" ("+esc(window.nickOf(x.id))+")":""}</button>`).join("")||(v?"ไม่พบชื่อ":"");
};
panel.onclick=async e=>{
  const a=e.target.dataset.b,id=e.target.dataset.id;
  if(a==="x")panel.remove();
  if(a==="see"){me=id;panel.remove();render();return}
  if(a!=="reset")return;
  const p=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);
  try{
    await db.doc("pins/"+id).set({hash:await hash(id,p),must:true});
    await db.doc("pinreq/"+id).delete();
    e.target.parentNode.innerHTML=`${esc(label(id))}: รหัสชั่วคราว <b style="font-size:1.6rem">${p}</b><br><small>จดแล้วส่งให้เจ้าของชื่อ</small>`;
  }catch{alert("รีเซ็ตไม่สำเร็จ")}
};

function buttons(){
  const app=document.getElementById("app");
  app.querySelector(":scope>.note-lock")?.remove();
  const html=(boss()?`<button class="wide" data-k="boss">🔐 รหัสและประวัติเข้าชม${reqs.length?" 🔴 "+reqs.length:""}</button>`:"")+
    (!role&&me&&pin?`<button class="wide" data-k="change">🔑 เปลี่ยนรหัส</button>`:"");
  if(!html)return;
  const box=el("div","box note-lock",html);
  box.onclick=e=>{const k=e.target.dataset.k;if(k==="boss")openPanel();if(k==="change")draw("change")};
  app.appendChild(box);
}
window.onAppRender(()=>{
  check();
  if(document.querySelector('#nav [data-tab="home"]')?.classList.contains("on"))buttons();
});
auth.onAuthStateChanged(()=>{
  authReady=true;stopReq?.();stopReq=null;reqs=[];
  if(auth.currentUser?.email===MANAGER)stopReq=db.collection("pinreq").onSnapshot(q=>{reqs=q.docs.map(d=>d.id);render()},()=>{});
  setTimeout(()=>{render()},0);
});
})();
