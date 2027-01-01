<script lang="ts">
	import LampScene from '#lib/LampScene.svelte';
	let { form } = $props();
	const places = [
		{ name: 'Temples', words: 'Seva, Darshan and Donations', tone: 'bg-[#8a2f12]' },
		{ name: 'Churches', words: 'Services and Giving', tone: 'bg-[#1e3a5f]' },
		{ name: 'Buddha Vihars', words: 'Vandana, Dhamma and Dana', tone: 'bg-[#1f5132]' }
	];
</script>
<svelte:head><title>Temple, Church and Buddha Vihar management</title></svelte:head>
<div class="bg-stone text-ink">
	<header class="relative overflow-hidden bg-[radial-gradient(ellipse_at_70%_40%,#3b2a5c,#1c1b3a_60%)] px-4 pt-6 pb-28 text-white">
		<LampScene />
		<nav class="relative mx-auto flex max-w-5xl justify-between"><span class="font-display text-xl">Sanctum</span><a class="underline" href="#login">Log in</a></nav>
		<div class="rise relative mx-auto max-w-5xl pt-14 md:pt-24">
			<h1 class="font-display max-w-xl text-4xl leading-tight md:text-5xl">One place to run your temple, church or Buddha Vihar</h1>
			<p class="mt-5 max-w-xl text-lg text-white/80">Keep your community’s records, receive offerings, plan programmes and publish your own page.</p>
			<a class="mt-8 inline-block rounded-full bg-lamp px-7 py-3 font-semibold text-ink" href="#start">Create your organisation</a>
		</div>
	</header>
	<section class="mx-auto -mt-16 grid max-w-5xl gap-4 px-4 sm:grid-cols-3" aria-label="Made for">
		{#each places as p}<article class="{p.tone} rise lift relative rounded-t-[999px] rounded-b-2xl px-4 pt-20 pb-6 text-center text-white shadow-lg"><h2 class="font-display text-2xl">{p.name}</h2><p class="mt-1 text-white/85">{p.words}</p></article>{/each}
	</section>
	<section class="mx-auto grid max-w-5xl gap-x-10 gap-y-6 px-4 py-16 md:grid-cols-2">
		{#each [['Know your community', 'Households, privacy levels, approvals and CSV import and export.'], ['Account for every offering', 'Numbered receipts, online payments, refunds, expenses and reports.'], ['Run your programmes', 'Weekly events, bookings, volunteer duties and QR check-in.'], ['Stay in touch', 'Announcements, live video, and SMS or WhatsApp to those who agreed.'], ['Care for requests', 'Prayer and seva requests, visible only to the sender and your staff.'], ['Share your space', 'Hall requests with approval and clash checks.'], ['Know what you hold', 'An inventory register for vessels, furniture, books and supplies.'], ['Raise funds openly', 'Campaign goals with live progress on your public page.']] as [title, text]}
			<div class="reveal border-t-2 border-lamp pt-3"><h3 class="font-display text-xl">{title}</h3><p class="mt-1 text-stone-600">{text}</p></div>{/each}
	</section>
	<section class="bg-white px-4 py-16">
		<div class="mx-auto max-w-5xl"><h2 class="font-display text-3xl">Start in three steps</h2>
			<ol class="mt-8 grid gap-6 md:grid-cols-3">{#each [['Create', 'Name your organisation and choose temple, church or Buddha Vihar.'], ['Design', 'Pick a theme and publish your public page.'], ['Invite', 'Add your team and your community.']] as [title, body], i}<li class="reveal rounded-2xl bg-stone p-5"><span class="font-display text-4xl text-lamp">{i + 1}</span><h3 class="font-display text-xl">{title}</h3><p class="text-stone-600">{body}</p></li>{/each}</ol>
			<h2 class="font-display mt-14 text-3xl">Common questions</h2>
			{#each [['Who can see our members?', 'You choose for each person: all members, staff only, or hidden.'], ['Can we take online donations?', 'Yes, through your own Razorpay or Stripe account.'], ['Does it work on a phone?', 'Yes. You can also install it on your home screen.']] as [q, a]}<details class="mt-3 border-b pb-3"><summary class="cursor-pointer font-semibold">{q}</summary><p class="mt-2 text-stone-600">{a}</p></details>{/each}
		</div>
	</section>
	<main class="app mx-auto grid max-w-5xl items-start gap-6 px-4 py-16 md:grid-cols-2">
		{#if form?.message}<p role="alert" class="rounded-lg border-l-4 border-lamp bg-white p-3 md:col-span-2">{form.message}</p>{/if}
		<div id="start"><h2>Create your organisation</h2>
			<form method="post" action="?/signup">
				<input name="name" placeholder="Name" required /><input name="slug" placeholder="web-address" required />
				<select name="type" aria-label="Type"><option>temple</option><option>church</option><option value="vihar">Buddha Vihar</option><option>custom</option></select>
				<input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password (10+)" required />
				<input name="code" placeholder="Invite code (if required)" /><label class="w-full"><input name="accept" type="checkbox" required /> I am 18 or over and accept the <a class="underline" href="/terms">Terms</a> and <a class="underline" href="/privacy">Privacy Policy</a></label><button>Create</button>
			</form></div>
		<div id="login"><h2>Log in</h2>
			<form method="post" action="?/login"><input name="slug" placeholder="web-address" required /><input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required /><button>Log in</button></form>
			<a class="underline" href="/reset">Forgot password?</a></div>
	</main>
	<footer class="bg-ink px-4 py-8 text-center text-white"><a class="underline" href="/privacy">Privacy Policy</a> · <a class="underline" href="/terms">Terms and Conditions</a></footer>
</div>
