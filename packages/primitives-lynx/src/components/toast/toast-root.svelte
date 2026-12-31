<!--
  @component
  Groups all parts of an individual toast. Renders a `<view>` element.
-->
<script lang="ts">
	import { ToastRootStore } from "@sohedra/primitives-core/toast";
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import { attachmentProps, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { useAnimations } from "../../foundation/presence/index.js";
	import { ToastRootCssVariables, toastRootStateMapping } from "./toast-attributes.js";
	import {
		ToastProviderContext,
		ToastRootContext,
		ToastRootMeasureContext,
	} from "./toast-context.js";
	import { useDesktopToast } from "./toast-desktop.svelte.js";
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
	// Boundary: the part's toast object narrows core's content and props.
	const root = new ToastRootStore<LynxTypes>(() => ({ toast: toast as never, swipeDirection }), {
		provider,
	});
	ToastRootContext.set(root);

	// 3. Shared behaviours
	const animations = useAnimations();
	// Swipes the toast away in its directions (none while anchored).
	const swipe = useToastSwipe(root);
	const desktop = useDesktopToast(root);

	// 4. Own wiring
	// The root element, and the ref object the toast carries.
	let element: LynxElement | null = $state.raw(null);
	const toastRef = {
		get current() {
			return element;
		},
	};

	// The toast's own height, which Lynx reports once it is laid out: its content's while it has a
	// Content part.
	let height: number | null = null;
	let hasContent = false;
	function measured(next: number) {
		height = next;
		root.measured(next, toastRef);
	}
	ToastRootMeasureContext.set({
		contentMeasured: measured,
		claimContent() {
			hasContent = true;
			return () => (hasContent = false);
		},
	});

	// Another toast in this root, or the same one starting again, is a new lifecycle: laid out already,
	// it is measured at once.
	$effect(() => {
		// Either may start one; the store tells.
		void [root.toast.id, root.toast.transitionStatus];
		untrack(() => {
			const { measure, reset } = root.lifecycle();
			if (reset) {
				swipe.reset();
			}
			if (measure && height !== null) {
				measured(height);
			}
		});
	});

	// Once a closing toast's exit animations finish, it leaves the list.
	$effect(() => {
		if (!element || root.toast.transitionStatus !== "ending") return;
		return animations.wait(element, root.animationsFinished);
	});

	const attachments = attachmentProps((node: LynxElement) => {
		element = node;
		return () => (element = null);
	});
	const style = $derived(
		[
			`${ToastRootCssVariables.index}: ${root.stackIndex}`,
			`${ToastRootCssVariables.offsetY}: ${root.offsetY}px`,
			root.toast.height ? `${ToastRootCssVariables.height}: ${root.toast.height}px` : "",
			swipe.style,
		]
			.filter(Boolean)
			.join("; "),
	);
	// One past the limit is out of reach, whatever the app draws of it.
	const after = $derived(
		root.toast.limited
			? {
					"event-through": true,
					"accessibility-elements-hidden": true,
					style: "pointer-events: none",
				}
			: { "event-through": false, style: "pointer-events: auto" },
	);
</script>

<Part
	bind:ref
	state={root.state}
	attrs={toastRootStateMapping}
	{style}
	{...animations.props}
	onlayoutchange={({ detail }) => {
		if (!hasContent) measured(detail.height);
	}}
	{...swipe.props}
	{...desktop}
	{...attachments}
	user={rest}
	{after}
/>
