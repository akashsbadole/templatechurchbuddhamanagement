<script lang="ts">
	import { onMount } from 'svelte';
	let canvas: HTMLCanvasElement;
	onMount(() => {
		let stop = () => {};
		let gone = false;
		// Loaded only in the browser, so three.js does not slow other pages.
		import('three').then((THREE) => {
			if (gone) return;
			let renderer: InstanceType<typeof THREE.WebGLRenderer>;
			try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); }
			catch { return; } // no WebGL: the plain background remains
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
			camera.position.z = 14;

			const glow = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
			const g = glow.getContext('2d')!;
			const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
			fade.addColorStop(0, '#fff'); fade.addColorStop(0.25, 'rgba(255,255,255,.8)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
			const map = new THREE.CanvasTexture(glow);
			const lamps = (xyz: number[], color: string, size: number) => {
				const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
				const material = new THREE.PointsMaterial({ map, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
				const points = new THREE.Points(geometry, material);
				scene.add(points);
				return points;
			};

			// Three nested gateways of lamps: two pillars joined by a pointed arch.
			const gates = ['#ffb347', '#ff7a45', '#ffe3a3'].map((color, i) => {
				const w = 4.6 - i * 1.1, xyz: number[] = [];
				for (let n = 0; n <= 90; n++) {
					const u = n / 90, side = u < 0.5 ? -1 : 1, v = u < 0.5 ? u * 2 : (1 - u) * 2;
					const x = v < 0.45 ? w : w * Math.cos(((v - 0.45) / 0.55) * Math.PI / 2);
					const y = v < 0.45 ? -5 + (v / 0.45) * 5 : Math.sin(((v - 0.45) / 0.55) * Math.PI / 2) * (w + 0.8);
					xyz.push(side * x, y - 0.3, -i * 1.6);
				}
				return lamps(xyz, color, 0.42 - i * 0.06);
			});
			const embers = lamps(Array.from({ length: 220 }, () => [(Math.random() - 0.5) * 26, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 8]).flat(), '#ffc56e', 0.16);

			const halo = lamps(Array.from({ length: 160 }, (_, i) => {
				const a = (i / 160) * Math.PI * 2, r = i % 2 ? 2 : 2.5;
				return [Math.cos(a) * r, Math.sin(a) * r, -6];
			}).flat(), '#ffd27d', 0.22);
			const paper = new THREE.SphereGeometry(0.17, 12, 10).scale(1, 1.35, 1);
			const lanterns = Array.from({ length: 24 }, (_, i) => {
				const lantern = new THREE.Mesh(paper, new THREE.MeshBasicMaterial({ color: ['#ff9d3c', '#ff6f3c', '#ffc857'][i % 3], transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
				lantern.position.set(1 + Math.random() * 13, (Math.random() - 0.5) * 16, -5 - Math.random() * 7);
				scene.add(lantern);
				return lantern;
			});

			const pointer = { x: 0, y: 0 };
			const move = (e: PointerEvent) => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; };
			addEventListener('pointermove', move);
			const size = new ResizeObserver(() => {
				const { clientWidth: w, clientHeight: h } = canvas;
				renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
				renderer.setSize(w, h, false);
				camera.aspect = w / h; camera.updateProjectionMatrix();
				const wide = w > 900;
				halo.position.set(wide ? Math.min(6.4, 5.8 * camera.aspect - 4.8) : 0, 1.5, 0);
				gates.forEach((gate) => { gate.position.x = wide ? Math.min(6.4, 5.8 * camera.aspect - 4.8) : 0; (gate.material as InstanceType<typeof THREE.PointsMaterial>).opacity = wide ? 1 : 0.35; });
				renderer.render(scene, camera);
			});
			size.observe(canvas);

			const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
			const rise = embers.geometry.attributes.position;
			let last = 0;
			const draw = (ms: number) => {
				const dt = Math.min((ms - last) / 1000, 0.05); last = ms;
				gates.forEach((gate, i) => {
					(gate.material as InstanceType<typeof THREE.PointsMaterial>).size = 0.42 - i * 0.06 + Math.sin(ms / 420 + i * 2) * 0.05;
					gate.rotation.y = Math.sin(ms / 4000 + i) * 0.08;
				});
				for (let i = 0; i < rise.count; i++) rise.setY(i, rise.getY(i) > 8 ? -8 : rise.getY(i) + dt * (0.3 + (i % 5) * 0.12));
				rise.needsUpdate = true;
				gates.forEach((gate, i) => gate.geometry.setDrawRange(0, Math.floor(Math.max(0, ms / 18 - i * 30))));
				halo.rotation.z = ms / 9000;
				lanterns.forEach((l, i) => {
					l.position.y += dt * (0.35 + (i % 4) * 0.12);
					l.position.x += Math.sin(ms / 1500 + i) * dt * 0.15;
					l.rotation.y += dt * 0.4;
					if (l.position.y > 9) l.position.y = -9;
				});
				camera.position.x += (pointer.x * 2 - camera.position.x) * 0.04;
				camera.position.y += (-pointer.y - camera.position.y) * 0.04;
				camera.lookAt(0, 0, 0);
				renderer.render(scene, camera);
			};
			// Animate only while on screen.
			const seen = new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting && !still ? draw : null));
			seen.observe(canvas);
			stop = () => {
				renderer.setAnimationLoop(null); seen.disconnect(); size.disconnect(); removeEventListener('pointermove', move);
				scene.traverse((o) => { if (o instanceof THREE.Points || o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as InstanceType<typeof THREE.Material>).dispose(); } });
				map.dispose(); renderer.dispose();
			};
		});
		return () => { gone = true; stop(); };
	});
</script>
<canvas bind:this={canvas} class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true"></canvas>
