import { relative } from "node:path";

import { svelte } from "@sveltejs/vite-plugin-svelte";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import type { Reporter } from "vitest/node";

import { browserCommands } from "./tests/browser-commands.js";

// Async mode runs the files that render `await`, and the topics where its timing differs from the
// sync run's; every other file would only repeat the sync run.
const ASYNC_TOPICS = ["lifecycle", "transitions", "focus", "hydration", "detached-triggers"];

// CI retries a failed browser test once; this puts each test that passed only on its retry in the
// job's log and annotations, so a flake shows on the pull request instead of hiding in a summary.
const passedOnRetry: Reporter = {
	onTestCaseResult(test) {
		if (!test.diagnostic()?.flaky) return;
		const file = relative(process.env.GITHUB_WORKSPACE ?? ".", test.module.moduleId);
		const name = test.fullName.replaceAll("%", "%25");
		console.log(`::error file=${file},title=Passed only on retry::${name}`);
	},
};

// Two projects: `ssr` runs the `*.ssr.test.ts` files in Node, `browser` the other tests in the
// browsers. `vitest --mode async` compiles with Svelte's `experimental.async`. The browser
// commands are the ones `tests/setup-browser.ts` and `tests/kit/kit-server.ts` call.
export default defineConfig(({ mode }) => ({
	test: {
		...(process.env.GITHUB_ACTIONS && {
			reporters: ["default", "github-actions", passedOnRetry],
		}),
		setupFiles: ["./tests/setup-reset.ts", ...(mode === "async" ? ["./tests/setup-async.ts"] : [])],
		projects: [
			{
				// Server rendering in Node: what a component's server HTML holds and leaves out.
				// Hydration tests have the server render when they run, through the browser commands.
				extends: true,
				test: {
					name: "ssr",
					environment: "node",
					include: ["tests/**/*.ssr.test.ts"],
				},
			},
			{
				extends: true,
				// Found only as a test imports it, it would reload the page under the tests that run.
				optimizeDeps: { include: ["@testing-library/dom"] },
				test: {
					name: "browser",
					include:
						mode === "async"
							? [
									"tests/**/*.async.test.ts",
									...ASYNC_TOPICS.map((topic) => `tests/**/*.${topic}.*test.ts`),
								]
							: ["tests/**/*.test.ts"],
					setupFiles: ["./tests/setup-browser.ts"],
					exclude: [
						"tests/**/*.ssr.test.ts",
						// `*.async.test.ts` render fixtures with `await` in markup, which needs async mode.
						...(mode === "async" ? [] : ["tests/**/*.async.test.ts"]),
					],
					// One retry on CI only: a test that fails twice still fails, and `passedOnRetry`
					// names a test that passed only on retry, so its timing gets fixed.
					retry: process.env.CI ? 1 : 0,
					browser: {
						enabled: true,
						headless: true,
						provider: playwright(),
						instances: [{ browser: "chromium" }, { browser: "firefox" }, { browser: "webkit" }],
						commands: browserCommands,
					},
				},
			},
		],
	},
	plugins: [
		svelte({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
				experimental: { async: mode === "async" },
			},
		}),
	],
}));
