import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="pms-header">
      <Link className="pms-brand" to="/dashboard">
        <img src="/logo.png" width="38" height="38" alt="" />
        <span><strong>HopePMS</strong><small>School supplies</small></span>
      </Link>
    </header>
  );
}
