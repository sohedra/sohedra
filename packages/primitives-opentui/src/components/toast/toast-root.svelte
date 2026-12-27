<!--
  @component
  Groups all parts of an individual toast. Renders a focusable `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent } from "@opentui/core";
	import { ToastRootStore } from "@sohedra/primitives-core/toast";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import {
		attachmentProps,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { ToastProviderContext, ToastRootContext } from "./toast-context.js";
	import type { ToastRootProps } from "./toast-types.js";

	// 1. Props
	let { toast, ref = $bindable(null), ...rest }: ToastRootProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Root");
	// Boundary: the part's toast object narrows core's content and props.
	const root = new ToastRootStore<OpenTUITypes>(
		() => ({ toast: toast as never, swipeDirection: [] }),
		{ provider },
	);
	ToastRootContext.set(root);

	// 4. Own wiring
	const renderer = useRenderer();
	const { scheduler, focus } = usePlatform();
	// The root element, and the ref object the toast carries.
	let element: OpenTUIElement | null = $state.raw(null);
	const toastRef = {
		get current() {
			return element;
		},
	};

	// Another toast in this root, or the same one starting again, is a new lifecycle. The toasts lie in
	// a column, so nothing asks for their height.
	$effect(() => {
		// Either may start one; the store tells.
		void [root.toast.id, root.toast.transitionStatus];
		untrack(() => {
			if (root.lifecycle().measure) root.measured(0, toastRef);
		});
	});

	// A closing toast leaves the list a frame later: a terminal has no exit animations.
	$effect(() => {
		if (root.toast.transitionStatus !== "ending") return;
		return scheduler.frame(root.animationsFinished);
	});

	// Escape closes the toast that has focus, or that holds what has it: OpenTUI gives a key to that
	// alone, and to the app's listeners.
	$effect(() => {
		if (!focus.record.within(element)) return;
		const onKey = (event: KeyEvent) => {
			if (event.name !== "escape" || event.defaultPrevented) return;
			event.preventDefault();
			root.escape(true);
		};
		renderer.keyInput.on("keypress", onKey);
		return () => void renderer.keyInput.off("keypress", onKey);
	});

	const attachments = attachmentProps((node) => {
		element = node;
		return () => (element = null);
	});
</script>

<!-- One past the limit is hidden: a terminal has no styles to animate it out with. -->
<Part
	bind:ref
	state={root.state}
	focusable
	{...attachments}
	user={rest}
	hidden={root.toast.limited}
/>
