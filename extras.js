(()=>{
const fs=firebase.firestore(),profiles=fs.collection("profiles"),reports=fs.collection("reports"),online=fs.collection("online");
const PETS="🐱 🐶 🐰 🐻 🐼 🦊 🐯 🐨 🐸 🐵 🐧 🐥 🦄 🐹 🐮 🐷".split(" ");
const COLORS=["#ffd6e7","#d6ecff","#dcf8d6","#fff0c2","#eadcff","#ffdfcc"];
const THEMES={newyear:["🎆 ปีใหม่","#4527a0","#ad1457"],love:["💘 วาเลนไทน์","#ad1457","#ff6f91"],song:["💦 สงกรานต์","#0277bd","#00a896"],money:["💰 ทวงเงิน","#e65100","#c62828"],news:["📣 ประกาศ","#1e3a8a","#2563eb"]};
let prof={},count=1,reps=[],stop=null,purged=false;

document.head.insertAdjacentHTML("beforeend",`<style>
header,.snow{display:none!important}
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
  if(!isPool(p))D.students.forEach(s=>{p.funds.forEach(f=>{if(!p.pay[s.id]?.[f.id]?.x)need+=f.amt});left+=due(p,s)});
  const pc=need?Math.floor((need-left)*100/need):0;
  return`<div class="gold">📌 <b>${esc(p.name)}</b> ${need?`<span class="pct">${pc}% ${pc===100?"ครบแล้ว 🎉":pc>=70?"ใกล้ครบแล้ว 💪":"ช่วยกันนะ ✨"}</span>`:""}
  <div class="num">${fm(m.all)} <small style="font-size:1.4rem">บาท</small></div>
  ${need?`<div class="track"><i style="width:${pc}%"></i></div><p style="text-align:right;margin:0 0 8px">เป้า ${fm(need)} · ขาด ${fm(left)} บาท</p>`:""}
  <div class="duo"><div>💵 เงินสด<br><b>${fm(m.c)}</b></div><div>📲 ในบัญชี<br><b>${fm(m.t)}</b></div></div>
  <button class="wide" data-a="see" data-s="${esc(p.id)}">ดูรายละเอียด 👀</button></div>`;
};

function paint(){
  const app=document.getElementById("app");if(!D)return;
  let top=`<div class="live">🟢 ออนไลน์ตอนนี้ ${count} คน</div>`;
  const n=D.card;
  if(n?.text){const t=THEMES[n.theme]||THEMES.news;top+=`<div class="note" style="background:linear-gradient(135deg,${t[1]},${t[2]})"><small>${t[0]}</small><br>${esc(n.text)}</div>`}
  if(role&&reps.length)top+=`<details class="box" open><summary>🔴 แจ้งปัญหา ${reps.length} เรื่อง</summary>${reps.map(r=>`<div class="tx"><b>${esc(r.from)}</b>: ${esc(r.text)} <button data-x="done" data-id="${esc(r.id)}">✅ แก้แล้ว</button></div>`).join("")}</details>`;
  const s=D.students.find(o=>o.id===me);
  if(s&&!role){
    const owe=D.projects.filter(p=>!isPool(p)&&!p.archived).reduce((a,p)=>a+due(p,s),0);
    top+=`<div class="box big" style="text-align:center">${avatar(s.id)}<h2 style="margin:4px">${esc(prof[s.id]?.nick||s.name)}</h2><small>${s.n}. ${esc(s.name)}</small><br><b style="font-size:1.4rem;color:${owe?"#c62839":"#177a4b"}">${owe?"🥺 ค้าง "+fm(owe)+" บาท":"🥳 จ่ายครบแล้ว"}</b><br>
    <label><button data-x="photo">📷 ใส่รูป</button></label><button data-x="pet">🎲 สุ่มตัวการ์ตูน</button><button data-x="nick">✏️ ชื่อเล่น</button></div>`;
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
document.addEventListener("click",e=>{
  const a=e.target.dataset.x;if(!a)return;
  if(a==="photo")file.click();
  if(a==="pet")setProfile({img:PETS[Math.random()*PETS.length|0]});
  if(a==="nick")form("ตั้งชื่อเล่น",[["ชื่อเล่น","text",prof[me]?.nick||""]],n=>setProfile({nick:n.slice(0,20)}));
  if(a==="done"&&role&&confirm("ปิดเรื่องนี้?"))reports.doc(e.target.dataset.id).delete();
  if(a==="card"&&role==="m")form("การ์ดประกาศ",[["ธีม",Object.entries(THEMES).map(([k,v])=>[k,v[0]])],["ข้อความ (ใส่ - เพื่อปิดประกาศ)","text",D.card?.text||""]],(theme,text)=>{D.card={theme,text:text==="-"?"":text};save()});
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
});

const redraw=()=>{if(!document.getElementById("dlg")?.open&&!["q","name"].includes(document.activeElement?.id))render()};
profiles.onSnapshot(q=>{prof={};q.docs.forEach(x=>prof[x.id]=x.data());redraw()},()=>{});
let cid="";try{cid=localStorage.getItem("cid")||Math.random().toString(36).slice(2,10);localStorage.setItem("cid",cid)}catch{cid=Math.random().toString(36).slice(2,10)}
async function beat(){
  if(document.hidden)return;
  try{
    await online.doc(cid).set({at:firebase.firestore.FieldValue.serverTimestamp()});
    const q=await online.where("at",">",new Date(Date.now()-100000)).get();
    const n=Math.max(1,q.size);if(n!==count){count=n;redraw()}
  }catch{}
}
beat();setInterval(beat,45000);
document.addEventListener("visibilitychange",beat);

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
  box.querySelector("button").onclick=()=>navigator.clipboard.writeText("https://"+url).then(()=>alert("คัดลอกแล้ว นำไปวางใน Chrome")).catch(()=>prompt("ก๊อปลิงก์นี้","https://"+url));
  box.querySelector("small").onclick=()=>box.remove();
  document.body.appendChild(box);
}
if(inApp)document.addEventListener("click",e=>{
  if(e.target.closest("a[download]")){e.preventDefault();e.stopPropagation();needChrome()}
},true);

report=function(p){
  if(inApp)return needChrome();
  let col={g:"#c8f2d4",y:"#ffefb0",r:"#ffc9cf"};
  try{Object.assign(col,JSON.parse(localStorage.getItem("repcol")||"{}"))}catch{}
  const m=sum(p),pool=isPool(p);let head,w,rows,foot,note="";
  if(pool){
    let b=0,i=0,o=0;head=["วันที่","มาจาก / ไปไหน","เข้า","ออก","เก็บเป็น","คงเหลือ"];w=[100,300,90,90,90,100];
    rows=txs(p).map(x=>{const inn=x.type==="in";inn?i+=+x.amt:o+=+x.amt;b+=inn?+x.amt:-x.amt;return{k:inn?"g":"r",c:[x.date,x.note,inn?fm(x.amt):"",inn?"":fm(x.amt),x.way==="t"?"บัญชี":"เงินสด",fm(b)]}});
    foot=["","รวม",fm(i),fm(o),"",fm(b)];
  }else{
    head=["เลขที่","ชื่อ-สกุล",...p.funds.map(f=>f.name+" ("+f.amt+")"),"จ่ายแล้ว","ค้าง"];w=[60,250,...p.funds.map(()=>150),90,80];
    let tp=0,td=0;const n={g:0,y:0,r:0};
    rows=students().map(s=>{const k=state(p,s),a=paid(p,s),d=due(p,s);tp+=a;td+=d;n[k]++;
      return{k,c:[s.n,s.name,...p.funds.map(f=>{const x=p.pay[s.id]?.[f.id];return x?.x?"ยกเว้น":val(x)+(x?.t&&x?.c?" ผสม":x?.t?" โอน":x?.c?" สด":"")}),a,d]}});
    foot=["","รวมทั้งห้อง",...p.funds.map(f=>fm(students().reduce((a,s)=>a+val(p.pay[s.id]?.[f.id]),0))),fm(tp),fm(td)];
    note=`จ่ายครบ ${n.g} คน · ไม่ครบ ${n.y} คน · ยังไม่จ่าย ${n.r} คน · ค้างรวม ${fm(td)} บาท`;
  }
  const c=document.createElement("canvas"),W=w.reduce((a,b)=>a+b,40),H=rows.length*30+300;
  const box=document.createElement("div");box.id="shot";
  box.innerHTML=`<button data-a="close">✖ ปิด</button><button data-r="save">💾 บันทึกรูป</button><button data-r="share">📤 แชร์</button>
  <div style="color:#fff;margin:8px">${[["g","จ่ายครบ / เข้า"],["y","ไม่ครบ"],["r","ยังไม่จ่าย / ออก"]].map(([k,t])=>`<label style="margin:6px;display:inline-block">${t} <input type="color" data-k="${k}" value="${esc(col[k])}" style="width:48px;height:36px;padding:2px;vertical-align:middle"></label>`).join("")}</div><img alt="รายงาน">`;
  function draw(){
    c.width=W;c.height=H;const g=c.getContext("2d");
    const line=(t,y,f="16px sans-serif",color="#222")=>{g.font=f;g.fillStyle=color;g.fillText(t,20,y,W-40)};
    g.fillStyle="#fff";g.fillRect(0,0,W,H);
    line("รายงาน: "+p.name,38,"bold 24px sans-serif","#14532d");line("ณ "+new Date().toLocaleString("th-TH"),64);
    line(`เก็บได้คงเหลือ ${fm(m.all)} บาท (เงินสด ${fm(m.c)} / บัญชี ${fm(m.t)})`,90,"bold 18px sans-serif");line(note,116);
    [{k:"h",c:head},...rows,{k:"f",c:foot}].forEach((r,i)=>{let x=20;const y=130+i*30;
      g.fillStyle=r.k==="h"||r.k==="f"?"#dbe4ff":col[r.k];g.fillRect(20,y,W-40,30);
      g.font=(r.k==="h"||r.k==="f"?"bold ":"")+"16px sans-serif";
      r.c.forEach((v,j)=>{g.strokeStyle="#777";g.strokeRect(x,y,w[j],30);const d=parseInt((col[r.k]||"#ffffff").slice(1),16);
        g.fillStyle=(d>>16)*.3+(d>>8&255)*.59+(d&255)*.11<130?"#fff":"#111";g.fillText(String(v??""),x+6,y+21,w[j]-10);x+=w[j]})});
    line("ลงชื่อ ........................ เหรัญญิก          ลงชื่อ ........................ ครูที่ปรึกษา",H-50);
    box.querySelector("img").src=c.toDataURL("image/png");
  }
  box.oninput=e=>{const k=e.target.dataset.k;if(!k)return;col[k]=e.target.value;try{localStorage.setItem("repcol",JSON.stringify(col))}catch{}draw()};
  box.onclick=e=>{
    const a=e.target.dataset.r;if(!a)return;
    c.toBlob(b=>{
      const f=new File([b],"report.png",{type:"image/png"});
      if(a==="share"&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f]}).catch(()=>{});
      const l=document.createElement("a");l.href=URL.createObjectURL(b);l.download="report.png";document.body.appendChild(l);l.click();l.remove();
    });
  };
  document.body.appendChild(box);draw();
};
render();
})();
