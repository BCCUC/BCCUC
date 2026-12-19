import { Link } from 'react-router-dom'
import './Footer.css'

function Footer() {
  return (
    <footer className="bcc-footer">
      <Link to="/" className="bcc-brand" aria-label="BCCUC home">
        <span className="bcc-brand-mark" aria-hidden="true" />
        <span>BCCUC</span>
      </Link>

      <p>Cricket. Statistics. Competition.</p>

      <div className="bcc-footer-social">
        <span>Connect with us</span>
        <a
  href="https://www.instagram.com/bccuc._/"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Follow BCCUC on Instagram"
  className="bcc-instagram-link"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
  </svg>
</a>
      </div>

      <span>
        © {new Date().getFullYear()} BCCUC. All rights reserved.
      </span>
    </footer>
  )
}

export default Footer