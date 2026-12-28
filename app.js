{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const VER="12",KEY="parking-v1",first=core.places[0];
let lots=[],poi=[],roads=null,bad=false,meta={},rows=[],s={dest:{n:first[0],lat:first[1],lng:first[2]},pick:null,full:[],app:"g",sort:"d",walk:"10",ev:false,h24:false,recent:[],q:""};
const load=o=>{if(o&&typeof o==="object")s={...s,...o}};
try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}};
const price=x=>x.free?"免費":x.p!=null?`${x.pl?x.pl+" 至 ":""}${x.p} 元/時`:x.fee?"費率見說明":"費率不明";
const spaces=x=>x.t?`共 ${x.t} 個車位`:"車位數不明";

// 地圖底圖來自 OpenStreetMap；沒有網路時仍會畫出停車場與步行圈
let lm=null,layer=null,view="";
function map(){
  if(!window.L)return;const d=s.dest,at=[d.lat,d.lng];
  if(!lm){lm=L.map("map",{scrollWheelZoom:false});lm.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(lm)}
  const v=[d.lat,d.lng,s.walk,s.sort,s.ev,s.h24,rows.length].join();
  if(v!==view){view=v;lm.fitBounds(L.latLngBounds([at,...rows.map(x=>[x.lat,x.lng])]).pad(.08),{maxZoom:17,padding:[14,14],animate:false})}
  layer?.remove();layer=L.layerGroup().addTo(lm);
  for(const n of[5,10,15])if(n<=+s.walk){const m=n*80/1.3;L.circle(at,{radius:m,color:"#0a5fb4",weight:2,opacity:.6,fill:n===+s.walk,fillOpacity:.07,interactive:false}).addTo(layer);
    L.marker([d.lat+m/111195,d.lng],{interactive:false,keyboard:false,icon:L.divIcon({className:"ring",html:`${n} 分`,iconSize:[40,18]})}).addTo(layer)}
  L.marker(at,{interactive:false,keyboard:false,zIndexOffset:500,icon:L.divIcon({className:"dest",iconSize:[18,18]})}).addTo(layer);
  rows.forEach((x,i)=>{const on=x.id===s.pick;L.marker([x.lat,x.lng],{alt:`${i+1} ${x.n}`,title:x.n,zIndexOffset:on?1000:-i*10,icon:L.divIcon({className:"pin"+(on?" on":""),html:`<span>${i+1}</span>`,iconSize:[36,36]})}).on("click",()=>choose(i)).addTo(layer)});
}
function choose(i){s.pick=rows[i].id;s.full=s.full.filter(x=>x!==s.pick);draw();const c=rows[i];if(lm&&!lm.getBounds().contains([c.lat,c.lng]))lm.panTo([c.lat,c.lng])}
function draw(){
  rows=core.near(s.dest,lots,{sort:s.sort,walk:+s.walk,ev:s.ev,h24:s.h24});
  if(!rows.some(x=>x.id===s.pick))s.pick=rows.find(x=>!s.full.includes(x.id))?.id??null;
  $("where").textContent=s.dest.n;$("count").textContent=rows.length?rows.total>rows.length?`附近 ${rows.total} 個停車場，列出前 ${rows.length} 個`:`附近 ${rows.total} 個停車場`:"附近沒有符合的停車場";
  $("list").innerHTML=rows.map((x,i)=>`<li><button data-i="${i}" aria-pressed="${x.id===s.pick}"><i>${i+1}</i><b>${esc(x.n)}</b><strong>${x.w} 分</strong><span>${esc(price(x))}，${spaces(x)}${x.cust?"，限顧客":""}${x.ev?`，充電 ${x.ev} 位`:""}${x.h24?"，24 小時":x.h?"，"+esc(x.h):""}${s.full.includes(x.id)?"，已略過":""}</span><span>${esc(x.a)}</span>${x.id===s.pick&&x.fee?`<span>${esc(x.fee)}</span>`:""}${x.id===s.pick&&x.osm?"<span>資料來自地圖標示，是否開放與費率請以現場為準。</span>":""}</button></li>`).join("")||`<li class="none">可以放寬步行範圍或取消條件，也可以用下方的地圖搜尋。</li>`;
  const t=["指定座標","目前位置"].includes(s.dest.n)?`${s.dest.lat},${s.dest.lng}`:s.dest.n;
  $("more").innerHTML=`在地圖上搜尋「${esc(t)}」附近的真實停車場：<a target="_blank" rel="noopener" href="${esc(core.search(t,"g"))}">Google 地圖</a>、<a target="_blank" rel="noopener" href="${esc(core.search(t,"a"))}">Apple 地圖</a>`;
  $("chips").innerHTML=[...s.recent,...core.places.slice(0,5).map(p=>({n:p[0],lat:p[1],lng:p[2]}))].filter((p,i,a)=>a.findIndex(z=>z.n===p.n&&z.lat===p.lat)===i).slice(0,7).map(p=>`<button data-p="${esc(JSON.stringify(p))}">${esc(p.n)}</button>`).join("");
  const c=rows.find(x=>x.id===s.pick);$("bar").hidden=!c;
  if(c){$("bn").textContent=c.n;$("bi").textContent=`步行約 ${c.w} 分，${price(c)}`;$("go").href=core.drive(c,s.app);$("foot").href=core.foot(s.dest,s.app);$("next").disabled=rows.length<2}
  document.querySelectorAll("#app button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.a===s.app));
  for(const k of["sort","walk"])$(k).value=s[k];for(const k of["ev","h24"])$(k).checked=s[k];
  map();save();
}
function go(p){turn++;s.dest={n:p.n,lat:p.lat,lng:p.lng};s.pick=null;s.full=[];s.q=$("q").value=["目前位置","指定座標"].includes(p.n)?"":p.n;$("sug").hidden=true;$("msg").textContent="";
  if(p.n!=="目前位置")s.recent=[s.dest,...s.recent.filter(r=>r.n!==p.n||r.lat!==p.lat)].slice(0,4);$("q").blur();draw()}
const J={},get=u=>J[u]??=fetch(u).then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{delete J[u];throw e});
// 地標與路名表在第一次點進搜尋欄才下載；門牌與店家只下載用得到的那一份
const loadIdx=()=>Promise.all([get("poi.json").then(j=>{if(!poi.length)poi=core.poi(j)}),get("roads.json").then(j=>{roads=j})]).then(()=>{bad=false},()=>{bad=true});
const resolve=async h=>{const row=(await get(`addr/${h.file}.json`)).find(r=>r[0]===h.dist&&r[1]===h.road);return row&&core.locate(h,row)};
async function find(q){
  const k=core.key(q);if(k.length<2)return[];
  const land=core.pois(q,poi),{hits}=roads?core.route(q,roads):{hits:[]};let addr=[],shop=[];
  const files=new Set(hits.map(h=>h.file));
  if(files.size&&files.size<=2&&hits.length<=40)try{addr=(await Promise.all(hits.map(resolve))).filter(Boolean).sort((a,b)=>a.miss-b.miss)}catch{bad=true}
  else addr=hits.sort((a,b)=>core.cities.indexOf(a.city)-core.cities.indexOf(b.city)).map(h=>({n:h.dist+h.road+(h.L?h.s.slice(h.L):""),k:h.city,h}));
  const lot=core.lots(q,lots),isAddr=addr.length&&(/\d/.test(core.norm(q))||/[路街段道巷]$/.test(k));
  if(!isAddr||!addr.length)try{shop=core.pois(q,core.poi({k:meta.pk||(meta.pk=(await get("poi.json")).k),d:(await get("poi.json")).d,p:await get(`shops/${core.shard(k)}.json`)}),s.dest,8)}catch{}
  if(land[0]?.r===0)shop=shop.filter(x=>x.r); // 已有同名地標時，不列同名店家，避免位置標錯的重複資料
  const sure=land.filter(x=>x.r<3),rest=land.filter(x=>x.r===3),seen=new Set;
  const all=isAddr?[...addr.slice(0,30),...sure,...shop,...lot]:[...sure.filter(x=>!x.r),...shop.filter(x=>!x.r),...sure.filter(x=>x.r),...shop.filter(x=>x.r),...(sure.length?[]:rest),...lot,...addr.slice(0,8)];
  return all.filter(x=>{const z=x.n+x.k.split("，").pop();return!seen.has(z)&&seen.add(z)}).slice(0,isAddr?30:16)}
let turn=0;const options=r=>r.map(p=>`<button type="button" data-p="${esc(JSON.stringify(p))}">${esc(p.n)}<small>${esc(p.k)}</small></button>`).join("");
async function sug(){const t=++turn,r=await find($("q").value);if(t!==turn)return null;
  $("sug").hidden=!r.length;$("sug").innerHTML=options(r);return r}
async function open(p){if(p.h){$("msg").textContent="正在載入門牌資料…";try{p=await resolve(p.h)}catch{p=null}if(!p){$("msg").textContent="門牌資料載入失敗，請再試一次。";return}}go(p)}
$("q").addEventListener("focus",()=>{$("q").select();loadIdx()});
let wait;$("q").addEventListener("input",()=>{s.q=$("q").value;save();clearTimeout(wait);turn++;wait=setTimeout(async()=>{if(!roads||!poi.length)await loadIdx();if(document.activeElement===$("q"))sug()},150)});
// 只有地點代碼時：換算位置，沒有店名就用最近的門牌當標題
async function byCell(p,n,area,other){
  if(!roads)await loadIdx();
  if(!n)try{const c=core.cities.find(c=>area.startsWith(c))||lots.map(x=>[core.dist(x,p),x.a.replace(/臺/g,"台").slice(0,3)]).filter(x=>x[0]<3000&&core.cities.includes(x[1])).sort((a,b)=>a[0]-b[0])[0]?.[1],f=roads?.[c]?.[0];
    if(f!=null)n=core.nearest(p,await get(`addr/${f}.json`))}catch{}
  go({n:n||other||"Google 地圖選的地點",...p});$("msg").textContent="位置是用 Google 地點代碼換算的，通常差一百公尺內，少數地點會差更多。按下方按鈕可以改用正確的店名與地址。"}
// 接收 Google 地圖分享的地點：先用座標，再用門牌，最後用店名（限同一縣市）
async function take(raw,safe){const say=t=>$("msg").textContent=t,g=core.shared(raw),what=g.name||g.addr,from=`Google 地圖給的內容：${(g.text||"").slice(0,120)}`,full=`收到的原始網址：${raw.slice(0,1500)}`;$("sug").hidden=true;
  if(g.p)return go(g.p);
  if(!what&&/^https:\/\/www\.google\.[a-z.]+\/maps\/?$/.test(raw))return say("網址在取代的符號那裡被切斷了。請把捷徑裡「取代文字」的第一格改成兩個英文字母 zz（以 zz 來取代 %），再分享一次。");
  if(!what)return say(g.short?"這是 Google 地圖的短網址，網頁讀不到裡面的地點。請照頁面最下方的步驟，用捷徑從 Google 地圖分享過來，或直接輸入地點名稱。":`這個連結裡沒有單一地點。請回到 Google 地圖的地點頁面，再按一次分享。收到的內容：${raw.slice(0,1500)}`);
  say(`正在找「${what}」…`);if(!roads||!poi.length)await loadIdx();
  if(g.addr&&roads){let a=[];try{a=(await Promise.all(core.street(g.addr,roads).slice(0,8).map(resolve))).filter(Boolean).sort((x,y)=>x.miss-y.miss)}catch{bad=true}
    if(a[0]&&a[0].miss<1e4&&!(g.cell&&a[0].miss>30)){go({...a[0],n:g.name||a[0].n});if(a[0].miss>30)say(`這個門牌的位置是推估的，請對照地圖確認。${from}`);return}}
  // 地址不完整時，用 Google 的地點代碼換算位置，再用最近的門牌或原本的店名當標題
  if(g.cell)return byCell(g.cell,g.name.length>4?g.name:"",g.area,g.area+g.name);
  // 沒有編碼的網址會被 iPhone 從中間切斷：只剩行政區和里名，後面什麼都沒有
  if(!safe&&g.area&&!g.addr&&g.name.length<5&&/^https?:\S*[?&]q=[^&\s]*$/.test(raw)){$("q").value=s.q="";
say(`地點在傳過來的途中被切斷了，只收到「${g.text}」。請在捷徑的「URL 編碼」和「打開 URL」中間，加入「取代文字」動作，以 zz 來取代 %。步驟在頁面最下方。${full}`);return}
  // 用店名找：完整名稱可以取最接近的結果，拆開的片段必須完全同名，否則讓人自己選
  const city=g.area.slice(0,3),names=[g.name,g.name.replace(/\s*[|｜(（].*$/,""),...g.name.split(/[,\s|｜(（）)]+/)].filter((x,i,l)=>x.length>1&&l.indexOf(x)===i);
  let list=[];
  for(const n of names){const f=(await find(n)).filter(x=>!city||x.k.includes(city)),p=core.best(n,f),whole=n===g.name;
    if(p&&(p.r===0||whole&&(n.length>4||!g.area))&&(whole||n.length>3)){await open(p);if(p.r!==0)say(`用最接近的「${p.n}」定位，請對照地圖確認。${from}`);return}
    list.push(...f)}
  // 沒有門牌時，退而求其次用路段中間
  if(g.area&&roads){let a=null,h=null;try{h=core.street(g.area+g.rest,roads)[0];a=h&&await resolve(h)}catch{bad=true}
    if(a){go({...a,n:g.name.split(h.road).pop().trim()||a.n});say(`只找到路名，先用「${a.n}」的中間定位，請對照地圖確認。${from}`);return}}
  list=list.filter((x,i,l)=>l.findIndex(z=>z.n===x.n&&z.k===x.k)===i).slice(0,12);
  if(list.length){$("q").value=s.q=what;say("");$("sug").innerHTML=`<p>不確定是哪一個，請選一個。${esc(from)}<br>${esc(full)}</p>`+options(list);$("sug").hidden=false;return}
  miss(what);$("msg").insertAdjacentText("beforeend",` ${from} ${full}`)}
async function search(){const q=$("q").value.trim();clearTimeout(wait);if(!q){$("msg").textContent="請先輸入地址、地標或店名。";return}
  if(/https?:/i.test(q))return take(q);
  let p=core.parse(q);if(p)return go(p);
  $("msg").textContent="搜尋中…";if(!roads||!poi.length)await loadIdx();
  const f=await sug();if(!f)return;$("msg").textContent="";p=core.best(q,f);if(p)return open(p);
  if(f.length){$("sug").insertAdjacentHTML("afterbegin","<p>有好幾個相符的地點，請選一個，或加上縣市、區名再找。</p>");return}
  miss(q)}
function miss(q){const no=core.noAddr.some(c=>core.norm(q).startsWith(c.slice(0,2)));
  $("msg").innerHTML=`找不到「${esc(q)}」。${no?"宜蘭縣、南投縣、嘉義市與連江縣還沒有門牌資料，請改搜尋附近的地標或店名":"請換個說法，或加上縣市、區名"}，或直接在地圖上找附近停車場：<a target="_blank" rel="noopener" href="${esc(core.search(q,"g"))}">Google 地圖</a>、<a target="_blank" rel="noopener" href="${esc(core.search(q,"a"))}">Apple 地圖</a>`+(bad?" 搜尋資料載入失敗，請再試一次。":"")}
// 有些檢視環境會擋掉表單送出，所以按鈕和 Enter 直接觸發搜尋
$("f").addEventListener("submit",e=>e.preventDefault());
$("find").addEventListener("click",search);
$("q").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();search()}});
for(const i of["sug","chips"])$(i).addEventListener("click",e=>{const b=e.target.closest("[data-p]");if(b)open(JSON.parse(b.dataset.p))});
$("list").addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)choose(+b.dataset.i)});
$("app").addEventListener("click",e=>{if(e.target.dataset.a){s.app=e.target.dataset.a;draw()}});
$("next").addEventListener("click",()=>{if(!s.full.includes(s.pick))s.full.push(s.pick);let n=rows.find(x=>!s.full.includes(x.id));if(!n){s.full=[s.pick];n=rows.find(x=>x.id!==s.pick)}if(n)s.pick=n.id;draw()});
for(const k of["sort","walk"])$(k).addEventListener("change",()=>{s[k]=$(k).value;draw()});
for(const k of["ev","h24"])$(k).addEventListener("change",()=>{s[k]=$(k).checked;draw()});
// 定位只在按下按鈕時讀取，座標不會存到別處，只有地圖底圖會向 OpenStreetMap 下載那一帶的圖片
$("here").addEventListener("click",()=>{const m=t=>$("msg").textContent=t;if(!navigator.geolocation)return m("這個瀏覽器不支援定位，請改輸入地址。");
  m("正在取得位置…");$("here").disabled=true;
  navigator.geolocation.getCurrentPosition(p=>{$("here").disabled=false;const{latitude:lat,longitude:lng,accuracy:acc}=p.coords;go({n:"目前位置",lat:+lat.toFixed(5),lng:+lng.toFixed(5)});
    if(!rows.length&&!core.near(s.dest,lots,{sort:"d",walk:60}).length)m("步行一小時內沒有停車場資料，可以用下方的地圖搜尋。");else if(acc>250)m(`位置只準到約 ${Math.round(acc)} 公尺，距離僅供參考。`)},
   e=>{$("here").disabled=false;m(e.code===1?"沒有定位權限。請到 iPhone「設定」允許 Safari 使用位置，或改輸入地址。":"暫時找不到位置，請再試一次或改輸入地址。")},
   {enableHighAccuracy:true,timeout:12000,maximumAge:0})});
const start=async d=>{load(d);$("q").value=s.q||"";try{const j=await(await fetch("lots.json")).json();lots=j.lots;meta=j}catch{$("msg").textContent="停車場資料載入失敗，請重新整理。"}
  $("demo").hidden=!meta.demo;$("src").textContent=(meta.note||"")+` 版本 ${VER}`;draw();await fresh();arrive()};
// 瀏覽器可能留著舊版檔案：發現新版就重新載入一次，網址後面的地點會保留
async function fresh(){try{
  const v=(await(await Promise.race([fetch("version.txt",{cache:"no-store"}),new Promise((_,x)=>setTimeout(x,2500))])).text()).trim();
  if(!/^\d+$/.test(v)||+v<=+VER||sessionStorage.getItem("ver")===v)return;sessionStorage.setItem("ver",v);
  await fetch(location.pathname,{cache:"reload"});location.reload();await new Promise(()=>{})}catch{}}
// 捷徑會把地點接在網址的 # 後面，讀完就清掉，重新整理才不會又跳回去
function arrive(){
  if(!location.href.includes("#"))return;let h=location.hash.slice(1);history.replaceState(null,"",location.pathname+location.search);
  // 捷徑的「URL 編碼」會保留 :// 和 /，只編碼 ? = & %，所以看有沒有真正的 ? 來判斷要不要還原
  const safe=/maps(?:~|%EF%BD%9E|%E3%80%9C|zz)3F/i.test(h)||/~[0-9A-F]{2}|zz(?:25)?E[0-9A-F]/i.test(h);if(safe)h=h.replace(/(?:~|%EF%BD%9E|%E3%80%9C|[Zz][Zz])(?=[0-9A-F]{2})/g,"%"); // 捷徑把 % 換成 zz，避免 iPhone 切斷網址
  for(let k=0;k<2&&(!/https?:\/\//i.test(h)||!h.includes("?")&&/%3F|%3D/i.test(h));k++)try{const d=decodeURIComponent(h);if(d===h)break;h=d}catch{break}
  h=h.trim();$("paste").hidden=false;$("sug").hidden=true;
  const id=h.match(/^0x([0-9a-f]{15,16})(?![0-9a-f])/i),p=id&&core.cell(id[1]);if(p)return byCell(p,"","","");
  if(h&&!id)return take(h,safe);
  $("msg").textContent=id?"這個地點不在台灣，沒有停車場資料。":"沒有收到地點代碼。請按下方按鈕，貼上捷徑剛才拷貝的地點。"}
// 捷徑會同時把完整網址放進剪貼板；瀏覽器規定要按按鈕才能讀
$("paste").addEventListener("click",async()=>{let t="";try{t=(await navigator.clipboard.readText()).trim()}catch{return void($("msg").textContent="瀏覽器沒有讓網頁讀取剪貼板。請長按上方的搜尋欄選「貼上」，再按「找」。")}
  if(!/^https?:\/\/\S*(google|goo\.gl)/i.test(t))return void($("msg").textContent="剪貼板裡不是 Google 地圖的地點。請回到 Google 地圖，再用捷徑分享一次。");
  $("paste").hidden=true;await take(t,true)});
addEventListener("hashchange",arrive);
$("how").addEventListener("click",e=>{const b=e.target.closest("[data-copy]");if(!b)return;const c=$(b.dataset.copy);navigator.clipboard.writeText(c.textContent).then(()=>{b.textContent="已複製"},()=>getSelection().selectAllChildren(c))});
start();
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
