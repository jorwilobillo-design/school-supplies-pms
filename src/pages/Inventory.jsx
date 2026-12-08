import React, { useEffect, useState } from "react";
import { supabase, SUPER_ADMIN_EMAIL, ADMIN_EMAILS } from "../supabase/supabaseClient.js";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  History,
  X,
  Package,
  Archive,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";

const ALLOWED_UNITS = [
  { value: "pc", label: "pc (Piece)" },
  { value: "ea", label: "ea (Each)" },
  { value: "mtr", label: "mtr (Meter)" },
  { value: "pkg", label: "pkg (Package)" },
  { value: "ltr", label: "ltr (Liter)" },
];

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const [userAccess, setUserAccess] = useState({
    role: "USER",
    canAdd: false,
    canEdit: false,
    canDelete: false,
  });

  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    prodcode: "",
    description: "",
    unit: "pc",
    unitprice: "",
    effdate: new Date().toISOString().split("T")[0],
  });

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedProdHistory, setSelectedProdHistory] = useState([]);
  const [selectedProdTitle, setSelectedProdTitle] = useState("");

  // --- TRASH MODAL STATES ---
  const [showTrashModal, setShowTrashModal] = useState(false);
  const [deletedProducts, setDeletedProducts] = useState([]);
  const [trashLoading, setTrashLoading] = useState(false);

  useEffect(() => {
    initPage();
  }, []);

  useEffect(() => {
    const query = searchTerm.toLowerCase().trim();
    if (!query) {
      setFilteredProducts(products);
    } else {
      setFilteredProducts(
        products.filter(
          (p) =>
            (p.prodcode || "").toLowerCase().includes(query) ||
            (p.description || "").toLowerCase().includes(query) ||
            (p.unit || "").toLowerCase().includes(query)
        )
      );
    }
  }, [searchTerm, products]);

  async function initPage() {
    setLoading(true);
    await Promise.all([checkPermissions(), fetchProducts()]);
    setLoading(false);
  }

  const formatStamp = (action, email) => {
    const shortDate = new Date().toLocaleDateString("en-US");
    return `${action} BY ${email} (${shortDate})`.slice(0, 60);
  };

  async function checkPermissions() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      const userEmail = (user.email || "").toLowerCase();
      const isHardcodedSuperAdmin =
        userEmail === (SUPER_ADMIN_EMAIL || "").toLowerCase();
      const isHardcodedAdmin =
        Array.isArray(ADMIN_EMAILS) &&
        ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(userEmail);

      const { data: appUser } = await supabase
        .from("app_user")
        .select("user_type")
        .ilike("userid", userEmail)
        .maybeSingle();

      const dbRole = (appUser?.user_type || "").toUpperCase();
      const isSuperAdmin =
        isHardcodedSuperAdmin || dbRole === "SUPERADMIN" || dbRole === "SUPER ADMIN";
      const isAdmin = isHardcodedAdmin || dbRole === "ADMIN";

      if (isSuperAdmin || isAdmin) {
        setUserAccess({
          role: isSuperAdmin ? "SUPER ADMIN" : "ADMIN",
          canAdd: true,
          canEdit: true,
          canDelete: true,
        });
        return;
      }

      const { data: moduleRights } = await supabase
        .from("UserModule_Rights")
        .select("right_id, right_value")
        .ilike("userid", userEmail)
        .eq("record_status", "ACTIVE");

      setUserAccess({
        role: "USER",
        canAdd: moduleRights?.find((r) => r.right_id === "PRD_ADD")?.right_value === 1,
        canEdit: moduleRights?.find((r) => r.right_id === "PRD_EDIT")?.right_value === 1,
        canDelete: moduleRights?.find((r) => r.right_id === "PRD_DEL")?.right_value === 1,
      });
    } catch (err) {
      console.error("Permission Check Error:", err.message);
    }
  }

  async function fetchProducts() {
    try {
      const [prodRes, priceRes] = await Promise.all([
        supabase
          .from("product")
          .select("*")
          .eq("record_status", "ACTIVE")
          .order("prodcode", { ascending: true }),
        supabase
          .from("priceHist")
          .select("prodcode, unitprice, effdate")
          .eq("record_status", "ACTIVE")
          .order("effdate", { ascending: false }),
      ]);

      if (prodRes.error) throw prodRes.error;
      if (priceRes.error) throw priceRes.error;

      const latestPriceMap = {};
      (priceRes.data || []).forEach((item) => {
        if (!latestPriceMap[item.prodcode]) {
          latestPriceMap[item.prodcode] = item;
        }
      });

      const merged = (prodRes.data || []).map((prod) => ({
        ...prod,
        currentPrice: latestPriceMap[prod.prodcode]?.unitprice ?? 0,
        effdate: latestPriceMap[prod.prodcode]?.effdate ?? null,
      }));

      setProducts(merged);
      setFilteredProducts(merged);
    } catch (err) {
      console.error("Fetch Products Error:", err.message);
    }
  }

  const openAddModal = () => {
    setIsEditing(false);
    setFormData({
      prodcode: "",
      description: "",
      unit: "pc",
      unitprice: "",
      effdate: new Date().toISOString().split("T")[0],
    });
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setIsEditing(true);
    const normalizedUnit = (product.unit || "pc").toLowerCase();
    const validUnit = ALLOWED_UNITS.some((u) => u.value === normalizedUnit)
      ? normalizedUnit
      : "pc";

    setFormData({
      prodcode: product.prodcode,
      description: product.description || "",
      unit: validUnit,
      unitprice: product.currentPrice || "",
      effdate: product.effdate || new Date().toISOString().split("T")[0],
    });
    setShowModal(true);
  };

  async function handleSaveProduct(e) {
    e.preventDefault();
    try {
      setSaving(true);
      const { data: { session } } = await supabase.auth.getSession();
      const userEmail = session?.user?.email || "Admin";

      const cleanCode = formData.prodcode.trim().toUpperCase();
      const cleanDesc = formData.description.trim();
      const cleanUnit = formData.unit.trim().toLowerCase();
      const numericPrice = parseFloat(formData.unitprice) || 0;
      const effDate = formData.effdate || new Date().toISOString().split("T")[0];

      if (!cleanCode || !cleanDesc) {
        alert("Product Code and Description are required.");
        return;
      }

      if (isEditing) {
        const { error: prodErr } = await supabase
          .from("product")
          .update({
            description: cleanDesc,
            unit: cleanUnit,
            stamp: formatStamp("UPD", userEmail),
          })
          .eq("prodcode", cleanCode);

        if (prodErr) throw prodErr;

        // Deactivate muna ang ibang dates bago i-upsert ang current effdate
        await supabase
          .from("priceHist")
          .update({ record_status: "INACTIVE" })
          .eq("prodcode", cleanCode)
          .neq("effdate", effDate);

        // Upsert para hindi mag-duplicate key error kapag pareho ang (prodcode, effdate)
        const { error: priceErr } = await supabase
          .from("priceHist")
          .upsert(
            {
              prodcode: cleanCode,
              effdate: effDate,
              unitprice: numericPrice,
              record_status: "ACTIVE",
              stamp: formatStamp("PRICE UPD", userEmail),
            },
            { onConflict: "prodcode,effdate" }
          );

        if (priceErr) throw priceErr;
      } else {
        const { error: prodErr } = await supabase.from("product").insert({
          prodcode: cleanCode,
          description: cleanDesc,
          unit: cleanUnit,
          record_status: "ACTIVE",
          stamp: formatStamp("ADD", userEmail),
        });

        if (prodErr) throw prodErr;

        const { error: priceErr } = await supabase
          .from("priceHist")
          .upsert(
            {
              prodcode: cleanCode,
              effdate: effDate,
              unitprice: numericPrice,
              record_status: "ACTIVE",
              stamp: formatStamp("INIT PRICE", userEmail),
            },
            { onConflict: "prodcode,effdate" }
          );

        if (priceErr) throw priceErr;
      }

      setShowModal(false);
      await fetchProducts();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(prodcode) {
    if (!window.confirm(`Move product ${prodcode} to Trash?`)) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userEmail = session?.user?.email || "Admin";

      const { error } = await supabase
        .from("product")
        .update({
          record_status: "INACTIVE",
          stamp: formatStamp("DEL", userEmail),
        })
        .eq("prodcode", prodcode);

      if (error) throw error;
      await fetchProducts();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  }

  // --- OPEN TRASH MODAL & FETCH INACTIVE PRODUCTS ---
  async function handleOpenTrash() {
    try {
      setShowTrashModal(true);
      setTrashLoading(true);

      const { data, error } = await supabase
        .from("product")
        .select("*")
        .eq("record_status", "INACTIVE")
        .order("prodcode", { ascending: true });

      if (error) throw error;
      setDeletedProducts(data || []);
    } catch (err) {
      console.error("Trash Fetch Error:", err.message);
    } finally {
      setTrashLoading(false);
    }
  }

  // --- RESTORE DELETED PRODUCT ---
  async function handleRestoreProduct(prodcode) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userEmail = session?.user?.email || "Admin";

      const { error } = await supabase
        .from("product")
        .update({
          record_status: "ACTIVE",
          stamp: formatStamp("RESTORE", userEmail),
        })
        .eq("prodcode", prodcode);

      if (error) throw error;

      setDeletedProducts((prev) => prev.filter((item) => item.prodcode !== prodcode));
      await fetchProducts();
    } catch (err) {
      alert(`Restore failed: ${err.message}`);
    }
  }

  async function handleViewHistory(product) {
    try {
      setSelectedProdTitle(`${product.prodcode} - ${product.description}`);
      setSelectedProdHistory([]);
      setShowHistoryModal(true);

      const { data, error } = await supabase
        .from("priceHist")
        .select("*")
        .eq("prodcode", product.prodcode)
        .order("effdate", { ascending: false });

      if (error) throw error;
      setSelectedProdHistory(data || []);
    } catch (err) {
      console.error("Price History Error:", err.message);
    }
  }

  const isPrivileged =
    userAccess.role === "ADMIN" || userAccess.role === "SUPER ADMIN";

  return (
    <div style={{ padding: "36px", backgroundColor: "#f4f7fe", minHeight: "100vh", fontFamily: "'Segoe UI', sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", marginBottom: "28px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "800", color: "#1e293b" }}>
              Product Inventory
            </h1>
            <span
              style={{
                padding: "4px 12px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: "700",
                backgroundColor: isPrivileged ? "#dbeafe" : "#f1f5f9",
                color: isPrivileged ? "#185FA5" : "#475569",
              }}
            >
              Role: {userAccess.role}
            </span>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: "14px" }}>
            Manage school supplies, units, and active pricing records
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {isPrivileged && (
            <button
              type="button"
              onClick={handleOpenTrash}
              style={trashBtnStyle}
            >
              <Archive size={18} />
              View Trash
            </button>
          )}

          {userAccess.canAdd && (
            <button type="button" onClick={openAddModal} style={addBtnStyle}>
              <Plus size={18} />
              Add Product
            </button>
          )}
        </div>
      </div>

      <div style={searchCardStyle}>
        <div style={{ position: "relative", maxWidth: "420px", width: "100%" }}>
          <Search
            size={18}
            style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
         <input
  type="text"
  aria-label="Search products by code, description, or unit"
  placeholder="Search by product code, description, or unit..."
  value={searchTerm}
  onChange={(e) => setSearchTerm(e.target.value)}
  style={{ ...searchInputStyle, paddingRight: "44px" }}
/>
{searchTerm !== "" && (
  <button
    type="button"
    aria-label="Clear product search"
    title="Clear search"
    onClick={() => setSearchTerm("")}
    style={{
      position: "absolute",
      right: "6px",
      top: "50%",
      transform: "translateY(-50%)",
      display: "grid",
      placeItems: "center",
      width: "32px",
      height: "32px",
      border: "none",
      borderRadius: "8px",
      backgroundColor: "#f1f5f9",
      color: "#475569",
      cursor: "pointer",
    }}
  >
    <X size={16} aria-hidden="true" />
  </button>
)}
          />
        </div>
        <div style={{ fontSize: "13px", fontWeight: "600", color: "#64748b" }}>
          Showing {filteredProducts.length} active {filteredProducts.length === 1 ? "item" : "items"}
        </div>
      </div>

      <div style={tableCardStyle}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #f1f5f9", color: "#64748b", fontSize: "12.5px", textTransform: "uppercase" }}>
              <th style={thStyle}>Product Code</th>
              <th style={thStyle}>Description</th>
              <th style={thStyle}>Unit</th>
              <th style={thStyle}>Current Price</th>
              <th style={thStyle}>Effective Date</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>
                  Loading inventory...
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>
                  No products found.
                </td>
              </tr>
            ) : (
              filteredProducts.map((item) => (
                <tr key={item.prodcode} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={tdStyle}>
                    <span style={{ fontWeight: "700", color: "#185FA5" }}>{item.prodcode}</span>
                  </td>
                  <td style={{ ...tdStyle, color: "#1e293b", fontWeight: "500" }}>
                    {item.description}
                  </td>
                  <td style={tdStyle}>
                    <span style={unitBadgeStyle}>{item.unit}</span>
                  </td>
                  <td style={{ ...tdStyle, fontWeight: "700", color: "#0f172a" }}>
                    ₱{Number(item.currentPrice || 0).toFixed(2)}
                  </td>
                  <td style={{ ...tdStyle, color: "#64748b", fontSize: "13px" }}>
                    {item.effdate || "—"}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: "8px" }}>
                      <button
                        type="button"
                        title="Price History"
                        onClick={() => handleViewHistory(item)}
                        style={iconBtnStyle("#475569", "#f1f5f9")}
                      >
                        <History size={16} />
                      </button>

                      {userAccess.canEdit && (
                        <button
                          type="button"
                          title="Edit Product"
                          onClick={() => openEditModal(item)}
                          style={iconBtnStyle("#185FA5", "#eff6ff")}
                        >
                          <Edit3 size={16} />
                        </button>
                      )}

                      {userAccess.canDelete && (
                        <button
                          type="button"
                          title="Move to Trash"
                          onClick={() => handleDelete(item.prodcode)}
                          style={iconBtnStyle("#dc2626", "#fef2f2")}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {showModal && (
        <div style={modalOverlayStyle}>
          <div style={modalCardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Package color="#185FA5" size={22} />
                <h2 style={{ margin: 0, fontSize: "19px", fontWeight: "800", color: "#1e293b" }}>
                  {isEditing ? "Edit Product" : "Add New Product"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div style={{ marginBottom: "14px" }}>
                <label style={labelStyle}>Product Code</label>
                <input
                  type="text"
                  required
                  disabled={isEditing}
                  placeholder="e.g. SUP-001"
                  value={formData.prodcode}
                  onChange={(e) => setFormData({ ...formData, prodcode: e.target.value })}
                  style={{
                    ...inputStyle,
                    backgroundColor: isEditing ? "#f1f5f9" : "#ffffff",
                  }}
                />
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={labelStyle}>Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bond Paper A4 (80gsm)"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label style={labelStyle}>Unit Price (₱)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="0.00"
                    value={formData.unitprice}
                    onChange={(e) => setFormData({ ...formData, unitprice: e.target.value })}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Unit</label>
                  <select
                    required
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    style={inputStyle}
                  >
                    {ALLOWED_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: "22px" }}>
                <label style={labelStyle}>Effective Date</label>
                <input
                  type="date"
                  required
                  value={formData.effdate}
                  onChange={(e) => setFormData({ ...formData, effdate: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={cancelBtnStyle}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={saveBtnStyle}>
                  <CheckCircle2 size={16} />
                  {saving ? "Saving..." : isEditing ? "Update Product" : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRICE HISTORY MODAL */}
      {showHistoryModal && (
        <div style={modalOverlayStyle}>
          <div style={{ ...modalCardStyle, maxWidth: "520px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#1e293b" }}>
                  Price History
                </h2>
                <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#64748b" }}>
                  {selectedProdTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            {selectedProdHistory.length === 0 ? (
              <p style={{ color: "#94a3b8", textAlign: "center", padding: "24px 0" }}>
                No price history records found.
              </p>
            ) : (
              <div style={{ maxHeight: "300px", overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", textAlign: "left" }}>
                      <th style={{ padding: "8px" }}>Effective Date</th>
                      <th style={{ padding: "8px" }}>Unit Price</th>
                      <th style={{ padding: "8px" }}>Status</th>
                      <th style={{ padding: "8px" }}>Audit Stamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProdHistory.map((h, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px" }}>{h.effdate}</td>
                        <td style={{ padding: "8px", fontWeight: "700" }}>
                          ₱{Number(h.unitprice || 0).toFixed(2)}
                        </td>
                        <td style={{ padding: "8px" }}>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: "700",
                              backgroundColor: h.record_status === "ACTIVE" ? "#dcfce7" : "#f1f5f9",
                              color: h.record_status === "ACTIVE" ? "#15803d" : "#64748b",
                            }}
                          >
                            {h.record_status}
                          </span>
                        </td>
                        <td style={{ padding: "8px", fontSize: "11.5px", color: "#64748b" }}>
                          {h.stamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TRASH / DELETED ITEMS MODAL */}
      {showTrashModal && (
        <div style={modalOverlayStyle}>
          <div style={{ ...modalCardStyle, maxWidth: "600px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Archive color="#dc2626" size={22} />
                <div>
                  <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#1e293b" }}>
                    Deleted Products (Trash)
                  </h2>
                  <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "#64748b" }}>
                    Inactive products can be restored back to active inventory
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTrashModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            {trashLoading ? (
              <p style={{ color: "#94a3b8", textAlign: "center", padding: "24px 0" }}>
                Loading deleted items...
              </p>
            ) : deletedProducts.length === 0 ? (
              <p style={{ color: "#94a3b8", textAlign: "center", padding: "24px 0" }}>
                Trash is empty. No deleted products found.
              </p>
            ) : (
              <div style={{ maxHeight: "340px", overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", textAlign: "left" }}>
                      <th style={{ padding: "10px 8px" }}>Product Code</th>
                      <th style={{ padding: "10px 8px" }}>Description</th>
                      <th style={{ padding: "10px 8px" }}>Unit</th>
                      <th style={{ padding: "10px 8px", textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deletedProducts.map((item) => (
                      <tr key={item.prodcode} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "10px 8px", fontWeight: "700", color: "#dc2626" }}>
                          {item.prodcode}
                        </td>
                        <td style={{ padding: "10px 8px", color: "#1e293b" }}>
                          {item.description}
                        </td>
                        <td style={{ padding: "10px 8px" }}>
                          <span style={unitBadgeStyle}>{item.unit}</span>
                        </td>
                        <td style={{ padding: "10px 8px", textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => handleRestoreProduct(item.prodcode)}
                            style={restoreBtnStyle}
                          >
                            <RotateCcw size={14} />
                            Restore
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const addBtnStyle = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  backgroundColor: "#185FA5",
  color: "#ffffff",
  border: "none",
  padding: "11px 18px",
  borderRadius: "12px",
  fontWeight: "700",
  fontSize: "14px",
  cursor: "pointer",
};

const trashBtnStyle = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  backgroundColor: "#ffffff",
  color: "#475569",
  border: "1px solid #cbd5e1",
  padding: "11px 16px",
  borderRadius: "12px",
  fontWeight: "700",
  fontSize: "14px",
  cursor: "pointer",
};

const restoreBtnStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  backgroundColor: "#dcfce7",
  color: "#15803d",
  border: "none",
  padding: "6px 12px",
  borderRadius: "8px",
  fontSize: "12.5px",
  fontWeight: "700",
  cursor: "pointer",
};

const searchCardStyle = {
  backgroundColor: "#ffffff",
  padding: "16px 20px",
  borderRadius: "16px",
  marginBottom: "20px",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "12px",
  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
};

const searchInputStyle = {
  width: "100%",
  padding: "10px 14px 10px 40px",
  borderRadius: "10px",
  border: "1px solid #cbd5e1",
  fontSize: "14px",
  boxSizing: "border-box",
  outline: "none",
};

const tableCardStyle = {
  backgroundColor: "#ffffff",
  borderRadius: "20px",
  overflowX: "auto",
  boxShadow: "0 4px 6px rgba(0,0,0,0.02)",
};

const thStyle = { padding: "16px 20px", fontWeight: "700" };
const tdStyle = { padding: "16px 20px", fontSize: "14px" };

const unitBadgeStyle = {
  padding: "4px 10px",
  backgroundColor: "#f1f5f9",
  color: "#475569",
  borderRadius: "8px",
  fontSize: "12px",
  fontWeight: "700",
};

const iconBtnStyle = (color, bg) => ({
  border: "none",
  backgroundColor: bg,
  color,
  width: "34px",
  height: "34px",
  borderRadius: "8px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
});

const modalOverlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  backgroundColor: "rgba(15, 23, 42, 0.55)",
  backdropFilter: "blur(3px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
  padding: "16px",
  boxSizing: "border-box",
};

const modalCardStyle = {
  width: "100%",
  maxWidth: "460px",
  backgroundColor: "#ffffff",
  borderRadius: "20px",
  padding: "26px",
  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
};

const labelStyle = {
  display: "block",
  fontSize: "13px",
  fontWeight: "600",
  color: "#475569",
  marginBottom: "6px",
};

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: "10px",
  border: "1px solid #cbd5e1",
  fontSize: "14px",
  boxSizing: "border-box",
  outline: "none",
  backgroundColor: "#ffffff",
};

const cancelBtnStyle = {
  padding: "10px 16px",
  borderRadius: "10px",
  border: "1px solid #cbd5e1",
  backgroundColor: "#f8fafc",
  color: "#475569",
  fontWeight: "700",
  cursor: "pointer",
};

const saveBtnStyle = {
  display: "flex",
  alignItems: "center",
  gap: "6px",
  padding: "10px 18px",
  borderRadius: "10px",
  border: "none",
  backgroundColor: "#185FA5",
  color: "#ffffff",
  fontWeight: "700",
  cursor: "pointer",
};
