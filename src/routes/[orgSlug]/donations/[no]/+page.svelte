<script lang="ts">let { data, form } = $props();</script>
<main class="space-y-3 p-6">
	<h1 class="text-2xl">{data.org}</h1>
	<p>Receipt {data.d.receipt_no}: received ₹{data.d.amount_minor / 100} from {data.d.donor} towards {data.d.fund}.</p>
	<p class="whitespace-pre-line">{data.note}</p>
	<div class="space-y-2 print:hidden [&_button]:border [&_button]:p-2 [&_input]:border [&_input]:p-2">
		{#if form?.message}<p role="status">{form.message}</p>{/if}
		<button onclick={() => print()}>Print or save as PDF</button>
		<form method="post"><input name="to" type="email" aria-label="Donor email" placeholder="Donor email" required /> <button>Email receipt</button></form>
	</div>
</main>
