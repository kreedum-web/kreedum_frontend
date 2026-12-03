/**
 * The product page's "Product Specifications" table and "Features" list.
 *
 * Rows come from the product's specifications table (set in the admin), or
 * from its "Name: value" feature lines (supplier products not edited yet),
 * plus country of origin, weight, dimensions, max user weight and warranty
 * when the table doesn't have them. SKU and Brand are shown on their own.
 * Features then leave out the lines already in the table.
 */
const SPEC_LINE = /^([^:]{1,40}):\s*(.+)$/;
const keyOf = (name) => String(name || "").trim().toLowerCase();

const OWN_FIELDS = [
  ["countryOfOrigin", "Country of Origin", ["country of origin", "origin"]],
  ["weight", "Weight", ["weight", "product weight", "net weight"]],
  ["dimensions", "Dimensions", ["dimensions", "size", "assembled dimensions"]],
  ["maxUserWeight", "Maximum User Weight", ["max user weight", "maximum user weight", "max weight capacity", "user weight"]],
  ["warranty", "Warranty", ["warranty"]],
];

export function specRows(product) {
  if (!product) return [];
  let entries = Object.entries(product.specifications || {}).filter(([name, value]) => name && value);
  if (!entries.length) {
    entries = (product.features || [])
      .map((line) => SPEC_LINE.exec(String(line)))
      .filter(Boolean)
      .map((m) => [m[1].trim(), m[2].trim()]);
  }
  const rows = entries.map(([label, value]) => ({ label, value: String(value) }));
  const have = new Set(rows.map((r) => keyOf(r.label)));
  for (const [field, label, names] of OWN_FIELDS) {
    if (product[field] && !names.some((n) => have.has(n))) rows.push({ label, value: product[field] });
  }
  return rows;
}

export function plainFeatures(product, rows = specRows(product)) {
  const names = new Set(rows.map((r) => keyOf(r.label)));
  return (product?.features || []).filter((line) => {
    const m = SPEC_LINE.exec(String(line));
    return !(m && names.has(keyOf(m[1])));
  });
}
