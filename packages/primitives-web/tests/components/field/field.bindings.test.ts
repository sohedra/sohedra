// What only Svelte has in Field: server HTML hydrated in the browser, bind:value and its empty
// values, a value the change handler stores, and render snippets.
import { flushSync, hydrate, unmount } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import { byTestId, change, click } from "./field-test-utils.js";
import FieldBoundValue from "./fixtures/field-bound-value.svelte";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldRenderSnippets from "./fixtures/field-render-snippets.svelte";
import FieldsSsrFixture from "./fixtures/field-ssr-fields.svelte";

const fieldsHtml = () =>
	renderOnServer(new URL("./fixtures/field-ssr-fields.svelte", import.meta.url));

describe("Field.Root", () => {
	describe("server rendering", () => {
		it("keeps the control ids from the server and hydrates without warnings", async () => {
			const html = await fieldsHtml();
			let ids: string[] = [];
			const { before, after } = ssrHydration(FieldsSsrFixture, {}, html, (container) => {
				ids = Array.from(container.querySelectorAll("input"), (input) => input.id);
			});

			const serverIds = before.filter((element) => element.tag === "input").map(({ id }) => id);
			expect(serverIds.every(Boolean)).toBe(true);
			expect(new Set(serverIds).size).toBe(serverIds.length);
			expect(after.filter((element) => element.tag === "input").map(({ id }) => id)).toEqual(
				serverIds,
			);
			expect(ids).toEqual(serverIds);
		});

		// The autofocused field (b) has no Field.Label, so this checks that the label of an unfocused
		// field (a) doesn't show `data-focused`.
		it("should sync focused state when autofocus is used with SSR", async () => {
			const container = document.createElement("div");
			container.innerHTML = await fieldsHtml();
			document.body.append(container);
			let app: ReturnType<typeof hydrate> | undefined;
			try {
				const control = container.querySelector<HTMLInputElement>('[data-testid="control-b"]')!;
				expect(control).toHaveAttribute("autofocus");

				// Simulate focused by browser before hydration
				control.focus();
				expect(control).toBe(document.activeElement);

				app = hydrate(FieldsSsrFixture, { target: container, props: {} });
				flushSync();

				expect(container.querySelector('[data-testid="root-b"]')).toHaveAttribute(
					"data-focused",
					"",
				);
				expect(control).toHaveAttribute("data-focused", "");
				expect(container.querySelector('[data-testid="root-a"]')).not.toHaveAttribute(
					"data-focused",
				);
				expect(container.querySelector('[data-testid="label-a"]')).not.toHaveAttribute(
					"data-focused",
				);
			} finally {
				if (app) {
					void unmount(app);
				}
				container.remove();
			}
		});
	});
});

const root = () => byTestId("root");
const control = () => byTestId<HTMLInputElement>("control");
const button = (name: string) => page.getByRole("button", { name }).element() as HTMLElement;

describe("Field (Sohedra)", () => {
	describe("hydration", () => {
		it("keeps label, description and error associations from the server, without warnings", async () => {
			// `ssrHydration` throws if hydration logs a warning.
			const { before, after } = ssrHydration(
				FieldsSsrFixture,
				{},
				await fieldsHtml(),
				(container) => {
					const get = (id: string) =>
						container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
					const labelA = get("label-a");
					const controlA = get("control-a");
					// The label points at the control on the server and after hydration.
					expect(labelA.getAttribute("for")).toBe(controlA.id);
					// Descriptions register after mount.
					expect(controlA).toHaveAttribute("aria-describedby", get("description-a").id);

					const labelC = get("label-c");
					const switchC = get("switch-c");
					const hiddenInput =
						switchC.parentElement!.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
					expect(labelC.getAttribute("for")).toBe(hiddenInput.id);
					expect(switchC).toHaveAttribute("aria-labelledby", labelC.id);
					expect(switchC.getAttribute("aria-describedby")).toBe(get("error-c").id);
					expect(switchC).toHaveAttribute("aria-invalid", "true");
				},
			);
			// Ids are unchanged by hydration. (`data-filled` and `data-focused` come from the control
			// after mount, so they appear after hydration.)
			const ids = (elements: typeof before) => elements.map(({ tag, id }) => `${tag}#${id}`);
			expect(ids(after)).toEqual(ids(before));
		});

		it("keeps text typed before hydration, and writes it through bind:value", async () => {
			const container = document.createElement("div");
			container.innerHTML = await fieldsHtml();
			document.body.append(container);
			const get = (id: string) =>
				container.querySelector<HTMLInputElement>(`[data-testid="${id}"]`)!;
			// The user types before the app hydrates.
			get("control-a").value = "typed a";
			get("control-d").value = "typed d";

			const validate = vi.fn(() => null);
			const app = hydrate(FieldsSsrFixture, { target: container, props: { validate } });
			try {
				flushSync();

				expect(get("control-a").value).toBe("typed a");
				expect(get("control-d").value).toBe("typed d");
				expect(container.querySelector('[data-testid="value-d"]')).toHaveTextContent("typed d");
				const rootA = container.querySelector('[data-testid="root-a"]');
				expect(rootA).toHaveAttribute("data-filled");
				// The adopted text is the baseline, not a change: not dirty, not validated.
				expect(rootA).not.toHaveAttribute("data-dirty");
				expect(container.querySelector('[data-testid="root-d"]')).not.toHaveAttribute("data-dirty");
				expect(rootA).not.toHaveAttribute("data-invalid");
				expect(validate).not.toHaveBeenCalled();

				change(get("control-a"), "edited");
				expect(rootA).toHaveAttribute("data-dirty");
				expect(validate).toHaveBeenCalledTimes(1);
				change(get("control-a"), "typed a");
				expect(rootA).not.toHaveAttribute("data-dirty");
			} finally {
				void unmount(app);
				container.remove();
			}
		});
	});

	// Empty values follow a native `bind:value`.
	describe("empty values", () => {
		it.each(["null", "undefined"])(
			"clears a bound control when the value is set to %s",
			async (empty) => {
				await render(FieldBoundValue, { initial: "text" });
				expect(control()).toHaveValue("text");
				expect(root()).toHaveAttribute("data-filled");

				click(button(empty));

				expect(control()).toHaveValue("");
				expect(byTestId("value")).toHaveTextContent(empty);
				expect(root()).not.toHaveAttribute("data-filled");
			},
		);

		it.each(["null", "undefined"])(
			"clears a one-way control when its value is set to %s",
			async (empty) => {
				await render(FieldBoundValue, { initial: "text", mode: "one-way" });

				click(button(empty));

				expect(control()).toHaveValue("");
				expect(root()).not.toHaveAttribute("data-filled");
			},
		);

		it("reports an emptied text field as an empty string", async () => {
			await render(FieldBoundValue, { initial: "text" });

			change(control(), "");

			expect(byTestId("value")).toHaveTextContent('""');
		});

		it.each([null, undefined])(
			"takes defaultValue for a %s binding on the first render and writes it",
			async (initial) => {
				await render(FieldBoundValue, { initial, control: { defaultValue: "start" } });

				expect(control()).toHaveValue("start");
				expect(byTestId("value")).toHaveTextContent('"start"');
			},
		);

		it("leaves an empty binding undefined without defaultValue", async () => {
			await render(FieldBoundValue);

			expect(byTestId("value")).toHaveTextContent("undefined");
			expect(control()).toHaveValue("");

			change(control(), "a");
			expect(byTestId("value")).toHaveTextContent('"a"');
		});

		it("keeps an unbound control uncontrolled when the parent re-renders", async () => {
			const { rerender } = await render(FieldFixture, { control: { defaultValue: "" } });

			change(control(), "typed");
			await rerender({ control: { defaultValue: "", "aria-label": "Name" } });
			flushSync();

			expect(control()).toHaveValue("typed");
			expect(root()).toHaveAttribute("data-filled");
		});

		it("takes a new defaultValue while the value still equals the previous one", async () => {
			const validate = vi.fn(() => null);
			const { rerender } = await render(FieldFixture, {
				root: { validationMode: "onChange", validate },
				control: { defaultValue: "a" },
			});

			await rerender({
				root: { validationMode: "onChange", validate },
				control: { defaultValue: "b" },
			});
			flushSync();

			expect(control()).toHaveValue("b");
			expect(root()).not.toHaveAttribute("data-dirty");
			expect(validate).not.toHaveBeenCalled();
		});
	});

	describe("controlled pattern", () => {
		it("shows the value the change handler stored, not the typed one", async () => {
			await render(FieldBoundValue, { initial: "", mode: "upper" });

			change(control(), "ab");

			expect(byTestId("value")).toHaveTextContent('"AB"');
			expect(control()).toHaveValue("AB");
			expect(root()).toHaveAttribute("data-filled");
		});
	});

	describe("render snippets", () => {
		it("receive the part's content as children", async () => {
			await render(FieldRenderSnippets);

			const description = byTestId("description");
			expect(description.tagName).toBe("SPAN");
			expect(description).toHaveTextContent("About the field");

			change(control(), "bad");

			// Field.Error's built-in message survives the element replacement.
			const error = byTestId("error");
			expect(error.tagName).toBe("P");
			expect(error).toHaveTextContent("Bad value");
			expect(control().getAttribute("aria-describedby")).toBe(`${description.id} ${error.id}`);
		});
	});
});
