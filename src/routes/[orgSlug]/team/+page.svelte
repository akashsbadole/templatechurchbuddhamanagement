<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	{#if data.owner}<form method="post" action="?/invite" class="flex flex-wrap gap-2"><input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Temporary password" required /><select name="role" aria-label="Role"><option>staff</option><option>treasurer</option><option>admin</option></select><button>Add to team</button></form>{/if}
	<form method="post" action="?/password" class="flex flex-wrap gap-2"><input name="current" type="password" placeholder="Current password" required /><input name="next" type="password" placeholder="New password" required /><button>Change password (logs you out)</button></form>
</Shell>
