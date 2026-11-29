import { useState } from "react";

import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  Layers,
  Search,
  ShoppingCart,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

import AuthActions from "../auth/AuthActions";

const navigation = [
  { label: "Home", path: "/" },
  { label: "Products", path: "/products" },
  { label: "Gallery", path: "/gallery" },
  { label: "About Us", path: "/about" },
  { label: "Contact", path: "/contact" },
];

const divisions = [
  {
    label: "Labels & Stickers",
    slug: "labels-stickers",
  },
  {
    label: "Race & Event Numbers",
    slug: "race-event-numbers",
  },
  {
    label: "MTB Boards",
    slug: "mtb-boards",
  },
  {
    label: "Stamps",
    slug: "stamps",
  },
  {
    label: "Trophies",
    slug: "trophies",
  },
  {
    label: "Laser-Cut Products",
    slug: "laser-cut-products",
  },
];

export default function Header() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  function handleSearch(event) {
    event.preventDefault();

    if (!search.trim()) return;

    navigate(
      `/products?search=${encodeURIComponent(search.trim())}`
    );

    setSearch("");
    setSearchOpen(false);
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40
      border-b border-line bg-white">

      <div className="bg-primary px-4 py-2
        text-center text-xs text-white">
        Professional printing. Personalised for you.
      </div>

      <div className="page-container flex h-18
        items-center justify-between gap-5">

        <Link
          to="/"
          className="flex shrink-0 items-center gap-2"
        >
          <div className="flex h-10 w-10 items-center
            justify-center rounded-lg bg-primary text-white">
            <Layers size={23} />
          </div>

          <span className="text-xl font-bold
            tracking-tight text-primary">
            PrintForge<span className="text-accent">.</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `text-sm font-medium transition ${
                  isActive
                    ? "text-accent"
                    : "text-muted hover:text-primary"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            aria-label="Search products"
            onClick={() => setSearchOpen(!searchOpen)}
            className="text-ink hover:text-accent"
          >
            <Search size={21} />
          </button>

          <div className="hidden sm:block">
            <AuthActions />
          </div>

          <Link
            to="/cart"
            aria-label="Shopping cart"
            className="text-ink hover:text-accent"
          >
            <ShoppingCart size={21} />
          </Link>

          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden"
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-line">
          <form
            onSubmit={handleSearch}
            className="page-container flex gap-3 py-3"
          >
            <input
              autoFocus
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search printing products..."
              className="min-w-0 flex-1 rounded-lg
                border border-line px-4 py-3 outline-none
                focus:border-accent"
            />

            <button
              type="submit"
              className="rounded-lg bg-primary
                px-5 text-white"
            >
              Search
            </button>
          </form>
        </div>
      )}

      <div className="hidden border-t border-line
        bg-background lg:block">
        <nav className="page-container flex
          items-center justify-center gap-8 py-3">

          {divisions.map((division) => (
            <Link
              key={division.slug}
              to={`/products?division=${division.slug}`}
              className="text-xs font-medium
                text-muted hover:text-accent"
            >
              {division.label}
            </Link>
          ))}
        </nav>
      </div>

      {menuOpen && (
        <div className="max-h-[70vh] overflow-y-auto
          border-t border-line bg-white lg:hidden">

          <div className="page-container space-y-4 py-5">
            <div className="border-b border-line pb-4">
              <AuthActions showName />
            </div>

            {navigation.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className="flex items-center
                  justify-between py-2 text-sm font-medium"
              >
                {item.label}
                <ChevronRight size={16} />
              </Link>
            ))}

            <div className="border-t border-line pt-4">
              <p className="mb-3 text-xs font-semibold
                uppercase tracking-wider text-muted">
                Product divisions
              </p>

              {divisions.map((division) => (
                <Link
                  key={division.slug}
                  to={`/products?division=${division.slug}`}
                  onClick={() => setMenuOpen(false)}
                  className="block py-2 text-sm text-muted
                    hover:text-accent"
                >
                  {division.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}