<script lang="ts">
	import { page } from '$app/state';
	import { terms } from '#lib/config.ts';
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	{#if data.owner}<h2 class="font-bold">Team and logins</h2>
		{#each data.team.filter((u) => u.role !== 'owner') as u}<form method="post" action="?/role">{u.email} <input type="hidden" name="id" value={u.id} /><select name="role" value={u.role} aria-label="Role"><option>admin</option><option>treasurer</option><option>staff</option><option>member</option><option value="remove">remove access</option></select><button>Apply</button></form>{/each}{/if}
	<h2 class="font-bold">{terms(page.data.kind ?? 'custom').member} contacts</h2>
	{#each data.members as m}<form method="post" action="?/contact">{m.name} <input type="hidden" name="id" value={m.id} /><input name="phone" value={m.phone} aria-label="Phone" /><label><input type="checkbox" name="consent" value="yes" checked={m.consent === 'yes'} /> consent</label><button>Save</button><button formaction="?/erase" onclick={(e) => { if (!confirm('Erase this person permanently?')) e.preventDefault(); }}>Erase</button></form>{/each}
	{#each [['event', data.events], ['household', data.households]] as const as [kind, items]}<h2 class="font-bold">{kind}s</h2>
		{#each items as x}<form method="post" action="?/change"><input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={x.id} /><input name="title" value={x.title ?? x.name} aria-label="Name" />{#if kind === 'event'}<input name="capacity" type="number" value={x.capacity} aria-label="Capacity" />{/if}<button name="op" value="edit">Save</button><button name="op" value="delete">Delete</button></form>{/each}{/each}
	<h2 class="font-bold">Expenses</h2>
	{#each data.expenses as x}<form method="post" action="?/change"><input type="hidden" name="kind" value="expense" /><input type="hidden" name="id" value={x.id} />{x.title}: {Number(x.amount_minor) / 100} <button name="op" value="delete">Delete</button></form>{/each}
	<h2 class="font-bold">Correct donations</h2>
	{#each data.donations as d}<form method="post" action="?/change"><input type="hidden" name="kind" value="donation" /><input type="hidden" name="id" value={d.receipt_no} />#{d.receipt_no} <input name="donor" value={d.donor} aria-label="Donor" /><input name="fund" value={d.fund} aria-label="Fund" /><button name="op" value="edit">Save</button></form>{/each}
</Shell>
