import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase, SUPER_ADMIN_EMAIL, ADMIN_EMAILS } from "../supabase/supabaseClient.js";
import { Package, Boxes, History, ShieldCheck, X } from "lucide-react";

import "./AuthLanding.css";

const features = [
  { Icon: Package, title: "Products", description: "Organize school supplies in one catalog." },
  { Icon: Boxes, title: "Inventory", description: "Monitor stock levels and low-stock items." },
  { Icon: History, title: "Price History", description: "Review previous product prices." },
  { Icon: ShieldCheck, title: "Users & Access", description: "Manage who can update inventory." },
];

const registrationFields = [
  ["firstname", "First name", "text", "given-name"],
  ["lastname", "Last name", "text", "family-name"],
  ["username", "Username", "text", "username"],
  ["email", "Email address", "email", "email"],
  ["password", "Password", "password", "new-password"],
  ["confirmPassword", "Confirm password", "password", "new-password"],
];

function FeatureCards() {
  return features.map(({ Icon, title, description }) => (
    <article className="hope-feature" key={title}>
      <span className="hope-feature-icon"><Icon size={20} aria-hidden="true" /></span>
      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  ));
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const dialogRef = useRef(null);
  const isRegister = pathname === "/register";
  const showDialog = pathname === "/login" || isRegister;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (showDialog && dialog && !dialog.open) dialog.showModal();
  }, [showDialog]);
  const [selectedPortal, setSelectedPortal] = useState("USER");
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState("");
  const [regData, setRegData] = useState({
    firstname: "",
    lastname: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const isAdminTab = selectedPortal === "ADMIN";

  const getAuthorizedRole = (email) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase()) return "SUPERADMIN";
    if (ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(cleanEmail)) return "ADMIN";
    return "USER";
  };

  const verifyAndEnter = async (user) => {
    const userEmail = (user.email || "").toLowerCase();
    const hardcodedRole = getAuthorizedRole(userEmail);

    const { data: appUser } = await supabase
      .from("app_user")
      .select("user_type")
      .ilike("userid", userEmail)
      .maybeSingle();

    const dbRole = (appUser?.user_type || "USER").toUpperCase();
    const hasAdminPrivileges =
      hardcodedRole === "SUPERADMIN" ||
      hardcodedRole === "ADMIN" ||
      dbRole === "ADMIN" ||
      dbRole === "SUPERADMIN";

    if (selectedPortal === "ADMIN" && !hasAdminPrivileges) {
      await supabase.auth.signOut();
      localStorage.removeItem("active_role");
      throw new Error("Access Denied: This account is not registered as an Admin.");
    }

    const resolvedRole =
      hardcodedRole === "SUPERADMIN" || dbRole === "SUPERADMIN"
        ? "SUPERADMIN"
        : hasAdminPrivileges
        ? "ADMIN"
        : "USER";

    localStorage.setItem("active_role", resolvedRole);
    localStorage.setItem("active_portal", selectedPortal);
    navigate("/dashboard", { replace: true });
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg("");

      let loginEmail = emailOrUsername.trim();

      if (!loginEmail.includes("@")) {
        const { data: matchedUser } = await supabase
          .from("app_user")
          .select("userid")
          .ilike("username", loginEmail)
          .maybeSingle();

        if (!matchedUser?.userid) {
          throw new Error("Username not found. Please try your email address.");
        }
        loginEmail = matchedUser.userid;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (error) throw error;
      if (data?.user) {
        await verifyAndEnter(data.user);
      }
    } catch (err) {
      setErrorMsg(err.message || "Invalid login credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (fromRegisterModal = false) => {
    try {
      if (fromRegisterModal) {
        setRegLoading(true);
        setRegError("");
      } else {
        setLoading(true);
        setErrorMsg("");
      }

      localStorage.setItem("intended_portal", selectedPortal);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: "select_account" },
        },
      });

      if (error) throw error;
    } catch (err) {
      if (fromRegisterModal) {
        setRegError(err.message);
        setRegLoading(false);
      } else {
        setErrorMsg(err.message);
        setLoading(false);
      }
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError("");
    setRegSuccess("");

    if (regData.password !== regData.confirmPassword) {
      setRegError("Password and Confirm Password do not match.");
      return;
    }

    const cleanEmail = regData.email.trim().toLowerCase();
    const authorizedRole = getAuthorizedRole(cleanEmail);

    if (isAdminTab && authorizedRole === "USER") {
      setRegError("Unauthorized Admin Email: This email is not on the authorized Admins list.");
      return;
    }

    try {
      setRegLoading(true);

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: regData.password,
        options: {
          data: {
            full_name: `${regData.firstname.trim()} ${regData.lastname.trim()}`.trim(),
            username: regData.username.trim(),
          },
        },
      });

      if (error) throw error;

      const finalRole = isAdminTab ? authorizedRole : authorizedRole !== "USER" ? authorizedRole : "USER";

      await supabase.from("app_user").upsert(
        {
          userid: cleanEmail,
          username: regData.username.trim(),
          firstname: regData.firstname.trim(),
          lastname: regData.lastname.trim(),
          user_type: finalRole,
          record_status: "ACTIVE",
          stamp: `REGISTERED VIA ${selectedPortal} PORTAL ON ${new Date().toLocaleString()}`,
        },
        { onConflict: "userid" }
      );

      if (data?.session) {
        localStorage.setItem("active_role", finalRole);
        localStorage.setItem("active_portal", selectedPortal);
        navigate("/dashboard", { replace: true });
      } else {
        setRegSuccess(
          `Account created as ${finalRole}! You can now sign in (or check your email for a confirmation link).`
        );
        setEmailOrUsername(cleanEmail);
      }
    } catch (err) {
      setRegError(err.message || "Registration failed.");
    } finally {
      setRegLoading(false);
    }
  };

  const busy = loading || regLoading;
  const googleIcon = (
    <img
      src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
      width="18"
      height="18"
      alt=""
    />
  );

  return (
    <div className="hope-landing">
      <header className="hope-header">
        <nav className="hope-nav" aria-label="Main navigation">
          <Link className="hope-brand" to="/">
            <img src="/logo.png" alt="" width="42" height="42" />
            Hope, Inc. PMS
          </Link>
          <div className="hope-actions">
            <Link className="hope-button hope-plain" to="/login">Sign In</Link>
            <Link className="hope-button hope-primary" to="/register">Register</Link>
          </div>
        </nav>
      </header>

      <main className="hope-main">
        <section className="hope-hero" aria-labelledby="hope-heading">
          <div className="hope-intro">
            <h1 id="hope-heading">School supplies, <span>in order.</span></h1>
            <p>Manage the product catalog, monitor inventory, and find past prices in the HopePMS workspace.</p>
            <div className="hope-actions">
              <Link className="hope-button hope-primary" to="/login">Sign In to Dashboard</Link>
              <Link className="hope-button hope-secondary" to="/register">Register</Link>
            </div>
          </div>
          <section className="hope-dashboard" aria-labelledby="hope-preview-heading">
            <h2 id="hope-preview-heading">HopePMS Dashboard</h2>
            <div className="hope-preview-grid"><FeatureCards /></div>
            <div className="hope-preview-caption">Product management workspace</div>
          </section>
        </section>
      </main>

      {showDialog && (
        <dialog
          ref={dialogRef}
          className="hope-dialog"
          aria-labelledby="hope-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!busy) navigate("/", { replace: true });
          }}
        >
          <button
            className="hope-close"
            type="button"
            aria-label="Close account dialog"
            disabled={busy}
            onClick={() => navigate("/", { replace: true })}
          >
            <X size={20} aria-hidden="true" />
          </button>
          <div className="hope-dialog-brand">
            <img src="/logo.png" alt="" width="30" height="30" />
            <span>HopePMS</span>
          </div>
          <h2 id="hope-dialog-title">{isRegister ? "Create your account" : "Welcome back"}</h2>
          <p className="hope-subtitle">{isRegister ? "Register for HopePMS." : "Sign in to your HopePMS account."}</p>

          <fieldset className="hope-portals" disabled={busy}>
            <legend>Account portal</legend>
            {["USER", "ADMIN"].map((portal) => (
              <button
                key={portal}
                type="button"
                aria-pressed={selectedPortal === portal}
                onClick={() => {
                  setSelectedPortal(portal);
                  setErrorMsg("");
                  setRegError("");
                }}
              >
                {portal === "USER" ? "User" : "Admin"}
              </button>
            ))}
          </fieldset>

          {isRegister ? (
            <>
              {regError && <p role="alert" className="hope-error">{regError}</p>}
              {regSuccess && <p role="status" className="hope-success">{regSuccess}</p>}
              <form className="hope-form" onSubmit={handleRegisterSubmit}>
                <div className="hope-fields">
                  {registrationFields.map(([key, label, type, autoComplete]) => (
                    <label key={key} className={key === "username" || key === "email" ? "hope-full" : undefined}>
                      {label}
                      <input
                        type={type}
                        autoComplete={autoComplete}
                        required
                        minLength={type === "password" ? 6 : undefined}
                        value={regData[key]}
                        onChange={(event) => setRegData({ ...regData, [key]: event.target.value })}
                        disabled={busy}
                      />
                    </label>
                  ))}
                </div>
                <button className="hope-button hope-primary" type="submit" disabled={busy}>
                  {regLoading ? "Please wait…" : isAdminTab ? "Register Admin" : "Create Account"}
                </button>
              </form>
            </>
          ) : (
            <>
              {errorMsg && <p role="alert" className="hope-error">{errorMsg}</p>}
              <form className="hope-form" onSubmit={handlePasswordLogin}>
                <label>
                  Email or username
                  <input
                    type="text"
                    autoComplete="username"
                    required
                    value={emailOrUsername}
                    onChange={(event) => setEmailOrUsername(event.target.value)}
                    disabled={busy}
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={busy}
                  />
                </label>
                <button className="hope-button hope-primary" type="submit" disabled={busy}>
                  {loading ? "Please wait…" : "Sign In"}
                </button>
              </form>
            </>
          )}

          <div className="hope-divider">or</div>
          <button
            className="hope-button hope-secondary hope-google"
            type="button"
            onClick={() => handleGoogleLogin(isRegister)}
            disabled={busy}
          >
            {googleIcon} Continue with Google
          </button>
          <p className="hope-switch">
            {isRegister ? "Already have an account? " : "Need an account? "}
            {busy ? null : <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Register"}</Link>}
          </p>
        </dialog>
      )}
      <footer className="hope-footer">Hope, Inc. Product Management System</footer>
    </div>
  );
}
