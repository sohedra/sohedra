import { defineConfig, devices } from "@playwright/test";

// Each session serves on its own port, so parallel runs never test another checkout's server.
const port = process.env.PLAYGROUND_PORT ?? "5300";

export default defineConfig({
	testDir: "tests",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	// A flake is reproduced and fixed, never retried.
	retries: 0,
	reporter: [["list"]],
	use: {
		baseURL: `http://localhost:${port}`,
		trace: "retain-on-failure",
	},
	projects: [
		{ name: "chromium", use: { ...devices["Desktop Chrome"] } },
		{ name: "webkit", use: { ...devices["Desktop Safari"] } },
		// Firefox doesn't launch on the maintainer's machine yet; turn it on where it does.
		// { name: "firefox", use: { ...devices["Desktop Firefox"] } },
	],
	webServer: {
		// A development build: bundled, so pages load fast, with Svelte's development warnings
		// (a hydration mismatch among them) still on, which the kitchen sinks fail on. Vite builds
		// Svelte's development code only with NODE_ENV set too.
		command: "vite build --mode development && vite preview",
		url: `http://localhost:${port}`,
		// Never test a server another checkout left on this port.
		reuseExistingServer: false,
		timeout: 120_000,
		env: { NODE_ENV: "development", PLAYGROUND_PORT: port },
	},
});
