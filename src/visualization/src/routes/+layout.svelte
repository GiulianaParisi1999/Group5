<script>
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Rotterdam Wind & Pollution Platform</title>
</svelte:head>

<div class="app">
	<header>
		<strong class="title">Rotterdam Wind &amp; Pollution Platform</strong>
		<span class="sub">4TU Hackathon · Group 5</span>
		<nav>
			<a href={resolve('/plume')} class:active={page.url.pathname.startsWith(resolve('/plume'))}>Regional wind &amp; pollutants</a>
			<a href={resolve('/windsim')} class:active={page.url.pathname.startsWith(resolve('/windsim'))}>Local wind (experimental)</a>
			<a href={resolve('/city')} class:active={page.url.pathname.startsWith(resolve('/city'))}>3D City Map</a>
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
		gap: 0.9rem;
		font-size: 0.85rem;
	}
	nav a {
		color: #fff;
		opacity: 0.75;
		text-decoration: none;
	}
	nav a.active {
		opacity: 1;
		text-decoration: underline;
	}
</style>
