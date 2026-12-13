import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { categories, findMechanism, graphs, mechanisms, searchMechanisms, type Mechanism } from './mechanisms'
import './mechanismLibrary.css'
import { stageFor, type LabStage } from './experimentModel'
type OpenLab = (stage:LabStage,topic?:string)=>void

const pad = (n:number) => String(n).padStart(2,'0')
const label = (node:string) => node.split('/')[0]
function transitionTitle(item:Mechanism, step:number) {
  const links=graphs[item.shape].links[step]
  const side=(index:0|1)=>[...new Set(links.map(pair=>label(item.nodes[pair[index]])))].join('、')
  return `${side(0)} → ${side(1)}`
}

// Trim each route at the two cards' boundaries, so the arrowhead stays visible at every width.
function Diagram({item,step}:{item:Mechanism;step:number}) {
  const id=useId()
  const box=useRef<HTMLDivElement>(null)
  const [size,setSize]=useState({w:0,h:0})
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const {width:w,height:h}=entry.contentRect
      setSize({w,h})
    })
    observer.observe(box.current!)
    return ()=>observer.disconnect()
  },[])
  const {w,h}=size
  const narrow=w<=540
  const graph=graphs[item.shape]
  const width=Math.min(narrow?116:142,w*(narrow ? .26 : .21))
  const height=narrow?64:62
  const positions=graph.points.map(([x,y])=>({x:w*(narrow?y:x)/100,y:h*(narrow?x:y)/100}))
  function path(from:number,to:number) {
    const a=positions[from],b=positions[to], dx=b.x-a.x,dy=b.y-a.y
    const trim=Math.min(width/2/Math.abs(dx),height/2/Math.abs(dy))
    const end=trim+6/Math.hypot(dx,dy)
    return `M${a.x+dx*trim} ${a.y+dy*trim} L${b.x-dx*end} ${b.y-dy*end}`
  }
  const active=graph.links[step]
  return <div className='flow-grid' ref={box} role='img' aria-label={`${item.title}，当前：${transitionTitle(item,step)}。${item.nodes.join('，')}`}>
    {w>0 && <>
      <svg aria-hidden='true' width={w} height={h}>
        <defs>{['#51647b','#caf876'].map((color,i)=><marker key={i} id={`${id}-${i}`} markerWidth='7' markerHeight='8' refX='6' refY='4' orient='auto' markerUnits='userSpaceOnUse'><path d='M0 0 L7 4 L0 8 Z' fill={color}/></marker>)}</defs>
        {graph.links.map((links,i)=>i!==step && links.map(([a,b])=><path key={`${a}:${b}`} d={path(a,b)} markerEnd={`url(#${id}-0)`} stroke='#41516a' strokeWidth='1.5'/>))}
        {active.map(([a,b])=><g key={`${step}:${a}:${b}`}>
          <path d={path(a,b)} stroke='#c7f36b' strokeWidth='2' markerEnd={`url(#${id}-1)`}/>
          <path className='flow-pulse' d={path(a,b)} stroke='#f7ffda' strokeWidth='5' strokeLinecap='round' pathLength='100' strokeDasharray='5 115'/>
        </g>)}
      </svg>
      {item.nodes.map((node,i)=>{
        const [title,sub]=node.split('/')
        const state=active.some(pair=>pair[0]===i)?'from':active.some(pair=>pair[1]===i)?'to':''
        return <div key={i} className={`flow-node ${state}`} style={{left:positions[i].x,top:positions[i].y,width,height}}><b>{title}</b><small>{sub}</small></div>
      })}
    </>}
  </div>
}

function Player({item}:{item:Mechanism}) {
  const [step,setStep]=useState(0)
  const [playing,setPlaying]=useState(false)
  const [finished,setFinished]=useState(false)
  const [paused,setPaused]=useState(false)
  const [speed,setSpeed]=useState(1)
  const clock=useRef(0)
  const player=useRef<HTMLDivElement>(null)
  const last=item.steps.length-1
  function seek(index:number) {
    clock.current=0
    player.current?.style.setProperty('--elapsed','0')
    setPlaying(false); setFinished(false); setPaused(false); setStep(index)
  }
  useEffect(()=>{
    if(!playing)return
    let frame:number, previous=performance.now()
    function tick(now:number){
      clock.current+=Math.max(0,Math.min(now-previous,100))*speed
      previous=now
      const progress=Math.min(1,clock.current/5500)
      player.current?.style.setProperty('--elapsed',String(progress))
      if(progress<1)frame=requestAnimationFrame(tick)
      else if(step<last){
        clock.current=0
        player.current?.style.setProperty('--elapsed','0')
        setStep(step+1)
      }else{setPlaying(false);setFinished(true)}
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[playing,step,last,speed])
  return <div className='kb-player' ref={player}>
    <Diagram item={item} step={step}/>
    <div className='kb-caption' aria-live='polite' aria-atomic='true'>
      <div><span>{pad(step+1)} / {pad(last+1)}</span><strong>{transitionTitle(item,step)}</strong></div>
      <p>{item.steps[step]}</p>
    </div>
    <div className='kb-track' aria-label='选择流程步骤'>{item.steps.map((_,i)=><button key={i} aria-label={`第 ${i+1} 步：${transitionTitle(item,i)}`} title={transitionTitle(item,i)} aria-current={step===i?'step':undefined} className={i<step?'past':''} onClick={()=>seek(i)}><i/></button>)}</div>
    <div className='kb-controls'>
      <button className='kb-play' onClick={()=>{if(finished)seek(0);setPaused(playing);setPlaying(!playing)}}>{playing?'Ⅱ 暂停':finished?'↻ 重播':`▶ ${paused?'继续':'播放'}`}</button>
      <button disabled={!step} onClick={()=>seek(step-1)}>上一步</button>
      <button disabled={step===last} onClick={()=>seek(step+1)}>下一步</button>
      <button title='回到第一步' aria-label='回到第一步' onClick={()=>seek(0)}>↺</button>
      <select aria-label='播放速度' value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{[0.5,1,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}</select>
    </div>
  </div>
}

function Article({item,open,onLab}:{item:Mechanism;open:(id:string)=>void;onLab:OpenLab}) {
  const stage=stageFor(item.id)
  const isExample=['工作类型','激励设计'].includes(item.category)||['cycle','profit','request','academy','system'].includes(item.id)
  const isDocs=item.source.startsWith('https://www.bittensor.com/')
  return <article className='kb-article'>
    <header><div className='kb-meta'>{item.category} <span>/</span> {isExample?'教学示例':'协议导读'}</div>
      <h2>{item.title}</h2><p>{item.summary}</p>
    </header>
    {stage&&<button className="kb-ex-link" onClick={()=>onLab(stage.id,item.id)}>动手实验 · {stage.title} →</button>}
    <Player item={item}/>
    <div className='kb-note'><strong>理解要点</strong><p>{item.note}</p></div>
    <details className='kb-transcript'><summary>完整流程 · {item.steps.length} 步</summary><ol>{item.steps.map((text,i)=><li key={i}><b>{transitionTitle(item,i)}</b><p>{text}</p></li>)}</ol></details>
    <div className='kb-related'><strong>相关机制</strong>{item.related.map(id=><button key={id} onClick={()=>open(id)}>{findMechanism(id)!.title} ↗</button>)}</div>
    <div className='kb-source'>示意数据，非实时链上参数 · 2026-12-13 整理 <a href={item.source} target='_blank' rel='noreferrer'>{isDocs?(isExample?'协议背景':'官方文档'):'项目资料'} ↗</a></div>
  </article>
}

export default function MechanismLibrary({initialId,onSelect,onLab}:{initialId:string;onLab:OpenLab;onSelect:(id:string)=>void}){
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('')
  const [selected,setSelected]=useState(initialId)
  const list=useRef<HTMLDivElement>(null)
  const results=useMemo(()=>searchMechanisms(query,category),[query,category])
  const current=results.find(item=>item.id===selected)??results[0]
  function filter(q:string,c:string){
    setQuery(q); setCategory(c); setSelected('')
    list.current?.scrollTo(0,0)
  }
  function open(id:string){
    if(!results.some(r=>r.id===id)){setCategory('');setQuery('')}
    setSelected(id)
    window.scrollTo(0,0)
  }
  useLayoutEffect(()=>{
    const container=list.current, active=container?.querySelector<HTMLButtonElement>('[aria-current=true]')
    if(!container||!active)return
    if(active.offsetTop<container.scrollTop||active.offsetTop+active.offsetHeight>container.scrollTop+container.clientHeight)container.scrollTop=active.offsetTop
  },[current,category,query])
  useEffect(()=>{if(current)onSelect(current.id)},[current,onSelect])
  return <div className='page-content kb-page'>
    <div className='kb-heading'><div><div className='section-kicker'>PROTOCOL ATLAS <span>/</span> {mechanisms.length} FLOWS</div><h1>机制知识库</h1></div><button className='kb-open-lab' onClick={()=>onLab('consensus')}>交互实验室 ↗</button>
      <label className='kb-search'><svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'><circle cx='10' cy='10' r='7'/><path d='m15 15 6 6'/></svg>
        <input aria-label='搜索机制' value={query} placeholder='搜索机制、术语或原理，如 Yuma、质押' onChange={e=>filter(e.target.value,category)}/>
        {query&&<button aria-label='清空搜索' onClick={()=>filter('',category)}>×</button>}
      </label>
    </div>
    <div className='kb-filters' aria-label='机制分类'>{['',...categories].map((c,i)=><button key={c} aria-pressed={c===category} onClick={()=>filter(query,c)}>{c||'全部'} <small>{i?mechanisms.filter(m=>m.category===c).length:mechanisms.length}</small></button>)}</div>
    {current?<div className='kb-layout'>
      <aside className='kb-directory'><div className='kb-count' role='status'>机制目录 <span>{results.length} 个结果</span></div>
        <div className='kb-list' ref={list}>{results.map((entry,i)=><button key={entry.id} aria-current={entry===current} onClick={()=>open(entry.id)}><small>{pad(i+1)}</small><span>{entry.title}</span>{entry===current&&<b>›</b>}</button>)}</div>
        <select aria-label='选择机制' value={current.id} onChange={e=>open(e.target.value)}>{results.map((entry,i)=><option key={entry.id} value={entry.id}>{pad(i+1)}　{entry.title}</option>)}</select>
      </aside>
      <Article onLab={onLab} key={current.id} item={current} open={open}/>
    </div>:<div className='kb-empty' role='status'><h2>没有找到匹配的机制</h2><p>试试缩短关键词，或切换到全部分类。</p><button onClick={()=>filter('','')}>清除搜索和筛选</button></div>}
  </div>
}
