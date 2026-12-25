import { describe, expect, it } from "@rstest/core";

import { host, keyboard } from "../../src/background/page/current-page.ts";
import { drawnPage, pageOf } from "../helpers/app-page.ts";

const ON = `import { on } from "svelte/events";`;

describe("The host's events", () => {
	it("reach Svelte's `on` in an effect, with all their values, until the effect ends", () => {
		const heard: unknown[][] = [];
		const page = pageOf(
			"",
			`${ON}\n$effect(() => { if (shown) return on(host, "moved", (...args) => log(a, ...args)); });`,
			{ a: 1, shown: true, log: (...args: unknown[]) => heard.push(args) },
		);
		page.threads.sendFromHost("moved", 2, "x");
		page.update({ a: 3 });
		page.threads.sendFromHost("moved", 4);
		expect(heard).toEqual([
			[1, 2, "x"],
			[3, 4],
		]);

		page.update({ shown: false });
		page.threads.sendFromHost("moved", 5);
		expect(heard).toHaveLength(2);
		expect(page.errors).toEqual([]);
	});

	it("reach every listener, also after one that throws or leaves", () => {
		const page = pageOf("");
		const heard: string[] = [];
		const leaves = (): void => {
			heard.push("leaves");
			host.removeEventListener("moved", leaves);
		};
		host.addEventListener("moved", () => {
			throw new Error("thrown by a listener");
		});
		host.addEventListener("moved", leaves);
		host.addEventListener("moved", () => heard.push("last"));
		page.threads.sendFromHost("moved");
		page.threads.sendFromHost("moved");

		expect(heard).toEqual(["leaves", "last", "last"]);
		expect(page.errors).toEqual(["Error: thrown by a listener", "Error: thrown by a listener"]);
		expect(page.threads.hostListeners("moved")).toBe(1);
	});

	it("don't reach a listener that one of them adds", () => {
		const page = pageOf("");
		const heard: string[] = [];
		host.addEventListener("moved", () => {
			heard.push("first");
			host.addEventListener("moved", () => heard.push("added"));
		});
		page.threads.sendFromHost("moved");
		expect(heard).toEqual(["first"]);
	});

	it("end with the page", () => {
		const page = pageOf("");
		host.addEventListener("moved", () => {});
		page.threads.destroy();
		expect(page.threads.hostListeners("moved")).toBe(0);
	});
});

describe("The keyboard", () => {
	it("shows what the host says of it, and is closed in the first frame", async () => {
		const page = drawnPage(`<text>{keyboard.current.open} {keyboard.current.height}</text>`);
		expect(page.engine.markup()).toContain("false 0");
		await page.takenOver();

		const shown = (status: string, ...heights: number[]): string => {
			page.threads.sendFromHost("keyboardstatuschanged", status, ...heights);
			page.update({});
			return /(?:true|false) -?\d+/.exec(page.engine.markup())?.[0] ?? "";
		};
		expect(shown("on", 300, 300)).toBe("true 300");
		expect(shown("on", -20, -20)).toBe("true 0");
		expect(shown("off", 48, 48)).toBe("false 0");
		expect(page.threads.hostListeners("keyboardstatuschanged")).toBe(1);
		expect(page.errors).toEqual([]);
	});

	it("runs what reads it again only for a change", () => {
		const heard: unknown[] = [];
		const page = pageOf("", `$effect(() => log(keyboard.current));`, {
			log: (state: unknown) => heard.push(state),
		});
		const opens = (height: number): void => {
			page.threads.sendFromHost("keyboardstatuschanged", "on", height);
			page.update({});
		};
		opens(300);
		opens(300);
		opens(320);
		expect(heard).toEqual([
			{ open: false, height: 0 },
			{ open: true, height: 300 },
			{ open: true, height: 320 },
		]);
	});

	it("is watched from its first read, and closed without a page", () => {
		const page = pageOf("");
		expect(page.threads.hostListeners("keyboardstatuschanged")).toBe(0);
		expect(keyboard.current.open).toBe(false);
		expect(page.threads.hostListeners("keyboardstatuschanged")).toBe(1);
		page.threads.destroy();
		expect(keyboard.current).toEqual({ open: false, height: 0 });
	});
});
