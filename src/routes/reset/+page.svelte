<script lang="ts">let { data, form } = $props();</script>
<main class="mx-auto max-w-md space-y-3 p-4 [&_input]:border [&_input]:p-2 [&_button]:border [&_button]:p-2">
	{#if form?.message}<p role="status">{form.message}</p>{/if}
	{#if data.token}<form method="post" action="?/set"><input type="hidden" name="token" value={data.token} /><input name="password" type="password" placeholder="New password" required /><button>Set password</button></form>
	{:else}<form method="post" action="?/send"><input name="email" type="email" placeholder="Email" required /><button>Email me a reset link</button></form>{/if}
	<a class="underline" href="/">Back to log in</a>
</main>
