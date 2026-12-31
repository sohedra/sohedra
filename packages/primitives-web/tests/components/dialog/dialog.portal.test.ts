// A dialog rendered in an open or closed shadow root: an outside press, a press inside the shadow
// root and a nested popup's press dismiss as they do in the page.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { flushSync, mount, unmount, type Component } from "svelte";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

import { settle } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogShadowDismiss from "./fixtures/dialog-shadow-dismiss.svelte";
import DialogShadowNested from "./fixtures/dialog-shadow-nested.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("Dialog.Root", () => {
	// Svelte delegates `onclick` and the like to listeners on the mount target and the document,
	// and a closed shadow root hides its event path from the document: these setups portal parts
	// into the shadow root outside the mount target. The same cases also run in an open shadow root.
	describe.each(["closed", "open"] as const)("%s shadow root", (mode) => {
		let host: HTMLElement;
		let shadowRoot: ShadowRoot;
		let container: HTMLElement;
		let mounted: Record<string, unknown> | null = null;

		beforeEach(() => {
			host = document.body.appendChild(document.createElement("div"));
			shadowRoot = host.attachShadow({ mode });
			container = shadowRoot.appendChild(document.createElement("div"));
		});

		afterEach(async () => {
			if (mounted) {
				void unmount(mounted);
				mounted = null;
			}
			host.remove();
			await settle();
		});

		/** `render(…, { container })`: mounts into the closed shadow root's container. */
		async function renderInShadow<Props extends Record<string, unknown>>(
			Fixture: Component<Props>,
			props: Props,
		) {
			mounted = mount(Fixture, { target: container, props });
			flushSync();
			await settle();
		}

		async function query(testId: string) {
			const selector = `[data-testid="${testId}"]`;
			return vi.waitFor(() => {
				const element = shadowRoot.querySelector(selector) ?? document.querySelector(selector);
				expect(element).not.toBe(null);
				return element as HTMLElement;
			});
		}

		async function click(testId: string) {
			const element = await query(testId);
			element.click();
			flushSync();
			await settle();
		}

		type PortalContainer = "shadow root" | "body" | undefined;

		const resolveContainer = (target: PortalContainer) =>
			target && { "shadow root": shadowRoot, body: document.body }[target];

		const nestedKinds = [
			{ name: "modal dialog" as const },
			{ name: "non-modal dialog" as const },
			{ name: "alert dialog" as const },
		];

		// `undefined` means the portal's default: the parent portal's node, else the body.
		const portalSetups: Array<{ outer: PortalContainer; nested: PortalContainer }> = [
			{ outer: "shadow root", nested: undefined },
			{ outer: "shadow root", nested: "shadow root" },
			{ outer: "shadow root", nested: "body" },
			{ outer: undefined, nested: undefined },
			{ outer: undefined, nested: "shadow root" },
		];

		describe.each(nestedKinds)("nested $name", (nestedKind) => {
			it.each(portalSetups)(
				"keeps the parent open on close (outer: $outer, nested: $nested)",
				async ({ outer, nested }) => {
					const handleOpenChange = vi.fn();

					await renderInShadow(DialogShadowNested, {
						kind: nestedKind.name,
						outerContainer: resolveContainer(outer),
						nestedContainer: resolveContainer(nested),
						onOpenChange: handleOpenChange,
					});

					await click("open-nested");
					await query("nested");

					await click("close-nested");

					expect(await query("outer")).not.toBe(null);
					expect(shadowRoot.querySelector('[data-testid="nested"]')).toBe(null);
					expect(document.querySelector('[data-testid="nested"]')).toBe(null);
					expect(handleOpenChange).not.toHaveBeenCalled();
				},
			);
		});

		it("still dismisses on a press outside the popup", async () => {
			const handleOpenChange = vi.fn();

			await renderInShadow(DialogShadowDismiss, {
				container: shadowRoot,
				onOpenChange: handleOpenChange,
			});

			await query("outer");
			await click("outside");

			expect(shadowRoot.querySelector('[data-testid="outer"]')).toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
		});
	});
});
