import { describe, expect, it } from "vitest";

import { tap } from "../../kit/kit-screen.js";
import { directionOf, drawPhone, layOut } from "../../kit/kit-tabs.js";

const PARTS = ["root", "list", "home", "indicator"];
const directions = () => PARTS.map(directionOf);
const all = (direction: string) => PARTS.map(() => direction);

describe("The direction of a change of tabs", () => {
	it.each([
		{ props: {}, on: "right", back: "left" },
		{ props: { direction: "rtl" }, on: "left", back: "right" },
		{ props: { orientation: "vertical" }, on: "down", back: "up" },
	] as const)("is $on, and $back again, with $props", async ({ props, on, back }) => {
		await drawPhone({ defaultValue: "home", ...props });
		await layOut({ left: 0, top: 0, width: 400, height: 40 });
		expect(directions()).toEqual(all("none"));
		await tap("help");
		expect(directions()).toEqual(all(on));
		expect(directionOf("help panel")).toBe(on);
		await tap("mail");
		expect(directions()).toEqual(all(back));
	});

	it("is right after a scroll, of which Lynx tells only the tabs it lays out again", async () => {
		await drawPhone({ defaultValue: "help" });
		await layOut({ left: 0, top: 0, width: 400, height: 40 });
		await layOut({ left: -350, top: 0, width: 400, height: 40 }, 100, ["home", "news", "mail"]);
		await tap("mail");
		await layOut({ left: 0, top: 0, width: 400, height: 40 }, 100, ["home"]);
		await tap("home");
		expect(directionOf("root")).toBe("left");
	});

	it("follows the app's own changes too", async () => {
		const { rerender } = await drawPhone({ value: "home" });
		await rerender({ value: "mail" });
		expect(directionOf("root")).toBe("right");
		await rerender({ value: null });
		expect(directionOf("root")).toBe("none");
		await rerender({ value: "home" });
		expect(directionOf("root")).toBe("none");
	});

	it("isn't that of a change that the app refused", async () => {
		const { details } = await drawPhone({
			value: "mail",
			onValueChange: (_next, change) => change.cancel(),
		});
		await tap("home");
		expect(details[0]!.activationDirection).toBe("left");
		expect(directionOf("root")).toBe("none");
	});
});
