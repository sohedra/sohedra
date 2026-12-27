// Drawer on Lynx: what opens and closes it, its snap points, and what it tells its styles.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import DrawerDemo from "./fixtures/drawer-demo.svelte";
import DrawerNested from "./fixtures/drawer-nested.svelte";

const byId = (id: string) => screen.getByTestId(id);
const classOf = (id: string) => byId(id).attribute("class");
const tap = (id: string) => userEvent.tap(byId(id));
const layout = (id: string, height: number) =>
	fireEvent.layout(byId(id), { left: 0, top: 0, width: 300, height });

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { rerender } = await render(DrawerDemo, { props: { log, ...props } });
	return { log, snapTo: (snapPoint: number) => rerender({ snapPoint } as object) };
}

describe("Drawer.Root", () => {
	it("opens from its trigger, and closes from its Close, a tap beside it and Back", async () => {
		const { log } = await draw();
		await tap("trigger");
		await tap("close");
		await tap("trigger");
		await tap("backdrop");
		await tap("trigger");
		// Android's Back, which it asks a layer with.
		let layer = byId("popup");
		while (layer.tag !== "overlay") layer = layer.parent!;
		await fireEvent(layer, "requestclose");
		expect(log.filter((entry) => entry.startsWith("false"))).toEqual([
			"false:close-press",
			"false:outside-press",
			"false:escape-key",
		]);
	});

	it("tells the app around it that a drawer is open", async () => {
		await draw();
		expect([classOf("indent"), classOf("background")]).toEqual(["ui-inactive", "ui-inactive"]);
		await tap("trigger");
		expect([classOf("indent"), classOf("background")]).toEqual(["ui-active", "ui-active"]);
		await tap("close");
		expect(classOf("indent")).toBe("ui-inactive");
	});

	it("tells its styles where its snap point puts it, once Lynx told both sizes", async () => {
		const { snapTo } = await draw({ defaultOpen: true, snapPoints: [0.5, 1], snapPoint: 0.5 });
		expect(classOf("popup")).toContain("ui-starting-style");
		await layout("popup", 600);
		expect(classOf("popup")).toContain("ui-starting-style");
		await layout("viewport", 800);
		expect(classOf("popup")).not.toContain("ui-starting-style");
		expect(byId("popup").style("--drawer-snap-point-offset")).toBe("200px");
		await snapTo(1);
		expect(byId("popup").style("--drawer-snap-point-offset")).toBe("0px");
		expect(classOf("popup")).toContain("ui-expanded");
	});

	it("isn't open before it left its starting style", async () => {
		const onOpenChangeComplete = vi.fn();
		await draw({ snapPoints: [100], onOpenChangeComplete });
		await tap("trigger");
		await layout("popup", 600);
		await new Promise((resolve) => setTimeout(resolve, 100));
		await layout("popup", 600);
		expect(onOpenChangeComplete).not.toHaveBeenCalled();
		await layout("viewport", 800);
		await vi.waitFor(() => expect(onOpenChangeComplete).toHaveBeenCalledExactlyOnceWith(true));
	});

	it("waits for nothing without snap points", async () => {
		await draw({ defaultOpen: true });
		expect(classOf("popup")).not.toContain("ui-starting-style");
		expect(classOf("popup")).toContain("ui-swipe-direction-down");
	});

	it("goes back to its default snap point as it closes", async () => {
		const { log } = await draw({ snapPoints: [0.5, 1], defaultOpen: true, snapPoint: 1 });
		await tap("close");
		expect(log).toEqual(["false:close-press", "snap:0.5:close-press"]);
	});

	it("tells an outer drawer's styles of the one in it", async () => {
		await render(DrawerNested);
		await tap("trigger");
		await layout("popup", 600);
		expect(byId("popup").style("--nested-drawers")).toBe("0");
		await tap("inner-trigger");
		await layout("inner-popup", 200);
		expect(byId("popup").style("--nested-drawers")).toBe("1");
		expect(byId("popup").style("--drawer-frontmost-height")).toBe("200px");
		expect(byId("popup").style("--drawer-height")).toBe("600px");
		expect(classOf("popup")).toContain("ui-nested-drawer-open");
		await tap("inner-close");
		expect(byId("popup").style("--drawer-frontmost-height")).toBe("600px");
		expect(classOf("popup")).not.toContain("ui-nested-drawer-open");
	});
});
