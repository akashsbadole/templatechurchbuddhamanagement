<script lang="ts">
	let { data } = $props();
	const o = $derived(data.operator);
</script>
<svelte:head><title>Privacy Policy</title></svelte:head>
<main class="mx-auto max-w-3xl space-y-3 p-4 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold">
	<h1 class="text-3xl font-bold">Privacy Policy</h1>
	<p>Last updated December 2026. This service is run by {o.name}{o.address ? `, ${o.address}` : ''}. Contact and grievance requests: {o.email || 'the address given by your organisation'}.</p>
	<h2>Who is responsible</h2><p>Each temple, church, Buddha Vihar or other organisation decides what it records about its community and is responsible for it (controller or data fiduciary). We host it for them (processor). We are responsible for our own account and website data.</p>
	<h2>What is processed</h2><p>Names, households, contact details, login data, donations and receipts, donor PAN and address for tax records, event and hall bookings, prayer or seva requests, messaging consent and audit logs. Card and bank details go to the payment provider, not to us.</p>
	<h2>Religious and other sensitive information</h2><p>Being listed with an organisation, or a prayer request, can reveal religious belief. It is sensitive data. An organisation must have a lawful ground, such as your explicit consent or, where the law allows it, its work as a not-for-profit religious body for its own members and regular contacts. We do not sell it or use it for advertising.</p>
	<h2>Why and on what basis</h2><p>To provide the service (contract), keep it secure (legitimate interests), meet accounting and tax duties (legal obligation), and for messages, analytics and advertising (consent, which you can withdraw).</p>
	<h2>Who receives data</h2><p>Only as needed: the hosting provider, Razorpay or Stripe (payments), Twilio (SMS and WhatsApp), the email provider, and YouTube (embedded video). Authorities where the law requires. Some are outside your country; where required, transfers use safeguards such as standard contractual clauses.</p>
	<h2>Cookies</h2><p>A necessary cookie keeps you signed in. Google Analytics and Meta Pixel run only if you accept, only on our own home and legal pages, never on organisation pages or inside the app. Use “Cookie settings” on the home page to change your choice. We treat Global Privacy Control as a rejection. Embedded YouTube players and chat are governed by Google’s policy.</p>
	<h2>Keeping and protecting data</h2><p>Data is kept while the organisation uses the service and as long as accounting or tax law requires, then deleted. Donation records can remain after a member record is erased. Passwords are hashed; phone numbers, PAN details, certificates and payment secrets are encrypted when encryption is configured. No system is perfectly secure. Breaches are notified as the law requires.</p>
	<h2>Your rights</h2><p>Depending on where you live, you may ask to access, correct, delete or receive a copy of your data, restrict or object to its use, withdraw consent, and opt out of sale, sharing or targeted advertising. This covers the EU, EEA and UK (GDPR), India (Digital Personal Data Protection Act, including grievance redress and nomination), US state privacy laws including California, and similar laws elsewhere. We will not discriminate against you for asking. Ask your organisation or contact us. You may also complain to your data protection authority or regulator, such as the Data Protection Board of India.</p>
	<h2>Children</h2><p>Accounts are for people aged 18 or over. An organisation recording a child must first get verifiable consent from a parent or guardian where the law requires it. We do not knowingly track or target children.</p>
	<h2>Changes</h2><p>We will post changes here and, if they are significant, tell account holders.</p>
	<a class="underline" href="/">Home</a> <a class="underline" href="/terms">Terms</a>
</main>
