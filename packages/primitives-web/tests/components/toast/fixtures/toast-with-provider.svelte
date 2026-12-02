<!-- An `app` fixture, which calls useToastManager in its setup, inside a Provider. -->
<script lang="ts">
	import type { Component } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	let {
		app: App,
		appProps = {},
		timeout,
		toastManager,
	}: {
		// oxlint-disable-next-line typescript/no-explicit-any -- every app fixture has its own props
		app: Component<any>;
		appProps?: Record<string, unknown>;
		timeout?: number;
		toastManager?: Toast.Provider.Props["toastManager"];
	} = $props();
</script>

<Toast.Provider {timeout} {toastManager}>
	<App {...appProps} />
</Toast.Provider>
