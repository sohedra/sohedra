/** Replace `start`..`end` (equal for an insertion) with `text`. */
export interface Edit {
	start: number;
	end: number;
	text: string;
}

/** A version 3 source map. */
export interface SourceMap {
	version: number;
	file: string;
	sources: string[];
	sourcesContent: string[];
	names: string[];
	mappings: string;
}

/** What `applyEdits` makes of a source. */
export interface Edited {
	code: string;
	/** The map from `code` to the source, which it calls `filename`. */
	map: SourceMap;
	/** Where the character at `offset` of `code` comes from in the source. */
	sourceOffset(offset: number): number;
}

/** The line and the column of `offset` in `text`, both 1-based, as editors count. */
export function placeOf(text: string, offset: number): { line: number; column: number } {
	const before = text.slice(0, offset);
	return { line: before.split("\n").length, column: offset - before.lastIndexOf("\n") };
}

/**
 * `source` with `edits` applied. The edits must not overlap. Copied text maps to where it was;
 * written text maps to where its edit starts.
 */
export function applyEdits(source: string, edits: Edit[], filename: string): Edited {
	const pieces = piecesOf(source, edits);
	const code = pieces.map(({ text }) => text).join("");
	return {
		code,
		sourceOffset(offset) {
			const piece = pieces.findLast(({ start }) => start <= offset)!;
			return piece.isCopied ? piece.from + offset - piece.start : piece.from;
		},
		map: {
			version: 3,
			file: filename,
			sources: [filename],
			sourcesContent: [source],
			names: [],
			mappings: encodeMappings(segmentsOf(pieces, code, source)),
		},
	};
}

/** A part of the edited code: a copy of the source from `from`, or text written for it. */
interface Piece {
	text: string;
	/** Where it starts in the edited code. */
	start: number;
	from: number;
	isCopied: boolean;
}

/** The parts of the edited code, in order. */
function piecesOf(source: string, edits: Edit[]): Piece[] {
	const pieces: Piece[] = [];
	let start = 0;
	const add = (piece: Omit<Piece, "start">): void => {
		pieces.push({ ...piece, start });
		start += piece.text.length;
	};
	let copied = 0;
	for (const edit of edits.toSorted((a, b) => a.start - b.start)) {
		add({ text: source.slice(copied, edit.start), from: copied, isCopied: true });
		add({ text: edit.text, from: edit.start, isCopied: false });
		copied = edit.end;
	}
	add({ text: source.slice(copied), from: copied, isCopied: true });
	return pieces;
}

/** A place in the edited code and the one it comes from, all counted from 0. */
interface Segment {
	line: number;
	column: number;
	sourceLine: number;
	sourceColumn: number;
}

/** What gets a segment: Svelte's map keeps a place only where this one has it. */
const TOKENS = /\w+|[^\w\s]/g;

function segmentsOf(pieces: Piece[], code: string, source: string): Segment[] {
	const codePlace = placesInOrder(code);
	const sourcePlace = placesInOrder(source);
	const segments: Segment[] = [];
	const add = (offset: number, sourceOffset: number): void => {
		const { line, column } = codePlace(offset);
		const from = sourcePlace(sourceOffset);
		segments.push({ line, column, sourceLine: from.line, sourceColumn: from.column });
	};
	for (const { text, start, from, isCopied } of pieces) {
		if (isCopied) {
			for (const { index } of text.matchAll(TOKENS)) {
				add(start + index, from + index);
			}
		} else if (text !== "") {
			add(start, from);
		}
	}
	return segments;
}

/** Finds places in `text`, counted from 0, of offsets that never go back: it reads the text once. */
function placesInOrder(text: string): (offset: number) => { line: number; column: number } {
	let line = 0;
	let lineStart = 0;
	let lineEnd = text.indexOf("\n");
	return (offset) => {
		while (lineEnd !== -1 && lineEnd < offset) {
			line++;
			lineStart = lineEnd + 1;
			lineEnd = text.indexOf("\n", lineStart);
		}
		return { line, column: offset - lineStart };
	};
}

/**
 * The `mappings` of a source map with one source: a `;` ends a line, a `,` a segment. Each number is
 * the difference to the segment before; only the column in the edited code starts at 0 in each line.
 */
function encodeMappings(segments: Segment[]): string {
	let mappings = "";
	let previous: Segment = { line: 0, column: 0, sourceLine: 0, sourceColumn: 0 };
	for (const segment of segments) {
		const isInSameLine = segment.line === previous.line;
		if (!isInSameLine) {
			mappings += ";".repeat(segment.line - previous.line);
		} else if (mappings !== "") {
			mappings += ",";
		}
		mappings += encodeNumber(segment.column - (isInSameLine ? previous.column : 0));
		mappings += encodeNumber(0); // The source, of which there is one.
		mappings += encodeNumber(segment.sourceLine - previous.sourceLine);
		mappings += encodeNumber(segment.sourceColumn - previous.sourceColumn);
		previous = segment;
	}
	return mappings;
}

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Marks a digit that another one follows. */
const MORE = 32;

/** A number as source maps have it: its sign in the lowest bit, then 5 bits a digit, lowest first. */
function encodeNumber(number: number): string {
	let rest = Math.abs(number) * 2 + (number < 0 ? 1 : 0);
	let text = "";
	while (rest >= MORE) {
		text += DIGITS[(rest % MORE) + MORE];
		rest = Math.floor(rest / MORE);
	}
	return text + DIGITS[rest];
}
