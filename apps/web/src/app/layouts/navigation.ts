import {
  BookOpen,
  Building2,
  CircleHelp,
  Home,
  Image,
  LayoutDashboard,
  ScrollText,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Ativo só na rota exata. */
  end?: boolean;
};

export const mainNavigation: NavItem[] = [
  { label: "Início", to: "/feed", icon: Home },
  { label: "Publicações", to: "/posts", icon: Image },
  { label: "Quiz", to: "/quizzes", icon: CircleHelp },
  { label: "Ranking", to: "/ranking", icon: Trophy },
  { label: "Recitativos", to: "/recitatives", icon: BookOpen },
];

export const adminNavigation: NavItem[] = [
  { label: "Visão geral", to: "/admin", icon: LayoutDashboard, end: true },
  { label: "Pessoas", to: "/admin/people", icon: Users },
  { label: "Contas", to: "/admin/users", icon: UserCog },
  { label: "Congregações", to: "/admin/congregations", icon: Building2 },
  {
    label: "Autorizações",
    to: "/admin/image-authorizations",
    icon: ShieldCheck,
  },
  { label: "Auditoria", to: "/admin/audit", icon: ScrollText },
];

/** Itens fixos da barra inferior no celular; o resto fica em "Mais". */
export const mobilePrimaryNavigation = mainNavigation.slice(0, 4);
