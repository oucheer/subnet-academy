import { useEffect, useMemo, useRef, useState } from 'react'

export type Subnet = { id: number; name: string; category: string; label: string; icon: string; summary: string; purpose: string; audience: string[]; tasks: string[]; start: string; skills: string; source: string }

export const subnets: Subnet[] = [
  { id: 1, name: 'Apex', category: 'tools', label: '算法竞赛', icon: '⌘', summary: '把可衡量的问题变成开放竞赛，让 Miner 提交方案、由 Validator 按统一目标打分。', purpose: '让研究者、工程师或团队把优化、建模和算法问题交给开放网络并行探索。', audience: ['Python 开发者', '算法工程师', '研究者', 'AI Agent Builder'], tasks: ['编写 Python 解法或模型', '根据评分函数反复优化', '分析排行榜并迭代方案'], start: '你擅长把问题拆成目标函数，并能通过代码提升分数。', skills: 'Python · 优化 · 建模', source: 'https://github.com/macrocosm-os/apex' },
  { id: 64, name: 'Chutes', category: 'compute', label: '去中心化推理', icon: '◈', summary: '汇集网络中的 GPU 资源，为 AI 模型提供推理计算服务。', purpose: '让开发者能通过开放的算力网络部署和调用模型推理。', audience: ['GPU 运营者', 'DevOps / SRE', '模型服务工程师', 'Kubernetes 实践者'], tasks: ['准备并维护 GPU 节点', '部署推理服务并保持可用', '观察作业负载与节点运行状态'], start: '你能提供 GPU 资源，或擅长容器、集群和在线服务运维。', skills: 'GPU · Linux · 容器 · 服务可用性', source: 'https://github.com/chutesai/chutes' },
  { id: 13, name: 'Data Universe', category: 'data', label: '数据采集与存储', icon: '▤', summary: '由网络参与者采集、保存并索引数据，供其他子网或应用查询使用。', purpose: '为 AI 与其他网络服务提供更开放、分布式的数据来源。', audience: ['数据工程师', '爬虫开发者', '后端工程师', '存储节点运营者'], tasks: ['采集指定来源的数据', '管理数据索引和存储', '保证内容准确、可验证且有用'], start: '你熟悉数据采集、清洗、索引，或能稳定运行存储服务。', skills: 'Python · ETL · 爬虫 · 数据库', source: 'https://github.com/macrocosm-os/data-universe' },
  { id: 8, name: 'Vanta', category: 'finance', label: '交易策略评估', icon: '⌁', summary: 'Miner 提交交易策略信号，在模拟交易环境中持续衡量表现与风险。', purpose: '让策略表现能在统一规则下接受验证，并依据可观察结果竞争。', audience: ['量化开发者', '策略研究员', '时间序列工程师', '交易系统开发者'], tasks: ['研究并提交交易信号', '处理行情和风险约束', '分析回测表现并调整策略'], start: '你对量化策略、行情数据、风控或自动化交易系统感兴趣。', skills: '统计 · 时间序列 · Python · 风险管理', source: 'https://www.vantanetwork.io/about' },
]

const categories = [
  { id: 'all', name: '全部方向' }, { id: 'tools', name: '算法与工具' }, { id: 'compute', name: '算力与推理' }, { id: 'data', name: '数据服务' }, { id: 'finance', name: '金融与预测' },
]

export function KnowledgeBase({ onRecommend, focusId, onPractice }: { onRecommend: () => void; focusId: number | null; onPractice: () => void }) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<Subnet | null>(null)
  const dialogRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!active) return
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null)
      if (event.key === 'Tab') {
        const elements = dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')
        if (!elements?.length) return
        const first = elements[0]; const last = elements[elements.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', handleKey); previous?.focus() }
  }, [active])
  useEffect(() => { if (focusId) setActive(subnets.find((item) => item.id === focusId) ?? null) }, [focusId])
  const visible = useMemo(() => subnets.filter((item) => (category === 'all' || item.category === category) && (query.trim() === '' || (item.name + ' ' + item.label + ' ' + item.summary + ' ' + item.skills).toLowerCase().includes(query.trim().toLowerCase()))), [category, query])
  return <div className='page-content subpage subnet-page'>
    <div className='page-title-row'><div><div className='section-kicker'>SUBNET FIELD NOTES <span className='kicker-slash'>/</span> KNOWLEDGE BASE</div><h1>子网图鉴</h1><p>先看网络在解决什么问题，再判断自己能在哪个环节创造价值。</p></div><a className='rank-period' href='https://taostats.io/zh/subnets' target='_blank' rel='noreferrer'>查看 Taostats 全部子网 ↗</a></div>
    <div className='subnet-intro'><span className='intro-glyph'>⌘</span><div><strong>子网是不同的任务市场</strong><p>下面是精选案例，用来理解不同方向的 Miner 工作。项目机制会更新；进入实际参与前，请查看项目文档和 Taostats 当前网络信息。</p></div><button onClick={onRecommend}>不知道选哪个？做个匹配测验 <span>→</span></button></div>
    <div className='directory-tools'><div className='directory-tabs'>{categories.map((item) => <button key={item.id} className={category === item.id ? 'selected' : ''} onClick={() => setCategory(item.id)}>{item.name}</button>)}</div><label className='subnet-search'><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder='搜索子网、技能或任务'/></label></div>
    <div className='subnet-count'>精选案例 <b>{visible.length}</b><span> · 按任务方向浏览</span></div>
    <div className='subnet-grid'>{visible.map((item) => <button className='subnet-card' key={item.id} onClick={() => setActive(item)}><div className='subnet-card-top'><span className={'subnet-project-icon ' + item.category}>{item.icon}</span><span className='netuid'>SN {item.id}</span></div><div className='subnet-label'>{item.label}</div><h2>{item.name}</h2><p>{item.summary}</p><div className='skill-chips'>{item.skills.split(' · ').slice(0, 3).map((skill) => <span key={skill}>{skill}</span>)}</div><div className='subnet-card-foot'><span>查看任务与适合人群</span><b>↗</b></div></button>)}</div>
    {visible.length === 0 && <div className='empty-state'><span>⌕</span><strong>暂时没有找到匹配的案例</strong><p>试试别的关键词，或切换到“全部方向”。</p></div>}
    <div className='catalog-note'><span>i</span>这是入门用的精选知识库，不是实时完整名录。子网身份、任务和参与要求都可能变化，详情页会链接到项目资料；实时网络列表可在 Taostats 查看。</div>
    {active && <div className='modal-backdrop' role='presentation' onClick={() => setActive(null)}><section ref={dialogRef} className='subnet-modal' role='dialog' aria-modal='true' aria-labelledby='subnet-detail-title' onClick={(event) => event.stopPropagation()}><button className='modal-close' aria-label='关闭' onClick={() => setActive(null)}>×</button><div className='modal-overline'>SUBNET PROFILE <span>SN {active.id}</span></div><div className='modal-title'><span className={'subnet-project-icon ' + active.category}>{active.icon}</span><div><span>{active.label}</span><h2 id='subnet-detail-title'>{active.name}</h2></div></div><p className='modal-summary'>{active.summary}</p><div className='modal-section'><small>它的作用</small><p>{active.purpose}</p></div><div className='modal-section'><small>适合哪些人</small><div className='audience-tags'>{active.audience.map((person) => <span key={person}>{person}</span>)}</div></div><div className='modal-section'><small>Miner 常见工作</small><ul>{active.tasks.map((task) => <li key={task}>{task}</li>)}</ul></div><div className='good-fit'><span>✦</span><p><b>你可能适合，如果</b><br/>{active.start}</p></div><button className='button button-primary full-button' onClick={onPractice}>去模拟器体验 Miner 竞争 →</button><div className='modal-actions'><a href={active.source} target='_blank' rel='noreferrer'>阅读项目资料 ↗</a><a href={'https://taostats.io/zh/subnets/' + active.id} target='_blank' rel='noreferrer'>在 Taostats 查看 ↗</a></div><small className='modal-footnote'>项目概要是学习用途的概括说明，请以项目当前文档为准。</small></section></div>}
  </div>
}

type Answer = { skill?: string; resource?: string; interest?: string }
const quiz = [
  { id: 'skill', eyebrow: 'YOUR SKILLS', title: '你最熟悉哪类工作？', subtitle: '没有标准答案，选择你最有把握的一项。', options: [
    { id: 'python', icon: '⌘', title: 'Python / 算法', note: '我喜欢写代码、优化指标、解问题。' },
    { id: 'gpu', icon: '◈', title: 'GPU / 基础设施', note: '我会部署服务、维护节点或集群。' },
    { id: 'data', icon: '▤', title: '数据采集 / 后端', note: '我擅长数据管道、爬虫和存储。' },
    { id: 'quant', icon: '⌁', title: '量化 / 策略', note: '我对行情、建模和风险控制感兴趣。' },
  ] },
  { id: 'resource', eyebrow: 'YOUR TOOLKIT', title: '你现在能调动什么资源？', subtitle: '按当前情况选择，之后也可以改变方向。', options: [
    { id: 'gpu', icon: '▧', title: '可使用 GPU', note: '自有硬件或能管理云端 GPU。' },
    { id: 'software', icon: '⌨', title: '软件开发环境', note: '有电脑和云服务，偏软件方案。' },
    { id: 'data', icon: '⌕', title: '数据与实验能力', note: '能采集数据、做分析和迭代。' },
    { id: 'exploring', icon: '✳', title: '还在探索', note: '先从低成本的概念与小实验开始。' },
  ] },
  { id: 'interest', eyebrow: 'YOUR CURIOSITY', title: '哪种成果最让你有动力？', subtitle: '想想你愿意持续投入几周的事情。', options: [
    { id: 'solve', icon: '↗', title: '做出更好的解法', note: '通过评分、实验和迭代胜出。' },
    { id: 'serve', icon: '◎', title: '让 AI 服务稳定运行', note: '把模型部署好，服务真实请求。' },
    { id: 'collect', icon: '▤', title: '建设有用的数据集', note: '采集、整理并维护高质量数据。' },
    { id: 'trade', icon: '⌁', title: '验证策略是否有效', note: '用数据测试预测与风险控制。' },
  ] },
]

export function SubnetAdvisor({ onExplore }: { onExplore: (id: number) => void }) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answer>({})
  const current = quiz[Math.min(step, quiz.length - 1)]
  const selected = answers[current.id as keyof Answer]
  const results = useMemo(() => {
    const scores: Record<number, number> = { 1: 0, 64: 0, 13: 0, 8: 0 }
    if (answers.skill === 'python') scores[1] += 3
    if (answers.skill === 'gpu') scores[64] += 3
    if (answers.skill === 'data') scores[13] += 3
    if (answers.skill === 'quant') scores[8] += 3
    if (answers.resource === 'gpu') scores[64] += 3
    if (answers.resource === 'software') { scores[1] += 2; scores[8] += 1 }
    if (answers.resource === 'data') scores[13] += 2
    if (answers.resource === 'exploring') { scores[1] += 1; scores[13] += 1 }
    if (answers.interest === 'solve') scores[1] += 3
    if (answers.interest === 'serve') scores[64] += 3
    if (answers.interest === 'collect') scores[13] += 3
    if (answers.interest === 'trade') scores[8] += 3
    return Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([id, score]) => ({ subnet: subnets.find((item) => item.id === Number(id))!, score }))
  }, [answers])
  const done = step >= quiz.length
  function restart() { setStep(0); setAnswers({}) }
  return <div className='page-content subpage advisor-page'><div className='page-title-row'><div><div className='section-kicker'>FIND YOUR STARTING POINT <span className='kicker-slash'>/</span> 3 QUESTION MATCH</div><h1>找到适合你的子网</h1><p>根据兴趣、技能和手头资源，在 4 个精选学习方向中做初步匹配。推荐是探索起点，不是收益或成功保证。</p></div><span className='advisor-badge'>约 1 分钟 · 3 题</span></div>
    {!done ? <section className='advisor-card'><div className='advisor-progress-head'><span>{current.eyebrow}</span><b>0{step + 1}<i> / 03</i></b></div><div className='advisor-progress'><i style={{ width: ((step + 1) / quiz.length * 100) + '%' }}/></div><h2>{current.title}</h2><p>{current.subtitle}</p><div className='answer-grid'>{current.options.map((option) => <button key={option.id} className={'answer-card ' + (selected === option.id ? 'selected' : '')} onClick={() => setAnswers((old) => ({ ...old, [current.id]: option.id }))}><span className='answer-icon'>{option.icon}</span><span className='answer-copy'><strong>{option.title}</strong><small>{option.note}</small></span><span className='answer-radio'/></button>)}</div><div className='advisor-actions'><button className='button button-secondary' disabled={step === 0} onClick={() => setStep((value) => value - 1)}>← 上一题</button><button className='button button-primary' disabled={!selected} onClick={() => setStep((value) => value + 1)}>{step === quiz.length - 1 ? '查看推荐' : '下一题'} <span>→</span></button></div></section> : <section className='recommendation-results'><div className='match-hero'><div><div className='section-kicker'>YOUR MATCH <span className='kicker-slash'>/</span> FOR EXPLORATION</div><h2>你的技能，可以从这里开始。</h2><p>根据三项回答整理出的方向匹配。点开卡片了解任务，也可以比较其他选项。</p></div><span className='match-spark'>✦</span></div><div className='match-list'>{results.map(({ subnet, score }, index) => <article key={subnet.id} className={'match-card ' + (index === 0 ? 'top-match' : '')}><div className='match-rank'>{index === 0 ? '最匹配' : '也可以看看'}</div><div className={'subnet-project-icon ' + subnet.category}>{subnet.icon}</div><div className='match-main'><div className='subnet-label'>SN {subnet.id} · {subnet.label}</div><h3>{subnet.name}</h3><p>{subnet.summary}</p><div className='match-fit'><span>适配线索</span>{subnet.start}</div></div><div className='match-score'><div><b>{Math.round(score / 9 * 100)}%</b><small>兴趣匹配</small></div><button className='button button-secondary' onClick={() => onExplore(subnet.id)}>查看详情 ↗</button></div></article>)}</div><div className='recommendation-note'><span>ⓘ</span>匹配分数只比较你对方向的兴趣与基础资源，不代表进入门槛、竞争程度或潜在收益。建议先读项目文档，再决定是否实际参与。</div><div className='advisor-actions'><button className='button button-secondary' onClick={restart}>重新测一次 ↻</button><button className='button button-primary' onClick={() => onExplore(results[0].subnet.id)}>查看首选方向 <span>→</span></button></div></section>}
    <div className='advisor-footer'><span>你还可以先浏览完整的精选案例库。</span><button onClick={() => onExplore(0)}>打开子网图鉴 ↗</button></div>
  </div>
}
