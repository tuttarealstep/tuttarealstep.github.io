import test from 'node:test'
import assert from 'node:assert/strict'
import { searchPosts } from '../app/utils/searchPosts.ts'

const sections = [
  { id: '/blog/fish', title: 'Neural fish', content: 'A school of swimming agents.' },
  { id: '/blog/fish#brains', title: 'Brains', content: 'Each fish evolves a tiny neural network over generations.' },
  { id: '/blog/paint', title: 'Painting', content: 'Café lights over the canvas, painted by a model.' },
]

test('all words must match, even across sections of one article', () => {
  assert.deepEqual(searchPosts(sections, 'swimming generations').map(r => r.path), ['/blog/fish'])
  assert.deepEqual(searchPosts(sections, 'swimming canvas'), [])
})

test('search ignores case and accents', () => {
  assert.deepEqual(searchPosts(sections, 'CAFE').map(r => r.path), ['/blog/paint'])
  assert.deepEqual(searchPosts(sections, 'café').map(r => r.path), ['/blog/paint'])
})

test('no match and blank query return nothing', () => {
  assert.deepEqual(searchPosts(sections, 'zebra'), [])
  assert.deepEqual(searchPosts(sections, '   '), [])
})

test('the excerpt comes from the best section and contains the word', () => {
  const [result] = searchPosts(sections, 'tiny network')
  assert.ok(result!.excerpt.includes('tiny neural network'))
})

test('a long section is cut on word boundaries with ellipses', () => {
  const long = 'alpha '.repeat(60) + 'needle ' + 'omega '.repeat(60)
  const [result] = searchPosts([{ id: '/blog/long', title: 'Long', content: long }], 'needle')
  assert.ok(result!.excerpt.includes('needle'))
  assert.ok(result!.excerpt.startsWith('... ') && result!.excerpt.endsWith(' ...'))
  assert.ok(result!.excerpt.length < 160)
  assert.ok(result!.excerpt.replaceAll('...', '').trim().split(' ').every(w => ['alpha', 'needle', 'omega'].includes(w)))
})
