import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ChallengeActivity } from './ChallengeActivity'
import SubnetWorld from './SubnetWorld'
import { MiningGame } from './MiningGame'
import './experience.css'
import { awardActivity, rankForXp, type Progress } from './progression'
import { KnowledgeBase, SubnetAdvisor } from './Subnets'

import { initialExperiment, validStage, type LabStage } from './experimentModel'
const ProtocolLab = lazy(()=>import('./ProtocolLab'))
const MechanismLibrary = lazy(()=>import('./MechanismLibrary'))
const flowPrefix = '#mechanisms/'
const labPrefix = '#lab/'
type Page = 'lab' | 'mechanisms' | 'learn' | 'sim' | 'rank' | 'knowledge' | 'advisor' | 'world'
type Lesson = { id: string; title: string; subtitle: string; icon: string; duration: string; body: string; key: string; question: string; options: string[]; answer: number; explain: string }
const STORE = 'subnet-academy-progress-v1'
const lessons: Lesson[] = [
  { id: 'roles', title: '认识网络角色', subtitle: 'Miner 与 Validator 各司其职', icon: '◉', duration: '3 分钟', body: '把 Bittensor 想成一个开放的协作网络。Miner 提供子网需要的数字服务；Validator 按规则检查这些服务，并提交评价。两者共同形成一套可竞争、可衡量的工作流程。', key: 'Miner 交付服务，Validator 评估服务。', question: '谁负责按标准评估 Miner 提供的服务？', options: ['其他 Miner 随机投票', 'Validator', '网络自动猜测'], answer: 1, explain: 'Validator 会根据子网的评估规则检查 Miner 的工作，并形成评价信号。' },
  { id: 'subnets', title: '选择你的子网', subtitle: '不同子网解决不同问题', icon: '⌘', duration: '4 分钟', body: '子网可以专注于不同类型的数字商品，例如文本、数据或计算服务。选择子网时，先看它解决的问题、参与门槛与竞争情况，再判断自己的能力是否匹配。', key: '先找到能持续交付价值的细分方向。', question: '选择子网时，最该先确认什么？', options: ['任务是否匹配你的能力，以及如何评估质量', '排行榜第一名的头像', '子网名称是否最短'], answer: 0, explain: '任务和评估方式决定了你的技术能力能否转化为有效贡献。' },
  { id: 'miner', title: '做好 Miner 工作', subtitle: '稳定交付比偶尔爆发更重要', icon: '⌬', duration: '5 分钟', body: 'Miner 需要按子网协议响应请求。响应质量、可用性和延迟等表现，可能影响 Validator 的评价。稳定运行、理解任务要求，并持续改进，是入门阶段更可靠的做法。', key: '服务质量与稳定性都值得关注。', question: '服务质量不错，但经常离线。你该优先改进什么？', options: ['继续提高峰值质量，忽略离线时间', '先改善可用性，再迭代质量', '让 Validator 替你运行服务'], answer: 1, explain: '在线时间不足会让你错过评估机会。稳定可用是持续参与竞争的基础。' },
  { id: 'validator', title: '理解 Validator 评价', subtitle: '评价信号连接贡献与激励', icon: '⌖', duration: '4 分钟', body: 'Validator 会依照子网规则对 Miner 的工作打分或排序。评价需要尽量贴合任务目标；有效的评价才能帮助参与者识别服务质量。', key: '评价规则决定哪些贡献更容易被识别。', question: 'Validator 的评价规则最应该围绕什么设计？', options: ['子网承诺提供的服务质量', 'Miner 的设备外观', '随机选择一个分数'], answer: 0, explain: '评价应衡量与子网目标相关的贡献，让反馈能区分服务表现。' },
  { id: 'incentives', title: '激励如何流动', subtitle: '贡献、评价与奖励相互关联', icon: '✳', duration: '5 分钟', body: '子网激励会受到网络机制与参与者表现等因素影响。用简化思路理解：有效贡献得到识别后，激励机制会影响奖励在参与者之间的分配。真实规则会因协议和网络状态而变化。', key: '模拟奖励帮助理解关系，不是收益承诺。', question: '教学模型中的模拟奖励上升，最合理的解释是什么？', options: ['模型中的综合表现或分配权重提高了', '真实链上价格一定上涨', '以后会得到固定数量的 TAO'], answer: 0, explain: '变化只反映教学模型输入。真实奖励受更多规则与网络状态影响。' },
  { id: 'challenge', title: '完成首次挑战', subtitle: '把学习成果放进模拟器', icon: '✧', duration: '6 分钟', body: '选择一个子网方向，并调整服务质量与在线时间。观察综合表现和模拟奖励的变化，想一想你的策略适合什么任务、还可以从哪里改进。', key: '选择方向、交付质量、维持稳定，再观察反馈。', question: '如何更可靠地理解模拟器结果？', options: ['一次只调整一个指标并观察变化', '把结果当作真实收益预测', '不看输入，直接猜奖励'], answer: 0, explain: '控制变量能帮助你看清各项输入在教学模型里的影响。' },
]
const initial: Progress = { completed: [], activities: [], xp: 0 }
function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORE)
    if (!raw) return initial
    const value = JSON.parse(raw) as Partial<Progress>
    const completed = Array.isArray(value.completed) ? value.completed.filter((id): id is string => lessons.some((lesson) => lesson.id === id)) : []
    const activities = Array.isArray(value.activities) ? value.activities.filter((id): id is string => typeof id === 'string' && (lessons.some((lesson) => lesson.id === id) || id === 'campaign' || /^room-\d+$/.test(id))) : []
    return { completed: [...new Set(completed)], activities: [...new Set(activities)], xp: Number.isFinite(Number(value.xp)) ? Math.max(0, Math.floor(Number(value.xp))) : 0 }
  } catch { return initial }
}

export default function App() {
  const [page, setPage] = useState<Page>(()=>location.hash.startsWith(labPrefix)?'lab':location.hash.startsWith(flowPrefix)?'mechanisms':'world')
  const [flow,setFlow]=useState(()=>location.hash.startsWith(flowPrefix)?location.hash.slice(flowPrefix.length):'network')
  const [stage,setStage]=useState(()=>validStage(location.hash.slice(labPrefix.length)))
  const [experiment,setExperiment]=useState(initialExperiment)
  const [baseline,setBaseline]=useState(initialExperiment)
  function openLab(next:LabStage,topic?:string){
    if(topic==='null'||topic==='yuma')setExperiment(current=>({...current,mode:topic}))
    setStage(next);setPage('lab')
  }
  useEffect(()=>{
    const hash=page==='lab'?labPrefix+stage:page==='mechanisms'?flowPrefix+flow:''
    if(hash!==location.hash && (hash||location.hash.startsWith(flowPrefix)||location.hash.startsWith(labPrefix)))history.replaceState(null,'',location.pathname+location.search+hash)
  },[page,flow,stage])
  useEffect(()=>{if(page==='mechanisms'||page==='lab')window.scrollTo(0,0)},[page])
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [activeId, setActiveId] = useState(lessons[0].id)
  const [choice, setChoice] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [quality, setQuality] = useState(72)
  const [uptime, setUptime] = useState(88)
  const [subnet, setSubnet] = useState('text')
  const [focusSubnet, setFocusSubnet] = useState<number | null>(null)
  const [storageIssue, setStorageIssue] = useState(false)
  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(progress)); setStorageIssue(false) } catch { setStorageIssue(true) } }, [progress])
  const completed = progress.completed.length
  const unlocked = Math.min(lessons.length, completed + 1)
  const lesson = lessons.find((item) => item.id === activeId) ?? lessons[0]
  const lessonIndex = lessons.findIndex((item) => item.id === lesson.id)
  const perf = Math.round(quality * 0.65 + uptime * 0.35)
  const multiplier = subnet === 'quiet' ? 1.12 : subnet === 'competitive' ? 0.9 : 1
  const reward = Math.round(perf * multiplier * 2.4)
  const level = Math.floor(progress.xp / 250) + 1
  const explored = progress.activities.filter(id=>id.startsWith('room-')).length
  const badge = completed >= 6 ? 'Subnet 探索者' : explored >= 4 ? '世界探索者' : completed >= 3 ? '任务实践者' : explored ? '房间探索者' : completed ? '初次实践' : '新手 Miner'
  const ranks = useMemo(() => [
    { name: 'SubnetSage', handle: '@subnet_sage', xp: 1280, icon: 'S', color: 'violet' },
    { name: 'TensorFox', handle: '@tensor_fox', xp: 960, icon: 'T', color: 'orange' },
    { name: 'BytePilot', handle: '@byte_pilot', xp: 740, icon: 'B', color: 'blue' },
    { name: '你', handle: '@local_miner', xp: progress.xp, icon: '你', color: 'green', local: true },
  ].sort((a, b) => b.xp - a.xp), [progress.xp])
  const rank = rankForXp(ranks, progress.xp)
  function openLesson(id: string) {
    const index = lessons.findIndex((item) => item.id === id)
    if (index >= unlocked && !progress.completed.includes(id)) return
    setActiveId(id); setPage('learn'); setChoice(null); setChecked(false)
  }
  function finishLesson() {
    if (choice !== lesson.answer || !progress.activities.includes(lesson.id) || progress.completed.includes(lesson.id)) return
    setProgress((current) => current.completed.includes(lesson.id) ? current : ({ ...current, completed: [...current.completed, lesson.id], xp: current.xp + 100 }))
    const next = lessons[lessonIndex + 1]
    if (next) { setActiveId(next.id); setChoice(null); setChecked(false) }
  }
  function finishActivity(id: string) {
    setProgress((current) => awardActivity(current, id))
  }
  function reset() {
    if (!window.confirm('确定清除本机保存的学习进度和积分吗？')) return
    setProgress(initial); setActiveId(lessons[0].id); setChoice(null); setChecked(false)
  }
  return <div className='app-shell'>
    <aside className='sidebar'>
      <a className='brand' href='#home' onClick={(event) => { event.preventDefault(); setPage('world') }}><span className='brand-mark'>S<span>✳</span></span><span className='brand-name'>subnet<span>academy</span></span></a>
      <div className='workspace-tag'><span className='live-dot'/>学习工作台 <span className='chevron'>⌄</span></div>
      <div className='nav-label'>学习空间</div>
      <nav className='primary-nav' aria-label='主要导航'>
        <button className={'nav-item ' + (page === 'world' ? 'active' : '')} onClick={() => {setFocusSubnet(null);setPage('world')}}><span className='nav-icon'>◇</span>子网世界<span className='nav-pill'>3D</span></button>
        <button className={'nav-item ' + (page === 'learn' ? 'active' : '')} onClick={() => setPage('learn')}><span className='nav-icon'>▦</span>学习路径</button>
        <button className={'nav-item ' + (page === 'mechanisms' ? 'active' : '')} onClick={() => setPage('mechanisms')}><span className='nav-icon'>◎</span>机制知识库</button>
        <button className={'nav-item ' + ((page === 'sim'||page === 'lab') ? 'active' : '')} onClick={() => setPage('sim')}><span className='nav-icon'>⌁</span>挖矿模拟器<span className='nav-pill'>实验室</span></button>
        <button className={'nav-item ' + (page === 'knowledge' ? 'active' : '')} onClick={() => setPage('knowledge')}><span className='nav-icon'>▤</span>子网图鉴</button>
        <button className={'nav-item ' + (page === 'advisor' ? 'active' : '')} onClick={() => setPage('advisor')}><span className='nav-icon'>⌕</span>子网推荐</button>
        <button className={'nav-item ' + (page === 'rank' ? 'active' : '')} onClick={() => setPage('rank')}><span className='nav-icon'>♜</span>排行榜</button>
      </nav>
      <div className='nav-label journey-label'>你的旅程 <span>{completed}/{lessons.length}</span></div>
      <div className='mini-progress'><div className='mini-progress-top'><span>入门路线</span><b>{Math.round(completed / lessons.length * 100)}%</b></div><div className='progress-track'><i style={{ width: (completed / lessons.length * 100) + '%' }}/></div></div>
      <div className='sidebar-lessons'>{lessons.map((item, index) => { const done = progress.completed.includes(item.id); const locked = index >= unlocked && !done; return <button key={item.id} className={'side-lesson ' + (activeId === item.id && page === 'learn' ? 'selected ' : '') + (locked ? 'locked' : '')} onClick={() => openLesson(item.id)} disabled={locked}><span className={'side-step ' + (done ? 'done' : '')}>{done ? '✓' : locked ? '·' : String(index + 1).padStart(2, '0')}</span><span>{item.title}</span></button> })}</div>
      <div className='sidebar-bottom'><a className='taostats-link' href='https://taostats.io/zh/subnets' target='_blank' rel='noreferrer'><span className='external-icon'>↗</span><span>探索真实子网<small>前往 Taostats 查看</small></span></a><div className='profile'><div className='avatar avatar-green'>你</div><div className='profile-copy'><b>本地 Miner</b><span>Lv.{level} · {badge}</span></div><button className='more-button' aria-label='重置学习进度' title='重置本机进度' onClick={reset}>•••</button></div></div>
    </aside>
    <main className='main-area'>
      <header className='topbar'><div className='breadcrumb'><span>Subnet Academy</span><b>/</b><strong>{page === 'world' ? '子网世界' : page === 'learn' ? '学习路径' : page === 'mechanisms' ? '机制知识库' : page === 'lab' ? '交互实验室' : page === 'sim' ? '挖矿模拟器' : page === 'knowledge' ? '子网图鉴' : page === 'advisor' ? '子网推荐' : '排行榜'}</strong></div><div className='top-actions'><span className='network-status'><i/>模拟网络运行中</span><span className='top-divider'/><button className='xp-chip' onClick={() => setPage('rank')}><span>✦</span>{progress.xp} XP</button><div className='avatar avatar-small'>你</div></div></header>
      <div className='mobile-nav'><button className={page === 'world' ? 'active' : ''} onClick={() => setPage('world')}>◇ 世界</button><button className={page === 'learn' ? 'active' : ''} onClick={() => setPage('learn')}>▦ 学习</button><button className={page === 'mechanisms' ? 'active' : ''} onClick={() => setPage('mechanisms')}>知识库</button><button className={(page === 'sim'||page === 'lab') ? 'active' : ''} onClick={() => setPage('sim')}>⌁ 模拟器</button><button className={page === 'knowledge' ? 'active' : ''} onClick={() => setPage('knowledge')}>▤ 图鉴</button><button className={page === 'advisor' ? 'active' : ''} onClick={() => setPage('advisor')}>⌕ 推荐</button><button className={page === 'rank' ? 'active' : ''} onClick={() => setPage('rank')}>♜ 榜单</button></div>
      {page === 'mechanisms' && <Suspense fallback={<div className='page-content'>正在加载机制知识库…</div>}><MechanismLibrary onLab={openLab} initialId={flow} onSelect={setFlow}/></Suspense>}
      {page === 'world' && <SubnetWorld focusId={focusSubnet} activities={progress.activities} onAward={finishActivity} onAdvisor={() => setPage('advisor')} onLearn={() => setPage('learn')}/>}
      {page === 'learn' && <Learning lesson={lesson} lessonIndex={lessonIndex} completed={progress.completed} activities={progress.activities} completedCount={completed} unlocked={unlocked} openLesson={openLesson} choice={choice} setChoice={setChoice} checked={checked} setChecked={setChecked} finishLesson={finishLesson} finishActivity={finishActivity} setPage={setPage} xp={progress.xp} level={level} badge={badge} rank={rank}/>}
      {page === 'lab' && <Suspense fallback={<div className='page-content'>正在加载交互实验室…</div>}>
        <ProtocolLab p={experiment} baseline={baseline} stage={stage} onStage={setStage} onChange={setExperiment} onBaseline={setBaseline} onTopic={id=>{setFlow(id);setPage('mechanisms')}}/>
      </Suspense>}
      {page === 'sim' && <Simulator onLab={()=>openLab(stage)} awarded={progress.activities.includes('campaign')} onComplete={() => finishActivity('campaign')} quality={quality} uptime={uptime} subnet={subnet} setQuality={setQuality} setUptime={setUptime} setSubnet={setSubnet} perf={perf} reward={reward}/>}
      {page === 'rank' && <Leaderboard ranks={ranks} rank={rank} xp={progress.xp} completed={completed}/>}
      {page === 'knowledge' && <KnowledgeBase focusId={focusSubnet} onPractice={() => setPage('sim')} onRecommend={() => setPage('advisor')}/>}
      {page === 'advisor' && <SubnetAdvisor onExplore={(id) => { setFocusSubnet(id || null); setPage(id ? 'world' : 'knowledge') }}/>}
      {storageIssue && <div className='storage-warning' role='status'>浏览器暂时无法保存进度；当前会话仍可继续学习。</div>}
      <footer className='footer'><span>Subnet Academy <span className='footer-dot'>·</span> 为好奇的 Builder 而造</span><span>所有挑战均为模拟体验，不连接真实链上网络。</span></footer>
    </main>
  </div>
}

  function Learning(p: { lesson: Lesson; lessonIndex: number; completed: string[]; activities: string[]; completedCount: number; unlocked: number; openLesson: (id: string) => void; choice: number | null; setChoice: (value: number | null) => void; checked: boolean; setChecked: (value: boolean) => void; finishLesson: () => void; finishActivity: (id: string) => void; setPage: (page: Page) => void; xp: number; level: number; badge: string; rank: number }) {
  const { lesson, lessonIndex, completed, activities, completedCount, unlocked, openLesson, choice, setChoice, checked, setChecked, finishLesson, finishActivity, setPage, xp, level, badge, rank } = p
  const correct = choice === lesson.answer
  const done = completed.includes(lesson.id)
  return <div className='page-content'>
    <div className='welcome-row'><div><div className='eyebrow'><span className='eyebrow-line'/>MINING FIELD GUIDE<span className='eyebrow-line'/></div><h1>早上好，Builder <span className='wave'>✳</span></h1><p className='welcome-sub'>每个专家都从第一个子网开始。今天，造点有用的。</p></div><div className='streak-card'><div className='streak-icon'>✦</div><div><strong>{completedCount === 0 ? '准备好开始了吗？' : completedCount + ' / ' + lessons.length + ' 个任务已完成'}</strong><span>完成小挑战，解锁你的下一段旅程</span></div><span className='streak-arrow'>↗</span></div></div>
    <section className='hero-card'><div className='hero-copy'><div className='hero-tag'><span>GUIDED LEARNING PATH</span><i>·</i><span>约 27 分钟</span></div><h2>从旁观者，变成<br/><em>网络的建设者。</em></h2><p>理解 Bittensor 的核心角色、子网竞争与激励逻辑。用任务练习，把概念变成你的第一手经验。</p><button className='button button-light' onClick={() => document.getElementById('lesson-workspace')?.scrollIntoView({ behavior: 'smooth' })}>{completedCount === 0 ? '开始第一课' : '继续学习'} <span>→</span></button></div><div className='hero-art' aria-hidden='true'><div className='orbit orbit-one'/><div className='orbit orbit-two'/><div className='orbit orbit-three'/><div className='orbit-core'>τ</div><div className='orbit-node node-a'>M</div><div className='orbit-node node-b'>V</div><div className='orbit-node node-c'>✦</div><div className='art-caption'>OPEN NETWORK<br/><span>BUILT BY YOU</span></div></div><div className='hero-index'>01 <span>/</span> 06</div></section>
    <div className='discovery-links'><button onClick={() => setPage('knowledge')}><span>▤</span><div><strong>先看懂子网在做什么</strong><small>探索任务、作用和适合人群</small></div><b>↗</b></button><button onClick={() => setPage('advisor')}><span>⌕</span><div><strong>找到你的起点</strong><small>3 个问题，匹配兴趣与技能</small></div><b>→</b></button></div><div className='section-heading'><div><div className='section-kicker'>YOUR CURRICULUM</div><h2>你的学习路径 <span className='heading-count'>{String(completedCount).padStart(2, '0')} / 06</span></h2></div><button className='text-button' onClick={() => setPage('sim')}>打开挖矿模拟器 <span>↗</span></button></div>
    <section className='lesson-grid'>{lessons.map((item, index) => { const isDone = completed.includes(item.id); const locked = index >= unlocked && !isDone; return <button key={item.id} className={'lesson-card ' + (isDone ? 'is-done ' : '') + (locked ? 'is-locked ' : '') + (lesson.id === item.id ? 'is-current' : '')} onClick={() => openLesson(item.id)} disabled={locked}><div className='lesson-card-top'><span className={'lesson-icon icon-' + index}>{isDone ? '✓' : item.icon}</span><span className='lesson-duration'>{item.duration}</span></div><div className='lesson-meta'>CHAPTER {String(index + 1).padStart(2, '0')}</div><h3>{item.title}</h3><p>{item.subtitle}</p><div className='lesson-card-bottom'><span>{isDone ? '已完成' : locked ? '完成上一关解锁' : '开始任务'}</span><span className='lesson-arrow'>{isDone ? '✓' : locked ? '⌑' : '↗'}</span></div></button> })}</section>
    <section className='lesson-workspace' id='lesson-workspace'><div className='lesson-main'><div className='lesson-head'><div><div className='section-kicker'>CHAPTER {String(lessonIndex + 1).padStart(2, '0')} <span className='kicker-slash'>/</span> {lesson.duration.toUpperCase()}</div><h2>{lesson.title}</h2><p>{lesson.subtitle}</p></div><span className={'large-lesson-icon icon-' + lessonIndex}>{lesson.icon}</span></div><p className='lesson-body'>{lesson.body}</p><div className='takeaway'><span>✳</span><div><small>记住这一点</small><strong>{lesson.key}</strong></div></div>{lesson.id === 'challenge' ? <MiningGame key={lesson.id} compact awarded={activities.includes(lesson.id)} onComplete={() => finishActivity(lesson.id)}/> : <ChallengeActivity key={lesson.id} lessonId={lesson.id} completed={activities.includes(lesson.id)} onComplete={() => finishActivity(lesson.id)}/>}<div className='quiz-box'><div className='quiz-title'><span className='quiz-number'>01</span><div><small>QUICK CHECK</small><h3>{lesson.question}</h3></div></div><div className='quiz-options'>{lesson.options.map((option, index) => <button key={option} className={'quiz-option ' + (choice === index ? 'chosen ' : '') + (checked && index === lesson.answer ? 'correct ' : '') + (checked && choice === index && !correct ? 'incorrect' : '')} onClick={() => !checked && setChoice(index)}><span className='option-letter'>{String.fromCharCode(65 + index)}</span><span>{option}</span><span className='option-check'>{checked && index === lesson.answer ? '✓' : ''}</span></button>)}</div>{checked && <div className={'answer-feedback ' + (correct ? 'success' : 'try-again')}><strong>{correct ? (done ? '本关已完成，可以继续复习' : '回答正确！+100 XP') : '再想一想，然后重试'}</strong><span>{lesson.explain}</span></div>}<div className='quiz-actions'>{!checked ? <button className='button button-primary' disabled={choice === null} onClick={() => setChecked(true)}>检查答案 <span>→</span></button> : correct ? done ? <button className='button button-primary' onClick={() => { const next = lessons[lessonIndex + 1]; if (next) openLesson(next.id); else setPage("sim") }}>继续学习 <span>→</span></button> : <button className='button button-primary' disabled={!activities.includes(lesson.id)} onClick={finishLesson}>{activities.includes(lesson.id) ? '领取奖励并继续' : '先完成上方动手任务'} <span>→</span></button> : <button className='button button-secondary' onClick={() => { setChoice(null); setChecked(false) }}>重新选择</button>}<span className='quiz-reward'>✦ 完成奖励 <b>100 XP</b></span></div></div></div><aside className='lesson-side'><div className='side-card progress-card'><div className='side-card-title'><span>你的进度</span><span className='progress-spark'>✦</span></div><div className='level-row'><div className='level-orb'>{level}</div><div><small>当前等级</small><strong>Level {level}</strong></div><span className='level-xp'>{xp} XP</span></div><div className='progress-track wide'><i style={{ width: Math.min(100, xp % 250 / 250 * 100) + '%' }}/></div><div className='next-level'>距离下一级还差 {250 - xp % 250} XP <span>✧</span></div><div className='side-divider'/><div className='badge-row'><span className='badge-medal'>✳</span><div><small>最近解锁徽章</small><strong>{badge}</strong></div><span className='badge-count'>{completedCount}/6</span></div></div><div className='side-card rank-mini'><div className='rank-mini-top'><div><small>本地演示榜</small><strong>你的竞争力</strong></div><span className='rank-cup'>♜</span></div><div className='rank-big'>#{rank}<small>当前排名</small></div><div className='rank-dots'><i/><i/><i/><i className='dot-active'/></div><button className='side-link' onClick={() => setPage('rank')}>查看排行榜 <span>→</span></button></div><div className='help-card'><span>?</span><p>本课程适合初学者。所有奖励和排名都保存在你的浏览器中。</p></div></aside></section>
    <div className='below-note'><span>↗</span>学完这条路线？去模拟器中调整 Miner 策略，看看不同选择会带来什么结果。<button onClick={() => setPage('sim')}>进入模拟器</button></div>
  </div>
}

function Simulator(p: { onLab:()=>void; awarded: boolean; onComplete: () => void; quality: number; uptime: number; subnet: string; setQuality: (value: number) => void; setUptime: (value: number) => void; setSubnet: (value: string) => void; perf: number; reward: number }) {
  const [tab, setTab] = useState<'game' | 'lab'>('game')
  return <><div className='sim-mode-tabs'><button className={tab === 'game' ? 'selected' : ''} onClick={() => setTab('game')}>✦ 三回合挑战 <span>策略与竞争</span></button><button className={tab === 'lab' ? 'selected' : ''} onClick={() => setTab('lab')}>ƒ 参数实验室 <span>自由探索</span></button><button onClick={p.onLab}>交互实验室 <span>从评分到盈亏 →</span></button></div>{tab === 'game' ? <div className='page-content subpage'><div className='page-title-row'><div><div className='section-kicker'>MINER OPERATIONS / SANDBOX</div><h1>Miner 生存挑战</h1><p>观察事件，分配预算，适应 Validator 的评估重点。完整通关首次可获得 90 XP。</p></div></div><MiningGame awarded={p.awarded} onComplete={p.onComplete}/></div> : <ParameterLab {...p}/>}</>
}

function ParameterLab(p: { quality: number; uptime: number; subnet: string; setQuality: (value: number) => void; setUptime: (value: number) => void; setSubnet: (value: string) => void; perf: number; reward: number }) {
  const { quality, uptime, subnet, setQuality, setUptime, setSubnet, perf, reward } = p
  const mult = subnet === 'quiet' ? '1.12' : subnet === 'competitive' ? '0.90' : '1.00'
  const insight = quality > uptime ? '你的服务质量高于在线时间。提升可用性，可能比继续微调质量更有帮助。' : uptime > quality ? '你的在线时间表现不错。尝试提升输出质量，看看综合表现如何变化。' : '两项指标比较均衡。一次只调整一项，更容易理解它对结果的影响。'
  return <div className='page-content subpage'><div className='page-title-row'><div><div className='section-kicker'>INTERACTIVE LAB <span className='kicker-slash'>/</span> SIMULATION</div><h1>挖矿模拟器</h1><p>调整 Miner 策略，观察教学模型如何反馈。每次改变都即时生效。</p></div><div className='sim-badge'><span/>模拟环境</div></div><div className='sim-warning'><span>ⓘ</span><div><strong>教学模拟 · 非真实链上数据</strong><p>下方分数与奖励由简化模型计算，仅用于理解变量之间的关系，不构成收益预测。</p></div></div><div className='sim-layout'><section className='sim-controls'><div className='sim-section-title'><span className='step-bubble'>01</span><div><small>CONFIGURE YOUR MINER</small><h2>配置你的策略</h2></div></div><div className='control-group'><div className='control-label'><div><strong>选择子网方向</strong><span>不同方向代表不同竞争环境</span></div></div><div className='subnet-options'>{[{ id: 'text', icon: '文', name: '文本智能', desc: '均衡竞争' }, { id: 'quiet', icon: '◇', name: '数据服务', desc: '成长空间' }, { id: 'competitive', icon: '⌘', name: '计算网络', desc: '高强度竞争' }].map((item) => <button key={item.id} className={'subnet-option ' + (subnet === item.id ? 'active' : '')} onClick={() => setSubnet(item.id)}><span className='subnet-icon'>{item.icon}</span><span className='subnet-name'>{item.name}<small>{item.desc}</small></span><span className='radio-dot'/></button>)}</div></div><Slider title='服务质量' description='模拟 Miner 输出被评价的质量' value={quality} setValue={setQuality} icon='✳'/><Slider title='在线时间' description='模拟服务在评估周期内的可用性' value={uptime} setValue={setUptime} icon='◷'/><div className='formula-note'><span>ƒ</span><div><strong>模型逻辑</strong><p>综合表现 = 服务质量 × 65% + 在线时间 × 35%。子网竞争系数再影响模拟奖励。</p></div></div></section><section className='sim-result'><div className='result-top'><div><small>SIMULATION OUTPUT</small><h2>本轮模拟结果</h2></div><span className='result-live'><i/>实时计算</span></div><div className='performance-meter'><div className='meter-ring' style={{ '--score': (perf * 3.6) + 'deg' } as React.CSSProperties}><div><strong>{perf}</strong><small>综合表现</small></div></div><span className='meter-caption'>{perf >= 80 ? '稳定的贡献表现' : perf >= 60 ? '有提升空间' : '尝试调整策略'}</span></div><div className='result-stats'><div><span>模拟奖励</span><strong>{reward}<small> pts</small></strong><i>按本地模型计算</i></div><div><span>子网系数</span><strong>×{mult}</strong><i>演示用竞争参数</i></div></div><div className='result-insight'><span>✦</span><p>{insight}</p></div><div className='sim-chart'><div className='chart-head'><span>表现构成</span><small>模型输入 · 0–100</small></div><ChartRow title='质量' value={quality} kind='quality'/><ChartRow title='在线' value={uptime} kind='uptime'/><div className='chart-axis'><span>0</span><span>50</span><span>100</span></div></div><button className='button button-primary full-button' onClick={() => { setQuality(72); setUptime(88); setSubnet('text') }}>重置为初始配置 <span>↻</span></button></section></div><div className='sim-next'><span className='next-star'>✳</span><div><strong>把模拟结果变成学习线索</strong><p>试着一次只改变服务质量或在线时间，观察分数如何变化。</p></div><a href='https://taostats.io/zh/subnets' target='_blank' rel='noreferrer'>探索真实子网 ↗</a></div></div>
}
function Slider(p: { title: string; description: string; value: number; setValue: (value: number) => void; icon: string }) { return <div className='control-group slider-group'><div className='control-label'><div><strong><span className='control-icon'>{p.icon}</span>{p.title}</strong><span>{p.description}</span></div><output>{p.value}<small>%</small></output></div><input aria-label={p.title} type='range' min='0' max='100' value={p.value} style={{ '--range': p.value + '%' } as React.CSSProperties} onChange={(event) => p.setValue(Number(event.target.value))}/><div className='range-labels'><span>低</span><span>高</span></div></div> }
function ChartRow(p: { title: string; value: number; kind: string }) { return <div className='chart-row'><span>{p.title}</span><div className='chart-track'><i className={p.kind + '-bar'} style={{ width: p.value + '%' }}/></div><b>{p.value}</b></div> }
function Leaderboard(p: { ranks: { name: string; handle: string; xp: number; icon: string; color: string; local?: boolean }[]; rank: number; xp: number; completed: number }) {
  return <div className='page-content subpage'><div className='page-title-row'><div><div className='section-kicker'>COMMUNITY BOARD <span className='kicker-slash'>/</span> LOCAL DEMO</div><h1>排行榜</h1><p>继续完成学习任务，积累 XP，看看你在演示榜单中的位置。</p></div><div className='rank-period'><span className='live-dot'/>学习旅程</div></div><div className='leaderboard-hero'><div className='leaderboard-copy'><div className='hero-tag'><span>YOUR JOURNEY, YOUR RANK</span></div><h2>每一个新手，<br/><em>都是未来的 Builder。</em></h2><p>完成关卡、积累经验。这里展示的是本机演示榜单，不代表真实社区排名。</p></div><div className='podium'>{[1,0,2].map((position)=>{const row=p.ranks[position];return <div key={row.name} className={'podium-person '+['first','second','third'][position]}>{position===0&&<div className='crown'>♜</div>}<div className={'podium-avatar '+row.color}>{row.icon}</div><strong>{row.name}</strong><small>{row.xp.toLocaleString()} XP</small><span className='podium-block'>{rankForXp(p.ranks,row.xp)}</span></div>})}</div></div><div className='leaderboard-layout'><section className='leaderboard-table'><div className='table-heading'><div><small>LEARNING LEAGUE</small><h2>本地演示榜单</h2></div><span className='demo-pill'>演示数据</span></div><div className='table-labels'><span>排名 / 学习者</span><span>学习进度</span><span>经验值</span></div>{p.ranks.map((row) => <div key={row.name} className={'leader-row ' + (row.local ? 'local-row' : '')}><div className='rank-cell'><span className={'rank-number rank-' + rankForXp(p.ranks,row.xp)}>{String(rankForXp(p.ranks,row.xp)).padStart(2, '0')}</span><div className={'avatar avatar-' + row.color}>{row.icon}</div><div className='leader-name'><strong>{row.name}{row.local && <i>你</i>}</strong><small>{row.handle}</small></div></div><div className='table-progress'><div className='progress-track'><i style={{ width: (row.local ? p.completed / 6 * 100 : Math.min(100, row.xp / 1500 * 100)) + '%' }}/></div><small>{row.local ? p.completed + '/6 关' : '学习中'}</small></div><div className='table-xp'>{row.xp.toLocaleString()} <small>XP</small></div></div>)}<div className='leaderboard-footnote'>排名根据本机保存的 XP 即时排序，同分共享名次，后续名次按人数顺延。</div></section><aside className='your-rank-card'><div className='rank-card-top'><span>你的当前排名</span><span className='rank-card-icon'>✦</span></div><div className='your-rank-number'>#{p.rank}</div><div className='your-rank-copy'>继续完成任务，积累经验点</div><div className='rank-card-divider'/><div className='rank-stat'><span>当前经验</span><strong>{p.xp} XP</strong></div><div className='rank-stat'><span>已完成关卡</span><strong>{p.completed} / 6</strong></div><div className='rank-card-note'><span>ⓘ</span>这是本地演示榜单，数据只保存在此浏览器。</div></aside></div></div>
}
