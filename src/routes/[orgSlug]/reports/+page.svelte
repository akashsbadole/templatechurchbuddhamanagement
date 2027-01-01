<script lang="ts">
	import { page } from '$app/state';
	import { terms } from '#lib/config.ts';
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	<h1 class="text-xl font-bold">Reports</h1>
	<form method="get" class="flex flex-wrap gap-2"><input type="date" name="from" aria-label="From" /><input type="date" name="to" aria-label="To" /><button>Filter</button></form>
	<p data-testid="totals">Received {data.received / 100}, spent {data.spent / 100}, net {data.net / 100}</p>
	{#each Object.entries(data.funds) as [fund, total]}<p>{fund}: {total / 100}</p>{/each}
	<h2 class="font-bold">Expenses</h2>
	{#each data.expenses as e}<p>{e.at ?? 'undated'} {e.title}: {e.amount_minor / 100}</p>{/each}
	<h2 class="font-bold">{terms(page.data.kind ?? 'custom').giving}</h2>
	{#each data.donations as d}
		<form method="post" class="flex flex-wrap items-center gap-2">#{d.receipt_no} {d.donor}: {d.amount_minor / 100}
			{#if d.refunded}<strong>Refunded {d.refunded / 100}</strong>{:else}<input name="amount" type="number" step="0.01" min="0.01" placeholder="Amount (blank = all)" aria-label="Refund amount" /><input type="hidden" name="receipt" value={d.receipt_no} /><input name="reason" placeholder="Refund reason" required /><button onclick={(e) => { if (!confirm('Refund this donation? Online payments are returned to the donor.')) e.preventDefault(); }}>Refund</button>{/if}</form>
	{/each}
</Shell>
