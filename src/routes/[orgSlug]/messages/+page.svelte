<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	<h1 class="text-xl font-bold">Messages</h1>
	<p>Only active members with a phone number and recorded consent receive messages.</p>
	<form method="post" class="space-y-2"><select name="channel" aria-label="Channel"><option value="sms">SMS</option><option value="whatsapp">WhatsApp</option></select><textarea name="text" class="w-full border p-2" aria-label="Message" maxlength="500" required></textarea><button>Send</button></form>
	<p>Export: {#each ['contacts', 'donations', 'expenses', 'audit'] as k}<a class="mr-3 underline" href="/{data.slug}/export/{k}" download>{k}</a>{/each}</p>
</Shell>
