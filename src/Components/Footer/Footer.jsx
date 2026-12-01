import './Footer.css';

// Site footer, with attribution for the data source.
const Footer = () => (
  <footer className="footer">
    {/* Derived from the clock so the notice does not silently go stale. */}
    <p>Copyright © {new Date().getFullYear()}, Crypto Tracker - All Rights Reserved.</p>
    <p className="footer-credit">
      Market data by{' '}
      <a href="https://www.coingecko.com" target="_blank" rel="noreferrer noopener">
        CoinGecko
      </a>
    </p>
  </footer>
);

export default Footer;
