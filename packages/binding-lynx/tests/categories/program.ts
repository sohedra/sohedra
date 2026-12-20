import path from "node:path";

import ts from "typescript";

const packageDir = path.resolve(import.meta.dirname, "../..");
const sourceDir = path.join(packageDir, "src");

/** A check of one source file, named by its path under `src/`; returns a line per problem. */
export type Check = (program: ts.Program, file: ts.SourceFile, name: string) => string[];

const programs = ["mts", "bts", "build"].map((project) => load(`tsconfig.${project}.json`));

/** Runs `check` on every source file of both threads' and the build's projects; a file two load is reported once. */
export function found(check: Check): string[] {
	const problems = new Set<string>();
	for (const program of programs) {
		for (const file of program.getSourceFiles()) {
			if (!file.fileName.startsWith(sourceDir)) continue;
			const name = path.relative(sourceDir, file.fileName).split(path.sep).join("/");
			for (const problem of check(program, file, name)) {
				problems.add(problem);
			}
		}
	}
	return [...problems].sort();
}

export function visit(node: ts.Node, each: (node: ts.Node) => void): void {
	each(node);
	ts.forEachChild(node, (child) => visit(child, each));
}

export function hasModifier(node: ts.Node, kind: ts.ModifierSyntaxKind): boolean {
	if (!ts.canHaveModifiers(node)) return false;
	return ts.getModifiers(node)?.some((modifier) => modifier.kind === kind) === true;
}

export function isGlobalBlock(node: ts.ModuleDeclaration): boolean {
	return (node.flags & ts.NodeFlags.GlobalAugmentation) !== 0;
}

export function firstLine(node: ts.Node): string {
	return node.getText().split("\n")[0] ?? "";
}

function load(config: string): ts.Program {
	const parsed = ts.getParsedCommandLineOfConfigFile(
		path.join(packageDir, config),
		{},
		{
			...ts.sys,
			onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
				throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
			},
		},
	);
	if (parsed === undefined) throw new Error(`${config} could not be read`);
	return ts.createProgram(parsed.fileNames, parsed.options);
}
