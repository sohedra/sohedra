import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import type { Component } from "svelte";
import { compile } from "svelte/compiler";
import { render } from "svelte/server";

import type { ServerRender, ServerResult } from "./kit-server.ts";

// Under node_modules, so the compiled copies resolve `svelte` as Node does, to its server runtime.
const copies = path.resolve("node_modules/.cache/server-copies");

async function serverCopy(file: string): Promise<Component<Record<string, unknown>>> {
	const { js } = compile(fs.readFileSync(file, "utf8"), { generate: "server", filename: file });
	const name = createHash("sha256").update(js.code).digest("hex").slice(0, 16);
	const out = path.join(copies, `${name}.mjs`);
	fs.mkdirSync(copies, { recursive: true });
	fs.writeFileSync(out, js.code);
	const module: unknown = await import(out);
	// Boundary: a compiled server copy's default export is its component.
	return (module as { default: Component<Record<string, unknown>> }).default;
}

async function renderOne(request: ServerRender): Promise<ServerResult> {
	try {
		const App = await serverCopy(request.file);
		const options =
			request.transformError === true
				? {
						transformError: (error: unknown) => {
							return error instanceof Error ? error.message : String(error);
						},
					}
				: {};
		const { body } = await render(App, { props: request.props ?? {}, ...options });
		return { body };
	} catch (error) {
		return { error: error instanceof Error ? error.message : String(error) };
	}
}

// Boundary: `renderOnServer` writes the requests as JSON.
const requests = JSON.parse(fs.readFileSync(0, "utf8")) as ServerRender[];
const results: ServerResult[] = [];
for (const request of requests) {
	results.push(await renderOne(request));
}
process.stdout.write(JSON.stringify(results));
