<script lang="ts">
	import { terms } from '#lib/config.ts';
	import { page } from '$app/state';
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	<h1 class="text-xl font-bold">{terms(page.data.kind ?? 'custom').giving}</h1>
	<form method="post" class="flex flex-wrap gap-2"><input name="donor" placeholder="Donor" required /><input name="fund" placeholder="Fund" value="General" required /><input name="amount" type="number" step="0.01" min="1" placeholder="Amount" required /><button>Record</button></form>
	{#each data.list as d}<p><a class="underline" href="/{data.slug}/donations/{d.receipt_no}">Receipt {d.receipt_no}</a>: {d.donor}, {d.fund}, {d.amount_minor / 100}</p>{/each}
</Shell>
