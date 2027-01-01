<script lang="ts">
	/* eslint-disable @typescript-eslint/no-explicit-any */
	import { page } from '$app/state';
	let { ga, pixel }: { ga: string; pixel: string } = $props();
	let choice = $state<string | null>(null), ready = $state(false), loaded = false;
	// Never on organisation pages or inside the app: visiting those can reveal a person's religion.
	const marketing = $derived(['/', '/privacy', '/terms'].includes(page.url.pathname));
	const script = (src: string) => document.head.append(Object.assign(document.createElement('script'), { src, async: true }));
	$effect(() => {
		choice = (navigator as any).globalPrivacyControl ? 'no' : localStorage.getItem('consent');
		ready = true;
	});
	$effect(() => {
		if (loaded && !marketing) return location.reload(); // drop trackers before showing app pages
		if (loaded || !marketing || choice !== 'yes') return;
		loaded = true;
		const w = window as any;
		if (ga) {
			w.dataLayer = [];
			w.gtag = function () { w.dataLayer.push(arguments); };
			w.gtag('js', new Date());
			w.gtag('config', ga, { page_location: location.origin + location.pathname });
			script(`https://www.googletagmanager.com/gtag/js?id=${ga}`);
		}
		if (pixel) {
			const fbq: any = (w.fbq = function () { fbq.callMethod ? fbq.callMethod(...arguments) : fbq.queue.push(arguments); });
			Object.assign(fbq, { queue: [], loaded: true, version: '2.0', disablePushState: true });
			w.fbq('set', 'autoConfig', false, pixel); // no automatic reading of buttons or forms
			w.fbq('init', pixel);
			w.fbq('track', 'PageView');
			script('https://connect.facebook.net/en_US/fbevents.js');
		}
	});
	function choose(value: 'yes' | 'no') {
		localStorage.setItem('consent', value);
		if (value === 'no') for (const c of document.cookie.split('; ')) {
			const name = c.split('=')[0];
			if (/^_(ga|fbp|gid)/.test(name)) for (const d of ['', `; domain=.${location.hostname.split('.').slice(-2).join('.')}`]) document.cookie = `${name}=; max-age=0; path=/${d}`;
		}
		if (loaded) location.reload();
		choice = value;
	}
</script>
{#if ready && marketing && (ga || pixel)}
	{#if choice === null}
		<div role="dialog" aria-label="Cookie choice" class="fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-center gap-3 border-t-4 border-lamp bg-white p-3 text-ink">
			<p>May we use analytics and advertising cookies? <a class="underline" href="/privacy">Details</a></p>
			<button class="rounded border px-4 py-2" onclick={() => choose('yes')}>Accept</button><button class="rounded border px-4 py-2" onclick={() => choose('no')}>Reject</button>
		</div>
	{:else}<button class="fixed bottom-2 left-2 z-50 rounded border bg-white px-2 py-1 text-sm text-ink" onclick={() => { localStorage.removeItem('consent'); if (loaded) location.reload(); choice = null; }}>Cookie settings</button>{/if}
{/if}
