import test from 'node:test'
import assert from 'node:assert/strict'
import { sourceModule } from './sourceModule.mjs'
const { mechanisms, categories, graphs, searchMechanisms, findMechanism } = await sourceModule('mechanisms')

test('all mechanisms have unique links, supported categories and reachable related topics',()=>{
  assert.equal(new Set(mechanisms.map(m=>m.id)).size,mechanisms.length)
  for(const m of mechanisms){
    assert.match(m.id,/^[a-z]+$/)
    assert.ok(categories.includes(m.category))
    assert.ok(m.note && m.summary && m.related.length)
    assert.equal(new URL(m.source).protocol,'https:')
    for(const id of m.related)assert.ok(id!==m.id && findMechanism(id),`${m.id} → ${id}`)
  }
  for(const group of categories) assert.ok(searchMechanisms('',group).length)
})

test('every animation frame has a matching explanation and only links existing nodes',()=>{
  for(const m of mechanisms){
    const graph=graphs[m.shape]
    assert.equal(graph.links.length,m.steps.length,m.id)
    assert.equal(graph.points.length,m.nodes.length,m.id)
    assert.equal(new Set(graph.links.flat(2)).size,m.nodes.length,m.id)
    graph.links.forEach((links,i)=>{
      assert.ok(links.length && m.steps[i].length,m.id)
      for(const [from,to] of links)assert.ok(from!==to && m.nodes[from] && m.nodes[to],m.id)
    })
  }
})

test('search handles bilingual aliases, multiple keywords, categories and empty results',()=>{
  for(const [query,id] of [['yUma','yuma'],['裁剪','yuma'],['TAO 滑点','dtao'],['TOP K','topk'],['sn 64','compute'],['hotkey','wallet'],['免疫期','pruning'],['CRPS','forecast'],['commit-reveal','commit']]){
    assert.equal(searchMechanisms(query)[0]?.id,id,query)
  }
  assert.deepEqual(searchMechanisms('','激励设计').length,10)
  assert.deepEqual(searchMechanisms('Yuma','工作类型'),[])
  assert.deepEqual(searchMechanisms('无此内容'),[])
  assert.equal(searchMechanisms('  ').length,mechanisms.length)
})
