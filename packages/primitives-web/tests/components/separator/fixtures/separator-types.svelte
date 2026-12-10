<!--
  Not rendered: `pnpm check` types it, so Separator's public types resolve and keep their shapes.
  The demo can't hold the `@ts-expect-error` lines.
-->
<script lang="ts">
	import { Separator, type SeparatorProps } from "#lib/index.js";

	const props: Separator.Props = { orientation: "vertical" };
	const flatProps: SeparatorProps = props;
	const state: Separator.State = { orientation: "horizontal" };
	// @ts-expect-error orientation is horizontal or vertical
	const wrong: Separator.Props = { orientation: "diagonal" };
	void [flatProps, state, wrong];
</script>

<Separator {...props} class={(s: Separator.State) => s.orientation} />
