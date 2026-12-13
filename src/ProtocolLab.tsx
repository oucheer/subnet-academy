import { useState, type CSSProperties, type ReactNode } from 'react'
import { calculate, initialExperiment, quote, stages, type Experiment, type LabStage, type Outcome } from './experimentModel'
import './experiment.css'

const voters = ['A','B','C']
const miners = ['M1','M2','M3']
const colors = ['#c7f36b','#7de6ce','#b6a3fb']
const number = (v:number, digits=2) => (Math.abs(v)<.5*10**(-digits)?0:v).toLocaleString('zh-CN',{maximumFractionDigits:digits})
const pct = (v:number) => `${number(v*100,2)}%`
const signed = (v:number, digits=2) => (v>=.5*10**(-digits)?'+':'')+number(v,digits)
const money = (v:number) => number(v,4)+' τ'
const css = (n:number) => ({'--tone':colors[n]} as CSSProperties)
type Props = { p: Experiment; result: Outcome; update: (patch:Partial<Experiment>)=>void }
type InputProps = { name:string; value:number; change:(value:number)=>void; min?:number; max?:number; step?:number; unit?:string; hint?:string }
function Slider({name,value,change,min=0,max=100,step=1,unit='',hint}:InputProps) {
  return <label className='ex-slider'>
    <span>{name}<b>{number(value,4)}{unit}</b></span>
    <input type='range' aria-label={name} aria-valuetext={`${number(value,4)}${unit}`} value={value} min={min} max={max} step={step} onChange={e=>change(e.target.valueAsNumber)} style={{'--fill':`${(value-min)/(max-min)*100}%`} as CSSProperties}/>
    {hint&&<small>{hint}</small>}
  </label>
}
function Panel({title,children,tag}:{title:string;children:ReactNode;tag?:string}) {
  return <section className='ex-panel'><div className='ex-heading'><h2>{title}</h2>{tag&&<small>{tag}</small>}</div>{children}</section>
}
function Split({values,names}:{values:number[];names:string[]}) {
  const total=values.reduce((a,b)=>a+b,0)
  return <div className='ex-split'>
    <div aria-hidden='true'>{values.map((v,i)=><i key={i} style={{width:total?pct(v/total):0,background:colors[i]}}/>)}</div>
    <ul>{names.map((name,i)=><li key={name} style={css(i)}>{name}<b>{number(values[i])} α</b></li>)}</ul>
  </div>
}
function Row({label,value}:{label:string;value:string}) {return <div className='ex-row'><span>{label}</span><b>{value}</b></div>}
function BallotInput({label,value,min,max,onValue}:{label:string;value:number;min:number;max:number;onValue:(v:number)=>void}) {
  const [empty,setEmpty]=useState(false)
  return <input type='number' inputMode='numeric' aria-label={label} min={min} max={max} value={empty?'':value}
    onFocus={e=>e.currentTarget.select()} onBlur={()=>setEmpty(false)} onChange={e=>{
      setEmpty(!e.target.value)
      if(e.target.value)onValue(Math.min(max,Math.max(min,Math.round(e.target.valueAsNumber))))
    }}/>
}
function Consensus({p,result:r,update}:Props) {
  const target=p.miner
  function edit(index:number,patch:Partial<Experiment['ballots'][number]>) {
    update({ballots:p.ballots.map((b,i)=>i===index?{...b,...patch}:b)})
  }
  return <>
    <Panel title='验证者的独立评分' tag='3 × 3'>
      <p>调整相对质押和原始评分。每一行会先归一化，再参与共识。</p>
      <div className='ex-matrix'>
        <div className='ex-table-head'><span>验证者</span><span>有效质押</span>{miners.map(m=><span key={m}>{m}</span>)}</div>
        {p.ballots.map((b,i)=><div className='ex-ballot' key={i} style={css(i)}>
          <strong>{voters[i]} <small>{pct(r.stakes[i])}</small></strong>
          <BallotInput label={`验证者 ${voters[i]} 有效质押`} min={1} max={999} value={b.stake} onValue={stake=>edit(i,{stake})}/>
          {b.scores.map((score,j)=><label key={j} className={j===target?'ex-target':''}>
            <BallotInput min={0} max={100} label={`验证者 ${voters[i]} 给 ${miners[j]} 的评分`} value={score} onValue={value=>{
              const scores=b.scores.slice()
              scores[j]=value
              if(scores.some(Boolean))edit(i,{scores})
            }}/>
            <small>{pct(r.rows[i][j])}</small>
          </label>)}
        </div>)}
      </div>
      <p className='ex-foot'>质押单位为相对权重（1–999），评分 0–100，每行至少一项为正。数字下方是归一化结果。</p>
      <Slider name='验证者 C 的有效质押' min={1} max={Math.min(999,Math.max(150,2*(p.ballots[0].stake+p.ballots[1].stake),p.ballots[2].stake))} value={p.ballots[2].stake} change={stake=>edit(2,{stake})}/>
    </Panel>
    <Panel title='对比权重如何生效' tag={miners[target]}>
      <div className='ex-switch'>{([['yuma','Yuma 裁剪'],['null','Null 单评'],['raw','未裁剪对照']] as const).map(([id,name])=><button key={id} aria-pressed={p.mode===id} onClick={()=>update({mode:id})}>{name}</button>)}</div>
      <p>{p.mode==='yuma'?`至少 50% 有效质押支持的最高权重是 ${pct(r.limits[target])}。条纹部分被裁掉。`:p.mode==='null'?`只有有效质押最高的 ${voters[r.leader]} 提交的权重生效，同分时本例按 A、B、C 的顺序选择。`:'直接按质押加权平均，不做共识裁剪。仅为数学对照，不是第三种协议模式。'}</p>
      <div className='ex-bars'>{r.rows.map((row,i)=>{
        const before=row[target]
        const after=p.mode==='null'?(r.leader===i?before:0):p.mode==='yuma'?r.clipped[i][target]:before
        return <div key={i} style={css(i)}><b>{voters[i]}</b><div className='ex-bar'><i style={{width:pct(before)}}/><em style={{width:pct(after)}}/>{p.mode==='yuma'&&<s style={{left:pct(r.limits[target])}}/>}</div><small>{pct(before)} → {pct(after)}</small></div>
      })}</div>
      <Row label='未裁剪加权值' value={number(r.raw[target],4)}/>
      <Row label='生效排名值 ÷ 全部排名值' value={r.rankTotal?`${number(r.ranks[target],4)} ÷ ${number(r.rankTotal,4)}`:'无有效排名值'}/>
      <Row label={`${miners[target]} 的矿工池份额`} value={pct(r.shares[target])}/>
      <details className='ex-ranks'><summary>分母怎么算？查看三名矿工的排名值</summary>
        <table><thead><tr><th>矿工</th><th>生效值</th><th>份额</th><th>奖励 α</th></tr></thead>
          <tbody>{miners.map((m,j)=><tr key={m}><th>{m}</th><td>{number(r.ranks[j],4)}</td><td>{pct(r.shares[j])}</td><td>{number(r.payouts[j])}</td></tr>)}</tbody>
          <tfoot><tr><th>合计</th><td>{number(r.rankTotal,4)}</td><td>{r.rankTotal?'100%':'0%'}</td><td>{number(r.minerBudget)}</td></tr></tfoot>
        </table><small>显示值已四舍五入，合计按未舍入值计算。</small>
      </details>
      <p className='ex-tip'>{r.rankTotal?`${miners[target]} 最终拿到 ${number(r.alpha)} α。${p.mode==='null'?'仅使用唯一有效评分行与矿工预算。':'分母是三名矿工的排名值之和。'}`:'没有共同支持的矿工，矿工池归零，本例将其预算转给验证侧。'}</p>
    </Panel>
  </>
}
function Rewards({p,result:r,update}:Props) {
  const afterTake=100-p.take
  return <>
    <Panel title='每日参与者预算' tag='α out'>
      <Slider name='每日可分 Alpha' value={p.issuance} min={100} max={7200} step={100} unit=' α' change={issuance=>update({issuance})}/>
      <Slider name='所有者比例' value={p.owner} max={Math.min(33,67-p.validators)} unit='%' change={owner=>update({owner})}/>
      <Slider name='验证与质押比例' value={p.validators} min={10} max={Math.min(50,67-p.owner)} unit='%' change={validators=>update({validators})}/>
      <Row label='剩余矿工比例' value={`${100-p.owner-p.validators}%`}/>
      <p className='ex-foot'>本例按单赛道建模，保留至少 33% 矿工预算，验证侧滑块从 10% 起。省略 Root 基准、销毁、回收与 Gamma，不是完整的链上参数校验。</p>
    </Panel>
    <Panel title='从角色预算到个人奖励'>
      <Split names={['矿工','验证与质押','所有者']} values={[r.minerBudget,r.validatorBudget,r.ownerBudget]}/>
      <h3>矿工池再分配</h3>
      <Split names={miners} values={r.payouts}/>
      <p className='ex-tip'>{r.rankTotal?`${miners[p.miner]}：${number(r.minerBudget)} α × ${pct(r.shares[p.miner])} ≈ ${number(r.alpha)} α / 日。`:'没有有效矿工排名值，矿工预算全部转入验证侧。'}</p>
    </Panel>
    <details className='ex-extra' open><summary>延伸实验 · 验证者抽成与委托分红</summary>
      <p>独立算例：某位验证者已有 100 α 可分，不推算其 Bonds 或 Root 收益。仅有两名委托人，没有自有质押。这里的参数不影响矿工收入。</p>
      <Slider name='验证者抽成 Take' value={p.take} max={18} unit='%' change={take=>update({take})}/>
      <Slider name='委托人 A 的质押占比' value={p.delegation} unit='%' change={delegation=>update({delegation})}/>
      <Split names={['验证者','委托人 A','委托人 B']} values={[p.take,afterTake*p.delegation/100,afterTake*(100-p.delegation)/100]}/>
    </details>
  </>
}
function Market({p,result:r,update}:Props) {
  const {trade:t,alpha}=r
  return <>
    <Panel title='模拟交易池' tag='α → τ'>
      <Slider name='Alpha 现货单价' value={p.price} min={0.001} max={0.05} step={0.001} unit=' τ' change={price=>update({price})}/>
      <Slider name='池中 Alpha 储备' value={p.depth} min={100} max={10000} step={100} unit=' α' change={depth=>update({depth})}/>
      <Slider name='模拟手续费率' value={p.fee} max={2} step={0.1} unit='%' change={fee=>update({fee})}/>
      <Row label='对应 TAO 储备' value={money(p.price*p.depth)}/>
      <p className='ex-foot'>采用等权恒定乘积池。改变储备时同步调整 TAO 以保持单价；手续费先从输入量扣除。这里只计算交易对价格的影响，不包含等待期间的行情变化。</p>
    </Panel>
    <Panel title='卖出当天全部奖励' tag={`${number(alpha)} α`}>
      <Row label='按现货价估值' value={money(t.spot)}/>
      <Row label='扣除手续费（折算）' value={money(t.feeCost)}/>
      <Row label={`池深造成的价差 · ${pct(t.impactRate)}`} value={money(t.impact)}/>
      <div className='ex-big'><small>实际可换回</small><b>{money(t.received)}</b></div>
      <h3>同样数量，改变流动性</h3>
      {[0.5,1,2].map(mult=>{
        const received=quote(alpha,p.price,mult*p.depth,p.fee).received
        return <div className='ex-depth' key={mult}><span>{mult}× 池深</span><div className='ex-bar'><em style={{width:pct(t.spot?received/t.spot:0)}}/></div><small>{money(received)}</small></div>
      })}
      <p className='ex-tip'>净输入 x = 卖出量 × (1 − 费率)。换回 TAO = 池中 TAO × x ÷ (池中 Alpha + x)。</p>
    </Panel>
  </>
}
function Profit({p,result:r,update}:Props) {
  const low=Math.min(-p.registration,r.profit,0), high=Math.max(r.profit,0)
  const y=(value:number)=>14+((high-value)/(high-low||1))*118
  const y0=y(0),start=y(-p.registration),end=y(r.profit)
  const color=r.profit>=0?'#c7f36b':'#f8a689'
  return <>
    <Panel title='经营假设' tag={miners[p.miner]}>
      <Slider name='一次性注册费' min={0} max={20} step={0.1} value={p.registration} unit=' τ' change={registration=>update({registration})}/>
      <Slider name='每日运行成本' max={5} step={0.01} value={p.cost} unit=' τ' change={cost=>update({cost})}/>
      <Slider name='经营天数' min={1} max={180} value={p.days} unit=' 天' change={days=>update({days})}/>
      <Row label='每日兑换所得' value={money(r.trade.received)}/>
      <Row label='每日经营净额' value={money(r.dailyNet)}/>
      <p className='ex-foot'>假设每天的得分、价格、池深和成本保持不变，每日一次卖出。注册费只扣一次，不模拟抵押返还、淘汰或再注册。</p>
    </Panel>
    <Panel title='累计盈亏' tag={`第 ${p.days} 天`}>
      <div className='ex-big'><small>已扣注册费</small><b style={{color}}>{money(r.profit)}</b></div>
      <svg className='ex-chart' role='img' aria-label={`初始负担 ${p.registration} TAO，到第 ${p.days} 天累计盈亏 ${money(r.profit)}`} viewBox='0 0 360 164'>
        <path d={`M22 ${y0} H350`} stroke='#6a809e' strokeDasharray='4 4'/><text x='3' y={y0+4}>0</text>
        <path d={`M22 ${y0} V${start} L350 ${end} V${y0} Z`} fill={color} opacity='.09'/>
        <path d={`M22 ${start} L350 ${end}`} stroke={color} strokeWidth='2.5'/>
        <circle cx='22' cy={start} r='4' fill={color}/><circle cx='350' cy={end} r='4' fill={color}/>
        <text x='20' y='158'>注册时</text><text x='350' y='158' textAnchor='end'>第 {p.days} 天</text>
      </svg>
      <Row label='注册费回收期' value={!p.registration?'无注册费':r.breakEven===null?'当前无法回本':`${number(r.breakEven)} 天`}/>
      <Row label='期末保本单价（τ / α）' value={r.priceFloor===null?'无奖励可兑换':number(r.priceFloor,5)}/>
      <p className='ex-tip'>累计盈亏 = 每日经营净额 × {p.days} 天 − 注册费 {money(p.registration)}。保本单价假设卖出量、手续费和 Alpha 储备不变。</p>
    </Panel>
  </>
}
type LabProps = {
  p: Experiment; baseline: Experiment; stage: LabStage
  onChange:(p:Experiment)=>void; onBaseline:(p:Experiment)=>void
  onStage:(stage:LabStage)=>void; onTopic:(topic:string)=>void
}
const views = {consensus:Consensus,rewards:Rewards,market:Market,profit:Profit}
export default function ProtocolLab({p,baseline,stage,onChange,onBaseline,onStage,onTopic}:LabProps) {
  const [message,setMessage]=useState('')
  const result=calculate(p), base=calculate(baseline)
  const index=stages.findIndex(s=>s.id===stage)
  const View=views[stage]
  const update=(patch:Partial<Experiment>)=>{setMessage('');onChange({...p,...patch})}
  const steps=[
    {value:pct(result.shares[p.miner]),delta:signed(100*(result.shares[p.miner]-base.shares[p.miner]))+' 个百分点'},
    {value:number(result.alpha)+' α',delta:signed(result.alpha-base.alpha)+' α'},
    {value:money(result.trade.received),delta:signed(result.trade.received-base.trade.received,4)+' τ'},
    {value:money(result.profit),delta:signed(result.profit-base.profit,4)+' τ'},
  ]
  const controls=['个人份额','每日奖励','每日换回',`${p.days} 天累计`]
  function go(stage:LabStage){setMessage('');onStage(stage);window.scrollTo(0,0)}
  function setCase(id:string){
    if(id==='reset'){onChange(initialExperiment);onBaseline(initialExperiment);setMessage('所有参数与对照值已恢复默认。');return}
    if(id==='save'){onBaseline(p);setMessage('已记录当前参数，下方差值将与这组参数比较。');return}
    if(id==='restore'){onChange(baseline);setMessage('已恢复对照组参数。');return}
    if(id==='stake'){
      update({mode:'yuma',miner:0,ballots:initialExperiment.ballots.map((v,i)=>i===2?{...v,stake:90}:v)})
      go('consensus');setMessage('已载入默认评分，并把 C 的质押从 25 调到 90。观察共识上限越过半数支持时如何变化。')
    } else if(id==='thin'){
      update({depth:100});go('market');setMessage('池中只剩 100 α。对比同一笔卖出在不同深度的到手量。')
    } else if(id==='down'){
      update({price:Math.max(.001,Math.round(p.price*500)/1000)});go('profit');setMessage('已将模拟单价减半（以 0.001 τ 为最小刻度和下限），查看经营成本能否覆盖。')
    }
  }
  return <div className='page-content ex-page'>
    <div className='ex-title'><div><small>PROTOCOL LAB　/　交互实验</small><h1>从评分到盈亏</h1></div><button onClick={()=>onTopic(stage==='consensus'&&p.mode==='null'?'null':stages[index].topic)}>查看本步原理 ↗</button></div>
    <p>用同一组模拟数据走完四步。修改任一参数，后续结果同步重算。α 为子网代币，τ 为 TAO。</p>
    <div className='ex-tools'>
      <div className='ex-switch' aria-label='观察矿工'>{miners.map((m,i)=><button key={m} aria-pressed={p.miner===i} onClick={()=>update({miner:i})}>{m}</button>)}</div>
      <div className='ex-presets'><span>情景</span><button onClick={()=>setCase('stake')}>C 质押过半</button><button onClick={()=>setCase('thin')}>浅流动性</button><button onClick={()=>setCase('down')}>币价减半</button></div>
      <button className='ex-reset' onClick={()=>setCase('reset')}>↺ 全部重置</button>
    </div>
    <div className='ex-steps' aria-label='选择实验环节'>{stages.map((s,i)=><button key={s.id} aria-current={stage===s.id?'step':undefined} onClick={()=>go(s.id)}>
      <span><i>0{i+1}</i>{s.title}</span><b>{steps[i].value}</b><small>{controls[i]} · {steps[i].delta}</small>
    </button>)}</div>
    <div className='ex-baseline'><span>对照：{baseline.mode==='raw'?'未裁剪':baseline.mode==='null'?'Null':'Yuma'} · {miners[baseline.miner]} · {baseline.days} 天 · {money(base.profit)}　{JSON.stringify(p)===JSON.stringify(baseline)?'参数相同':'显示与对照的差值'}</span><div><button onClick={()=>setCase('save')}>设为对照</button><button onClick={()=>setCase('restore')}>恢复对照</button></div></div>
    {message&&<p className='ex-tip' role='status'>{message}</p>}
    <div className='ex-columns'><View p={p} result={result} update={update}/></div>
    <div className='ex-bottom'><span>本地教学模型，不推算真实收益。刷新后恢复示例参数。</span><button onClick={()=>go(stages[(index+1)%stages.length].id)}>{index===3?'回到评分':'下一步：'+stages[index+1].title} →</button></div>
  </div>
}
