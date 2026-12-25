<!-- The ids the popover's Title and Description parts registered with its store. -->
<script lang="ts">
	import { PopoverRootContext } from "../../../../src/components/popover/popover-context.js";

	const popover = PopoverRootContext.get("ids");
</script>

<text data-testid="ids">{`${popover.titleId.current}|${popover.descriptionId.current}`}</text>
