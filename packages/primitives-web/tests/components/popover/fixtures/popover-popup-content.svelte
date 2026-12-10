<!--
  A Popup for the content of the Positioner's conformance case: its focus manager listens on the
  Positioner, which the wrapper can't render a Popup inside.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
</script>

<Popover.Popup data-testid="content" aria-label="Popover">Popup</Popover.Popup>
