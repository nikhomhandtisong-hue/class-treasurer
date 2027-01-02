(()=>{
let tab="home",chat=[],cards=[],peer="",sub=null,subKey="";
const fs=firebase.firestore(),chats=fs.collection("chat"),deck=fs.collection("cards");
const LOOK={newyear:["🎆","#4527a0","#ad1457"],birthday:["🎂","#ff5fa2","#ff9f43"],love:["💘","#ad1457","#ff6f91"],thanks:["🙏","#00796b","#26a69a"],news:["📣","#1e3a8a","#2563eb"]};
document.head.insertAdjacentHTML("beforeend",`<link rel="stylesheet" href="skin.css?v=1"><style>
main,#pgx{padding:76px 12px 100px!important;max-width:640px;margin:auto}
#bar{position:fixed;top:0;left:0;right:0;height:68px;z-index:29;background:var(--t-bar);box-shadow:0 4px 16px #0007}
#me{position:fixed;top:8px;left:8px;z-index:32;width:52px;height:52px;border-radius:50%;padding:0;border:2px solid #fff;overflow:hidden;font-size:1.6rem}#me .av{width:100%;height:100%;max-width:none;margin:0;animation:none}
.onl{position:fixed!important;top:10px!important;left:68px!important;height:48px!important;min-width:64px!important}.onlist{position:fixed!important}
[aria-label="ตั้งค่า"]{position:fixed!important;top:8px!important;width:52px!important;height:52px!important}
#nav{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;background:var(--t-bar);padding:6px 6px calc(6px + env(safe-area-inset-bottom));box-shadow:0 -4px 16px #0007}
#nav button{flex:1;margin:0 3px;background:none;border:0;color:#fff9;font-size:.75rem;line-height:1.3}#nav button i{display:block;font-size:1.5rem;font-style:normal;transition:transform .3s}
#nav button.on{color:#fff;background:linear-gradient(135deg,var(--t-a),var(--t-b));border-radius:18px}#nav button.on i{transform:translateY(-3px) scale(1.25)}
#rfab,.fold,.back,#app [data-k="all"]>summary,#proj{display:none!important}
body>a[href^="intent"],body>a[href^="googlechromes"]{position:fixed;bottom:74px;left:10px;right:10px;z-index:39;border-radius:14px}
.chips2{display:flex;gap:8px;overflow-x:auto;padding:4px 0 10px}.chips2 button{white-space:nowrap}.chips2 .on{background:var(--t-a);color:#fff}
.msg{max-width:80%;padding:8px 12px;border-radius:18px;margin:6px 0;background:#eee;color:#222;width:fit-content;animation:pop .3s;white-space:pre-wrap}.msg.mine{margin-left:auto;background:var(--t-a);color:#fff}
.greet{border-radius:24px;padding:22px;margin:12px 0;color:#fff;text-align:center;box-shadow:0 8px 24px #0006;animation:pop .5s;white-space:pre-wrap}.greet i{display:block;font-size:3rem;font-style:normal;animation:float 3s infinite}
</style>`);
const el=(tag,id,html="")=>{const x=document.createElement(tag);x.id=id;x.innerHTML=html;document.body.appendChild(x);return x};
el("div","bar");const av=el("button","me","🙂"),pg=el("div","pgx");
const nav=el("div","nav",[["home","🏠","หน้าแรก"],["proj","📁","โปรเจกต์"],["chat","💬","แชท"],["card","💌","การ์ด"]].map(([k,i,t])=>`<button data-tab="${k}"><i>${i}</i>${t}</button>`).join(""));
const who=id=>D?.students.find(s=>s.id===id);

av.onclick=()=>{
  if(!who(me)){tab="home";return render()}
  const w=document.createElement("div");w.className="sheet";
  const face=document.querySelector("#me").innerHTML;
  w.innerHTML=`<div class="box" style="text-align:center"><div style="width:110px;height:110px;margin:auto;border-radius:50%;overflow:hidden;font-size:4rem">${face}</div><h2>${esc(who(me).name)}</h2><small>ชื่อจริงแก้ได้เฉพาะผู้จัดการ</small><br><button class="wide" data-p="photo">📷 เปลี่ยนรูป</button><button class="wide" data-p="pet">🎲 สุ่มตัวการ์ตูน</button><button class="wide" data-p="nick">✏️ ตั้งชื่อเล่น</button><button class="wide">ปิด</button></div>`;
  w.onclick=e=>{const b=e.target.closest("button");if(b?.dataset.p)document.querySelector(`#app .big [data-x="${b.dataset.p}"]`)?.click();if(b||e.target===w)w.remove()};
  document.body.appendChild(w);
};
function listen(){
  const key=role?"admin":me;if(key===subKey)return;
  subKey=key;sub?.();sub=null;chat=[];if(!key)return;
  let first=true;
  sub=(role?chats:chats.where("sid","==",me)).onSnapshot(q=>{
    const n=chat.length;chat=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.at-b.at);
    if(!first&&chat.length>n)window.sfx?.("ping");first=false;if(tab==="chat")paintChat();else badges();
  },()=>{subKey=""});
}
const readAt=(()=>{try{return JSON.parse(localStorage.getItem("chatRead"))||{}}catch{return{}}})();
const theirs=m=>m.from===(role?"u":"a");
function unread(sid){
  const mine=Math.max(0,...chat.filter(m=>m.sid===sid&&!theirs(m)).map(m=>m.at));
  const since=Math.max(mine,readAt[sid]||0);
  return chat.filter(m=>m.sid===sid&&theirs(m)&&m.at>since).length;
}
const dot=n=>n?`<em class="cnt">${n>99?"99+":n}</em>`:"";
const reportCount=()=>+(document.querySelector("#rfab i")?.textContent||0);
function badges(){
  const ids=role?[...new Set(chat.map(m=>m.sid))]:me?[me]:[];
  const n=ids.reduce((a,id)=>a+unread(id),0)+reportCount();
  const b=nav.querySelector('[data-tab="chat"]');b.querySelector(".cnt")?.remove();b.insertAdjacentHTML("beforeend",dot(n));
  const t=pg.querySelector('[data-s="ticket"]');if(t){t.querySelector(".cnt")?.remove();t.insertAdjacentHTML("beforeend",dot(reportCount()))}
}
const myName=()=>{const s=who(me);return s?(window.nickOf?.(s.id)||s.name):"เพื่อน"};
const fill=t=>String(t??"").replace(/\{name\}/gi,()=>myName());
function paintChat(){
  const draft=pg.querySelector("#say")?.value||"",sid=role?peer:me;
  let h=`<div class="box"><button class="wide" data-s="ticket">🚨 แจ้งปัญหา / ดูสถานะเรื่อง</button></div><div class="box">`;
  if(role&&!peer){
    const lastIn=id=>Math.max(0,...chat.filter(m=>m.sid===id&&theirs(m)).map(m=>m.at));
    const ids=[...new Set(chat.map(m=>m.sid))].sort((a,b)=>lastIn(b)-lastIn(a));
    h+=`<h3>💬 ข้อความจากเพื่อน</h3>${ids.map(id=>`<button class="wide" data-peer="${esc(id)}">${esc(who(id)?.name||id)}${dot(unread(id))}<br><small>${esc([...chat].reverse().find(m=>m.sid===id).text.slice(0,40))}</small></button>`).join("")||"<p>ยังไม่มีข้อความ</p>"}</div>`;
  }else if(!sid)h+="<p>เลือกชื่อของคุณที่หน้าแรกก่อนครับ</p></div>";
  else{
    h+=`${role?`<button data-peer="">⬅️ กลับ</button><b> ${esc(who(sid)?.name||"")}</b>`:"<h3>💬 คุยกับเหรัญญิก</h3>"}<div>${chat.filter(m=>m.sid===sid).map(m=>`<div class="msg ${(m.from==="a")===!!role?"mine":""}">${esc(m.text)}</div>`).join("")||"<p>ทักได้เลย 👋</p>"}</div><div class="row"><input id="say" maxlength="300" placeholder="พิมพ์ข้อความ" style="flex:1"><button class="main" data-s="send">ส่ง</button></div></div>`;
  }
  if(tab==="chat"&&sid&&(!role||peer)){
    readAt[sid]=Math.max(readAt[sid]||0,...chat.filter(m=>m.sid===sid).map(m=>m.at));
    try{localStorage.setItem("chatRead",JSON.stringify(readAt))}catch{}
  }
  pg.innerHTML=h;badges();const s=pg.querySelector("#say");if(s){s.value=draft;s.onkeydown=e=>{if(e.key==="Enter")send()}}
}
function send(){
  const s=pg.querySelector("#say"),text=s.value.trim(),sid=role?peer:me;if(!text||!sid)return;
  s.value="";window.sfx?.("ok");
  chats.add({sid,from:role?"a":"u",text,at:Date.now()}).catch(()=>{s.value=text;alert("ส่งไม่สำเร็จ เช็ก Rules")});
}
function paintCards(){
  pg.innerHTML=(role?'<div class="box"><button class="wide main" data-s="new">✍️ เขียนการ์ดอวยพร</button></div>':'<div class="box"><button class="wide" data-s="login">🔑 ผู้จัดการ / ผู้ดูแล เข้าระบบเพื่อเขียน</button></div>')
  +(cards.map(c=>{const l=LOOK[c.theme]||LOOK.news;return`<div class="greet" style="background:linear-gradient(135deg,${l[1]},${l[2]})"><i>${l[0]}</i><small>ถึง ${esc(fill(c.to))}</small><h2>${esc(fill(c.text))}</h2><small>จาก ${esc(fill(c.by))}</small>${role?`<br><button data-s="del" data-id="${esc(c.id)}">🗑️ ลบ</button>`:""}</div>`}).join("")||'<div class="greet" style="background:linear-gradient(135deg,var(--t-a),var(--t-b))"><i>💌</i>ยังไม่มีการ์ด</div>');
}
deck.onSnapshot(q=>{cards=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.at-a.at);if(tab==="card")paintCards()},()=>{});

document.head.insertAdjacentHTML("beforeend",`<style>.cnt{display:inline-block;min-width:22px;padding:0 6px;margin-left:6px;border-radius:99px;background:#e5383b;color:#fff;font:800 .8rem/22px sans-serif;font-style:normal;animation:beat 1.2s infinite}#nav button{position:relative}#nav .cnt{position:absolute;top:0;right:12%}</style>`);
new MutationObserver(badges).observe(document.getElementById("rfab"),{childList:true});
const GEAR='<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" style="pointer-events:none;display:block"><circle cx="16" cy="16" r="11" stroke-width="5" stroke-dasharray="4.32 4.32"/><circle cx="16" cy="16" r="7.5" stroke-width="4"/></svg>';
document.head.insertAdjacentHTML("beforeend",`<style>
[aria-label="ตั้งค่า"]{display:flex!important;align-items:center;justify-content:center;padding:0!important;color:#4a2196}[aria-label="ตั้งค่า"] svg{transition:transform .4s}
body:has(.sheet [data-g]) [aria-label="ตั้งค่า"] svg,.mg.open b svg{animation:spin2 2.5s linear infinite}
.mg b{animation:none!important;vertical-align:middle}.mg b svg{width:24px;height:24px}
.swipe{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:6px 0}
.swipe .gold{flex:0 0 90%;scroll-snap-align:center;margin:0;opacity:.55;transform:scale(.95);transition:.3s}.swipe .gold.on{opacity:1;transform:none}
.dots{text-align:center;color:#fff;margin:4px 0 8px}.dots i{display:inline-block;width:9px;height:9px;margin:0 4px;border-radius:99px;background:#fff5;transition:.3s}.dots i.on{width:26px;background:#ffd54a}
</style>`);
const gear=document.querySelector('[aria-label="ตั้งค่า"]');if(gear)gear.innerHTML=GEAR;
function money(p,on){
  const m=sum(p);let need=0,left=0,done=0,total=0;
  if(!isPool(p))roster(p).forEach(s=>{total++;p.funds.forEach(f=>{if(!p.pay[s.id]?.[f.id]?.x)need+=f.amt});const d=due(p,s);left+=d;if(p.funds.length&&!d)done++});
  const pc=need?Math.floor((need-left)*100/need):0;
  return`<div class="gold ${on?"on":""}">${isPool(p)?"🏦":"📁"} <b>${esc(p.name)}</b><div class="num">${fm(m.all)} <small style="font-size:1.4rem">บาท</small></div>
  ${need?`<span class="pct">${pc===100?"ครบแล้ว 🎉":"เก็บได้ "+pc+"%"}</span><div class="track"><i style="width:${pc}%"></i></div><p style="margin:4px 0 10px">👥 ครบ ${done}/${total} คน · ⏳ ค้าง <b style="color:#ffb3b8;font-size:1.25rem">${fm(left)}</b> บาท</p>`:""}
  <div class="duo"><div>💵 เงินสด<br><b style="font-size:1.4rem">${fm(m.c)}</b></div><div>📲 ในบัญชี<br><b style="font-size:1.4rem">${fm(m.t)}</b></div></div></div>`;
}
function swipe(all,p){
  const list=D.projects,at=list.indexOf(p);if(at<0)return;
  all.querySelector("summary").insertAdjacentHTML("afterend",`<div class="swipe">${list.map(o=>money(o,o===p)).join("")}</div><div class="dots">${list.map((o,i)=>`<i class="${i===at?"on":""}"></i>`).join("")}<br><small>👈 ปัดเพื่อเปลี่ยนโปรเจกต์ 👉</small></div>`);
  const row=all.querySelector(".swipe"),cardsIn=[...row.children];
  const mid=c=>c.offsetLeft-row.offsetLeft-(row.clientWidth-c.clientWidth)/2;
  requestAnimationFrame(()=>{
    row.style.scrollSnapType="none";row.scrollLeft=mid(cardsIn[at]);row.style.scrollSnapType="";
    let t;row.onscroll=()=>{clearTimeout(t);t=setTimeout(()=>{
      if(!row.isConnected)return;
      const dist=cardsIn.map(c=>Math.abs(mid(c)-row.scrollLeft)),i=dist.indexOf(Math.min(...dist));
      if(i!==at&&list[i]){pid=list[i].id;q="";flt="all";window.sfx?.("tap");render()}
    },160)};
  });
  const view=[...all.querySelectorAll(":scope>.box")].find(x=>x.querySelector('[data-a="shot"]'));
  while(view&&view.firstChild&&view.firstChild.nodeName!=="BUTTON")view.firstChild.remove();
}
window.onAppRender(()=>{
  const mg=document.querySelector(".mg b");if(mg)mg.innerHTML=GEAR;
  if(!D)return;const app=document.getElementById("app");listen();badges();
  app.querySelectorAll(":scope>.note").forEach(x=>{
    x.innerHTML=x.innerHTML.replace(/\{name\}/gi,()=>esc(myName()));
    if(role==="m")x.insertAdjacentHTML("beforeend",'<br><button data-x="card">✏️ แก้ประกาศ</button> <button data-s="notedel">🗑️ ลบประกาศ</button>');
  });
  av.innerHTML=who(me)?app.querySelector(".big .av")?.outerHTML||av.innerHTML:"🙂";
  if(tab==="home"&&role==="m"&&!app.querySelector(":scope>.note"))app.insertAdjacentHTML("afterbegin",'<div class="box note-new"><button class="wide main" data-x="card">📣 เขียนประกาศหน้าแรก</button></div>');
  const own=tab==="home"||tab==="proj";app.style.display=own?"":"none";pg.style.display=own?"none":"";
  nav.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab));
  if(!own)return;
  const all=app.querySelector(':scope>[data-k="all"]');let after=false;
  [...app.children].forEach(x=>{
    if(x===all)after=true;
    if(x.matches(".onl,.onlist"))return;
    const login=!!x.querySelector("#name"),home=x.matches(".big,.gold,.note,.note-new,[data-k='qr']")||login;
    x.style.display=(tab==="home"?home&&!after:x===all||after)?"":"none";
    if(login&&tab==="proj")x.style.display="";
  });
  if(tab==="proj"&&all){
    all.open=true;const p=current();
    swipe(all,p);
  }
  if(tab==="home"&&who(me)){
    const a=D.account||{};
    if(a.number||role==="m")(app.querySelector(":scope>.gold")||app.lastElementChild).insertAdjacentHTML("afterend",`<div class="box" style="text-align:center">🏦 ${esc(a.bank||"บัญชีรับโอน")}<h2 style="margin:4px;letter-spacing:1px">${esc(a.number||"ยังไม่ได้ใส่เลขบัญชี")}</h2>${esc(a.owner||"")}<br>${a.number?'<button class="main" data-s="copy">📋 คัดลอกเลขบัญชี</button>':""}${role==="m"?'<button data-s="acct">✏️ แก้บัญชี</button>':""}</div>`);
  }
});
document.addEventListener("click",e=>{
  if(e.target.closest('[data-a="see"]')&&(me||role)){tab="proj";setTimeout(render)}
  const b=e.target.closest("[data-tab],[data-proj],[data-peer],[data-s]");if(!b)return;const{tab:t,proj,peer:pr,s,id}=b.dataset;
  if(t){tab=t;peer="";window.sfx?.("open");render();if(t==="chat")paintChat();if(t==="card")paintCards();
    const v=t==="chat"||t==="card"?pg:document.getElementById("app");v.classList.remove("slide");void v.offsetWidth;v.classList.add("slide");return scrollTo(0,0)}
  if(proj){pid=proj;q="";flt="all";return render()}
  if(pr!==undefined){peer=pr;return paintChat()}
  if(s==="notedel"&&role==="m")ask("ลบประกาศนี้?").then(y=>{if(y){D.card={theme:"news",text:""};save()}});
  if(s==="ticket")document.getElementById("rfab")?.click();
  if(s==="send")send();
  if(s==="login")document.querySelector('[aria-label="ตั้งค่า"]')?.click();
  if(s==="copy")navigator.clipboard.writeText(D.account.number).then(()=>alert("คัดลอกเลขบัญชีแล้ว ✅")).catch(()=>alert(D.account.number));
  if(s==="acct"&&role==="m")form("บัญชีรับโอน",[["ธนาคาร / พร้อมเพย์","text",D.account?.bank||""],["เลขบัญชี","text",D.account?.number||""],["ชื่อบัญชี","text",D.account?.owner||""]],(bank,number,owner)=>{D.account={bank,number,owner};save()});
  if(s==="new"&&role)form("✍️ การ์ดอวยพร",[["ธีม",[["birthday","🎂 วันเกิด"],["newyear","🎆 ปีใหม่"],["love","💘 ความรัก"],["thanks","🙏 ขอบคุณ"],["news","📣 ประกาศ"]]],["ถึง","text","ทุกคน"],["คำอวยพร","text"],["จาก","text","เหรัญญิก"]],(theme,to,text,by)=>deck.add({theme,to,text:text.slice(0,300),by,at:Date.now()}).then(()=>window.sfx?.("ok")).catch(()=>alert("ส่งไม่สำเร็จ เช็ก Rules")));
  if(s==="del"&&role)ask("ลบการ์ดนี้?").then(y=>y&&deck.doc(id).delete());
});
render();
})();
