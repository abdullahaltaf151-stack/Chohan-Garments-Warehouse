"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Box,
  ChevronRight,
  CircleDollarSign,
  FolderPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes } from "react-router-dom";

type User = { username: string };
type Supplier = {
  _id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  createdAt?: string;
};
type PaymentRecord = {
  _id: string;
  type: "bill" | "bilty";
  amount: number;
  paidAt: string;
  method: string;
  reference: string;
  note: string;
};
type PurchaseFolder = {
  _id: string;
  folderName: string;
  supplier: string;
  supplierName: string;
  purchaseDate: string;
  products: string;
  billAmount: number;
  biltyAmount: number;
  notes: string;
  billPaid: number;
  billRemaining: number;
  biltyPaid: number;
  biltyRemaining: number;
  combinedTotal: number;
  payments: PaymentRecord[];
};
type DashboardSummary = {
  suppliers: number;
  purchaseFolders: number;
  billTotal: number;
  biltyTotal: number;
  combinedTotal: number;
};
type FolderFormValues = {
  folderName: string;
  supplier: string;
  purchaseDate: string;
  products: string;
  billAmount: string;
  biltyAmount: string;
  notes: string;
};

const money = (amount: number) => new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
}).format(amount || 0);

function messageFrom(response: Response, body: { error?: string }) {
  return response.ok ? "" : body.error ?? "The request could not be completed.";
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const body = await response.json() as User & { error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      onLogin(body);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <img className="login-logo" src="/cg-logo.png" alt="Chohan Garments" />
        <h1>Purchase Records</h1>
        <p>Sign in to your local business workspace</p>
        {error && <div className="notice error">{error}</div>}
        <label>Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button className="button primary full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      </form>
    </main>
  );
}

function AppLayout({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [navOpen, setNavOpen] = useState(false);
  const links = [
    { to: "/dashboard", title: "Overview", icon: LayoutDashboard },
    { to: "/purchases", title: "Purchase folders", icon: Box },
    { to: "/suppliers", title: "Suppliers", icon: Truck },
  ];

  return (
    <div className="app-frame">
      <button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setNavOpen(!navOpen)}><Menu size={20} /></button>
      <aside className={`sidebar ${navOpen ? "open" : ""}`}>
        <div className="brand"><img src="/cg-logo.png" alt="Chohan Garments" /></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav>
          {links.map(({ to, title, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`} onClick={() => setNavOpen(false)}>
              <Icon size={18} /><span>{title}</span>{title === "Purchase folders" && <ChevronRight className="nav-chevron" size={15} />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-avatar">{user.username.slice(0, 1).toUpperCase()}</div>
          <div className="user-name"><strong>{user.username}</strong><span>Administrator</span></div>
          <button className="icon-button" title="Sign out" onClick={onLogout}><LogOut size={17} /></button>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <div className="crumb">Chohan Garments <ChevronRight size={14} /> <span>Multan</span></div>
          <span className="local-badge"><span /> Purchase records</span>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}

function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recent, setRecent] = useState<PurchaseFolder[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard").then(async (response) => {
        const body = await response.json() as DashboardSummary & { error?: string };
        if (!response.ok) throw new Error(body.error ?? "Unable to load summary.");
        return body;
      }),
      fetch("/api/purchases").then(async (response) => {
        const body = await response.json() as { folders?: PurchaseFolder[]; error?: string };
        if (!response.ok) throw new Error(body.error ?? "Unable to load purchases.");
        return body.folders ?? [];
      }),
    ]).then(([totals, folders]) => {
      setSummary(totals);
      setRecent(folders.slice(0, 5));
    }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to load overview."));
  }, []);

  const cards = [
    { label: "Purchase folders", value: summary?.purchaseFolders ?? "—", icon: Box, tone: "navy" },
    { label: "Suppliers", value: summary?.suppliers ?? "—", icon: Truck, tone: "gold" },
    { label: "Total Bill amount", value: summary ? money(summary.billTotal) : "—", icon: ArrowUpRight, tone: "blue" },
    { label: "Total Bilty charges", value: summary ? money(summary.biltyTotal) : "—", icon: ArrowDownRight, tone: "sand" },
  ];

  return (
    <section>
      <div className="page-heading">
        <div><div className="eyebrow">YOUR BUSINESS AT A GLANCE</div><h1>Overview</h1><p>Keep supplier purchases organized, one folder at a time.</p></div>
        <NavLink to="/purchases" className="button primary"><FolderPlus size={17} /> New purchase folder</NavLink>
      </div>
      {error && <div className="notice error">{error}</div>}
      <div className="stats-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <article className="stat-card" key={label}>
            <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
            <div className="stat-label">{label}</div><div className="stat-value">{value}</div>
          </article>
        ))}
      </div>
      <div className="section-title"><div><h2>Recent folders</h2><p>Your newest supplier purchase records</p></div><NavLink to="/purchases" className="text-link">View all <ChevronRight size={15} /></NavLink></div>
      <div className="table-card">
        {recent.length ? (
          <div className="table-scroll"><table><thead><tr><th>Folder</th><th>Supplier</th><th>Purchase date</th><th>Bill</th><th>Bilty</th><th>Total</th></tr></thead>
            <tbody>{recent.map((folder) => <tr key={folder._id}><td><span className="folder-mark"><Box size={16} /></span><strong>{folder.folderName}</strong></td><td>{folder.supplierName}</td><td>{new Date(folder.purchaseDate).toLocaleDateString("en-PK")}</td><td>{money(folder.billAmount)}</td><td>{money(folder.biltyAmount)}</td><td className="amount">{money(folder.combinedTotal)}</td></tr>)}</tbody>
          </table></div>
        ) : <div className="empty-state"><div className="empty-icon"><FolderPlus /></div><strong>No purchase folders yet</strong><p>Create a folder to start recording supplier purchases.</p><NavLink to="/purchases" className="button primary">Create your first folder</NavLink></div>}
      </div>
      <div className="total-strip"><CircleDollarSign size={20} /><span>Combined recorded purchase amounts</span><strong>{summary ? money(summary.combinedTotal) : "—"}</strong></div>
    </section>
  );
}

const emptyFolder: FolderFormValues = {
  folderName: "",
  supplier: "",
  purchaseDate: new Date().toISOString().slice(0, 10),
  products: "",
  billAmount: "",
  biltyAmount: "",
  notes: "",
};

function FolderForm({
  suppliers,
  initial,
  onClose,
  onSaved,
}: {
  suppliers: Supplier[];
  initial?: PurchaseFolder;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FolderFormValues>(initial ? {
    folderName: initial.folderName,
    supplier: initial.supplier,
    purchaseDate: new Date(initial.purchaseDate).toISOString().slice(0, 10),
    products: initial.products ?? "",
    billAmount: String(initial.billAmount ?? 0),
    biltyAmount: String(initial.biltyAmount ?? ""),
    notes: initial.notes ?? "",
  } : emptyFolder);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      ...form,
      billAmount: Number(form.billAmount || 0),
      biltyAmount: Number(form.biltyAmount || 0),
    };
    try {
      const response = await fetch(initial ? `/api/purchases/${initial._id}` : "/api/purchases", {
        method: initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json() as { error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save folder.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal folder-modal" onSubmit={submit}>
        <div className="modal-head"><div><div className="eyebrow">{initial ? "EDIT PURCHASE" : "NEW PURCHASE"}</div><h2>{initial ? "Update folder" : "Create purchase folder"}</h2></div><button type="button" className="icon-button" onClick={onClose}><X size={19} /></button></div>
        {error && <div className="notice error">{error}</div>}
        <div className="form-grid">
          <label className="wide">Folder name<input autoFocus maxLength={120} placeholder="e.g. Winter collection — December" value={form.folderName} onChange={(event) => setForm({ ...form, folderName: event.target.value })} required /></label>
          <label>Supplier<select value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} required><option value="">Choose a supplier</option>{suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}</select></label>
          <label>Purchase date<input type="date" value={form.purchaseDate} onChange={(event) => setForm({ ...form, purchaseDate: event.target.value })} required /></label>
          <label>Bill amount (Rs.)<input type="number" min="0" step="1" value={form.billAmount} onChange={(event) => setForm({ ...form, billAmount: event.target.value })} /></label>
          <label>Bilty charges (Rs.)<input type="number" min="0" step="1" value={form.biltyAmount} onChange={(event) => setForm({ ...form, biltyAmount: event.target.value })} placeholder="Optional" /></label>
          <label className="wide">Products / purchase details<textarea rows={3} value={form.products} onChange={(event) => setForm({ ...form, products: event.target.value })} placeholder="Products, quantities, sizes, colors, or other details" /></label>
          <label className="wide">Notes<textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
        </div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy}>{busy ? "Saving..." : initial ? "Save changes" : "Create folder"}</button></div>
      </form>
    </div>
  );
}

function FolderDetails({
  folder,
  onClose,
  onEdit,
  onPaymentSaved,
}: {
  folder: PurchaseFolder;
  onClose: () => void;
  onEdit: () => void;
  onPaymentSaved: (updated: PurchaseFolder) => void;
}) {
  const [paymentType, setPaymentType] = useState<"bill" | "bilty">(folder.billRemaining > 0 ? "bill" : "bilty");
  const [paymentError, setPaymentError] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);
  const remaining = paymentType === "bill" ? folder.billRemaining : folder.biltyRemaining;

  useEffect(() => {
    if (paymentType === "bill" && folder.billRemaining === 0 && folder.biltyRemaining > 0) setPaymentType("bilty");
    if (paymentType === "bilty" && folder.biltyRemaining === 0 && folder.billRemaining > 0) setPaymentType("bill");
  }, [folder.billRemaining, folder.biltyRemaining, paymentType]);

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingPayment(true);
    setPaymentError("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      type: paymentType,
      amount: Number(formData.get("amount")),
      paidAt: formData.get("paidAt"),
      method: formData.get("method"),
      reference: formData.get("reference"),
      note: formData.get("note"),
    };
    try {
      const response = await fetch(`/api/purchases/${folder._id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json() as { folder?: PurchaseFolder; error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      if (!body.folder) throw new Error("The payment was saved, but the updated folder could not be loaded.");
      onPaymentSaved(body.folder);
      form.reset();
    } catch (reason) {
      setPaymentError(reason instanceof Error ? reason.message : "Unable to record payment.");
    } finally {
      setSavingPayment(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <article className="modal detail-modal">
        <div className="modal-head"><div><div className="eyebrow">PURCHASE FOLDER</div><h2>{folder.folderName}</h2><p>{folder.supplierName} · {new Date(folder.purchaseDate).toLocaleDateString("en-PK")}</p></div><button type="button" className="icon-button" onClick={onClose}><X size={19} /></button></div>
        <div className="amount-grid">
          <div className="amount-box"><span>BILL</span><strong>{money(folder.billAmount)}</strong><small>Paid {money(folder.billPaid)} · Remaining {money(folder.billRemaining)}</small></div>
          <div className="amount-box"><span>BILTY</span><strong>{money(folder.biltyAmount)}</strong><small>Paid {money(folder.biltyPaid)} · Remaining {money(folder.biltyRemaining)}</small></div>
          <div className="amount-box total"><span>COMBINED TOTAL</span><strong>{money(folder.combinedTotal)}</strong></div>
        </div>
        <div className="detail-block"><span>Products / purchase details</span><p>{folder.products || "No product details added."}</p></div>
        <div className="detail-block"><span>Notes</span><p>{folder.notes || "No notes."}</p></div>
        <div className="detail-block payment-history">
          <span>Payment history</span>
          {folder.payments?.length ? (
            <div className="table-card payment-table"><div className="table-scroll"><table><thead><tr><th>Date</th><th>For</th><th>Amount</th><th>Method / reference</th></tr></thead><tbody>
              {[...folder.payments].sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()).map((payment) => (
                <tr key={payment._id}><td>{new Date(payment.paidAt).toLocaleDateString("en-PK")}</td><td>{payment.type === "bill" ? "Bill" : "Bilty"}</td><td>{money(payment.amount)}</td><td>{payment.method}{payment.reference ? ` · ${payment.reference}` : ""}{payment.note ? <small className="payment-note">{payment.note}</small> : null}</td></tr>
              ))}
            </tbody></table></div></div>
          ) : <p>No payments recorded yet.</p>}
        </div>
        {(folder.billRemaining > 0 || folder.biltyRemaining > 0) && (
          <form className="payment-form" onSubmit={submitPayment}>
            <div className="detail-block"><span>Record a payment</span></div>
            {paymentError && <div className="notice error">{paymentError}</div>}
            <div className="form-grid">
              <label>Apply to<select value={paymentType} onChange={(event) => setPaymentType(event.target.value === "bilty" ? "bilty" : "bill")}><option value="bill" disabled={folder.billRemaining === 0}>Bill · {money(folder.billRemaining)} remaining</option><option value="bilty" disabled={folder.biltyRemaining === 0}>Bilty · {money(folder.biltyRemaining)} remaining</option></select></label>
              <label>Amount (Rs.)<input name="amount" type="number" min="1" max={remaining} step="1" required /></label>
              <label>Date paid<input name="paidAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></label>
              <label>Method<select name="method" defaultValue="cash"><option value="cash">Cash</option><option value="bank transfer">Bank transfer</option><option value="cheque">Cheque</option><option value="other">Other</option></select></label>
              <label className="wide">Reference (optional)<input name="reference" maxLength={120} placeholder="Transaction or cheque number" /></label>
              <label className="wide">Payment note (optional)<textarea name="note" rows={2} maxLength={1000} /></label>
            </div>
            <div className="modal-actions"><button className="button primary" disabled={savingPayment}>{savingPayment ? "Saving payment..." : "Record payment"}</button></div>
          </form>
        )}
        <div className="modal-actions"><button className="button secondary" onClick={onClose}>Close</button><button className="button primary" onClick={onEdit}>Edit folder</button></div>
      </article>
    </div>
  );
}

function Purchases() {
  const [folders, setFolders] = useState<PurchaseFolder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PurchaseFolder | undefined>();
  const [selected, setSelected] = useState<PurchaseFolder | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    try {
      const [purchaseResponse, supplierResponse] = await Promise.all([
        fetch(`/api/purchases${query ? `?q=${encodeURIComponent(query)}` : ""}`),
        fetch("/api/suppliers"),
      ]);
      const purchaseBody = await purchaseResponse.json() as { folders?: PurchaseFolder[]; error?: string };
      const supplierBody = await supplierResponse.json() as { suppliers?: Supplier[]; error?: string };
      if (!purchaseResponse.ok) throw new Error(purchaseBody.error ?? "Unable to load purchase folders.");
      if (!supplierResponse.ok) throw new Error(supplierBody.error ?? "Unable to load suppliers.");
      setFolders(purchaseBody.folders ?? []);
      setSuppliers(supplierBody.suppliers ?? []);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load purchase folders.");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 180);
    return () => window.clearTimeout(timer);
  }, [query]);

  function saved() {
    setShowForm(false);
    setEditing(undefined);
    setSelected(null);
    void load();
  }

  const openForm = (folder?: PurchaseFolder) => {
    setSelected(null);
    setEditing(folder);
    setShowForm(true);
  };

  async function deleteFolder(folder: PurchaseFolder) {
    const confirmed = window.confirm(
      `Permanently delete "${folder.folderName}" and all its recorded payments? This cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingId(folder._id);
    setError("");
    try {
      const response = await fetch(`/api/purchases/${folder._id}`, { method: "DELETE" });
      const body = await response.json() as { deleted?: boolean; error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      if (!body.deleted) throw new Error("The folder deletion could not be confirmed. Refresh and check the folder list.");
      setFolders((current) => current.filter((item) => item._id !== folder._id));
      setSelected((current) => current?._id === folder._id ? null : current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete purchase folder.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div><div className="eyebrow">SUPPLIER PURCHASE RECORDS</div><h1>Purchase folders</h1><p>Give every purchase a name and keep all its details together.</p></div>
        <button className="button primary" onClick={() => openForm()}><FolderPlus size={17} /> Create folder</button>
      </div>
      {error && <div className="notice error">{error}</div>}
      <div className="toolbar"><div className="searchbox"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search folders, suppliers, products..." /></div><span className="record-count">{folders.length} {folders.length === 1 ? "folder" : "folders"}</span></div>
      {folders.length ? (
        <div className="folder-grid">{folders.map((folder) => (
          <article key={folder._id} className="folder-card">
            <button className="folder-open" onClick={() => setSelected(folder)} aria-label={`Open ${folder.folderName}`}>
              <div className="folder-card-top"><div className="folder-icon"><Box size={20} /></div><span className="folder-date">{new Date(folder.purchaseDate).toLocaleDateString("en-PK")}</span></div>
              <h3>{folder.folderName}</h3><p className="supplier-line"><Truck size={14} />{folder.supplierName}</p>
              <div className="folder-prices"><span>Bill <strong>{money(folder.billAmount)}</strong></span><span>Bilty <strong>{money(folder.biltyAmount)}</strong></span></div>
              <div className="folder-total"><span>Combined</span><strong>{money(folder.combinedTotal)}</strong></div>
            </button>
            <div className="folder-actions">
              <button type="button" className="card-edit" onClick={() => openForm(folder)}>Edit details</button>
              <button
                type="button"
                className="card-delete"
                onClick={() => void deleteFolder(folder)}
                disabled={deletingId !== null}
                aria-label={`Delete ${folder.folderName}`}
              >
                <Trash2 size={13} />{deletingId === folder._id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </article>
        ))}</div>
      ) : <div className="empty-state panel"><div className="empty-icon"><FolderPlus /></div><strong>{query ? "No matching folders" : "Start with your first purchase folder"}</strong><p>Choose your own folder name, link a supplier, and add the date, prices, and purchase notes.</p>{!query && <button className="button primary" onClick={() => openForm()}>Create purchase folder</button>}</div>}
      {showForm && <FolderForm suppliers={suppliers} initial={editing} onClose={() => { setShowForm(false); setEditing(undefined); }} onSaved={saved} />}
      {selected && <FolderDetails
        folder={selected}
        onClose={() => setSelected(null)}
        onEdit={() => openForm(selected)}
        onPaymentSaved={(updated) => {
          setSelected(updated);
          setFolders((current) => current.map((folder) => folder._id === updated._id ? updated : folder));
        }}
      />}
    </section>
  );
}

function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    try {
      const response = await fetch("/api/suppliers");
      const body = await response.json() as { suppliers?: Supplier[]; error?: string };
      if (!response.ok) throw new Error(body.error ?? "Unable to load suppliers.");
      setSuppliers(body.suppliers ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load suppliers.");
    }
  }

  useEffect(() => { void load(); }, []);

  async function saveSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      const body = await response.json() as { error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      setShowForm(false);
      setMessage("Supplier added.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save supplier.");
    }
  }

  async function deleteSupplier(supplier: Supplier) {
    const confirmed = window.confirm(
      `Permanently delete "${supplier.name}"? Suppliers linked to purchase folders cannot be deleted.`,
    );
    if (!confirmed) return;

    setDeletingId(supplier._id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/suppliers/${supplier._id}`, { method: "DELETE" });
      const body = await response.json() as { deleted?: boolean; error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      if (!body.deleted) throw new Error("The supplier deletion could not be confirmed. Refresh and check the supplier list.");
      setSuppliers((current) => current.filter((item) => item._id !== supplier._id));
      setMessage("Supplier deleted.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete supplier.");
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = suppliers.filter((supplier) => `${supplier.name} ${supplier.phone ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <section>
      <div className="page-heading"><div><div className="eyebrow">YOUR BUSINESS CONTACTS</div><h1>Suppliers</h1><p>Add suppliers here, then select them when you create a purchase folder.</p></div><button className="button primary" onClick={() => setShowForm(true)}><Truck size={17} /> Add supplier</button></div>
      {error && <div className="notice error">{error}</div>}{message && <div className="notice success">{message}</div>}
      <div className="toolbar"><div className="searchbox"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search supplier name or phone..." /></div><span className="record-count">{filtered.length} suppliers</span></div>
      <div className="table-card">
        {filtered.length ? <div className="table-scroll"><table><thead><tr><th>Supplier</th><th>Contact person</th><th>Phone</th><th>Address</th><th>Added</th><th>Actions</th></tr></thead><tbody>{filtered.map((supplier) => <tr key={supplier._id}><td><div className="supplier-cell"><span className="supplier-avatar">{supplier.name.slice(0, 1).toUpperCase()}</span><strong>{supplier.name}</strong></div></td><td>{supplier.contactPerson || "—"}</td><td>{supplier.phone || "—"}</td><td>{supplier.address || "—"}</td><td>{new Date(supplier.createdAt ?? Date.now()).toLocaleDateString("en-PK")}</td><td><button type="button" className="button secondary supplier-delete" onClick={() => void deleteSupplier(supplier)} disabled={deletingId !== null}><Trash2 size={14} />{deletingId === supplier._id ? "Deleting..." : "Delete"}</button></td></tr>)}</tbody></table></div> : <div className="empty-state"><div className="empty-icon"><Truck /></div><strong>No suppliers found</strong><p>Add your suppliers before recording purchases.</p></div>}
      </div>
      {showForm && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setShowForm(false)}><form className="modal" onSubmit={saveSupplier}>
        <div className="modal-head"><div><div className="eyebrow">SUPPLIER DIRECTORY</div><h2>Add supplier</h2></div><button type="button" className="icon-button" onClick={() => setShowForm(false)}><X size={19} /></button></div>
        {error && <div className="notice error">{error}</div>}
        <div className="form-grid"><label className="wide">Supplier name<input name="name" required maxLength={120} autoFocus /></label><label>Contact person<input name="contactPerson" maxLength={120} /></label><label>Phone<input name="phone" maxLength={40} /></label><label className="wide">Address<input name="address" maxLength={400} /></label><label className="wide">Notes<textarea name="notes" rows={3} maxLength={1000} /></label></div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="button primary">Save supplier</button></div>
      </form></div>}
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/auth/session")
      .then(async (response) => {
        if (!response.ok) return null;
        return await response.json() as User;
      })
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="loading-screen">Loading Chohan Garments...</div>;
  if (!user) return <Login onLogin={setUser} />;

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout user={user} onLogout={async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          setUser(null);
        }} />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/purchases" element={<Purchases />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
