// gridVerticalStep: Up and Down across the rows of a grid, keeping the column, over uneven rows,
// disabled cells, wrapping, rows it can't read, and a virtualized grid's unrendered rows.
import { describe, expect, it } from "vitest";

import { type GridStepInput, gridVerticalStep } from "../../../src/foundation/list/index.js";

/** A grid whose rows hold the given numbers of items; `disabled` lists disabled indexes. */
function grid(
	rowLengths: readonly number[],
	options: Partial<GridStepInput> = {},
	disabled: number[] = [],
) {
	const rows = rowLengths.flatMap((length, row) => Array.from({ length }, () => `row-${row}`));
	return (index: number): GridStepInput => ({
		index,
		count: rows.length,
		rowOf: (at) => rows[at],
		isDisabled: (at) => disabled.includes(at),
		minIndex: 0,
		maxIndex: rows.length - 1,
		loop: false,
		...options,
	});
}

describe("gridVerticalStep", () => {
	it("moves to the same column of the row below and above", () => {
		const at = grid([3, 3]);
		expect(gridVerticalStep("down", at(1))).toBe(4);
		expect(gridVerticalStep("up", at(4))).toBe(1);
	});

	it("keeps the column across uneven rows, clamped to a shorter row", () => {
		const at = grid([3, 2, 3]);
		expect(gridVerticalStep("down", at(2))).toBe(4);
		expect(gridVerticalStep("down", at(4))).toBe(6);
	});

	it("skips a disabled cell for the one before it in the row", () => {
		const at = grid([3, 3], {}, [5]);
		expect(gridVerticalStep("down", at(2))).toBe(4);
	});

	it("stops at the last row, and wraps to the first with loop", () => {
		expect(gridVerticalStep("down", grid([3, 2])(4))).toBe(undefined);
		expect(gridVerticalStep("down", grid([3, 2], { loop: true })(4))).toBe(1);
	});

	it("enters at the far end with no highlight", () => {
		expect(gridVerticalStep("down", grid([2, 2])(-1))).toBe(0);
		expect(gridVerticalStep("up", grid([2, 2])(-1))).toBe(3);
	});

	it("steps by its columns when no item sits in a row", () => {
		const facts = (index: number): GridStepInput => ({
			...grid([4])(index),
			rowOf: () => null,
			cols: 2,
		});
		expect(gridVerticalStep("down", facts(1))).toBe(3);
		expect(gridVerticalStep("up", facts(3))).toBe(1);
	});

	it("wraps up from the first row to the same column of the last with loop", () => {
		expect(gridVerticalStep("up", grid([3, 2], { loop: true })(1))).toBe(4);
		expect(gridVerticalStep("up", grid([3, 2])(1))).toBe(undefined);
	});

	it("wraps an even grid's columns at both ends with loop", () => {
		const at = grid([3, 3], { loop: true, cols: 3 });
		expect(gridVerticalStep("down", at(4))).toBe(1);
		expect(gridVerticalStep("up", at(1))).toBe(4);
		expect(gridVerticalStep("up", at(2))).toBe(5);
		expect(gridVerticalStep("down", grid([3, 3], { cols: 3 })(4))).toBe(undefined);
	});

	it("wraps up into a shorter last row by column, and stays where the column has no cell", () => {
		const facts = (index: number): GridStepInput => ({
			...grid([5], { loop: true })(index),
			rowOf: () => null,
			cols: 3,
		});
		// Rows of 3 from the first index: 0-2 and 3-4; column 2 has no cell in the last row.
		expect(gridVerticalStep("up", facts(0))).toBe(3);
		expect(gridVerticalStep("up", facts(1))).toBe(4);
		expect(gridVerticalStep("up", facts(2))).toBe(undefined);
	});

	describe("in a virtualized grid", () => {
		// Nine items in rows of three; only the middle row (3-5) is rendered.
		const facts = (index: number, loop = false, disabled: number[] = []): GridStepInput => ({
			index,
			count: 9,
			rowOf: (at) => (at >= 3 && at <= 5 ? "row-1" : undefined),
			isDisabled: (at) => disabled.includes(at),
			minIndex: 0,
			maxIndex: 8,
			loop,
		});

		it("steps over unrendered rows by the rendered row's width", () => {
			expect(gridVerticalStep("down", facts(4))).toBe(7);
			expect(gridVerticalStep("up", facts(4))).toBe(1);
		});

		it("takes the cell before a disabled one in the inferred row", () => {
			expect(gridVerticalStep("down", facts(4, false, [7]))).toBe(6);
		});

		it("stops past the last row, and wraps with loop", () => {
			expect(gridVerticalStep("down", facts(7))).toBe(undefined);
			expect(gridVerticalStep("down", facts(7, true))).toBe(1);
			expect(gridVerticalStep("up", facts(1, true))).toBe(7);
		});
	});
});
