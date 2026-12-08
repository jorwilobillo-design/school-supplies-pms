import { useEffect, useState } from "react";
import { supabase, SUPER_ADMIN_EMAIL } from "../supabase/supabaseClient.js";
import { Link } from "react-router-dom";
import { Package, Tag, Clock, ShieldCheck, ArrowUpRight } from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState({ totalSupplies: 0, activePrices: 0 });
  const [recentItems, setRecentItems] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    try {
      setLoading(true);
      setLoadError(false);

      // 1. Basahin agad ang local session (walang extra network delay)
      const { data: { session } } = await supabase.auth.getSession();
      const userEmail = session?.user?.email?.toLowerCase() || "";
      const cachedRole = (localStorage.getItem("active_role") || "").toUpperCase();
      const superAdminCheck =
        userEmail === (SUPER_ADMIN_EMAIL || "").toLowerCase() ||
        cachedRole === "SUPERADMIN";

      setIsSuperAdmin(superAdminCheck);

      // 2. I-run nang SABAY-SABAY (parallel) ang lahat ng queries sa Supabase
      const queries = [
        supabase
          .from("product")
          .select("prodcode", { count: "exact", head: true })
          .eq("record_status", "ACTIVE"),
        supabase
          .from("priceHist")
          .select("prodcode", { count: "exact", head: true })
          .eq("record_status", "ACTIVE"),
        supabase
          .from("product")
          .select("prodcode, description, unit, stamp")
          .eq("record_status", "ACTIVE")
          .order("stamp", { ascending: false })
          .limit(6),
      ];

      if (superAdminCheck) {
        queries.push(supabase.from("salesDetail").select("prodcode, qty"));
      }

      const [prodRes, priceRes, recentRes, salesRes] = await Promise.all(queries);

      if (prodRes.error) throw prodRes.error;
      if (recentRes.error) throw recentRes.error;

      const recentList = recentRes.data || [];

      // 3. Process Top Selling kung Superadmin
      if (superAdminCheck && salesRes?.data?.length > 0) {
        const totalsByCode = {};
        salesRes.data.forEach((row) => {
          if (!row.prodcode) return;
          totalsByCode[row.prodcode] = (totalsByCode[row.prodcode] || 0) + (Number(row.qty) || 0);
        });

        const sortedCodes = Object.entries(totalsByCode)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5);

        const topList = sortedCodes.map(([code, totalQty]) => {
          const matched = recentList.find((p) => p.prodcode === code);
          return {
            prodcode: code,
            description: matched?.description || code,
            totalQty,
          };
        });
        setTopSelling(topList);
      }

      setStats({
        totalSupplies: prodRes.count || 0,
        activePrices: priceRes.error ? null : (priceRes.count ?? 0),
      });
      setRecentItems(recentList);
    } catch (err) {
      setLoadError(true);
      console.error("Dashboard Fetch Error:", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pms-overview" aria-busy={loading}>
      <header className="pms-overview-heading">
        <div>
          <h1>Supplies overview</h1>
          <p>Track your product catalog and recent inventory activity.</p>
        </div>
        <Link className="pms-action" to="/inventory">
          View products <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </header>

      {loadError && (
        <div className="pms-notice" role="alert">
          <span>Could not load the inventory overview.</span>
          <button type="button" onClick={fetchDashboardData}>Retry</button>
        </div>
      )}

      <dl className="pms-metrics">
        <div className="pms-metric pms-metric-primary">
          <dt><span className="pms-metric-icon" aria-hidden="true"><Package size={22} /></span> Active products</dt>
          <dd>{loading ? "…" : loadError ? "—" : stats.totalSupplies.toLocaleString()}</dd>
        </div>
        <div className="pms-metric">
          <dt><span className="pms-metric-icon pms-metric-gold" aria-hidden="true"><Tag size={22} /></span> Active price entries</dt>
          <dd>{loading ? "…" : loadError || stats.activePrices === null ? "—" : stats.activePrices.toLocaleString()}</dd>
        </div>
      </dl>

      <section className="pms-panel" aria-labelledby="recent-products">
        <h2 id="recent-products"><Clock size={20} aria-hidden="true" /> Recently added or updated</h2>
        {recentItems.length && !loadError ? (
          <div className="pms-table-wrap">
            <table className="pms-activity-table" aria-labelledby="recent-products">
              <thead>
                <tr><th scope="col">Product code</th><th scope="col">Description</th><th scope="col">Unit</th></tr>
              </thead>
              <tbody>
                {recentItems.map((item) => (
                  <tr key={item.prodcode}>
                    <th scope="row">{item.prodcode}</th>
                    <td>{item.description}</td>
                    <td>{item.unit || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="pms-empty">{loading ? "Loading products…" : loadError ? "Recent products are unavailable." : "No active products found."}</p>
        )}
      </section>

      {isSuperAdmin && (
        <section className="pms-panel" aria-labelledby="top-selling">
          <h2 id="top-selling"><ShieldCheck size={20} aria-hidden="true" /> Top-selling products <span>REP_002</span></h2>
          {topSelling.length > 0 && !loadError ? (
            <ul className="pms-product-grid">
              {topSelling.map((item) => (
                <li key={item.prodcode}>
                  <div className="pms-product-id"><strong>{item.prodcode}</strong></div>
                  <p>{item.description}</p>
                  <small>Quantity sold: {item.totalQty.toLocaleString()}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pms-empty">{loading ? "Loading sales…" : loadError ? "Sales data is unavailable." : "No sales records found."}</p>
          )}
        </section>
      )}
    </div>
  );
}
