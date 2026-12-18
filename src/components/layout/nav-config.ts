export interface NavItem {
  label: string;
  href: string;
  icon:
    | "LayoutGrid"
    | "Calendar"
    | "Mail"
    | "Users"
    | "Home"
    | "FileText"
    | "Heart"
    | "Store"
    | "MapPin";
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    items: [{ label: "Dashboard", href: "/", icon: "LayoutGrid" }],
  },
  {
    title: "SEKRETARIAT",
    items: [
      { label: "Agenda Kegiatan", href: "/agenda", icon: "Calendar" },
      { label: "Pengelolaan Surat", href: "/surat", icon: "Mail" },
      { label: "Data Pegawai", href: "/pegawai", icon: "Users" },
    ],
  },
  {
    title: "PEMERINTAHAN DAN PELAYANAN PUBLIK",
    items: [
      { label: "Data Penduduk", href: "/penduduk", icon: "Home" },
      {
        label: "Surat Keterangan Ahli Waris",
        href: "/ahli-waris",
        icon: "FileText",
      },
    ],
  },
  {
    title: "KESEJAHTERAAN RAKYAT DAN PEREKONOMIAN",
    items: [
      { label: "Data Kesejahteraan", href: "/kesejahteraan", icon: "Heart" },
      { label: "Data UMKM", href: "/umkm", icon: "Store" },
    ],
  },
  {
    title: "KETENTERAMAN, KETERTIBAN, DAN PEMBANGUNAN",
    items: [
      { label: "Data Infrastruktur", href: "/infrastruktur", icon: "MapPin" },
    ],
  },
];

export function resolvePageTitle(pathname: string): string {
  if (pathname === "/") return "Dashboard";
  if (pathname.startsWith("/akun")) return "Akun Pegawai";
  for (const group of SIDEBAR_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.href !== "/" && pathname.startsWith(item.href)) {
        return item.label;
      }
    }
  }
  return "Dashboard";
}
