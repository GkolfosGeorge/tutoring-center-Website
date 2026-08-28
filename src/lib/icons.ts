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
} from "lucide-react";

export const STROKE_WIDTH = 1.75;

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
  googleBusiness: Globe,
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
};
