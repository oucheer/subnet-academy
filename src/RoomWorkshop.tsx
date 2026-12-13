import { useState } from 'react'
import { MiningGame } from './MiningGame'
import { ValidatorLab } from './ValidatorLab'
import { dispatchRequest, gpuRequests as requests, gpuSpeeds } from './roomModel'

const records = [
  { title: '公开的技术论坛讨论', source: 'PUBLIC / 2 小时前', tag: '字段完整 · 公开授权', useful: true, why: '公开且字段完整的数据，符合这个任务的数据要求。' },
  { title: '同一篇讨论的重复副本', source: 'DUPLICATE / 内容指纹相同', tag: '与已收录记录重复', useful: false, why: '内容相同的重复记录不会增加信息量，还会影响数据质量。' },
  { title: '最新开源项目更新日志', source: 'PUBLIC / 1 小时前', tag: '来源可追溯 · 时间有效', useful: true, why: '来源和时间可验证，符合本次任务的时效性要求。' },
  { title: '缺少正文和时间戳的条目', source: 'INCOMPLETE / 元信息缺失', tag: '必填字段不完整', useful: false, why: '字段不完整，消费者无法验证时间或使用正文。' },
  { title: '公开数据集的有效增量', source: 'PUBLIC / 30 分钟前', tag: '新内容 · 结构正确', useful: true, why: '这是结构正确的新记录，可以成为有效增量。' },
  { title: '含私人凭据的日志', source: 'RESTRICTED / 私密内容', tag: '未经授权 · 含敏感字段', useful: false, why: '未经授权的敏感内容不应进入数据集。' },
]
export function RoomWorkshop({ roomId, awarded, onComplete }: { roomId: number; awarded: boolean; onComplete: () => void }) {
  if(roomId===8)return <ValidatorLab awarded={awarded} onComplete={onComplete}/>
  if(roomId===64)return <GpuDispatch awarded={awarded} onComplete={onComplete}/>
  if(roomId===13)return <DataSorter awarded={awarded} onComplete={onComplete}/>
  return <MiningGame compact awarded={awarded} onComplete={onComplete}/>
}
function DataSorter({ awarded,onComplete }: { awarded:boolean;onComplete:()=>void }) {
  const [answers,setAnswers]=useState<boolean[]>([])
  const [reveal,setReveal]=useState(false)
  const [claimed,setClaimed]=useState(false)
  const current=records[answers.length]
  const score=answers.filter((answer,index)=>answer===records[index].useful).length
  function sort(accept:boolean){if(!current||reveal)return;setAnswers([...answers,accept]);setReveal(true)}
  return <div className='room-workshop'><div className='section-kicker'>DATA QUALITY LAB / 6 RECORDS</div><h2>把有效数据送进网络</h2><p className='workshop-sub'>你是数据 Miner。这个教学任务只收录公开、完整且不重复的记录。</p><div className='sorter-progress'>{records.map((record,index)=><i key={record.title} className={index<answers.length?(answers[index]===record.useful?'correct':'wrong'):index===answers.length?'current':''}/>)}</div>{current&&!reveal?<><div className='data-record' draggable onDragStart={event=>event.dataTransfer.setData('text/plain','record')}><span>RECORD 0{answers.length+1}</span><h3>{current.title}</h3><small>{current.source}</small><div>{current.tag}</div><p>↔ 拖到下方收录区或剔除区，也可直接点击操作。</p></div><div className='sorting-bins'><button onClick={()=>sort(true)} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();sort(true)}}><span>＋</span><b>收录</b><small>进入有效数据集</small></button><button onClick={()=>sort(false)} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();sort(false)}}><span>×</span><b>剔除</b><small>排除无效数据</small></button></div></>:reveal?<div className={'sort-feedback '+(answers.at(-1)===records[answers.length-1].useful?'right':'wrong')}><span>{answers.at(-1)===records[answers.length-1].useful?'✓ 判断正确':'↻ 这条还需要留意'}</span><h3>{records[answers.length-1].title}</h3><p>{records[answers.length-1].why}</p><button className='button button-primary' onClick={()=>setReveal(false)}>{answers.length===records.length?'查看本轮结果':'处理下一条'} →</button></div>:<div className='workshop-finish'><span className='finish-stars'>{score>=5?'★★★':score>=3?'★★':'★'}</span><h3>{score} / 6 条判断正确</h3><p>数据 Miner 的贡献不只取决于数量，也取决于数据是否有效、可验证和可使用。</p><div className='campaign-buttons'><button className='button button-secondary' onClick={()=>{setAnswers([]);setReveal(false);setClaimed(false)}}>再试一次 ↻</button><button className='button button-primary' disabled={awarded||claimed} onClick={()=>{onComplete();setClaimed(true)}}>{awarded||claimed?'奖励已领取 ✓':'领取 40 XP ✦'}</button></div></div>}<div className='workshop-footnote'>独立教学关卡 · 不采集或上传任何真实数据 · 不代表该子网的实际评估规则</div></div>
}
function GpuDispatch({awarded,onComplete}:{awarded:boolean;onComplete:()=>void}){
  const [queue,setQueue]=useState<number[]>([0,0,0])
  const [log,setLog]=useState<{gpu:number;finish:number;onTime:boolean}[]>([])
  const [claimed,setClaimed]=useState(false)
  const speeds=gpuSpeeds
  const job=requests[log.length]
  const done=!job
  const delivered=log.filter(item=>item.onTime).length
  function assign(gpu:number){if(!job)return;const result=dispatchRequest(queue,gpu,job);setQueue(result.queue);setLog([...log,{gpu,finish:result.finish,onTime:result.onTime}])}
  return <div className='room-workshop'><div className='section-kicker'>GPU DISPATCH LAB / 6 REQUESTS</div><h2>让请求找到合适的 GPU</h2><p className='workshop-sub'>把推理任务分配给三个不同速度的节点。注意已有队列：更快的节点也可能更拥挤。</p>{!done?<><div className='inference-request'><span>REQUEST 0{log.length+1}</span><h3>推理任务 #{log.length+1}</h3><div><span>工作量 <b>{job.size} 单位</b></span><span>截止时间 <b>{job.deadline} 秒</b></span></div><small>所有任务从模拟时刻 0 开始排队，节点依次处理任务。</small></div><div className='gpu-dispatch'>{speeds.map((speed,index)=><button key={index} onClick={()=>assign(index)}><span className='gpu-status'><i/>GPU 0{index+1}</span><div className='gpu-drawing'><i/><i/><i/></div><b>{speed} <small>单位 / 秒</small></b><p>已排队 {queue[index].toFixed(1)}s</p><span className={'dispatch-estimate '+(queue[index]+job.size/speed<=job.deadline?'good':'late')}>完成于 {(queue[index]+job.size/speed).toFixed(1)}s</span><strong>分配任务 →</strong></button>)}</div></>:<div className='workshop-finish'><span className='finish-stars'>{delivered>=5?'★★★':delivered>=3?'★★':'★'}</span><h3>{delivered} / 6 次准时交付</h3><p>算力速度只是一个因素。合理调度与稳定交付，同样影响用户能否得到有效的服务。</p><div className='campaign-buttons'><button className='button button-secondary' onClick={()=>{setQueue([0,0,0]);setLog([]);setClaimed(false)}}>重新调度 ↻</button><button className='button button-primary' disabled={awarded||claimed} onClick={()=>{onComplete();setClaimed(true)}}>{awarded||claimed?'奖励已领取 ✓':'领取 40 XP ✦'}</button></div></div>}{log.length>0&&<div className='dispatch-log'>{log.map((entry,index)=><div key={index}><span>#{index+1} → GPU {entry.gpu+1}</span><b>{entry.finish.toFixed(1)}s</b><small className={entry.onTime?'good':'late'}>{entry.onTime?'准时 ✓':'超时'}</small></div>)}</div>}<div className='workshop-footnote'>独立教学关卡 · 固定请求与简化计算 · 不代表 Chutes 的实际调度或激励算法</div></div>
}
