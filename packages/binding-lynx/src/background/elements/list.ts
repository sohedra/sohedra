import { Op, writeOp } from "../../shared/messages/ops.ts";

/** A row on the background: a `<list-item>` in a `<list>`, by its Lynx element's id. */
export interface Row {
	readonly id: number;
	readonly listId: number;
	/** The row its list is in; `null` for a list outside every row. */
	readonly outer: Row | null;
}

/**
 * The part of each patch that is about one row. The main thread keeps a row's ops until Lynx asks
 * for the row, so nothing about what is in a row goes outside of them.
 */
export class RowOpsWriter {
	/** Each patch's ops by row, for as long as the page holds the patch. */
	private readonly byPatch = new WeakMap<unknown[], Map<Row, unknown[]>>();

	/** The ops of `patch` about `row`; all of it for no row. */
	opsFor(row: Row | null, patch: unknown[]): unknown[] {
		if (row === null) return patch;
		return this.byPatch.get(patch)?.get(row) ?? this.open(row, patch, false);
	}

	/**
	 * Has `write` write all of `row` as one op of its own. The main thread may leave that op
	 * unread, so what comes before and after it goes into others.
	 */
	writeWhole(row: Row, patch: unknown[], write: () => void): void {
		this.byPatch.delete(patch);
		this.open(row, patch, true);
		write();
		this.byPatch.delete(patch);
	}

	private open(row: Row, patch: unknown[], isWhole: boolean): unknown[] {
		const ops = this.opsFor(row.outer, patch);
		const rowOps: unknown[] = [];
		writeOp(ops, isWhole ? Op.WholeRow : Op.Row, row.id, rowOps);
		const byRow = this.byPatch.get(patch) ?? new Map<Row, unknown[]>();
		this.byPatch.set(patch, byRow);
		byRow.set(row, rowOps);
		return rowOps;
	}
}
