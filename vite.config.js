import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit({ adapter: adapter(), compilerOptions: { runes: true } })],
	// When this build was made, shown in settings.
	define: { __built_at__: JSON.stringify(new Date().toISOString()) },
	server: { port: 5173 }
});
