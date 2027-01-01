<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
<h1>Inventory and assets</h1>
<form method="post" action="?/add"><input name="item" placeholder="Item" required /><input name="quantity" type="number" min="0" placeholder="Quantity" required /><input name="location" placeholder="Kept where" required /><button>Add item</button></form>
{#each data.list as i}<form method="post" action="?/adjust"><span>{i.item}: {i.quantity}, {i.location}</span><input type="hidden" name="id" value={i.id} /><input name="by" type="number" placeholder="+ in, - out" aria-label="Change" required /><button>Update stock</button></form>{/each}
</Shell>
