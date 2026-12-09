import { test } from 'node:test';
import assert from 'node:assert/strict';

test('the application opens the regional plume view instead of a district simulation', async () => {
	const { load } = await import('../../routes/+page.js');
	assert.throws(
		() => load(),
		(error) => error.status === 307 && error.location === '/plume'
	);
});
