import { mount, unmount } from "svelte";

import { attributeText } from "../../src/elements/attribute-values.ts";
import { ElementNode } from "../../src/elements/element-node.bts.ts";
import { ElementTreeBackground } from "../../src/elements/element-tree.bts.ts";
import renderer from "../../src/elements/renderer.bts.ts";
import type { TreeNode } from "../../src/elements/tree-node.bts.ts";
import { WaitingCalls } from "../../src/page/waiting-calls.ts";
import { compiled } from "./kit-compile.ts";
import type { CompileOptions, SourceFiles } from "./kit-compile.ts";

/** A page's client copy mounted on a background tree, as the page's first mount does. */
export interface BackgroundMount {
	readonly root: TreeNode;
	readonly tree: ElementTreeBackground;
	/** The element ops the mount wrote, as the page would send them. */
	readonly ops: unknown[];
	/** The attribute values the tree left out. */
	readonly leftOut: Error[];
	/** The calls made of the main thread. */
	readonly calls: WaitingCalls;
	unmount(): void;
}

export interface MountOptions extends CompileOptions {
	/** Mounts behind a first frame, whose elements the test hands over. */
	readonly waits?: boolean;
	readonly props?: Record<string, unknown>;
	/** Gathers the attribute values that can't cross, where a mount otherwise throws. */
	readonly leavesOut?: boolean;
}

const mounted: BackgroundMount[] = [];

export function mountOnBackground(files: SourceFiles, options: MountOptions = {}): BackgroundMount {
	const ops: unknown[] = [];
	const calls = new WaitingCalls();
	const leftOut: Error[] = [];
	const tree = new ElementTreeBackground({
		ops: () => ops,
		call: () => calls.make(),
		hold: () => {},
		letGo: () => {},
		warn: () => {},
		report: (error) => {
			if (options.leavesOut !== true) throw error;
			leftOut.push(error);
		},
	});
	if (options.waits === true) {
		tree.waitForFirstFrame();
	}
	const App = compiled(files, "client", options);
	const app = mount(App, { target: tree.root, renderer, props: options.props ?? {} });
	const page = {
		root: tree.root,
		tree,
		ops,
		leftOut,
		calls,
		unmount: () => {
			void unmount(app);
		},
	};
	mounted.push(page);
	return page;
}

/** Unmounts every page `mountOnBackground` mounted. */
export function unmountAll(): void {
	for (let page = mounted.pop(); page !== undefined; page = mounted.pop()) {
		page.unmount();
	}
}

/**
 * The tree as markup with each node's id: `<view#2 class="a"><text#3>"t"#4</text></view>`. Only
 * nodes with a Lynx element show, attributes in the order set.
 */
export function treeText(root: TreeNode): string {
	let text = "";
	for (let child = root.firstChild; child !== null; child = child.nextSibling) {
		if (child instanceof ElementNode) {
			const attributes = [...child.attributes].map(
				([name, value]) => ` ${name}=${JSON.stringify(attributeText(value))}`,
			);
			text += `<${child.tag}#${child.elementId}${attributes.join("")}>${treeText(child)}</${child.tag}>`;
		} else if (child.kind === "text" && child.elementId !== 0) {
			text += `${JSON.stringify(child.text)}#${child.elementId}`;
		} else {
			text += treeText(child);
		}
	}
	return text;
}
