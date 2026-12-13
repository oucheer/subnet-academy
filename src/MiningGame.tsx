import { useState } from 'react'
import { BUDGET, evaluateRound, rounds, totalAllocation } from './gameModel'
import type { Allocation, RoundResult, Upgrade } from './gameModel'

const upgrades = [
  { id: 'cache' as const, icon: 'ϟ', name: '响应缓存', desc: '响应速度 +12', tip: '更适合应对请求高峰' },
  { id: 'monitor' as const, icon: '⌖', name: '监控与故障恢复', desc: '在线率 +5，抵消抖动扣分', tip: '让最后一轮更从容' },
  { id: 'distill' as const, icon: '✳', name: '模型优化', desc: '任务质量 +9', tip: '持续提高输出质量' },
]
export function MiningGame({ onComplete, awarded = false, compact = false }: { onComplete: () => void; awarded?: boolean; compact?: boolean }) {
  const [allocation, setAllocation] = useState<Allocation>({ quality: 4, stability: 4, speed: 4 })
  const [history, setHistory] = useState<RoundResult[]>([])
  const [upgrade, setUpgrade] = useState<Upgrade>('none')
  const [showResult, setShowResult] = useState(false)
  const [claimed, setClaimed] = useState(false)
  const round = history.length
  const finished = round === rounds.length
  const event = rounds[Math.min(round, rounds.length - 1)]
  const last = history[history.length - 1]
  const used = totalAllocation(allocation)
  const preview = !finished ? evaluateRound(round, allocation, upgrade) : null
  const average = history.length ? Math.round(history.reduce((sum, item) => sum + item.score, 0) / history.length) : 0
  const stars = average >= 74 ? 3 : average >= 65 ? 2 : 1
  function adjust(key: keyof Allocation, value: number) {
    const others = used - allocation[key]
    setAllocation({ ...allocation, [key]: Math.max(0, Math.min(8, BUDGET - others, value)) })
  }
  function run() {
    if (finished || showResult || (round > 0 && upgrade === 'none')) return
    setHistory([...history, evaluateRound(round, allocation, upgrade)])
    setShowResult(true)
  }
  function restart() { setAllocation({ quality: 4, stability: 4, speed: 4 }); setHistory([]); setUpgrade('none'); setShowResult(false); setClaimed(false) }
  return <section className={'mining-game ' + (compact ? 'compact-game' : '')} aria-label='三回合 Miner 生存挑战'>
    <div className='game-heading'><div><div className='section-kicker'>PLAY TO UNDERSTAND <span> / </span> 3 ROUNDS</div><h2>经营你的第一个 Miner</h2><p>12 点预算，3 次评估，一场关于取舍的实验。</p></div><span className='game-label'>教学策略游戏</span></div>
    <div className='round-timeline'>{rounds.map((item, index) => <div key={item.name} className={index < round ? 'done' : index === round ? 'current' : ''}><span>{index < round ? '✓' : '0' + (index + 1)}</span><b>{item.event}</b><small>{index < round ? history[index].score + ' 分' : index === round ? '进行中' : '待开始'}</small></div>)}</div>
    {finished ? <div className='campaign-finish'><div className='finish-stars'>{'★'.repeat(stars)}<span>{'☆'.repeat(3 - stars)}</span></div><h3>{average >= 65 ? '你让 Miner 活过了三个周期！' : '完成首次实验，再来优化策略！'}</h3><p>平均表现 <b>{average}</b> · 累计教学积分 <b>{history.reduce((sum, item) => sum + item.reward, 0)}</b></p><div className='campaign-lesson'>质量、在线率和速度都消耗预算。权重和竞争对手变化时，同一策略不一定保持优势。这里的公式和积分全部是教学设定。</div><div className='campaign-buttons'><button className='button button-secondary' onClick={restart}>再试一种策略 ↻</button><button className='button button-primary' disabled={awarded || claimed} onClick={() => { onComplete(); setClaimed(true) }}>{awarded || claimed ? '本次挑战奖励已领取 ✓' : '领取挑战 XP ✦'}</button></div></div> : <>
      {!showResult && <div className='event-brief'><span>{event.icon}</span><div><small>{event.name}</small><h3>{event.event}</h3><p>{event.description}</p></div><span className='event-reveal'>事件已揭晓</span></div>}
      {showResult && last ? <div className='round-report' aria-live='polite'><div className='report-header'><span className='report-check'>✓</span><div><small>EVALUATION COMPLETE</small><h3>第 {round} 轮评估完成</h3></div><b>#{last.place}<small> / 3</small></b></div><div className='report-metrics'><div><small>你的综合表现</small><b>{last.score}</b><span>0–100 分</span></div><div><small>本轮奖励份额</small><b>{(last.share * 100).toFixed(1)}<i>%</i></b><span>{last.reward} 教学积分</span></div></div><div className='report-comparison'>{[{ name: '你的 Miner', score: last.score, own: true }, ...rounds[last.round].rivals.map((score, index) => ({ name: '竞争节点 ' + (index + 1), score, own: false }))].sort((a, b) => b.score - a.score).map((row) => <div key={row.name} className={row.own ? 'own' : ''}><span>#{1 + [last.score, ...rounds[last.round].rivals].filter(score=>score>row.score).length} {row.name}</span><div><i style={{ width: row.score + '%' }}/></div><b>{row.score}</b></div>)}</div><p className='report-explain'>教学份额 = 你的得分 ÷ 所有节点得分之和。即使你的得分不变，对手更强也会改变份额。</p>{round === 1 && <div className='upgrade-picker'><h4>选择一次升级 · 之后两轮生效</h4><div>{upgrades.map((item) => <button key={item.id} className={upgrade === item.id ? 'selected' : ''} onClick={() => setUpgrade(item.id)}><span>{item.icon}</span><strong>{item.name}</strong><b>{item.desc}</b><small>{item.tip}</small></button>)}</div></div>}<button className='button button-primary full-button' disabled={round === 1 && upgrade === 'none'} onClick={() => setShowResult(false)}>进入第 {round + 1} 轮 <span>→</span></button></div> : <div className='game-play-area'>
        <div className='allocation-panel'><div className='budget-heading'><strong>分配工程预算</strong><span>已用 <b>{used}</b> / {BUDGET}</span></div><div className='budget-pips'>{Array.from({ length: BUDGET }, (_, i) => <i key={i} className={i < used ? 'filled' : ''}/>)}</div>{([{ key: 'quality', name: '任务质量', icon: '✳', hint: '更准确的模型输出' }, { key: 'stability', name: '运行保障', icon: '⌖', hint: '监控、备份与故障恢复' }, { key: 'speed', name: '响应优化', icon: 'ϟ', hint: '降低延迟、提高吞吐' }] as const).map((item) => <div className='budget-control' key={item.key}><span className='budget-icon'>{item.icon}</span><div><strong>{item.name}</strong><small>{item.hint}</small></div><div className='stepper'><button aria-label={'减少' + item.name} disabled={allocation[item.key] <= 0} onClick={() => adjust(item.key, allocation[item.key] - 1)}>−</button><output>{allocation[item.key]}</output><button aria-label={'增加' + item.name} disabled={used >= BUDGET || allocation[item.key] >= 8} onClick={() => adjust(item.key, allocation[item.key] + 1)}>+</button></div></div>)}<div className='budget-tip'>↔ 预算有限。先减一项，再增加另一项。</div>{upgrade !== 'none' && <div className='active-upgrade'>已装备：{upgrades.find((item) => item.id === upgrade)?.name}</div>}</div>
        <div className='game-network'><div className='network-visual' aria-hidden='true'><span className='network-endpoint user-endpoint'>请求</span><i/><span className='network-miner'>τ<small>你的 Miner</small></span><i/><span className='network-endpoint validator-endpoint'>评估</span></div><div className='weight-heading'><span>本轮 Validator 权重</span><small>已公开 · 教学规则</small></div><div className='weight-tags'>{['质量', '在线', '速度'].map((name, index) => <span key={name}>{name} <b>{Math.round(event.weights[index] * 100)}%</b></span>)}</div><div className='forecast-score'><span>预测表现<b>{preview?.score}</b></span><small>质量 {preview?.quality} · 在线 {preview?.stability} · 速度 {preview?.speed}</small></div><button className='button button-primary full-button' onClick={run}>提交本轮服务 <span>→</span></button></div>
      </div>}
    </>}
    {history.length > 0 && <div className='campaign-log'><span>运行记录</span>{history.map((item) => <div key={item.round}><small>ROUND {item.round + 1}</small><b>{item.score} 分</b><span>{item.reward} pts</span></div>)}</div>}
    <details className='game-rules'><summary>查看教学规则与评分公式</summary><p>每轮 12 点预算。基础指标为 40，每投入 1 点相应指标 +7，上限 100。综合分按本轮公开权重加权；奖励池为 1,000 教学积分，按所有节点得分比例分配。网络抖动与升级的影响在事件和升级卡中公开。首轮结束可选一次升级。所有场景固定，可重复比较策略；完成三轮后领取一次 XP。此模型不代表真实链上共识或奖励公式。</p></details>
  </section>
}
