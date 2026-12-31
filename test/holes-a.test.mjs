import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../shared/places.js';
import { leaks } from '../tools/leaks.mjs';
// split over two files because it is slow: files run side by side
for (const id of ['mansion', 'lobby', 'apartment', 'survlobby']) test(id + ' has no hole that a head fits through', () => assert.deepEqual(leaks(PLACES[id], { cell: 0.12 }), []));
