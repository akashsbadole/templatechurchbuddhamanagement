<script lang="ts">
	import Scanner from '#lib/Scanner.svelte';
	import { tick } from 'svelte';
	let code = $state(''), checkForm = $state<HTMLFormElement>();
	import { page } from '$app/state';
	import { terms } from '#lib/config.ts';
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	<h1>{terms(page.data.kind ?? 'custom').schedule}</h1>
	{#if data.staff}
		<form method="post" action="?/add" class="flex flex-wrap gap-2"><input name="title" placeholder="Title" required /><input name="starts_at" type="datetime-local" required /><input name="capacity" type="number" min="1" placeholder="Capacity" required /><label><input name="weekly" type="checkbox" /> weekly</label><button>Add event</button></form>
		<Scanner found={async (c) => { code = c; await tick(); checkForm?.requestSubmit(); }} />
		<form method="post" action="?/checkin" bind:this={checkForm}><input name="token" bind:value={code} placeholder="Scan or paste pass code" required /> <button>Check in</button></form>
	{/if}
	{#each data.events as ev}
		<section class="border p-2"><h2 class="font-bold">{ev.title}, {ev.starts_at.slice(11)}</h2>
			{#each ev.dates as date}<form method="post" action="?/book">{date} <input type="hidden" name="id" value={ev.id} /><input type="hidden" name="date" value={date} /><button>Book</button> {#if data.staff}<button formaction="?/skip">Cancel date</button>{/if}</form>{/each}
			{#each ev.duties as d}<p>{d.name}: {d.duty}</p>{/each}
			{#if data.staff}<form method="post" action="?/assign"><input type="hidden" name="id" value={ev.id} /><select name="member" aria-label="Volunteer">{#each data.members as m}<option value={m.id}>{m.name}</option>{/each}</select><input name="duty" placeholder="Duty" required /><button>Assign</button></form>{/if}
		</section>
	{/each}
	{#each data.passes as p}<figure><img src={p.qr} alt="Check-in pass" /><figcaption>{p.date}: {p.qr_token} <form method="post" action="?/cancel"><input type="hidden" name="token" value={p.qr_token} /><button>Cancel booking</button></form></figcaption></figure>{/each}
</Shell>
