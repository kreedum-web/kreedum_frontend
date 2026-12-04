import { useEffect } from "react";
import { createPortal } from "react-dom";

import logo from "@/assets/logo.png";
import { useContact } from "@/config/contact";
import { printDate } from "@/utils/print";

/**
 * The branded paper every printout shares (Ctrl+P on a product, category,
 * brand or search page): "kreedum.com" watermark, Kreedum Sports band down
 * the left and a contact line at the bottom of every page, logo on top.
 *
 * Hidden on screen. It's placed outside the rest of the page so the print
 * styles (index.css, "Print sheets") can hide everything else: no navbar,
 * footer, WhatsApp button or filters on paper.
 */
export default function PrintFrame({ link, children }) {
  const contact = useContact();

  useEffect(() => {
    document.body.classList.add("has-print-sheet");
    return () => document.body.classList.remove("has-print-sheet");
  }, []);

  return createPortal(
    <div className="print-sheet" aria-hidden="true">
      <div className="print-watermark">kreedum.com</div>
      <div className="print-band">
        <span className="print-band-text">
          <strong>KREEDUM SPORTS</strong> · kreedum.com · {contact.phone}
        </span>
      </div>
      <div className="print-footer">
        {contact.phone} · {contact.email} · {link} · Printed {printDate()}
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
          {children}
        </td></tr></tbody>
      </table>
    </div>,
    document.body
  );
}
