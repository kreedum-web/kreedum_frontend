import { useEffect } from "react";

import { setContact } from "@/config/contact";
import { useSiteContent } from "@/hooks/useSiteContent";

/** Takes the contact details set in the admin (site content) into the whole site. */
export default function ContactSync() {
  const { contact } = useSiteContent();
  useEffect(() => {
    if (contact) setContact(contact);
  }, [contact]);
  return null;
}
