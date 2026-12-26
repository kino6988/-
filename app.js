{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const KEY="parking-v1",first=core.places[0];
let lots=[],idx=[],idxState=0,meta={},rows=[],s={dest:{n:first[0],lat:first[1],lng:first[2]},pick:null,full:[],app:"g",sort:"d",walk:"10",ev:false,h24:false,recent:[],q:""};
const load=o=>{if(o&&typeof o==="object")s={...s,...o}};
try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}};
const price=x=>x.p!=null?`${x.pl?x.pl+" 至 ":""}${x.p} 元/時`:"費率見說明";

function map(){
  const max=+s.walk,R=150,px=m=>m*1.3/80/max*R,r=Math.PI/180,d=s.dest;
  const rings=[...new Set([5,10,15,max])].filter(n=>n<=max).sort((a,b)=>b-a);
  const pins=rows.map((x,i)=>{const a=Math.atan2((x.lng-d.lng)*Math.cos(d.lat*r),x.lat-d.lat),q=Math.min(px(x.m),R);return{i,x:Math.sin(a)*q,y:-Math.cos(a)*q,on:x.id===s.pick}}).sort((a,b)=>a.on-b.on||b.i-a.i);
  $("svg").innerHTML=`<svg viewBox="-180 -172 360 344" role="img" aria-label="停車場相對目的地的方位圖"><g font-size="12" text-anchor="middle">`+
   rings.map((n,i)=>`<circle r="${n/max*R}" fill="${i%2?"var(--bg)":"var(--sign)"}" fill-opacity="${i%2?.55:.13}" stroke="var(--line)"/><text y="${n/max*R+13}" fill="var(--mut)">${n} 分</text>`).join("")+
   `<circle r="7" fill="#e0312b" stroke="var(--bg)" stroke-width="2"/>`+
   pins.map(p=>`<g data-i="${p.i}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle r="20" fill="transparent"/><rect x="-12" y="-12" width="24" height="24" rx="5" fill="${p.on?"var(--pick)":"var(--sign)"}" stroke="var(--bg)" stroke-width="2"/><text y="5" font-size="13" font-weight="700" fill="${p.on?"#14202e":"#fff"}">${p.i+1}</text></g>`).join("")+`</g></svg>`;
}
function draw(){
  rows=core.near(s.dest,lots,{sort:s.sort,walk:+s.walk,ev:s.ev,h24:s.h24});
  if(!rows.some(x=>x.id===s.pick))s.pick=rows.find(x=>!s.full.includes(x.id))?.id??null;
  $("where").textContent=s.dest.n;$("count").textContent=rows.length?rows.total>rows.length?`附近 ${rows.total} 個停車場，列出前 ${rows.length} 個`:`附近 ${rows.total} 個停車場`:"附近沒有符合的停車場";
  $("list").innerHTML=rows.map((x,i)=>`<li><button data-i="${i}" aria-pressed="${x.id===s.pick}"><i>${i+1}</i><b>${esc(x.n)}</b><strong>${x.w} 分</strong><span>${esc(price(x))}，共 ${x.t} 個車位${x.ev?`，充電 ${x.ev} 位`:""}${x.h24?"，24 小時":x.h?"，"+esc(x.h):""}${s.full.includes(x.id)?"，已略過":""}</span><span>${esc(x.a)}</span>${x.id===s.pick&&x.fee?`<span>${esc(x.fee)}</span>`:""}</button></li>`).join("")||`<li class="none">可以放寬步行範圍或取消條件，也可以用下方的地圖搜尋。</li>`;
  const t=["指定座標","目前位置"].includes(s.dest.n)?`${s.dest.lat},${s.dest.lng}`:s.dest.n;
  $("more").innerHTML=`在地圖上搜尋「${esc(t)}」附近的真實停車場：<a target="_blank" rel="noopener" href="${esc(core.search(t,"g"))}">Google 地圖</a>、<a target="_blank" rel="noopener" href="${esc(core.search(t,"a"))}">Apple 地圖</a>`;
  $("chips").innerHTML=[...s.recent,...core.places.slice(0,5).map(p=>({n:p[0],lat:p[1],lng:p[2]}))].filter((p,i,a)=>a.findIndex(z=>z.n===p.n&&z.lat===p.lat)===i).slice(0,7).map(p=>`<button data-p="${esc(JSON.stringify(p))}">${esc(p.n)}</button>`).join("");
  const c=rows.find(x=>x.id===s.pick);$("bar").hidden=!c;
  if(c){$("bn").textContent=c.n;$("bi").textContent=`步行約 ${c.w} 分，${price(c)}`;$("go").href=core.drive(c,s.app);$("foot").href=core.foot(s.dest,s.app);$("next").disabled=rows.length<2}
  document.querySelectorAll("#app button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.a===s.app));
  for(const k of["sort","walk"])$(k).value=s[k];for(const k of["ev","h24"])$(k).checked=s[k];
  map();save();
}
function go(p){s.dest={n:p.n,lat:p.lat,lng:p.lng};s.pick=null;s.full=[];s.q="";$("q").value="";$("sug").hidden=true;$("msg").textContent="";
  if(p.n!=="目前位置")s.recent=[s.dest,...s.recent.filter(r=>r.n!==p.n||r.lat!==p.lat)].slice(0,4);$("q").blur();draw()}
const sug=()=>{const r=core.find($("q").value,lots,idx);$("sug").hidden=!r.length;$("sug").innerHTML=r.map(p=>`<button type="button" data-p="${esc(JSON.stringify(p))}">${esc(p.n)}<small>${esc(p.k)}</small></button>`).join("");return r};
// 門牌索引較大，第一次點進搜尋欄才下載
let job=null;const loadIdx=()=>job??=fetch("addr.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{idx=j;idxState=1}).catch(()=>{job=null;idxState=-1});
$("q").addEventListener("focus",loadIdx);
$("q").addEventListener("input",()=>{s.q=$("q").value;save();sug();if(!idx.length)loadIdx().then(()=>{if(document.activeElement===$("q"))sug()})});
async function search(){const q=$("q").value.trim();if(!q){$("msg").textContent="請先輸入地址或地點。";return}
  let p=core.parse(q);if(p)return go(p);
  if(!idx.length){$("msg").textContent="正在載入門牌資料…";await loadIdx();$("msg").textContent=""}
  const f=sug();p=core.best(q,f);if(p)return go(p);
  if(f.length){$("msg").textContent="";$("sug").insertAdjacentHTML("afterbegin","<p>有好幾個相符的地點，請選一個，或加上區名再找。</p>");return}
  $("msg").innerHTML=(/^https?:/.test(q)?"這個網址裡沒有座標。請在瀏覽器打開它，再貼上完整網址。":`找不到「${esc(q)}」。請改輸入地址（例如：大安區復興南路一段390號），或直接在地圖上找附近停車場：<a target="_blank" rel="noopener" href="${esc(core.search(q,"g"))}">Google 地圖</a>、<a target="_blank" rel="noopener" href="${esc(core.search(q,"a"))}">Apple 地圖</a>`)+(idxState<0?" 門牌資料載入失敗，請再試一次。":"")}
// 有些檢視環境會擋掉表單送出，所以按鈕和 Enter 直接觸發搜尋
$("f").addEventListener("submit",e=>e.preventDefault());
$("find").addEventListener("click",search);
$("q").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();search()}});
for(const i of["sug","chips"])$(i).addEventListener("click",e=>{const b=e.target.closest("[data-p]");if(b)go(JSON.parse(b.dataset.p))});
for(const i of["list","svg"])$(i).addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b){s.pick=rows[b.dataset.i].id;s.full=s.full.filter(x=>x!==s.pick);draw()}});
$("app").addEventListener("click",e=>{if(e.target.dataset.a){s.app=e.target.dataset.a;draw()}});
$("next").addEventListener("click",()=>{if(!s.full.includes(s.pick))s.full.push(s.pick);let n=rows.find(x=>!s.full.includes(x.id));if(!n){s.full=[s.pick];n=rows.find(x=>x.id!==s.pick)}if(n)s.pick=n.id;draw()});
for(const k of["sort","walk"])$(k).addEventListener("change",()=>{s[k]=$(k).value;draw()});
for(const k of["ev","h24"])$(k).addEventListener("change",()=>{s[k]=$(k).checked;draw()});
// 定位只在按下按鈕時讀取，座標不會傳出去
$("here").addEventListener("click",()=>{const m=t=>$("msg").textContent=t;if(!navigator.geolocation)return m("這個瀏覽器不支援定位，請改輸入地址。");
  m("正在取得位置…");$("here").disabled=true;
  navigator.geolocation.getCurrentPosition(p=>{$("here").disabled=false;const{latitude:lat,longitude:lng,accuracy:acc}=p.coords;go({n:"目前位置",lat:+lat.toFixed(5),lng:+lng.toFixed(5)});
    if(!rows.length&&!core.near(s.dest,lots,{sort:"d",walk:60}).length)m("附近沒有資料，目前只有台北市與新北市。");else if(acc>250)m(`位置只準到約 ${Math.round(acc)} 公尺，距離僅供參考。`)},
   e=>{$("here").disabled=false;m(e.code===1?"沒有定位權限。請到 iPhone「設定」允許 Safari 使用位置，或改輸入地址。":"暫時找不到位置，請再試一次或改輸入地址。")},
   {enableHighAccuracy:true,timeout:12000,maximumAge:0})});
const start=async d=>{load(d);$("q").value=s.q||"";try{const j=await(await fetch("lots.json")).json();lots=j.lots;meta=j}catch{$("msg").textContent="停車場資料載入失敗，請重新整理。"}
  $("demo").hidden=!meta.demo;$("src").textContent=meta.note||"";draw()};
start();
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
