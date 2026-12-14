import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight, Search, X, LayoutGrid, Smartphone, Shirt, Sofa, BookOpen, Sparkles, Dumbbell, ToyBrick,
  ShoppingBasket, ShieldCheck, Bot, Zap, RefreshCw,
} from "lucide-react";
import { asyncgetproducts } from "../store/actions/productsAction";
import ProductCard from "../components/ProductCard";
import useMagnetic from "../hooks/useMagnetic";
import { scrollToEl } from "../lib/scroll";
import "./Home.css";

gsap.registerPlugin(ScrollTrigger);

const HeroScene = lazy(() => import("../components/HeroScene"));

const CATEGORY_ICONS = {
  All: LayoutGrid, Electronics: Smartphone, Fashion: Shirt, Home: Sofa, Books: BookOpen,
  Beauty: Sparkles, Sports: Dumbbell, Toys: ToyBrick, Grocery: ShoppingBasket,
};
const CATEGORY_ORDER = ["Electronics", "Fashion", "Home", "Books", "Beauty", "Sports", "Toys", "Grocery"];

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A – Z" },
];

const splitWords = (text) =>
  text.split(" ").map((word, i) => (
    <span className="hero-word" key={i}>
      <span className="hero-word-inner">{word}&nbsp;</span>
    </span>
  ));

function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");

  const rootRef = useRef(null);
  const gridRef = useRef(null);
  const ctaRef = useRef(null);
  const countRef = useRef(null);
  useMagnetic(ctaRef, 0.25);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const res = await asyncgetproducts();
    setProducts(Array.isArray(res) ? res : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await asyncgetproducts();
      if (cancelled) return;
      setProducts(Array.isArray(res) ? res : []);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  // Categories that actually exist in the catalogue
  const categories = useMemo(() => {
    const present = new Set(products.map((p) => p.category).filter(Boolean));
    const ordered = CATEGORY_ORDER.filter((c) => present.has(c));
    const extra = [...present].filter((c) => !CATEGORY_ORDER.includes(c)).sort();
    return ["All", ...ordered, ...extra];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== "All") list = list.filter((p) => p.category === selectedCategory);
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        p.title?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q));
      list.sort((a, b) => {
        const at = a.title?.toLowerCase() || "";
        const bt = b.title?.toLowerCase() || "";
        return Number(bt.startsWith(q)) - Number(at.startsWith(q));
      });
    }
    if (sortBy === "price-asc") list.sort((a, b) => a.price.amount - b.price.amount);
    else if (sortBy === "price-desc") list.sort((a, b) => b.price.amount - a.price.amount);
    else if (sortBy === "name") list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Hero intro timeline
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from(".hero-eyebrow", { y: 20, opacity: 0, duration: 0.7 })
        .from(".hero-word-inner", { yPercent: 110, rotate: 4, duration: 1, stagger: 0.07 }, "-=0.4")
        .from(".hero-sub", { y: 24, opacity: 0, duration: 0.8 }, "-=0.55")
        .from(".hero-actions > *", { y: 24, opacity: 0, duration: 0.7, stagger: 0.1 }, "-=0.55")
        .from(".hero-trust li", { y: 16, opacity: 0, duration: 0.6, stagger: 0.08 }, "-=0.5")
        .from(".hero-scene-wrap", { opacity: 0, duration: 1.2, ease: "power2.out" }, 0.2);
      gsap.to(".hero-copy", {
        yPercent: -8, opacity: 0.35, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  // Count-up for the product counter in the section header
  useEffect(() => {
    const el = countRef.current;
    if (!el || loading) return undefined;
    const obj = { n: Number(el.dataset.prev || 0) };
    const tween = gsap.to(obj, {
      n: filteredProducts.length, duration: 0.8, ease: "power2.out",
      onUpdate: () => { el.textContent = Math.round(obj.n); },
      onComplete: () => { el.dataset.prev = filteredProducts.length; },
    });
    return () => tween.kill();
  }, [filteredProducts.length, loading]);

  // Staggered reveal for the product grid (re-runs when the list changes)
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || loading) return undefined;
    const cards = grid.querySelectorAll(".pc-card");
    if (!cards.length) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const ctx = gsap.context(() => {
      gsap.set(cards, { opacity: 0, y: 50, scale: 0.94 });
      ScrollTrigger.batch(cards, {
        start: "top 92%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.08, ease: "power3.out", overwrite: true, clearProps: "opacity,scale" }),
      });
    }, grid);
    const refresh = setTimeout(() => ScrollTrigger.refresh(), 100);
    return () => { clearTimeout(refresh); ctx.revert(); };
  }, [filteredProducts, loading]);

  const clearAll = () => { setSearchQuery(""); setSelectedCategory("All"); setSortBy("featured"); };
  const hasFilters = searchQuery || selectedCategory !== "All";

  return (
    <div className="home-container" ref={rootRef}>
      {/* ───────── Hero ───────── */}
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-eyebrow"><Zap size={14} /> A stellar marketplace</span>
          <h1 className="hero-title">
            {splitWords("Discover products that are")}
            <span className="hero-word"><span className="hero-word-inner gradient-text">out&nbsp;of&nbsp;this&nbsp;world.</span></span>
          </h1>
          <p className="hero-sub">
            Electronics, fashion, home, books and more – hand-picked, fairly priced and delivered to your orbit.
            Ask our AI shopping buddy and check out securely in seconds.
          </p>
          <div className="hero-actions">
            <button
              ref={ctaRef}
              className="btn-primary"
              onClick={() => scrollToEl(document.getElementById("products"), -90)}
            >
              Explore products <ArrowRight size={18} />
            </button>
            <Link to="/sell" className="btn-secondary">Sell on SuperNOVA</Link>
          </div>
          <ul className="hero-trust">
            <li><ShieldCheck size={16} /> Secure Razorpay checkout</li>
            <li><Bot size={16} /> AI shopping buddy</li>
            <li><Zap size={16} /> Live order tracking</li>
          </ul>
        </div>
        <div className="hero-scene-wrap">
          <Suspense fallback={null}><HeroScene /></Suspense>
        </div>
        <button className="scroll-cue" aria-label="Scroll to products" onClick={() => scrollToEl(document.getElementById("products"), -90)}>
          <span />
        </button>
      </section>

      {/* ───────── Category marquee ───────── */}
      {categories.length > 1 && (
        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[...categories.slice(1), ...categories.slice(1), ...categories.slice(1), ...categories.slice(1)].map((c, i) => (
              <span key={i}>{c}<i>✦</i></span>
            ))}
          </div>
        </div>
      )}

      {/* ───────── Catalogue ───────── */}
      <section className="catalogue" id="products">
        <div className="section-head">
          <div>
            <h2>The catalogue</h2>
            <p className="products-count">
              <strong ref={countRef}>{filteredProducts.length}</strong>{" "}
              {filteredProducts.length === 1 ? "product" : "products"}
              {selectedCategory !== "All" && <> in {selectedCategory}</>}
            </p>
          </div>

          <div className="toolbar">
            <label className="search-bar">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Search products…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
                aria-label="Search products"
              />
              {searchQuery && (
                <button className="clear-search-btn" onClick={() => setSearchQuery("")} type="button" aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
            </label>
            <select className="sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort products">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className="category-chips" role="tablist" aria-label="Categories">
          {categories.map((category) => {
            const Icon = CATEGORY_ICONS[category] || LayoutGrid;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={selectedCategory === category}
                className={`category-chip${selectedCategory === category ? " active" : ""}`}
                onClick={() => setSelectedCategory(category)}
                type="button"
              >
                <Icon size={15} /> {category}
              </button>
            );
          })}
        </div>

        <div className="home-page-product-container">
          {loading ? (
            <div className="skeleton-grid">
              {Array.from({ length: 8 }).map((_, i) => <div className="skeleton-card" key={i} />)}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="home-empty">
              <div className="home-empty-icon"><Search size={34} /></div>
              <h3>{products.length === 0 ? "The shelves are empty" : "No products found"}</h3>
              <p>
                {products.length === 0
                  ? "We couldn't load the catalogue right now. Please try again."
                  : "Try adjusting your search or filters."}
              </p>
              {products.length === 0 ? (
                <button className="clear-filters-btn" onClick={fetchProducts} type="button"><RefreshCw size={15} /> Retry</button>
              ) : hasFilters && (
                <button className="clear-filters-btn" onClick={clearAll} type="button">Clear filters</button>
              )}
            </div>
          ) : (
            <div className="home-page-products" ref={gridRef}>
              {filteredProducts.map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Home;
