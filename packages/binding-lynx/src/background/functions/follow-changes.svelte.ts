/**
 * Runs `changed` again whenever state it reads changes, until the function this returns is called.
 * Its effect stands alone: one inside the template's effect would end when that effect runs again,
 * and Svelte doesn't set an attribute again whose value is the same function.
 */
export function follow(changed: () => void): () => void {
	return $effect.root(() => {
		// Keeps the main thread's captured values in step. Not a `$effect.pre`: that could read what an
		// update takes away before the update removes the element.
		$effect(changed);
	});
}
