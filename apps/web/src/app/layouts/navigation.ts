import {
  Bell,
  BookOpen,
  CalendarDays,
  Flag,
  Building2,
  CircleHelp,
  Clapperboard,
  Home,
  Image,
  LayoutDashboard,
  ScrollText,
  ShieldCheck,
  Trophy,
  UserPlus,
  UserCog,
  Vote,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Ativo só na rota exata. */
  end?: boolean;
  /** Qual contador mostrar ao lado do item. */
  badge?: "notifications" | "reports" | "invites";
};

export const mainNavigation: NavItem[] = [
  { label: "Início", to: "/feed", icon: Home },
  { label: "Publicações", to: "/posts", icon: Image },
  { label: "Quiz", to: "/quizzes", icon: CircleHelp },
  { label: "Ranking", to: "/ranking", icon: Trophy },
  { label: "Recitativos", to: "/recitatives", icon: BookOpen },
  { label: "Agenda", to: "/agenda", icon: CalendarDays },
  { label: "Enquetes", to: "/polls", icon: Vote },
  { label: "Vídeos", to: "/videos", icon: Clapperboard },
  {
    label: "Notificações",
    to: "/notifications",
    icon: Bell,
    badge: "notifications",
  },
];

export const adminNavigation: NavItem[] = [
  { label: "Visão geral", to: "/admin", icon: LayoutDashboard, end: true },
  { label: "Pessoas", to: "/admin/people", icon: Users },
  { label: "Contas", to: "/admin/users", icon: UserCog },
  { label: "Convites", to: "/admin/invites", icon: UserPlus, badge: "invites" },
  { label: "Congregações", to: "/admin/congregations", icon: Building2 },
  {
    label: "Autorizações",
    to: "/admin/image-authorizations",
    icon: ShieldCheck,
  },
  { label: "Moderação", to: "/admin/moderation", icon: Flag, badge: "reports" },
  { label: "Auditoria", to: "/admin/audit", icon: ScrollText },
];

/** Itens fixos da barra inferior no celular; o resto fica em "Mais". */
export const mobilePrimaryNavigation = mainNavigation.slice(0, 4);
