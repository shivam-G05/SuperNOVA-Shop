import { Link } from "react-router-dom";
import { Github, Twitter, Linkedin } from "lucide-react";
import "./Footer.css";

const Footer = () => (
  <footer className="footer">
    <div className="footer-inner">
      <div className="footer-brand">
        <Link to="/" className="footer-logo">Super<b>NOVA</b></Link>
        <p>A stellar marketplace built with React, Node.js microservices and a lot of caffeine.</p>
        <div className="social-links">
          <a href="https://github.com/shivam-G05" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="GitHub"><Github size={18} /></a>
          <a href="https://x.com/shivamgoel72747" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="X / Twitter"><Twitter size={18} /></a>
          <a href="https://www.linkedin.com/in/shivam-goel-6236432a8/" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="LinkedIn"><Linkedin size={18} /></a>
        </div>
      </div>

      <nav className="footer-col" aria-label="Shop">
        <h4>Shop</h4>
        <Link to="/">All products</Link>
        <Link to="/cart">Cart</Link>
        <Link to="/order">My orders</Link>
      </nav>

      <nav className="footer-col" aria-label="Account">
        <h4>Account</h4>
        <Link to="/login">Login</Link>
        <Link to="/register">Register</Link>
        <Link to="/profile">Profile</Link>
        <Link to="/sell">Sell on SuperNOVA</Link>
      </nav>
    </div>

    <div className="footer-bottom">
      <p>&copy; {new Date().getFullYear()} SuperNOVA Shop. All rights reserved.</p>
      <p className="footer-credit">Crafted by <a href="https://github.com/shivam-G05" target="_blank" rel="noopener noreferrer">Shivam</a></p>
    </div>
  </footer>
);

export default Footer;
