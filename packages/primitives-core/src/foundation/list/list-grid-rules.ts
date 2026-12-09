// Up and Down in a list laid out as a grid: the highlight moves to the same column of the row
// above or below, skipping disabled items. Rows come from the platform's row of each item.

/** What a grid step reads: the items' rows, which are disabled, and the navigable range. */
export interface GridStepFacts {
	/** The highlighted index, `-1` for none. */
	readonly index: number;
	/** The number of items. */
	readonly count: number;
	/** The row of the item at an index (`null` for an item the list doesn't render). */
	rowOf(index: number): unknown;
	isDisabled(index: number): boolean;
	readonly minIndex: number;
	readonly maxIndex: number;
	/** Whether a step past the first or last row wraps to the other end. */
	readonly loop: boolean;
	/** The columns assumed when the rows can't be read. @default 2 */
	readonly cols?: number | undefined;
}

function nextEnabled(facts: GridStepFacts, start: number, amount: number, decrement: boolean) {
	let index = start;
	do {
		index += decrement ? -amount : amount;
	} while (index >= 0 && index < facts.count && facts.isDisabled(index));
	return index;
}

/** The rows of the rendered items, in order, and each item's row number. */
function readRows(facts: GridStepFacts) {
	const rows: number[][] = [];
	const rowIndex: number[] = [];
	let rendered = 0;
	let hasRows = false;
	let current: unknown = undefined;
	for (let index = 0; index < facts.count; index += 1) {
		const row = facts.rowOf(index);
		if (row === undefined) {
			continue;
		}
		rendered += 1;
		hasRows ||= row !== null;
		if (rows.length === 0 || row !== current) {
			current = row;
			rows.push([]);
		}
		rows[rows.length - 1]!.push(index);
		rowIndex[index] = rows.length - 1;
	}
	return { rows, rowIndex, rendered, hasRows };
}

// The first enabled item of `row` at `column` or before it.
function cellAt(facts: GridStepFacts, row: readonly number[], column: number): number | undefined {
	for (let at = Math.min(column, row.length - 1); at >= 0; at -= 1) {
		if (!facts.isDisabled(row[at]!)) {
			return row[at];
		}
	}
	return undefined;
}

/**
 * The index ArrowUp (`up`) or ArrowDown moves the highlight to in a grid, or `undefined` for no
 * move. With rows read from the items it keeps the column across uneven rows; otherwise it steps
 * by `cols`.
 */
export function gridVerticalStep(
	direction: "up" | "down",
	facts: GridStepFacts,
): number | undefined {
	const { index, loop, minIndex, maxIndex } = facts;
	const cols = facts.cols ?? 2;
	const { rows, rowIndex, rendered, hasRows } = readRows(facts);
	let domCols = 0;
	let uneven = false;
	if (hasRows) {
		for (const row of rows) {
			domCols = Math.max(domCols, row.length);
			uneven ||= row.length !== cols;
		}
	}
	const gaps = uneven && rendered < facts.count;
	const verticalCols = domCols || cols;
	const step = direction === "up" ? -1 : 1;

	const byRows = (): number | undefined => {
		const currentRow = index === -1 ? undefined : rowIndex[index];
		if (!uneven || currentRow === undefined) {
			return undefined;
		}
		const column = rows[currentRow]!.indexOf(index);
		for (let next = currentRow + step, tries = 0; tries < rows.length; tries += 1, next += step) {
			if (next < 0 || next >= rows.length) {
				if (!loop || gaps) {
					return undefined;
				}
				next = next < 0 ? rows.length - 1 : 0;
			}
			const cell = cellAt(facts, rows[next]!, column);
			if (cell !== undefined) {
				return cell;
			}
		}
		return undefined;
	};
	// Rows with gaps (a virtualized list): rows of `verticalCols` from the first index.
	const byInferredRows = (): number | undefined => {
		if (!gaps || index === -1) {
			return undefined;
		}
		const column = index % verticalCols;
		const lastRowStart = maxIndex - (maxIndex % verticalCols);
		const rowCount = Math.floor(maxIndex / verticalCols) + 1;
		let rowStart = index - column + step * verticalCols;
		for (let tries = 0; tries < rowCount; tries += 1, rowStart += step * verticalCols) {
			if (rowStart < 0 || rowStart > maxIndex) {
				if (!loop) {
					return undefined;
				}
				rowStart = rowStart < 0 ? lastRowStart : 0;
			}
			const rowEnd = Math.min(rowStart + verticalCols - 1, maxIndex);
			for (let at = Math.min(rowStart + column, rowEnd); at >= rowStart; at -= 1) {
				if (!facts.isDisabled(at)) {
					return at;
				}
			}
		}
		return undefined;
	};
	const candidate = byRows() ?? byInferredRows();
	if (candidate !== undefined) {
		return candidate;
	}
	if (index === -1) {
		return direction === "up" ? maxIndex : minIndex;
	}
	let next = nextEnabled(facts, index, verticalCols, direction === "up");
	if (loop) {
		if (direction === "up" && (index - verticalCols < minIndex || next < 0)) {
			const column = index % verticalCols;
			const lastColumn = maxIndex % verticalCols;
			const offset = maxIndex - (lastColumn - column);
			next =
				lastColumn === column ? maxIndex : lastColumn > column ? offset : offset - verticalCols;
		}
		if (direction === "down" && index + verticalCols > maxIndex) {
			next = nextEnabled(facts, (index % verticalCols) - verticalCols, verticalCols, false);
		}
	}
	return next < 0 || next >= facts.count || next === index ? undefined : next;
}
