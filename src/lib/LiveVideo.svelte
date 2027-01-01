<script lang="ts">
	import { page } from '$app/state';
	import type { liveFor } from './server/live.ts';
	let { live, videos }: ReturnType<typeof liveFor> = $props();
	let chat = $state(false);
	const src = $derived(live?.video ? `https://www.youtube-nocookie.com/embed/${live.video}` : live && 'channel' in live ? `https://www.youtube.com/embed/live_stream?channel=${live.channel}` : '');
</script>
{#if src}
	<section class="space-y-2">
		{#if live?.title}<h2 class="text-xl font-bold">{live.title}</h2>{/if}
		{#if live?.starts}<p>Next live: {live.starts.replace('T', ' at ')}</p>{/if}
		<iframe class="aspect-video w-full" title="Live video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" {src}></iframe>
		{#if live?.chat && live.video}
			{#if chat}<iframe class="h-96 w-full" title="Live chat" src="https://www.youtube.com/live_chat?v={live.video}&embed_domain={page.url.hostname}"></iframe>
			{:else}<button class="border p-2" onclick={() => (chat = true)}>Open live chat (loads YouTube cookies)</button>{/if}
		{/if}
	</section>
{/if}
{#if videos.length}<h2 class="text-xl font-bold">Recordings</h2>
	<ul>{#each videos as v}<li><a class="underline" href="https://www.youtube.com/watch?v={v.video}" rel="noopener" target="_blank">{v.title}</a></li>{/each}</ul>{/if}
