import { placeOf } from "./edits.ts";

/** An error or a warning of Svelte's compiler, by what is read of it. */
interface SvelteDiagnostic {
	code: string;
	/** The sentence, then a line with the link to its docs. */
	message: string;
	/** Where it starts and ends in the text Svelte compiled. */
	position?: [number, number] | undefined;
}

/** A file as its author wrote it, and how to get back to it from the text Svelte compiled. */
export interface WrittenFile {
	filename: string;
	source: string;
	/** Null where the place is lost. */
	sourceOffset(offset: number): number | null;
}

const LINES_AROUND = 2;

/** The lines around `line`, with a caret under `column` (both 1-based). */
function codeFrame(source: string, line: number, column: number): string {
	const lines = source.split("\n");
	const first = Math.max(1, line - LINES_AROUND);
	const last = Math.min(lines.length, line + LINES_AROUND);
	const width = String(last).length;
	const frame: string[] = [];
	for (let number = first; number <= last; number++) {
		const text = lines[number - 1]!;
		frame.push(`${String(number).padStart(width)} | ${text}`.trimEnd());
		if (number === line) {
			// A tab stays a tab, so the caret stands under its column however wide tabs are shown.
			const indent = text.slice(0, column - 1).replace(/[^\t]/g, " ");
			frame.push(`${" ".repeat(width)} | ${indent}^`);
		}
	}
	return frame.join("\n");
}

/** What Svelte says, where it is in the file as written, and the lines around it. */
export function describe(diagnostic: SvelteDiagnostic, file: WrittenFile): string {
	const [sentence, ...link] = diagnostic.message.split("\n");
	const start = diagnostic.position?.[0];
	const offset = start === undefined ? null : file.sourceOffset(start);
	if (offset === null) return [sentence, `  at ${file.filename}`, ...link].join("\n");
	const { line, column } = placeOf(file.source, offset);
	const frame = codeFrame(file.source, line, column);
	return [sentence, `  at ${file.filename}:${line}:${column}`, frame, ...link].join("\n");
}

/** Gives a compile error of Svelte the message of `describe`; another error stays as it is. */
export function describeError(error: unknown, file: WrittenFile): unknown {
	if (!(error instanceof Error) || error.name !== "CompileError") return error;
	// Boundary: the class of Svelte's compile errors is not exported; its name tells.
	const compileError = error as Error & SvelteDiagnostic;
	const described = describedError("CompileError", describe(compileError, file));
	return Object.assign(described, { code: compileError.code });
}

/** An error of the step that takes the types out: Node.js's own, or Bun's. */
interface TypeScriptError {
	name: string;
	message: string;
	stack?: string;
	/** Bun's place. Node.js has only the line, at the top of `stack`: `:3`, then the code. */
	position?: { line: number; column: number } | null;
}

/** Gives an error in the TypeScript of a rune module its file, and the place the runtime knows. */
export function describeTypeScriptError(
	error: unknown,
	{ filename, source }: { filename: string; source: string },
): Error {
	// Boundary: neither runtime has a type for what this step throws.
	const { name, message, stack = "", position } = error as TypeScriptError;
	let place = filename;
	let frame = "";
	if (position) {
		place += `:${position.line}:${position.column}`;
		frame = codeFrame(source, position.line, position.column);
	} else {
		const [, line, lines = ""] = /^:(\d+)\n([^]*)/.exec(stack.split(`\n${name}`)[0]!) ?? [];
		if (line !== undefined) {
			place += `:${line}`;
			frame = lines.trimEnd();
		}
	}
	const parts = [message, `  at ${place}`, frame].filter((part) => part !== "");
	return describedError("SyntaxError", parts.join("\n"));
}

/** An error that shows `message`, which holds its place, and nothing of the build. */
function describedError(name: string, message: string): Error {
	return Object.assign(errorWithoutStack(message), { name, stack: `${name}: ${message}` });
}

/**
 * An error whose place is in its message, not where it was made: Bun would show the lines of this
 * file above it, whatever its `stack` is set to.
 *
 * @workaround compile-error-frame kind=tooling delete-when="Bun shows an error whose stack was replaced by that stack alone"
 */
function errorWithoutStack(message: string): Error {
	const { stackTraceLimit } = Error;
	Error.stackTraceLimit = 0;
	const error = new Error(message);
	Error.stackTraceLimit = stackTraceLimit;
	return error;
}
