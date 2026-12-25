// Edits to a component's text, with the map back to the text as written, so that Svelte's errors
// and stack traces point at what the author wrote. Trimmed from the first Lynx binding's
// `build/source-map/`; the two move to one shared package once both bindings run.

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

/** [generatedColumn, sourceIndex, line, column] (0-based) */
type Segment = [number, number, number, number];

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The `mappings` of `lines`, each segment relative to the one before, as the format asks. */
function encode(lines: Segment[][]): string {
	const state: Segment = [0, 0, 0, 0];
	const vlq = (number: number): string => {
		let value = number < 0 ? (-number << 1) | 1 : number << 1;
		let text = "";
		do {
			let digit = value & 31;
			value >>>= 5;
			if (value > 0) digit |= 32;
			text += CHARS[digit];
		} while (value > 0);
		return text;
	};
	return lines
		.map((segments) => {
			state[0] = 0;
			return segments
				.map((segment) => {
					const text = segment.map((field, index) => vlq(field - state[index]!)).join("");
					segment.forEach((field, index) => (state[index] = field));
					return text;
				})
				.join(",");
		})
		.join(";");
}

/** 0-based line and column of `offset` in `text`. */
function position(text: string, offset: number): [line: number, column: number] {
	const before = text.slice(0, offset);
	const line = before.split("\n").length - 1;
	return [line, offset - (before.lastIndexOf("\n") + 1)];
}

/** What `applyEdits` makes of a source. */
export interface Edited {
	code: string;
	/** The map from `code` to the source, which it calls `filename`. */
	map: SourceMap;
}

/**
 * `source` with `edits` applied, in source order. The edits must not overlap. Copied text maps to
 * where it was; written text maps to where its edit starts.
 */
export function applyEdits(source: string, edits: Edit[], filename: string): Edited {
	const lines: Segment[][] = [[]];
	let column = 0;
	let code = "";
	const append = (text: string, from: number, copied: boolean): void => {
		const [line, start] = position(source, from);
		text.split("\n").forEach((part, index) => {
			if (index > 0) {
				lines.push([]);
				column = 0;
			}
			if (part.length > 0)
				lines
					.at(-1)!
					.push([column, 0, copied ? line + index : line, index === 0 || !copied ? start : 0]);
			column += part.length;
		});
		code += text;
	};
	let cursor = 0;
	for (const edit of [...edits].sort((a, b) => a.start - b.start)) {
		append(source.slice(cursor, edit.start), cursor, true);
		append(edit.text, edit.start, false);
		cursor = edit.end;
	}
	append(source.slice(cursor), cursor, true);
	return {
		code,
		map: {
			version: 3,
			file: filename,
			sources: [filename],
			sourcesContent: [source],
			names: [],
			mappings: encode(lines),
		},
	};
}
