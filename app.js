firebase.initializeApp({apiKey:"AIzaSyCTez_LUKb6QXbx9Rxj1Zh33vt_jRWqoqk",authDomain:"class-treasurer.firebaseapp.com",projectId:"class-treasurer",appId:"1:1095080725532:web:bc946487fce312789623d9"});
const auth=firebase.auth(),ref=firebase.firestore().doc("class/data");
const MANAGER="treasurer@class.app",STAFF="staff@class.app";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const val=x=>(x?.c||0)+(x?.t||0);
let D=null,role="",me=localStorage.getItem("me")||"",pid="",open=new Set(),ping="…";

const projects=()=>D.projects.filter(p=>p.funds&&p.kind!=="pool");
const due=(p,s)=>p.funds.reduce((a,f)=>{const x=p.pay[s.id]?.[f.id];return a+(x?.x?0:Math.max(0,f.amt-val(x)))},0);
function money(){
  let c=0,t=0;
  const add=(way,v)=>way==="t"?t+=v:c+=v;
  projects().forEach(p=>p.funds.forEach(f=>Object.values(p.pay).forEach(m=>{c+=m[f.id]?.c||0;t+=m[f.id]?.t||0})));
  D.ledger.forEach(l=>add(l.way,l.type==="out"?-l.amt:+l.amt));
  (D.pools||[]).forEach(l=>add(l.way,l.type==="in"?+l.amt:-l.amt));
  return{c,t};
}
function funds(p,s){
  return p.funds.map(f=>{
    const x=p.pay[s.id]?.[f.id],v=val(x);
    const [cls,txt]=x?.x?["skip","🚫 ไม่ต้องจ่าย"]:v>=f.amt?(x?.t?["bank","📲 ครบ "+v]:["ok","💵 ครบ "+v]):v?["part","⏳ "+v+"/"+f.amt]:["no","❌ ค้าง "+f.amt];
    return`<button class="${cls}" ${role?`data-a="tap" data-p="${esc(p.id)}" data-s="${esc(s.id)}" data-f="${esc(f.id)}"`:""}>${esc(f.name)}<br>${txt}</button>`+(role?`<button data-a="type" data-p="${esc(p.id)}" data-s="${esc(s.id)}" data-f="${esc(f.id)}">✏️</button>`:"");
  }).join("");
}
function login(){
  $("#app").innerHTML=`<div class="box"><h2>🎅 คุณคือใคร?</h2>
  <input class="wide" id="name" placeholder="พิมพ์ชื่อหรือเลขที่ เช่น นิคม"><div id="found"></div></div>
  <div class="box"><button class="wide" data-a="admin">🔑 ผู้ดูแล / ผู้จัดการ เข้าระบบ</button></div>`;
}
function render(){
  if(!D)return;
  const s=D.students.find(o=>o.id===me);
  if(!s&&!role)return login();
  const list=projects(),active=list.filter(p=>!p.archived),p=list.find(o=>o.id===pid)||active[0]||list[0],m=money();
  const total=s?active.reduce((a,o)=>a+due(o,s),0):0;
  const box=(key,title,body)=>`<details class="box" data-k="${key}" ${open.has(key)?"open":""}><summary>${title}</summary>${body}</details>`;
  let h=`<div class="box">${role?(role==="m"?"👑 ผู้จัดการ":"🧝 ผู้ดูแล"):"🙂 ผู้ชม"} · 📶 <span id="ping">${ping}</span>
  <button data-a="switch">เปลี่ยนคน</button>${role?'<button data-a="logout">ออกจากระบบ</button>':""}</div>`;
  if(s){
    h+=`<div class="box hero">${esc(s.name)}<b>${total?"ค้าง "+total+" บาท":"🎉 จ่ายครบแล้ว"}</b></div>`;
    h+=active.map(o=>`<div class="box"><b>🎁 ${esc(o.name)}</b><div>${funds(o,s)}</div></div>`).join("");
  }
  h+=box("qr","📸 QR พร้อมเพย์",(p?.qr?`<img src="${esc(p.qr)}" alt="QR"><a href="${esc(p.qr)}" download="qr.png">💾 บันทึกรูป</a>`:"ยังไม่มีรูป")+(role==="m"?'<input type="file" id="qr" accept="image/*">':""));
  h+=box("money","💰 เงินทั้งห้อง",`<h2>${m.c+m.t} บาท</h2>💵 สด ${m.c} · 📲 โอน ${m.t}`);
  if(p)h+=box("all","👥 ดูของทุกคน / โปรเจกต์อื่น",`<select id="proj">${list.map(o=>`<option value="${esc(o.id)}" ${o===p?"selected":""}>${o.archived?"📦 ":""}${esc(o.name)}</option>`).join("")}</select>
  ${D.students.slice().sort((a,b)=>a.n-b.n).map(o=>`<details data-k="${esc(o.id)}" ${open.has(o.id)?"open":""}><summary>${o.n}. ${esc(o.name)} ${due(p,o)?"🔴 "+due(p,o):"🟢"}</summary>${funds(p,o)}${role==="m"?`<button data-a="rename" data-s="${esc(o.id)}">แก้ชื่อ</button><button data-a="delstu" data-s="${esc(o.id)}">ลบ</button>`:""}</details>`).join("")}`);
  h+=box("led","🧾 รายรับ-รายจ่าย",D.ledger.map(l=>`<div>${esc(l.date)} ${esc(l.note)} <b>${l.type==="out"?"−":"+"}${+l.amt}</b>${role?`<button data-a="delled" data-s="${esc(l.id)}">ลบ</button>`:""}</div>`).join("")+(role?'<button data-a="out">➖ จ่ายออก/ทอน</button><button data-a="in">➕ เอาเข้า</button>':""));
  if(role==="m")h+=box("mg","⚙️ จัดการ",'<button data-a="newp">โปรเจกต์ใหม่</button><button data-a="newf">เพิ่มกอง</button><button data-a="editf">แก้ยอดกอง</button><button data-a="arch">เก็บ/นำออกจากคลัง</button><button data-a="addstu">เพิ่มชื่อ</button><button data-a="backup">สำรองข้อมูล</button>');
  $("#app").innerHTML=h;
}
function save(){ref.set({json:JSON.stringify(D)}).catch(e=>alert("บันทึกไม่สำเร็จ: "+e.message));render()}
const ask=(t,v="")=>prompt(t,v)?.trim();
const num=(t,v="")=>{const a=ask(t,v);return a&&+a>=0?+a:null};

document.addEventListener("click",e=>{
  const b=e.target.closest("[data-a]");if(!b)return;
  const{a,p:pi,s:si,f:fi}=b.dataset;
  if(a==="pick"){me=si;localStorage.setItem("me",me);confetti();return render()}
  if(a==="switch"){me="";localStorage.removeItem("me");return role?render():login()}
  if(a==="logout")return auth.signOut();
  if(a==="admin"){const m=confirm("กด ตกลง = ผู้จัดการ\nกด ยกเลิก = ผู้ดูแล");const pw=ask("ใส่รหัส");if(pw)auth.signInWithEmailAndPassword(m?MANAGER:STAFF,pw).catch(()=>alert("รหัสไม่ถูก"));return}
  if(!role)return;
  const list=projects(),p=list.find(o=>o.id===(pi||pid))||list.find(o=>!o.archived)||list[0];
  if(a==="tap"||a==="type"){
    const f=p.funds.find(o=>o.id===fi),m=p.pay[si]??={},r=m[fi]||{},v=val(r);
    if(a==="type"){
      const n=num("จ่ายแล้วรวมกี่บาท",v);if(n===null)return;
      const bank=confirm("ตกลง = โอน / ยกเลิก = สด");m[fi]={c:bank?0:n,t:bank?n:0};
    }else if(r.x)m[fi]={c:0,t:0};
    else if(v<f.amt)m[fi]={c:(r.c||0)+f.amt-v,t:r.t||0};
    else if(r.c&&!r.t)m[fi]={c:0,t:v};
    else if(!r.c)m[fi]={c:0,t:0,x:true};
    else{if(!confirm("ล้างยอดผสมช่องนี้?"))return;m[fi]={c:0,t:0}}
    return save();
  }
  if(a==="out"||a==="in"){
    const note=ask("เหตุผล");if(!note)return;const amt=num("กี่บาท");if(!amt)return;
    D.ledger.push({id:uid(),pid:p?.id||"",type:a,way:confirm("ตกลง = บัญชีโอน / ยกเลิก = สด")?"t":"c",note,amt,date:new Date().toLocaleDateString("th-TH")});return save();
  }
  if(a==="delled"){if(confirm("ลบรายการนี้?")){D.ledger=D.ledger.filter(l=>l.id!==si);save()}return}
  if(role!=="m")return;
  if(a==="newp"){const n=ask("ชื่อโปรเจกต์");if(!n)return;pid=uid();D.projects.push({id:pid,name:n,funds:[],pay:{}})}
  else if(a==="newf"){const n=ask("ชื่อกองใน "+p.name);if(!n)return;const amt=num("คนละกี่บาท");if(amt===null)return;p.funds.push({id:uid(),name:n,amt})}
  else if(a==="editf"){const i=num("กองลำดับที่?\n"+p.funds.map((f,i)=>i+1+". "+f.name).join("\n"));const f=p.funds[i-1];if(!f)return;const amt=num("ยอดใหม่",f.amt);if(amt===null)return;f.amt=amt}
  else if(a==="arch")p.archived=!p.archived;
  else if(a==="addstu"){const n=num("เลขที่");if(n===null)return;const name=ask("ชื่อ-นามสกุล");if(!name)return;D.students.push({id:uid(),n,name})}
  else if(a==="rename"){const s=D.students.find(o=>o.id===si),name=ask("ชื่อใหม่",s.name);if(!name)return;s.name=name}
  else if(a==="delstu"){if(!confirm("ลบคนนี้?"))return;D.students=D.students.filter(o=>o.id!==si)}
  else if(a==="backup"){const l=document.createElement("a");l.href=URL.createObjectURL(new Blob([JSON.stringify(D)]));l.download="backup.json";l.click();return}
  save();
});
document.addEventListener("input",e=>{
  if(e.target.id!=="name")return;
  const q=e.target.value.trim();
  const hit=q?D.students.filter(s=>/^\d+$/.test(q)?s.n===+q:s.name.includes(q)).slice(0,5):[];
  $("#found").innerHTML=hit.map(s=>`<button class="wide main" data-a="pick" data-s="${esc(s.id)}">ใช่ฉันเอง: ${s.n}. ${esc(s.name)}</button>`).join("")||(q?"ไม่พบชื่อ":"");
});
document.addEventListener("toggle",e=>{const k=e.target.dataset.k;if(k)e.target.open?open.add(k):open.delete(k)},true);
document.addEventListener("change",async e=>{
  if(e.target.id==="proj"){pid=e.target.value;return render()}
  if(e.target.id!=="qr"||role!=="m"||!e.target.files[0])return;
  const i=await createImageBitmap(e.target.files[0]),z=Math.min(1,600/Math.max(i.width,i.height)),c=document.createElement("canvas");
  c.width=i.width*z;c.height=i.height*z;c.getContext("2d").drawImage(i,0,0,c.width,c.height);
  const p=projects().find(o=>o.id===pid)||projects().find(o=>!o.archived);
  p.qr=c.toDataURL("image/jpeg",.9);save();
});
function confetti(){for(let i=0;i<25;i++)flake("🎉🎊⭐"[i%4]||"🎁",2,true)}
function flake(ch,sec,once){
  const x=document.createElement("span");x.className="snow";x.textContent=ch;
  x.style.left=Math.random()*95+"vw";x.style.animationDuration=sec+Math.random()*3+"s";
  if(once){x.style.animationIterationCount=1;setTimeout(()=>x.remove(),6000)}else x.style.animationDelay=Math.random()*8+"s";
  document.body.appendChild(x);
}
for(let i=0;i<18;i++)flake("❄",7);
ref.onSnapshot(s=>{
  if(!s.exists)return;
  D=JSON.parse(s.data().json);
  if(!$("#name"))render();
},()=>$("#app").textContent="โหลดไม่สำเร็จ ลองรีเฟรช");
auth.onAuthStateChanged(u=>{role=u?.email===MANAGER?"m":u?.email===STAFF?"s":"";render()});
setInterval(async()=>{const t=performance.now();try{await ref.get({source:"server"});ping=Math.round(performance.now()-t)+" ms"}catch{ping="ออฟไลน์"}const el=$("#ping");if(el)el.textContent=ping},30000);
