// The environment the app's test runs in: Node's globals (no DOM), with modules transformed for the
// client, so the app and core's stores run as they do in a terminal.
import type { Environment } from "vitest/runtime";

/** Vitest's `node` environment, but transforming for the client: `node` transforms for the server. */
export default {
	name: "node-client",
	viteEnvironment: "client",
	setup() {
		return { teardown() {} };
	},
} satisfies Environment;
