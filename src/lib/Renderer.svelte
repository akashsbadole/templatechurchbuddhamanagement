<script lang="ts">
	import { terms, type Config, type Kind } from './config.ts';
	let { config, kind, name }: { config: Config; kind: Kind; name: string } = $props();
	const t = $derived(terms(kind));
</script>
<div class="@container min-h-full p-4" style="background:{config.theme.background};color:{config.theme.text};font-family:{config.theme.font}">
	<header class="mb-4 text-xl font-bold">{name}</header>
	{#each config.sections.filter((s) => s.type !== 'giving' || config.modules.donations) as s}
		<section class="mb-4 p-4 @lg:p-8" style="border-radius:{config.theme.radius}px;{s.type === 'hero' ? `background:${config.theme.primary};color:#fff` : `border:1px solid ${config.theme.primary}`}">
			<h2 class="text-2xl font-semibold @lg:text-4xl">{s.title || (s.type === 'schedule' ? t.schedule : s.type === 'giving' ? t.giving : '')}</h2>
			<p class="whitespace-pre-line">{s.body}</p>
		</section>
	{/each}
</div>
