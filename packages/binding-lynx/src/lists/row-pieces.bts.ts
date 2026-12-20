/** A row on the background: a `<list-item>` in a `<list>`, by its Lynx element's id. */
export interface Row {
	readonly id: number;
	readonly listId: number;
	/** The row its list is in; `null` for a list outside every row. */
	readonly outer: Row | null;
}

/** Adds the op that holds `piece` to `ops`; a whole piece has all that is in the row. */
export type OpenPiece = (ops: unknown[], row: Row, piece: unknown[], isWhole: boolean) => void;

/**
 * The part of each patch that is about one row. The main thread keeps a row's pieces until Lynx asks
 * for the row, so nothing about what is in a row goes outside of them.
 */
export class RowPieces {
	private readonly openIn: OpenPiece;
	/** Each patch's pieces, for as long as the page holds the patch. */
	private readonly byPatch = new WeakMap<unknown[], Map<Row, unknown[]>>();

	constructor(openIn: OpenPiece) {
		this.openIn = openIn;
	}

	/** The ops of `patch` about `row`; all of it for no row. */
	opsFor(row: Row | null, patch: unknown[]): unknown[] {
		if (row === null) return patch;
		return this.byPatch.get(patch)?.get(row) ?? this.open(row, patch, false);
	}

	/**
	 * Has `write` write all of `row` as one piece of its own. The main thread may leave that piece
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
		const piece: unknown[] = [];
		this.openIn(ops, row, piece, isWhole);
		const pieces = this.byPatch.get(patch) ?? new Map<Row, unknown[]>();
		this.byPatch.set(patch, pieces);
		pieces.set(row, piece);
		return piece;
	}
}
