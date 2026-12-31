"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Users, FolderOpen,
  FileText, Trophy, LogOut, Menu, ChevronRight, CalendarDays, Layers, ClipboardList, Megaphone, BarChart3, UserSquare2, Library, FileQuestion
} from "lucide-react";
import { signOut } from "next-auth/react";
import Footer from "@/components/layout/Footer";
import AnnouncementsModal from "./AnnouncementsModal";
import YearSwitcher, { ArchivedYearGuard, type YearOption } from "./YearSwitcher";

const ANNOUNCEMENTS_ITEM = { href: null, label: "Ανακοινώσεις", icon: Megaphone };

const navItems = [
  ANNOUNCEMENTS_ITEM,
  { href: "/admin/calendar", label: "Ημερολόγιο", icon: CalendarDays },
  { href: "/admin/groups", label: "Τμήματα", icon: Layers },
  { href: "/admin/staff", label: "Διδάσκοντες", icon: UserSquare2 },
  { href: "/admin/students", label: "Μαθητές", icon: Users },
  { href: "/admin/files", label: "Αρχεία", icon: FolderOpen },
  { href: "/admin/exams", label: "Τέστ/Διαγωνίσματα", icon: ClipboardList },
  { href: "/admin/question-bank", label: "Τράπεζα Ερωτήσεων", icon: Library },
  { href: "/admin/theory-tests", label: "Τεστ Θεωρίας", icon: FileQuestion },
  { href: "/admin/evaluation", label: "Αξιολόγηση", icon: BarChart3 },
  { href: "/admin/blog", label: "Edu-Shots Blog", icon: FileText },
  { href: "/admin/success-stories", label: "Βαθμοί Πανελληνίων/Επιτυχόντες", icon: Trophy },
];

export default function AdminLayout({
  children,
  userName,
  role,
  years,
  selectedYearId,
  selectedYearName,
  yearLocked,
}: {
  children: React.ReactNode;
  userName: string;
  role: string;
  years: YearOption[];
  selectedYearId: string;
  selectedYearName: string;
  yearLocked: boolean;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 transform transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center px-6 h-16 border-b border-gray-700 bg-white">
          <Image
            src="/logo-x.jpg"
            alt="Φροντιστήριο Χριστακόγλου"
            width={400}
            height={40}
            className="h-15 w-auto"
            priority
          />
        </div>

        <nav className="px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            if (!item.href) {
              return (
                <button
                  key={item.label}
                  onClick={() => { setAnnouncementsOpen(true); setSidebarOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-gray-400 hover:bg-gray-800 hover:text-white"
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  {item.label}
                </button>
              );
            }
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                }`}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {item.label}
                {active && <ChevronRight className="w-4 h-4 ml-auto" />}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-4 left-0 right-0 px-3 space-y-1">
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-900/30 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Αποσύνδεση
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 lg:ml-64 flex flex-col">
        <header className="bg-white border-b border-gray-200 h-16 flex items-center px-4 lg:px-6 gap-4">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-500">
            <Menu className="w-6 h-6" />
          </button>
          <h2 className="font-semibold text-gray-900">Panel Διαχείρισης</h2>
          <YearSwitcher years={years} selectedId={selectedYearId} />
        </header>

        <motion.main
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex-1 p-4 lg:p-8"
        >
          {yearLocked && <ArchivedYearGuard yearName={selectedYearName} />}
          {children}
        </motion.main>

        <Footer />
      </div>

      <AnnouncementsModal open={announcementsOpen} onClose={() => setAnnouncementsOpen(false)} />
    </div>
  );
}
