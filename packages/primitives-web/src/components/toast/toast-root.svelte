<!--
  @component
  Groups all parts of an individual toast. Renders a `<div>` element.
-->
<script lang="ts">
	import { ToastRootStore } from "@sohedra/primitives-core/toast";
	import { flushSync, getAbortSignal, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { KeyboardEventHandler } from "svelte/elements";

	import {
		activeElement,
		attachmentProps,
		attachRef,
		contains,
		ownerDocument,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { waitForAnimations } from "../../foundation/presence/index.js";
	import { ToastRootCssVariables, toastRootStateMapping } from "./toast-attributes.js";
	import { ToastProviderContext, ToastRootContext } from "./toast-context.js";
	import { toastFocusSource } from "./toast-focus.js";
	import { useToastSwipe } from "./toast-swipe.svelte.js";
	import type { ToastRootProps } from "./toast-types.js";

	// 1. Props
	let {
		toast,
		swipeDirection = ["down", "right"],
		ref = $bindable(null),
		...rest
	}: ToastRootProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Root");
	// Boundary: the web's toast object narrows core's content and props.
	const root = new ToastRootStore<WebTypes>(() => ({ toast: toast as never, swipeDirection }), {
		provider,
	});
	ToastRootContext.set(root);

	// 3. Shared behaviours
	// Swipes the toast away in its directions (none while anchored).
	const swipe = useToastSwipe(root);

	// 4. Own wiring
	// The root element, and the ref object the toast carries.
	let element: HTMLElement | null = $state.raw(null);
	const toastRef = {
		get current() {
			return element;
		},
	};

	/**
	 * Measures the toast's natural height (its `height` set to `auto` for a moment) and gives it to
	 * the stack. `flush`: apply at once, so an observer's re-measure doesn't flicker.
	 */
	function recalculateHeight(flush = false) {
		if (!element) {
			return;
		}
		const previous = element.style.height;
		element.style.height = "auto";
		const height = element.offsetHeight;
		element.style.height = previous;
		root.measured(height, toastRef);
		if (flush) {
			// An observer's re-measure applies the height before the next frame paints.
			flushSync();
		}
	}
	root.setMeasure(recalculateHeight);

	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (event.key !== "Escape" || !element) {
			return;
		}
		root.escape(
			contains(element, activeElement(ownerDocument(element))),
			toastFocusSource(provider),
		);
	};

	/**
	 * A new lifecycle (mount, a re-added toast in the same root, another toast in a reused root)
	 * measures the toast; a reused root drops the last lifecycle's swipe first.
	 */
	const attachLifecycle: Attachment<HTMLElement> = () => {
		// Another toast, or the same one starting again, is a new lifecycle; the store decides.
		void [root.toast.id, root.toast.transitionStatus];
		untrack(() => {
			const step = root.lifecycle();
			if (step.reset) {
				swipe.reset();
			}
			if (step.measure) {
				recalculateHeight();
			}
		});
	};
	const attachments = attachmentProps(
		attachRef<HTMLElement>((next) => (element = next)),
		attachLifecycle,
	);

	// Once a closing toast's exit animations finish, it leaves the list.
	$effect(() => {
		const node = element;
		if (!node || root.toast.transitionStatus !== "ending") {
			return;
		}
		const signal = getAbortSignal();
		untrack(() => waitForAnimations(node, { signal }, root.animationsFinished));
	});

	const style = $derived(
		[
			`${ToastRootCssVariables.index}: ${root.stackIndex}`,
			`${ToastRootCssVariables.offsetY}: ${root.offsetY}px`,
			root.toast.height ? `${ToastRootCssVariables.height}: ${root.toast.height}px` : "",
		]
			.filter(Boolean)
			.join("; "),
	);
</script>

<Part
	tag="div"
	bind:ref
	state={root.state}
	attrs={toastRootStateMapping}
	role={root.highPriority ? "alertdialog" : "dialog"}
	tabindex={0}
	aria-modal="false"
	aria-labelledby={root.titleId.current}
	aria-describedby={root.descriptionId.current}
	aria-hidden={root.ariaHidden ? "true" : undefined}
	{onkeydown}
	inert={root.toast.limited || undefined}
	{style}
	{...attachments}
	{...swipe.props}
	user={rest}
/>
