import {
	BoxRenderable,
	DiffRenderable,
	InputRenderable,
	RGBA,
	SliderRenderable,
	TextAttributes,
	TextNodeRenderable,
	TextRenderable,
} from "@opentui/core";
import type { BoxOptions, RenderContext, TextNodeOptions } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { expect, it, onTestFinished, vi } from "vitest";

import { extend } from "../../../src/index.ts";
import { start } from "../../helpers/app.ts";

class Badge extends TextRenderable {
	constructor(context: RenderContext, { label, ...options }: { label: string }) {
		super(context, { ...options, content: `[${label}]` });
	}
	set label(label: string) {
		this.content = `[${label}]`;
	}
}

class Panel extends BoxRenderable {
	readonly given: Record<string, unknown>;
	constructor(context: RenderContext, options: Record<string, unknown>) {
		super(context, options);
		this.given = options;
	}
	get scene(): unknown {
		return this.given["scene"];
	}
}

it("adds an element of a class, with its options and children", async () => {
	extend({ "x-badge": Badge, "x-panel": Panel });
	const Custom = svelte`
		<script>let label = $state("a"); export const set = (next) => (label = next);</script>
		<x-panel scene="given" onOpen={() => {}}><x-badge {label} />loose</x-panel>
	`;
	const app = await start(Custom);
	expect(await app.frame()).toBe("[a]\nloose");
	app.exports.set("b");
	expect(await app.frame()).toBe("[b]\nloose");
	// Boundary: the class above.
	const panel = app.setup.renderer.root.getChildren()[0] as Panel;
	expect(panel.scene).toBe("given");
	expect(panel.given["onOpen"]).toBeTypeOf("function");
});

it("gives a class that extends OpenTUI's the events of that one", async () => {
	extend({ "x-input": class extends InputRenderable {} });
	const onInput = vi.fn();
	const Input = svelte`<script>let { onInput } = $props();</script><x-input focused width={9} {onInput} />`;
	const app = await start(Input, { onInput });
	await app.setup.mockInput.typeText("a");
	expect(onInput).toHaveBeenCalledExactlyOnceWith("a");
});

it("refuses a tag without a hyphen or of OpenTUI's own", () => {
	for (const tag of ["badge", "tab-select"]) {
		expect(() => extend({ [tag]: Badge })).toThrow(
			expect.objectContaining({ code: "custom_tag_name" }),
		);
	}
});

it("an element that nothing added says so when it is made", async () => {
	const Unknown = svelte`<x-unknown />`;
	await expect(start(Unknown)).rejects.toThrow(
		expect.objectContaining({ code: "unknown_custom_element" }),
	);
});

it("mends a class that extends OpenTUI's input or slider as it does those", async () => {
	extend({
		"x-keyed": class extends InputRenderable {},
		"x-slider": class extends SliderRenderable {},
	});
	const Mended = svelte`
		<script>
			let { onSubmit, onMouseDown } = $props();
			let keyBindings = $state.raw();
			export const bind = () => (keyBindings = [{ name: "q", ctrl: true, action: "submit" }]);
		</script>
		<x-slider orientation="horizontal" width={9} height={1} {onMouseDown} />
		<x-keyed focused width={9} {keyBindings} {onSubmit} />
	`;
	const onSubmit = vi.fn();
	const onMouseDown = vi.fn();
	const app = await start(Mended, { onSubmit, onMouseDown });
	app.exports.bind();
	await app.frame();
	app.setup.mockInput.pressEnter();
	await app.setup.mockMouse.click(1, 0);
	expect(onSubmit).toHaveBeenCalledOnce();
	expect(onMouseDown).toHaveBeenCalledOnce();
});

it("adds an inline element, whose class takes only options", async () => {
	class Loud extends TextNodeRenderable {
		constructor(options: TextNodeOptions) {
			super({ ...options, attributes: TextAttributes.BOLD });
		}
	}
	extend({ "x-loud": Loud });
	const nodes: OpenTUIElement[] = [];
	const Inline = svelte`
		<script>let { nodes } = $props(); const keep = (node) => void nodes.push(node);</script>
		<text>a<x-loud fg="red" {@attach keep}>b</x-loud><b><x-loud>c</x-loud></b></text>
	`;
	const app = await start(Inline, { nodes });
	expect(await app.frame()).toBe("abc");
	// Boundary: the class above.
	const loud = nodes[0]!.renderable as Loud;
	expect(loud.attributes).toBe(TextAttributes.BOLD);
	expect(loud.fg).toEqual(RGBA.fromHex("#ff0000"));
});

it("gives an option back what the app names as its default, as OpenTUI changes flexShrink", async () => {
	const shrinks: unknown[] = [];
	class Firm extends BoxRenderable {
		override set flexShrink(value: number | null | undefined) {
			shrinks.push(value);
			super.flexShrink = value;
		}
		constructor(context: RenderContext, options: BoxOptions) {
			super(context, { flexShrink: 0, ...options });
		}
	}
	extend({ "x-firm": { class: Firm, defaults: { flexShrink: 0 } } });
	const Sized = svelte`
		<script>let width = $state("50%"); export const set = (next) => (width = next);</script>
		<x-firm {width} height="10%" />
	`;
	const app = await start(Sized);
	app.exports.set("60%");
	await app.frame();
	expect(shrinks.at(-1)).toBe(0);
});

it("warns of a changed option that only the constructor of a class reads", async () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	onTestFinished(() => warn.mockRestore());
	extend({
		"x-camera": class extends BoxRenderable {
			constructor(context: RenderContext, { camera, ...options }: BoxOptions & { camera: string }) {
				super(context, { ...options, title: camera });
			}
		},
	});
	const App = svelte`
		<script>let camera = $state("a"); export const turn = () => (camera = "b");</script>
		<x-camera border width={8} {camera} />
	`;
	const app = await start(App);
	expect(warn).not.toHaveBeenCalled();
	app.exports.turn();
	await app.frame();
	expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("no property camera"));
});

it("wraps the lines of a class that extends OpenTUI's diff, also after a change", async () => {
	extend({ "x-diff": class extends DiffRenderable {} });
	const Diff = svelte`
		<script>
			let addedBg = $state("green");
			export const change = () => (addedBg = "blue");
			const diff = "--- a\n+++ b\n@@ -0,0 +1 @@\n+aaaa bbbb cccc dddd eeee ffff gggg\n";
		</script>
		<x-diff {diff} {addedBg} />
	`;
	const app = await start(Diff);
	app.exports.change();
	expect(await app.frame()).toContain("gggg");
});

it("gives a store of the app's to a class as it is, and state as a copy", async () => {
	class Chart extends BoxRenderable {
		store: unknown;
		points: unknown;
		constructor(context: RenderContext, options: { store: unknown; points: unknown }) {
			super(context, {});
			this.store = options.store;
			this.points = options.points;
		}
	}
	extend({ "x-chart": Chart });
	const store = {
		get count() {
			return 1;
		},
	};
	const app = await start(
		svelte`
			<script>
				let { store } = $props();
				const points = $state([{ value: 1 }]);
				export const change = () => (points[0].value = 2);
			</script>
			<x-chart {store} {points} />
		`,
		{ store },
	);
	const [chart] = app.renderer.root.getChildren() as Chart[];
	expect(chart!.store).toBe(store);
	const before = chart!.points;
	app.exports.change();
	await app.frame();
	expect(chart!.points).not.toBe(before);
	expect(chart!.points).toEqual([{ value: 2 }]);
});

it("lets an option change whose setter a subclass adds", async () => {
	class Named extends BoxRenderable {
		protected name = "";
		get label(): string {
			return this.name;
		}
	}
	class Renamed extends Named {
		override get label(): string {
			return this.name;
		}
		override set label(label: string) {
			this.name = label;
		}
	}
	extend({ "x-renamed": Renamed });
	const app = await start(svelte`
		<script>let label = $state("one"); export const rename = () => (label = "two");</script>
		<x-renamed {label} />
	`);
	app.exports.rename();
	await app.frame();
	expect(app.renderer.root.getChildren()[0]).toHaveProperty("label", "two");
});
