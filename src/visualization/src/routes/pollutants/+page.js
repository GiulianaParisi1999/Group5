import { redirect } from '@sveltejs/kit';

// This view is now a layer of the combined workspace at /.
export function load() {
	redirect(307, '/?layers=evaluation,land');
}
