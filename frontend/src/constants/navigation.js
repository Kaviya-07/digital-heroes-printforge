
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Layers,
  Palette,
  FileCheck,
  Printer,
  Users,
  Image,
  BarChart3,
  Archive,
  Settings,
  Receipt,
  FileSpreadsheet,
} from "lucide-react";

export const divisions = [
  {
    name: "Labels & Stickers",
    slug: "labels-stickers",
  },
  {
    name: "Race & Event Numbers",
    slug: "race-event-numbers",
  },
  {
    name: "MTB Boards",
    slug: "mtb-boards",
  },
  {
    name: "Stamps",
    slug: "stamps",
  },
  {
    name: "Trophies",
    slug: "trophies",
  },
  {
    name: "Laser-Cut Products",
    slug: "laser-cut-products",
  },
];

export const publicNavigation = [
  { label: "Home", path: "/" },
  { label: "Products", path: "/products" },
  { label: "Gallery", path: "/gallery" },
  { label: "About Us", path: "/about" },
  { label: "Contact", path: "/contact" },
];

export const adminNavigation = [
  {
    group: "Overview",
    items: [
      {
        label: "Dashboard",
        path: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    group: "Sales & Orders",
    items: [
      {
        label: "Orders",
        path: "/admin/orders",
        icon: ShoppingBag,
      },
      {
        label: "Quotations",
        path: "/admin/quotes",
        icon: Receipt,
      },
      {
        label: "Customers",
        path: "/admin/customers",
        icon: Users,
      },
    ],
  },
  {
    group: "Catalogue",
    items: [
      {
        label: "Products",
        path: "/admin/products",
        icon: Package,
      },
      {
        label: "Divisions",
        path: "/admin/divisions",
        icon: Layers,
      },
      {
        label: "Templates",
        path: "/admin/templates",
        icon: Palette,
      },
      {
        label: "Gallery",
        path: "/admin/gallery",
        icon: Image,
      },
    ],
  },
  {
    group: "Production",
    items: [
      {
        label: "Artwork & Proofs",
        path: "/admin/proofs",
        icon: FileCheck,
      },
      {
        label: "Variable Data",
        path: "/admin/variable-data",
        icon: FileSpreadsheet,
      },
      {
        label: "Production Jobs",
        path: "/admin/production",
        icon: Printer,
      },
    ],
  },
  {
    group: "Management",
    items: [
      {
        label: "Reports",
        path: "/admin/reports",
        icon: BarChart3,
      },
      {
        label: "Archive",
        path: "/admin/archive",
        icon: Archive,
      },
      {
        label: "Settings",
        path: "/admin/settings",
        icon: Settings,
      },
    ],
  },
];
