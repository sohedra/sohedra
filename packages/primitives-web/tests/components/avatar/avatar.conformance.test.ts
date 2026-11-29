// The part contract for Avatar.Image and Avatar.Fallback inside an Avatar.Root, stateless (their
// state renders no data attribute). The image is `clientOnly`: it renders once its source loaded,
// which the server can't know; the preload is a stand-in that loads at once.
import type { Component } from "svelte";
import { beforeEach } from "vitest";

import AvatarFallback from "#lib/components/avatar/avatar-fallback.svelte";
import AvatarImage from "#lib/components/avatar/avatar-image.svelte";
import type { AvatarFallbackState, AvatarImageState } from "#lib/components/avatar/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import { mockImageLoading } from "../../kit/kit-image.js";
import AvatarWrapper from "./fixtures/avatar-wrapper.svelte";

const WRAPPER = {
	url: new URL("./fixtures/avatar-wrapper.svelte", import.meta.url).href,
	name: "default",
};

beforeEach(() => {
	mockImageLoading({ completeOnSet: true });
});

const imageSetup: ConformanceSetup<AvatarImageState> = {
	part: AvatarImage as Component<Record<string, unknown>>,
	wrapper: AvatarWrapper,
	// A size, so the image (whose source never really loads) can be clicked.
	props: { src: "test.png", style: "display: inline-block; width: 16px; height: 16px" },
	defaultTag: "img",
	childless: true,
	clientOnly: true,
	server: {
		part: {
			url: new URL("../../../src/components/avatar/avatar-image.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: WRAPPER,
	},
};

const fallbackSetup: ConformanceSetup<AvatarFallbackState> = {
	part: AvatarFallback as Component<Record<string, unknown>>,
	wrapper: AvatarWrapper,
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/avatar/avatar-fallback.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: WRAPPER,
	},
};

describeConformance("Avatar.Image", () => imageSetup);
describeConformance("Avatar.Fallback", () => fallbackSetup);
