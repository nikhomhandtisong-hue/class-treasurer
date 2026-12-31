(()=>{
const col=firebase.firestore().collection("reports");
const DEF=["ฉันจ่ายแล้วนะ","ยอดของฉันผิด","โอนแล้วยังไม่ขึ้น","ปัญหาอื่น ๆ"];
const ST={new:["📨 ส่งเรื่องแล้ว","#e8e8ef"],ack:["🟡 รับเรื่องแล้ว","#ffe78a"],done:["🟢 เสร็จสิ้น","#bff0ce"]};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let all=[],mine=[],who="",unsub=null,stop=null,sheet=null,mute=get("mute",false),ac=null,seen=-1,last="";
document.head.insertAdjacentHTML("beforeend",`<style>
#fab{display:none!important}
#rfab{position:fixed;right:12px;bottom:14px;z-index:45;background:#e5383b;color:#fff;border:2px solid #fff;border-radius:99px;box-shadow:0 4px 14px #0008;padding:12px 18px}
#rfab i{position:absolute;top:-10px;right:-4px;min-width:26px;height:26px;border-radius:99px;background:#ffd54a;color:#222;font-style:normal;font-weight:800;animation:beat 1.2s infinite}
@keyframes beat{50%{transform:scale(1.25)}}
button{transition:transform .18s cubic-bezier(.3,2,.6,1),filter .2s}button:active{transform:scale(.9)!important;filter:brightness(1.15)}
.note{animation:pop .5s,float 3.5s ease-in-out .5s infinite}@keyframes float{50%{transform:translateY(-5px)}}
.big .av{animation:float 3s ease-in-out infinite}
.sheet{position:fixed;inset:0;z-index:58;background:#000a;display:flex;align-items:flex-end;justify-content:center;animation:fade .3s}
.sheet>div{width:100%;max-width:520px;max-height:85vh;overflow:auto;margin:0;border-radius:26px 26px 0 0!important;animation:up .45s cubic-bezier(.2,1.2,.4,1)}
@keyframes up{from{transform:translateY(100%)}}@keyframes fade{from{opacity:0}}
.ghost.shake{animation:shake .45s}.ghost.bad input{border:3px solid #e5383b!important;background:#ffe3e5!important}
@keyframes shake{20%,60%{transform:translateX(-12px)}40%,80%{transform:translateX(12px)}}
.chip{display:inline-block;border-radius:99px;padding:2px 10px;font-size:.85rem;font-weight:700;color:#222}
</style>`);
window.sfx=(kind="tap")=>{
  if(mute)return;
  try{
    ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
    ({tap:[660],open:[440,660,880],ok:[523,659,784,1047],error:[220,160],ping:[988,1319]})[kind].forEach((f,i)=>{
      const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.08;
      o.type=kind==="error"?"square":"sine";o.frequency.value=f;
      g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);
      o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.15);
    });
  }catch{}
};
document.addEventListener("click",e=>{if(e.target.closest("button,summary"))sfx()},true);
const topics=()=>D?.topics?.length?D.topics:DEF;
const chip=r=>{const[t,c]=ST[r.status]||ST.new;return`<span class="chip" style="background:${c}">${t}</span>`};
const myList=()=>mine.filter(r=>!r.hidden).sort((a,b)=>b.at-a.at);
const item=(r,admin)=>`<div class="tx">${chip(r)} <b>${esc(r.topic||"")}</b><br>${admin?"👤 "+esc(r.from)+": ":""}${esc(r.text||"")}<br><small>${new Date(r.at).toLocaleString("th-TH")}</small>
${admin&&r.status!=="done"?`<br>${r.status!=="ack"?`<button data-r="ack" data-id="${esc(r.id)}">🟡 รับเรื่อง</button>`:""}<button data-r="done" data-id="${esc(r.id)}">🟢 เสร็จสิ้น</button>`:""}
${r.status==="done"?`<br><button data-r="del" data-id="${esc(r.id)}">🗑️ ลบ</button>`:""}</div>`;
function paint(){
  if(!sheet||!D)return;
  const body=sheet.firstElementChild,head=`<div style="text-align:right"><button data-r="mute">${mute?"🔇":"🔊"}</button><button data-r="close">✖</button></div>`;
  if(role){
    const open=all.filter(r=>r.status!=="done"),done=all.filter(r=>r.status==="done");
    body.innerHTML=head+`<h3>📬 เรื่องที่เพื่อนแจ้ง (${open.length})</h3>${open.map(r=>item(r,1)).join("")||"<p>ไม่มีเรื่องค้าง 🎉</p>"}<details><summary>📚 ประวัติที่เสร็จแล้ว (${done.length})</summary>${done.map(r=>item(r,1)).join("")}</details>${role==="m"?'<hr><button data-r="topics">⚙️ แก้หัวข้อปัญหา</button><button data-r="login">✏️ แก้ข้อความ “คุณคือใคร”</button>':""}`;
  }else{
    body.innerHTML=head+`<h3>🚨 แจ้งปัญหา</h3><input class="wide" id="rn" maxlength="40" placeholder="ชื่อของคุณ" value="${esc(D.students.find(s=>s.id===me)?.name||"")}">
    <select class="wide" id="rt">${topics().map(t=>`<option>${esc(t)}</option>`).join("")}</select>
    <textarea class="wide" id="rx" rows="3" maxlength="200" placeholder="รายละเอียดเพิ่มเติม"></textarea><button class="wide main" data-r="send">📨 ส่งเรื่อง</button>
    <h3>📚 ประวัติของฉัน</h3>${myList().map(r=>item(r)).join("")||"<p>ยังไม่เคยแจ้ง</p>"}`;
  }
}
function show(){
  sheet?.remove();sheet=document.createElement("div");sheet.className="sheet";sheet.innerHTML='<div class="box"></div>';
  sheet.onclick=e=>{if(e.target===sheet)close()};
  document.body.appendChild(sheet);paint();sfx("open");
}
const close=()=>{sheet?.remove();sheet=null};
function editor(title,value,done){
  sheet.firstElementChild.innerHTML=`<h3>${title}</h3><textarea class="wide" rows="7">${esc(value)}</textarea><button class="wide main">บันทึก</button>`;
  const box=sheet.firstElementChild;box.querySelector("button").onclick=()=>{if(!live)return alert("รอข้อมูลอัปเดตก่อน");done(box.querySelector("textarea").value.trim());save();sfx("ok");close()};
}
function badge(){
  const btn=document.getElementById("rfab");
  const n=role?all.filter(r=>r.status!=="done").length:myList().filter(r=>r.status&&r.status!=="new").length;
  btn.innerHTML=`${role?"📬 เรื่องแจ้ง":"🚨 แจ้ง"}${n?`<i>${n}</i>`:""}`;
  if(role&&seen>=0&&n>seen)sfx("ping");
  if(role)seen=n;
}
const changed=()=>{badge();const s=JSON.stringify(myList().map(r=>[r.id,r.status]));if(s!==last){last=s;render()}if(!document.activeElement?.matches("#rn,#rx,.sheet textarea"))paint()};
function watch(){
  if(!D||who===me)return;
  unsub?.();unsub=null;who=me;mine=[];last="[]";
  if(!me)return;
  let first=true;
  unsub=col.where("sid","==",me).onSnapshot(q=>{
    const old=Object.fromEntries(mine.map(r=>[r.id,r.status]));
    mine=q.docs.map(d=>({id:d.id,...d.data()}));
    if(!first&&mine.some(r=>old[r.id]&&old[r.id]!==r.status))sfx("ping");
    first=false;changed();
  },()=>{});
}
let t=0;
document.addEventListener("input",e=>{
  if(!e.target.dataset.o||!role)return;
  clearTimeout(t);t=setTimeout(()=>{const v=get("repopt",null);if(v&&live){D.repopt=v;save()}},1500);
});
const fab=document.createElement("button");fab.id="rfab";document.body.appendChild(fab);fab.onclick=show;
window.onAppRender(()=>{
  if(D.repopt&&!document.getElementById("shot"))put("repopt",D.repopt);
  watch();
  if(role&&!stop)stop=col.onSnapshot(q=>{all=q.docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>b.at-a.at);badge();paint()},()=>{stop=null;setTimeout(render,5000)});
  if(!role&&stop){stop();stop=null;all=[];seen=-1}
  const app=document.getElementById("app");
  app.querySelector('[data-x="done"]')?.closest("details")?.remove();
  const host=app.querySelector(":scope>.big"),list=myList();
  if(host&&!role&&list.length)host.insertAdjacentHTML("beforeend",`<div style="margin-top:8px">${list.slice(0,3).map(r=>`<div>${chip(r)} ${esc(r.topic||r.text)}</div>`).join("")}</div>`);
  badge();
});
document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-r]");if(!b)return;const a=b.dataset.r,id=b.dataset.id;
  if(a==="close")close();
  if(a==="mute"){mute=!mute;put("mute",mute);paint()}
  if(a==="send"){
    const from=document.getElementById("rn").value.trim(),topic=document.getElementById("rt").value,text=document.getElementById("rx").value.trim();
    if(!from){sfx("error");return alert("ใส่ชื่อก่อนนะ")}
    b.disabled=true;
    col.add({from,topic:topic.slice(0,60),text,sid:me||"",status:"new",at:Date.now()}).then(()=>{
      sfx("ok");close();
      const t=document.createElement("div");t.className="box sheet";t.style.cssText="align-items:center;font-size:1.6rem;color:#fff;pointer-events:none";t.textContent="✅ ส่งเรื่องแล้ว";document.body.appendChild(t);setTimeout(()=>t.remove(),1500);
    }).catch(()=>{b.disabled=false;sfx("error");alert("ส่งไม่สำเร็จ เช็ก Rules")});
  }
  if((a==="ack"||a==="done")&&role)col.doc(id).update({status:a}).then(()=>sfx("ok")).catch(()=>alert("บันทึกไม่สำเร็จ เช็ก Rules"));
  if(a==="del"&&await ask("ลบเรื่องนี้?")){
    if(role)col.doc(id).delete();
    else col.doc(id).update({hidden:true}).catch(()=>alert("ลบไม่ได้ เช็ก Rules"));
  }
  if(a==="topics"&&role==="m")editor("หัวข้อปัญหา (บรรทัดละหัวข้อ)",topics().join("\n"),v=>D.topics=v.split("\n").map(x=>x.trim()).filter(Boolean).slice(0,15));
  if(a==="login"&&role==="m")editor("ข้อความใต้ “คุณคือใคร?”",D.loginText||"พิมพ์ชื่อหรือเลขที่ของตัวเอง เช่น นาย นิคม หาดไธสง แล้วกดยืนยัน",v=>D.loginText=v.slice(0,300));
});
const gear=document.createElement("button");gear.textContent="⚙️";gear.setAttribute("aria-label","ตั้งค่า");
gear.style.cssText="position:absolute;top:8px;right:8px;z-index:32;width:58px;height:58px;border-radius:50%;font-size:1.6rem;background:#ffd54a;border:2px solid #fff;box-shadow:0 4px 12px #0008";
document.body.appendChild(gear);
const oldHelp=()=>[...document.body.children].find(x=>x.tagName==="BUTTON"&&x.textContent.includes("คู่มือ"));
function settings(adminOpen){
  sheet?.remove();sheet=document.createElement("div");sheet.className="sheet";
  const in_=!!(me||role);
  sheet.innerHTML=`<div class="box"><div style="text-align:right"><button data-g="x">✖</button></div><h3>⚙️ ตั้งค่า ${role==="m"?"· 👑 ผู้จัดการ":role?"· 🧝 ผู้ดูแล":""}</h3>
  <button class="wide" data-g="help">📖 คู่มือการใช้งาน</button><button class="wide" data-g="admin">🔑 เข้าระบบแอดมิน ${adminOpen?"▲":"▼"}</button>
  ${adminOpen?'<div class="slide" style="padding:0 18px"><button class="wide" data-g="m">👑 ผู้จัดการ</button><button class="wide" data-g="s">🧝 ผู้ดูแล</button></div>':""}
  <button class="wide" data-g="reload">🔄 รีเฟรชหน้าเว็บ</button>
  ${role==="m"?'<button class="wide" data-g="text">✏️ แก้หน้า “คุณคือใคร”</button><button class="wide" data-g="pws">🔐 เปลี่ยนรหัสผู้ดูแล</button><button class="wide" data-g="pwm">🔐 เปลี่ยนรหัสผู้จัดการ</button>':""}
  ${in_?'<button class="wide" data-g="out" style="color:#c62839">🚪 ออกจากระบบ</button>':""}</div>`;
  sheet.onclick=e=>{if(e.target===sheet)close()};
  document.body.appendChild(sheet);
}
gear.onclick=()=>{settings(false);sfx("open")};
function card(html){
  close();sheet=document.createElement("div");sheet.className="sheet";sheet.innerHTML='<div class="box">'+html+'</div>';
  document.body.appendChild(sheet);sfx("open");return sheet;
}
function confirmReload(){
  const s=card('<div style="text-align:center"><div style="font-size:4rem">🔄</div><h2>โหลดหน้าใหม่ไหม?</h2><p>ข้อความที่ยังพิมพ์ค้างอยู่จะหายไป</p><button class="wide main">โหลดใหม่เลย</button><button class="wide">อยู่หน้านี้ต่อ</button></div>');
  const[yes,no]=s.querySelectorAll("button");yes.onclick=()=>location.reload();no.onclick=close;
}
function editLogin(){
  const s=card('<h3>✏️ หน้า “คุณคือใคร”</h3><label>หัวข้อ<input class="wide" maxlength="50"></label><label>คำอธิบาย<textarea class="wide" rows="5" maxlength="300"></textarea></label><button class="wide main">บันทึก</button><button class="wide">ยกเลิก</button>');
  const t=s.querySelector("input"),d=s.querySelector("textarea"),[ok,no]=s.querySelectorAll("button");
  t.value=D.loginTitle||"คุณคือใคร?";d.value=D.loginText||"พิมพ์ชื่อหรือเลขที่ของตัวเอง เช่น นาย นิคม หาดไธสง แล้วกดยืนยัน";
  no.onclick=close;
  ok.onclick=()=>{if(!live)return alert("รอข้อมูลอัปเดตก่อน");D.loginTitle=t.value.trim();D.loginText=d.value.trim();save();sfx("ok");close()};
}
function changePassword(email,label){
  form("เปลี่ยนรหัส"+label,[["รหัสเดิมของ"+label,"password"],["รหัสใหม่ (6 ตัวขึ้นไป)","password"],["พิมพ์รหัสใหม่อีกครั้ง","password"]],async(old,a,b)=>{
    if(a!==b||a.length<6){sfx("error");return alert("รหัสใหม่ไม่ตรงกัน หรือสั้นกว่า 6 ตัว")}
    const app2=firebase.apps?.find(x=>x.name==="pw")||firebase.initializeApp(firebase.app().options,"pw"),auth2=app2.auth();
    try{
      await auth2.setPersistence(firebase.auth.Auth.Persistence.NONE);
      const u=await auth2.signInWithEmailAndPassword(email,old);await u.user.updatePassword(a);await auth2.signOut();
      sfx("ok");alert("เปลี่ยนรหัส"+label+"แล้ว ✅");
    }catch{sfx("error");alert("เปลี่ยนไม่สำเร็จ ตรวจรหัสเดิมและอินเทอร์เน็ต")}
  });
}
document.addEventListener("click",e=>{
  if(e.target.closest(".big .av"))return document.querySelector('.big [data-x="photo"]')?.click();
  if(e.target.closest(".big h2"))return document.querySelector('.big [data-x="nick"]')?.click();
  const b=e.target.closest("[data-g]");if(!b)return;const a=b.dataset.g;
  if(a==="admin")return settings(!b.textContent.includes("▲"));
  close();
  if(a==="help")oldHelp()?.click();
  if(a==="m"||a==="s")loginBox(a);
  if(a==="reload")confirmReload();
  if(a==="text"&&role==="m")editLogin();
  if(a==="pws"&&role==="m")changePassword("staff@class.app","ผู้ดูแล");
  if(a==="pwm"&&role==="m")changePassword("treasurer@class.app","ผู้จัดการ");
  if(a==="out"){if(role)auth.signOut();me="";store.set("me","");render();scrollTo(0,0)}
});
window.onAppRender(()=>{
  const h=oldHelp();if(h)h.style.display="none";
  const app=document.getElementById("app");
  app.querySelectorAll(':scope>.box').forEach(x=>{if(x.querySelector(':scope>[data-a="admin"],:scope>[data-a="logout"]'))x.style.display="none"});
  app.querySelectorAll('.big [data-x="photo"],.big [data-x="nick"]').forEach(x=>x.style.display="none");
  app.querySelector(".big h2")?.insertAdjacentHTML("beforeend",' <small style="opacity:.5">✏️</small>');
  app.querySelector(".big .av")?.insertAdjacentHTML("afterend",'<div style="font-size:.8rem;opacity:.6">📷 แตะรูปเพื่อเปลี่ยน</div>');
});
const u=new URLSearchParams(location.search).get("u");
if(u&&/^[\w-]{1,30}$/.test(u)){me=u;store.set("me",u);history.replaceState(null,"",location.pathname)}
let leaving=false;
document.addEventListener("click",e=>{
  const a=e.target.closest('a[href^="intent://"],a[href^="googlechromes://"]');if(!a)return;
  leaving=true;setTimeout(()=>leaving=false,2000);
  if(me)a.setAttribute("href",a.getAttribute("href").replace(/^([^?#]+)(\?[^#]*)?/,(m,base)=>base+"?u="+encodeURIComponent(me)));
},true);
document.head.insertAdjacentHTML("beforeend","<style>html,body{overscroll-behavior-y:contain}</style>");
const load=document.createElement("div");
load.style.cssText="position:fixed;inset:0;z-index:90;background:#100c26;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:24px";
load.innerHTML='<div style="font-size:5rem;animation:spin2 1.4s linear infinite">🕒</div><h2></h2><p></p><button style="display:none">ดูข้อมูลเก่าก่อน</button>';
document.head.insertAdjacentHTML("beforeend","<style>@keyframes spin2{to{transform:rotate(360deg)}}#net{display:none!important}</style>");
document.body.appendChild(load);
load.querySelector("button").onclick=()=>load.remove();
const born=Date.now(),tick=setInterval(()=>{
  if(live||!load.isConnected){load.remove();return clearInterval(tick)}
  const s=Math.round((Date.now()-born)/1000);
  load.querySelector("h2").textContent=s<4?"กำลังโหลดข้อมูล…":s<10?"ช้า… 🐢":"ช้ามากกก 😵";
  load.querySelector("p").textContent=s+" วินาที";
  if(s>=8&&D)load.querySelector("button").style.display="";
},300);
window.onAppRender(()=>{
  const bar=[...document.body.children].find(x=>x.tagName==="A"&&x.textContent.includes("Chrome"));
  const top=(bar?bar.offsetHeight:0)+8+"px";
  gear.style.top=top;const on=document.querySelector("#app .onl");if(on)on.style.top=top;
});
function popup(msg,{icon="💡",input=false,cancel=false}={}){
  return new Promise(res=>{
    const d=document.createElement("dialog");
    d.style.cssText="border:0;border-radius:24px;padding:20px;width:min(90vw,360px);background:var(--card,#fffdf5);color:#24322b;text-align:center;animation:pop .35s";
    d.innerHTML=`<div style="font-size:3.4rem">${icon}</div><p style="font-size:1.15rem;font-weight:700;white-space:pre-wrap"></p>${input?'<input class="wide" style="width:100%">':""}<button class="wide main" style="width:100%">ตกลง</button>${cancel?'<button class="wide" style="width:100%">ยกเลิก</button>':""}`;
    d.querySelector("p").textContent=msg;
    const[ok,no]=d.querySelectorAll("button"),inp=d.querySelector("input");
    const end=v=>{d.close();d.remove();res(v)};
    ok.onclick=()=>end(input?inp.value:true);if(no)no.onclick=()=>end(input?null:false);
    if(inp)inp.onkeydown=e=>{if(e.key==="Enter")ok.click()};
    d.oncancel=e=>{e.preventDefault();end(input?null:!cancel)};
    document.body.appendChild(d);d.showModal();sfx("open");
  });
}
window.alert=msg=>{popup(msg,{icon:/✅|แล้ว/.test(msg)&&!/ไม่/.test(msg)?"🎉":"💡"})};
window.ask=msg=>popup(msg,{icon:/ลบ|ล้าง/.test(msg)?"🗑️":"🤔",cancel:true});
window.askText=msg=>popup(msg,{icon:"✏️",input:true,cancel:true});
function loginBox(kind){
  const name=kind==="m"?"ผู้จัดการ":"ผู้ดูแล",s=card(`<div style="text-align:center"><div style="font-size:3.4rem">${kind==="m"?"👑":"🧝"}</div><h2>เข้าระบบ${name}</h2></div>
  <div class="ghost"><input type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัส" style="width:100%"></div><p style="color:#c62839;font-weight:700;text-align:center;min-height:1.6em"></p><button class="wide main">เข้าสู่ระบบ</button><button class="wide">ยกเลิก</button>`);
  const wrap=s.querySelector(".ghost"),inp=s.querySelector("input"),msg=s.querySelector("p"),[ok,no]=s.querySelectorAll("button");
  const fail=t=>{wrap.classList.remove("shake");void wrap.offsetWidth;wrap.classList.add("shake","bad");msg.textContent="⚠️ "+t;ok.disabled=false;inp.value="";inp.focus();sfx("error")};
  const go=()=>{
    if(!inp.value)return fail("ยังไม่ได้ใส่รหัส");
    ok.disabled=true;msg.textContent="⏳ กำลังตรวจรหัส…";
    auth.signInWithEmailAndPassword(kind==="m"?"treasurer@class.app":"staff@class.app",inp.value)
      .then(()=>{sfx("ok");close()})
      .catch(e=>fail(e.code==="auth/network-request-failed"?"เน็ตมีปัญหา ลองใหม่อีกครั้ง":e.code==="auth/too-many-requests"?"ลองผิดหลายครั้งเกินไป รอสักครู่":"รหัสไม่ถูก ใส่ใหม่อีกครั้ง"));
  };
  ok.onclick=go;no.onclick=close;
  inp.oninput=()=>{wrap.classList.remove("bad","shake");msg.textContent=""};
  inp.onkeydown=e=>{if(e.key==="Enter")go()};
  inp.focus();
}
addEventListener("click",e=>{
  const input=document.getElementById("name");
  if(!e.target.closest('[data-a="see"]')||me||role||!input)return;
  e.stopImmediatePropagation();
  input.closest(".box").scrollIntoView({behavior:"smooth",block:"center"});
  input.focus({preventScroll:true});
  const wrap=input.parentElement,hint=wrap.nextElementSibling;
  wrap.classList.remove("shake");void wrap.offsetWidth;wrap.classList.add("shake");
  if(hint)hint.innerHTML='<p style="color:#6d35d4;font-weight:700;text-align:center">👆 พิมพ์ชื่อของคุณก่อน แล้วจะดูรายละเอียดได้</p>';
  sfx("open");
},true);
let tools=false;
document.head.insertAdjacentHTML("beforeend",`<style>
.mg{display:block;width:100%;margin:8px 0!important;padding:13px;font-size:1.15rem;color:#fff;border:0;background:#6d35d4;box-shadow:0 5px 0 #4a2196}
.mg.open{background:#177a4b;box-shadow:0 5px 0 #0e5232}.mg b{display:inline-block}.mg.open b{animation:spin2 3s linear infinite}
.mgbox{border:3px solid #177a4b!important}.mgbox h4{margin:10px 0 4px}
</style>`);
window.onAppRender(()=>{
  const app=document.getElementById("app");
  if(!tools)app.querySelectorAll('[data-a="rename"],[data-a="delstu"]').forEach(x=>x.style.display="none");
  const sel=document.getElementById("proj"),p=D&&current();if(!sel||!p||!role)return;
  const boxOf=s=>app.querySelector(s)?.closest(".box");
  const own=boxOf('[data-x="members"],[data-x="delproj"]'),gen=boxOf('[data-a="newp"]'),note=boxOf('[data-x="card"]'),pin=app.querySelector('[data-a="pin"]');
  if(!own&&!gen&&!pin)return;
  const panel=document.createElement("div");panel.className="box mgbox slide";panel.hidden=!tools;
  panel.innerHTML='<h4 class="t1"></h4><div class="a"></div><h4 class="t2">🌐 ของทั้งเว็บ</h4><div class="b"></div>';
  panel.querySelector(".t1").textContent="📁 เฉพาะโปรเจกต์ “"+p.name+"”";
  const a=panel.querySelector(".a"),b=panel.querySelector(".b");
  if(pin)a.appendChild(pin);
  own?.querySelectorAll("button").forEach(x=>a.appendChild(x));
  gen?.querySelectorAll("button").forEach(x=>(["newf","editf","arch","addstu"].includes(x.dataset.a)?a:b).appendChild(x));
  note?.querySelectorAll("button").forEach(x=>b.appendChild(x));
  [own,gen,note].forEach(x=>x?.remove());
  if(!b.children.length)panel.querySelector(".t2").remove();
  const btn=document.createElement("button");btn.className="mg"+(tools?" open":"");
  btn.innerHTML="<b>⚙️</b> จัดการ · "+(tools?"เปิดอยู่ ▲":"ปิดอยู่ ▼");
  btn.onclick=()=>{tools=!tools;sfx("open");render()};
  sel.after(btn,panel);
});
render();
})();
