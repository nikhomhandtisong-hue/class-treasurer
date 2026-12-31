(()=>{
let page="mine",menu=false,fresh=false,wasOpen=false,typed="",guess=null;
document.head.insertAdjacentHTML("beforeend",`<style>
.onl{position:absolute;top:8px;left:8px;z-index:31;min-width:58px;height:58px;border-radius:99px!important;background:#fff;box-shadow:0 4px 12px #0008}
.onl.wide2{animation:grow2 .35s ease-out;padding:0 18px}
@keyframes grow2{from{max-width:58px}to{max-width:320px}}
.onlist{position:absolute;top:72px;left:8px;width:min(340px,92vw);z-index:31;max-height:60vh;overflow:auto;animation:slide .3s}
@keyframes slide{from{opacity:0;transform:translateY(-18px)}}
.slide{animation:slide .4s ease-out}
.fold{position:absolute;left:10px;top:10px;width:54px;height:54px;border-radius:50%!important;background:#6d35d4;color:#fff;font-size:1.5rem;padding:0}
.gold{position:relative;overflow:hidden}
.gold:after{content:"";position:absolute;top:0;bottom:0;width:60px;left:-90px;background:linear-gradient(90deg,#0000,#fff4,#0000);transform:skewX(-18deg);animation:shine 4s infinite;pointer-events:none}
@keyframes shine{55%,100%{left:130%}}
.back{position:sticky;top:6px;z-index:35;width:100%;background:#ffd54a!important;color:#222}
.hello{margin:-14px -14px 0;padding:22px 14px 14px;text-align:center;color:#fff;border-radius:22px 22px 0 0;background:linear-gradient(135deg,#6d35d4,#e0457b)}
.hello span{display:inline-block;font-size:3.6rem;animation:wave 1.6s ease-in-out infinite;transform-origin:70% 80%}.hello h2{margin:4px 0;font-size:1.8rem}
@keyframes wave{20%,60%{transform:rotate(18deg)}40%,80%{transform:rotate(-8deg)}}
.ghost+.hint+.main{font-size:1.2rem;border-radius:99px;padding:13px;border:0;background:linear-gradient(90deg,#6d35d4,#e0457b)}
.ghost input{border:2px solid #cbb8f5;border-radius:99px;text-align:left}
.ghost{position:relative}.ghost span{font-size:1.1rem;position:absolute;left:16px;top:13px;opacity:.4;pointer-events:none;white-space:nowrap;overflow:hidden;max-width:88%}
.ghost input{width:100%;background:transparent!important;position:relative;font-size:1.1rem;padding:12px 15px;margin:0}
</style>`);
const norm=t=>t.replace(/\s+/g,"");
const matches=q=>{q=norm(q);return q?students().filter(s=>/^\d+$/.test(q)?s.n===+q:norm(s.name).includes(q)):[]};

function ask(s){
  const box=document.createElement("div");
  box.style.cssText="position:fixed;inset:0;z-index:70;background:#000c;display:flex;align-items:center;justify-content:center;padding:18px";
  box.innerHTML=`<div class="box slide" style="text-align:center;max-width:380px;width:100%"><p>คุณคือคนนี้ใช่ไหม?</p><h2>${esc(s.name)}</h2><p>เลขที่ ${s.n}</p><button class="wide main">✅ ใช่ ยืนยัน</button><button class="wide">ไม่ใช่</button></div>`;
  const[yes,no]=box.querySelectorAll("button");
  yes.onclick=()=>{box.remove();typed="";me=s.id;store.set("me",me);page="mine";fresh=true;render();scrollTo(0,0)};
  no.onclick=()=>box.remove();
  document.body.appendChild(box);
}
function login(input){
  const box=input.closest(".box");
  box.innerHTML=`<div class="hello"><span>👋</span><h2>${esc(D.loginTitle||"คุณคือใคร?")}</h2></div><p style="white-space:pre-wrap;text-align:center">${esc(D.loginText||"พิมพ์ชื่อหรือเลขที่ของตัวเอง เช่น นาย นิคม หาดไธสง แล้วกดยืนยัน")}</p>
  <div class="ghost"><span></span><input id="name" autocomplete="off" enterkeyhint="go" placeholder="พิมพ์ชื่อของคุณ"></div><div class="hint"></div><button class="wide main">ยืนยัน ➜</button><div id="found" hidden></div>`;
  const inp=box.querySelector("#name"),ghost=box.querySelector("span"),hint=box.querySelector(".hint");
  const update=()=>{
    box.querySelector(".ghost").classList.remove("bad","shake");typed=inp.value;const list=matches(typed);
    if(!list.includes(guess))guess=list[Math.random()*list.length|0]||null;
    const exact=guess&&guess.name.startsWith(typed);
    inp.placeholder=typed?"":"พิมพ์ชื่อของคุณ";
    ghost.textContent=typed&&exact?guess.name:"";
    hint.innerHTML=!typed?"":!guess?"<p>ไม่พบชื่อนี้ ลองพิมพ์ใหม่</p>":`<p style="opacity:.7">${list.length>1?"มี "+list.length+" คนที่ตรง เช่น":"หมายถึง"}</p>${[guess,...list.filter(s=>s!==guess)].slice(0,4).map(s=>`<button data-id="${esc(s.id)}">${s.n}. ${esc(s.name)}</button>`).join("")}`;
    hint.querySelectorAll("button").forEach(b=>b.onclick=()=>ask(D.students.find(s=>s.id===b.dataset.id)));
  };
  const go=()=>{
    if(guess)return ask(guess);
    const w=box.querySelector(".ghost");w.classList.remove("shake");void w.offsetWidth;w.classList.add("shake","bad");
    hint.innerHTML=`<p style="color:#c62839;font-weight:700">⚠️ ${typed.trim()?"ไม่พบชื่อนี้ ลองตรวจตัวสะกดอีกครั้ง":"ยังไม่ได้พิมพ์ชื่อเลย"}</p>`;
    window.sfx?.("error");navigator.vibrate?.(150);
  };
  inp.oninput=update;inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();inp.blur();go()}};
  box.querySelector(".main").onclick=go;
  inp.value=typed;update();
}
window.onAppRender(()=>{
  const app=document.getElementById("app");if(!D)return;
  const on=app.querySelector('[data-x="online"]');
  if(on){
    const open=on.textContent.includes("▲"),n=(on.textContent.match(/\d+/)||[1])[0];
    on.className="onl"+(open&&!wasOpen?" wide2":"");on.textContent=open?`🟢 ${n} คนออนไลน์ ✕`:`🟢 ${n}`;
    if(open)on.nextElementSibling?.classList.add("onlist");
    wasOpen=open;
  }
  const input=app.querySelector("#name");
  if(input){page="mine";const box=input.closest(".box"),first=app.querySelector(':scope>[data-a="admin"],:scope>.box:has([data-a="admin"])');if(first)app.insertBefore(box,first);return login(input)}
  if(!me&&role)page="all";
  const all=app.querySelector(':scope>[data-k="all"]'),qr=app.querySelector(':scope>[data-k="qr"]');
  let after=false;
  [...app.children].forEach(el=>{
    if(el===all)after=true;
    const mine=el.matches(".big,.gold,.pc,b")||!!el.querySelector(':scope>[data-a="admin"],:scope>[data-a="logout"]');
    let show=true;
    if(el===qr)show=page==="qr";
    else if(el===all||after)show=page==="all";
    else if(mine)show=page==="mine";
    el.style.display=show?"":"none";
    if(show&&fresh)el.classList.add("slide");
  });
  if(page==="all"&&all)all.open=true;
  if(page==="qr"&&qr)qr.open=true;

  const gold=app.querySelector(".gold"),pin=D.projects.find(p=>p.id===D.pinnedId),s=D.students.find(o=>o.id===me);
  if(gold&&pin&&s&&!isPool(pin)&&inRoster(pin,s)){
    const owe=pin.funds.filter(f=>!pin.pay[s.id]?.[f.id]?.x).map(f=>[f.name,f.amt-val(pin.pay[s.id]?.[f.id])]).filter(x=>x[1]>0);
    gold.insertAdjacentHTML("afterbegin",`<div style="background:${owe.length?"#e5383b":"#1f9d62"};border-radius:14px;padding:8px 12px;margin-bottom:10px;font-weight:800">${owe.length?"🔴 ของฉันยังค้าง "+owe.map(([n,d])=>esc(n)+" "+fm(d)).join(" · "):"✅ ของฉันจ่ายครบแล้ว"}</div>`);
  }
  if(page!=="mine"&&me)app.insertAdjacentHTML("afterbegin",'<button class="back" data-ui="back">⬅️ กลับโปรไฟล์ของฉัน</button>');

  let host=app.querySelector(":scope>.big");
  if(page!=="mine"||!host){
    host=document.createElement("div");host.className="box";host.style.minHeight="76px";
    app.insertBefore(host,[...app.children].find(x=>x.style.display!=="none"&&!x.matches(".onl,.onlist"))||null);
  }
  host.style.position="relative";
  host.insertAdjacentHTML("afterbegin",`<button class="fold" data-ui="menu" aria-label="เลือกโปรเจกต์">${menu?"✕":"📂"}</button>`);
  if(menu)host.insertAdjacentHTML("afterbegin",`<div class="slide" style="padding-top:62px"><b>เลือกดูของทุกคน</b>${D.projects.map(p=>`<button class="wide" data-ui="open" data-id="${esc(p.id)}">${p.archived?"📦":isPool(p)?"🏦":"📁"} ${esc(p.name)}</button>`).join("")}<button class="wide" data-ui="qr">📸 รูป QR พร้อมเพย์</button><hr></div>`);
  else if(page!=="mine")host.insertAdjacentHTML("beforeend",'<p style="margin:12px 0 0 72px">กด 📂 เพื่อเลือกโปรเจกต์อื่น</p>');
  fresh=false;
});
document.addEventListener("click",e=>{
  if(e.target.closest('[data-a="see"]')){page="all";menu=false;fresh=true}
  if(e.target.closest('[data-a="switch"]')){page="mine";menu=false;typed=""}
  const b=e.target.closest("[data-ui]");if(!b)return;
  const a=b.dataset.ui;
  if(a==="menu")menu=!menu;
  else{
    menu=false;fresh=true;page=a==="back"?"mine":a==="qr"?"qr":"all";
    if(a==="open"){pid=b.dataset.id;q="";flt="all"}
  }
  render();
  if(a!=="menu")scrollTo({top:0,behavior:"smooth"});
},true);
render();
})();
