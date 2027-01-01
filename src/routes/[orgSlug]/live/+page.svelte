<script lang="ts">
	import Shell from '#lib/Shell.svelte';
	let { data, form } = $props();
</script>
<Shell slug={data.slug} message={form?.message}>
	<h1>Live video</h1>
	<p>Paste the link from YouTube’s Share button. To show your live stream automatically every time, paste your channel ID (starts with UC) instead.</p>
	<form method="post" action="?/save">
		<input name="source" placeholder="YouTube link or channel ID" value={data.live?.source ?? ''} required /><input name="title" placeholder="Title, e.g. Evening Aarti" value={data.live?.title ?? ''} />
		<label>Next live <input name="starts" type="datetime-local" value={data.live?.starts ?? ''} /></label><label><input name="chat" type="checkbox" checked={!!data.live?.chat} /> show live chat</label>
		<button>Save</button><button formaction="?/stop" formnovalidate>Remove from page</button>
	</form>
	<a class="underline" href="/{data.slug}">See your public page</a>
	<h2>Past recordings</h2>
	<form method="post" action="?/add"><input name="link" placeholder="Video link" required /><input name="title" placeholder="Title" required /><button>Add</button></form>
	{#each data.videos as v}<form method="post" action="?/remove"><span>{v.title}</span><input type="hidden" name="id" value={v.id} /><button>Remove</button></form>{/each}
</Shell>
