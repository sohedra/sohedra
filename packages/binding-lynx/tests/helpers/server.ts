import { execFileSync } from "node:child_process";
import path from "node:path";

/** One render of a component's server copy. */
export interface ServerRender {
	readonly file: string;
	readonly props?: Record<string, unknown>;
	/** Renders with a `transformError` that gives the failed snippet the error's message. */
	readonly transformError?: boolean;
}

export type ServerResult = { readonly body: string } | { readonly error: string };

/**
 * Renders components with Svelte's server runtime in a separate Node process: the tests resolve
 * `svelte` to its client runtime, the server copy must not.
 */
export function renderOnServer(requests: readonly ServerRender[]): ServerResult[] {
	const output = execFileSync(process.execPath, [path.resolve("tests/helpers/server-copies.ts")], {
		input: JSON.stringify(requests),
		encoding: "utf8",
	});
	// Boundary: the script writes one result per request, as JSON.
	return JSON.parse(output) as ServerResult[];
}

/** Where `svelte` resolves, with the conditions given and without the test's own. */
export function svelteEntry(conditions: readonly string[]): string {
	const flags = conditions.map((condition) => `--conditions=${condition}`);
	const script = 'process.stdout.write(import.meta.resolve("svelte"))';
	return execFileSync(process.execPath, [...flags, "--input-type=module", "-e", script], {
		encoding: "utf8",
	});
}
