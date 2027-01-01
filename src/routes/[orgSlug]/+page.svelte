<script lang="ts">
	import LiveVideo from '#lib/LiveVideo.svelte';
	import Renderer from '#lib/Renderer.svelte';
	let { data } = $props();
</script>
<Renderer config={data.config} kind={data.kind} name={data.name} />
<div class="space-y-3 p-4">
	<LiveVideo live={data.live} videos={data.videos} />
	{#each data.campaigns as k}<div><strong>{k.fund}</strong>: ₹{k.raised} raised of ₹{k.goal}<progress class="block w-full" max={k.goal} value={k.raised}></progress></div>{/each}
	{#each data.posts as p}<p>{p.body}</p>{/each}
	{#if data.payUrl && data.config.modules.donations}<a class="underline" href={data.payUrl} rel="noopener">Donate online</a>{/if}
	{#if data.stripeUrl && data.config.modules.donations}<a class="ml-3 underline" href={data.stripeUrl} rel="noopener">Donate by card (Stripe)</a>{/if}
</div>
<footer class="p-4 text-sm"><a class="underline" href="/privacy">Privacy</a> · <a class="underline" href="/terms">Terms</a></footer>
