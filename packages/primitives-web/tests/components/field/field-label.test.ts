// Field.Label: its `for`, a non-native label's click, which control it follows, its development
// errors, and label activation in shadow roots, detached roots and nested buttons.
import userEvent from "@testing-library/user-event";
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { act, createRenderer, screen, within } from "../../shim/index.js";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldLabelFixture from "./fixtures/field-label-fixture.svelte";
import FieldNonNativeLabel from "./fixtures/field-non-native-label.svelte";

describe("<Field.Label />", () => {
	const { render } = createRenderer();

	it("should set htmlFor referencing the control automatically", async () => {
		await render(FieldLabelFixture);

		expect(screen.getByTestId("label")).toHaveAttribute("for", screen.getByRole("textbox").id);
	});

	it("when nativeLabel={false}, clicking focuses the associated control", async () => {
		const { user } = await render(FieldLabelFixture, {
			label: { nativeLabel: false },
			renderAs: "div",
		});

		const label = screen.getByTestId("label");
		const control = screen.getByTestId("control");

		expect(label).not.toHaveAttribute("for");

		await user.click(label);
		expect(control).toHaveFocus();
	});

	describe("control selection", () => {
		const a = { key: "a", id: "a" };
		const b = { key: "b", id: "b" };

		it("keeps the selected control id when another control unmounts", async () => {
			const { setProps } = await render(FieldLabelFixture, { controls: [a, b] });

			expect(screen.getByTestId("label")).toHaveAttribute("for", "a");

			await setProps({ controls: [a] });

			expect(screen.getByTestId("label")).toHaveAttribute("for", "a");
		});

		it("falls over to the remaining control when the selected one unmounts", async () => {
			const { setProps } = await render(FieldLabelFixture, { controls: [a, b] });

			expect(screen.getByTestId("label")).toHaveAttribute("for", "a");

			await setProps({ controls: [b] });

			expect(screen.getByTestId("label")).toHaveAttribute("for", "b");
		});
	});

	it("reflects the disabled state from Field.Item", async () => {
		await render(FieldLabelFixture, { controls: [], item: { disabled: true } });

		expect(screen.getByTestId("label")).toHaveAttribute("data-disabled");
	});

	describe("dev warnings", () => {
		it("does not warn by default", async () => {
			const errorSpy = vi
				.spyOn(console, "error")
				.mockName("console.error")
				.mockImplementation(() => {});

			try {
				await render(FieldLabelFixture);

				expect(errorSpy).not.toHaveBeenCalled();
			} finally {
				errorSpy.mockRestore();
			}
		});

		it("does not warn when the render function returns no element", async () => {
			const errorSpy = vi
				.spyOn(console, "error")
				.mockName("console.error")
				.mockImplementation(() => {});
			// The render snippet doesn't spread `props`, which Sohedra warns about separately.
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await render(FieldLabelFixture, { controls: [], renderAs: "empty" });

				expect(errorSpy).not.toHaveBeenCalled();
			} finally {
				errorSpy.mockRestore();
				warnSpy.mockRestore();
			}
		});

		it("errors if nativeLabel=true but ref is not a label", async () => {
			const errorSpy = vi
				.spyOn(console, "error")
				.mockName("console.error")
				.mockImplementation(() => {});

			try {
				await render(FieldLabelFixture, { label: { nativeLabel: true }, renderAs: "div" });

				expect(errorSpy).toHaveBeenCalledTimes(1);
				expect(errorSpy).toHaveBeenCalledWith(
					expect.stringContaining(
						"Sohedra: <Field.Label> expected a <label> element because the `nativeLabel` prop is true. " +
							"Rendering a non-<label> disables native label association, so `for` will not " +
							"work. Use a real <label> in the `render` snippet, or set `nativeLabel` to `false`.",
					),
				);
			} finally {
				errorSpy.mockRestore();
			}
		});

		it("errors if nativeLabel=false but ref is a label", async () => {
			const errorSpy = vi
				.spyOn(console, "error")
				.mockName("console.error")
				.mockImplementation(() => {});

			try {
				await render(FieldLabelFixture, { label: { nativeLabel: false } });

				expect(errorSpy).toHaveBeenCalledTimes(1);
				expect(errorSpy).toHaveBeenCalledWith(
					expect.stringContaining(
						"Sohedra: <Field.Label> expected a non-<label> element because the `nativeLabel` prop is false. " +
							"Rendering a <label> assumes native label behavior while Sohedra treats it as " +
							"non-native, which can cause unexpected pointer behavior. Use a non-<label> in the " +
							"`render` snippet, or set `nativeLabel` to `true`.",
					),
				);
			} finally {
				errorSpy.mockRestore();
			}
		});
	});
});

describe("useLabel", () => {
	const { render } = createRenderer();

	it("preserves native label activation inside a shadow root", async () => {
		const host = document.createElement("div");
		const shadowRoot = host.attachShadow({ mode: "open" });
		const container = document.createElement("div");
		shadowRoot.appendChild(container);
		document.body.appendChild(host);

		try {
			const app = mount(FieldFixture, { target: container, props: { label: {} } });
			flushSync();

			try {
				const control = within(container).getByRole("textbox", { name: "Label" });

				await userEvent.setup().click(within(container).getByText("Label"));
				flushSync();

				expect(shadowRoot.activeElement).toBe(control);
			} finally {
				void unmount(app);
			}
		} finally {
			host.remove();
		}
	});

	// Any control the label points at shows the same.
	it("does not throw when a label is clicked in a detached root", async () => {
		const container = document.createElement("div");

		const app = mount(FieldLabelFixture, {
			target: container,
			props: {
				label: { nativeLabel: false },
				renderAs: "div",
				controls: [{ id: "country" }],
			},
		});
		flushSync();

		const errors: ErrorEvent[] = [];
		function handleError(event: ErrorEvent) {
			event.preventDefault();
			errors.push(event);
		}
		window.addEventListener("error", handleError);

		try {
			await act(async () => {
				within(container).getByText("Label").click();
			});

			expect(errors).toHaveLength(0);
		} finally {
			window.removeEventListener("error", handleError);
			void unmount(app);
		}
	});

	it("does not focus the control when a composed click originates inside a nested button", async () => {
		await render(FieldLabelFixture, {
			label: { nativeLabel: false },
			renderAs: "nested-button",
			controls: [{ id: "control" }],
		});

		const button = screen.getByRole("button");
		const target = button.querySelector("span")?.shadowRoot?.querySelector("span");
		const control = screen.getByRole("textbox");

		expect(target).not.toBeNull();

		await act(async () => {
			target?.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
		});

		expect(control).not.toHaveFocus();
	});
});

describe("Field (Sohedra)", () => {
	describe("non-native label", () => {
		it.each([
			["a shadow root", 1],
			["a nested shadow root", 2],
		] as const)("focuses the control in %s", (_, depth) => {
			const host = document.createElement("div");
			document.body.append(host);
			let root: ShadowRoot = host.attachShadow({ mode: "open" });
			for (let level = 1; level < depth; level += 1) {
				const inner = document.createElement("div");
				root.append(inner);
				root = inner.attachShadow({ mode: "open" });
			}
			const target = document.createElement("div");
			root.append(target);
			const app = mount(FieldNonNativeLabel, { target });
			try {
				flushSync();
				const label = root.querySelector<HTMLElement>('[data-testid="label"]')!;
				const control = root.querySelector<HTMLInputElement>('[data-testid="control"]')!;
				expect(label).not.toHaveAttribute("for");

				label.click();

				expect(root.activeElement).toBe(control);
			} finally {
				void unmount(app);
				host.remove();
			}
		});
	});
});
