"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { Icons, STROKE_WIDTH } from "@/lib/icons";
import { EXTERNAL_LINKS } from "@/lib/constants/external-links";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

// icon: a lucide component, or a string path to an image (e.g. a partner's own logo)
type SubLink = { label: string; href: string; external?: boolean; icon?: LucideIcon | string };
type NavItem =
  | { type: "link"; label: string; href: string }
  | { type: "dropdown"; label: string; items: SubLink[] };

function SubLinkIcon({ icon }: { icon: LucideIcon | string }) {
  if (typeof icon === "string") {
    return <Image src={icon} alt="" width={24} height={24} className="w-6 h-6 object-contain shrink-0" />;
  }
  const Icon = icon;
  return <Icon className="w-4 h-4 shrink-0" strokeWidth={STROKE_WIDTH} />;
}

const NAV_ITEMS: NavItem[] = [
  { type: "link", label: "Αρχική", href: "/" },
  {
    type: "dropdown",
    label: "Το Φροντιστήριο",
    items: [
      { label: "Οι χώροι μας", href: "/to-frontistirio-mas/oi-xoroi-mas" },
      { label: "Το υλικό μας", href: "/to-frontistirio-mas/to-yliko-mas" },
    ],
  },
  {
    type: "dropdown",
    label: "Σχολείο - Εξετάσεις",
    items: [
      { label: "Τράπεζα Θεμάτων", href: "/exetaseis/trapeza-thematon" },
      { label: "Ύλη Μαθημάτων", href: "/exetaseis/yli-mathimaton" },
      { label: "Σχολικά Βιβλία", href: "/exetaseis/loipa" },
    ],
  },
  {
    type: "dropdown",
    label: "Εκπαιδευτικές Υπηρεσίες",
    items: [
      { label: "Εκπαιδευτική Επικαιρότητα", href: EXTERNAL_LINKS.ekpaideftikiEpikairotita, external: true, icon: "/logo-os.png" },
      { label: "Βάσεις - Σχολές", href: EXTERNAL_LINKS.vaseisScholes, external: true, icon: "/logo-os.png" },
      { label: "Θέματα Πανελλαδικών", href: EXTERNAL_LINKS.themataPanelladikon, external: true, icon: "/logo-os.png" },
      { label: "Υπολογισμός Μορίων", href: EXTERNAL_LINKS.ypologismosMorion, external: true, icon: "/logo-os.png" },
      { label: "Οδηγός Σταδιοδρομίας", href: "https://odigos.stadiodromia.gr/login.php", external: true, icon: "/logo-os.png" },
    ],
  },
  { type: "link", label: "Ιστορίες Επιτυχίας", href: "/success-stories" },
];

// Hover-open + click-open dropdown built on Radix's DropdownMenu (which is
// click-only by default) by controlling `open` ourselves.
function NavDropdown({ label, items }: { label: string; items: SubLink[] }) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openNow = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const closeSoon = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  };

  return (
    <div onMouseEnter={openNow} onMouseLeave={closeSoon}>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-1 text-sm font-medium text-navy-900/80 hover:text-navy-900 transition-colors py-2">
            {label}
            <Icons.chevronDown className="w-4 h-4" strokeWidth={STROKE_WIDTH} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" onMouseEnter={openNow} onMouseLeave={closeSoon}>
          {items.map((item) => (
            <DropdownMenuItem key={item.label} asChild>
              <Link href={item.href} target={item.external ? "_blank" : undefined}>
                {item.icon && <SubLinkIcon icon={item.icon} />}
                {item.label}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const { data: session } = useSession();

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-navy-900/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src="/logo-x.jpg"
              alt="Φροντιστήριο Χριστακόγλου"
              width={400}
              height={40}
              priority
              className="h-16 w-auto"
            />
          </Link>

          <div className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) =>
              item.type === "link" ? (
                <Link
                  key={item.label}
                  href={item.href}
                  className="text-sm font-medium text-navy-900/80 hover:text-navy-900 transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <NavDropdown key={item.label} label={item.label} items={item.items} />
              )
            )}

            {session ? (
              <div className="flex items-center gap-3">
                <Link href="/dashboard">
                  <Button size="sm" className="bg-navy-900 hover:bg-navy-800">
                    Πίνακας
                  </Button>
                </Link>
                {(session.user as any).role !== "STUDENT" && (
                  <Link href="/admin">
                    <Button size="sm" variant="outline">
                      Admin
                    </Button>
                  </Link>
                )}
                <Button size="sm" variant="ghost" onClick={() => signOut({ callbackUrl: "/" })}>
                  Έξοδος
                </Button>
              </div>
            ) : (
              <Link href="/login">
                <Button size="sm" className="bg-navy-900 hover:bg-navy-800">
                  Σύνδεση
                </Button>
              </Link>
            )}
          </div>

          <button
            className="md:hidden text-navy-900"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Μενού"
          >
            {isOpen ? (
              <Icons.close className="w-6 h-6" strokeWidth={STROKE_WIDTH} />
            ) : (
              <Icons.menu className="w-6 h-6" strokeWidth={STROKE_WIDTH} />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-navy-900/10"
          >
            <div className="px-4 py-4 space-y-1">
              {NAV_ITEMS.map((item) =>
                item.type === "link" ? (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="block text-navy-900 font-medium py-2.5"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <div key={item.label}>
                    <button
                      className="flex items-center justify-between w-full text-left text-navy-900 font-medium py-2.5"
                      onClick={() =>
                        setOpenMobileGroup(openMobileGroup === item.label ? null : item.label)
                      }
                    >
                      {item.label}
                      <Icons.chevronDown
                        className={`w-4 h-4 transition-transform ${
                          openMobileGroup === item.label ? "rotate-180" : ""
                        }`}
                        strokeWidth={STROKE_WIDTH}
                      />
                    </button>
                    <AnimatePresence>
                      {openMobileGroup === item.label && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="pl-4 overflow-hidden"
                        >
                          {item.items.map((sub) => (
                            <Link
                              key={sub.label}
                              href={sub.href}
                              target={sub.external ? "_blank" : undefined}
                              onClick={() => setIsOpen(false)}
                              className="flex items-center gap-2 text-navy-900/70 text-sm py-2"
                            >
                              {sub.icon && <SubLinkIcon icon={sub.icon} />}
                              {sub.label}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              )}

              {session ? (
                <div className="pt-2 space-y-2">
                  <Link href="/dashboard" onClick={() => setIsOpen(false)}>
                    <Button className="w-full bg-navy-900 hover:bg-navy-800" size="sm">
                      Πίνακας
                    </Button>
                  </Link>
                  <Button className="w-full" size="sm" variant="ghost" onClick={() => signOut()}>
                    Έξοδος
                  </Button>
                </div>
              ) : (
                <Link href="/login" onClick={() => setIsOpen(false)} className="block pt-2">
                  <Button className="w-full bg-navy-900 hover:bg-navy-800" size="sm">
                    Σύνδεση
                  </Button>
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
