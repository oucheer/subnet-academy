export type Allocation = { quality: number; stability: number; speed: number }
export type Upgrade = 'none' | 'cache' | 'monitor' | 'distill'
export const BUDGET = 12
export const rounds = [
  { name: '第一轮 · 初次评估', event: '常规请求', icon: '◎', description: 'Validator 更看重任务质量。建立一组有效且稳定的响应。', weights: [0.5, 0.3, 0.2], rivals: [64, 70], goal: '先建立质量，再平衡在线率与速度。' },
  { name: '第二轮 · 请求高峰', event: '流量突增', icon: 'ϟ', description: '请求涌入，速度的评估权重提高。缓存升级可以帮助应对。', weights: [0.25, 0.2, 0.55], rivals: [69, 75], goal: '重新分配预算，把资源投向本轮的重点。' },
  { name: '第三轮 · 节点波动', event: '网络抖动', icon: '⌁', description: '在线率下降 12 点，Validator 更看重可用性。监控升级可抵消这次扣分。', weights: [0.25, 0.6, 0.15], rivals: [70, 77], goal: '保障稳定交付，别只追求单项峰值。' },
] as const
export function totalAllocation(a: Allocation) { return a.quality + a.stability + a.speed }
export function evaluateRound(round: number, a: Allocation, upgrade: Upgrade) {
  if (!Number.isInteger(round) || round < 0 || round >= rounds.length) throw new Error('Invalid round')
  if (Object.values(a).some((n) => !Number.isInteger(n) || n < 0 || n > 8) || totalAllocation(a) > BUDGET) throw new Error('Invalid allocation')
  const event = rounds[round]
  const quality = Math.min(100, 40 + a.quality * 7 + (upgrade === 'distill' ? 9 : 0))
  const stability = Math.min(100, Math.max(0, 40 + a.stability * 7 - (round === 2 && upgrade !== 'monitor' ? 12 : 0) + (upgrade === 'monitor' ? 5 : 0)))
  const speed = Math.min(100, 40 + a.speed * 7 + (upgrade === 'cache' ? 12 : 0))
  const score = Math.round(quality * event.weights[0] + stability * event.weights[1] + speed * event.weights[2])
  const share = score / (score + event.rivals[0] + event.rivals[1])
  const place = 1 + event.rivals.filter((rival) => rival > score).length
  return { round, quality, stability, speed, score, share, place, reward: Math.round(1000 * share), allocation: { ...a }, upgrade }
}
export type RoundResult = ReturnType<typeof evaluateRound>
