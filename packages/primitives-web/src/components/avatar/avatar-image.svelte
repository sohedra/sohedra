<!--
  @component
  The image to be displayed in the avatar. Renders an `<img>` element.
-->
<script module lang="ts">
	/** The attributes that configure an image's request: changing one restarts its load. */
	const REQUEST_ATTRIBUTES = ["src", "srcset", "sizes", "crossorigin", "referrerpolicy"];

	/** A finished image's status: loaded when it has pixels, an error when it is broken. */
	function completeStatus(element: HTMLImageElement): "loaded" | "error" {
		return element.naturalWidth > 0 ? "loaded" : "error";
	}
</script>

<script lang="ts">
	import { AvatarImageStore, type ImageLoadingStatus } from "@sohedra/primitives-core/avatar";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { EventHandler, HTMLImgAttributes } from "svelte/elements";

	import { Part, type Props, webScheduler } from "../../foundation/kernel/index.js";
	import { attachPresenceExit } from "../../foundation/presence/index.js";
	import { AvatarImageDataAttributes, avatarImageStateMapping } from "./avatar-attributes.js";
	import { AvatarRootContext } from "./avatar-context.js";
	import type { AvatarImageProps } from "./avatar-types.js";

	// 1. Props
	let {
		onLoadingStatusChange,
		keepMounted,
		sizes,
		srcset,
		src,
		ref = $bindable(null),
		...rest
	}: AvatarImageProps = $props();

	// 2. Store and context
	const image = new AvatarImageStore(() => ({ keepMounted, onLoadingStatusChange }), {
		root: AvatarRootContext.get("Avatar.Image"),
		scheduler: webScheduler,
	});
	image.connect();

	// 3. Shared behaviours
	// Unmounts the image once its exit animations finish, after it stopped being loaded.
	const attachExit = attachPresenceExit(image.presence);

	// 4. Own wiring
	// `keepMounted`: the rendered element's own events report its status.
	const onload: EventHandler<Event, HTMLImageElement> = () => image.setStatus("loaded");
	const onerror: EventHandler<Event, HTMLImageElement> = () => image.setStatus("error");

	// `keepMounted`: the element's status, read when it attaches (its `load` event may have fired
	// before anything listened, as for an image loaded before hydration) and whenever its request
	// changes, whoever changed it (a prop, or a render snippet's own `src`).
	const attachStatus: Attachment<HTMLImageElement> = (element) => {
		if (!image.keepMounted) {
			return;
		}
		const sync = () =>
			image.syncElementStatus(element.complete ? completeStatus(element) : "loading");
		untrack(sync);
		const observer = new MutationObserver(sync);
		observer.observe(element, { attributes: true, attributeFilter: REQUEST_ATTRIBUTES });
		return () => observer.disconnect();
	};

	// The default mode: a detached image preloads the source, and the element mounts once it loaded.
	$effect(() => {
		if (!image.preloads) {
			return;
		}
		const { crossorigin, referrerpolicy } = rest;
		if (!src && !srcset) {
			untrack(() => image.setSource(false));
			return;
		}
		let current = true;
		const preload = new window.Image();
		const report = (status: ImageLoadingStatus) => () => {
			if (current) {
				image.setStatus(status);
			}
		};
		preload.onload = report("loaded");
		preload.onerror = report("error");
		if (referrerpolicy) {
			preload.referrerPolicy = referrerpolicy;
		}
		// The attribute without a value means "anonymous".
		preload.crossOrigin = crossorigin === "" ? "anonymous" : (crossorigin ?? null);
		if (sizes) {
			preload.sizes = sizes;
		}
		if (srcset) {
			preload.srcset = srcset;
		}
		if (src) {
			preload.src = src;
		}
		// A cached or decoded image is complete at once.
		untrack(() => image.setSource(true, preload.complete ? completeStatus(preload) : undefined));
		return () => {
			current = false;
		};
	});

	// With `keepMounted`, the not-loaded states, and the events that report the element's status.
	const own = $derived<Props>(
		image.keepMounted
			? {
					[AvatarImageDataAttributes.loading]: image.loading ? "" : undefined,
					[AvatarImageDataAttributes.error]: image.error ? "" : undefined,
					"aria-hidden": image.hidden || undefined,
					onload,
					onerror,
				}
			: {},
	);

	// The source goes last, after the user's props: browsers start fetching once `src` is set,
	// ignoring a `loading`, `sizes` or `srcset` set after it.
	const source = $derived.by(() => {
		const props: HTMLImgAttributes = {};
		if (sizes !== undefined) {
			props.sizes = sizes;
		}
		if (srcset !== undefined) {
			props.srcset = srcset;
		}
		if (src !== undefined) {
			props.src = src;
		}
		return props;
	});
</script>

{#if image.mounted}
	<Part
		tag="img"
		bind:ref
		state={image.state}
		attrs={avatarImageStateMapping}
		{...own}
		{@attach attachStatus}
		{@attach attachExit}
		user={rest}
		after={source}
	/>
{/if}
