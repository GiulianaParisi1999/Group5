<script>
	import favicon from '#lib/assets/favicon.svg';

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
</style>
