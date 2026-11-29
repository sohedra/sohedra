import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

// Each session serves on its own port, so parallel runs never test another checkout's server.
const port = Number(process.env.PLAYGROUND_PORT ?? 5300);

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter(),
			compilerOptions: { experimental: { async: true } },
			experimental: { remoteFunctions: true },
		}),
	],
	server: { port, strictPort: true },
	preview: { port, strictPort: true },
});
