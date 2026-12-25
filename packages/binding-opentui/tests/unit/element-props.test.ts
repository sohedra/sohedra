import path from "node:path";

import { serverFS } from "typescript/fs";
import {
	API,
	ModuleKind,
	ModuleResolutionKind,
	type Project,
	ScriptTarget,
	TypeFormatFlags,
} from "typescript/sync";
import { describe, expect, it } from "vitest";

import { kindOf } from "../../src/elements/kinds.ts";
import { ELEMENTS } from "../../src/shared/index.ts";

const root = path.resolve(import.meta.dirname, "../..");
const declarations = path.join(root, "types/elements.d.ts");
const markup = path.join(root, "tests/unit/markup.ts");

/** Reads the declarations, and `source` as a file that uses them. */
function withTypes<T>(source: string, read: (project: Project) => T): T {
	const api = new API({
		cwd: root,
		fs: {
			directoryExists: serverFS.useOS,
			fileExists: (file) => file === markup || serverFS.useOS,
			getAccessibleEntries: serverFS.useOS,
			readFile: (file) => (file === markup ? source : serverFS.useOS),
			realpath: serverFS.useOS,
			stat: serverFS.useOS,
			writeFile: serverFS.error,
			removeFile: serverFS.error,
		},
	});
	try {
		const compilerOptions = {
			strict: true,
			skipLibCheck: true,
			noEmit: true,
			module: ModuleKind.ESNext,
			moduleResolution: ModuleResolutionKind.Bundler,
			target: ScriptTarget.ES2023,
			types: [],
		};
		const rootFiles = [declarations, markup];
		const snapshot = api.createSnapshot({ createPrograms: [{ rootFiles, compilerOptions }] });
		return read(snapshot.getProjects()[0]!);
	} finally {
		api.close();
	}
}

/** Each element's props, with the type of each as TypeScript prints it. */
function readProps(): Map<string, Map<string, string>> {
	return withTypes("", ({ checker, program }) => {
		const source = program.getSourceFile(declarations)!;
		const elements = checker
			.getExportsOfModule(checker.getSymbolAtLocation(source)!)
			.find((symbol) => symbol.name === "OpenTUIElements")!;
		const props = new Map<string, Map<string, string>>();
		for (const element of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(elements))) {
			const types = new Map<string, string>();
			for (const prop of checker.getPropertiesOfType(
				checker.getTypeOfSymbolAtLocation(element, source),
			)) {
				const type = checker.getTypeOfSymbolAtLocation(prop, source);
				const { NoTruncation } = TypeFormatFlags;
				types.set(prop.name, checker.typeToString(type, undefined, NoTruncation));
			}
			props.set(element.name, types);
		}
		return props;
	});
}

const props = readProps();

// A bump of @opentui/core that adds, removes or retypes a prop fails here, and the difference is
// what the bump asks of the binding: read it, then update the list with `pnpm test -u`.
it("each element takes the props it took when the list was last read", async () => {
	const lines = [...props].flatMap(([tag, types]) =>
		[...types].map(([name, type]) => `${tag}.${name}: ${type}`),
	);
	await expect(`${lines.sort().join("\n")}\n`).toMatchFileSnapshot("./element-props.txt");
});

describe("the types say what the renderer does", () => {
	it("they have the same elements", () => {
		expect([...props.keys()].sort()).toEqual(Object.keys(ELEMENTS).sort());
	});

	it.each(Object.entries(ELEMENTS))("<%s>", (tag, { events, answers }) => {
		const types = props.get(tag)!;
		const { own, late, text, inline } = kindOf(tag)!;
		const typedEvents = [...types.keys()].filter((name) => name.startsWith("on"));
		expect(typedEvents.sort()).toEqual([...events!, ...answers].sort());
		expect([...own].filter((name) => types.has(name))).toEqual([]);
		const untyped = [...late].filter((name) => !types.has(name));
		// An inline element's object has none of what is written late.
		expect(untyped).toEqual(inline ? [...late] : []);
		const takesNumber = [...types].filter(([name, type]) => text.has(name) && /number/.test(type));
		expect(takesNumber.map(([name]) => name).sort()).toEqual([...text].sort());
	});
});

it("an editor offers the options as OpenTUI names them, and not in lowercase", () => {
	const source = 'svelteOpenTUI.createElement("box", { "flexd": true });';
	const offered = withTypes(source, ({ languageService }) => {
		const completions = languageService.getCompletionsAtPosition(
			markup,
			source.indexOf("flexd") + 5,
		);
		return completions!.entries.map(({ name }) => name);
	});
	expect(offered).toContain("flexDirection");
	expect(offered).toContain("padding");
	expect(offered).not.toContain("flexdirection");
});
