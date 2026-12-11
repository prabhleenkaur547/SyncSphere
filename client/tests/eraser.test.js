import test from 'node:test';
import assert from 'node:assert/strict';
import { isPointNearElement } from '../src/utils/eraser.js';

test('eraser hit testing detects freehand strokes and misses distant points', () => {
  const stroke = {
    type: 'pencil',
    points: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
    strokeWidth: 3,
  };

  assert.equal(isPointNearElement({ x: 50, y: 5 }, stroke, 4), true);
  assert.equal(isPointNearElement({ x: 50, y: 12 }, stroke, 4), false);
});

test('eraser hit testing detects shape outlines and note interiors', () => {
  const rectangle = {
    type: 'rect',
    start: { x: 0, y: 0 },
    end: { x: 100, y: 60 },
    strokeWidth: 3,
  };
  const ellipse = {
    type: 'circle',
    start: { x: 0, y: 0 },
    end: { x: 40, y: 20 },
  };
  const note = { type: 'note', x: 10, y: 20, width: 100, height: 80 };

  assert.equal(isPointNearElement({ x: 50, y: 1 }, rectangle), true);
  assert.equal(isPointNearElement({ x: 40, y: 10 }, ellipse, 2), true);
  assert.equal(isPointNearElement({ x: 50, y: 50 }, note), true);
  assert.equal(isPointNearElement({ x: 120, y: 120 }, note), false);
});
