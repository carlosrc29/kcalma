// es-ES omits the thousands separator for 4-digit numbers by default ("2000"); force "2.000".
const nf = new Intl.NumberFormat('es-ES', { useGrouping: 'always', maximumFractionDigits: 0 } as unknown as Intl.NumberFormatOptions);

export const fmt = (n: number) => nf.format(Math.round(n));
