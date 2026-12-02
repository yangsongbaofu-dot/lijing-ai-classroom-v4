import test from 'node:test';
import assert from 'node:assert/strict';
import { createAgentRun, advanceAgentRun, decideAgentRun, reviseAgentRun } from '../src/scenes/agents.js';

test('launches dependent tasks together and requires a separate human decision', () => {
  const run = createAgentRun(true);
  assert.equal(run.nodes.research, 'waiting');
  advanceAgentRun(run);
  advanceAgentRun(run);
  assert.equal(run.nodes.research, 'running');
  assert.equal(run.nodes.creation, 'running');
  assert.equal(run.nodes.review, 'waiting');
  advanceAgentRun(run);
  assert.equal(run.nodes.creation, 'done');
  assert.equal(run.nodes.research, 'running');
  advanceAgentRun(run);
  assert.equal(run.nodes.review, 'running');
  advanceAgentRun(run);
  assert.equal(run.nodes.review, 'failed');
  assert.match(run.draft, /社区活动室/);
  advanceAgentRun(run);
  assert.equal(run.nodes.creation, 'retrying');
  assert.equal(run.attempts, 2);
  advanceAgentRun(run);
  assert.match(run.draft, /场地待确认/);
  advanceAgentRun(run);
  assert.equal(run.status, 'awaiting-approval');
  assert.equal(advanceAgentRun(run), false);
  assert.equal(decideAgentRun(run, true), true);
  assert.equal(run.status, 'accepted');
});

test('allows a clean run and routes a returned draft back through review', () => {
  const run = createAgentRun(false);
  while (advanceAgentRun(run)) {
    assert.equal(run.attempts, 1);
  }
  assert.equal(run.status, 'awaiting-approval');
  assert.equal(decideAgentRun(run, false), true);
  assert.equal(run.status, 'returned');
  assert.equal(reviseAgentRun(run), true);
  assert.equal(run.nodes.review, 'running');
  assert.equal(decideAgentRun(run, true), false);
  advanceAgentRun(run);
  assert.equal(run.status, 'awaiting-approval');
});

test('the audit evaluates the draft even when fault injection is off', () => {
  const run = createAgentRun(false);
  for (let i = 0; i < 4; i += 1) advanceAgentRun(run);
  run.draft = run.draft.replace('场地待确认', '活动在社区活动室举行');
  advanceAgentRun(run);
  assert.equal(run.nodes.review, 'failed');
  assert.match(run.finding, /场地待确认/);
});
