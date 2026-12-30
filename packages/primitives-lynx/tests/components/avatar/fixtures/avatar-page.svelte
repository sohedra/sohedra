<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Avatar,
		type AvatarFallbackProps,
		type AvatarImageProps,
		type AvatarRootState,
	} from "../../../../src/index.js";

	let {
		log = [],
		src = "ada.png",
		hasImage = true,
		hasAvatar = true,
		image = {},
		fallback = {},
	}: {
		log?: string[];
		src?: string | null;
		hasImage?: boolean;
		hasAvatar?: boolean;
		image?: AvatarImageProps;
		fallback?: AvatarFallbackProps;
	} = $props();

	let ref: LynxElement | null = $state.raw(null);
</script>

{#snippet picture({ state }: { state: AvatarRootState })}
	{#if hasImage}
		<Avatar.Image
			bind:ref
			class="picture"
			data-testid="image"
			accessibility-label="Ada Lovelace"
			src={src ?? undefined}
			onLoadingStatusChange={(status) => log.push(status)}
			{...image}
		/>
	{/if}
	<Avatar.Fallback class="initials" data-testid="fallback" {...fallback}
		><text>AL</text></Avatar.Fallback
	>
	<text data-testid="state">{state.imageLoadingStatus} {ref ? "with" : "without"} an image</text>
{/snippet}

<view data-testid="page">
	{#if hasAvatar}
		<Avatar.Root class="avatar" data-testid="avatar" children={picture} />
	{/if}
</view>

<style>
	:global {
		.avatar {
			width: 48px;
			height: 48px;
			border-radius: 24px;
			overflow: hidden;
		}
		.picture {
			position: absolute;
			width: 100%;
			height: 100%;
			transition: opacity 200ms;
		}
		.picture.ui-loading,
		.picture.ui-starting-style,
		.picture.ui-ending-style {
			opacity: 0;
		}
	}
</style>
