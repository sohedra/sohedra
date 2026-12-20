import ts from "typescript";

import { isGlobalBlock, visit } from "./program.ts";

const startFiles = new Set([
	"hmr/hmr.bts.ts",
	"hmr/hmr.mts.ts",
	"mount-page.bts.ts",
	"mount-page.mts.ts",
	"start-up.bts.ts",
	"start-up.mts.ts",
]);

/** Reads of a global the environment files declare, outside the start files and Lynx's façade. */
export function lynxGlobalReads(program: ts.Program, file: ts.SourceFile, name: string): string[] {
	if (startFiles.has(name) || name.startsWith("common/lynx/")) return [];
	const checker = program.getTypeChecker();
	const problems: string[] = [];
	visit(file, (node) => {
		if (!ts.isIdentifier(node)) return;
		const declarations = checker.getSymbolAtLocation(node)?.declarations ?? [];
		if (declarations.some(isLynxGlobal)) {
			problems.push(`${name}: ${node.text}`);
		}
	});
	return problems;
}

function isLynxGlobal(declaration: ts.Declaration): boolean {
	if (!/\/common\/lynx\/(.+\/)?environment[^/]*\.ts$/.test(declaration.getSourceFile().fileName)) {
		return false;
	}
	for (let node: ts.Node | undefined = declaration; node !== undefined; node = node.parent) {
		if (ts.isModuleDeclaration(node) && isGlobalBlock(node)) return true;
	}
	return false;
}
