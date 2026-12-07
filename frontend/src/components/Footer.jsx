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

      <span>
        © {new Date().getFullYear()} BCCUC. All rights reserved.
      </span>
    </footer>
  )
}

export default Footer