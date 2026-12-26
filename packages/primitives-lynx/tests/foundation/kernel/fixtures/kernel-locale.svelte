<!-- A number as the Lynx platform formats it. -->
<script lang="ts">
	import { lynxPlatform } from "../../../../src/foundation/kernel/index.js";

	const shown = $derived(lynxPlatform.locale.numberFormat(undefined).format(1234.5));
</script>

<text data-testid="number">{shown}</text>
