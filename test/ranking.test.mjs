import assert from 'node:assert/strict'
import test from 'node:test'
import { addRanking, moveRanking, removeRanking } from '../src/lib/ranking.mjs'

test('adds a candidate once and preserves ranking order', () => {
  assert.deepEqual(addRanking([], 4), [4])
  assert.deepEqual(addRanking([4], 2), [4, 2])
  assert.deepEqual(addRanking([4, 2], 4), [4, 2])
})

test('removes a candidate without changing the order of the rest', () => {
  assert.deepEqual(removeRanking([4, 2, 7], 2), [4, 7])
  assert.deepEqual(removeRanking([4, 2, 7], 99), [4, 2, 7])
})

test('moves a candidate up or down and ignores boundary moves', () => {
  assert.deepEqual(moveRanking([4, 2, 7], 2, -1), [2, 4, 7])
  assert.deepEqual(moveRanking([4, 2, 7], 2, 1), [4, 7, 2])
  assert.deepEqual(moveRanking([4, 2, 7], 4, -1), [4, 2, 7])
  assert.deepEqual(moveRanking([4, 2, 7], 7, 1), [4, 2, 7])
})
