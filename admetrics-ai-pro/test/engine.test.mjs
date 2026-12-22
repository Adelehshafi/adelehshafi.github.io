import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const load = new Function('module', `${readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8')}; return Engine;`);
const Engine = load({});
const offRules = () => {
  const rules = Engine.cloneRules(Engine.RULES);
  ['night', 'burnout', 'scale', 'shield', 'ceiling', 'rebuild'].forEach(k => { rules[k].on = false; });
  return rules;
};
const near = (value, target, tolerance) => assert.ok(Math.abs(value / target - 1) <= tolerance, `${value} is not near ${target}`);

test('the sample week matches the headline numbers', () => {
  const t = Engine.sum(Engine.runWeek(Engine.RULES).totals);
  near(t.spend / Engine.WEEK_BUDGET, .84, .01);
  near(t.spend / t.joins, 68000, .002);
  near(t.saved, 41200000, .002);
  near(t.clicks / t.views, .0482, .002);
});

test('the same rules always give the same week', () => {
  assert.deepEqual(Engine.sum(Engine.runWeek(Engine.RULES).totals), Engine.sum(Engine.runWeek(Engine.RULES).totals));
});

test('no campaign spends more than its daily budget', () => {
  const state = Engine.createState();
  for (let i = 0; i < Engine.HISTORY; i++) {
    Engine.advance(state, Engine.RULES);
    state.campaigns.forEach(c => assert.ok(c.spentToday <= c.budget * 1.0001));
  }
});

test('the burnt-out channel is paused, and stays on when the rule is off', () => {
  const find = rules => Engine.runWeek(rules).campaigns.find(c => c.baseId === 'CMP-883').status;
  assert.equal(find(Engine.RULES), 'paused');
  assert.notEqual(find(offRules()), 'paused');
});

test('night rule and price ceiling change the real bid', () => {
  const c = { target: 3 };
  assert.equal(Engine.effectiveBid(c, Engine.RULES, 12), Engine.RULES.ceiling.max);
  near(Engine.effectiveBid({ target: 1 }, Engine.RULES, 3), .65, 1e-9);
  assert.equal(Engine.effectiveBid({ target: 1 }, offRules(), 3), 1);
});

test('shield removes most bot spend', () => {
  const rules = Engine.cloneRules(Engine.RULES);
  rules.shield.on = false;
  const on = Engine.sum(Engine.runWeek(Engine.RULES).totals), off = Engine.sum(Engine.runWeek(rules).totals);
  assert.ok(on.bots < off.bots * .15);
  assert.equal(off.saved, 0);
});

test('token bucket refills at its rate, exchange guard locks above 5%', () => {
  const bucket = Engine.tokenBucket(5, 10);
  assert.equal(Array.from({ length: 40 }, () => bucket.take(0)).filter(Boolean).length, 10);
  assert.equal(Array.from({ length: 40 }, () => bucket.take(1)).filter(Boolean).length, 5);
  assert.equal(Engine.guardRate(100, 104).rate, 104);
  assert.deepEqual([Engine.guardRate(100, 107).accepted, Engine.guardRate(100, 107).rate], [false, 100]);
});
