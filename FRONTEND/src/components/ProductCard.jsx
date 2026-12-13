import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { formatPrice } from "../lib/format";
import "./ProductCard.css";

const PLACEHOLDER = "/placeholder.svg";

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const glareRef = useRef(null);

  const goToProduct = () => navigate(`/product/${product._id}`);

  // 3D tilt + glare that follows the pointer
  const handleMove = (e) => {
    if (e.pointerType === "touch") return;
    const el = cardRef.current;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    gsap.to(el, { rotationY: (px - 0.5) * 12, rotationX: (0.5 - py) * 12, transformPerspective: 900, duration: 0.4, ease: "power2.out", overwrite: "auto" });
    gsap.to(glareRef.current, { opacity: 1, background: `radial-gradient(260px circle at ${px * 100}% ${py * 100}%, rgba(255,255,255,0.18), transparent 60%)`, duration: 0.2, overwrite: "auto" });
  };
  const handleLeave = () => {
    gsap.to(cardRef.current, { rotationX: 0, rotationY: 0, duration: 0.7, ease: "elastic.out(1, 0.6)", overwrite: "auto" });
    gsap.to(glareRef.current, { opacity: 0, duration: 0.3 });
  };

  const imageUrl = product.images?.[0]?.url || PLACEHOLDER;
  const stock = Number(product.stock) || 0;
  const rating = product.reviews?.length
    ? product.reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / product.reviews.length
    : null;

  return (
    <article
      className="pc-card"
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={goToProduct}
      onKeyDown={(e) => { if (e.key === "Enter") goToProduct(); }}
      tabIndex={0}
      role="link"
      aria-label={`${product.title}, ${formatPrice(product.price?.amount, product.price?.currency)}`}
    >
      <div className="pc-image">
        <img
          src={imageUrl}
          alt={product.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => { if (!e.currentTarget.src.endsWith(PLACEHOLDER)) e.currentTarget.src = PLACEHOLDER; }}
        />
        {product.category && <span className="pc-category">{product.category}</span>}
        {stock > 0 && stock <= 5 && <div className="pc-badge pc-low">Only {stock} left</div>}
        {stock === 0 && <div className="pc-badge pc-out">Out of stock</div>}
      </div>

      <div className="pc-info">
        <h3 className="pc-title">{product.title}</h3>
        <p className="pc-desc">
          {product.description && product.description.length > 90
            ? `${product.description.substring(0, 90)}…`
            : product.description || "No description available"}
        </p>

        <div className="pc-footer">
          <div className="pc-price">
            <span className="pc-amount">{formatPrice(product.price?.amount, product.price?.currency)}</span>
            {rating !== null && <span className="pc-rating">★ {rating.toFixed(1)}</span>}
          </div>
          <button
            className="pc-view"
            onClick={(e) => { e.stopPropagation(); goToProduct(); }}
          >
            View
          </button>
        </div>
      </div>
      <div className="pc-glare" ref={glareRef} />
    </article>
  );
};

export default ProductCard;
