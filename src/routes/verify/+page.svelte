<script lang="ts">let { data, form } = $props();</script>
<main class="mx-auto max-w-md space-y-3 p-4 [&_button]:border [&_button]:p-2">
	{#if form?.message}<p role="status">{form.message}</p>{/if}
	{#if data.token}<form method="post" action="?/confirm"><input type="hidden" name="token" value={data.token} /><button>Verify my email</button></form>
	{:else}<form method="post" action="?/resend"><button>Send verification email</button></form>{/if}
	<a class="underline" href="/">Home</a>
</main>
