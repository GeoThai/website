/** A count with thousands separators, e.g. `7,436`. */
export const num = (n: number) => n.toLocaleString('en');

/** The noun for a count: singular for one, plural otherwise. */
export const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

/** A count and its noun, e.g. `1 district`, `928 districts`. */
export const count = (n: number, one: string, many = `${one}s`) =>
  `${num(n)} ${plural(n, one, many)}`;

/** A file size in binary units, e.g. `182 kB`, matching GitHub's release sizes. */
export const bytes = (n: number) => {
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) {
    const kb = n / 1024;
    return kb < 10 ? `${kb.toFixed(1)} kB` : `${Math.round(kb)} kB`;
  }
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};
