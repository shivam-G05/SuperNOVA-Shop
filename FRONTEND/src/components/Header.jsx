import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { gsap } from "gsap";
import { ShoppingCart, PackageSearch, LayoutDashboard, Store, UserRound, LogIn, UserPlus, Home } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Header.css";

const NavItem = ({ to, icon: Icon, children, onClick, end }) => (
  <NavLink to={to} end={end} onClick={onClick} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
    {Icon && <Icon size={16} strokeWidth={2.2} />}
    <span>{children}</span>
  </NavLink>
);

const Header = () => {
  const { user, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef(null);
  const isSeller = user?.role === "seller";

  const closeMenu = () => setMenuOpen(false);

  // Glass effect once the page is scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Entrance animation
  useEffect(() => {
    if (!headerRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(".brand, .nav-link, .header-actions > *", {
        y: -18, opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.05, delay: 0.1,
      });
    }, headerRef);
    return () => ctx.revert();
  }, []);

  // Lock body scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  return (
    <header className={`header${scrolled ? " scrolled" : ""}`} ref={headerRef}>
      <div className="header-inner">
        <Link to="/" className="brand" onClick={closeMenu} aria-label="SuperNOVA Shop home">
          <span className="brand-star" aria-hidden="true">
            <svg viewBox="0 0 64 64"><path d="M32 4l7 21 21 7-21 7-7 21-7-21-21-7 21-7z" fill="url(#bg)" /><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#a855f7" /></linearGradient></defs></svg>
          </span>
          <span className="brand-text">Super<b>NOVA</b></span>
        </Link>

        <nav className={`nav${menuOpen ? " nav-open" : ""}`} aria-label="Main navigation">
          <NavItem to="/" end icon={Home} onClick={closeMenu}>Home</NavItem>
          <NavItem to="/cart" icon={ShoppingCart} onClick={closeMenu}>Cart</NavItem>
          <NavItem to="/order" icon={PackageSearch} onClick={closeMenu}>Orders</NavItem>
          {isSeller && (
            <>
              <NavItem to="/seller/dashboard" icon={LayoutDashboard} onClick={closeMenu}>Dashboard</NavItem>
              <NavItem to="/sell" icon={Store} onClick={closeMenu}>Sell</NavItem>
            </>
          )}
          {!loading && !user && (
            <div className="nav-auth-mobile">
              <NavItem to="/login" icon={LogIn} onClick={closeMenu}>Login</NavItem>
              <NavItem to="/register" icon={UserPlus} onClick={closeMenu}>Register</NavItem>
            </div>
          )}
        </nav>

        <div className="header-actions">
          {!loading && !user && (
            <>
              <Link to="/login" className="btn-ghost">Login</Link>
              <Link to="/register" className="btn-glow">Get started</Link>
            </>
          )}
          {user && (
            <Link to="/profile" className="profile-icon-link" aria-label="Profile" title={user.username || "Profile"}>
              <UserRound size={20} />
            </Link>
          )}
          <button
            className={`hamburger-btn${menuOpen ? " is-open" : ""}`}
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span className="hamburger-line" />
            <span className="hamburger-line" />
            <span className="hamburger-line" />
          </button>
        </div>
      </div>

      {menuOpen && <div className="menu-overlay" onClick={closeMenu} />}
    </header>
  );
};

export default Header;
