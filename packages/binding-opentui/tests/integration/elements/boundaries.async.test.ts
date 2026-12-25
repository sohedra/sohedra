import { Renderable } from "@opentui/core";
import { expect, it, vi } from "vitest";

import { start } from "../../helpers/app.ts";

it("content that waits off the screen when its boundary goes, leaves no object behind", async () => {
	const Waiting = svelte`
			<script>
				let { load } = $props();
				let isShown = $state(true);
				let retry;
				export const reset = () => retry();
				export const hide = () => (isShown = false);
			</script>
			{#if isShown}
				<svelte:boundary onerror={(error, reset) => (retry = reset)}>
					<box><text>{await load()}</text></box>
					{#snippet pending()}<text>pending</text>{/snippet}
					{#snippet failed()}<text>failed</text>{/snippet}
				</svelte:boundary>
			{/if}
		`;
	const load = vi
		.fn<() => Promise<string>>()
		.mockRejectedValueOnce(new Error("no"))
		.mockReturnValue(new Promise(() => {}));
	const app = await start(Waiting, { load });
	await vi.waitFor(async () => expect(await app.frame()).toBe("failed"));
	app.exports.reset();
	await vi.waitFor(async () => expect(await app.frame()).toBe("pending"));
	app.exports.hide();
	await vi.waitFor(async () => expect(await app.frame()).toBe(""));
	expect([...Renderable.renderablesByNumber.values()]).toEqual([app.setup.renderer.root]);
});
