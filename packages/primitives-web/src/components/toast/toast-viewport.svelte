<!--
  @component
  A container viewport for toasts. Renders a `<div>` element.
-->
<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { ToastViewportInteraction } from "@sohedra/primitives-core/toast";
	import type {
		FocusEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
		PointerEventHandler,
	} from "svelte/elements";
	import { on } from "svelte/events";

	import { focusGuardProps } from "../../foundation/focus/index.js";
	import {
		activeElement,
		attachmentProps,
		attachRef,
		contains,
		getTarget,
		ownerDocument,
		ownerWindow,
		Part,
		visuallyHidden,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { ToastViewportCssVariables } from "./toast-attributes.js";
	import { ToastProviderContext } from "./toast-context.js";
	import { isFocusVisible } from "./toast-focus.js";
	import ToastText from "./toast-text.svelte";
	import type { ToastViewportProps, ToastViewportState } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: ToastViewportProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Viewport");
	const viewportStore = new ToastViewportInteraction<WebTypes>({ provider });

	// 4. Own wiring
	const viewport = () => provider.viewport as HTMLElement | null;
	const highPriorityToasts = $derived(provider.toasts.filter((toast) => toast.priority === "high"));
	const hasEndingToasts = $derived(
		provider.toasts.some((toast) => toast.transitionStatus === "ending"),
	);
	const showFocusGuards = $derived(!provider.isEmpty && provider.prevFocusElement !== null);

	/** The props of the focus guards around and inside the viewport. */
	const guard = focusGuardProps((event) =>
		viewportStore.focusGuardEntered(event.relatedTarget === viewport()),
	);

	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (event.key === "Tab" && event.shiftKey && getTarget(event) === viewport()) {
			event.preventDefault();
			viewportStore.backwardTabFromViewport();
		}
	};

	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		if (event.pointerType === "touch") {
			viewportStore.touchStarted();
		}
	};

	const onPointerEnd: PointerEventHandler<HTMLElement> = (event) => {
		if (event.pointerType === "touch") {
			viewportStore.touchEnded();
		}
	};

	const onFocus = () =>
		viewportStore.focusEntered(isFocusVisible(activeElement(ownerDocument(viewport()))));

	const onclick: MouseEventHandler<HTMLElement> = onFocus;

	const onfocusout: FocusEventHandler<HTMLElement> = (event) => {
		viewportStore.focusLeft(contains(viewport(), event.relatedTarget as Element | null));
	};

	const attachments = attachmentProps(attachRef<HTMLElement>(provider.setViewport));

	// F6, the window's focus and touches outside, while toasts exist.
	$effect(() => {
		const element = viewport();
		if (!element || provider.isEmpty) {
			return;
		}
		const win = ownerWindow(element);
		const doc = ownerDocument(element);

		function onGlobalKeyDown(event: KeyboardEvent) {
			if (event.key === "F6" && getTarget(event) !== element) {
				event.preventDefault();
				viewportStore.focusShortcut(activeElement(doc));
			}
		}

		function onWindowBlur(event: FocusEvent) {
			if (getTarget(event) === win) {
				viewportStore.windowBlurred();
			}
		}

		function onWindowFocus(event: FocusEvent) {
			if (event.relatedTarget) {
				return;
			}
			const target = getTarget(event);
			viewportStore.windowFocused(
				target !== win &&
					contains(element, target as Element | null) &&
					isFocusVisible(activeElement(doc)),
			);
		}

		function onDocumentPointerDown(event: PointerEvent) {
			if (event.pointerType === "touch" && !contains(element, getTarget(event) as Element | null)) {
				provider.touchedOutside();
			}
		}

		const offs = [
			on(win, "keydown", onGlobalKeyDown),
			on(win, "blur", onWindowBlur, { capture: true }),
			on(win, "focus", onWindowFocus, { capture: true }),
			on(doc, "pointerdown", onDocumentPointerDown, { capture: true }),
		];
		return () => {
			offs.forEach((off) => off());
			viewportStore.disconnect();
		};
	});

	// A pointer leave held back while toasts animated out applies once they're gone.
	watch(
		() => hasEndingToasts,
		() => viewportStore.endingToastsChanged(),
	);

	const style = $derived.by(() => {
		const frontmostHeight = provider.toasts[0]?.height;
		return frontmostHeight
			? `${ToastViewportCssVariables.frontmostHeight}: ${frontmostHeight}px`
			: undefined;
	});
</script>

{#snippet body(args: { state: ToastViewportState })}
	{#if showFocusGuards}<span {...guard}></span>{/if}
	{@render children?.(args)}
	{#if showFocusGuards}<span {...guard}></span>{/if}
{/snippet}

{#if showFocusGuards}<span {...guard}></span>{/if}
<Part
	tag="div"
	bind:ref
	state={provider.viewportState}
	tabindex={-1}
	role="region"
	aria-live="polite"
	aria-atomic="false"
	aria-relevant="additions text"
	aria-label="Notifications"
	onmouseenter={viewportStore.pointerEntered}
	onmousemove={viewportStore.pointerEntered}
	onmouseleave={viewportStore.pointerLeft}
	onfocusin={onFocus}
	{onfocusout}
	{onkeydown}
	{onclick}
	{onpointerdown}
	onpointerup={onPointerEnd}
	onpointercancel={onPointerEnd}
	{style}
	{...attachments}
	{body}
	user={rest}
/>
{#if !provider.focused && highPriorityToasts.length > 0}
	<div style={visuallyHidden}>
		{#each highPriorityToasts as toast (toast.id)}
			<div role="alert" aria-atomic="true">
				<div><ToastText value={toast.title} /></div>
				<div><ToastText value={toast.description} /></div>
			</div>
		{/each}
	</div>
{/if}
