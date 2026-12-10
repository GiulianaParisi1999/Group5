import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NO_PHONE, heardLine, voiHeardName } from './panel-text.js';

// Blackout round 5: the panel's lines match the stage script (concept.md beats 3a and 3c).
test('panel text (round 5): equal lists say "List unchanged", never "1,357 → 1,357"', () => {
	assert.equal(heardLine(1357, 1357, 260), 'List unchanged (1,357) · call order now weighted toward 260°');
	assert.ok(!heardLine(1357, 1357, 260).includes('→'));
	assert.equal(heardLine(1357, 984, 260), 'List 1,357 → 984 sites · call order now weighted toward 260°');
	assert.ok(NO_PHONE.startsWith('No phone list: without a direction the order is no better than the list'));
});

test('panel (round 5): no ranked list unless canPhone, the truth check folded, no shrink line left', () => {
	const src = readFileSync(new URL('./BlackoutPanel.svelte', import.meta.url), 'utf8');
	const list = src.indexOf('<ol class="list">');
	const gate = src.lastIndexOf('{#if !canPhone}', list);
	assert.ok(gate > 0 && src.indexOf('{:else}', gate) < list, 'the top 8 sits in the canPhone branch');
	assert.ok(!src.includes('Heard wind: <b>'), 'the old shrink line is gone');
	const check = src.indexOf('<details class="check"');
	assert.ok(check > 0 && src.indexOf('<summary>Replay truth: not known to the room</summary>', check) - check < 120, 'the truth check is a closed <details>');
	assert.ok(!/<details class="check"[^\n]*\bopen\b/.test(src), 'and it is not opened by default');
});

// Blackout round 6: the juror must not see "about 426" (held) become "about 562" (heard).
test('panel (round 6): the VOI count is hidden once a heard wind is confirmed, and reworded', () => {
	assert.equal(voiHeardName('wind direction'), 'a fresher wind direction');
	const src = readFileSync(new URL('./BlackoutPanel.svelte', import.meta.url), 'utf8');
	const heard = src.indexOf('{#if voi && blackout.heard}');
	const other = src.indexOf('{:else if voi}', heard);
	const count = src.indexOf('Knowing it would leave about');
	assert.ok(heard > 0 && other > heard, 'the heard branch comes first');
	assert.ok(count > other, 'the count sits only in the not-heard branch');
	const heardBranch = src.slice(heard, other);
	assert.ok(heardBranch.includes('voiHeardName(voi.name)'), 'the heard line names a fresher input');
	assert.ok(!/voi\.(after|now)|expected/.test(heardBranch), 'and shows no expected list size');
	assert.equal(src.match(/<p class="voi">/g)?.length, 2, 'one line per state, same style (no layout change)');
});
