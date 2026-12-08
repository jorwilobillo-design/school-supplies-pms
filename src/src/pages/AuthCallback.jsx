import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, SUPER_ADMIN_EMAIL, ADMIN_EMAILS } from "../supabase/supabaseClient.js";

let activeCallbackPromise = null;

export default function AuthCallback() {
  const navigate = useNavigate();
  const [statusText, setStatusText] = useState("Signing you in...");

  useEffect(() => {
    let mounted = true;

    const resolveSessionOnce = async () => {
      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace("#", "?"));

      const errorDescription =
        params.get("error_description") || hashParams.get("error_description");
      if (errorDescription) {
        throw new Error(decodeURIComponent(errorDescription.replace(/\+/g, " ")));
      }

      // 1. Subukan agad kunin ang existing session
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) return session;

      // 2. Kung PKCE ?code= ang bumalik mula sa Google, i-exchange nang isang beses lang
      const code = params.get("code");
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && data?.session?.user) {
          return data.session;
        }
      }

      // 3. Hintayin ang SIGNED_IN event nang max 2.5 seconds
      return await new Promise((resolve) => {
        const timer = setTimeout(async () => {
          subscription?.unsubscribe();
          const { data: { session: retry } } = await supabase.auth.getSession();
          resolve(retry || null);
        }, 2500);

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (_event, newSession) => {
            if (newSession?.user) {
              clearTimeout(timer);
              subscription?.unsubscribe();
              resolve(newSession);
            }
          }
        );
      });
    };

    const run = async () => {
      try {
        if (!activeCallbackPromise) {
          activeCallbackPromise = resolveSessionOnce().finally(() => {
            activeCallbackPromise = null;
          });
        }

        const session = await activeCallbackPromise;

        if (!session?.user) {
          if (mounted) {
            setStatusText("No session found. Returning to login...");
            setTimeout(() => navigate("/login", { replace: true }), 1000);
          }
          return;
        }

        const userEmail = (session.user.email || "").toLowerCase();
        const intendedPortal = localStorage.getItem("intended_portal") || "USER";

        const isHardcodedSuper = userEmail === (SUPER_ADMIN_EMAIL || "").toLowerCase();
        const isHardcodedAdmin =
          Array.isArray(ADMIN_EMAILS) &&
          ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(userEmail);

        let resolvedRole = isHardcodedSuper
          ? "SUPERADMIN"
          : isHardcodedAdmin
          ? "ADMIN"
          : null;

        if (!resolvedRole) {
          const { data: appUser } = await supabase
            .from("app_user")
            .select("user_type")
            .ilike("userid", userEmail)
            .maybeSingle();

          const dbRole = (appUser?.user_type || "USER").toUpperCase();
          resolvedRole =
            dbRole === "SUPERADMIN"
              ? "SUPERADMIN"
              : dbRole === "ADMIN"
              ? "ADMIN"
              : "USER";
        }

        const hasAdminPrivileges =
          resolvedRole === "SUPERADMIN" || resolvedRole === "ADMIN";

        if (intendedPortal === "ADMIN" && !hasAdminPrivileges) {
          await supabase.auth.signOut();
          localStorage.removeItem("active_role");
          if (mounted) {
            setStatusText("Access Denied: This account is not registered as an Admin.");
            setTimeout(() => navigate("/login", { replace: true }), 1800);
          }
          return;
        }

        localStorage.setItem("active_role", resolvedRole);
        localStorage.setItem("active_portal", intendedPortal);

        if (mounted) {
          navigate("/dashboard", { replace: true });
        }
      } catch (err) {
        console.error("Auth Callback Error:", err);
        if (mounted) {
          setStatusText(`Login error: ${err.message}`);
          setTimeout(() => navigate("/login", { replace: true }), 2000);
        }
      }
    };

    run();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  return (
    <div style={containerStyle}>
      <div style={loadingWrapper}>
        <div style={spinnerOuter}>
          <div style={spinnerInner}></div>
          <img src="/logo.png" style={logoInSpinner} alt="HopeDB Logo" />
        </div>
        <div style={textWrapper}>
          <h2 style={titleStyle}>Verifying Account</h2>
          <p style={subtitleStyle}>{statusText}</p>
        </div>
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

const containerStyle = { minHeight: "100vh", width: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)", fontFamily: "'Segoe UI', sans-serif", textAlign: "center", padding: "20px" };
const loadingWrapper = { display: "flex", flexDirection: "column", alignItems: "center", gap: "32px" };
const spinnerOuter = { position: "relative", width: "100px", height: "100px" };
const spinnerInner = { width: "100px", height: "100px", borderRadius: "50%", border: "5px solid #e2e8f0", borderTop: "5px solid #185FA5", animation: "spin 0.8s linear infinite" };
const logoInSpinner = { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "40px", height: "40px", objectFit: "contain" };
const textWrapper = { display: "flex", flexDirection: "column", gap: "8px" };
const titleStyle = { fontSize: "24px", fontWeight: "700", color: "#1e293b", margin: 0 };
const subtitleStyle = { fontSize: "15px", color: "#64748b", margin: 0, maxWidth: "380px", lineHeight: "1.5" };