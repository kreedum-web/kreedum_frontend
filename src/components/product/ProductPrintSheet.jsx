import { useEffect } from "react";
import { createPortal } from "react-dom";

import logo from "@/assets/logo.png";
import { useContact } from "@/config/contact";

/**
 * What a product page looks like on paper (Ctrl+P, or the Print / PDF
 * button): only the product — photo, name, price (or "Price on enquiry"),
 * specifications, highlights, features and description — with a
 * "kreedum.com" watermark and a Kreedum Sports band down the left of every
 * page. The navbar, footer, WhatsApp button, cart buttons and related
 * products are left out.
 *
 * Hidden on screen. It sits outside the rest of the page so the print
 * styles (index.css, "Product print sheet") can hide everything else.
 */
const rupees = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

export default function ProductPrintSheet({
  product,
  image,
  sku,
  price,
  specificationRows,
  featureList,
  options,
  variants,
}) {
  const contact = useContact();

  useEffect(() => {
    document.body.classList.add("has-print-sheet");
    return () => document.body.classList.remove("has-print-sheet");
  }, []);

  const brand = product.brand && product.brand !== "Unknown" ? product.brand : "";
  const url = `kreedum.com/products/${product.slug}`;
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const specs = [
    sku && { label: "SKU", value: sku },
    brand && { label: "Brand", value: brand },
    ...specificationRows,
  ].filter(Boolean);
  const pricedVariants = price.isEnquiryOnly
    ? []
    : variants.filter((variant) => Number(variant.sellingPrice) > 0);

  return createPortal(
    <div className="print-sheet" aria-hidden="true">
      {/* On every page */}
      <div className="print-watermark">kreedum.com</div>
      <div className="print-band">
        <span className="print-band-text">
          <strong>KREEDUM SPORTS</strong> · kreedum.com · {contact.phone}
        </span>
      </div>
      <div className="print-footer">
        {contact.phone} · {contact.email} · {url} · Printed {today}
      </div>

      {/* thead / tfoot repeat on every page and keep the text clear of the edges. */}
      <table className="print-frame">
        <thead><tr><td><div className="print-space-top" /></td></tr></thead>
        <tfoot><tr><td><div className="print-space-bottom" /></td></tr></tfoot>
        <tbody><tr><td>
          <header className="print-header">
            <img src={logo} alt="Kreedum Sports" />
            <div>
              <strong>Kreedum Sports</strong>
              <span>shop.kreedum.com</span>
            </div>
          </header>

          <section className="print-top">
            {image && <img className="print-photo" src={image} alt="" />}
            <div className="print-summary">
              {brand && <p className="print-brand">{brand}</p>}
              <h1>{product.name}</h1>
              {sku && <p className="print-sku">SKU: {sku}</p>}

              {price.isEnquiryOnly ? (
                <div className="print-price">
                  <span className="print-price-main">Price on enquiry</span>
                  <p className="print-enquiry">
                    Call or WhatsApp {contact.phone} · {contact.email}
                  </p>
                </div>
              ) : (
                <div className="print-price">
                  <span className="print-price-main">
                    {rupees(price.sellingPrice)}
                    {price.showPriceRange && <> – {rupees(price.maxPrice)}</>}
                  </span>
                  {!price.showPriceRange && price.mrp > price.sellingPrice && (
                    <span className="print-mrp">MRP {rupees(price.mrp)}</span>
                  )}
                  {!price.showPriceRange && price.discount > 0 && (
                    <span className="print-off">{price.discount}% OFF</span>
                  )}
                  <p className="print-note">Price as on {today}, inclusive of taxes.</p>
                </div>
              )}

              {product.highlights?.length > 0 && (
                <ul className="print-highlights">
                  {product.highlights.map((item, index) => <li key={index}>{item}</li>)}
                </ul>
              )}
            </div>
          </section>

          {pricedVariants.length > 1 && (
            <section className="print-block">
              <h2>Options and prices</h2>
              <table className="print-table">
                <tbody>
                  {pricedVariants.map((variant) => (
                    <tr key={variant.variantId || variant.sku}>
                      <th>{options.map((option) => variant.options?.[option.name]).filter(Boolean).join(" · ")}</th>
                      <td>
                        {rupees(variant.sellingPrice)}
                        {Number(variant.mrp) > Number(variant.sellingPrice) && (
                          <span className="print-mrp"> MRP {rupees(variant.mrp)}</span>
                        )}
                        {variant.inStock === false && <span className="print-note-inline"> (out of stock)</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {specs.length > 0 && (
            <section className="print-block">
              <h2>Specifications</h2>
              <table className="print-table">
                <tbody>
                  {specs.map((row) => (
                    <tr key={row.label}>
                      <th>{row.label}</th>
                      <td>{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {featureList.length > 0 && (
            <section className="print-block">
              <h2>Features</h2>
              <ul className="print-list">
                {featureList.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </section>
          )}

          {(product.descriptionText || product.descriptionHtml) && (
            <section className="print-block">
              <h2>Description</h2>
              {product.descriptionText ? (
                <p className="print-text">{product.descriptionText}</p>
              ) : (
                <div className="print-text" dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} />
              )}
            </section>
          )}
        </td></tr></tbody>
      </table>
    </div>,
    document.body
  );
}
