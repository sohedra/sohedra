// A test's owner state: a deeply reactive object a case passes as a tree's props and its callbacks
// write, as an app's state would.

/** Deeply reactive state starting from `initial`. */
export function createOwner<T extends object>(initial: T): T {
	const owner = $state(initial);
	return owner;
}
