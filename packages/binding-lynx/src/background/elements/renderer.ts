import { untrack } from "svelte";
import { createRenderer } from "svelte/renderer";
import type { Renderer } from "svelte/renderer";

import { attributeText, isForMainThread } from "../../shared/elements/attributes.ts";
import { lynxEvent } from "../../shared/elements/events.ts";
import { lynxTag } from "../../shared/elements/tags.ts";
import { setForMainThread } from "../functions/main-thread-function.ts";
import { attributeValue, isSame } from "./attributes.ts";
import type { AttributeValue } from "./attributes.ts";
import { ElementNode } from "./element-node.ts";
import type { Handler } from "./element-node.ts";
import { TreeNode } from "./tree-node.ts";

/** Svelte's node types on Lynx: each is a tree node. */
export interface LynxNodes {
	readonly fragment: TreeNode;
	readonly element: ElementNode;
	readonly text: TreeNode;
	readonly comment: TreeNode;
}

export interface ListenerOptions {
	readonly capture?: boolean;
}

/**
 * The renderer every compiled component imports. It holds nothing: a node reaches its page through
 * the element tree it is in, or its parent's.
 */
const renderer: Renderer<LynxNodes> = createRenderer<LynxNodes>({
	createFragment: () => new TreeNode("fragment", "", ""),
	createElement: (name) => new ElementNode(lynxTag(name)),
	createText: (data) => new TreeNode("text", "", data),
	createComment: (data) => new TreeNode("comment", "", data),
	getNodeType: (node) => node.kind,
	getText: (node) => node.text,
	getAttribute: (element, name) => attributeText(element.attributes.get(name)),
	setAttribute(element, name, set: unknown) {
		if (isForMainThread(name)) {
			setForMainThread(element, name, set, (value) => writeAttribute(element, name, value));
			return;
		}
		// Untracked: Svelte sets an object again only when it is a new one, so an effect that read what is
		// in it would run again for nothing.
		writeAttribute(
			element,
			name,
			untrack(() => attributeValue(set)),
		);
	},
	removeAttribute(element, name) {
		element.stopFollowing(name);
		if (!element.deleteAttribute(name)) return;
		(element.tree ?? element.parent?.tree)?.attributeChanged(element, name, null);
	},
	hasAttribute: (element, name) => element.attributes.has(name),
	setText(node, text) {
		node.text = text;
		(node.tree ?? node.parent?.tree)?.textChanged(node);
	},
	getFirstChild: (node) => node.firstChild,
	getLastChild: (node) => node.lastChild,
	getNextSibling: (node) => node.nextSibling,
	getParent: (node) => node.parent,
	/** Inserting a fragment moves its children, as in the DOM. */
	insert(parent, node, anchor) {
		if (node.kind === "fragment") {
			while (node.firstChild !== null) {
				renderer.insert(parent, node.firstChild, anchor);
			}
			return;
		}
		const from = node.parent;
		node.insertInto(parent, anchor);
		(node.tree ?? parent.tree)?.placed(node, from);
	},
	remove(node) {
		const from = node.parent;
		node.detach();
		node.tree?.removed(node, from);
		// Svelte is done with what it removes: it moves a node by inserting it elsewhere.
		stopFollowingIn(node);
	},
	addEventListener(element, type, handler: Handler, options?: ListenerOptions) {
		const other = otherTarget(element);
		if (other !== null) {
			other.addEventListener(type, handler, options);
			return;
		}
		const event = lynxEvent(type, options?.capture === true);
		if (element.addHandler(event, handler)) {
			element.tree?.listens(element, event);
		}
	},
	removeEventListener(element, type, handler: Handler, options?: ListenerOptions) {
		const other = otherTarget(element);
		if (other !== null) {
			other.removeEventListener(type, handler, options);
			return;
		}
		const event = lynxEvent(type, options?.capture === true);
		if (element.removeHandler(event, handler)) {
			element.tree?.unlisten(element, event);
		}
	},
});

/** What has listeners of its own, as `host` and `page`. */
interface OtherTarget {
	addEventListener(type: string, handler: Handler, options?: ListenerOptions): void;
	removeEventListener(type: string, handler: Handler, options?: ListenerOptions): void;
}

/** `target` when it is no element: Svelte's `on` gives the renderer whatever the app listens to. */
function otherTarget(target: unknown): OtherTarget | null {
	// Boundary: `on` takes only what can be listened to.
	return target instanceof ElementNode ? null : (target as OtherTarget);
}

function writeAttribute(element: ElementNode, name: string, value: AttributeValue): void {
	// Svelte sets a class or style again when a value beside it in the same template changes.
	if (isSame(element.attributes.get(name), value)) return;
	element.setAttribute(name, value);
	(element.tree ?? element.parent?.tree)?.attributeChanged(element, name, value);
}

/** Stops following the main-thread functions of `node` and of every element under it. */
function stopFollowingIn(node: TreeNode): void {
	if (node instanceof ElementNode) {
		node.stopFollowingAll();
	}
	for (let child = node.firstChild; child !== null; child = child.nextSibling) {
		stopFollowingIn(child);
	}
}

export default renderer;
