export const gpuSpeeds = [2,1,3] as const
export const gpuRequests = [{size:4,deadline:3},{size:2,deadline:2},{size:6,deadline:4},{size:3,deadline:4},{size:2,deadline:5},{size:4,deadline:5}]
export function dispatchRequest(queue:number[], gpu:number, job:{size:number;deadline:number}) {
  if(!Number.isInteger(gpu)||gpu<0||gpu>=gpuSpeeds.length||queue.length!==3||queue.some(n=>!Number.isFinite(n)||n<0)||job.size<=0||!Number.isFinite(job.size)||!Number.isFinite(job.deadline))throw new Error('Invalid dispatch')
  const finish=queue[gpu]+job.size/gpuSpeeds[gpu]
  return { queue:queue.map((n,index)=>index===gpu?finish:n), gpu, finish, onTime:finish<=job.deadline }
}
export function matchesRoom(room:{id:number;name:string;description:string}, query:string) {
  const value=query.trim().toLowerCase()
  const number=value.match(/^(?:sn[\s#-]*|#)0*(\d+)$/i)
  if(number)return room.id===Number(number[1])
  return (room.name+' '+room.id+' '+room.description).toLowerCase().includes(value)
}
