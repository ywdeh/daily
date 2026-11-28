import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			// Runs on Cloudflare Workers; bindings (the D1 database) come from wrangler.jsonc,
			// emulated locally during dev with their data in .wrangler/.
			adapter: adapter(),
			compilerOptions: { runes: true }
		})
	],
	server: { port: 5173 }
});
