<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { terms } from './config.ts';
	let { slug, message, children }: { slug: string; message?: string; children: Snippet } = $props();
	const t = $derived(terms(page.data.kind ?? 'custom'));
	const role = $derived<string>(page.data.viewer ?? 'member');
	const links = $derived([
		['members', `${t.member} directory`, 'owner admin treasurer staff member'], ['events', t.schedule, 'owner admin treasurer staff member'],
		['donations', t.giving, 'owner admin treasurer'], ['reports', 'Reports', 'owner admin treasurer'], ['certificates', '80G certificates', 'owner admin treasurer'], ['manage', 'Manage', 'owner admin treasurer staff'],
		['live', 'Live video', 'owner admin staff'], ['requests', 'Requests', 'owner admin treasurer staff member'], ['halls', 'Halls', 'owner admin treasurer staff member'], ['inventory', 'Inventory', 'owner admin staff'], ['campaigns', 'Campaigns', 'owner admin treasurer'], ['messages', 'Messages', 'owner admin'], ['admin', 'Edit records', 'owner admin'], ['team', 'Team', 'owner admin treasurer staff member']
	].filter(([, , who]) => who.split(' ').includes(role)));
</script>
<div class="app min-h-screen bg-stone text-ink">
	<nav class="flex items-center gap-1 overflow-x-auto border-b-4 border-lamp bg-white px-3 py-2 whitespace-nowrap">
		{#each links as [path, label]}<a class="rounded-lg px-3 py-2 {page.url.pathname.startsWith(`/${slug}/${path}`) ? 'bg-ink text-white' : 'hover:bg-stone'}" href="/{slug}/{path}">{label}</a>{/each}
		<a class="px-3 py-2 underline" href="/verify">Verify email</a>
		<form method="post" action="/?/logout"><button>Log out</button></form>
	</nav>
	<main class="mx-auto max-w-3xl space-y-4 p-4">
		{#if message}<p role="alert" class="rounded-lg border-l-4 border-lamp bg-white p-3">{message}</p>{/if}
		{@render children()}
	</main>
</div>
