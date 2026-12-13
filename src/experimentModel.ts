export const stages = [
  { id: 'consensus', title: '评分与共识', topic: 'yuma', topics: ['network','system','validator','yuma','null','permit','proportion','hybrid','miner'] },
  { id: 'rewards', title: '奖励分配', topic: 'split', topics: ['split','emissions','stake','root','bonds','epoch','tracks'] },
  { id: 'market', title: '兑换与滑点', topic: 'dtao', topics: ['dtao'] },
  { id: 'profit', title: '经营盈亏', topic: 'profit', topics: ['profit','registration','cycle','pruning','compute'] },
] as const
export type LabStage = typeof stages[number]['id']
export function stageFor(topic: string) {
  return stages.find(s => s.topics.some(t => t === topic))
}
export function validStage(value: string): LabStage {
  return stages.find(s => s.id === value)?.id ?? 'consensus'
}
export type Ballot = { stake: number; scores: number[] }
export type Experiment = {
  mode: 'yuma' | 'null' | 'raw'; ballots: Ballot[]; miner: number
  issuance: number; owner: number; validators: number; take: number; delegation: number
  price: number; depth: number; fee: number; registration: number; cost: number; days: number
}
export const initialExperiment: Experiment = {
  mode: 'yuma', miner: 0,
  ballots: [
    { stake: 40, scores: [10, 60, 30] },
    { stake: 35, scores: [10, 50, 40] },
    { stake: 25, scores: [90, 5, 5] },
  ],
  issuance: 1000, owner: 18, validators: 41, take: 10, delegation: 60,
  price: 0.02, depth: 1000, fee: 0.3, registration: 2, cost: 0.6, days: 30,
}
const sum = (values: number[]) => values.reduce((a,b) => a+b, 0)
function normalize(values: number[]) {
  const total = sum(values)
  return values.map(v => total ? v/total : 0)
}

// Columns are miners. Compare support in raw stake units, including exact 50:50 ties.
export function consensus(ballots: Ballot[], mode: Experiment['mode']) {
  const stakes = ballots.map(b => b.stake)
  const total = sum(stakes)
  const leader = stakes.indexOf(Math.max(...stakes))
  const rows = ballots.map(b => normalize(b.scores))
  const columns = rows[0].map((_,i) => rows.map(row => row[i]))
  const limits = columns.map(column => {
    const order = column.map((value,i) => ({value, stake: stakes[i]})).sort((a,b) => b.value-a.value)
    let support = 0
    for (const {value, stake} of order) {
      support += stake
      if (2*support >= total) return value
    }
    return 0
  })
  const clipped = rows.map(row => row.map((v,i) => Math.min(v,limits[i])))
  const weighted = (matrix: number[][]) => columns.map((_,j) => sum(matrix.map((row,i) => row[j]*stakes[i]))/total)
  const raw = weighted(rows)
  const ranks = mode === 'null' ? rows[leader] : mode === 'raw' ? raw : weighted(clipped)
  return { rows, stakes: normalize(stakes), leader, limits, clipped, raw, ranks, shares: normalize(ranks), rankTotal: sum(ranks) }
}

// Fixed 50:50 pool; `depth` is the initial alpha reserve, price is TAO per alpha.
export function quote(alpha: number, price: number, depth: number, fee: number) {
  const spot = alpha * price
  const net = alpha * (1 - fee/100)
  const afterFee = net * price
  const received = afterFee * depth / (depth + net)
  return { spot, received, feeCost: spot-afterFee, impact: afterFee-received, impactRate: net/(depth+net) }
}

export function calculate(p: Experiment) {
  const c = consensus(p.ballots,p.mode)
  const ownerBudget = p.issuance*p.owner/100
  const minerBudget = c.rankTotal ? p.issuance*(100-p.owner-p.validators)/100 : 0
  // Only the all-zero Yuma case redirects the unallocated miner budget in this model.
  const validatorBudget = p.issuance-ownerBudget-minerBudget
  const payouts = c.shares.map(v => v*minerBudget)
  const alpha = payouts[p.miner]
  const trade = quote(alpha,p.price,p.depth,p.fee)
  const dailyNet = trade.received-p.cost
  const profit = p.days*dailyNet-p.registration
  const breakEven = p.registration === 0 ? 0 : dailyNet>0 ? Math.max(1,Math.ceil(p.registration/dailyNet-1e-10)) : null
  const priceFloor = alpha>0 ? (p.cost+p.registration/p.days)/(trade.received/p.price) : null
  return { ...c, ownerBudget, minerBudget, validatorBudget, payouts, alpha, trade, dailyNet, profit, breakEven, priceFloor }
}
export type Outcome = ReturnType<typeof calculate>
