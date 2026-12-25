// 重さを測る画面。専用のリンク(?measure)で、スマホから開いた時だけ読み込む。数字は外へ送らず、この画面に出すだけ
(()=>{
const SEC=15,NAME={before:"前の版",base:"新しい版",rough:"新しい版・粗く"},rows=JSON.parse(sessionStorage.kscRows||"[]"),raf=window.requestAnimationFrame.bind(window),now=()=>performance.now();
let run=null,touch=null,struck=null,ac=null,soundAt=0,gl=null,fences=[],info="",note=[0,1,1],hz=0,frameMarks=[];
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN,pc=(a,p)=>{a=[...a].sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:NaN},f=(x,d=0)=>isFinite(x)?x.toFixed(d):"—";
// 画面そのものの速さ(ゲームが動く前に測る)
{let a=[],p=0;const g=s=>{if(p&&s>p)a.push(s-p);p=s;if(a.length<60)raf(g);else hz=Math.round(1000/pc(a,.4))};raf(g)}
// 1コマごと: 間隔と、計算にかかった時間
let last=0,lastT=-1;      // 1回の描画で2回以上呼ばれるので、同じ時刻(t)の分は1コマにまとめる
window.requestAnimationFrame=cb=>raf(t=>{
  const s=now();
  for(;fences.length&&gl.getSyncParameter(fences[0].k,gl.SYNC_STATUS)===gl.SIGNALED;){const x=fences.shift();gl.deleteSync(x.k);if(run&&run.on){run.wait.push(s-x.end);if(x.hand)run.hand.push(s-x.hand);if(x.hit)run.hit.push(s-x.hit)}}
  cb(t);const e=now();      // 合図のコマは、この外(触れた瞬間)で動くこともある
  if(run&&run.on){if(t!==lastT||!run.cpu.length){run.cpu.push(e-s);if(last)run.gap.push(s-last);last=s}else run.cpu[run.cpu.length-1]+=e-s}else last=0;
  lastT=t;
  const o={end:e};for(const [k,at] of frameMarks){if(k===0)o.hand=at;else{o.hit=at;if(soundAt&&run&&run.on)run.sound.push(soundAt-at)}}
  frameMarks=[];soundAt=0;
  if((o.hand||o.hit)&&fences.length<8){gl=gl||document.getElementById("c").getContext("webgl2");if(gl){o.k=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();if(o.k)fences.push(o)}}
});
// 触れた時刻 → ゲームが受け取った → 当たった
addEventListener("touchstart",e=>{if(e.target.id!=="c")return;const n=now(),t=e.timeStamp;touch=t>0&&n-t>=0&&n-t<1000?t:n;if(run&&run.on)run.event.push(n-touch)},{capture:true,passive:true});
window.kscMark=k=>{if(k===9){if(run&&run.on)run.ticks++;return}if(k===1){if(struck){frameMarks.push([1,struck]);struck=null}return}if(run&&run.on)k===0?run.now++:run.late++;if(k===0&&touch){struck=touch;frameMarks.push([0,touch])}touch=null};
window.kscNote=s=>{note=s.split(",").map(Number)};
// 音を鳴らす命令の時刻
if(window.AudioBufferSourceNode){const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(w,...a){ac=this.context;if(!soundAt)soundAt=now()+Math.max(0,((w||0)-ac.currentTime)*1000);return w===undefined?o.call(this):o.call(this,w,...a)}}
const outLag=()=>ac?((ac.baseLatency||0)+(ac.outputLatency||0))*1000:NaN;
const css=document.createElement("style");css.textContent=`
#mt{position:fixed;z-index:4;left:calc(8px + env(safe-area-inset-left));right:calc(8px + env(safe-area-inset-right));top:calc(6px + env(safe-area-inset-top));background:rgba(8,10,14,.94);border:1px solid #3a4250;border-radius:12px;padding:8px 12px;font:13px/1.35 -apple-system,"Noto Sans JP",sans-serif;color:#f2ebdb;max-height:calc(100% - 20px);overflow:auto}
#mt.run{left:50%;right:auto;transform:translateX(-50%);padding:6px 16px;font-size:16px;pointer-events:none;white-space:nowrap}#mt.run .p,#mt:not(.run) .r{display:none}
#mt table{border-collapse:collapse;width:100%;margin:5px 0;font-variant-numeric:tabular-nums}#mt td,#mt th{border-bottom:1px solid #2a313c;padding:4px 4px;text-align:right;font-weight:400}#mt th{color:#b9b3a6;font-size:11px;line-height:1.25;vertical-align:bottom}#mt td:first-child,#mt th:first-child{text-align:left}#mt td{font-size:14px;white-space:nowrap}
#mt .h{display:flex;justify-content:space-between;align-items:center;gap:10px}#mt tr.on td{background:#26303d}#mt button{font:14px sans-serif;color:#fff;background:#e8590c;border:0;border-radius:8px;padding:9px 6px;min-width:170px}#mt small{color:#b9b3a6;font-size:11px;display:block}body.meter #full{display:none!important}`;document.head.appendChild(css);
const box=document.createElement("div");box.id="mt";
// 1つ終わるたびに覚えておき、版が変わる時はページを読み直す。前→新→新→新→前 の順なので、熱くなった影響は両方に同じだけ乗る
const kind=()=>plan[rows.length];
function mean(k,c){const v=rows.filter((r,i)=>plan[i]===k).map(r=>parseFloat(r[c])).filter(isFinite);return v.length?f(avg(v),c===2?1:0):"—"}
function draw(){
  const n=rows.length,all=n>=plan.length,ios=(navigator.userAgent.match(/OS (\d+[_\d]*)/)||navigator.userAgent.match(/Android ([\d.]+)/)||[])[1]||"?";
  box.className="";box.innerHTML=`<div class="p"><div class="h"><b>${all?"測り終わりました。この画面の写真を送ってください":`前の版と新しい版を比べます。ボタンを押して、${SEC}秒間たたいてください(${n}/${plan.length})`}</b><button>${all?"もう一度測る":"次を測る: "+NAME[kind()]}</button></div>
<table><tr><th>版</th><th>コマ/秒<br>平均</th><th>コマ/秒<br>遅い時</th><th>計算<br>ミリ秒</th><th>描き待ち<br>※</th><th>触れて→<br>手が動く※</th><th>触れて→<br>当たる絵※</th><th>触れて→<br>音※</th><th>待たされた<br>タップ</th><th>描く<br>横の点</th></tr>
${plan.map((k,i)=>`<tr${i===n?' class="on"':""}><td>${i+1} ${NAME[k]}</td>${(rows[i]||Array(9).fill("—")).map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</table>
<small>${all?`まとめ(前 → 新): コマ/秒 ${mean("before",0)} → ${mean("base",0)} / 遅い時 ${mean("before",1)} → ${mean("base",1)} / 計算 ${mean("before",2)} → ${mean("base",2)} / 描き待ち ${mean("before",3)} → ${mean("base",3)}。`:""}※は推定(ミリ秒)。イヤホンの遅れは入らないことがあります。画面 ${hz}Hz / OS ${ios.replace(/_/g,".")} / この画面で遊んだ分は保存されません</small></div><div class="r"></div>`;
  box.querySelector("button").addEventListener("click",()=>{if(all){sessionStorage.removeItem("kscRows");sessionStorage.removeItem("kscStep");location.reload()}else start(kind())});
}
function start(k){
  if(run||!window.unity)return;unity.SendMessage("Phone","Mode",k==="rough"?k:"base");run={k,on:false,cpu:[],gap:[],wait:[],hand:[],hit:[],sound:[],event:[],now:0,late:0,ticks:0};last=0;touch=struck=null;box.className="run";const r=box.querySelector(".r"),name=NAME[k];let left=SEC+1;
  const tick=()=>{if(left===SEC){run.on=true}if(left<=0){finish();return}r.textContent=left>SEC?`${name}: 用意…`:`${name}: たたいてください  あと ${left}秒`;left--;setTimeout(tick,1000)};tick();
}
function finish(){
  const r=run;run=null;const s=avg(r.sound)+(outLag()||0),n=r.now+r.late,w=document.getElementById("c").width*(r.k==="before"?note[1]:1);
  rows.push([f(1000/avg(r.gap)),f(1000/pc(r.gap,.95)),f(avg(r.cpu),1),f(avg(r.wait)),f(avg(r.hand)),f(avg(r.hit)),f(s),n?`${r.late}/${n}`:"—",f(w)]);sessionStorage.kscRows=JSON.stringify(rows);
  if(rows.length<plan.length){sessionStorage.kscStep=rows.length;if((kind()==="before")!==(r.k==="before")){box.className="run";box.querySelector(".r").textContent="もう一方の版を読み込みます…";setTimeout(()=>location.reload(),600);return}}
  draw();
}
window.meterReady=()=>{document.body.classList.add("meter");document.body.appendChild(box);unity.SendMessage("Phone","Mode","base");draw();setTimeout(()=>run||draw(),1500)};
})();
