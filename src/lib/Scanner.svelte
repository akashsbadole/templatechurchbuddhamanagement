<script lang="ts">
	import jsQR from 'jsqr';
	import { onDestroy } from 'svelte';
	let { found }: { found: (code: string) => void } = $props();
	let video: HTMLVideoElement, stream: MediaStream | undefined, frame = 0, note = $state('');
	const stop = () => { cancelAnimationFrame(frame); stream?.getTracks().forEach((t) => t.stop()); };
	function read() {
		if (video.videoWidth) {
			const canvas = Object.assign(document.createElement('canvas'), { width: video.videoWidth, height: video.videoHeight });
			const g = canvas.getContext('2d')!;
			g.drawImage(video, 0, 0);
			const hit = jsQR(g.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
			if (hit) { stop(); return found(hit.data); }
		}
		frame = requestAnimationFrame(read);
	}
	async function start() {
		stop();
		try {
			stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
			video.srcObject = stream;
			await video.play();
			read();
		} catch { note = 'Camera unavailable. Type the code instead.'; }
	}
	onDestroy(() => { if (typeof window !== 'undefined') stop(); });
</script>
<button type="button" onclick={start}>Scan QR with camera</button> {note}
<video bind:this={video} class="w-full" playsinline muted></video>
