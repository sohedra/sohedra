<!-- Prints the `nested` flag of the dialog store it sits under, for the enclosing Root's test. -->
<script lang="ts">
	import { DialogRootContext } from "#lib/components/dialog/dialog-context.js";

	const dialog = DialogRootContext.get("AlertDialog.Popup");
</script>

<output data-testid="nested-flag">{dialog.popup.nested}</output>
