import "./App.css";
import { useLayoutEffect, useRef } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { gsap } from "gsap";
import { AuthProvider } from "./context/AuthContext";
import SpaceBackground from "./components/SpaceBackground";
import SmoothScroll from "./components/SmoothScroll";
import Footer from "./components/Footer";
import AIBuddy from "./components/AIBuddy";
import Header from "./components/Header";
import SellerDashboard from "./pages/SellerDashboard";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Profile from "./pages/Profile";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import PaymentIntegration from "./pages/PaymentIntegration";
import SellProducts from "./pages/SellProducts";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./pages/NotFound";
import { scrollToTop } from "./lib/scroll";

const HIDE_AI_BUDDY_ROUTES = ["/login", "/register", "/payment"];

function App() {
  const location = useLocation();
  const mainRef = useRef(null);

  const shouldHideAIBuddy = HIDE_AI_BUDDY_ROUTES.some((route) => location.pathname.startsWith(route));

  // Page transition: reset scroll + fade/slide the new page in
  useLayoutEffect(() => {
    scrollToTop(true);
    const el = mainRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const tween = gsap.fromTo(el, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.65, ease: "power3.out", clearProps: "transform,opacity" });
    return () => tween.kill();
  }, [location.pathname]);

  return (
    <AuthProvider>
      <SpaceBackground />
      <SmoothScroll />
      <Header />

      <main className="app-main" ref={mainRef}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/order" element={<Orders />} />
          <Route path="/order/:id" element={<OrderDetail />} />
          <Route path="/payment/:id" element={<PaymentIntegration />} />
          <Route path="/seller/dashboard" element={<ProtectedRoute><SellerDashboard /></ProtectedRoute>} />
          <Route path="/sell" element={<ProtectedRoute><SellProducts /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
      {!shouldHideAIBuddy && <AIBuddy />}
    </AuthProvider>
  );
}

export default App;
