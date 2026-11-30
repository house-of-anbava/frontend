import Link from "next/link";
import { getSiteSettings } from "@/services/site-settings";
import { Logo } from "@/ui/brand/Logo";
import { InstagramIcon, WhatsAppIcon, EmailIcon, PhoneIcon } from "@/ui/brand/icons";

export async function Footer() {
  const settings = await getSiteSettings();

  return (
    <footer className="border-border bg-surface border-t">
      <div className="container mx-auto px-4 py-16 md:px-6">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 md:grid-cols-3">
          {/* Brand */}
          <div>
            <Link href="/" aria-label={`${settings.brand.name} — Home`}>
              <Logo size="md" />
            </Link>
            <p className="text-muted-foreground text-body-sm mt-4 max-w-xs leading-relaxed">
              {settings.brand.tagline}
            </p>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-h3 text-foreground mb-5 font-serif font-semibold">Contact</h3>
            <ul className="space-y-3">
              {settings.contact.phone && (
                <li>
                  <a
                    href={`tel:${settings.contact.phone}`}
                    className="text-muted-foreground hover:text-foreground text-body-sm flex items-center gap-2 transition-colors duration-200"
                  >
                    <PhoneIcon size={16} />
                    {settings.contact.phone}
                  </a>
                </li>
              )}
              {settings.contact.email && (
                <li>
                  <a
                    href={`mailto:${settings.contact.email}`}
                    className="text-muted-foreground hover:text-foreground text-body-sm flex items-center gap-2 break-all transition-colors duration-200"
                  >
                    <EmailIcon size={16} />
                    {settings.contact.email}
                  </a>
                </li>
              )}
              {settings.contact.whatsapp && (
                <li>
                  <a
                    href={`https://wa.me/${settings.contact.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground text-body-sm flex items-center gap-2 transition-colors duration-200"
                  >
                    <WhatsAppIcon size={16} />
                    WhatsApp
                  </a>
                </li>
              )}
              {settings.contact.address && (
                <li className="text-muted-foreground text-body-sm">
                  {settings.contact.mapUrl ? (
                    <a
                      href={settings.contact.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-foreground transition-colors duration-200"
                    >
                      {settings.contact.address}
                    </a>
                  ) : (
                    settings.contact.address
                  )}
                </li>
              )}
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3 className="text-h3 text-foreground mb-5 font-serif font-semibold">Follow</h3>
            <ul className="space-y-3">
              {settings.contact.instagram && (
                <li>
                  <a
                    href={`https://instagram.com/${settings.contact.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground text-body-sm flex items-center gap-2 transition-colors duration-200"
                    aria-label={`Follow us on Instagram: @${settings.contact.instagram}`}
                  >
                    <InstagramIcon size={16} />@{settings.contact.instagram}
                  </a>
                </li>
              )}
              {settings.social?.youtube && (
                <li>
                  <a
                    href={settings.social.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground text-body-sm transition-colors duration-200"
                  >
                    YouTube
                  </a>
                </li>
              )}
              {settings.social?.facebook && (
                <li>
                  <a
                    href={settings.social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground text-body-sm transition-colors duration-200"
                  >
                    Facebook
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-border mt-12 flex flex-col items-center justify-between gap-4 border-t pt-8 sm:flex-row">
          <p className="text-muted-foreground text-caption">
            © {new Date().getFullYear()} {settings.brand.name}. All rights reserved.
          </p>
          <p className="text-muted-foreground/60 text-caption">Photography · Film · Studio</p>
        </div>
      </div>
    </footer>
  );
}
