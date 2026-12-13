import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { featuredRooms, snapshotDate, worldRooms } from './worldData'
import { subnets } from './Subnets'
import { RoomWorkshop } from './RoomWorkshop'
import './world.css'
import { matchesRoom } from './roomModel'

const Canvas = lazy(() => import('./WorldCanvas').then(module => ({ default: module.WorldCanvas })))
export default function SubnetWorld({ focusId, activities, onAward, onAdvisor, onLearn }: { focusId: number | null; activities: string[]; onAward: (id:string)=>void; onAdvisor:()=>void; onLearn:()=>void }) {
  const [scope,setScope] = useState<'featured'|'all'>('featured')
  const [selected,setSelected] = useState<number|null>(focusId)
  const [query,setQuery] = useState('')
  const [command,setCommand] = useState<{type:'reset'|'in'|'out';seq:number}>({type:'reset',seq:0})
  const [showMission,setShowMission] = useState(false)
  const [showList,setShowList] = useState(false)
  const [visited,setVisited] = useState<number[]>(()=>{try{const data=JSON.parse(localStorage.getItem('subnet-world-visited')||'[]');return Array.isArray(data)?data.filter((id):id is number=>worldRooms.some(r=>r.id===id)):[]}catch{return[]}})
  const closeMission = useRef<HTMLButtonElement>(null)
  const missionPanel = useRef<HTMLDivElement>(null)
  useEffect(()=>{if(focusId){setSelected(focusId);if(!featuredRooms.some(r=>r.id===focusId))setScope('all')}},[focusId])
  useEffect(()=>{if(selected!==null)setVisited(old=>old.includes(selected)?old:[...old,selected])},[selected])
  useEffect(()=>{try{localStorage.setItem('subnet-world-visited',JSON.stringify(visited))}catch{/* Learning remains available without persistence. */}},[visited])
  useEffect(()=>{
    if(!showMission)return
    const previous=document.activeElement as HTMLElement|null
    const overflow=document.body.style.overflow;document.body.style.overflow='hidden';closeMission.current?.focus()
    const handleKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setShowMission(false);if(event.key==='Tab'){const nodes=missionPanel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,summary');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}}
    document.addEventListener('keydown',handleKey);return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',handleKey);previous?.focus()}
  },[showMission])
  const rooms = useMemo(()=>scope==='featured'?featuredRooms:worldRooms,[scope])
  const filtered = useMemo(()=>worldRooms.filter(room=>matchesRoom(room,query)),[query])
  const room = worldRooms.find(item=>item.id===selected)
  const detail = subnets.find(item=>item.id===selected)
  function selectRoom(id:number){if(!rooms.some(item=>item.id===id))setScope('all');setSelected(id);setQuery('');setShowList(false)}
  function changeScope(value:'featured'|'all'){setScope(value);setSelected(null);setCommand(old=>({type:'reset',seq:old.seq+1}))}
  const snapshotLabel=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(snapshotDate))
  return <div className='world-page'>
    <div className='world-page-header'><div><div className='world-eyebrow'><i/>BITTENSOR, A WORLD TO EXPLORE</div><h1>每个子网，都是一个新世界<span>。</span></h1><p>走进房间，发现它的使命。在动手探索中，成为网络的建设者。</p></div><button className='world-advisor-link' onClick={onAdvisor}><span>⌕</span><div><strong>找到适合你的房间</strong><small>回答 3 个问题，获得方向推荐</small></div><b>↗</b></button></div>
    <section className={'world-surface'+(room?' room-is-open':'')} aria-label='子网探索地图'>
      <Suspense fallback={<div className='world-loading'><i/>正在加载三维世界…</div>}><Canvas paused={showMission} rooms={rooms} selectedId={selected} onSelect={selectRoom} command={command}/></Suspense>
      <div className='map-top-hud'><div className='world-scope-tabs' aria-label='地图范围'><button className={scope==='featured'?'selected':''} onClick={()=>changeScope('featured')}>✳ 入门精选 <span>04</span></button><button className={scope==='all'?'selected':''} onClick={()=>changeScope('all')}>◎ 全网地图 <span>{worldRooms.length}</span></button></div><div className='world-search-wrap'><label className='world-search'><span>⌕</span><input aria-label='搜索地图房间' placeholder='搜索名称或 SN 编号' value={query} onChange={event=>setQuery(event.target.value)}/><button onClick={()=>setShowList(!showList)} aria-label={showList?'收起房间列表':'展开房间列表'}>{showList?'×':'☷'}</button></label>{(query||showList)&&<div className='world-search-results'><small>子网房间 · {filtered.length}</small>{filtered.length?filtered.map(item=><button key={item.id} onClick={()=>selectRoom(item.id)}><span style={{color:item.color}}>SN {String(item.id).padStart(2,'0')}</span><b>{item.name}</b><i>{item.featured?'精选 ✦':'↗'}</i></button>):<p>没有找到对应房间，试试子网名称或编号。</p>}</div>}</div></div>
      <div className='map-world-title'><span className='world-live-label'><i/>INTERACTIVE ATLAS</span><h2>{scope==='featured'?'THE LEARNING DISTRICT':'THE SUBNET CITY'}</h2><p>{scope==='featured'?'4 个精心设计的房间 · 从这里出发':worldRooms.length+' 个子网房间 · 一个开放网络'}</p></div>
      {!room&&<div className='world-first-hint'><span>↗</span><div><strong>点击任意房间，开始探索</strong><small>每个房间都连接着不同的任务与创造者</small></div></div>}
      {room&&<aside className='room-detail-panel' aria-label={room.name+' 子网资料'} style={{'--room-color':room.color} as React.CSSProperties}><div className='room-panel-overline'><span>ROOM / SN {String(room.id).padStart(2,'0')}</span><button onClick={()=>{setSelected(null);setCommand(old=>({type:'reset',seq:old.seq+1}))}} aria-label='关闭房间资料'>×</button></div><div className='room-panel-heading'><div className='room-panel-icon'>{room.icon}</div><div><small>{room.category}</small><h2>{room.name}</h2></div></div><div className='room-panel-state'><i/>{room.featured?'精选学习房间':'Taostats 资料快照'}<span>{visited.includes(room.id)?'已探索 ✓':'新房间'}</span></div><p className='room-panel-description'>{detail?.summary||room.description||'该子网暂未在源页面提供简介。你可以查看项目链接或前往 Taostats 了解当前状态。'}</p>{detail?<><div className='room-info-section'><h3>这个子网有什么用？</h3><p>{detail.purpose}</p></div><div className='room-info-section'><h3>谁适合参与？</h3><div className='room-audience'>{detail.audience.slice(0,3).map(person=><span key={person}>{person}</span>)}</div></div><div className='room-info-section'><h3>你会做的工作</h3><ul>{detail.tasks.map(task=><li key={task}>{task}</li>)}</ul></div></>:<><div className='room-info-section'><h3>网络资料 · 快照</h3><div className='room-node-stats'><span>活跃 Key<b>{room.activeKeys}</b></span><span>神经元上限<b>{room.maxNeurons}</b></span></div><p className='unreviewed-note'>此房间尚未编写中文任务指南。参与要求和适合人群请以项目当前文档为准。</p></div></>}<button className='room-enter-button' onClick={()=>setShowMission(true)}><span>{activities.includes('room-'+room.id)?'再次体验互动':'进入房间 · 动手体验'}</span><b>→</b></button><div className='room-source-links'>{room.github&&<a href={safeUrl(room.github)} target='_blank' rel='noreferrer'>项目代码 ↗</a>}{room.website&&<a href={safeUrl(room.website)} target='_blank' rel='noreferrer'>官网 ↗</a>}<a href={'https://taostats.io/zh/subnets/'+room.id} target='_blank' rel='noreferrer'>Taostats ↗</a></div><small className='room-snapshot-date'>资料快照 2026/{snapshotLabel} · 非实时网络指标</small></aside>}
      <div className='map-controls'><button onClick={()=>setCommand(old=>({type:'in',seq:old.seq+1}))} aria-label='放大地图'>+</button><button onClick={()=>setCommand(old=>({type:'out',seq:old.seq+1}))} aria-label='缩小地图'>−</button><span/><button onClick={()=>{setSelected(null);setCommand(old=>({type:'reset',seq:old.seq+1}))}} aria-label='重置地图视角'>⌖</button></div>
      <div className='world-compass'><span>N</span><i/><b>↗</b></div><div className='map-bottom-hud'><span><i/>拖动旋转 · 滚轮缩放 · 右键平移</span><span className='exploration-count'>已探索 <b>{visited.length}</b> / {worldRooms.length}</span></div>
    </section>
    <div className='world-room-dock'>{featuredRooms.map(item=><button className={selected===item.id?'selected':''} key={item.id} onClick={()=>{setScope('featured');selectRoom(item.id)}} style={{'--room-color':item.color} as React.CSSProperties}><span className='dock-icon'>{item.icon}</span><div><small>SN {String(item.id).padStart(2,'0')} / {item.category}</small><strong>{item.name}</strong></div><b>{activities.includes('room-'+item.id)?'✓':'↗'}</b></button>)}</div>
    <div className='world-learning-note'><span>✦</span><div><strong>新手也能成为 Builder。</strong><span>还不熟悉 Miner 和 Validator？先完成基础教程，再来世界中实践。</span></div><button onClick={onLearn}>开启学习路线 →</button></div>
    {showMission&&room&&<div className='mission-overlay' role='presentation' onClick={()=>setShowMission(false)}><div ref={missionPanel} className='mission-dialog' role='dialog' aria-modal='true' aria-label={room.name+' 房间互动'} onClick={event=>event.stopPropagation()}><div className='mission-dialog-header'><div><span style={{color:room.color}}>{room.icon}</span><div><small>SN {room.id} / INTERACTIVE ROOM</small><strong>{room.name}</strong></div></div><button ref={closeMission} onClick={()=>setShowMission(false)}>返回地图 ×</button></div>{!room.featured&&<div className='generic-mission-note'>此房间提供通用的 Miner 机制教学挑战；不是该子网实际任务的复刻。</div>}<RoomWorkshop key={room.id} roomId={room.id} awarded={activities.includes('room-'+room.id)} onComplete={()=>onAward('room-'+room.id)}/></div></div>}
  </div>
}
function safeUrl(value:string){try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)?url.href:undefined}catch{return undefined}}
