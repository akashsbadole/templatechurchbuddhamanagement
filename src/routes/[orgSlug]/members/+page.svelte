<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	import { page } from '$app/state';
	import { terms } from '#lib/config.ts';
	let { data, form } = $props();
	const label: Record<string, string> = { staff_only: 'Staff only', public_in_org: 'All members', hidden: 'Hidden' };
	const staff = $derived(['owner', 'admin', 'staff'].includes(data.role));
	const t = $derived(terms(page.data.kind ?? 'custom'));
</script>
<Shell slug={data.slug} message={form?.message}>
	<h1>{t.member} directory</h1>
	{#if data.role === 'owner' || data.role === 'admin'}<a class="underline" href="/{data.slug}/studio/template">Design your public page</a>{/if}
	<ul class="divide-y rounded-xl bg-white px-3">{#each data.members as m}<li class="py-2">{m.name}{m.household ? `, ${m.household}` : ''}{staff ? ` (${m.visibility})` : ''}</li>{:else}<li class="py-2">No one is listed yet.</li>{/each}</ul>
	{#if staff}
		<h2>Add a {t.member}</h2>
		<form method="post" action="?/add">
			<input name="name" placeholder="Name" required /><input name="household" placeholder="Household" />
			<select name="visibility" aria-label="Visibility"><option value="staff_only">Staff only</option><option value="public_in_org">All members</option><option value="hidden">Hidden</option></select>
			<input name="email" type="email" placeholder="Login email (optional)" /><input name="password" type="password" placeholder="Temporary password" />
			<button>Add</button>
		</form>
		{#each data.requests as r}<form method="post" action="?/decide">{r.name} ({label[r.visibility]}) <input type="hidden" name="id" value={r.id} /><button name="approve" value="yes">Approve</button><button name="approve" value="no">Reject</button></form>{/each}
		<h2>Import and export</h2>
		<a class="underline" href="/{data.slug}/members/csv" download>Export CSV</a>
		<form method="post" action="?/import"><textarea name="csv" aria-label="CSV rows" placeholder="name,household,visibility,phone,consent"></textarea><button>Import CSV</button></form>
	{/if}
	{#each data.members.filter((m) => m.mine) as me}
		<form method="post" action="?/request"><input name="name" value={me.name} aria-label="Your name" required /><select name="visibility" aria-label="Your visibility" value={me.visibility}><option value="staff_only">Staff only</option><option value="public_in_org">All members</option><option value="hidden">Hidden</option></select><button>Request change</button></form>
	{/each}
</Shell>
