import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Printer } from "lucide-react";

import PrintFrame from "@/components/print/PrintFrame";
import { printDate, printImagesReady, rupees, shortLink } from "@/utils/print";
import { isPriceOnEnquiry } from "@/utils/priceOnEnquiry";

const MAX_PRINTED = 200; // the print button collects up to this many products
const PAGE_SIZE = 50; // the most the API gives per request

/**
 * A category / brand / search page on paper: a numbered list of products
 * (photo, name, brand, SKU, price or "Price on enquiry") on the Kreedum
 * paper (PrintFrame). Each name links to the product, so a saved PDF can be
 * shared and tapped.
 *
 * Ctrl+P prints the products on screen (one page of results). The printer
 * button collects every matching product (up to 200) and prints them all.
 *
 *   title     "Semi Commercial Treadmill", 'Search: "treadmill"'
 *   details   ["Brand: Aerofit", "Up to ₹1,58,800", "Sorted: Price low to high"]
 *   products  the products on screen (normalized)
 *   total     how many products match
 *   fetchPage ({ page, limit }) => Promise<products> — one page of the same list
 */
export default function ListPrint({ title, details = [], products, total, fetchPage }) {
  const [all, setAll] = useState(null);
  const [busy, setBusy] = useState(false);

  // After printing, Ctrl+P goes back to the products on screen.
  useEffect(() => {
    const reset = () => setAll(null);
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);

  async function printAll() {
    if (busy) return;
    setBusy(true);
    try {
      let list = products;
      const wanted = Math.min(total || 0, MAX_PRINTED);
      if (fetchPage && wanted > products.length) {
        list = [];
        for (let page = 1; list.length < wanted; page += 1) {
          const batch = await fetchPage({ page, limit: PAGE_SIZE });
          list.push(...batch);
          if (batch.length < PAGE_SIZE) break;
        }
        list = list.slice(0, wanted);
      }
      flushSync(() => setAll(list));
    } catch {
      // Couldn't collect them all: print what's on screen.
    }
    await printImagesReady();
    setBusy(false);
    window.print();
  }

  const shown = all || products;
  const link = shortLink(); // with the filters
  const href = `${window.location.origin}${window.location.pathname}${window.location.search}`;

  return (
    <>
      <button
        type="button"
        onClick={printAll}
        disabled={busy || !products.length}
        aria-label="Print or save this list as PDF"
        title={total > products.length ? `Print or save all ${Math.min(total, MAX_PRINTED)} products as PDF` : "Print or save this list as PDF"}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-[#0E1A3D] transition hover:bg-gray-50 disabled:cursor-wait disabled:opacity-50"
      >
        <Printer className={`h-[18px] w-[18px] ${busy ? "animate-pulse" : ""}`} />
      </button>

      {shown.length > 0 && (
        <PrintFrame link={`${window.location.host}${window.location.pathname}`}>
          <section className="print-list-head">
            <h1>{title}</h1>
            <p>
              {[...details, `${total || shown.length} product${(total || shown.length) === 1 ? "" : "s"}`, `Prices as on ${printDate()}`].join(" · ")}
            </p>
            <a href={href}>{link}</a>
          </section>

          <table className="print-products">
            <thead>
              <tr>
                <th>#</th>
                <th aria-label="Photo" />
                <th>Product</th>
                <th>Price</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((product, index) => (
                <ListRow key={product.id || product.slug} product={product} number={index + 1} />
              ))}
            </tbody>
          </table>

          {total > shown.length && (
            <p className="print-list-more">
              Showing {shown.length} of {total} products. See them all at {link}
            </p>
          )}
        </PrintFrame>
      )}
    </>
  );
}

function ListRow({ product, number }) {
  const enquiry = isPriceOnEnquiry(product);
  const brand = product.brand && product.brand !== "Unknown" ? product.brand : "";
  const range = product.hasOptions && product.maxPrice > product.price;
  const href = `${window.location.origin}/products/${product.slug}`;

  return (
    <tr>
      <td className="print-num">{number}</td>
      <td className="print-thumb">{product.image && <img src={product.image} alt="" />}</td>
      <td>
        <a href={href} className="print-name">{product.name}</a>
        <span className="print-meta">
          {[brand, product.sku && `SKU ${product.sku}`, product.hasOptions && "More options available"].filter(Boolean).join(" · ")}
        </span>
      </td>
      <td className="print-cost">
        {enquiry ? (
          <strong>Price on enquiry</strong>
        ) : (
          <>
            <strong>
              {range ? `${rupees(product.price)} – ${rupees(product.maxPrice)}` : rupees(product.price)}
            </strong>
            {!range && product.originalPrice > product.price && (
              <span>
                <s>{rupees(product.originalPrice)}</s>
                {product.discount > 0 && ` ${product.discount}% off`}
              </span>
            )}
          </>
        )}
      </td>
    </tr>
  );
}
