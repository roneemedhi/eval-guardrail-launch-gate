
const CFG={"mode": "gates", "name": "Eval and Guardrail Launch Gate", "fields": [["accuracy", "Eval accuracy %", "range", 0, 100, 1, 82], ["grounded", "Groundedness %", "range", 0, 100, 1, 78], ["safety", "Safety pass %", "range", 0, 100, 1, 90], ["redteam", "Red-team cases passed %", "range", 0, 100, 1, 75], ["latency", "Latency p95 seconds", "number", 0, 30, 0.5, 4], ["cost", "Cost per task USD", "number", 0, 5, 0.05, 0.4]], "chips": ["evals", "red teaming", "guardrails", "groundedness", "canary release", "rollback criteria"]};
const $=s=>document.querySelector(s);
let state={}; CFG.fields.forEach(f=>state[f[0]]=f[6]);
try{const saved=JSON.parse(localStorage.getItem(CFG.name)||"null"); if(saved) state={...state,...saved};}catch(e){}
function clamp(x,lo,hi){return Math.min(hi,Math.max(lo,x))}
function compute(v){
 if(CFG.mode==="queue"){
  const dims=[["Evals",v.evals],["Guardrails",v.guardrails],["Observability",v.observability],["Gateway",v.gateway],["Cost",v.cost],["Harness",v.harness]];
  const score=Math.round(dims.reduce((a,d)=>a+d[1],0)/6); const weak=[...dims].sort((a,b)=>a[1]-b[1]);
  return {score,verdict:score>=75?"Production ready":score>=55?"Pilot ready":"Not launch ready",
   kpis:[["Blockers",dims.filter(d=>d[1]<50).length],["Weakest",weak[0][0]],["Gate","Evals first"]],series:dims,
   rows:dims.map(d=>[d[0],d[1]+"/100",d[1]>=75?"Production ready":d[1]>=50?"Pilot ready":"Blocker",d[1]<50?"Fix before launch":"Improve in pilot"]),
   recs:["Weakest link: "+weak[0][0]+". Fix blockers before scaling traffic.","No evals, no launch. Golden dataset plus red-team cases.","Track cost per successful outcome, not only token cost."]};
 }
 if(CFG.mode==="gates"){
  const score=Math.round(v.accuracy*.3+v.grounded*.25+v.safety*.25+v.redteam*.2-Math.max(0,v.latency-5)*2);
  const gates=[["Accuracy",v.accuracy,80],["Groundedness",v.grounded,85],["Safety",v.safety,95],["Red team",v.redteam,85]];
  return {score,verdict:gates.every(g=>g[1]>=g[2])?"SHIP, canary first":"DO NOT SHIP yet",
   kpis:[["Gates passed",gates.filter(g=>g[1]>=g[2]).length+"/4"],["p95 latency",v.latency+"s"],["Cost/task","$"+v.cost]],
   series:gates.map(g=>[g[0],g[1]]),gates,
   rows:gates.map(g=>[g[0],g[1]+"%",g[1]>=g[2]?"PASS":"FAIL","Threshold "+g[2]+"%"]),
   recs:[gates.some(g=>g[1]<g[2])?"Failed gates block launch, fix and re-run evals.":"All gates pass, canary release with monitoring.","Golden dataset must cover edge, adversarial and PII cases.","Rollback criteria agreed before launch day."]};
 }
 const risk=Math.round(clamp(v.write*.35+v.pii*.35+(100-v.reviewed)*.2+(100-v.sandbox)*.1,5,98));
 return {score:100-risk,verdict:risk>=65?"High MCP risk":risk>=40?"Moderate MCP risk":"Controlled MCP estate",
  kpis:[["Servers",v.servers],["Risk score",risk+"/100"],["Reviewed",v.reviewed+"%"]],
  series:[["Write",v.write],["PII",v.pii],["Unreviewed",100-v.reviewed],["Unsandboxed",100-v.sandbox]],
  rows:[["Write access",v.write+"%","High risk","Approval gate"],["PII access",v.pii+"%","High risk","Data minimisation"],["Reviewed",v.reviewed+"%","Control","Quarterly review"],["Sandboxed",v.sandbox+"%","Control","Isolate tools"],["Owned",v.owners+"%","Control","Named owner"]],
  recs:["Least privilege by default, read-only unless write is proven.","Review PII and write-access servers first.","Pin versions, log every tool call, kill switch per server."]};
}
function chipClass(s){return /PASS|ready|Control|Controlled/.test(s)?"pass":/FAIL|Blocker|High|DO NOT/.test(s)?"fail":"warn"}
function render(){
 const r=compute(state);
 $("#score").textContent=r.score; $("#verdict").textContent=r.verdict;
 $("#kpis").innerHTML=r.kpis.map(k=>`<div class="kpi"><span class="muted">${k[0]}</span><b>${k[1]}</b></div>`).join("");
 $("#chart").innerHTML=r.series.map(d=>`<div class="queue-row"><span>${d[0]}</span><b>${d[1]}</b><div class="bar" style="grid-column:1/-1"><i style="width:${clamp(d[1],0,100)}%"></i></div></div>`).join("");
 $("#rows").innerHTML=r.rows.map(row=>`<tr><td>${row[0]}</td><td>${row[1]}</td><td><span class="chip ${chipClass(row[2])}">${row[2]}</span></td><td>${row[3]}</td></tr>`).join("");
 $("#recs").innerHTML=r.recs.map(x=>`<li>${x}</li>`).join("");
 const stage=$("#stage");
 if(CFG.mode==="queue"){stage.innerHTML=r.rows.map(row=>`<div class="queue-row"><span><b>${row[0]}</b><br><span class="muted">${row[3]}</span></span><span class="chip ${chipClass(row[2])}">${row[2]} · ${row[1]}</span></div>`).join("");}
 if(CFG.mode==="gates"){stage.innerHTML=r.gates.map(g=>`<div class="gate"><span class="chip ${g[1]>=g[2]?"pass":"fail"}">${g[1]>=g[2]?"PASS":"FAIL"}</span><h3>${g[0]}</h3><div class="score">${g[1]}%</div><p class="muted">Rule: must reach ${g[2]}% before merging to launch.</p></div>`).join("");}
 if(CFG.mode==="register"){stage.innerHTML=`<table class="register"><thead><tr><th>Register entry</th><th>Exposure</th><th>Class</th><th>Control rule</th></tr></thead><tbody>${r.rows.map(row=>`<tr><td>${row[0]}</td><td class="heat">${row[1]}</td><td><span class="chip ${chipClass(row[2])}">${row[2]}</span></td><td>${row[3]}</td></tr>`).join("")}</tbody></table>`;}
 try{localStorage.setItem(CFG.name,JSON.stringify(state));}catch(e){}
 return r;
}
function buildFields(){
 $("#fields").innerHTML=CFG.fields.map(f=>`<div class="field"><label for="f-${f[0]}"><span>${f[1]}</span><output id="o-${f[0]}">${state[f[0]]}</output></label><input id="f-${f[0]}" type="${f[2]}" min="${f[3]}" max="${f[4]}" step="${f[5]}" value="${state[f[0]]}"></div>`).join("");
 CFG.fields.forEach(f=>{$("#f-"+f[0]).addEventListener("input",e=>{state[f[0]]=Number(e.target.value);$("#o-"+f[0]).textContent=e.target.value;render();});});
}
function summary(){const r=compute(state);return `${CFG.name}\nScore: ${r.score}\nVerdict: ${r.verdict}\n`+r.rows.map(x=>x.join(" | ")).join("\n")+"\nRecommendations:\n"+r.recs.map(x=>"- "+x).join("\n");}
buildFields(); render();
$("#sample").onclick=()=>{CFG.fields.forEach(f=>state[f[0]]=f[2]==="range"?Math.min(f[4],f[6]+25):f[6]);buildFields();render();$("#status").textContent="Sample loaded.";};
$("#reset").onclick=()=>{CFG.fields.forEach(f=>state[f[0]]=f[6]);buildFields();render();$("#status").textContent="Reset to defaults.";};
$("#copy").onclick=async()=>{try{await navigator.clipboard.writeText(summary());$("#status").textContent="Summary copied.";}catch(e){$("#status").textContent="Copy was blocked by the browser. Use Export report instead.";}};
$("#export").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([summary()],{type:"text/plain"}));a.download=CFG.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-report.txt";a.click();URL.revokeObjectURL(a.href);$("#status").textContent="Report downloaded.";};
$("#theme").onclick=()=>{document.body.classList.toggle("dark");$("#status").textContent=document.body.classList.contains("dark")?"Dark theme on.":"Light theme on.";};
window.addEventListener("offline",()=>{$("#offline").hidden=false;});window.addEventListener("online",()=>{$("#offline").hidden=true;});
$("#chips").innerHTML=CFG.chips.map(c=>`<button type="button" class="chip" data-chip="${c}">${c}</button>`).join("");
document.querySelectorAll("[data-chip]").forEach(b=>b.onclick=()=>{$("#atlas-search").value=b.dataset.chip;atlasPage=0;renderAtlas();document.querySelector("#atlas").scrollIntoView({behavior:"smooth"});});
let TERMS=[],CATEGORIES=[],atlasPage=0;const PAGE=24;
async function loadAtlas(){
 try{const m=await import("./concepts.js");TERMS=m.TERMS||[];CATEGORIES=m.CATEGORIES||[];}
 catch(e){TERMS=CFG.chips.map((c,i)=>[c,0]);CATEGORIES=["Concepts"];}
 $("#atlas-cat").innerHTML=`<option value="">All categories</option>`+CATEGORIES.map((c,i)=>`<option value="${i}">${c}</option>`).join("");
 renderAtlas();
}
function renderAtlas(){
 const q=($("#atlas-search").value||"").toLowerCase(),cat=$("#atlas-cat").value;
 const hits=TERMS.filter(t=>(!q||t[0].toLowerCase().includes(q))&&(cat===""||String(t[1])===cat));
 const pages=Math.max(1,Math.ceil(hits.length/PAGE)); atlasPage=clamp(atlasPage,0,pages-1);
 const slice=hits.slice(atlasPage*PAGE,atlasPage*PAGE+PAGE);
 $("#atlas-count").textContent=hits.length?`${hits.length} terms · page ${atlasPage+1} of ${pages}`:"No terms match. Clear the search to see the full Atlas.";
 $("#terms").innerHTML=slice.map(t=>`<div class="term"><b>${t[0]}</b><br><span class="muted">${CATEGORIES[t[1]]||"Concept"}</span></div>`).join("");
}
$("#atlas-search").addEventListener("input",()=>{atlasPage=0;renderAtlas();});
$("#atlas-cat").addEventListener("change",()=>{atlasPage=0;renderAtlas();});
$("#prev").onclick=()=>{atlasPage--;renderAtlas();};
$("#next").onclick=()=>{atlasPage++;renderAtlas();};
loadAtlas();
