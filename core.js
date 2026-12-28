// 純計算：距離、篩選、地圖連結、座標解析
const core={
  places:[["台北101",25.0339,121.5645],["台北車站",25.0478,121.5170],["西門町",25.0421,121.5081],["士林夜市",25.0880,121.5241],["國父紀念館",25.0400,121.5602],["中正紀念堂",25.0346,121.5218],["松山文創園區",25.0438,121.5606],["華山1914文創園區",25.0441,121.5294],["大安森林公園",25.0297,121.5358],["台北小巨蛋",25.0515,121.5499],["南港展覽館",25.0553,121.6171],["饒河街夜市",25.0509,121.5775],["國立故宮博物院",25.1024,121.5485],["美麗華百樂園",25.0835,121.5571],["公館商圈",25.0147,121.5342],["松山機場",25.0633,121.5518],["行天宮",25.0631,121.5339],["臺大醫院",25.0408,121.5188],["臺北榮民總醫院",25.1201,121.5202],["台北市立動物園",24.9983,121.5810],["板橋車站",25.0143,121.4637],["新北市政府",25.0120,121.4655],["淡水老街",25.1697,121.4400],["碧潭風景區",24.9573,121.5363],["三峽老街",24.9341,121.3703],["九份老街",25.1099,121.8452]],
  dist(a,b){const r=Math.PI/180,x=(b.lng-a.lng)*r*Math.cos((a.lat+b.lat)/2*r),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371000},
  // 直線距離乘 1.3 估實際路程，每分鐘走 80 公尺
  walk:m=>Math.max(1,Math.round(m*1.3/80)),
  parse(s){
    try{s=decodeURIComponent(s)}catch{}
    const m=s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/)||s.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{2,3}\.\d+)/);
    if(!m)return null;const lat=+m[1],lng=+m[2];
    return lat>21&&lat<27&&lng>117&&lng<123?{n:"指定座標",lat,lng}:null},
  // Google 地點代碼（ftid 前半段）是 S2 格子編號，可換算成位置；多數地點誤差約一百公尺內
  cell(hex){
    const id=BigInt("0x"+hex.padStart(16,"0")),face=Number(id>>61n),P=[[0,1,3,2],[0,2,3,1],[3,2,0,1],[3,1,0,2]],M=[1,0,0,3];if(face>5)return null;
    let o=face&1,i=0,j=0;for(let k=0;k<30;k++){const q=Number(id>>BigInt(59-2*k)&3n),ij=P[o][q];i=i*2+(ij>>1);j=j*2+(ij&1);o^=M[q]}
    const f=t=>{const s=(t+.5)/2**30;return s>=.5?(4*s*s-1)/3:(1-4*(1-s)**2)/3},u=f(i),v=f(j),
      [x,y,z]=[[1,u,v],[-u,1,v],[-u,-v,1],[-1,-v,-u],[v,-1,-u],[v,u,-1]][face],d=180/Math.PI,lat=+(Math.atan2(z,Math.hypot(x,y))*d).toFixed(5),lng=+(Math.atan2(y,x)*d).toFixed(5);
    return lat>21&&lat<27&&lng>117&&lng<123?{lat,lng}:null},
  // 從門牌索引找最近的門牌，給只有座標的地點一個看得懂的名稱
  nearest(p,rows){let b=null,m=300;for(const r of rows)for(const x of core.pts(r[2])){if(Math.abs(x.lat-p.lat)>.003)continue;const d=core.dist(p,x);if(d<m){m=d;b=r[0]+r[1]+x.k+"號附近"}}return b},
  // 拆解 Google 地圖分享出來的網址或文字：座標、店名、地址；拿不到的部分留空
  shared(raw){
    const dec=s=>{for(let k=0;k<3;k++,s=s.replace(/%[0-9a-f]{0,2}$/i,""))try{return decodeURIComponent(s)}catch{}return s},url=/https?:/i.test(raw);
    let u=raw;if(/[?&]continue=/.test(u))u=dec(u.match(/[?&]continue=([^&]+)/)[1]);
    const pick=url?u.match(/[?&](?:q|query|daddr|destination)=(.*?)(?=[&#](?:ftid|entry|lucs|g_\w+|hl|gl|source|shorturl|skid|cid|ll|z|t|um|ie|sa|data|query_place_id|travelmode|dir_action|dirflg|origin|saddr)=|[\n"<>]|\s+https?:|$)/)?.[1]??u.match(/\/maps\/(?:place|search)\/([^/@?#]+)/)?.[1]??u.match(/\/maps\/dir\/(?:[^/@?#]*\/)*?([^/@?#]+)\/?(?:@|\?|#|data=|$)/)?.[1]:raw,dir=/\/maps\/dir\//.test(u),extra=url&&pick?raw.replace(/https?:\S+/gi,"\n").split("\n").map(x=>x.trim()).filter(x=>x&&!/%[0-9a-f]{2}|&\w+=/i.test(x))[0]||"":"";
    const text=((extra&&!dec(pick||"").replace(/\+/g," ").includes(extra)?extra+", ":"")+dec((pick||raw).replace(/\+/g," "))).replace(/https?:\S+/g,"").replace(/\s+/g," ").trim(),p=core.parse(dir?u.replace(/@.*$/,""):u);
    const id=(u+" "+dec(u)).match(/0x([0-9a-f]{15,16})[:%]/i)?.[1],cell=!dir&&id?core.cell(id):null;
    if(!text)return{p:p||cell&&{n:"指定座標",...cell},name:"",addr:"",area:"",short:!p&&/goo\.gl/.test(raw)};
    if(core.parse(text))return{p:core.parse(text),name:"",addr:"",area:""};
    const t=text.normalize("NFKC").replace(/臺/g,"台"),
      city=core.cities.filter(c=>t.includes(c)).sort((a,b)=>t.indexOf(a)-t.indexOf(b))[0]||"",
      num="(?:\\d+(?:[之-]\\d+)*\\s*號(?:\\s*之\\d+)?|(?<=[路街段道巷弄]\\s*)\\d+(?:[之-]\\d+)*(?![\\d之\\s-]*[巷弄號]|\\d))",
      // 縣市在前（中間可能夾著里名和空格），或街道在前、縣市在後
      m=city&&(t.match(new RegExp(`(?:\\d{3,6}\\s*)?(?:台灣\\s*)?(${city}\\s*(?:[\\u4e00-\\u9fff]{1,3}?[區鄉鎮市])?[^,，]{0,30}?${num})`))),
      road=!m&&t.match(new RegExp(`([\\u4e00-\\u9fff]{1,8}(?:路|街|大道)(?:[一二三四五六七八九十\\d]段)?(?:\\d+巷)?(?:\\d+弄)?\\s*${num})`)),
      dist=city?(t.match(new RegExp(`${city}\\s*([\\u4e00-\\u9fff]{1,3}?[區鄉鎮市])`))||t.replace(city," ").match(/(?:^|[\s,，])([\u4e00-\u9fff]{1,3}[區鄉鎮市])(?=[\s,，]|$)/))?.[1]||"":"",area=city+dist;
    const bare=s=>area?s.replace(new RegExp(`(?:\\d{3,6}\\s*)?(?:台灣\\s*)?${city}\\s*${dist}`),",").replace(city,",").replace(dist||city,",").replace(/(^|[\s,，])\d{3,6}(?=[\s,，]|$)/g,"$1"):s;
    const name=(m?t.replace(m[0],","):bare(road?t.replace(road[0],","):t)).replace(/^[\s,，]*(?:(?:B|地下)?\d*[一二三四五六七八九十]*\s*(?:樓|F(?![a-z]))(?:之\d+)?[\s,，]*)+/i,"").replace(/[\s,，]+(?:台灣|Taiwan)[\s,，]*$/i,"").replace(/^[\s,，]+|[\s,，]+$/g,"").replace(/\s*[,，][\s,，]*/g,", ");
    const addr=m?m[1].replace(/\s/g,""):road?area+road[1].replace(/\s/g,""):"";
    return{p:p&&{...p,n:name||p.n},cell,name,addr,area,text,rest:bare(t).replace(/^[\s,，]+/,"")}},
  norm:s=>s.normalize("NFKC").toLowerCase().replace(/臺/g,"台").replace(/\s/g,""),
  // 座標以相對 21.8／118 的萬分之一度儲存
  at:(a,b)=>({lat:+(21.8+a/1e4).toFixed(5),lng:+(118+b/1e4).toFixed(5)}),
  noAddr:["宜蘭縣","南投縣","嘉義市","連江縣"],
  cities:["台北市","新北市","基隆市","桃園市","新竹市","新竹縣","苗栗縣","台中市","彰化縣","南投縣","雲林縣","嘉義市","嘉義縣","台南市","高雄市","屏東縣","宜蘭縣","花蓮縣","台東縣","澎湖縣","金門縣","連江縣"],
  // 門牌索引每列：[行政區, 路名, "號,緯,經;…", "巷,緯,經;…"]
  pts:t=>t?t.split(";").map(x=>{const[k,a,b]=x.split(",");return{k,...core.at(+a,+b)}}):[],
  // 拆解地址，並從路名表 {縣市:[檔號,{行政區:"路,路"}]} 找出可能的路段
  route(q,roads){
    let s=core.norm(q).replace(/^\d{3,6}(?=\D)/,"").replace(/^台灣(?!大道)/,"").replace(/(\d+)段/g,(m,n)=>("零一二三四五六七八九"[n]||n)+"段").replace(/[,，]/g,"");
    let city=core.cities.find(c=>s.startsWith(c));if(city)s=s.slice(3);
    else{const c=core.cities.filter(c=>s.startsWith(c.slice(0,2))&&/^.{2}.{1,3}[區鄉鎮市]./.test(s)&&Object.keys(roads[c]?.[1]||{}).some(d=>s.startsWith(d,2)));if(c.length===1){city=c[0];s=s.slice(2)}}
    const find=(s,dist)=>{const out=[];let full=0;const base=s.replace(/\d.*$/,"");if(s.length<2)return out;
      for(const c in roads){if(city&&c!==city)continue;const[file,D]=roads[c];
        for(const d in D){if(dist&&d!==dist)continue;if(typeof D[d]==="string")D[d]=D[d].split(",");
          for(const r of D[d]){const hit=s.startsWith(r)?r.length:base===s&&r.startsWith(s)?0:-1;if(hit<0||hit<full)continue;full=hit;out.push({city:c,file,dist:d,road:r,L:hit,s})}}}
      return out.filter(x=>x.L===full)};
    const ds=new Set;for(const c in roads)if(!city||c===city)for(const d in roads[c][1])ds.add(d);
    const cut=s=>s.replace(/^[^\d路街道]{1,4}[里村](?=.)/,"").replace(/^\d+鄰/,"");
    let dist=[...ds].filter(d=>s.startsWith(d)).sort((a,b)=>b.length-a.length)[0],hits;
    if(dist)hits=find(cut(s.slice(dist.length)),dist);
    else{hits=find(s);if(!hits.length||hits[0].L===0){const d=[...ds].find(d=>d.length>2&&s.startsWith(d.slice(0,-1))&&s.length>d.length);if(d){const h=find(cut(s.slice(d.length-1)),d);if(h.length)hits=h}}if(!hits.length)hits=find(cut(s))}
    return{city,hits}},
  // 行政區和路名之間可能夾著里名或別的字，逐字往後找到路名為止
  street(q,roads){const s=core.norm(q),m=s.match(/^(..[市縣])(.{1,3}?[區鄉鎮市])?/),head=m?.[0]||"",rest=s.slice(head.length);
    for(let i=0;i<Math.min(9,rest.length-1);i++){const h=core.route(head+rest.slice(i),roads).hits.filter(x=>x.L>1);if(h.length)return h}return[]},
  // 路段加門牌算出座標；row 是門牌索引的一列
  locate({city,dist,road,L,s},row){
    const rest=L?s.slice(L):"",ln=rest.match(/^(.+?)巷/)?.[1],no=+(rest.match(/^(?:.*?[巷弄])*(\d+)(?![\d巷弄])/)?.[1]||0);
    const N=core.pts(row[2]),V=core.pts(row[3]);let p,miss=0,tail="";
    if(ln){p=V.find(x=>x.k===ln);if(!p)miss=1e4;tail=ln+"巷"}
    else if(no){const c=N.filter(x=>x.k%2===no%2),z=(c.length?c:N).sort((x,y)=>x.k-y.k),h=z.findIndex(x=>x.k>=no);
      const hi=h<0?z.at(-1):z[h],lo=h>0?z[h-1]:hi;
      if(hi){const f=h>0&&hi.k!==lo.k?(no-lo.k)/(hi.k-lo.k):0;p=h>0?{lat:lo.lat+f*(hi.lat-lo.lat),lng:lo.lng+f*(hi.lng-lo.lng)}:hi;miss=h>0?Math.min(no-lo.k,hi.k-no):Math.abs(no-hi.k)}
      tail=no+"號"}
    if(!p){const z=N.length?N:V;p=z[z.length>>1]}
    return p&&{n:dist+road+tail,lat:+p.lat.toFixed(5),lng:+p.lng.toFixed(5),k:city+(miss>=1e4?"（找不到這條巷，取路段中間）":miss>30?"（門牌為推估）":""),miss}},
  // 地標表 {k:[類別], d:[行政區], p:["名稱|緯|經|類別|行政區"]}
  poi(j){return j.p.map(x=>{const[n,a,b,k,d]=x.split("|");return{n,q:core.norm(n),...core.at(+a,+b),k:j.k[k]+"，"+j.d[d],d:j.d[d]}})},
  // 店家分成 512 個小檔，依名稱前兩個字決定
  shard:k=>(k.charCodeAt(0)*31+(k.charCodeAt(1)||0))%512,
  // 完全相同、開頭相同、包含、拆成兩段都符合（例如「左營高鐵站」「花蓮夜市」），依序給分
  score(k,x){
    if(x.q===k)return 0;if(x.q.startsWith(k))return 1;if(x.q.includes(k))return 2;
    const t=x.d+x.q;for(let i=2;i<=k.length-2;i++)if(t.includes(k.slice(0,i))&&x.q.includes(k.slice(i)))return 3;return 9},
  key:q=>core.norm(q).replace(/火車站$/,"車站").replace(/^(..)高鐵(站|車站)?$/,"高鐵$1站").replace(/^(.+)捷運站$/,"捷運$1站").replace(/附近?的?停車場?$/,""),
  pois(q,list,near,max=8){
    const k=core.key(q);if(k.length<2)return[];const out=[];
    list.forEach((x,i)=>{const r=core.score(k,x);if(r<9)out.push({...x,r,i:near?core.dist(near,x):i+(x.q.length>10?1e6:0)})});
    return out.sort((a,b)=>a.r-b.r||a.i-b.i).slice(0,max).map(({n,lat,lng,k,r})=>({n,lat,lng,k,r}))},
  lots(q,lots,max=5){const k=core.norm(q);if(k.length<2)return[];const out=[];
    for(const x of lots){x.q??=core.norm(x.n);if(x.q.includes(k)&&out.push({n:x.n,lat:x.lat,lng:x.lng,k:"停車場，"+x.a.slice(0,14),r:x.q===k?0:2})>=max)break}return out},
  // 按下「找」時能不能直接決定：唯一結果、名稱完全相同，或明顯比其他區更符合的門牌
  best(q,f){if(!f.length)return null;if(f.length===1)return f[0];
    const e=f.filter(x=>x.r===0);if(e.length&&e.every(x=>core.dist(x,e[0])<800))return e[0];if(e.length)return null;
    const a=f.filter(x=>x.miss!=null);if(f[0].miss==null)return null;if(a.length===1)return a[0];
    return a.every(x=>core.dist(x,a[0])<800)||/[號巷]|\d$/.test(q)&&a[0].miss<=10&&a[1].miss>60?a[0]:null},
  near(d,lots,o){
    const r=lots.filter(x=>Math.abs(x.lat-d.lat)<.05&&Math.abs(x.lng-d.lng)<.05).map(x=>({...x,m:core.dist(d,x)})).map(x=>({...x,w:core.walk(x.m)})).filter(x=>x.w<=o.walk&&(!o.ev||x.ev>0)&&(!o.h24||x.h24));
    const k={d:x=>x.m,p:x=>x.free?0:x.p??1e9,t:x=>-(x.t||0)}[o.sort];
    const out=r.sort((a,b)=>k(a)-k(b)||a.m-b.m).slice(0,20);out.total=r.length;return out},
  drive:(x,a)=>a==="a"?`https://maps.apple.com/?daddr=${x.lat},${x.lng}&dirflg=d`:`https://www.google.com/maps/dir/?api=1&destination=${x.lat}%2C${x.lng}&travelmode=driving&dir_action=navigate`,
  foot:(x,a)=>a==="a"?`https://maps.apple.com/?daddr=${x.lat},${x.lng}&dirflg=w`:`https://www.google.com/maps/dir/?api=1&destination=${x.lat}%2C${x.lng}&travelmode=walking`,
  search:(s,a)=>a==="a"?`https://maps.apple.com/?q=${encodeURIComponent(s+" 停車場")}`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s+" 附近停車場")}`
};
if(typeof module!=="undefined")module.exports=core;
