export interface NavItem {
  label: string;
  href: string;
  icon:
    | "LayoutDashboard"
    | "Calendar"
    | "Mail"
    | "UserCheck"
    | "Users"
    | "FileCheck"
    | "HeartHandshake"
    | "Store"
    | "Building2"
    | "ShieldCheck";
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    title: "Utama",
    items: [
      { label: "Dashboard", href: "/", icon: "LayoutDashboard" },
    ],
  },
  {
    title: "Sekretariat",
    items: [
      { label: "Agenda & Pengingat", href: "/agenda", icon: "Calendar" },
      { label: "Pengelolaan Surat", href: "/surat", icon: "Mail" },
      { label: "Data Pegawai", href: "/pegawai", icon: "UserCheck" },
    ],
  },
  {
    title: "Pemerintahan & Layanan",
    items: [
      { label: "Data Penduduk", href: "/penduduk", icon: "Users" },
      { label: "Ahli Waris (SKAW)", href: "/ahli-waris", icon: "FileCheck" },
    ],
  },
  {
    title: "Kesejahteraan & Ekonomi",
    items: [
      { label: "Data Kesejahteraan", href: "/kesejahteraan", icon: "HeartHandshake" },
      { label: "Data UMKM", href: "/umkm", icon: "Store" },
    ],
  },
  {
    title: "Trantib & Pembangunan",
    items: [
      { label: "Data Infrastruktur", href: "/infrastruktur", icon: "Building2" },
    ],
  },
  {
    title: "Pengaturan",
    items: [
      { label: "Akun Pegawai", href: "/akun", icon: "ShieldCheck" },
    ],
  },
];

export function resolvePageTitle(pathname: string): string {
  if (pathname === "/") return "Dashboard";
  for (const group of SIDEBAR_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.href !== "/" && pathname.startsWith(item.href)) {
        return item.label;
      }
    }
  }
  return "SADEKA";
}
