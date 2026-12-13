import test from 'node:test'
import assert from 'node:assert/strict'
import { sourceModule } from './sourceModule.mjs'
const { initialExperiment: demo, calculate, consensus, quote, stages, stageFor, validStage } = await sourceModule('experimentModel')
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`)
const total = a => a.reduce((x,y)=>x+y,0)

test('Yuma clips each miner separately before normalizing ranks',()=>{
  const r = calculate(demo)
  assert.deepEqual(r.limits,[.1,.5,.3])
  close(r.raw[0],.3)
  close(r.ranks[0],.1)
  close(r.rankTotal,.725)
  close(r.shares[0],.1/.725)
  close(r.alpha,410*.1/.725)
  close(total(r.payouts),410)
  assert.equal(r.validatorBudget,410)
  assert.equal(r.ownerBudget,180)
})
test('support exactly at 50% counts; minority scores do not set the cap',()=>{
  const change = stake=>demo.ballots.map((row,i)=>i===2?{...row,stake}:row)
  assert.equal(consensus(change(74),'yuma').limits[0],.1)
  assert.equal(consensus(change(75),'yuma').limits[0],.9)
  assert.equal(consensus(change(90),'yuma').limits[0],.9)
  const high = calculate({...demo,ballots:change(90)})
  assert.ok(high.profit>calculate(demo).profit)
})
test('Null selects first of tied leaders, raw mode averages, row scaling does not matter',()=>{
  const ballots=demo.ballots.map(b=>({...b,stake:20,scores:b.scores.map(s=>s*2)}))
  const r=consensus(ballots,'null')
  assert.equal(r.leader,0)
  assert.deepEqual(r.shares,[.1,.6,.3])
  close(consensus(ballots,'raw').shares[0],1.1/3)
})
test('no miner with shared support leaves zero miner payouts without NaN or invented income',()=>{
  const ballots = demo.ballots.map((b,i)=>({...b,scores:b.scores.map((_,j)=>Number(i===j))}))
  const r = calculate({...demo,ballots})
  assert.equal(r.minerBudget,0)
  assert.equal(r.validatorBudget,820)
  assert.deepEqual(r.shares,[0,0,0])
  assert.equal(r.breakEven,null)
  assert.equal(r.priceFloor,null)
  assert.equal(r.profit,-20)
})
test('exchange uses net input and conserves quote against costs; deeper pools reduce price impact',()=>{
  const q=quote(100,.02,100,.3)
  close(q.received,2*99.7/199.7)
  close(q.spot,q.received+q.feeCost+q.impact)
  assert.ok(quote(100,.02,1000,.3).received>q.received)
  assert.equal(quote(0,.02,100,.3).received,0)
})
test('one-off registration, operating losses, exact break-even price and period',()=>{
  const r=calculate(demo)
  close(r.profit,30*(r.trade.received-.6)-2)
  close(calculate({...demo,price:r.priceFloor}).profit,0)
  assert.equal(calculate({...demo,registration:r.dailyNet*5}).breakEven,5)
  assert.equal(calculate({...demo,cost:5}).breakEven,null)
  assert.equal(calculate({...demo,registration:0}).breakEven,0)
})
test('three role budgets and individual shares always conserve total issuance',()=>{
  for(const mode of ['raw','yuma','null'])for(const owner of [0,18,33])for(const validators of [10,30,50]){
    if(owner+validators>67)continue
    const r=calculate({...demo,mode,owner,validators,issuance:7200})
    close(total(r.payouts)+r.ownerBudget+r.validatorBudget,7200)
    close(total(r.shares),1)
  }
})
test('all lab links resolve to library articles and valid stages',async()=>{
  const { findMechanism }=await sourceModule('mechanisms')
  for(const stage of stages){
    assert.equal(validStage(stage.id),stage.id)
    assert.ok(findMechanism(stage.topic))
    for(const id of stage.topics){assert.ok(findMechanism(id));assert.equal(stageFor(id),stage)}
  }
  assert.equal(validStage('missing'),'consensus')
})
