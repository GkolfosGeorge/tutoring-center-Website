// Central re-export point for the icons used across the redesigned public
// homepage/navbar. Kept in one file so the whole set can be swapped for a
// different icon library later without hunting through every component.
// All icons are used monochrome, line-style, in navy, at STROKE_WIDTH.
import {
  Landmark,
  ClipboardList,
  Calculator,
  Newspaper,
  Award,
  MonitorSmartphone,
  BookOpen,
  LayoutDashboard,
  Compass,
  ClipboardCheck,
  MapPin,
  Clock,
  Share2,
  Mail,
  Globe,
  ChevronDown,
  Menu,
  X,
  ArrowRight,
  Calendar,
  Building2,
  FlaskConical,
  Users,
  Laptop,
  FileText,
  Phone,
  Smartphone,
  Star,
  Bell,
} from "lucide-react";

export const STROKE_WIDTH = 1.75;

// lucide-react (v1.20.0) has no GitHub brand icon (see note on `facebook`
// below) — small inline SVG of the standard octocat mark, filled style
// (not stroke-based like the rest of the set, so `strokeWidth` doesn't apply).
function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.833.092-.647.35-1.088.636-1.338-2.221-.253-4.556-1.113-4.556-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.269 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.295 2.747-1.026 2.747-1.026.546 1.378.203 2.397.1 2.65.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .268.18.58.688.482A10.02 10.02 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

export const Icons = {
  vaseisScholes: Landmark,
  thematapPanelladikon: ClipboardList,
  ypologismosMorion: Calculator,
  news: Newspaper,
  quality: Award,
  techInfra: MonitorSmartphone,
  books: BookOpen,
  platform: LayoutDashboard,
  orientation: Compass,
  evaluation: ClipboardCheck,
  address: MapPin,
  hours: Clock,
  // lucide-react no longer ships brand/logo icons — Share2 stands in for
  // Facebook here until a real brand icon (e.g. via a small svg asset) is used.
  facebook: Share2,
  email: Mail,
  phone: Phone,
  mobile: Smartphone,
  googleBusiness: Globe,
  github: GithubIcon,
  chevronDown: ChevronDown,
  menu: Menu,
  close: X,
  arrowRight: ArrowRight,
  calendar: Calendar,
  spaces: Building2,
  materials: FlaskConical,
  smallGroups: Users,
  onlineLearning: Laptop,
  frequentTests: FileText,
  rating: Star,
  parentUpdates: Bell,
};
