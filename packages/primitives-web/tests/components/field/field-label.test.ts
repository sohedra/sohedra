// Field.Label: its id, its `for` and which control it follows as controls change, a non-native
// label's click, the disabled state from Field.Item, its development errors, and label activation
// in shadow roots, detached roots and nested buttons.

import { type Component, flushSync, mount, unmount } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import FieldDemo from "./fixtures/field-demo.svelte";
import FieldLabelControls from "./fixtures/field-label-controls.svelte";
import FieldLabelRender from "./fixtures/field-label-render.svelte";

/**
 * Mounts `component` in a shadow root `depth` levels deep, unmounted when the test ends, and
 * returns the innermost shadow root.
 */
function mountInShadow<Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
	depth = 1,
): ShadowRoot {
	const host = document.createElement("div");
	document.body.append(host);
	let shadow = host.attachShadow({ mode: "open" });
	for (let level = 1; level < depth; level += 1) {
		const inner = document.createElement("div");
		shadow.append(inner);
		shadow = inner.attachShadow({ mode: "open" });
	}
	const target = document.createElement("div");
	shadow.append(target);
	const app = mount(component, { target, props });
	flushSync();
	onTestFinished(() => {
		void unmount(app);
		host.remove();
	});
	return shadow;
}

/** Silences console.error until the test ends, and returns its spy. */
function spyOnConsoleError() {
	const errorSpy = vi
		.spyOn(console, "error")
		.mockName("console.error")
		.mockImplementation(() => {});
	onTestFinished(() => errorSpy.mockRestore());
	return errorSpy;
}

describe("Field.Label", () => {
	it("points its for at the control's generated id", async () => {
		const screen = await render(FieldDemo);
		const control = screen.getByRole("textbox");

		await expect.element(screen.getByTestId("label")).toHaveAttribute("for", control.element().id);
	});

	it("focuses the control when a non-native label is clicked", async () => {
		const screen = await render(FieldLabelControls, {
			label: { nativeLabel: false },
			renderAs: "div",
		});
		const label = screen.getByTestId("label");

		await expect.element(label).not.toHaveAttribute("for");

		await userEvent.click(label);
		await expect.element(screen.getByTestId("control")).toHaveFocus();
	});

	it("focuses the control for a click on its text node", async () => {
		const screen = await render(FieldLabelControls, {
			label: { nativeLabel: false },
			renderAs: "div",
		});
		const text = [...screen.getByTestId("label").element().childNodes].find(
			(node) => node.nodeType === Node.TEXT_NODE,
		);

		// Only a script makes a text node an event's target.
		text!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));

		await expect.element(screen.getByTestId("control")).toHaveFocus();
	});

	it("shows the disabled state of its Field.Item", async () => {
		const screen = await render(FieldDemo, { item: { disabled: true } });

		await expect.element(screen.getByTestId("label")).toHaveAttribute("data-disabled");
	});

	describe("which control it follows", () => {
		it("follows the control that replaces the one it pointed at", async () => {
			const screen = await render(FieldDemo, { control: { id: "control-a" } });
			const label = screen.getByTestId("label");

			await expect.element(label).toHaveAttribute("for", "control-a");

			await screen.rerender({ swapTo: { id: "control-b" } });

			await expect.element(label).toHaveAttribute("for", "control-b");
		});

		it("follows the swapped-in control's id, and the control renders it", async () => {
			const screen = await render(FieldDemo, { control: { id: "a" } });
			const label = screen.getByTestId("label");
			const control = screen.getByRole("textbox");

			await expect.element(control).toHaveAttribute("id", "a");
			await expect.element(label).toHaveAttribute("for", "a");

			await screen.rerender({ swapTo: { id: "b" } });

			await expect.element(control).toHaveAttribute("id", "b");
			await expect.element(label).toHaveAttribute("for", "b");
		});

		it("drops a stale explicit id when an id-less control replaces the control that owned it", async () => {
			const screen = await render(FieldDemo, { control: { id: "control" } });
			const label = screen.getByTestId("label");
			const control = screen.getByRole("textbox");

			await expect.element(label).toHaveAttribute("for", "control");

			await screen.rerender({ swapTo: {} });

			await expect.poll(() => control.element().id).not.toBe("control");
			await expect.element(label).toHaveAttribute("for", control.element().id);
		});

		it("follows the control's id when it changes", async () => {
			const screen = await render(FieldDemo, { control: { id: "control-a" } });
			const label = screen.getByTestId("label");

			await expect.element(label).toHaveAttribute("for", "control-a");

			await screen.rerender({ control: { id: "control-b" } });

			await expect.element(label).toHaveAttribute("for", "control-b");
		});

		it("falls back to a generated id when the control's id is removed", async () => {
			const screen = await render(FieldDemo, { control: { id: "control-a" } });
			const label = screen.getByTestId("label");
			const control = screen.getByRole("textbox");

			await expect.element(label).toHaveAttribute("for", "control-a");
			await expect.element(control).toHaveAttribute("id", "control-a");

			await screen.rerender({ control: {} });

			await expect.poll(() => control.element().id).not.toBe("control-a");
			const updatedId = control.element().id;
			expect(updatedId).not.toBe("");
			await expect.element(label).toHaveAttribute("for", updatedId);
		});

		it("keeps the control it points at when another control unmounts", async () => {
			const a = { key: "a", id: "a" };
			const b = { key: "b", id: "b" };
			const screen = await render(FieldLabelControls, { controls: [a, b] });
			const label = screen.getByTestId("label");

			await expect.element(label).toHaveAttribute("for", "a");

			await screen.rerender({ controls: [a] });

			await expect.element(label).toHaveAttribute("for", "a");
		});

		it("falls over to the remaining control when the one it points at unmounts", async () => {
			const a = { key: "a", id: "a" };
			const b = { key: "b", id: "b" };
			const screen = await render(FieldLabelControls, { controls: [a, b] });
			const label = screen.getByTestId("label");

			await expect.element(label).toHaveAttribute("for", "a");

			await screen.rerender({ controls: [b] });

			await expect.element(label).toHaveAttribute("for", "b");
		});
	});

	describe("in development", () => {
		it("logs no error by default", async () => {
			const errorSpy = spyOnConsoleError();

			const screen = await render(FieldDemo);
			await expect.element(screen.getByTestId("label")).toBeInTheDocument();

			expect(errorSpy).not.toHaveBeenCalled();
		});

		it("logs no error when its render snippet renders no element", async () => {
			const errorSpy = spyOnConsoleError();
			// The render snippet doesn't spread `props`, which Sohedra warns about separately.
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
			onTestFinished(() => warnSpy.mockRestore());

			const screen = await render(FieldLabelControls, { controls: [], renderAs: "empty" });
			await expect.element(screen.getByTestId("root")).toBeInTheDocument();

			expect(errorSpy).not.toHaveBeenCalled();
		});

		it("logs an error when nativeLabel is true but it renders no <label>", async () => {
			const errorSpy = spyOnConsoleError();

			const screen = await render(FieldLabelControls, {
				label: { nativeLabel: true },
				renderAs: "div",
			});
			await expect.element(screen.getByTestId("label")).toBeInTheDocument();

			expect(errorSpy).toHaveBeenCalledTimes(1);
			expect(errorSpy).toHaveBeenCalledWith(
				expect.stringContaining(
					"Sohedra: <Field.Label> expected a <label> element because the `nativeLabel` prop is true. " +
						"Rendering a non-<label> disables native label association, so `for` will not " +
						"work. Use a real <label> in the `render` snippet, or set `nativeLabel` to `false`.",
				),
			);
		});

		it("logs an error when nativeLabel is false but it renders a <label>", async () => {
			const errorSpy = spyOnConsoleError();

			const screen = await render(FieldDemo, { label: { nativeLabel: false } });
			await expect.element(screen.getByTestId("label")).toBeInTheDocument();

			expect(errorSpy).toHaveBeenCalledTimes(1);
			expect(errorSpy).toHaveBeenCalledWith(
				expect.stringContaining(
					"Sohedra: <Field.Label> expected a non-<label> element because the `nativeLabel` prop is false. " +
						"Rendering a <label> assumes native label behavior while Sohedra treats it as " +
						"non-native, which can cause unexpected pointer behavior. Use a non-<label> in the " +
						"`render` snippet, or set `nativeLabel` to `true`.",
				),
			);
		});
	});

	describe("label activation", () => {
		it("keeps a native label's activation inside a shadow root", async () => {
			const shadow = mountInShadow(FieldDemo, {});
			const control = shadow.querySelector<HTMLInputElement>("input")!;

			await userEvent.click(shadow.querySelector<HTMLElement>('[data-testid="label"]')!);

			await expect.poll(() => shadow.activeElement).toBe(control);
		});

		it.each([
			["a shadow root", 1],
			["a nested shadow root", 2],
		] as const)("focuses the control from a non-native label in %s", async (_, depth) => {
			const shadow = mountInShadow(
				FieldLabelControls,
				{ label: { nativeLabel: false }, renderAs: "div" },
				depth,
			);
			const label = shadow.querySelector<HTMLElement>('[data-testid="label"]')!;
			const control = shadow.querySelector<HTMLInputElement>('[data-testid="control"]')!;
			expect(label).not.toHaveAttribute("for");

			await userEvent.click(label);

			await expect.poll(() => shadow.activeElement).toBe(control);
		});

		// Any control the label points at shows the same.
		it("doesn't throw when a label is clicked in a detached root", async () => {
			const container = document.createElement("div");
			const app = mount(FieldLabelControls, {
				target: container,
				props: { label: { nativeLabel: false }, renderAs: "div", controls: [{ id: "country" }] },
			});
			flushSync();
			onTestFinished(() => void unmount(app));
			const errors: ErrorEvent[] = [];
			function handleError(event: ErrorEvent) {
				event.preventDefault();
				errors.push(event);
			}
			window.addEventListener("error", handleError);
			onTestFinished(() => window.removeEventListener("error", handleError));

			// A detached root has no box for a real pointer: the script's click is the case.
			container.querySelector<HTMLElement>('[data-testid="label"]')!.click();
			flushSync();

			expect(errors).toHaveLength(0);
		});

		it("doesn't focus the control for a composed click from inside a nested button", async () => {
			const screen = await render(FieldLabelControls, {
				label: { nativeLabel: false },
				renderAs: "nested-button",
				controls: [{ id: "control" }],
			});
			const button = screen.getByRole("button").element();
			const target = button.querySelector("span")?.shadowRoot?.querySelector("span");

			expect(target).not.toBeNull();

			// The target is an empty span in a shadow root, with no box for a real pointer.
			target?.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));

			await expect.element(screen.getByRole("textbox")).not.toHaveFocus();
		});
	});

	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the control is labelled by when it is %s",
			async (id) => {
				const screen = await render(FieldDemo, { label: { id } });

				const labelId = screen.getByTestId("label").element().id;
				expect(labelId).not.toBe("");
				await expect
					.element(screen.getByRole("textbox"))
					.toHaveAttribute("aria-labelledby", labelId);
			},
		);

		it("labels the control with the new id when the id changes", async () => {
			const screen = await render(FieldDemo, { label: { id: "first" } });

			await expect.element(screen.getByRole("textbox")).toHaveAttribute("aria-labelledby", "first");

			await screen.rerender({ label: { id: "second" } });

			await expect.element(screen.getByTestId("label")).toHaveAttribute("id", "second");
			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute("aria-labelledby", "second");
		});
	});

	describe("prop: render", () => {
		it("labels the control with the id of its render element", async () => {
			const screen = await render(FieldLabelRender, { part: "label", id: "custom" });

			await expect.element(screen.getByText("Label")).toHaveAttribute("id", "custom");
			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute("aria-labelledby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			const screen = await render(FieldLabelRender, { part: "label", removeId: true });

			await expect.element(screen.getByText("Label")).not.toHaveAttribute("id");
			await expect.element(screen.getByRole("textbox")).not.toHaveAttribute("aria-labelledby");
		});

		it("labels the control with the id prop when the render element's id goes away", async () => {
			const screen = await render(FieldLabelRender, {
				part: "label",
				partId: "fallback",
				id: "temporary",
			});

			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute("aria-labelledby", "temporary");

			await screen.rerender({ id: undefined });

			await expect.element(screen.getByText("Label")).toHaveAttribute("id", "fallback");
			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute("aria-labelledby", "fallback");
		});
	});
});
