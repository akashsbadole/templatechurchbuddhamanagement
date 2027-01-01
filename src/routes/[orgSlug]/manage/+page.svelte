<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	{#if data.role === 'owner'}<form method="post" action="?/settings" class="flex flex-wrap gap-2"><input name="pay_url" placeholder="Razorpay payment page URL" value={data.payUrl ?? ''} /><input name="webhook_secret" type="password" placeholder="Webhook secret (16+)" /><button>Save settings</button></form>{/if}
	{#if data.role === 'owner'}<form method="post" action="?/stripe" class="flex flex-wrap gap-2"><input name="url" placeholder="Stripe Payment Link" required /><input name="secret" type="password" placeholder="Stripe webhook secret" required /><button>Save Stripe</button></form>{/if}
	{#if data.role === 'owner'}
		<form method="post" action="?/keys" class="flex flex-wrap gap-2"><select name="provider" aria-label="Gateway"><option>razorpay</option><option>stripe</option></select><input name="key_id" placeholder="Key ID (Razorpay)" /><input name="secret" type="password" placeholder="API secret, for refunds" required /><button>Save API keys</button></form>
		<form method="post" action="?/note"><textarea name="note" class="w-full border p-2" maxlength="600" aria-label="Receipt note" placeholder="Receipt note: registration numbers, PAN, tax exemption wording"></textarea><button>Save receipt note</button></form>
	{/if}
	<form method="post" action="?/post"><input name="body" placeholder="Announcement" required /><button>Publish</button></form>
	{#each data.posts as p}<form method="post" action="?/remove">{p.body} <input type="hidden" name="id" value={p.id} /><button>Delete</button></form>{/each}
	<form method="post" action="?/expense"><input name="title" placeholder="Expense" required /><input name="amount" type="number" step="0.01" min="1" placeholder="Amount" required /><button>Record</button></form>
	{#each data.members as m}<form method="post" action="?/member" class="flex flex-wrap gap-1"><input type="hidden" name="id" value={m.id} /><input name="name" value={m.name} aria-label="Name" required /><select name="status" aria-label="Status" value={m.status}><option>active</option><option>inactive</option><option>deceased</option></select><input name="tags" placeholder="tags, comma separated" value={JSON.parse(m.tags).join(', ')} /><button>Update</button></form>{/each}
</Shell>
