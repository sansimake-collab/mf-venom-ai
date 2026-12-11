const $ = id => document.getElementById(id);
const state = { mode:"forex", running:false, candles:[], timer:120, timerId:null, scanId:null, lastKey:"", currentSignal:null };
const savedKey = localStorage.getItem("mfv_api_key") || "";
$("apiKey").value = savedKey;
const history = JSON.parse(localStorage.getItem("mfv_history") || "[]");

function setStatus(msg, live="พร้อมใช้งาน"){ $("status").textContent=msg; $("liveLabel").textContent=live; }
function formatTime(s){ return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); }
function startTimer(seconds=Number($("expiry").value)){ clearInterval(state.timerId); state.timer=seconds; $("timer").textContent=formatTime(state.timer); state.timerId=setInterval(()=>{state.timer=Math.max(0,state.timer-1);$("timer").textContent=formatTime(state.timer);if(state.timer===0)clearInterval(state.timerId)},1000); }
async function notify(title, body){
  if(!("Notification" in window) || Notification.permission!=="granted") return;
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title,{body,icon:"./assets/icon-192.png",badge:"./assets/icon-192.png"});
        return;
      }
    }
    new Notification(title,{body,icon:"./assets/icon-192.png"});
  } catch(e) { console.warn("Notification unavailable",e); }
}
async function requestNotify(){ if(!("Notification" in window)){alert("เบราว์เซอร์นี้ไม่รองรับ Notification");return;} const p=await Notification.requestPermission(); alert(p==="granted"?"เปิดการแจ้งเตือนแล้ว":"ยังไม่ได้รับอนุญาตแจ้งเตือน"); }
function ema(a,n){let k=2/(n+1),v=a.slice(0,n).reduce((x,y)=>x+y,0)/n;for(let i=n;i<a.length;i++)v=a[i]*k+v*(1-k);return v;}
function rsi(a,n=14){const d=[];for(let i=1;i<a.length;i++)d.push(a[i]-a[i-1]);const x=d.slice(-n);let up=0,down=0;x.forEach(v=>{if(v>0)up+=v;else down-=v});if(!down)return 100;return 100-100/(1+up/n/(down/n));}
function analyze(c){
  if(c.length<60) throw new Error("ข้อมูลแท่งเทียนไม่เพียงพอ (ต้องมีอย่างน้อย 60 แท่ง)");
  const close=c.map(x=>x.close), e9=ema(close,9),e21=ema(close,21),e50=ema(close,50),rv=rsi(close);
  const macdSeries=[]; for(let i=26;i<=close.length;i++){const a=close.slice(0,i);macdSeries.push(ema(a,12)-ema(a,26));}
  const macd=ema(close,12)-ema(close,26), sig=ema(macdSeries,Math.min(9,macdSeries.length)),hist=macd-sig;
  const last5=c.slice(-5),green=last5.filter(x=>x.close>x.open).length,red=last5.filter(x=>x.close<x.open).length;
  const last20=close.slice(-20),mean=last20.reduce((a,b)=>a+b,0)/20,sd=Math.sqrt(last20.reduce((s,v)=>s+(v-mean)**2,0)/20);
  let buy=0,sell=0,br=[],sr=[];
  if(e9>e21){buy+=20;br.push("EMA 9 เหนือ EMA 21");}else{sell+=20;sr.push("EMA 9 ใต้ EMA 21");}
  if(e21>e50){buy+=20;br.push("แนวโน้ม EMA ระยะกลางเป็นขาขึ้น");}else{sell+=20;sr.push("แนวโน้ม EMA ระยะกลางเป็นขาลง");}
  if(rv>=52&&rv<=68){buy+=15;br.push("RSI สนับสนุนแรงซื้อ");} if(rv>=32&&rv<=48){sell+=15;sr.push("RSI สนับสนุนแรงขาย");}
  if(hist>0){buy+=15;br.push("MACD histogram เป็นบวก");}else{sell+=15;sr.push("MACD histogram เป็นลบ");}
  if(green>=4){buy+=15;br.push("แท่ง 5 แท่งล่าสุดเขียวอย่างน้อย 4 แท่ง");}if(red>=4){sell+=15;sr.push("แท่ง 5 แท่งล่าสุดแดงอย่างน้อย 4 แท่ง");}
  if(close.at(-1)>mean&&close.at(-1)<mean+2*sd){buy+=15;br.push("ราคาอยู่เหนือเส้นกลาง Bollinger");}
  if(close.at(-1)<mean&&close.at(-1)>mean-2*sd){sell+=15;sr.push("ราคาอยู่ใต้เส้นกลาง Bollinger");}
  const gap=Math.abs(buy-sell);let direction="WAIT",score=Math.max(buy,sell),reasons=["คะแนนไม่ถึงเกณฑ์หรือสัญญาณขัดแย้งกัน","รอแท่งเทียนยืนยัน"];
  if(buy>=90&&buy>sell&&gap>=25){direction="BUY";score=buy;reasons=br;}
  if(sell>=90&&sell>buy&&gap>=25){direction="SELL";score=sell;reasons=sr;}
  return {direction,score,reasons,rsi:rv,trend:e9>e21&&e21>e50?"ขาขึ้น":e9<e21&&e21<e50?"ขาลง":"ผสม",price:close.at(-1)};
}
async function fetchCandles(){
  const key=$("apiKey").value.trim();if(!key)throw new Error("กรุณาใส่ Twelve Data API Key");
  const sym=$("symbol").value,interval=$("interval").value;
  const url=`https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(sym)}&interval=${interval}&outputsize=120&timezone=UTC&apikey=${encodeURIComponent(key)}`;
  const res=await fetch(url);if(!res.ok)throw new Error("เชื่อมต่อ API ไม่สำเร็จ: HTTP "+res.status);
  const data=await res.json();if(data.status==="error"||!data.values)throw new Error(data.message||"ไม่พบข้อมูลแท่งเทียน");
  return data.values.reverse().map(v=>({time:v.datetime,open:+v.open,high:+v.high,low:+v.low,close:+v.close}));
}
function renderChart(c){
  const canvas=$("chart"),ctx=canvas.getContext("2d"),w=canvas.clientWidth,h=190,dpr=window.devicePixelRatio||1;
  canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
  if(!c.length){ctx.fillStyle="#8fa2bd";ctx.fillText("รอข้อมูลราคา",12,25);return;}
  const data=c.slice(-55),minV=Math.min(...data.map(x=>x.low)),maxV=Math.max(...data.map(x=>x.high)),range=maxV-minV||1;
  ctx.strokeStyle="#263750";ctx.lineWidth=1;for(let i=1;i<4;i++){let y=h*i/4;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  const step=w/data.length,cw=Math.max(2,step*.55);
  data.forEach((v,i)=>{const x=i*step+step/2,yo=h-(v.open-minV)/range*(h-16)-8,yc=h-(v.close-minV)/range*(h-16)-8,yh=h-(v.high-minV)/range*(h-16)-8,yl=h-(v.low-minV)/range*(h-16)-8;const up=v.close>=v.open;ctx.strokeStyle=up?"#25d695":"#ff6475";ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.moveTo(x,yh);ctx.lineTo(x,yl);ctx.stroke();ctx.fillRect(x-cw/2,Math.min(yo,yc),cw,Math.max(1,Math.abs(yc-yo)));});
}
function render(a,c){
  $("direction").textContent=a.direction;$("direction").className="direction "+a.direction.toLowerCase();
  $("score").textContent=a.score;$("meterFill").style.width=a.score+"%";$("lastPrice").textContent=a.price;
  $("rsi").textContent=a.rsi.toFixed(1);$("trend").textContent=a.trend;$("signalTime").textContent=new Date().toLocaleTimeString("th-TH");
  $("reasons").innerHTML=a.reasons.map(x=>`<li>${x}</li>`).join("");$("chartLabel").textContent=$("symbol").value+" • "+$("interval").selectedOptions[0].text;
  renderChart(c);
  const k=a.direction+":"+c.at(-1).time;
  if(a.direction!=="WAIT"&&k!==state.lastKey){state.lastKey=k;startTimer();notify("MF VENOM AI: "+a.direction,`${$("symbol").value} • คะแนน ${a.score}/100 • อายุสัญญา ${$("expiry").selectedOptions[0].text}`);}
  state.currentSignal={...a,time:new Date().toISOString(),symbol:$("symbol").value,interval:$("interval").value};
}
async function scanOnce(){
  if(state.mode==="otc"){setStatus("OTC ยังไม่มีฟีดราคาที่ตรวจสอบได้ — ไม่ออกสัญญาณ","รอข้อมูล OTC");$("direction").textContent="WAIT";$("direction").className="direction wait";$("score").textContent="--";$("reasons").innerHTML="<li>ต้องเชื่อมต่อฟีด OTC ที่ตรงกับ IQ Option ก่อน</li>";return;}
  setStatus("กำลังดึงข้อมูลราคา…","กำลังสแกน");
  try{const c=await fetchCandles();const a=analyze(c);state.candles=c;render(a,c);setStatus("อัปเดตข้อมูลสำเร็จ • "+c.at(-1).time+" UTC","ออนไลน์");}
  catch(e){setStatus(e.message,"มีปัญหาการเชื่อมต่อ");throw e;}
}
function startScan(){if(state.running)return;state.running=true;$("scanBtn").disabled=true;$("stopBtn").disabled=false;scanOnce().catch(()=>{});state.scanId=setInterval(()=>scanOnce().catch(()=>{}),60000);}
function stopScan(){state.running=false;clearInterval(state.scanId);$("scanBtn").disabled=false;$("stopBtn").disabled=true;setStatus("หยุดสแกนแล้ว","หยุดแล้ว");}
function renderHistory(){const wins=history.filter(x=>x.result==="WIN").length,loss=history.filter(x=>x.result==="LOSS").length,total=wins+loss;$("wins").textContent=wins;$("losses").textContent=loss;$("winrate").textContent=total?Math.round(wins/total*100)+"%":"--";$("history").innerHTML=history.length?history.slice(0,12).map(x=>`<div class="history-row"><span>${x.result} • ${x.symbol} • ${x.direction}</span><span>${new Date(x.time).toLocaleString("th-TH")}</span></div>`).join(""):'<p class="muted">ยังไม่มีประวัติ</p>';}
function addResult(result){if(!state.currentSignal){alert("ยังไม่มีสัญญาณให้บันทึก");return;}history.unshift({...state.currentSignal,result});localStorage.setItem("mfv_history",JSON.stringify(history.slice(0,300)));renderHistory();}
$("scanBtn").addEventListener("click",startScan);$("stopBtn").addEventListener("click",stopScan);
$("onceBtn").addEventListener("click",()=>scanOnce().catch(e=>alert(e.message)));
$("saveKey").addEventListener("click",()=>{localStorage.setItem("mfv_api_key",$("apiKey").value.trim());alert("บันทึก API Key ในเบราว์เซอร์เครื่องนี้แล้ว");});
$("notifyBtn").addEventListener("click",requestNotify);$("resetTimer").addEventListener("click",()=>startTimer());
$("winBtn").addEventListener("click",()=>addResult("WIN"));$("lossBtn").addEventListener("click",()=>addResult("LOSS"));$("drawBtn").addEventListener("click",()=>addResult("DRAW"));
$("clearHistory").addEventListener("click",()=>{if(confirm("ลบประวัติทั้งหมด?")){history.splice(0);localStorage.removeItem("mfv_history");renderHistory();}});
document.querySelectorAll(".mode-tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".mode-tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");state.mode=b.dataset.mode;$("otcNotice").classList.toggle("hidden",state.mode!=="otc");if(state.mode==="otc"){stopScan();scanOnce().catch(()=>{});}else setStatus("เลือก Forex แล้ว กดเริ่มสแกน");}));
$("expiry").addEventListener("change",()=>startTimer());window.addEventListener("resize",()=>renderChart(state.candles));
renderHistory();renderChart([]);startTimer();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
