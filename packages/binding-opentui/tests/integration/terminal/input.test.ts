import type { CliRenderer } from "@opentui/core";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { render } from "../../../src/index.ts";
import { start, testRenderer } from "../../helpers/app.ts";

/** What the terminal sends at once: a person who types fast, or a program. */
function send(renderer: CliRenderer, sequences: string): void {
	renderer.stdin.emit("data", Buffer.from(sequences));
}

const Form = svelte`
	<script>
		let { log = () => {} } = $props();
		let value = $state("");
		let isSecond = $state(false);
		const submit = () => { log(value); value = ""; };
	</script>
	<input
		focused={!isSecond}
		{value}
		onInput={(next) => (value = next)}
		onSubmit={submit}
		onKeyDown={(key) => { if (key.name === "tab") isSecond = true; }}
	/>
	<input focused={isSecond} placeholder="second" />
`;

describe("keys that come at once", () => {
	it("each find the app as the one before left it", async () => {
		const log = vi.fn();
		const app = await start(Form, { log });
		send(app.renderer, "one\rtwo\r");
		expect(log.mock.calls).toEqual([["one"], ["two"]]);
		expect(await app.frame()).toBe("\nsecond");
	});

	it("go to the element that has focus by then", async () => {
		const app = await start(Form);
		send(app.renderer, "a\tb");
		expect(await app.frame()).toBe("a\nb");
	});

	it("reach a paste that comes with them too", async () => {
		const app = await start(Form);
		send(app.renderer, "a\r\x1b[200~pasted\x1b[201~");
		expect(await app.frame()).toBe("pasted\nsecond");
	});
});

it("a key is not for an element that the key before took away", async () => {
	const Asks = svelte`
		<script>
			let { answer } = $props();
			let isAsking = $state(true);
		</script>
		{#if isAsking}
			<box focusable focused onKeyDown={(key) => { answer(key.name); isAsking = false; }} />
		{/if}
	`;
	const answer = vi.fn();
	const app = await start(Asks, { answer });
	send(app.renderer, "yy");
	expect(answer).toHaveBeenCalledExactlyOnceWith("y");
});

it("an error between two keys is uncaught, and the next keys arrive", async () => {
	const error = new Error("effect");
	const uncaught = vi.fn();
	const others = process.listeners("uncaughtException");
	process.removeAllListeners("uncaughtException");
	process.on("uncaughtException", uncaught);
	onTestFinished(() => {
		process.removeAllListeners("uncaughtException");
		for (const other of others) {
			process.on("uncaughtException", other);
		}
	});
	const Outside = svelte`
		<script module>
			// Outside a component, so that no boundary is around it.
			let failure = $state.raw(null);
			$effect.root(() => { $effect(() => { if (failure) throw failure; }); });
		</script>
		<script>
			import { onKey } from "../../../src/index.ts";
			let { error, heard } = $props();
			onKey((key) => { heard(key.name); if (key.name === "x") failure = error; });
		</script>
	`;
	const heard = vi.fn();
	const app = await start(Outside, { error, heard });
	send(app.renderer, "axbc");
	await vi.waitFor(() => expect(uncaught).toHaveBeenCalledOnce());
	expect(uncaught.mock.calls[0]?.[0]).toBe(error);
	expect(heard.mock.calls.flat()).toEqual(["a", "x", "b", "c"]);
});

it("leaves nothing on a renderer that is not its own", async () => {
	const { renderer } = await testRenderer();
	// Boundary: OpenTUI does not tell which handlers it has.
	const { sequenceHandlers } = renderer as unknown as { sequenceHandlers: unknown[] };
	const before = {
		handlers: sequenceHandlers.length,
		paste: renderer.keyInput.listenerCount("paste"),
	};
	const app = await render(Form, { renderer });
	await app.unmount();
	const after = (renderer as unknown as { sequenceHandlers: unknown[] }).sequenceHandlers.length;
	expect({ handlers: after, paste: renderer.keyInput.listenerCount("paste") }).toEqual(before);
});
