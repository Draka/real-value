import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	// Fixed port, open to the local network
	server: { port: 5620, strictPort: true, host: true },
	preview: { port: 5620, strictPort: true, host: true },
	plugins: [
		tailwindcss(),
		sveltekit({
			// Runes everywhere except in libraries
			compilerOptions: {
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			adapter: adapter()
		}),
		// UI text: messages/{en,es}.json → src/lib/paraglide. The language is not in the URL: a saved choice
		// (cookie) wins, then the browser's language, then English. A shared link opens in the reader's language.
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: ['cookie', 'preferredLanguage', 'baseLocale']
		})
	]
});
