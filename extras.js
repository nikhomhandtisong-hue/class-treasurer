(()=>{
const fs=firebase.firestore(),profiles=fs.collection("profiles"),reports=fs.collection("reports"),online=fs.collection("online");
const PETS="🐱 🐶 🐰 🐻 🐼 🦊 🐯 🐨 🐸 🐵 🐧 🐥 🦄 🐹 🐮 🐷".split(" ");
const COLORS=["#ffd6e7","#d6ecff","#dcf8d6","#fff0c2","#eadcff","#ffdfcc"];
const THEMES={newyear:["🎆 ปีใหม่","#4527a0","#ad1457"],love:["💘 วาเลนไทน์","#ad1457","#ff6f91"],song:["💦 สงกรานต์","#0277bd","#00a896"],money:["💰 ทวงเงิน","#e65100","#c62828"],news:["📣 ประกาศ","#1e3a8a","#2563eb"]};
let prof={},here=[],showOn=false,reps=[],stop=null,purged=false;
window.nickOf=id=>prof[id]?.nick;

document.head.insertAdjacentHTML("beforeend",`<style>
header,.snow{display:none!important}
#shot{z-index:48!important}
body{background:radial-gradient(circle at top,#33256b,#100c26 60%) fixed!important}
main{max-width:640px;padding:12px 12px 90px}
.box{border:0!important;border-radius:22px;box-shadow:0 8px 22px #0005;padding:14px}
button{border-radius:14px;font-weight:700;min-height:42px}button:active{transform:scale(.95)}
.pc{border-radius:20px;box-shadow:0 6px 16px #0004}
.note{border-radius:24px;padding:18px;margin:10px 0;color:#fff;text-align:center;font-size:1.3rem;font-weight:700;white-space:pre-wrap;box-shadow:0 0 26px #fff3;animation:pop .5s}
@keyframes pop{from{transform:scale(.85);opacity:0}}
.gold{border-radius:26px;padding:18px;margin:12px 0;color:#fff;border:3px solid #ffd54a;background:linear-gradient(135deg,#1d1250,#5b1d8f);box-shadow:0 0 28px #ffd54a77}
.gold .num{font-size:3.4rem;font-weight:900;color:#ffd54a;text-shadow:0 0 18px #ffd54aaa;line-height:1.25}
.gold .pct{display:inline-block;background:#ffd54a;color:#2b1a00;border-radius:99px;padding:3px 14px;font-weight:800}
.track{height:18px;background:#fff3;border-radius:99px;overflow:hidden;margin:8px 0}.track i{display:block;height:100%;background:linear-gradient(90deg,#ffd54a,#2ee59d);animation:grow 1s}
@keyframes grow{from{width:0}}
.duo{display:flex;gap:8px}.duo div{flex:1;background:#ffffff1f;border-radius:14px;padding:8px;text-align:center}
.av{width:44px;height:44px;border-radius:50%;object-fit:cover;display:inline-flex;align-items:center;justify-content:center;font-size:1.6rem;vertical-align:middle;margin:0 8px 4px 0;flex:none}
img.av{margin:0 8px 4px 0;max-width:44px}
.big .av{width:96px;height:96px;font-size:3.4rem;max-width:96px;margin:0 auto;display:flex}
.live{color:#fff;text-align:center;font-weight:700}
</style>`);

const hash=s=>[...String(s)].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);
function avatar(id){
  const v=prof[id]?.img||PETS[hash(id)%PETS.length];
  return v.startsWith("data:image/")?`<img class="av" src="${esc(v)}" alt="">`:`<span class="av" style="background:${COLORS[hash(id)%6]}">${esc(v)}</span>`;
}
const oldCard=card;
card=(p,s)=>oldCard(p,s).replace("<b>",()=>avatar(s.id)+"<b>");

pinned=function(){
  const p=D.projects.find(o=>o.id===D.pinnedId);if(!p)return"";
  const m=sum(p);let need=0,left=0;
  if(!isPool(p))roster(p).forEach(s=>{p.funds.forEach(f=>{if(!p.pay[s.id]?.[f.id]?.x)need+=f.amt});left+=due(p,s)});
  const pc=need?Math.floor((need-left)*100/need):0;
  return`<div class="gold">📌 <b>${esc(p.name)}</b> ${need?`<span class="pct">${pc}% ${pc===100?"ครบแล้ว 🎉":pc>=70?"ใกล้ครบแล้ว 💪":"ช่วยกันนะ ✨"}</span>`:""}
  <div class="num">${fm(m.all)} <small style="font-size:1.4rem">บาท</small></div>
  ${need?`<div class="track"><i style="width:${pc}%"></i></div><p style="text-align:right;margin:0 0 8px">เป้า ${fm(need)} · ขาด ${fm(left)} บาท</p>`:""}
  <div class="duo"><div>💵 เงินสด<br><b>${fm(m.c)}</b></div><div>📲 ในบัญชี<br><b>${fm(m.t)}</b></div></div>
  <button class="wide" data-a="see" data-s="${esc(p.id)}">ดูรายละเอียด 👀</button></div>`;
};

function paint(){
  const app=document.getElementById("app");if(!D)return;
  let top=`<button class="wide" data-x="online">🟢 ออนไลน์ตอนนี้ ${here.length||1} คน ${showOn?"▲":"▼"}</button>`;
  if(showOn)top+=`<div class="box">${here.map(u=>{
    const s=D.students.find(o=>o.id===u.sid),name=s?(prof[s.id]?.nick||s.name):"ยังไม่ได้เลือกชื่อ";
    return`<div class="tx">${s?avatar(s.id):"👤 "}<b>${esc(name)}</b> <small>${u.role==="m"?"👑 ผู้จัดการ":u.role==="s"?"🧝 ผู้ดูแล":"🙂 ผู้ชม"}${u.cid===cid?" (คุณ)":""}</small></div>`}).join("")||"กำลังเชื่อมต่อ…"}</div>`;
  const n=D.card;
  if(n?.text){const t=THEMES[n.theme]||THEMES.news;top+=`<div class="note" style="background:linear-gradient(135deg,${t[1]},${t[2]})"><small>${esc(n.title||t[0])}</small><br>${esc(n.text)}</div>`}
  if(role&&reps.length)top+=`<details class="box" open><summary>🔴 แจ้งปัญหา ${reps.length} เรื่อง</summary>${reps.map(r=>`<div class="tx"><b>${esc(r.from)}</b>: ${esc(r.text)} <button data-x="done" data-id="${esc(r.id)}">✅ แก้แล้ว</button></div>`).join("")}</details>`;
  const s=D.students.find(o=>o.id===me);
  if(s){
    let owe=0;const items=[];
    D.projects.filter(p=>!isPool(p)&&!p.archived&&inRoster(p,s)).forEach(p=>p.funds.forEach(f=>{
      const x=p.pay[s.id]?.[f.id],v=val(x),d=x?.x?0:Math.max(0,f.amt-v);owe+=d;
      const [bg,t]=x?.x?["#eee","➖ ยกเว้น"]:d?[v?"#fff0c2":"#ffe0e3",(v?"🟡 จ่ายแล้ว "+fm(v)+" · ":"🔴 ")+"ค้าง "+fm(d)]:["#dcf5e3","✅ ครบ"];
      items.push(`<div style="display:flex;justify-content:space-between;gap:8px;background:${bg};border-radius:12px;padding:8px 10px;margin:5px 0;text-align:left"><span>${esc(f.name)}<br><small>${esc(p.name)}</small></span><b style="text-align:right">${t}</b></div>`);
    }));
    const dot=`<span style="position:absolute;right:-18px;top:-4px;background:${owe?"#e5383b":"#1f9d62"};color:#fff;border:3px solid #fff;border-radius:99px;padding:0 9px;font-weight:800">${owe?fm(owe):"✓"}</span>`;
    top+=`<div class="box big" style="text-align:center;border:4px solid ${owe?"#e5383b":"#1f9d62"}!important">
    <div style="position:relative;width:96px;margin:auto">${avatar(s.id)}${dot}</div>
    <h2 style="margin:4px">${esc(prof[s.id]?.nick||s.name)}</h2><small>${s.n}. ${esc(s.name)}</small>
    <div style="font-size:1.6rem;font-weight:800;color:${owe?"#c62839":"#177a4b"}">${owe?"ยังค้าง "+fm(owe)+" บาท":"🥳 จ่ายครบแล้ว"}</div>
    ${items.join("")}
    <button data-x="photo">📷 ใส่รูป</button><button data-x="pet">🎲 สุ่มตัวการ์ตูน</button><button data-x="nick">✏️ ชื่อเล่น</button></div>`;
    app.querySelector(".hero")?.remove();
  }
  app.insertAdjacentHTML("afterbegin",top);
  if(role==="m")app.insertAdjacentHTML("beforeend",'<div class="box"><button class="wide main" data-x="card">📣 เขียนการ์ดประกาศ</button></div>');
}

function setProfile(data){
  profiles.doc(me).set(data,{merge:true}).catch(()=>alert("บันทึกไม่สำเร็จ เช็ก Rules"));
}
const file=document.createElement("input");file.type="file";file.accept="image/*";
file.onchange=async()=>{
  if(!file.files[0])return;
  const i=await createImageBitmap(file.files[0]),z=Math.min(i.width,i.height),c=document.createElement("canvas");
  c.width=c.height=160;c.getContext("2d").drawImage(i,(i.width-z)/2,(i.height-z)/2,z,z,0,0,160,160);
  setProfile({img:c.toDataURL("image/jpeg",.8)});file.value="";
};
document.addEventListener("click",async e=>{
  const a=e.target.dataset.x;if(!a)return;
  if(a==="online"){showOn=!showOn;render()}
  if(a==="photo")file.click();
  if(a==="pet")setProfile({img:PETS[Math.random()*PETS.length|0]});
  if(a==="nick")form("ตั้งชื่อเล่น",[["ชื่อเล่น","text",prof[me]?.nick||""]],n=>setProfile({nick:n.slice(0,20)}));
  if(a==="done"&&role&&await ask("ปิดเรื่องนี้?"))reports.doc(e.target.dataset.id).delete();
  if(a==="card"&&role==="m"){
    const old=D.card||{},list=Object.entries(THEMES).map(([k,v])=>[k,v[0]]).sort((x,y)=>(y[0]===(old.theme||"news"))-(x[0]===(old.theme||"news")));
    form("ประกาศหน้าแรก",[["สีประกาศ",list],["หัวข้อ","text",old.title||"📣 ประกาศ"],["ข้อความ","text",old.text||""]],(theme,title,text)=>{D.card={theme,title:title.trim(),text:text.trim()};save()});
  }
});

const fab=document.createElement("button");fab.id="fab";fab.textContent="🚨 แจ้ง";document.body.appendChild(fab);
fab.onclick=()=>{
  const s=D?.students.find(o=>o.id===me);
  form("🚨 แจ้งเหรัญญิก",[["ชื่อของคุณ","text",s?.name||""],["เรื่องที่แจ้ง เช่น จ่ายแล้วนะ","text"]],(from,text)=>{
    reports.add({from:from.slice(0,40),text:text.slice(0,200),at:Date.now()}).then(()=>alert("ส่งแล้ว ✅")).catch(()=>alert("ส่งไม่สำเร็จ เช็ก Rules"));
  });
};

window.onAppRender(()=>{
  fab.style.display=role?"none":"";
  if(role&&!stop)stop=reports.onSnapshot(q=>{reps=q.docs.map(x=>({id:x.id,...x.data()}));render()},()=>{});
  if(!role&&stop){stop();stop=null;reps=[]}
  if(D&&role==="m"&&live&&!purged&&("staffPin" in D||"birthdays" in D)){
    purged=true;delete D.staffPin;delete D.birthdays;delete D.bdText;delete D.presence;setTimeout(save,0);
  }
  paint();
  if(sent!==me+"|"+role)beat();
});

const redraw=()=>{if(!document.getElementById("dlg")?.open&&!["q","name"].includes(document.activeElement?.id))render()};
profiles.onSnapshot(q=>{prof={};q.docs.forEach(x=>prof[x.id]=x.data());redraw()},()=>{});
let cid="";try{cid=localStorage.getItem("cid")||Math.random().toString(36).slice(2,10);localStorage.setItem("cid",cid)}catch{cid=Math.random().toString(36).slice(2,10)}
let docs=[],skew=0,sentAt=0,sent=null,sig="";
function beat(){
  if(document.hidden)return;
  sent=me+"|"+role;sentAt=Date.now();
  online.doc(cid).set({at:firebase.firestore.FieldValue.serverTimestamp(),sid:me||"",role:role||"v"}).catch(()=>{});
}
function refresh(){
  const now=Date.now()+skew,rank={m:0,s:1,v:2},seen=new Set();
  here=docs.filter(u=>now-u.at<60000).sort((a,b)=>rank[a.role||"v"]-rank[b.role||"v"])
    .filter(u=>{const k=u.sid||u.cid;if(seen.has(k))return false;seen.add(k);return true});
  const next=here.map(u=>u.sid+u.role+u.cid).join();
  if(next!==sig){sig=next;redraw()}
}
online.where("at",">",new Date(Date.now()-600000)).onSnapshot(q=>{
  docs=q.docs.map(x=>{const d=x.data({serverTimestamps:"estimate"});
    if(x.id===cid&&!x.metadata.hasPendingWrites&&sentAt)skew=d.at.toMillis()-sentAt;
    return{cid:x.id,sid:d.sid||"",role:d.role||"v",at:d.at.toMillis()}});
  refresh();
},()=>{});
const leave=()=>online.doc(cid).delete().catch(()=>{});
beat();setInterval(beat,20000);setInterval(refresh,5000);
document.addEventListener("visibilitychange",()=>document.hidden?leave():beat());
addEventListener("pagehide",leave);
addEventListener("pageshow",beat);
if(/FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent)){
  const url=location.host+location.pathname;
  const link=/Android/i.test(navigator.userAgent)?"intent://"+url+"#Intent;scheme=https;package=com.android.chrome;end":"googlechromes://"+url;
  document.body.insertAdjacentHTML("afterbegin",`<a href="${link}" style="display:block;background:#ffd54a;color:#222;padding:8px;text-align:center;font-weight:700">👉 เปิดใน Chrome</a>`);
}
const inApp=/FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent);
function needChrome(){
  const url=location.host+location.pathname;
  const link=/Android/i.test(navigator.userAgent)?"intent://"+url+"#Intent;scheme=https;package=com.android.chrome;end":"googlechromes://"+url;
  const box=document.createElement("div");
  box.style.cssText="position:fixed;inset:0;z-index:999;background:#100c26f5;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center";
  box.innerHTML=`<h2>📥 บันทึกรูปต้องเปิดใน Chrome</h2><a href="${link}" style="background:#ffd54a;color:#222;padding:16px 28px;border-radius:16px;font-size:1.3rem;font-weight:800;text-decoration:none">👉 เปิดใน Chrome</a><button>📋 คัดลอกลิงก์</button><p>ถ้ากดแล้วไม่ไป ให้กด ⋯ มุมขวาบน<br>แล้วเลือกเปิดในเบราว์เซอร์ภายนอก</p><small>แตะตรงนี้เพื่อปิด</small>`;
  box.querySelector("button").onclick=()=>navigator.clipboard.writeText("https://"+url).then(()=>alert("คัดลอกแล้ว นำไปวางใน Chrome")).catch(()=>alert("ก๊อปลิงก์นี้:\nhttps://"+url));
  box.querySelector("small").onclick=()=>box.remove();
  document.body.appendChild(box);
}
if(inApp)document.addEventListener("click",e=>{
  if(e.target.closest("a[download]")){e.preventDefault();e.stopPropagation();needChrome()}
},true);

document.head.insertAdjacentHTML("beforeend",`<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap" rel="stylesheet">`);
report=function(p){
  if(inApp)return needChrome();
  let o={g:"#c8f2d4",y:"#ffefb0",r:"#ffc9cf",org:"",tre:"",tea:"",title:"",subj:"",to:"",end:"",s1:true,s2:true,color:true};
  try{Object.assign(o,JSON.parse(localStorage.getItem("repopt")||"{}"))}catch{}
  const m=sum(p),pool=isPool(p);let head,w,rows,foot,note;
  if(pool){
    let b=0,i=0,out=0;head=["วันที่","มาจาก / ไปไหน","รับ","จ่าย","เก็บเป็น","คงเหลือ"];w=[100,300,90,90,90,100];
    rows=txs(p).map(x=>{const inn=x.type==="in";inn?i+=+x.amt:out+=+x.amt;b+=inn?+x.amt:-x.amt;return{k:inn?"g":"r",c:[x.date,x.note,inn?fm(x.amt):"",inn?"":fm(x.amt),x.way==="t"?"บัญชี":"เงินสด",fm(b)]}});
    foot=["","รวม",fm(i),fm(out),"",fm(b)];note=`รับทั้งหมด ${fm(i)} บาท จ่ายออก ${fm(out)} บาท`;
  }else{
    head=["เลขที่","ชื่อ-สกุล",...p.funds.map(f=>f.name+" ("+f.amt+")"),"จ่ายแล้ว","ค้าง"];w=[60,260,...p.funds.map(()=>150),90,80];
    let tp=0,td=0;const n={g:0,y:0,r:0};
    rows=roster(p).map(s=>{const k=state(p,s),a=paid(p,s),d=due(p,s);tp+=a;td+=d;n[k]++;
      return{k,c:[s.n,s.name,...p.funds.map(f=>{const x=p.pay[s.id]?.[f.id];return x?.x?"ยกเว้น":val(x)+(x?.t&&x?.c?" ผสม":x?.t?" โอน":x?.c?" สด":"")}),a,d]}});
    foot=["","รวมทั้งสิ้น",...p.funds.map(f=>fm(roster(p).reduce((a,s)=>a+val(p.pay[s.id]?.[f.id]),0))),fm(tp),fm(td)];
    note=`ชำระครบ ${n.g} คน ชำระบางส่วน ${n.y} คน ยังไม่ชำระ ${n.r} คน ยอดค้างรวม ${fm(td)} บาท`;
  }
  const TW=w.reduce((a,b)=>a+b,0),W=Math.max(TW+120,900),c=document.createElement("canvas");
  const box=document.createElement("div");box.id="shot";
  const def={title:pool?"รายงานบัญชีรับ-จ่ายเงินห้อง":"หนังสือแจ้งยอดการชำระเงิน",subj:(pool?"รายงาน":"แจ้งยอดการชำระ ")+p.name,to:"ครูที่ปรึกษา และสมาชิกในห้องทุกคน",end:"จึงเรียนมาเพื่อโปรดทราบ"};
  const txt=k=>o[k]||def[k]||"";
  const inp=(k,t)=>`<label style="display:block;color:#fff;text-align:left">${t}<input class="wide" data-o="${k}" value="${esc(txt(k))}" maxlength="80"></label>`;
  const chk=(k,t)=>`<label style="color:#fff;margin:8px;display:inline-block"><input type="checkbox" data-o="${k}" ${o[k]?"checked":""} style="width:22px;height:22px;vertical-align:middle"> ${t}</label>`;
  box.innerHTML=`<button data-a="close">✖ ปิด</button><button data-r="save">💾 บันทึกรูป</button><button data-r="share">📤 แชร์</button>
  <details style="max-width:480px;margin:8px auto"><summary class="box">✏️ แก้ไขข้อความ / ช่องลงชื่อ</summary>
  ${inp("title","หัวข้อบนสุด")}${inp("org","โรงเรียน / ห้อง")}${inp("subj","เรื่อง")}${inp("to","เรียน")}${inp("end","ข้อความปิดท้าย")}
  ${chk("s1","ลงชื่อเหรัญญิก")}${inp("tre","ชื่อเหรัญญิก")}${chk("s2","ลงชื่อครูที่ปรึกษา")}${inp("tea","ชื่อครูที่ปรึกษา")}${chk("color","สีตามสถานะ")}
  <div style="color:#fff">${[["g","ครบ"],["y","ไม่ครบ"],["r","ยังไม่จ่าย"]].map(([k,t])=>`<label style="margin:6px">${t} <input type="color" data-o="${k}" value="${esc(o[k])}" style="width:44px;height:34px;padding:2px;vertical-align:middle"></label>`).join("")}</div></details><img alt="รายงาน">`;
  function draw(){
    const top=o.org?330:300,end=top+(rows.length+2)*30,H=end+(o.s1||o.s2?280:110);
    c.width=W*2;c.height=H*2;const g=c.getContext("2d");g.scale(2,2);
    g.fillStyle="#fff";g.fillRect(0,0,W,H);
    const text=(t,x,y,size=18,bold,align="left",max)=>{g.font=`${bold?700:400} ${size}px Sarabun,sans-serif`;g.textAlign=align;g.fillStyle="#111";g.fillText(t,x,y,max)};
    let y=60;text(txt("title"),W/2,y,28,true,"center",W-80);
    if(o.org)text(o.org,W/2,y+=34,20,false,"center",W-120);
    text("วันที่ "+new Date().toLocaleDateString("th-TH",{day:"numeric",month:"long",year:"numeric"}),W-60,y+=38,18,false,"right");
    text("เรื่อง",60,y+=36,18,true);text(txt("subj"),130,y,18,false,"left",W-190);
    text("เรียน",60,y+=30,18,true);text(txt("to"),130,y,18,false,"left",W-190);
    text("ขอแจ้งรายละเอียด"+(pool?"การรับ-จ่ายเงิน":"การชำระเงิน")+" ณ วันที่ข้างต้น ดังนี้",110,y+=36);
    text(`ยอดเงินคงเหลือ ${fm(m.all)} บาท (เงินสด ${fm(m.c)} บาท เงินในบัญชี ${fm(m.t)} บาท)`,60,y+=30,18,true,"left",W-120);
    [{k:"h",c:head},...rows,{k:"f",c:foot}].forEach((r,i)=>{let x=(W-TW)/2;const ry=top+i*30,strong=r.k==="h"||r.k==="f";
      const bg=strong?"#e8e8e8":o.color?o[r.k]:"#ffffff";g.fillStyle=bg;g.fillRect(x,ry,TW,30);
      const d=parseInt(bg.slice(1),16),dark=(d>>16)*.3+(d>>8&255)*.59+(d&255)*.11<130;
      r.c.forEach((v,j)=>{g.strokeStyle="#333";g.strokeRect(x,ry,w[j],30);const left=j===1&&r.k!=="h";
        text(String(v??""),left?x+8:x+w[j]/2,ry+21,16,strong,left?"left":"center",w[j]-10);
        if(dark){g.fillStyle="#fff";g.fillText(String(v??""),left?x+8:x+w[j]/2,ry+21,w[j]-10)}x+=w[j]})});
    text(note,60,end+32,17,false,"left",W-120);text(txt("end"),110,end+66,18,false,"left",W-170);
    const sg=[o.s1&&["tre","เหรัญญิก"],o.s2&&["tea","ครูที่ปรึกษา"]].filter(Boolean);
    sg.forEach(([k,title],i)=>{const x=sg.length===1?W*.68:W*(i?.72:.28);
      text("ลงชื่อ ....................................",x,end+150,18,false,"center");
      text("( "+(o[k]||"                              ")+" )",x,end+184,18,false,"center",W*.4);
      text(title,x,end+216,18,false,"center")});
    box.querySelector("img").src=c.toDataURL("image/png");
  }
  box.oninput=e=>{const k=e.target.dataset.o;if(!k)return;o[k]=e.target.type==="checkbox"?e.target.checked:e.target.value;try{localStorage.setItem("repopt",JSON.stringify(o))}catch{}draw()};
  box.onclick=e=>{
    const a=e.target.dataset.r;if(!a)return;
    c.toBlob(b=>{
      const f=new File([b],"report.png",{type:"image/png"});
      if(a==="share"&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f]}).catch(()=>{});
      const l=document.createElement("a");l.href=URL.createObjectURL(b);l.download="report.png";document.body.appendChild(l);l.click();l.remove();
    });
  };
  document.body.appendChild(box);draw();
  document.fonts?.load("700 18px Sarabun","ก").then(draw).catch(()=>{});
};
const help=document.createElement("button");
help.textContent="❓ คู่มือ";
help.style.cssText="position:absolute;top:8px;right:8px;z-index:30;background:#ffd54a;color:#222;border:2px solid #fff;border-radius:99px;box-shadow:0 4px 12px #0008";
document.body.appendChild(help);
document.head.insertAdjacentHTML("beforeend","<style>main{padding-top:64px!important}</style>");
help.onclick=()=>{
  const sec=(title,items,open)=>`<details ${open?"open":""} style="background:#f3edff;border-radius:14px;padding:10px;margin:8px 0"><summary>${title}</summary><ol style="padding-left:22px;margin:8px 0">${items.map(i=>`<li style="margin:6px 0">${i}</li>`).join("")}</ol></details>`;
  let h=sec("🙂 เริ่มใช้ครั้งแรก",["พิมพ์ชื่อหรือเลขที่ของตัวเองในช่อง <b>คุณคือใคร</b>","กดปุ่ม <b>ใช่ฉันเอง</b>","เลือกผิด กด <b>เปลี่ยนคน</b>"],true)
  +sec("💰 ดูว่าตัวเองค้างไหม",["ดูการ์ดโปรไฟล์ด้านบน <b>จุดแดง</b> คือยอดค้าง <b>✓ เขียว</b> คือครบ","รายการด้านล่างบอกว่าค้างค่าอะไร เท่าไร"])
  +sec("📸 โอนจ่ายด้วย QR",["กดเปิด <b>QR พร้อมเพย์</b>","กด <b>บันทึกรูป</b> (ถ้าเปิดจาก Messenger หรือ LINE ให้กดเปิดใน Chrome ก่อน)","โอนแล้วบอกเหรัญญิก ยอดจะเปลี่ยนเมื่อเหรัญญิกบันทึก"])
  +sec("👥 ดูของเพื่อน / โปรเจกต์อื่น",["กดเปิด <b>ดูของทุกคน / โปรเจกต์อื่น</b>","เลือกโปรเจกต์ แล้วค้นด้วยชื่อหรือเลขที่"])
  +sec("🐼 แต่งโปรไฟล์",["<b>ใส่รูป</b> หรือ <b>สุ่มตัวการ์ตูน</b>","กด <b>ชื่อเล่น</b> เพื่อตั้งชื่อ","ทุกคนที่เปิดเว็บจะเห็นรูปและชื่อเล่น"])
  +sec("🚨 แจ้งปัญหา",["กดปุ่มแดง <b>แจ้ง</b> มุมขวาล่าง","ใส่ชื่อ และพิมพ์เรื่อง เช่น ฉันจ่ายแล้วนะ"])
  +sec("🟢 ใครออนไลน์",["กดแถบ <b>ออนไลน์ตอนนี้</b> ด้านบน"]);
  if(role)h+=sec("🧝 ผู้ดูแล / ผู้จัดการ",["แตะช่องกองเพื่อสลับสถานะ: จ่ายสด → โอน → ไม่ต้องจ่าย → ล้าง","<b>พิมพ์ยอด</b> ใช้ตอนจ่ายบางส่วนหรือจ่ายผสม","<b>บันทึกรูปรายงาน</b> ได้หนังสือแจ้ง กด <b>แก้ไขข้อความ</b> เพื่อเปลี่ยนหัวข้อและช่องลงชื่อ","ผู้จัดการเท่านั้น: เพิ่มโปรเจกต์ กอง รายชื่อ ปักหมุด QR และการ์ดประกาศ","ใช้เสร็จกด <b>ออกจากระบบ</b>"]);
  const box=document.createElement("div");
  box.style.cssText="position:fixed;inset:0;z-index:57;background:#000c;overflow:auto;padding:14px";
  box.innerHTML=`<div class="box" style="max-width:480px;margin:auto"><div style="text-align:right"><button>✖ ปิด</button></div><h2 style="text-align:center;margin:4px">📖 คู่มือการใช้งาน</h2>${h}</div>`;
  box.querySelector("button").onclick=()=>box.remove();
  document.body.appendChild(box);
};
const cashCol=fs.collection("cash");let cash=[];
cashCol.onSnapshot(q=>{cash=q.docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>b.at-a.at);redraw()},()=>{});
const projectById=id=>D.projects.find(p=>p.id===id);
const hasPaid=(p,id)=>Object.values(p.pay[id]||{}).some(x=>val(x)>0);
const freeze=()=>D.projects.forEach(p=>{if(!isPool(p)&&!p.members)p.members=D.students.map(s=>s.id)});
function overlay(html){
  const box=document.createElement("div");
  box.style.cssText="position:fixed;inset:0;z-index:56;background:#000c;overflow:auto;padding:12px";
  box.innerHTML=`<div class="box" style="max-width:480px;margin:auto"><div style="text-align:right"><button data-close>✖ ปิด</button></div>${html}</div>`;
  box.querySelector("[data-close]").onclick=()=>box.remove();
  document.body.appendChild(box);return box;
}
window.importNames=id=>{
  const p=projectById(id);if(!p||isPool(p)||role!=="m")return;
  const box=overlay(`<h3>📥 เพิ่มรายชื่อเข้า “${esc(p.name)}”</h3><p>บรรทัดละคน เช่น <b>31 สมชาย ใจดี</b></p>
  <textarea class="wide" rows="8"></textarea><p>หรือเลือกไฟล์ .txt / .csv <input type="file" accept=".txt,.csv"></p><button class="wide main" data-ok>เพิ่มรายชื่อ</button>`);
  const area=box.querySelector("textarea");
  box.querySelector("input").onchange=async e=>{if(e.target.files[0])area.value=await e.target.files[0].text()};
  box.querySelector("[data-ok]").onclick=()=>{
    const rows=area.value.replace(/^\uFEFF/,"").split(/\r?\n/).map(l=>l.replace(/["\t,;]+/g," ").trim().replace(/\s+/g," ")).map(l=>l.match(/^(\d+)[.)]?\s*(\D.*)$/)).filter(Boolean);
    if(!rows.length)return alert("ไม่พบรายชื่อ ต้องขึ้นต้นด้วยเลขที่ เช่น 31 ชื่อ นามสกุล");
    if(!live)return alert("รอข้อมูลอัปเดตก่อน");
    freeze();p.members??=[];
    rows.forEach(([,n,name])=>{
      let s=D.students.find(o=>o.n===+n&&o.name===name);
      if(!s){const old="s"+(+n);s={id:+n<=30&&!D.students.some(o=>o.id===old)?old:uid(),n:+n,name};D.students.push(s)}
      if(!p.members.includes(s.id))p.members.push(s.id);
    });
    box.remove();save();alert("เพิ่มแล้ว "+rows.length+" คน");
  };
};
window.removeMember=async(id,sid)=>{
  let p=projectById(id);if(!p||role!=="m")return;
  if(!await ask("เอาคนนี้ออกจากโปรเจกต์ “"+p.name+"” ?"+(hasPaid(p,sid)?"\nยอดที่จ่ายในโปรเจกต์นี้จะถูกลบด้วย":"")))return;
  p=projectById(id);if(!p)return;
  freeze();p.members=p.members.filter(x=>x!==sid);delete p.pay[sid];save();
};
function pickMembers(p){
  const box=overlay(`<h3>👥 ใครอยู่ใน “${esc(p.name)}”</h3>
  <button data-set="all">ทั้งหมด</button><button data-set="none">ไม่เลือกเลย</button><button data-set="a">เลขที่ 1–30</button><button data-set="b">31 ขึ้นไป</button>
  ${students().map(s=>`<label style="display:block;padding:6px"><input type="checkbox" value="${esc(s.id)}" data-n="${+s.n}" ${inRoster(p,s)?"checked":""}> ${s.n}. ${esc(s.name)}</label>`).join("")}
  <button class="wide main" data-ok>บันทึก</button>`);
  const ticks=[...box.querySelectorAll("input")];
  box.querySelectorAll("[data-set]").forEach(b=>b.onclick=()=>ticks.forEach(t=>{const k=b.dataset.set,n=+t.dataset.n;t.checked=k==="all"||(k==="a"&&n<=30)||(k==="b"&&n>30)}));
  box.querySelector("[data-ok]").onclick=()=>{
    if(!live)return alert("รอข้อมูลอัปเดตก่อน");
    const chosen=ticks.filter(t=>t.checked).map(t=>t.value);
    const lost=Object.keys(p.pay).filter(id=>!chosen.includes(id)&&hasPaid(p,id));
    p.members=[...chosen,...lost];box.remove();save();
    if(lost.length)alert("มี "+lost.length+" คนที่จ่ายเงินแล้ว จึงยังคงไว้ในรายชื่อ");
  };
}
async function deleteProject(p){
  const id=p.id;
  if(!await ask("ลบโปรเจกต์ “"+p.name+"” ? ยอดเงินของโปรเจกต์นี้จะหายจากยอดรวม"))return;
  if((await askText("พิมพ์คำว่า ลบ เพื่อยืนยัน"))?.trim()!=="ลบ")return;
  if(!live)return alert("รอข้อมูลอัปเดตก่อน");
  p=D.projects.find(o=>o.id===id);if(!p)return;
  const first=D.projects[0]?.id;
  D.ledger.forEach(l=>{if(!l.pid)l.pid=first});
  D.ledger=D.ledger.filter(l=>l.pid!==p.id);D.pools=D.pools.filter(x=>x.pid!==p.id);
  D.projects=D.projects.filter(o=>o!==p);
  if(D.pinnedId===p.id)D.pinnedId="";
  pid="";save();
}
const cashFile=document.createElement("input");cashFile.type="file";cashFile.accept="image/*";
cashFile.onchange=async()=>{
  const p=current();if(!cashFile.files[0]||!p)return;
  const note=await askText("เขียนกำกับรูป เช่น เงินสด 2,100 บาท");
  if(note!==null){
    const i=await createImageBitmap(cashFile.files[0]),z=Math.min(1,900/Math.max(i.width,i.height)),c=document.createElement("canvas");
    c.width=i.width*z;c.height=i.height*z;c.getContext("2d").drawImage(i,0,0,c.width,c.height);
    cashCol.add({pid:p.id,img:c.toDataURL("image/jpeg",.7),note:note.slice(0,100),at:Date.now()}).catch(()=>alert("อัปโหลดไม่สำเร็จ เช็ก Rules หรือรูปใหญ่เกินไป"));
  }
  cashFile.value="";
};
function projectTools(){
  const sel=document.getElementById("proj"),p=D&&current();if(!sel||!p)return;
  const list=cash.filter(c=>c.pid===p.id);
  let h=role==="m"?`<div class="box">${isPool(p)?"":'<button data-x="members">👥 เลือกรายชื่อ</button><button data-x="import">📥 เพิ่ม/อัปโหลดรายชื่อ</button>'}<button data-x="delproj" style="color:#c62839">🗑️ ลบโปรเจกต์นี้</button></div>`:"";
  h+=`<details class="box"><summary>💵 รูปนับเงินสด (${list.length})</summary>${role?'<button class="wide main" data-x="cashadd">📷 เพิ่มรูป</button>':""}${list.map(c=>`<div class="tx"><b>${esc(c.note)}</b><br><small>${new Date(c.at).toLocaleString("th-TH")}</small>${String(c.img).startsWith("data:image/")?`<img src="${esc(c.img)}" alt="รูปนับเงิน" style="max-width:100%">`:""}${role?`<button data-x="cashdel" data-id="${esc(c.id)}">🗑️ ลบรูป</button>`:""}</div>`).join("")||"<p>ยังไม่มีรูป</p>"}</details>`;
  sel.insertAdjacentHTML("afterend",h);
}
window.onAppRender(projectTools);
document.addEventListener("click",async e=>{
  const a=e.target.dataset.x,p=D&&current();if(!a||!p)return;
  if(a==="members"&&role==="m")pickMembers(p);
  if(a==="import")importNames(p.id);
  if(a==="delproj"&&role==="m")deleteProject(p);
  if(a==="cashadd"&&role)cashFile.click();
  if(a==="cashdel"&&role&&await ask("ลบรูปนี้?"))cashCol.doc(e.target.dataset.id).delete();
});
function ghosts(p){
  const have=new Set(D.students.map(s=>s.id));let c=0,t=0;
  const ids=Object.keys(p.pay||{}).filter(id=>!have.has(id));
  ids.forEach(id=>Object.values(p.pay[id]).forEach(x=>{c+=x.c||0;t+=x.t||0}));
  return{ids,c,t,have};
}
window.onAppRender(()=>{
  const sel=document.getElementById("proj"),p=D&&current();if(!sel||!p||isPool(p)||role!=="m")return;
  const g=ghosts(p);if(!(g.c+g.t))return;
  sel.insertAdjacentHTML("afterend",`<div class="box" style="border:4px solid #e5383b!important">⚠️ มียอดของชื่อที่ถูกลบไปแล้วค้างอยู่ <b>${fm(g.c+g.t)} บาท</b> (สด ${fm(g.c)} / โอน ${fm(g.t)})<br><button class="wide main" data-x="ghost">🧹 ล้างยอดนี้</button></div>`);
});
document.addEventListener("click",async e=>{
  if(e.target.dataset.x!=="ghost"||role!=="m")return;
  let p=current(),g=ghosts(p);const gid=p.id;
  if(!live)return alert("รอข้อมูลอัปเดตก่อน");
  if(!await ask("ลบยอด "+fm(g.c+g.t)+" บาท ของชื่อที่ถูกลบแล้ว? (สำรองข้อมูลไว้ก่อน)"))return;
  p=D.projects.find(o=>o.id===gid);if(!p)return;g=ghosts(p);
  g.ids.forEach(id=>delete p.pay[id]);
  if(p.members)p.members=p.members.filter(id=>g.have.has(id));
  save();
});
render();
})();
