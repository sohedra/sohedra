import { setTimeout as wait } from "node:timers/promises";
import v8 from "node:v8";
import vm from "node:vm";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import type { BundlePage } from "../helpers/bundle.ts";
import { NAME, TestApp } from "../helpers/test-app.ts";

v8.setFlagsFromString("--expose-gc");
// Boundary: the flag adds this global to new contexts.
const collectGarbage = vm.runInNewContext("gc") as () => void;

const ROUNDS = 10;

/** An app that makes blocks and objects with private fields, and lets them go. */
const FILES = {
	"src/main.ts": `
		import { mountPage } from "${NAME}";
		import Page from "./Page.svelte";
		mountPage(Page);
	`,
	"src/cart.svelte.ts": `
		export class Cart {
			#lines: number[] = $state([1]);
			#total: number = $derived(this.#lines.length);
			get total(): number { return this.#total; }
			add(): void { this.#lines.push(1); }
		}
	`,
	"src/timer.ts": `
		export class Timer {
			#ticks = 0;
			#tick = (): void => { this.#ticks++; };
			tick(): number { this.#tick(); return this.#ticks; }
			static is(value: object): boolean { return #tick in value; }
		}
	`,
	"src/named-timer.ts": `
		import { Timer } from "./timer.ts";
		export class NamedTimer extends Timer {
			#ticks = "own";
			get name(): string { return this.#ticks; }
		}
	`,
	"src/Page.svelte": `
		<script lang="ts">
			import { Cart } from "./cart.svelte.ts";
			import { NamedTimer } from "./named-timer.ts";
			import { Timer } from "./timer.ts";

			let isShown = $state(false);
			let rounds = $state(0);

			const cart = new Cart();
			cart.add();
			const timer = new NamedTimer();
			timer.tick();
			const read = [cart.total, timer.tick(), timer.name, Timer.is(timer), Timer.is(cart)].join();

			function toggle(): void {
				isShown = !isShown;
				rounds += 0.5;
			}
			function sum(): void {
				rounds += new Cart().total;
			}
			function tick(): void {
				rounds += new NamedTimer().tick();
			}
		</script>
		<text>{read}</text>
		<view class="block" ontap={toggle}>{#if isShown}{#if rounds}<text>shown</text>{/if}{/if}</view>
		<view class="rune-class" ontap={sum} />
		<view class="class" ontap={tick} />
		<text>rounds {rounds}</text>
	`,
};

describe.each(["production", "development"] as const)("A %s build", (mode) => {
	const app = new TestApp(FILES);

	beforeAll(async () => {
		await app.build(mode, { INLINE_HELPERS: "on" });
	});

	afterAll(() => app.remove());

	it("keeps what private fields do, in a class of the app's and one with runes", () => {
		const page = app.openPage();
		expect(page.firstFrame).toContain("2,2,own,true,false");
		expect(page.reported).toEqual([]);
	});

	it.each([
		["a block", "block", 2],
		["an object with runes", "rune-class", 1],
		["an object", "class", 1],
	] as const)("lets go of %s", async (_what, name, taps) => {
		const page = app.openPage();
		const repeat = async (until: number): Promise<number> => {
			for (let tap = 0; tap < ROUNDS * taps; tap++) {
				page.send(name, "tap", {});
				// Svelte updates the page before the next tap.
				await wait(0);
			}
			await expect.poll(() => page.engine.markup()).toContain(`rounds ${until}<`);
			return heldAfterCollection(page);
		};

		const held = await repeat(ROUNDS);
		expect((await repeat(2 * ROUNDS)) - held).toBeLessThan(ROUNDS);
		expect(page.reported).toEqual([]);
	});
});

async function heldAfterCollection(page: BundlePage): Promise<number> {
	for (let times = 0; times < 3; times++) {
		collectGarbage();
		// The engine tells of what it freed in a later task.
		await wait(10);
	}
	return page.heldValues;
}
