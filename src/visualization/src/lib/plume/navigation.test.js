import { test } from 'node:test';
import assert from 'node:assert/strict';

test('the application opens the regional plume view instead of a district simulation', async () => {
	const { load } = await import('../../routes/+page.js');
	assert.throws(
		() => load(),
		(error) => error.status === 307 && error.location === '/plume'
	);
});

test('old wind map links open the regional plume view', async () => {
	const { load } = await import('../../routes/windsim/+page.js');
	assert.throws(() => load(), (error) => error.status === 307 && error.location === '/plume');
});
