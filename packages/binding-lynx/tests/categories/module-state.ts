import ts from "typescript";

const moduleStateFiles = new Set([
	// The app's modules define their main-thread functions before there is a page.
	"functions/functions.mts.ts",
	// They also make their refs then, each with an id of its own.
	"functions/functions.bts.ts",
	// And their gestures.
	"gestures/gestures.ts",
	// A page has one dev client, and Rspack's one loader of hot updates.
	"hmr/hmr.bts.ts",
	"hmr/hmr.mts.ts",
	// Lynx reaches a thread's page through module state: its current page.
	"page/page.bts.ts",
	"page/page.mts.ts",
]);

/** Module variables, and module constants whose value can change. */
export function moduleState(file: ts.SourceFile, name: string): string[] {
	if (moduleStateFiles.has(name)) return [];
	const problems: string[] = [];
	for (const statement of file.statements) {
		if (!ts.isVariableStatement(statement)) continue;
		const isConst = (statement.declarationList.flags & ts.NodeFlags.Const) !== 0;
		for (const declaration of statement.declarationList.declarations) {
			if (!isConst || holdsState(declaration.initializer)) {
				problems.push(`${name}: ${declaration.name.getText()}`);
			}
		}
	}
	return problems;
}

/** Whether a module constant's value can change: a new object, or a literal not marked `as const`. */
function holdsState(initializer: ts.Expression | undefined): boolean {
	if (initializer === undefined) return false;
	if (ts.isAsExpression(initializer) && initializer.type.getText() === "const") return false;
	if (ts.isAsExpression(initializer) || ts.isSatisfiesExpression(initializer)) {
		return holdsState(initializer.expression);
	}
	return (
		ts.isNewExpression(initializer) ||
		ts.isArrayLiteralExpression(initializer) ||
		ts.isObjectLiteralExpression(initializer)
	);
}
