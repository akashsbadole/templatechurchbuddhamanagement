<script lang="ts">
	let { data } = $props();
	const o = $derived(data.operator);
</script>
<svelte:head><title>Terms and Conditions</title></svelte:head>
<main class="mx-auto max-w-3xl space-y-3 p-4 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold">
	<h1 class="text-3xl font-bold">Terms and Conditions</h1>
	<p>Last updated December 2026. These terms are an agreement with {o.name}. By creating an account you accept them and confirm you are 18 or over and may act for your organisation.</p>
	<h2>The service</h2><p>Software to manage an organisation’s community, donations, programmes and public page. We may change features.</p>
	<h2>Your duties</h2><p>Keep login details safe, give accurate information, have a lawful basis for the data you enter, get consent before sending messages, and follow the laws on charities, fundraising, tax and privacy that apply to you.</p>
	<h2>Acceptable use</h2><p>No unlawful, hateful, fraudulent or infringing content, no spam, and no attempt to reach another organisation’s data or disrupt the service.</p>
	<h2>Donations and payments</h2><p>Donations are between the donor and the organisation, through the organisation’s own payment account. We do not hold the money. The organisation handles refunds, receipts and tax certificates.</p>
	<h2>Content and third parties</h2><p>You keep your content and let us host and display it to run the service. Payment, messaging and video providers have their own terms.</p>
	<h2>Availability and liability</h2><p>The service is provided as is, without a promise that it is uninterrupted or error free. To the extent the law allows, we are not liable for indirect loss, and our total liability is limited to what you paid us in the past twelve months. Nothing here limits rights or liability that cannot be limited, including consumer rights where you live.</p>
	<h2>Ending use</h2><p>You may stop at any time and export your data. We may suspend accounts that break these terms or the law.</p>
	<h2>Law</h2><p>Disputes go to the courts of {o.courts}, without removing protections your local law guarantees. Contact: {o.email || o.name}.</p>
	<a class="underline" href="/">Home</a> <a class="underline" href="/privacy">Privacy Policy</a>
</main>
