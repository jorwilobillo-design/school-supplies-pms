import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, ClipboardList, Users, LogOut } from "lucide-react";
import { supabase } from "../supabase/supabaseClient";
import { useEffect, useState } from "react";

const links = [
  { label: "Overview", path: "/dashboard", Icon: LayoutDashboard },
  { label: "Products", path: "/inventory", Icon: ClipboardList },
  { label: "Users & Access", path: "/users", Icon: Users },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: "Account", avatar: "" });
  const [failedAvatar, setFailedAvatar] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!active || !user) return;
      setProfile({
        name: user.user_metadata?.full_name || user.email || "Account",
        avatar: user.user_metadata?.avatar_url || "",
      });
    });
    return () => { active = false; };
  }, []);

  async function handleLogout() {
    setSigningOut(true);
    setError("");
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      navigate("/login", { replace: true });
    } catch {
      setError("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  const initials = profile.name.trim().split(/\s+/).slice(0, 2)
    .map((part) => part[0]?.toUpperCase()).join("") || "H";

  return (
    <aside className="pms-sidebar">
      <nav className="pms-navigation" aria-label="Workspace">
        {links.map(({ label, path, Icon }) => (
          <NavLink key={path} to={path} className="pms-nav-link">
            <Icon size={19} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="pms-account">
        <div className="pms-profile">
          <span className="pms-avatar" aria-hidden="true">
            {profile.avatar && profile.avatar !== failedAvatar ? (
              <img src={profile.avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailedAvatar(profile.avatar)} />
            ) : initials}
          </span>
          <span className="pms-profile-name" title={profile.name}>{profile.name}</span>
        </div>
        {error && <p className="pms-error" role="alert">{error}</p>}
        <button className="pms-logout" type="button" onClick={handleLogout} disabled={signingOut}>
          <LogOut size={17} aria-hidden="true" /> {signingOut ? "Signing out…" : "Sign Out"}
        </button>
      </div>
    </aside>
  );
}
