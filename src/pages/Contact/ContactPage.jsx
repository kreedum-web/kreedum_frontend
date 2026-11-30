import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import InnerPageHeader from "@/components/layout/InnerPageHeader";
import { useEnquiry } from "@/contexts/EnquiryContext";
import { logWhatsapp } from "@/utils/enquiryLog";
import { useContact, whatsappLink } from "@/config/contact";

// Stores, phone, email and WhatsApp: set in the admin (Website content ›
// Contact details), see config/contact.js.
const COUNT_WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six"];

function StoreCard({ store }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-7">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#2C62E0]">
        <MapPin size={23} />
      </div>

      <h2 className="text-xl font-bold text-[#0E1A3D]">
        {store.name}
      </h2>

      {store.category && (
        <p className="mt-2 text-sm font-medium text-[#2C62E0]">{store.category}</p>
      )}

      <p className="mt-4 flex-1 text-sm leading-6 text-slate-600">
        {store.address}
      </p>

      <a
        href={`tel:${store.phoneTel}`}
        className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#0E1A3D] hover:text-[#2C62E0]"
      >
        <Phone size={17} />
        {store.phone}
      </a>

      {store.hours && <p className="mt-3 whitespace-pre-line text-xs leading-5 text-slate-500">{store.hours}</p>}

      <a
        href={store.mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2C62E0] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1F49B8]"
      >
        Get directions <ArrowUpRight size={17} />
      </a>
    </article>
  );
}

export default function ContactPage() {
  const { openEnquiry } = useEnquiry();
  const contact = useContact();
  const stores = contact.stores || [];

  return (
    <main className="min-h-screen bg-[#F6F8FC] pb-16">
      <InnerPageHeader
        eyebrow="WE'RE HERE TO HELP"
        title="Contact Us"
        description="Visit our stores or get in touch with our team about sports equipment, fitness products and sports infrastructure."
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Contact Us" },
        ]}
      />

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2C62E0]">
            Visit us
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#0E1A3D] sm:text-3xl">
            {stores.length > 1
              ? `${COUNT_WORDS[stores.length] || stores.length} stores. One destination for sport.`
              : "One destination for sport."}
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            {stores.length > 1
              ? "Choose a store below to view its address, call the store or open directions."
              : "View our address, call us or open directions."}
          </p>

          <div className={`mt-6 grid grid-cols-1 gap-5 ${stores.length > 1 ? "md:grid-cols-2" : "max-w-xl"}`}>
            {stores.map((store) => (
              <StoreCard key={store.name} store={store} />
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="rounded-2xl bg-[#0E1A3D] p-6 text-white sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8FADFF]">
              Get in touch
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              How can we help?
            </h2>

            <p className="mt-3 text-sm leading-6 text-white/65">
              Contact us for product enquiries, institutional orders,
              gym equipment or sports infrastructure projects.
            </p>

            <div className="mt-7 space-y-6">
              <a
                href={`tel:${contact.phoneTel}`}
                className="flex items-start gap-3 text-sm hover:text-[#8FADFF]"
              >
                <Phone size={19} className="mt-0.5 shrink-0 text-[#8FADFF]" />
                <span>
                  <span className="block text-white/50">Call our main store</span>
                  <span className="mt-1 block font-semibold">{contact.phone}</span>
                </span>
              </a>

              <a
                href={`mailto:${contact.email}`}
                className="flex items-start gap-3 text-sm hover:text-[#8FADFF]"
              >
                <Mail size={19} className="mt-0.5 shrink-0 text-[#8FADFF]" />
                <span>
                  <span className="block text-white/50">Email us</span>
                  <span className="mt-1 block font-semibold">{contact.email}</span>
                </span>
              </a>

              <a
                href={whatsappLink()}
                onClick={() => logWhatsapp("contact-page")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 text-sm hover:text-[#8FADFF]"
              >
                <MessageCircle size={19} className="mt-0.5 shrink-0 text-[#8FADFF]" />
                <span>
                  <span className="block text-white/50">WhatsApp</span>
                  <span className="mt-1 block font-semibold">Message our team</span>
                </span>
              </a>
            </div>
          </div>

          <div className="flex flex-col items-start justify-center rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2C62E0]">
              Quick enquiry
            </p>

            <h2 className="mt-3 text-2xl font-bold text-[#0E1A3D]">
              Tell us what you're looking for.
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Fill in a short form and continue the conversation
              with our team on WhatsApp.
            </p>

            {/* The form opens as a popup, like sign-in (components/enquiry/ContactForm.jsx). */}
            <button
              type="button"
              onClick={() => openEnquiry("contact")}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2C62E0] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1F49B8] sm:w-auto"
            >
              <MessageCircle size={17} /> Send us a message
            </button>
          </div>
        </section>

        <p className="text-center text-xs text-slate-500">
          Need order support? Visit{" "}
          <Link to="/account/orders" className="font-semibold text-[#2C62E0] hover:underline">
            My Orders
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
