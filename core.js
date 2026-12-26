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
  norm:s=>s.toLowerCase().replace(/臺/g,"台").replace(/\s/g,""),
  areas:{63000:["台北市","松山 信義 大安 中山 中正 大同 萬華 文山 南港 內湖 士林 北投"],65000:["新北市","板橋 三重 中和 永和 新莊 新店 樹林 鶯歌 三峽 淡水 汐止 瑞芳 土城 蘆洲 五股 泰山 林口 深坑 石碇 坪林 三芝 石門 八里 平溪 雙溪 貢寮 金山 萬里 烏來"]},
  area(code){const[c,d]=core.areas[code.slice(0,5)];return{city:c,dist:d.split(" ")[+code.slice(5)/10-1]+"區"}},
  // 門牌索引每列：[區碼, 路名, "號,緯,經;…", "巷,緯,經;…"]，座標是相對 24.6／121.2 的萬分之一度
  pts:t=>t?t.split(";").map(x=>{const[k,a,b]=x.split(",");return{k,lat:24.6+a/1e4,lng:121.2+b/1e4}}):[],
  addr(q,idx){
    let s=core.norm(q.normalize("NFKC")).replace(/^\d{3,6}(?=\D)/,"").replace(/^台灣/,"").replace(/(\d+)段/g,(m,n)=>("零一二三四五六七八九"[n]||n)+"段").replace(/[,，]/g,"");
    const city=s.match(/^(台北市|新北市)/)?.[1];if(city)s=s.slice(3);
    let dist=null;const dm=s.match(/^(..)區/),all=(core.areas[63000][1]+" "+core.areas[65000][1]).split(" ");if(dm){dist=dm[0];s=s.slice(3)}
    else if(all.includes(s.slice(0,2))&&s.length>4&&!/^.{2,3}[路街]/.test(s)){dist=s.slice(0,2)+"區";s=s.slice(2)}
    s=s.replace(/^[^\d路街道]{1,4}里(?=.)/,"").replace(/^\d+鄰/,"");
    if(s.length<2)return[];
    const base=s.replace(/\d.*$/,""),out=[];let full=0;
    for(const r of idx){const a=core.area(r[0]);if(city&&a.city!==city||dist&&a.dist!==dist)continue;
      const hit=s.startsWith(r[1])?2:r[1].startsWith(base)&&base===s?1:0;if(!hit)continue;
      const L=hit===2?r[1].length:0;full=Math.max(full,L);out.push({r,a,L})}
    return out.filter(x=>x.L===full).map(({r,a,L})=>{
      const rest=L?s.slice(L):"",ln=rest.match(/^(.+?)巷/)?.[1],no=+(rest.match(/^(?:.*?[巷弄])*(\d+)(?![\d巷弄])/)?.[1]||0);
      const N=core.pts(r[2]),V=core.pts(r[3]);let p,miss=0,tail="";
      if(ln){p=V.find(x=>x.k===ln);if(!p)miss=1e4;tail=ln+"巷"}
      else if(no){const c=N.filter(x=>x.k%2===no%2),z=(c.length?c:N).sort((x,y)=>x.k-y.k),h=z.findIndex(x=>x.k>=no);
        const hi=h<0?z.at(-1):z[h],lo=h>0?z[h-1]:hi;
        if(hi){const f=h>0&&hi.k!==lo.k?(no-lo.k)/(hi.k-lo.k):0;p=h>0?{lat:lo.lat+f*(hi.lat-lo.lat),lng:lo.lng+f*(hi.lng-lo.lng)}:hi;miss=h>0?Math.min(no-lo.k,hi.k-no):Math.abs(no-hi.k)}
        tail=no+"號"}
      if(!p){const z=N.length?N:V;p=z[z.length>>1]}
      return p&&{n:a.dist+r[1]+tail,lat:+p.lat.toFixed(5),lng:+p.lng.toFixed(5),k:a.city+(miss>=1e4?"（找不到這條巷，取路段中間）":miss>30?"（門牌為推估）":""),miss}}).filter(Boolean).sort((x,y)=>x.miss-y.miss)},
  find(q,lots,idx=[]){const k=core.norm(q.normalize("NFKC"));if(!k)return[];
    const p=core.places.filter(x=>core.norm(x[0]).includes(k)).map(x=>({n:x[0],lat:x[1],lng:x[2],k:"地標"}));
    const a=core.addr(q,idx);
    const l=lots.filter(x=>core.norm(x.n).includes(k)||!a.length&&core.norm(x.a).includes(k)).map(x=>({n:x.n,lat:x.lat,lng:x.lng,k:x.a}));
    return[...p,...a.slice(0,12),...l].slice(0,14)},
  // 按下「找」時能不能直接決定：地標、唯一結果，或明顯比其他區更符合的門牌
  best(q,f){if(!f.length)return null;if(f[0].k==="地標"||f.length===1)return f[0];
    const a=f.filter(x=>x.miss!=null);if(f[0].miss==null)return null;if(a.length===1)return a[0];
    return a.every(x=>core.dist(x,a[0])<800)||/[號巷]|\d$/.test(q)&&a[0].miss<=10&&a[1].miss>60?a[0]:null},
  near(d,lots,o){
    const r=lots.map(x=>({...x,m:core.dist(d,x)})).map(x=>({...x,w:core.walk(x.m)})).filter(x=>x.w<=o.walk&&(!o.ev||x.ev>0)&&(!o.h24||x.h24));
    const k={d:x=>x.m,p:x=>x.p??1e9,t:x=>-x.t}[o.sort];
    const out=r.sort((a,b)=>k(a)-k(b)||a.m-b.m).slice(0,20);out.total=r.length;return out},
  drive:(x,a)=>a==="a"?`https://maps.apple.com/?daddr=${x.lat},${x.lng}&dirflg=d`:`https://www.google.com/maps/dir/?api=1&destination=${x.lat}%2C${x.lng}&travelmode=driving&dir_action=navigate`,
  foot:(x,a)=>a==="a"?`https://maps.apple.com/?daddr=${x.lat},${x.lng}&dirflg=w`:`https://www.google.com/maps/dir/?api=1&destination=${x.lat}%2C${x.lng}&travelmode=walking`,
  search:(s,a)=>a==="a"?`https://maps.apple.com/?q=${encodeURIComponent(s+" 停車場")}`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s+" 附近停車場")}`
};
if(typeof module!=="undefined")module.exports=core;
