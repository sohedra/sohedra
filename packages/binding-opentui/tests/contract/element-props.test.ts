// Each element's props, as TypeScript reads them from OpenTUI's option types, against the list
// committed beside this test. A bump of @opentui/core that adds, removes or retypes a prop fails
// here, and the difference is what the bump asks of the binding: read it, then update the list
// with `pnpm test -u`.

import path from "node:path";

import {
	API,
	ModuleKind,
	ModuleResolutionKind,
	ScriptTarget,
	TypeFormatFlags,
} from "typescript/sync";
import { expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../..");

/** Every element's props, one `tag.name: type` line each, sorted. */
function elementProps(): string {
	const file = path.join(root, "types/elements.d.ts");
	const api = new API({ cwd: root });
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
		const snapshot = api.createSnapshot({
			createPrograms: [{ rootFiles: [file], compilerOptions }],
		});
		const { checker, program } = snapshot.getProjects()[0]!;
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
					TypeFormatFlags.NoTruncation,
				);
				lines.push(`${element.name}.${prop.name}: ${type}`);
			}
		}
		return `${lines.sort().join("\n")}\n`;
	} finally {
		api.close();
	}
}

it("each element takes the props it took when the list was last read", async () => {
	await expect(elementProps()).toMatchFileSnapshot("./element-props.txt");
}, 30_000);
