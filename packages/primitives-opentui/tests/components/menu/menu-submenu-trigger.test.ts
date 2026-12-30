import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import type { AppItem } from "./fixtures/menu-app.svelte";

const itemsWith = (props: AppItem["props"] = {}): AppItem[] => [
	{ label: "Copy" },
	{ label: "Share", props, items: [{ label: "Mail" }, { label: "Chat" }, { label: "Post" }] },
	{ label: "Print", items: [{ label: "All" }] },
	{ label: "Cut" },
];

/** The app with its menu opened by a click, the mouse still on the trigger. */
async function drawOpen(props: AppProps = {}) {
	const menu = await drawMenu({ items: itemsWith(), ...props });
	await menu.openByMouse();
	const popups = ["popup", "popup Share", "popup Print"];
	return { ...menu, opened: () => popups.filter((id) => menu.listed(id) !== null) };
}

describe("Menu.SubmenuTrigger", () => {
	describe("under the mouse", () => {
		it("opens its submenu after a moment, keeps focus, and says that it is open", async () => {
			const { log, hover, wait, linesOf, opened, focused, highlighted } = await drawOpen();
			await hover("item Share");
			expect(opened()).toEqual(["popup"]);
			expect(linesOf("item Share")).toEqual(["› Share ▸"]);
			await wait();
			expect(opened()).toEqual(["popup", "popup Share"]);
			expect(linesOf("item Share")).toEqual(["› Share ▾"]);
			expect(focused()).toBe("item Share");
			expect(highlighted("popup Share")).toEqual([]);
			expect(log).toEqual(["Share:true:trigger-hover"]);
		});

		it("opens at once with `delay={0}`, and after a longer `delay`", async () => {
			const { hover, opened } = await drawOpen({ items: itemsWith({ delay: 0 }) });
			await hover("item Share");
			expect(opened()).toEqual(["popup", "popup Share"]);
			const slow = await drawOpen({ items: itemsWith({ delay: 400 }) });
			await slow.hover("item Share");
			await slow.wait();
			expect(slow.opened()).toEqual(["popup"]);
			await slow.wait();
			expect(slow.opened()).toEqual(["popup", "popup Share"]);
		});

		it("opens nothing with `openOnHover={false}`, or once the mouse left in time", async () => {
			const never = await drawOpen({ items: itemsWith({ openOnHover: false }) });
			await never.hover("item Share");
			await never.wait();
			expect(never.opened()).toEqual(["popup"]);
			const left = await drawOpen();
			await left.hover("item Share");
			await left.hover("item Copy");
			await left.wait();
			expect(left.opened()).toEqual(["popup"]);
		});

		it("isn't highlighted with `highlightItemOnHover={false}`", async () => {
			const { hover, highlighted } = await drawOpen({ root: { highlightItemOnHover: false } });
			await hover("item Share");
			expect(highlighted()).toEqual([]);
		});

		it("opens nothing for a mouse at rest that the menu opened under", async () => {
			const { act, mouse, boxOf, openByKey, press, wait, listed } = await drawMenu({
				items: itemsWith(),
			});
			await openByKey();
			const [x, y] = boxOf("item Share");
			await press("Escape");
			await act(() => mouse.moveTo(x + 1, y));
			await openByKey();
			await wait();
			expect(listed()).not.toBeNull();
			expect(listed("popup Share")).toBeNull();
		});

		it("gives way to a sibling's submenu, and to a plain item", async () => {
			const { log, hover, wait, opened } = await drawOpen();
			await hover("item Share");
			await wait();
			await hover("item Print");
			await wait();
			expect(opened()).toEqual(["popup", "popup Print"]);
			await hover("item Cut");
			await wait();
			expect(opened()).toEqual(["popup"]);
			expect(log.filter((entry) => entry.includes("true"))).toHaveLength(2);
			expect(log.filter((entry) => entry.includes("false"))).toHaveLength(2);
		});

		it.each(["the mouse", "a key"])(
			"keeps a submenu that %s opened for `closeDelay`, counted from the first item the mouse is on then",
			async (by) => {
				const { hover, focus, press, wait, opened, focused } = await drawOpen({
					items: itemsWith({ closeDelay: 600 }),
				});
				if (by === "the mouse") {
					await hover("item Share");
					await wait();
				} else {
					await focus("item Share");
					await press("Right");
				}
				await hover("item Copy");
				await wait(400);
				expect(opened()).toEqual(["popup", "popup Share"]);
				expect(focused()).toBe("item Copy");
				await hover("item Cut");
				await wait(300);
				expect(opened()).toEqual(["popup"]);
			},
		);

		it("that is closed and opened again within the `closeDelay` stays open", async () => {
			const { hover, focus, wait, press, opened } = await drawOpen({
				root: { highlightItemOnHover: false },
				items: itemsWith({ closeDelay: 300 }),
			});
			await focus("item Share");
			await press("Right");
			await hover("item Copy");
			await press("Left");
			await press("Right");
			await wait(500);
			expect(opened()).toEqual(["popup", "popup Share"]);
		});

		it("gives way to a sibling's submenu before its `closeDelay` is over", async () => {
			const { log, hover, wait, opened } = await drawOpen({
				root: { highlightItemOnHover: false },
				items: itemsWith({ closeDelay: 5000 }),
			});
			await hover("item Share");
			await wait();
			await hover("item Print");
			await wait();
			expect(opened()).toEqual(["popup", "popup Print"]);
			expect(log).toContain("Share:false:sibling-open");
		});

		it("reports nothing for a closed submenu that stays mounted", async () => {
			const { log, hover, click } = await drawOpen({
				items: [
					{ label: "Copy" },
					{ label: "Share", keepMounted: true, items: [{ label: "Mail" }] },
				],
			});
			await hover("item Copy");
			await click("item Copy");
			expect(log).toEqual(["Copy", "false:item-press"]);
		});

		it("keeps its submenu while the mouse crosses other items on its way there", async () => {
			const { log, hover, wait, opened, focused, highlighted } = await drawOpen();
			await hover("item Share", 2);
			await wait();
			log.length = 0;
			await hover("item Print", 6);
			expect(highlighted()).toEqual(["Share"]);
			await hover("item Post", 0);
			expect(focused()).toBe("item Post");
			expect(opened()).toEqual(["popup", "popup Share"]);
			expect(log).toEqual([]);
		});

		it("stays highlighted while the mouse crosses what is no item on its way there", async () => {
			const { act, mouse, boxOf, hover, wait, highlighted, focused } = await drawOpen({
				items: [
					{ label: "Share", items: [{ label: "Mail" }, { label: "Chat" }, { label: "Post" }] },
					{ label: "Copy" },
					{ label: "line", kind: "line" },
					{ label: "Cut" },
				],
			});
			await hover("item Share", 2);
			await wait();
			await hover("item Copy", 5);
			const [x, y] = boxOf("item Copy");
			await act(() => mouse.moveTo(x + 7, y + 1));
			expect(highlighted()).toEqual(["Share"]);
			expect(focused()).toBe("item Share");
		});

		it("loses its submenu once the mouse left that and is on another item, and opens it again", async () => {
			const { hover, wait, opened, focused } = await drawOpen();
			await hover("item Share");
			await wait();
			await hover("item Mail");
			await hover("item Copy");
			await wait();
			expect(opened()).toEqual(["popup"]);
			expect(focused()).toBe("item Copy");
			await hover("item Share");
			await wait();
			expect(opened()).toEqual(["popup", "popup Share"]);
		});
	});

	describe("a click", () => {
		it("on a submenu that hover opened keeps it, each time, and a key goes in", async () => {
			const { log, hover, wait, click, press, opened, focused } = await drawOpen();
			await hover("item Share");
			await wait();
			await click("item Share");
			await click("item Share");
			expect(opened()).toEqual(["popup", "popup Share"]);
			expect(log).toEqual(["Share:true:trigger-hover"]);
			await press("Right");
			expect(focused()).toBe("item Mail");
		});

		it("opens the submenu before the mouse rested, and another one keeps it", async () => {
			const { log, click, wait, opened } = await drawOpen();
			await click("item Share");
			expect(opened()).toEqual(["popup", "popup Share"]);
			await wait();
			await click("item Share");
			expect(log[0]).toBe("Share:true:trigger-press");
			expect(opened()).toEqual(["popup", "popup Share"]);
		});

		it("closes a submenu that only a click opens, with the next", async () => {
			const { click, opened } = await drawOpen({ items: itemsWith({ openOnHover: false }) });
			await click("item Share");
			expect(opened()).toEqual(["popup", "popup Share"]);
			await click("item Share");
			expect(opened()).toEqual(["popup"]);
		});

		it("that the app's handler prevents opens nothing", async () => {
			const { click, opened } = await drawOpen({
				items: itemsWith({
					openOnHover: false,
					onPress: (event: SohedraEvent<object>) => event.preventSohedraHandler(),
				}),
			});
			await click("item Share");
			expect(opened()).toEqual(["popup"]);
		});
	});

	it.each(["Enter", "Space"] as const)(
		"keeps a submenu that hover opened on %s, and the arrow goes in",
		async (key) => {
			const { hover, wait, press, opened, focused } = await drawOpen();
			await hover("item Share");
			await wait();
			await press(key);
			expect(opened()).toEqual(["popup", "popup Share"]);
			await press("Right");
			expect(focused()).toBe("item Mail");
		},
	);

	it("looks for a name typed on it while its submenu is open among the items there", async () => {
		const { hover, wait, type, focused, opened } = await drawOpen();
		await hover("item Share");
		await wait();
		await type("p");
		expect(focused()).toBe("item Post");
		expect(opened()).toEqual(["popup", "popup Share"]);
	});

	it("opens on a Space right after a letter that only an item of its closed submenu has", async () => {
		const { press, type, opened } = await drawOpen({
			items: [{ label: "Share", keepMounted: true, items: [{ label: "Mail" }] }],
		});
		await press("Down");
		await type("m ");
		expect(opened()).toEqual(["popup", "popup Share"]);
	});

	it("is found by its `label`, or by its text without one", async () => {
		const { type, wait, focused } = await drawOpen({
			items: [
				{ label: "Copy" },
				{ label: "Share", props: { label: "Send" }, items: [{ label: "Mail" }] },
				{ label: "Print", bare: true, items: [{ label: "All" }] },
			],
		});
		await type("se");
		expect(focused()).toBe("item Share");
		await wait(800);
		await type("pr");
		expect(focused()).toBe("item Print");
	});

	it("moves on with the arrows past its open submenu, which closes", async () => {
		const { hover, wait, press, focused, opened } = await drawOpen();
		await hover("item Share");
		await wait();
		await press("Down");
		expect(focused()).toBe("item Print");
		expect(opened()).toEqual(["popup"]);
	});

	it("takes focus but opens nothing while it is disabled", async () => {
		const { log, hover, wait, click, press, opened, highlighted } = await drawOpen({
			items: itemsWith({ disabled: true }),
		});
		await hover("item Share");
		expect(highlighted()).toEqual(["Share"]);
		await wait();
		await click("item Share");
		await press("Right");
		await press("Enter");
		expect(opened()).toEqual(["popup"]);
		expect(log).toEqual([]);
	});

	it("that the app takes away takes its open submenu along", async () => {
		const { props, act, hover, wait, opened, press, focused } = await drawOpen();
		await hover("item Share");
		await wait();
		props.items = [{ label: "Copy" }, { label: "Cut" }];
		await act();
		expect(opened()).toEqual(["popup"]);
		await press("Down");
		expect(focused()).toBe("item Copy");
	});
});
