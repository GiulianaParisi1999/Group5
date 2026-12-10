<script>
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	// The frame around every page: a header on top, the page takes the rest of the window.
	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Air and tree triage · Rotterdam</title>
</svelte:head>

<div class="app">
	<header>
		<strong class="title">Air and tree triage · Rotterdam</strong>
		<span class="sub">4TU Hackathon · Group 5</span>
		<nav>
			<a href={resolve('/')} class:active={page.url.pathname === resolve('/')}>Map</a>
			<a href={resolve('/windsim')} class:active={page.url.pathname.startsWith(resolve('/windsim'))}>Wind (prototype)</a>
			<a href={resolve('/plume')} class:active={page.url.pathname === resolve('/plume')}>Industrial plumes</a>
			<a href={resolve('/plume3d')} class:active={page.url.pathname === resolve('/plume3d')}>Plumes in 3D</a>
			<a href={resolve('/smog')} class:active={page.url.pathname === resolve('/smog')}>Smog episode</a>
			<a href={resolve('/shelter')} class:active={page.url.pathname === resolve('/shelter')}>Smoke shelter · Eindhoven</a>
		</nav>
	</header>

	<main>
		{@render children()}
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
	}
	.app {
		display: flex;
		flex-direction: column;
		height: 100vh;
	}
	main {
		flex: 1;
		min-height: 0;
	}
	header {
		display: flex;
		align-items: baseline;
		gap: 1rem;
		padding: 0.5rem 1rem;
		background: #17324a;
		color: #fff;
	}
	.title {
		font-size: 1.05rem;
	}
	.sub {
		font-size: 0.85rem;
		opacity: 0.75;
	}
	nav {
		margin-left: auto;
		display: flex;
		gap: 0.75rem;
		font-size: 0.85rem;
	}
	nav a {
		color: #fff;
		opacity: 0.7;
		text-decoration: none;
	}
	nav a.active {
		opacity: 1;
		text-decoration: underline;
	}
</style>
