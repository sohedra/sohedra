// Each element's props, as TypeScript reads them from OpenTUI's option types, against the list
// committed beside this test. A bump of @opentui/core that adds, removes or retypes a prop fails
// here, and the difference is what the bump asks of the binding: read it, then update the list
// with `pnpm test -u`.

import path from "node:path";

import ts from "typescript";
import { expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../..");

/** Every element's props, one `tag.name: type` line each, sorted. */
function elementProps(): string {
	const file = path.join(root, "types/elements.d.ts");
	const program = ts.createProgram([file], {
		strict: true,
		skipLibCheck: true,
		noEmit: true,
		module: ts.ModuleKind.ESNext,
		moduleResolution: ts.ModuleResolutionKind.Bundler,
		target: ts.ScriptTarget.ES2023,
		types: [],
	});
	const checker = program.getTypeChecker();
	const source = program.getSourceFile(file)!;
	const elements = checker
		.getExportsOfModule(checker.getSymbolAtLocation(source)!)
		.find((symbol) => symbol.name === "OpenTUIElements")!;
	const lines: string[] = [];
	for (const element of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(elements))) {
		const props = checker.getTypeOfSymbolAtLocation(element, source);
		for (const prop of checker.getPropertiesOfType(props)) {
			const type = checker.typeToString(
				checker.getTypeOfSymbolAtLocation(prop, source),
				undefined,
				ts.TypeFormatFlags.NoTruncation,
			);
			lines.push(`${element.name}.${prop.name}: ${type}`);
		}
	}
	return `${lines.sort().join("\n")}\n`;
}

it("each element takes the props it took when the list was last read", async () => {
	await expect(elementProps()).toMatchFileSnapshot("./element-props.txt");
}, 30_000);
