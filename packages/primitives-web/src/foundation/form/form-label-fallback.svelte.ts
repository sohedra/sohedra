import type { ControlLabels } from "@sohedra/primitives-core/foundation/form";
import type { Attachment } from "svelte/attachments";

import { isElement } from "../kernel/index.js";

type LabelSource = HTMLElement & { labels?: NodeListOf<HTMLLabelElement> | null | undefined };

/**
 * Finds the native `<label>` of the attached element (wrapping, or by `for`), gives it an id if it
 * has none and reports it as the fallback `aria-labelledby`. While one is wanted, it re-checks
 * whenever a label or a label's `for` or `id` changes in the control's tree.
 */
export function attachLabelFallback(labels: ControlLabels): Attachment<LabelSource> {
	return (source) => {
		// The fallback label follows the label conditions and, while one is wanted, the labels in the
		// control's tree.
		$effect(() => {
			const labelId = labels.fallbackLabelId;
			if (labelId === undefined) {
				labels.setFallback(undefined);
				return;
			}
			const check = () => labels.setFallback(getAriaLabelledBy(source, labelId));
			check();
			return observeLabels(source.getRootNode(), check);
		});
	};
}

interface LabelWatcher {
	observer: MutationObserver;
	callbacks: Set<() => void>;
}

// One observer per tree (document or shadow root), shared by every control in it: the DOM it
// watches is global to the tree.
const watchers = new WeakMap<Node, LabelWatcher>();

/** Whether a mutation adds or removes a label, or changes a label's `for` or `id`. */
function affectsLabels(record: MutationRecord): boolean {
	if (record.type === "attributes") {
		return isElement(record.target) && isLabel(record.target);
	}
	return [...record.addedNodes, ...record.removedNodes].some(containsLabel);
}

function containsLabel(node: Node): boolean {
	return isElement(node) && (isLabel(node) || node.querySelector("label") !== null);
}

/** Whether `element` is an HTML `<label>`: only an HTML element's `tagName` is upper case. */
function isLabel(element: Element): element is HTMLLabelElement {
	return element.tagName === "LABEL";
}

/** Calls `callback` after a label is added or removed, or a label's `for` or `id` changes, in `root`. */
function observeLabels(root: Node, callback: () => void): () => void {
	let watcher = watchers.get(root);
	if (!watcher) {
		const callbacks = new Set<() => void>();
		const observer = new MutationObserver((records) => {
			// Most mutations can't change which label a control has: skip them without any work.
			if (!records.some(affectsLabels)) {
				return;
			}
			for (const run of Array.from(callbacks)) {
				run();
			}
		});
		observer.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["for", "id"],
		});
		watcher = { observer, callbacks };
		watchers.set(root, watcher);
	}
	const current = watcher;
	current.callbacks.add(callback);
	return () => {
		current.callbacks.delete(callback);
		if (current.callbacks.size === 0) {
			current.observer.disconnect();
			watchers.delete(root);
		}
	};
}

function getAriaLabelledBy(source: LabelSource, generatedLabelId: string) {
	const label = findAssociatedLabel(source);
	if (!label) {
		return undefined;
	}
	if (!label.id) {
		label.id = generatedLabelId;
	}
	return label.id || undefined;
}

function findAssociatedLabel(source: LabelSource) {
	// Fast path before the expensive `.labels` read.
	const parent = source.parentElement;
	if (parent && isLabel(parent)) {
		return parent;
	}
	const controlId = source.id;
	if (controlId) {
		const nextSibling = source.nextElementSibling;
		if (nextSibling && isLabel(nextSibling) && nextSibling.htmlFor === controlId) {
			return nextSibling;
		}
	}
	const label = source.labels?.[0];
	if (label && (label.contains(source) || label.htmlFor === controlId)) {
		return label;
	}
	// WebKit keeps a stale `labels` list after the control's id changes, so the label is looked up
	// by its `for`.
	// @workaround safari-stale-labels kind=browser-bug delete-when="WebKit updates a control's labels when its id changes"
	if (!controlId) {
		return undefined;
	}
	const root = source.getRootNode() as Document | ShadowRoot;
	return (
		root.querySelector?.<HTMLLabelElement>(`label[for="${CSS.escape(controlId)}"]`) ?? undefined
	);
}
