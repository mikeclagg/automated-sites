// Static export needs at least one param per dynamic route. When a site has
// none (for example, no published posts yet), emit one placeholder page that 404s.
export const NONE = "_none";
export function atLeastOne<K extends string>(key: K, values: string[]) {
  return (values.length ? values : [NONE]).map((v) => ({ [key]: v }) as Record<K, string>);
}
