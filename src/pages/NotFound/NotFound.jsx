import { Link } from 'react-router-dom';
import './NotFound.css';

// Catch-all route.
const NotFound = () => (
  <div className="not-found">
    <h1>404</h1>
    <p>We could not find that page.</p>
    <Link to="/">Back to market list</Link>
  </div>
);

export default NotFound;
