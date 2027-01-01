// Exact decimal money helpers. No floating point math: values are strings.
// Internally scaled to 4 decimal places (same as NUMERIC(18,4) in Neon).

function toScaled(value: string): bigint {
	const s = String(value).replace(/,/g, "").trim();
	const m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(s);
	if (!m) throw new Error(`Not a decimal: ${value}`);
	const sign = m[1] ? -1n : 1n;
	const intPart = m[2]!;
	const frac = (m[3] ?? "").slice(0, 4).padEnd(4, "0");
	return sign * (BigInt(intPart) * 10000n + BigInt(frac));
}

function fromScaled(n: bigint): string {
	const sign = n < 0n ? "-" : "";
	const abs = n < 0n ? -n : n;
	const intPart = abs / 10000n;
	const frac = (abs % 10000n).toString().padStart(4, "0").replace(/0+$/, "");
	return frac ? `${sign}${intPart}.${frac}` : `${sign}${intPart}`;
}

export function addDecimal(a: string, b: string): string {
	return fromScaled(toScaled(a) + toScaled(b));
}

export function absDecimal(a: string): string {
	const n = toScaled(a);
	return fromScaled(n < 0n ? -n : n);
}

export function cmpDecimal(a: string, b: string): number {
	const x = toScaled(a);
	const y = toScaled(b);
	return x === y ? 0 : x < y ? -1 : 1;
}

export function negateDecimal(a: string): string {
	const n = toScaled(a);
	return fromScaled(-n);
}
