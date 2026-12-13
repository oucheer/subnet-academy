import { useState } from 'react'
import { evaluateSignals, signalMiners } from './validatorModel'
export function ValidatorLab({awarded,onComplete}:{awarded:boolean;onComplete:()=>void}){
  const [weight,setWeight]=useState(70)
  const [reports,setReports]=useState<{weight:number;winner:string}[]>([])
  const [claimed,setClaimed]=useState(false)
  const scores=evaluateSignals(weight)
  const different=reports.length===0||Math.abs(weight-reports[0].weight)>=20
  const done=reports.length>=2
  return <section className='room-workshop validator-lab'>
    <div className='section-kicker'>VALIDATOR LAB / DESIGN THE SIGNAL</div>
    <h2>由你决定，什么是好贡献</h2>
    <p className='workshop-sub'>切换到 Validator 视角。三位 Miner 提交了不同风格的信号，你需要设计评价规则，观察分数与教学奖励如何变化。</p>
    <div className='signal-miners'>{signalMiners.map(miner=><article key={miner.id} style={{'--signal-color':miner.color} as React.CSSProperties}><small>{miner.label}</small><h3>{miner.name}</h3><svg viewBox='0 0 100 55' role='img' aria-label={miner.name+' 教学信号变化示意'}><path d='M0 52H100 M0 28H100' stroke='#3d514d' fill='none' strokeDasharray='2 4'/><polyline points={miner.path} fill='none' stroke={miner.color} strokeWidth='2'/></svg><div><span>信号有效性<b>{miner.quality}</b></span><span>风险约束<b>{miner.risk}</b></span></div></article>)}</div>
    <div className='validator-weight-control'><div><strong>设置你的评价权重</strong><small>两项权重之和始终为 100%</small></div><label htmlFor='signal-weight'>信号有效性 <b>{weight}%</b><span>风险约束 <b>{100-weight}%</b></span></label><input id='signal-weight' aria-label='信号有效性权重' type='range' min='0' max='100' step='5' value={weight} onChange={event=>setWeight(Number(event.target.value))}/><div className='weight-presets'><button onClick={()=>setWeight(80)}>偏重有效性 80 / 20</button><button onClick={()=>setWeight(30)}>偏重风险约束 30 / 70</button></div></div>
    <div className='signal-ranking' aria-live='polite'>{scores.map(miner=><div key={miner.id}><span>{1+scores.filter(item=>item.score>miner.score).length}</span><strong>{miner.name}</strong><div><i style={{width:miner.score+'%',background:miner.color}}/></div><b>{miner.score} 分</b><small>{(miner.share*100).toFixed(1)}% 份额</small></div>)}</div>
    {!done?<><p className='validator-instruction'>{reports.length?'至少改变 20 个百分点，再发布一次评价。对照两次结果，看看排名是否变化。':'先发布一次评价，记录当前规则下的结果。'}</p><button className='button button-primary full-button' disabled={!different} onClick={()=>setReports(old=>[...old,{weight,winner:scores[0].name}])}>发布第 {reports.length+1} 次评价 →</button></>:<div className='workshop-finish'><span className='finish-stars'>★★★</span><h3>贡献的价值，需要合适的尺子</h3><p>{reports[0].winner===reports[1].winner?'两次规则仍选出同一领先者。尝试把权重调到另一端，看看结果是否稳定。':'你改变了评价权重，领先的 Miner 也随之变化。'}评价规则会影响参与者优化服务的方向。</p><div className='campaign-buttons'><button className='button button-secondary' onClick={()=>{setReports([]);setWeight(70);setClaimed(false)}}>重新设计规则 ↻</button><button className='button button-primary' disabled={awarded||claimed} onClick={()=>{onComplete();setClaimed(true)}}>{awarded||claimed?'奖励已领取 ✓':'领取 40 XP ✦'}</button></div></div>}
    {reports.length>0&&<div className='validator-reports'>{reports.map((report,index)=><p key={index}>评价 {index+1} · 有效性 {report.weight}% / 风险约束 {100-report.weight}% <b>{report.winner} 领先</b></p>)}</div>}
    <details className='game-rules'><summary>这些分数如何计算？</summary><p>综合分 = 有效性评分 × 对应权重 + 风险约束评分 × 对应权重，四舍五入到整数。教学份额 = 节点分数 ÷ 三个节点总分。曲线和指标全部是虚构样例。这里不模拟真实交易、市场回报或 Vanta 的实际验证与激励算法。</p></details>
    <div className='workshop-footnote'>独立教学关卡 · 演示 Validator 评价逻辑 · 不代表链上共识或真实收益</div>
  </section>
}
