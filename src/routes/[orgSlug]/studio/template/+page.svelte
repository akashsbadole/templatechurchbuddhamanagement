<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import Renderer from '#lib/Renderer.svelte';
	import { presets } from '#lib/config.ts';
	let { data, form } = $props();
	let config = $state(untrack(() => structuredClone(data.draft)));
	let mobile = $state(false);
	const move = (i: number) => config.sections.splice(i - 1, 0, ...config.sections.splice(i, 1));
</script>
<div class="grid gap-4 p-4 md:grid-cols-[20rem_1fr] [&_button]:border [&_button]:px-2 [&_button]:py-1">
	<aside class="space-y-3">
		{#if form?.message}<p role="status">{form.message}</p>{/if}
		<div class="flex flex-wrap gap-1">{#each Object.entries(presets) as [label, p]}<button onclick={() => (config = structuredClone(p))}>{label}</button>{/each}</div>
		{#each ['primary', 'background', 'text'] as const as key}<label class="flex justify-between">{key}<input type="color" bind:value={config.theme[key]} /></label>{/each}
		<label class="block">Corner radius <input type="range" min="0" max="32" bind:value={config.theme.radius} /></label>
		<label class="block">Font <select bind:value={config.theme.font}><option>serif</option><option>sans-serif</option></select></label>
		{#each ['bookings', 'donations'] as const as m}<label class="mr-2"><input type="checkbox" bind:checked={config.modules[m]} /> {m}</label>{/each}
		{#each config.sections as s, i}
			<fieldset class="border p-2"><legend>{s.type}</legend>
				<select aria-label="Section type" bind:value={s.type}><option>hero</option><option>text</option><option>schedule</option><option>giving</option></select>
				<input class="w-full border" aria-label="Title" bind:value={s.title} /><textarea class="w-full border" aria-label="Text" bind:value={s.body}></textarea>
				<button disabled={i === 0} onclick={() => move(i)}>Up</button> <button onclick={() => config.sections.splice(i, 1)}>Remove</button>
			</fieldset>
		{/each}
		<button onclick={() => config.sections.push({ type: 'text', title: 'New section', body: '' })}>Add section</button>
		<form method="post" action="?/save" use:enhance={() => async ({ update }) => { await update({ reset: false }); config = structuredClone(data.draft); }} class="flex flex-wrap gap-1">
			<input type="hidden" name="config" value={JSON.stringify(config)} />
			<button>Save draft</button><button formaction="?/publish">Publish</button><button formaction="?/rollback">Rollback</button>
		</form>
		<a class="underline" href="/{data.slug}?preview=draft">Open saved draft</a>
	</aside>
	<div>
		<button onclick={() => (mobile = !mobile)}>{mobile ? 'Desktop view' : 'Mobile view'}</button>
		<div class="mx-auto mt-2 border" style="max-width:{mobile ? '390px' : '100%'}"><Renderer {config} kind={data.kind} name={data.name} /></div>
	</div>
</div>
