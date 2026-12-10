// Toast.Title and Toast.Description as the label parts of their Root: what they render, how they
// name the root, what clears the name, and which values count as content.
import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ToastDemo from "./fixtures/toast-demo.svelte";
import ToastLabelClear from "./fixtures/toast-label-clear.svelte";
import ToastLabelInRoot from "./fixtures/toast-label-in-root.svelte";
import ToastLabelRender from "./fixtures/toast-label-render.svelte";
import ToastLabelSwap from "./fixtures/toast-label-swap.svelte";
import ToastLateRender from "./fixtures/toast-late-render.svelte";
import ToastListApp from "./fixtures/toast-list-app.svelte";
import ToastOutside from "./fixtures/toast-outside.svelte";

type Part = "title" | "description";

interface LabelPartCase {
	name: string;
	part: Part;
	field: Part;
	attribute: string;
	root: string;
}

const cases: LabelPartCase[] = [
	{
		name: "Toast.Title",
		part: "title",
		field: "title",
		attribute: "aria-labelledby",
		root: "Toast.Root",
	},
	{
		name: "Toast.Description",
		part: "description",
		field: "description",
		attribute: "aria-describedby",
		root: "Toast.Root",
	},
];

describe.each(cases)("<$name />", ({ name, part, field, attribute, root }) => {
	function renderInRoot(props: Omit<ComponentProps<typeof ToastLabelInRoot>, "part"> = {}) {
		return render(ToastLabelInRoot, { part, ...props });
	}

	async function addToastFromManager() {
		await render(ToastDemo);
		await userEvent.click(page.getByRole("button", { name: "add" }));
		await expect.element(page.getByTestId(field)).toBeInTheDocument();
	}

	it("throws a descriptive error when rendered outside <Toast.Root>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(ToastOutside, { part })).rejects.toThrow(
				`Sohedra: <${name}> must be placed within <${root}>.`,
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it(`renders the toast ${field} by default`, async () => {
		await addToastFromManager();

		await expect.element(page.getByTestId(field)).toHaveTextContent(field);
	});

	it(`adds ${attribute} to the root element`, async () => {
		await addToastFromManager();

		await expect
			.element(page.getByTestId("root"))
			.toHaveAttribute(attribute, page.getByTestId(field).element().id);
	});

	it("does not render if it has no children", async () => {
		await render(ToastListApp, { options: { [field]: undefined } });

		await userEvent.click(page.getByRole("button", { name: "add" }));

		await expect.element(page.getByTestId("root")).not.toHaveAttribute(attribute);
		expect(page.getByTestId(field).query()).toBe(null);
	});

	it("renders a numeric zero child", async () => {
		await renderInRoot({ variant: "zero-child" });

		await expect.element(page.getByText("0")).toBeInTheDocument();
	});

	describe("prop: render", () => {
		it("renders content passed through the render prop", async () => {
			await renderInRoot({ variant: "render-content" });

			await expect.element(page.getByText("render prop content")).toBeInTheDocument();
		});

		it("renders content passed through a render function", async () => {
			await renderInRoot({ variant: "render-fn" });

			await expect.element(page.getByText("render fn")).toBeInTheDocument();
		});

		it(`wires ${attribute} to a part rendered through the render prop`, async () => {
			await renderInRoot({ variant: "render-content" });

			await expect
				.element(page.getByTestId("root"))
				.toHaveAttribute(attribute, page.getByText("render prop content").element().id);
		});

		it(`renders the toast ${field} through a childless render prop`, async () => {
			await renderInRoot({
				variant: "render-childless",
				toast: { id: "test", [field]: "Toast content" },
			});

			await expect.element(page.getByText("Toast content")).toBeInTheDocument();
		});

		// A render snippet with no content of its own stays mounted and hidden while it is empty: a
		// snippet can't be inspected, so the element waits for content to arrive.
		it("does not render a childless render prop when there is no content", async () => {
			await renderInRoot({ variant: "render-childless-testid" });

			await expect.element(page.getByTestId("part-render")).toHaveAttribute("hidden");
			await expect.element(page.getByTestId("part-render")).not.toBeVisible();
			await expect.element(page.getByTestId("root")).not.toHaveAttribute(attribute);
		});

		it("does not render when a render function returns no element", async () => {
			await renderInRoot({ variant: "render-none", partProps: { "data-testid": "part-render" } });

			await expect.element(page.getByTestId("root")).toBeInTheDocument();
			expect(page.getByTestId("part-render").query()).toBe(null);
		});

		it(`wires ${attribute} to the id of its render element`, async () => {
			await render(ToastLabelRender, { part, id: "custom" });

			await expect.element(page.getByText("render prop content")).toHaveAttribute("id", "custom");
			await expect.element(page.getByTestId("root")).toHaveAttribute(attribute, "custom");
		});

		it(`doesn't add ${attribute} when the render element removes the id`, async () => {
			await render(ToastLabelRender, { part, removeId: true });

			await expect.element(page.getByText("render prop content")).not.toHaveAttribute("id");
			await expect.element(page.getByTestId("root")).not.toHaveAttribute(attribute);
		});
	});

	it(`clears ${attribute} from the root when the content is removed`, async () => {
		await render(ToastLabelClear, { part });

		const rootElement = page.getByTestId("root").element();
		await expect.element(rootElement).toHaveAttribute(attribute, "part");

		await userEvent.click(page.getByRole("button", { name: "clear" }));

		await expect.poll(() => page.getByText("Toast content").query()).toBe(null);
		await expect.element(rootElement).not.toHaveAttribute(attribute);
	});

	it("does not let an older part cleanup clear a newer part", async () => {
		const screen = await render(ToastLabelSwap, { part, parts: "old" });

		const rootElement = page.getByTestId("root").element();
		await expect.element(rootElement).toHaveAttribute(attribute, "old-part");

		await screen.rerender({ parts: "both" });
		await expect.element(rootElement).toHaveAttribute(attribute, "new-part");

		await screen.rerender({ parts: "new" });
		await expect.element(rootElement).toHaveAttribute(attribute, "new-part");
	});

	it("doesn't let an older part without an id clear a newer part", async () => {
		const screen = await render(ToastLabelRender, { part, two: true });

		const rootElement = page.getByTestId("root").element();
		await expect.element(rootElement).toHaveAttribute(attribute, "new-part");

		await screen.rerender({ oldRender: true, removeId: true });
		await expect.element(page.getByText("Old")).not.toHaveAttribute("id");
		await expect.element(rootElement).toHaveAttribute(attribute, "new-part");
	});
});

describe("isRenderableNode", () => {
	/** Whether a Toast.Title renders for a toast with `title` (cast when outside its type). */
	async function rendersTitle(title: unknown) {
		const { unmount } = await render(ToastLabelInRoot, {
			part: "title",
			toast: { id: "test", title: title as never },
			partProps: { "data-testid": "title" },
		});
		await expect.element(page.getByTestId("root")).toBeInTheDocument();
		const rendered = page.getByTestId("title").query() !== null;
		await unmount();
		return rendered;
	}

	it("treats renderable primitives as content", async () => {
		expect(await rendersTitle(0)).toBe(true);
		expect(await rendersTitle(0n)).toBe(true);
		expect(await rendersTitle(Number.NaN)).toBe(true);
		expect(await rendersTitle("text")).toBe(true);
	});

	it("treats non-rendering values as empty", async () => {
		expect(await rendersTitle(null)).toBe(false);
		expect(await rendersTitle(undefined)).toBe(false);
		expect(await rendersTitle(true)).toBe(false);
		expect(await rendersTitle(false)).toBe(false);
		expect(await rendersTitle("")).toBe(false);
	});
});

describe("Toast label parts with late render content", () => {
	for (const [part, attribute] of [
		["title", "aria-labelledby"],
		["description", "aria-describedby"],
	] as const) {
		it(`shows a ${part} whose render snippet fills in later and names the root`, async () => {
			const screen = await render(ToastLateRender, { part });
			const root = page.getByTestId("root");
			expect(page.getByText("Arrived").query()).toBeNull();
			await expect.element(root).not.toHaveAttribute(attribute);

			await screen.rerender({ text: "Arrived" });

			const element = page.getByText("Arrived");
			await expect.element(element).toBeVisible();
			await expect.element(root).toHaveAttribute(attribute, element.element().id);

			await screen.rerender({ text: "" });
			await expect.element(root).not.toHaveAttribute(attribute);
		});
	}

	it("shows an action whose render snippet fills in later", async () => {
		const screen = await render(ToastLateRender, { part: "action" });
		expect(page.getByRole("button").query()).toBeNull();

		await screen.rerender({ text: "Undo" });

		await expect.element(page.getByRole("button", { name: "Undo" })).toBeVisible();
	});
});
