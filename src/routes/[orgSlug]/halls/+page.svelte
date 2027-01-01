<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
<h1>Hall booking</h1>
<form method="post" action="?/add"><input name="hall" placeholder="Hall" required /><input name="purpose" placeholder="Purpose" required /><label>From <input name="starts" type="datetime-local" required /></label><label>To <input name="ends" type="datetime-local" required /></label><button>Request hall</button></form>
{#each data.list as h}<form method="post" action="?/decide"><span>{h.hall}: {h.starts.replace("T", " ")} to {h.ends.replace("T", " ")}, {h.purpose} ({h.approved ? "approved" : "waiting"})</span><input type="hidden" name="id" value={h.id} />{#if data.staff}{#if !h.approved}<button name="op" value="approve">Approve</button>{/if}<button name="op" value="remove">Remove</button>{/if}</form>{/each}
</Shell>
