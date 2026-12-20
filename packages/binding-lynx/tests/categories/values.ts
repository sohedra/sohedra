import ts from "typescript";

import { firstLine, hasModifier, visit } from "./program.ts";

/** A value is a shape of data fields only; one with a method or a function field is not. */
export function writableValueFields(file: ts.SourceFile, name: string): string[] {
	const problems: string[] = [];
	visit(file, (node) => {
		const shape = shapeOf(node);
		if (shape === undefined) return;
		const members = shape.members;
		if (members.length === 0 || !members.every(isDataField)) return;
		for (const member of members) {
			if (!hasModifier(member, ts.SyntaxKind.ReadonlyKeyword)) {
				problems.push(`${name}: ${shape.name}.${firstLine(member)}`);
			}
		}
	});
	return problems;
}

function shapeOf(
	node: ts.Node,
): { readonly name: string; readonly members: readonly ts.TypeElement[] } | undefined {
	if (ts.isInterfaceDeclaration(node)) return { name: node.name.text, members: node.members };
	if (ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type)) {
		return { name: node.name.text, members: node.type.members };
	}
	return undefined;
}

function isDataField(member: ts.TypeElement): boolean {
	if (ts.isIndexSignatureDeclaration(member)) return true;
	return ts.isPropertySignature(member) && !isFunctionType(member.type);
}

function isFunctionType(type: ts.TypeNode | undefined): boolean {
	if (type === undefined) return false;
	if (ts.isParenthesizedTypeNode(type)) return isFunctionType(type.type);
	if (ts.isUnionTypeNode(type)) return type.types.some(isFunctionType);
	return ts.isFunctionTypeNode(type);
}
