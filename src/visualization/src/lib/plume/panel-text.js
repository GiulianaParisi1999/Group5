// Fixed lines of the blackout panel (BlackoutPanel.svelte), here so that tests can check them
// against the stage script word for word (blackout round 5, both mentors).

const fmt = (/** @type {number} */ x) => Math.round(x).toLocaleString('en-GB');

/** Shown in place of the call order while no wind direction is heard or measured. */
export const NO_PHONE = 'No phone list: without a direction the order is no better than the list. Print the broadcast page.';

/**
 * The line after a heard wind is confirmed. The list is the union over the heard cone aged to the
 * end of the hour, so it often does not get shorter; then the line says so and says what changed.
 * @param {number} before sites on the list just before the heard wind
 * @param {number} after sites on the list with it
 * @param {number} direction heard direction, degrees
 */
export function heardLine(before, after, direction) {
	const order = `call order now weighted toward ${direction}°`;
	if (after === before) return `List unchanged (${fmt(after)}) · ${order}`;
	return `List ${fmt(before)} → ${fmt(after)} sites · ${order}`;
}

/**
 * The VOI line's input name once a heard wind is confirmed (blackout round 6, both mentors). The
 * heard state is a different set of weathers (its own cone, speeds and centre), so its expected
 * list is not comparable with the held state's: the count is hidden there and the line only says
 * which input a fresher reading would improve.
 * @param {string} name e.g. 'wind direction'
 */
export const voiHeardName = (name) => `a fresher ${name}`;
