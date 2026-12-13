export const signalMiners = [
  {id:'pulse',name:'Pulse',label:'激进信号',quality:94,risk:32,color:'#edbe80',path:'0,46 20,30 40,39 60,12 80,34 100,8'},
  {id:'steady',name:'Steady',label:'稳健信号',quality:68,risk:96,color:'#86ddd4',path:'0,46 20,40 40,34 60,29 80,22 100,17'},
  {id:'balance',name:'Balance',label:'均衡信号',quality:78,risk:72,color:'#b4a1ef',path:'0,46 20,35 40,39 60,23 80,27 100,12'},
]
export function evaluateSignals(qualityWeight:number){
  if(!Number.isInteger(qualityWeight)||qualityWeight<0||qualityWeight>100)throw new Error('Invalid weight')
  const scored=signalMiners.map(miner=>({...miner,score:Math.round((miner.quality*qualityWeight+miner.risk*(100-qualityWeight))/100)}))
  const total=scored.reduce((sum,miner)=>sum+miner.score,0)
  return scored.map(miner=>({...miner,share:miner.score/total})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
}
