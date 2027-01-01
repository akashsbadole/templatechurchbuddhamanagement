<script lang="ts">
	import '../app.css';
	import Consent from '#lib/Consent.svelte';
	let { children, data } = $props();
	$effect(() => { navigator.serviceWorker?.register('/sw.js').catch(() => {}); });
</script>
{@render children()}
<Consent ga={data.ga} pixel={data.pixel} />
