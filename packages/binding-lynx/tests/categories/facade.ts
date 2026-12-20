import ts from "typescript";

import { firstLine, hasModifier, isGlobalBlock } from "./program.ts";

/** Statements in Lynx's façade that do more than declare types. */
export function runtimeStatements(file: ts.SourceFile, name: string): string[] {
	if (!name.startsWith("common/lynx/")) return [];
	return file.statements
		.filter((statement) => !declaresOnlyTypes(statement))
		.map((statement) => `${name}: ${firstLine(statement)}`);
}

function declaresOnlyTypes(statement: ts.Statement): boolean {
	if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) return true;
	if (ts.isModuleDeclaration(statement)) return isGlobalBlock(statement);
	if (ts.isVariableStatement(statement)) {
		return hasModifier(statement, ts.SyntaxKind.DeclareKeyword);
	}
	if (ts.isImportDeclaration(statement)) {
		return statement.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword;
	}
	if (ts.isExportDeclaration(statement)) {
		const exportsNothing =
			statement.exportClause !== undefined &&
			ts.isNamedExports(statement.exportClause) &&
			statement.exportClause.elements.length === 0;
		return statement.isTypeOnly || exportsNothing;
	}
	return false;
}
