<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
<h1>Prayer and seva requests</h1>
<form method="post" action="?/add"><input name="name" placeholder="Name for the prayer" required /><input name="body" placeholder="Your request" required /><button>Send request</button></form>
{#each data.list as r}<form method="post" action="?/done"><span>{r.name}: {r.body} {r.done ? "(done)" : ""}</span><input type="hidden" name="id" value={r.id} />{#if data.staff && !r.done}<button>Mark done</button>{/if}</form>{/each}
</Shell>
