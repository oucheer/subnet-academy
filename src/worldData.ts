import snapshot from './subnetSnapshot.json'
import { subnets } from './Subnets'
export type WorldRoom = { id: number; name: string; description: string; website: string; github: string; activeKeys: number; maxNeurons: number; startup: boolean; emissionEnabled: boolean; featured: boolean; color: string; position: [number, number]; category: string; icon: string }
export const snapshotDate = snapshot.asOf
export const worldRooms: WorldRoom[] = snapshot.subnets.map((row) => {
  const detail = subnets.find((item) => item.id === row.id)
  const color = row.id === 64 ? '#86ddd4' : row.id === 13 ? '#b4a1ef' : row.id === 8 ? '#edbe80' : detail ? '#c4e691' : ['#91c8c5','#a3b9d8','#b9c894','#b4a9d0'][row.id % 4]
  return { ...row, activeKeys: row.activeKeys ?? 0, maxNeurons: row.maxNeurons ?? 0, featured: !!detail, color, position: [0, 0] as [number, number], category: detail?.label ?? '网络子网', icon: detail?.icon ?? '◇' }
})
const featuredPositions: Record<number,[number,number]> = { 1: [-5.8,-4.7], 64: [5.8,-4.7], 13: [-5.8,4.7], 8: [5.8,4.7] }
const lots: [number,number][] = []
for(let z=-6;z<=6;z++) for(let x=-6;x<=6;x++) if(Math.abs(x)>=2 || Math.abs(z)>=2) lots.push([x*4.5,z*4.5])
lots.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))
let lot = 0
for (const room of worldRooms) room.position = featuredPositions[room.id] ?? lots[lot++]
export const featuredRooms = [1,64,13,8].map(id=>worldRooms.find(room=>room.id===id)!)
