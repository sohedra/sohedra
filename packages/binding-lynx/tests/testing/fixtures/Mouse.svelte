<script lang="ts">
	import type { LynxMouseEvent } from "@sohedra/svelte-lynx";

	let { log }: { log: (what: string) => void } = $props();

	const tell = (who: string) => (event: LynxMouseEvent) =>
		log(`${who} ${event.type} ${event.button} ${event.buttons} ${event.pageX} ${event.x}`);
	const mouse = (who: string) => ({
		onmouseenter: tell(who),
		onmousedown: tell(who),
		onmouseup: tell(who),
	});
</script>

<view {...mouse("around")}>
	<view data-testid="row" {...mouse("row")}></view>
</view>
