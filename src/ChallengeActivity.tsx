import { useState } from 'react'

type Props = { lessonId: string; completed: boolean; onComplete: () => void }
const promptById: Record<string, { title: string; intro: string }> = {
  roles: { title: '任务调度：谁来做这件事？', intro: '把两个网络动作分派给正确角色。分别点击 Miner 或 Validator，再提交你的调度。' },
  subnets: { title: '子网匹配：GPU 到哪里发挥作用？', intro: '你手上有一台可用 GPU，想参与 AI 推理服务。选一个最接近的任务市场。' },
  miner: { title: '策略调参：找到稳定的服务组合', intro: '拖动服务质量和在线时间，观察质量与稳定性如何共同影响模拟表现。' },
  validator: { title: '验证挑战：选出可靠的 Miner', intro: '目标是持续提供稳定响应。综合质量与在线率，选择最值得加权的节点。' },
  incentives: { title: '奖励流向：配置教学分配盘', intro: '把 100 个教学积分分给贡献方，观察不同权重如何改变本地模拟份额。' },
  challenge: { title: '首个部署：排好你的启动顺序', intro: '把一个初步想法变成可验证的贡献。选择更稳妥的第一步。' },
}
const options = [
  { id: 1, name: 'Apex', tag: '算法竞赛', icon: '⌘' },
  { id: 64, name: 'Chutes', tag: 'GPU 推理', icon: '◈' },
  { id: 13, name: 'Data Universe', tag: '数据服务', icon: '▤' },
  { id: 8, name: 'Vanta', tag: '策略评估', icon: '⌁' },
]

export function ChallengeActivity({ lessonId, completed, onComplete }: Props) {
  const [roles, setRoles] = useState<Record<string, string>>({})
  const [selected, setSelected] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [quality, setQuality] = useState(68)
  const [uptime, setUptime] = useState(76)
  const [minerShare, setMinerShare] = useState(55)
  const [validatorShare, setValidatorShare] = useState(25)
  const [choice, setChoice] = useState<number | null>(null)
  const prompt = promptById[lessonId]
  const score = Math.round(quality * 0.6 + uptime * 0.4)
  const remainder = 100 - minerShare - validatorShare
  if (!prompt) return null
  function win() { if (!completed) onComplete() }
  return <section className='challenge-activity'>
    <div className='activity-heading'><div><span className='activity-kicker'>FIELD MISSION <i>·</i> +30 XP</span><h3>{prompt.title}</h3><p>{prompt.intro}</p></div><span className='activity-bolt'>✳</span></div>
    {lessonId === 'roles' && <><div className='role-routing'>{[{ id: 'request', title: '响应用户任务', note: '运行服务并提交结果', answer: 'Miner' }, { id: 'evaluate', title: '抽样检查服务结果', note: '形成评估信号', answer: 'Validator' }].map((task) => <div className='routing-task' key={task.id}><div><strong>{task.title}</strong><small>{task.note}</small></div><div className='role-choices'>{['Miner', 'Validator'].map((role) => <button key={role} className={roles[task.id] === role ? 'picked' : ''} onClick={() => setRoles((old) => ({ ...old, [task.id]: role }))}>{role}</button>)}</div></div>)}</div><div className='activity-result'>{checked ? roles.request === 'Miner' && roles.evaluate === 'Validator' ? <span className='positive'>✓ 调度成功：Miner 执行任务，Validator 评估结果。</span> : <span className='negative'>还差一点：Miner 提供服务，Validator 评估服务。</span> : <span>完成两项分工后提交调度。</span>}<button className='activity-submit' disabled={!roles.request || !roles.evaluate || completed} onClick={() => { setChecked(true); if (roles.request === 'Miner' && roles.evaluate === 'Validator') win() }}>{completed ? '挑战已完成 ✓' : '提交调度 →'}</button></div></>}
    {lessonId === 'subnets' && <><div className='match-choices'>{options.map((item) => <button key={item.id} className={'match-choice ' + (selected === item.id ? 'chosen' : '')} onClick={() => { setSelected(item.id); setChecked(false) }}><span>{item.icon}</span><strong>{item.name}</strong><small>{item.tag}</small></button>)}</div>{checked && <div className={'activity-feedback ' + (selected === 64 ? 'right' : 'wrong')}>{selected === 64 ? '匹配正确：Chutes 面向去中心化 GPU 推理服务。' : '再看一眼目标：这里要为 AI 推理任务提供 GPU 算力。'}</div>}<div className='activity-result'><span>小提示：这道题考察任务类型与资源的匹配。</span><button className='activity-submit' disabled={selected === null || completed} onClick={() => { setChecked(true); if (selected === 64) win() }}>{completed ? '挑战已完成 ✓' : '检查匹配 →'}</button></div></>}
    {lessonId === 'miner' && <><div className='strategy-controls'><Range title='服务质量' value={quality} setValue={setQuality}/><Range title='在线时间' value={uptime} setValue={setUptime}/><div className='strategy-score'><span>模拟表现</span><strong>{score}</strong><small>{score >= 80 ? '服务组合稳定' : score >= 65 ? '可以继续优化' : '尝试提升服务或在线时间'}</small></div></div><div className='activity-result'><span>试着让综合表现达到 75，再提交你的策略。</span><button className='activity-submit' disabled={score < 75 || completed} onClick={win}>{completed ? '策略已记录 ✓' : score < 75 ? '还差 ' + (75 - score) + ' 分' : '记录这组策略 →'}</button></div></>}
    {lessonId === 'validator' && <><div className='candidate-list'>{[{ name: 'Miner A', quality: 94, uptime: 52 }, { name: 'Miner B', quality: 84, uptime: 91 }, { name: 'Miner C', quality: 72, uptime: 98 }].map((miner, index) => <button key={miner.name} className={'candidate-card ' + (choice === index ? 'selected' : '') + (checked && index === 1 ? ' best' : '')} onClick={() => { setChoice(index); setChecked(false) }}><span className='candidate-avatar'>{String.fromCharCode(65 + index)}</span><strong>{miner.name}</strong><span className='candidate-stat'>质量 <b>{miner.quality}</b></span><span className='candidate-stat'>在线 <b>{miner.uptime}%</b></span><i>{choice === index ? '已选择' : '选择'}</i></button>)}</div>{checked && <div className={'activity-feedback ' + (choice === 1 ? 'right' : 'wrong')}>{choice === 1 ? '评估合理：B 的质量和在线时间更均衡。' : '再比较质量与在线率，稳定交付同样重要。'}</div>}<div className='activity-result'><span>本任务把质量和可用性做了简化展示。</span><button className='activity-submit' disabled={choice === null || completed} onClick={() => { setChecked(true); if (choice === 1) win() }}>{completed ? '评估挑战已完成 ✓' : '提交评估 →'}</button></div></>}
    {lessonId === 'incentives' && <><div className='allocation-total'><span>本轮可分配教学积分</span><strong>100 <small>点</small></strong></div><Range title='Miner 贡献权重' value={minerShare} setValue={(value) => { setMinerShare(Math.min(value, 100 - validatorShare)); }}/><Range title='Validator 评估权重' value={validatorShare} setValue={(value) => { setValidatorShare(Math.min(value, 100 - minerShare)); }}/><div className='allocation-bars'><Allocation title='Miner' value={minerShare} color='miner'/><Allocation title='Validator' value={validatorShare} color='validator'/><Allocation title='网络储备' value={remainder} color='reserve'/></div><div className='activity-result'><span>三项合计 {minerShare + validatorShare + remainder} 点。此盘仅演示权重如何改变份额。</span><button className='activity-submit' disabled={completed} onClick={win}>{completed ? '分配已记录 ✓' : '记录本轮分配 →'}</button></div></>}
    {lessonId === 'challenge' && <><div className='deployment-steps'>{[{ id: 0, title: '先确认任务与评估规则', note: '理解子网如何定义有效贡献' }, { id: 1, title: '直接增加硬件预算', note: '先投入资源，再研究任务' }, { id: 2, title: '忽略可用性，只追求峰值', note: '短时得分比稳定性重要' }].map((item) => <button key={item.id} className={'deployment-step ' + (choice === item.id ? 'selected' : '') + (checked && item.id === 0 ? ' best' : '')} onClick={() => { setChoice(item.id); setChecked(false) }}><span>{String(item.id + 1).padStart(2, '0')}</span><div><strong>{item.title}</strong><small>{item.note}</small></div><i>{choice === item.id ? '✓' : '○'}</i></button>)}</div>{checked && <div className={'activity-feedback ' + (choice === 0 ? 'right' : 'wrong')}>{choice === 0 ? '很好的起点：先知道如何衡量贡献，再决定实现和投入。' : '先理解任务和评估规则，能减少盲目投入。'}</div>}<div className='activity-result'><span>把部署拆成可验证的小步骤。</span><button className='activity-submit' disabled={choice === null || completed} onClick={() => { setChecked(true); if (choice === 0) win() }}>{completed ? '首个挑战已完成 ✓' : '确认启动计划 →'}</button></div></>}
    {completed && <div className='activity-award'>✦ 已获得本关 +30 XP · 互动任务可以继续复玩</div>}
  </section>
}

function Range({ title, value, setValue }: { title: string; value: number; setValue: (value: number) => void }) { return <label className='activity-range'><span>{title}</span><input type='range' min='0' max='100' value={value} onChange={(event) => setValue(Number(event.target.value))}/><b>{value}</b></label> }
function Allocation({ title, value, color }: { title: string; value: number; color: string }) { return <div className='allocation-row'><span>{title}</span><div><i className={color} style={{ width: value + '%' }}/></div><b>{value}%</b></div> }
