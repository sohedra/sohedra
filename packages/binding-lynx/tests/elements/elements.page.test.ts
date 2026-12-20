// The elements of a Svelte page on the engine: what each prop change leaves on the page, and which
// Lynx elements survive it.

import { afterEach, describe, expect, it } from "@rstest/core";

import { endPages, mountPage } from "../kit/kit-page.ts";
import Demo from "./fixtures/elements-demo.svelte";

afterEach(endPages);

describe("Elements", () => {
	describe("a first patch", () => {
		it("shows the page's elements with their attributes and text", () => {
			const page = mountPage(Demo, { cls: "card", show: true, label: "Hi", rows: ["a"] });

			expect(page.markup()).toBe(
				'<view class="card"><text class="label">Hi</text><text>a</text></view>',
			);
			expect(page.made()).toBe(5);
			expect(page.errors()).toEqual([]);
		});
	});

	describe("a prop change", () => {
		it("updates an attribute and a text in place", () => {
			const page = mountPage(Demo, { cls: "card", show: true, label: "Hi" });
			const made = page.made();

			page.update({ cls: "card wide", label: "Bye" });

			expect(page.markup()).toBe('<view class="card wide"><text class="label">Bye</text></view>');
			expect(page.made()).toBe(made);
		});

		it("removes an attribute set to nothing", () => {
			const page = mountPage(Demo, { cls: "card" });

			page.update({ cls: "" });

			expect(page.markup()).toBe("<view></view>");
		});

		it("shows a branch, and makes it again after it was taken off", () => {
			const page = mountPage(Demo, { label: "Hi" });
			const made = page.made();

			page.update({ show: true });
			expect(page.markup()).toBe('<view><text class="label">Hi</text></view>');
			page.update({ show: false });
			expect(page.markup()).toBe("<view></view>");
			page.update({ show: true });

			expect(page.markup()).toBe('<view><text class="label">Hi</text></view>');
			// A text and its raw text, each time the branch is shown.
			expect(page.made()).toBe(made + 4);
		});

		it("moves keyed rows without making them again", () => {
			const page = mountPage(Demo, { rows: ["a", "b", "c"] });
			const made = page.made();

			page.update({ rows: ["c", "a", "b"] });

			expect(page.markup()).toBe("<view><text>c</text><text>a</text><text>b</text></view>");
			expect(page.made()).toBe(made);
			expect(page.errors()).toEqual([]);
		});

		it("makes only the rows that are new", () => {
			const page = mountPage(Demo, { rows: ["a"] });
			const made = page.made();

			page.update({ rows: ["a", "b"] });

			expect(page.markup()).toBe("<view><text>a</text><text>b</text></view>");
			expect(page.made()).toBe(made + 2);
		});
	});

	describe("text outside a text element", () => {
		it("is left off the page and reported", () => {
			const page = mountPage(Demo, { loose: "Hello" });

			page.update({ loose: "World" });

			expect(page.markup()).toBe("<view></view>");
			expect(page.warnings).toEqual([
				'The text "Hello" in <view> doesn\'t show: put it in a <text>.',
				'The text "World" in <view> doesn\'t show: put it in a <text>.',
			]);
			expect(page.errors()).toEqual([]);
		});
	});

	describe("a reload", () => {
		it("shows the page again on a new tree", () => {
			const page = mountPage(Demo, { cls: "card", rows: ["a"] });

			page.reload();

			expect(page.markup()).toBe('<view class="card"><text>a</text></view>');
			expect(page.errors()).toEqual([]);
		});
	});
});
