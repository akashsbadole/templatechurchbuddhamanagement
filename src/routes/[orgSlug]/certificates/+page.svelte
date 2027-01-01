<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	<h1>80G certificates</h1>
	<p>Download each donor’s certificate from the income tax e-filing portal after filing your donation statement, then upload it here to email it.</p>
	<form method="post" action="?/add" enctype="multipart/form-data">
		<input name="donor" placeholder="Donor name" required /><input name="email" type="email" placeholder="Donor email" required />
		<input name="year" placeholder="Year, e.g. 2025-26" pattern="20\d\d-\d\d" required /><input name="pdf" type="file" accept="application/pdf" aria-label="Certificate PDF" required /><button>Upload</button>
	</form>
	{#each data.list as x}
		<form method="post" action="?/send"><span>{x.donor}, {x.year}{x.sent_at ? `, sent ${x.sent_at}` : ''}</span><input type="hidden" name="id" value={x.id} />
			<a class="underline" href="/{data.slug}/certificates/{x.id}" download>Download</a><button>Email to donor</button><button formaction="?/remove">Delete</button></form>
	{/each}
	<h2>Yearly donation statement</h2>
	<form method="get" action="/{data.slug}/certificates/statement" data-sveltekit-reload><input name="year" type="number" min="2000" max="2100" placeholder="Year starting April, e.g. 2026" required /><button>Download CSV</button></form>
	<form method="post" action="?/tax"><input name="receipt" type="number" placeholder="Receipt no." required /><input name="pan" placeholder="Donor PAN" maxlength="10" required /><input name="address" placeholder="Donor address" required /><button>Save donor PAN</button></form>
</Shell>
