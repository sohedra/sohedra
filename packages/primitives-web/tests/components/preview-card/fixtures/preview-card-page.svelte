<!--
  A preview card as a page has it: a link in a sentence in the main landmark under its heading,
  with a Backdrop and a Popup with an Arrow and a Viewport. The trigger carries
  `data-testid="trigger"` for the server HTML, where no role can find it.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let { open = false }: { open?: boolean } = $props();
</script>

<main>
	<h1>About</h1>
	<p>
		Built with
		<PreviewCard.Root defaultOpen={open}>
			<PreviewCard.Trigger href="#svelte" delay={0} data-testid="trigger"
				>Svelte</PreviewCard.Trigger
			>
			<PreviewCard.Portal>
				<PreviewCard.Backdrop />
				<PreviewCard.Positioner>
					<PreviewCard.Popup>
						<PreviewCard.Arrow />
						<PreviewCard.Viewport>
							<p data-testid="preview">Svelte is a UI framework that compiles components.</p>
						</PreviewCard.Viewport>
					</PreviewCard.Popup>
				</PreviewCard.Positioner>
			</PreviewCard.Portal>
		</PreviewCard.Root>.
	</p>
</main>
