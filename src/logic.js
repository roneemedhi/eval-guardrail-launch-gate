export const CONFIG={
 "name": "Eval and Guardrail Launch Gate",
 "repo": "eval-guardrail-launch-gate",
 "tag": "Decide if your AI feature is safe to ship",
 "live": "https://evalgate.productbyronee.me/",
 "fields": [
  {
   "k": "accuracy",
   "l": "Eval accuracy %",
   "t": "range",
   "mn": 0,
   "mx": 100,
   "st": 1,
   "d": 82,
   "u": 50,
   "o": []
  },
  {
   "k": "grounded",
   "l": "Groundedness %",
   "t": "range",
   "mn": 0,
   "mx": 100,
   "st": 1,
   "d": 78,
   "u": 50,
   "o": []
  },
  {
   "k": "safety",
   "l": "Safety pass %",
   "t": "range",
   "mn": 0,
   "mx": 100,
   "st": 1,
   "d": 90,
   "u": 50,
   "o": []
  },
  {
   "k": "redteam",
   "l": "Red-team cases passed %",
   "t": "range",
   "mn": 0,
   "mx": 100,
   "st": 1,
   "d": 75,
   "u": 50,
   "o": []
  },
  {
   "k": "latency",
   "l": "Latency p95 seconds",
   "t": "number",
   "mn": 0,
   "mx": 30,
   "st": 0.5,
   "d": 4,
   "u": "",
   "o": []
  },
  {
   "k": "cost",
   "l": "Cost per task USD",
   "t": "number",
   "mn": 0,
   "mx": 5,
   "st": 0.05,
   "d": 0.4,
   "u": "",
   "o": []
  }
 ],
 "defaults": {
  "accuracy": 82,
  "grounded": 78,
  "safety": 90,
  "redteam": 75,
  "latency": 4,
  "cost": 0.4
 },
 "chips": [
  "evals",
  "red teaming",
  "guardrails",
  "groundedness",
  "canary release",
  "rollback criteria"
 ]
}
export function clamp(x,lo,hi){return Math.min(hi,Math.max(lo,x))}
export function compute(v){
const score=Math.round(v.accuracy*.3+v.grounded*.25+v.safety*.25+v.redteam*.2-Math.max(0,v.latency-5)*2);
const gates=[['Accuracy',v.accuracy,80],['Groundedness',v.grounded,85],['Safety',v.safety,95],['Red team',v.redteam,85]];
const rows=gates.map(g=>[g[0],g[1]+'%',g[1]>=g[2]?'PASS':'FAIL','Threshold '+g[2]+'%']);
const recs=[gates.some(g=>g[1]<g[2])?'Failed gates block launch, fix and re-run evals.':'All gates pass, canary release with monitoring.','Golden dataset must cover edge, adversarial and PII cases.','Rollback criteria agreed before launch day.'];
return {score,verdict:gates.every(g=>g[1]>=g[2])?'SHIP, canary first':'DO NOT SHIP yet',kpis:[['Gates passed',gates.filter(g=>g[1]>=g[2]).length+'/4'],['p95 latency',v.latency+'s'],['Cost/task','$'+v.cost]],series:gates.map(g=>[g[0],g[1]]),rows,recs}
}
