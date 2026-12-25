interface Counter {
	count: number;
}

export const counter: Counter = $state({ count: 1 });
