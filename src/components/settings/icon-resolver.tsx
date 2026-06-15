import {
  DollarSign, ShieldCheck, Truck, Brain, Package, MapPin,
  CreditCard, Bell, Globe, Plug, Lock, ClipboardList, Settings,
  AlertTriangle, Percent, Clock, Hash, ToggleLeft, Type, Mail,
  Pencil, Eye, Search, ArrowRight, ChevronDown, ChevronUp,
  X, Loader2, ArrowLeft, User, Clock as ClockIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  "dollar-sign": DollarSign,
  "shield-check": ShieldCheck,
  truck: Truck,
  brain: Brain,
  package: Package,
  "map-pin": MapPin,
  "credit-card": CreditCard,
  bell: Bell,
  globe: Globe,
  plug: Plug,
  lock: Lock,
  "clipboard-list": ClipboardList,
  settings: Settings,
  "alert-triangle": AlertTriangle,
  percent: Percent,
  clock: Clock,
  hash: Hash,
  "toggle-left": ToggleLeft,
  type: Type,
  mail: Mail,
  pencil: Pencil,
  eye: Eye,
  search: Search,
  "arrow-right": ArrowRight,
  "chevron-down": ChevronDown,
  "chevron-up": ChevronUp,
  x: X,
  "loader-2": Loader2,
  "arrow-left": ArrowLeft,
  user: User,
};

export function resolveIcon(name: string): LucideIcon {
  return ICON_MAP[name] || Settings;
}
