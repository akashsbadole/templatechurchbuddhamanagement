<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
<h1>Fundraising campaigns</h1>
<p>Donations recorded to a fund with the same name count towards the goal. Progress shows on your public page.</p>
<form method="post" action="?/add"><input name="fund" placeholder="Fund name" required /><input name="goal" type="number" min="1" placeholder="Goal amount" required /><button>Save campaign</button></form>
{#each data.list as k}<p>{k.fund}: {k.raised} of {k.goal}</p><progress class="w-full" max={k.goal} value={k.raised}></progress>{/each}
</Shell>
