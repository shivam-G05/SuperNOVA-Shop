import { Link } from "react-router-dom";
import "./NotFound.css";

const NotFound = () => (
  <div className="notfound-container">
    <h1 className="notfound-code gradient-text">404</h1>
    <h2>Lost in space</h2>
    <p>The page you are looking for drifted out of orbit.</p>
    <Link to="/" className="notfound-link">Take me home</Link>
  </div>
);

export default NotFound;
