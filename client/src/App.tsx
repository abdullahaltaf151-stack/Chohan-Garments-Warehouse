"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, Dispatch, FormEvent, SetStateAction } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Box,
  Camera,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  FolderOpen,
  FolderPlus,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Trash2,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useNavigate, useParams } from "react-router-dom";

type User = { username: string };
type Supplier = {
  _id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  notes?: string;
  createdAt?: string;
  folderCount?: number;
  total?: number;
  paid?: number;
  remaining?: number;
  lastPurchase?: string | null;
  searchText?: string;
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
  combinedPaid: number;
  combinedRemaining: number;
  billPhotoCount?: number;
  payments: PaymentRecord[];
};
type BillPhoto = {
  _id: string;
  size: number;
  contentType: string;
  caption?: string;
  createdAt: string;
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
type StatusTone = "paid" | "partial" | "unpaid" | "none";

const money = (amount: number) => new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
}).format(amount || 0);

const shortDate = (value: string | Date) => new Date(value).toLocaleDateString("en-PK");

function folderStatus(folder: PurchaseFolder): { label: string; tone: StatusTone } {
  if (!folder.combinedTotal) return { label: "No amount", tone: "none" };
  if (folder.combinedRemaining <= 0) return { label: "Paid", tone: "paid" };
  if (folder.combinedPaid > 0) return { label: "Partly paid", tone: "partial" };
  return { label: "Unpaid", tone: "unpaid" };
}

function supplierStatus(supplier: Supplier): { label: string; tone: StatusTone } {
  if (!supplier.folderCount) return { label: "No folders yet", tone: "none" };
  if (!supplier.total) return { label: "No amount", tone: "none" };
  if ((supplier.remaining ?? 0) <= 0) return { label: "All paid", tone: "paid" };
  if ((supplier.paid ?? 0) > 0) return { label: "Partly paid", tone: "partial" };
  return { label: "Unpaid", tone: "unpaid" };
}

function supplierMatches(supplier: Supplier, text: string) {
  return [supplier.name, supplier.contactPerson, supplier.phone, supplier.address, supplier.notes, supplier.searchText]
    .join(" ")
    .toLowerCase()
    .includes(text);
}

function StatusBadge({ label, tone }: { label: string; tone: StatusTone }) {
  return <span className={`status-badge ${tone}`}>{tone === "paid" && <CheckCircle2 size={12} />}{label}</span>;
}

// Shrinks phone photos (often 3-8 MB) to a sharp ~200-500 KB JPEG before upload.
async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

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
  defaultSupplier,
  onClose,
  onSaved,
}: {
  suppliers: Supplier[];
  initial?: PurchaseFolder;
  defaultSupplier?: string;
  onClose: () => void;
  onSaved: (folder?: PurchaseFolder) => void;
}) {
  const [form, setForm] = useState<FolderFormValues>(initial ? {
    folderName: initial.folderName,
    supplier: initial.supplier,
    purchaseDate: new Date(initial.purchaseDate).toISOString().slice(0, 10),
    products: initial.products ?? "",
    billAmount: String(initial.billAmount ?? 0),
    biltyAmount: String(initial.biltyAmount ?? ""),
    notes: initial.notes ?? "",
  } : { ...emptyFolder, purchaseDate: new Date().toISOString().slice(0, 10), supplier: defaultSupplier ?? "" });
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
      const body = await response.json() as { folder?: PurchaseFolder; error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      onSaved(body.folder);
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
          <label>Bill amount (Rs.)<input type="number" inputMode="numeric" min="0" step="1" value={form.billAmount} onChange={(event) => setForm({ ...form, billAmount: event.target.value })} /></label>
          <label>Bilty charges (Rs.)<input type="number" inputMode="numeric" min="0" step="1" value={form.biltyAmount} onChange={(event) => setForm({ ...form, biltyAmount: event.target.value })} placeholder="Optional" /></label>
          <label className="wide">Products / purchase details<textarea rows={3} value={form.products} onChange={(event) => setForm({ ...form, products: event.target.value })} placeholder="Products, quantities, sizes, colors, or other details" /></label>
          <label className="wide">Notes<textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
        </div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy}>{busy ? "Saving..." : initial ? "Save changes" : "Create folder"}</button></div>
      </form>
    </div>
  );
}

function BillPhotos({ folderId, onCountChange }: { folderId: string; onCountChange: (count: number) => void }) {
  const [bills, setBills] = useState<BillPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const countCallback = useRef(onCountChange);

  useEffect(() => { countCallback.current = onCountChange; });

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/purchases/${folderId}/bills`)
      .then(async (response) => {
        const body = await response.json() as { bills?: BillPhoto[]; error?: string };
        if (!response.ok) throw new Error(body.error ?? "Unable to load bill photos.");
        if (active) setBills(body.bills ?? []);
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load bill photos."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [folderId]);

  useEffect(() => {
    if (!loading) countCallback.current(bills.length);
  }, [bills, loading]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setError("");
    const added: BillPhoto[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setStatus(files.length > 1 ? `Saving photo ${index + 1} of ${files.length}...` : "Saving photo...");
        const image = await compressImage(file);
        if (image.size > 4 * 1024 * 1024) throw new Error("This photo is too large. Please take it again.");
        const data = new FormData();
        data.append("file", image, image === file ? file.name : "bill.jpg");
        const response = await fetch(`/api/purchases/${folderId}/bills`, { method: "POST", body: data });
        const body = await response.json().catch(() => ({})) as { bill?: BillPhoto; error?: string };
        if (!response.ok || !body.bill) throw new Error(body.error ?? "Unable to save the photo.");
        added.push(body.bill);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save the photo.");
    } finally {
      if (added.length) setBills((current) => [...added.reverse(), ...current]);
      setStatus(added.length ? `${added.length === 1 ? "Photo" : `${added.length} photos`} saved to this folder.` : "");
      setBusy(false);
    }
  }

  async function remove(bill: BillPhoto) {
    if (!window.confirm("Delete this bill photo? This cannot be undone.")) return;
    setError("");
    setStatus("");
    try {
      const response = await fetch(`/api/bills/${bill._id}`, { method: "DELETE" });
      const body = await response.json() as { deleted?: boolean; error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      setBills((current) => current.filter((item) => item._id !== bill._id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete the photo.");
    }
  }

  return (
    <div className="detail-block bill-photos">
      <div className="bill-photos-head">
        <span>Bill photos {bills.length ? `(${bills.length})` : ""}</span>
        <div className="bill-photo-buttons">
          <button type="button" className="button primary" onClick={() => cameraInput.current?.click()} disabled={busy}><Camera size={16} /> Take photo</button>
          <button type="button" className="button secondary" onClick={() => galleryInput.current?.click()} disabled={busy}><ImagePlus size={16} /> Upload</button>
        </div>
      </div>
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(event) => void upload(event)} />
      <input ref={galleryInput} type="file" accept="image/*" multiple hidden onChange={(event) => void upload(event)} />
      {status && <div className={`notice ${busy ? "info" : "success"}`}>{status}</div>}
      {error && <div className="notice error">{error}</div>}
      {loading ? <p>Loading photos...</p> : bills.length ? (
        <div className="bill-grid">
          {bills.map((bill) => (
            <figure key={bill._id} className="bill-thumb">
              <a href={`/api/bills/${bill._id}`} target="_blank" rel="noreferrer" title="Open full size">
                <img src={`/api/bills/${bill._id}`} alt={`Bill photo from ${shortDate(bill.createdAt)}`} loading="lazy" />
              </a>
              <figcaption>
                <small>{shortDate(bill.createdAt)}</small>
                <button type="button" className="icon-button" title="Delete photo" aria-label="Delete photo" onClick={() => void remove(bill)}><Trash2 size={14} /></button>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : <p>No bill photos yet. Tap “Take photo” to snap the bill with your phone camera.</p>}
    </div>
  );
}

function FolderDetails({
  folder,
  startWithPayment,
  onClose,
  onEdit,
  onPaymentSaved,
  onPhotoCountChange,
}: {
  folder: PurchaseFolder;
  startWithPayment?: boolean;
  onClose: () => void;
  onEdit: () => void;
  onPaymentSaved: (updated: PurchaseFolder) => void;
  onPhotoCountChange: (count: number) => void;
}) {
  const [paymentType, setPaymentType] = useState<"bill" | "bilty">(folder.billRemaining > 0 ? "bill" : "bilty");
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [showPayment, setShowPayment] = useState(Boolean(startWithPayment) && folder.combinedRemaining > 0);
  const remaining = paymentType === "bill" ? folder.billRemaining : folder.biltyRemaining;
  const status = folderStatus(folder);
  const fullyPaid = status.tone === "paid";

  useEffect(() => {
    if (paymentType === "bill" && folder.billRemaining === 0 && folder.biltyRemaining > 0) setPaymentType("bilty");
    if (paymentType === "bilty" && folder.biltyRemaining === 0 && folder.billRemaining > 0) setPaymentType("bill");
  }, [folder.billRemaining, folder.biltyRemaining, paymentType]);

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingPayment(true);
    setPaymentError("");
    setPaymentMessage("");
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
      form.reset();
      onPaymentSaved(body.folder);
      const nowPaid = body.folder.combinedRemaining <= 0;
      setPaymentMessage(nowPaid ? "Payment recorded. This folder is now fully paid." : `Payment of ${money(payload.amount)} recorded.`);
      if (nowPaid) setShowPayment(false);
    } catch (reason) {
      setPaymentError(reason instanceof Error ? reason.message : "Unable to record payment.");
    } finally {
      setSavingPayment(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <article className="modal detail-modal">
        <div className="modal-head"><div><div className="eyebrow">PURCHASE FOLDER</div><h2>{folder.folderName}</h2><p>{folder.supplierName} · {shortDate(folder.purchaseDate)}</p><div className="head-badge"><StatusBadge {...status} /></div></div><button type="button" className="icon-button" onClick={onClose}><X size={19} /></button></div>
        <div className="amount-grid">
          <div className="amount-box"><span>BILL</span><strong>{money(folder.billAmount)}</strong><small>Paid {money(folder.billPaid)} · Remaining {money(folder.billRemaining)}</small></div>
          <div className="amount-box"><span>BILTY</span><strong>{money(folder.biltyAmount)}</strong><small>Paid {money(folder.biltyPaid)} · Remaining {money(folder.biltyRemaining)}</small></div>
          <div className="amount-box total"><span>COMBINED TOTAL</span><strong>{money(folder.combinedTotal)}</strong><small>Paid {money(folder.combinedPaid)} · Remaining {money(folder.combinedRemaining)}</small></div>
        </div>

        <div className={`pay-bar ${fullyPaid ? "paid" : ""}`}>
          {fullyPaid ? (
            <div className="paid-banner"><CheckCircle2 size={20} /> Paid in full</div>
          ) : folder.combinedTotal > 0 ? (
            <>
              <div className="pay-bar-text">Remaining<strong>{money(folder.combinedRemaining)}</strong></div>
              <button type="button" className="button pay" onClick={() => { setShowPayment(!showPayment); setPaymentMessage(""); }}>
                {showPayment ? <><X size={16} /> Cancel</> : <><Wallet size={16} /> Pay</>}
              </button>
            </>
          ) : (
            <div className="pay-bar-text">Add the Bill amount with “Edit folder” to start recording payments.</div>
          )}
        </div>
        {paymentMessage && <div className="notice success spaced">{paymentMessage}</div>}

        {showPayment && !fullyPaid && (
          <form className="payment-form" onSubmit={submitPayment}>
            <div className="detail-block"><span>Record a payment</span></div>
            {paymentError && <div className="notice error">{paymentError}</div>}
            <div className="form-grid">
              <label>Apply to<select value={paymentType} onChange={(event) => setPaymentType(event.target.value === "bilty" ? "bilty" : "bill")}><option value="bill" disabled={folder.billRemaining === 0}>Bill · {money(folder.billRemaining)} remaining</option><option value="bilty" disabled={folder.biltyRemaining === 0}>Bilty · {money(folder.biltyRemaining)} remaining</option></select></label>
              <label>Amount (Rs.)<input name="amount" type="number" inputMode="numeric" min="1" max={remaining} step="1" required /></label>
              <label>Date paid<input name="paidAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></label>
              <label>Method<select name="method" defaultValue="cash"><option value="cash">Cash</option><option value="bank transfer">Bank transfer</option><option value="cheque">Cheque</option><option value="other">Other</option></select></label>
              <label className="wide">Reference (optional)<input name="reference" maxLength={120} placeholder="Transaction or cheque number" /></label>
              <label className="wide">Payment note (optional)<textarea name="note" rows={2} maxLength={1000} /></label>
            </div>
            <div className="modal-actions"><button className="button pay" disabled={savingPayment}>{savingPayment ? "Saving payment..." : <><Wallet size={16} /> Save payment</>}</button></div>
          </form>
        )}

        <BillPhotos folderId={folder._id} onCountChange={onPhotoCountChange} />
        <div className="detail-block"><span>Products / purchase details</span><p>{folder.products || "No product details added."}</p></div>
        <div className="detail-block"><span>Notes</span><p>{folder.notes || "No notes."}</p></div>
        <div className="detail-block payment-history">
          <span>Payment history</span>
          {folder.payments?.length ? (
            <div className="table-card payment-table"><div className="table-scroll"><table><thead><tr><th>Date</th><th>For</th><th>Amount</th><th>Method / reference</th></tr></thead><tbody>
              {[...folder.payments].sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()).map((payment) => (
                <tr key={payment._id}><td>{shortDate(payment.paidAt)}</td><td>{payment.type === "bill" ? "Bill" : "Bilty"}</td><td>{money(payment.amount)}</td><td>{payment.method}{payment.reference ? ` · ${payment.reference}` : ""}{payment.note ? <small className="payment-note">{payment.note}</small> : null}</td></tr>
              ))}
            </tbody></table></div></div>
          ) : <p>No payments recorded yet.</p>}
        </div>
        <div className="modal-actions"><button className="button secondary" onClick={onClose}>Close</button><button className="button primary" onClick={onEdit}>Edit folder</button></div>
      </article>
    </div>
  );
}

function FolderCard({
  folder,
  showSupplier,
  deleting,
  deleteDisabled,
  onOpen,
  onPay,
  onEdit,
  onDelete,
}: {
  folder: PurchaseFolder;
  showSupplier: boolean;
  deleting: boolean;
  deleteDisabled: boolean;
  onOpen: () => void;
  onPay: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const status = folderStatus(folder);
  return (
    <article className="folder-card">
      <button className="folder-open" onClick={onOpen} aria-label={`Open ${folder.folderName}`}>
        <div className="folder-card-top"><div className="folder-icon"><Box size={20} /></div><div className="folder-card-meta"><StatusBadge {...status} /><span className="folder-date">{shortDate(folder.purchaseDate)}</span></div></div>
        <h3>{folder.folderName}</h3>
        {showSupplier && <p className="supplier-line"><Truck size={14} />{folder.supplierName}</p>}
        <div className="folder-prices"><span>Bill <strong>{money(folder.billAmount)}</strong></span><span>Bilty <strong>{money(folder.biltyAmount)}</strong></span><span>Remaining <strong className={folder.combinedRemaining > 0 ? "due" : ""}>{money(folder.combinedRemaining)}</strong></span></div>
        <div className="folder-total"><span><Camera size={13} /> {folder.billPhotoCount ?? 0} bill {folder.billPhotoCount === 1 ? "photo" : "photos"}</span><strong>{money(folder.combinedTotal)}</strong></div>
      </button>
      <div className="folder-actions">
        {status.tone === "paid" ? (
          <span className="card-paid"><CheckCircle2 size={13} /> Paid</span>
        ) : folder.combinedRemaining > 0 ? (
          <button type="button" className="card-pay" onClick={onPay}><Wallet size={13} /> Pay</button>
        ) : null}
        <button type="button" className="card-edit" onClick={onEdit}>Edit details</button>
        <button type="button" className="card-delete" onClick={onDelete} disabled={deleteDisabled} aria-label={`Delete ${folder.folderName}`}>
          <Trash2 size={13} />{deleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </article>
  );
}

// Folder cards plus the details, edit, and delete flows, shared by the supplier folder and search results.
function FolderBoard({
  folders,
  setFolders,
  suppliers,
  showSupplier,
  onChanged,
  onError,
}: {
  folders: PurchaseFolder[];
  setFolders: Dispatch<SetStateAction<PurchaseFolder[]>>;
  suppliers: Supplier[];
  showSupplier: boolean;
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const [editing, setEditing] = useState<PurchaseFolder | undefined>();
  const [selected, setSelected] = useState<{ id: string; pay: boolean } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const selectedFolder = selected ? folders.find((folder) => folder._id === selected.id) : undefined;

  async function deleteFolder(folder: PurchaseFolder) {
    const confirmed = window.confirm(
      `Permanently delete "${folder.folderName}" with all its payments and bill photos? This cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingId(folder._id);
    onError("");
    try {
      const response = await fetch(`/api/purchases/${folder._id}`, { method: "DELETE" });
      const body = await response.json() as { deleted?: boolean; error?: string };
      const problem = messageFrom(response, body);
      if (problem) throw new Error(problem);
      if (!body.deleted) throw new Error("The folder deletion could not be confirmed. Refresh and check the folder list.");
      setFolders((current) => current.filter((item) => item._id !== folder._id));
      setSelected((current) => current?.id === folder._id ? null : current);
      onChanged();
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : "Unable to delete purchase folder.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="folder-grid">{folders.map((folder) => (
        <FolderCard
          key={folder._id}
          folder={folder}
          showSupplier={showSupplier}
          deleting={deletingId === folder._id}
          deleteDisabled={deletingId !== null}
          onOpen={() => setSelected({ id: folder._id, pay: false })}
          onPay={() => setSelected({ id: folder._id, pay: true })}
          onEdit={() => { setSelected(null); setEditing(folder); }}
          onDelete={() => void deleteFolder(folder)}
        />
      ))}</div>
      {editing && <FolderForm
        suppliers={suppliers}
        initial={editing}
        onClose={() => setEditing(undefined)}
        onSaved={() => { setEditing(undefined); onChanged(); }}
      />}
      {selected && selectedFolder && <FolderDetails
        key={selectedFolder._id}
        folder={selectedFolder}
        startWithPayment={selected.pay}
        onClose={() => setSelected(null)}
        onEdit={() => { setSelected(null); setEditing(selectedFolder); }}
        onPaymentSaved={(updated) => {
          setFolders((current) => current.map((folder) => folder._id === updated._id ? { ...updated, billPhotoCount: folder.billPhotoCount } : folder));
          onChanged();
        }}
        onPhotoCountChange={(count) => {
          setFolders((current) => current.map((folder) => folder._id === selectedFolder._id && folder.billPhotoCount !== count ? { ...folder, billPhotoCount: count } : folder));
        }}
      />}
    </>
  );
}

async function fetchSuppliers() {
  const response = await fetch("/api/suppliers");
  const body = await response.json() as { suppliers?: Supplier[]; error?: string };
  if (!response.ok) throw new Error(body.error ?? "Unable to load suppliers.");
  return body.suppliers ?? [];
}

async function fetchFolders(params: Record<string, string>) {
  const search = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  const response = await fetch(`/api/purchases${search ? `?${search}` : ""}`);
  const body = await response.json() as { folders?: PurchaseFolder[]; error?: string };
  if (!response.ok) throw new Error(body.error ?? "Unable to load purchase folders.");
  return body.folders ?? [];
}

// Purchase folders home: one folder per supplier, plus search across suppliers, folders and products.
function PurchaseHome() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [matches, setMatches] = useState<PurchaseFolder[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const text = query.trim().toLowerCase();

  async function loadSuppliers() {
    try {
      setSuppliers(await fetchSuppliers());
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load suppliers.");
    } finally {
      setLoaded(true);
    }
  }

  async function loadMatches(searchText: string) {
    if (!searchText) { setMatches([]); return; }
    try {
      setMatches(await fetchFolders({ q: searchText }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to search purchase folders.");
    }
  }

  useEffect(() => { void loadSuppliers(); }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => { void loadMatches(query.trim()); }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  const visible = text ? suppliers.filter((supplier) => supplierMatches(supplier, text)) : suppliers;

  return (
    <section>
      <div className="page-heading">
        <div><div className="eyebrow">SUPPLIER PURCHASE RECORDS</div><h1>Purchase folders</h1><p>Every supplier has its own folder. Open one to see its purchases, bills, and payments.</p></div>
        <button className="button primary" onClick={() => setShowForm(true)} disabled={!suppliers.length}><FolderPlus size={17} /> Create folder</button>
      </div>
      {error && <div className="notice error">{error}</div>}
      <div className="toolbar"><div className="searchbox"><Search size={17} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search suppliers, folders, or products..." /></div><span className="record-count">{visible.length} {visible.length === 1 ? "supplier" : "suppliers"}</span></div>

      {loaded && !suppliers.length ? (
        <div className="empty-state panel"><div className="empty-icon"><Truck /></div><strong>Add a supplier first</strong><p>Each supplier gets its own folder here. Add a supplier, then create purchase folders like “Winter collection” inside it.</p><NavLink to="/suppliers" className="button primary">Go to suppliers</NavLink></div>
      ) : (
        <>
          {text && <div className="section-title"><div><h2>Suppliers</h2><p>Matching name, contact, or the products they supply</p></div></div>}
          {visible.length ? (
            <div className="folder-grid">{visible.map((supplier) => (
              <button key={supplier._id} className="supplier-folder" onClick={() => navigate(`/purchases/${supplier._id}`)}>
                <div className="folder-card-top"><div className="folder-icon"><FolderOpen size={21} /></div><StatusBadge {...supplierStatus(supplier)} /></div>
                <h3>{supplier.name}</h3>
                <p className="supplier-line">{supplier.folderCount ?? 0} purchase {supplier.folderCount === 1 ? "folder" : "folders"}{supplier.lastPurchase ? ` · Last ${shortDate(supplier.lastPurchase)}` : ""}</p>
                <div className="folder-prices"><span>Total <strong>{money(supplier.total ?? 0)}</strong></span><span>Paid <strong>{money(supplier.paid ?? 0)}</strong></span><span>Remaining <strong className={(supplier.remaining ?? 0) > 0 ? "due" : ""}>{money(supplier.remaining ?? 0)}</strong></span></div>
                <div className="folder-total"><span>Open folder</span><ChevronRight size={16} /></div>
              </button>
            ))}</div>
          ) : loaded && <div className="empty-state panel small"><strong>No matching suppliers</strong></div>}

          {text && (
            <>
              <div className="section-title"><div><h2>Purchase folders</h2><p>Folders whose name, supplier, products, or notes match “{query.trim()}”</p></div></div>
              {matches.length ? (
                <FolderBoard folders={matches} setFolders={setMatches} suppliers={suppliers} showSupplier onChanged={() => void loadSuppliers()} onError={setError} />
              ) : <div className="empty-state panel small"><strong>No matching purchase folders</strong></div>}
            </>
          )}
        </>
      )}
      {showForm && <FolderForm suppliers={suppliers} onClose={() => setShowForm(false)} onSaved={(folder) => {
        setShowForm(false);
        if (folder?.supplier) navigate(`/purchases/${folder.supplier}`);
        else void loadSuppliers();
      }} />}
    </section>
  );
}

// One supplier's folder: all of their purchase folders (e.g. "Winter collection").
function SupplierPurchases() {
  const { supplierId = "" } = useParams();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [folders, setFolders] = useState<PurchaseFolder[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const supplier = suppliers.find((item) => item._id === supplierId);

  async function load() {
    try {
      const [folderList, supplierList] = await Promise.all([
        fetchFolders({ supplier: supplierId, q: query.trim() }),
        fetchSuppliers(),
      ]);
      setFolders(folderList);
      setSuppliers(supplierList);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load purchase folders.");
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, query ? 220 : 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, supplierId]);

  return (
    <section>
      <NavLink to="/purchases" className="back-link"><ArrowLeft size={15} /> All supplier folders</NavLink>
      <div className="page-heading">
        <div><div className="eyebrow">SUPPLIER FOLDER</div><h1>{supplier?.name ?? (loaded ? "Supplier not found" : "Loading...")}</h1><p>{[supplier?.contactPerson, supplier?.phone].filter(Boolean).join(" · ") || "All purchases, bills, and payments for this supplier."}</p></div>
        {supplier && <button className="button primary" onClick={() => setShowForm(true)}><FolderPlus size={17} /> New folder</button>}
      </div>
      {error && <div className="notice error">{error}</div>}
      {supplier && (
        <div className="amount-grid summary-grid">
          <div className="amount-box"><span>TOTAL PURCHASES</span><strong>{money(supplier.total ?? 0)}</strong><small>{supplier.folderCount ?? 0} purchase {supplier.folderCount === 1 ? "folder" : "folders"}</small></div>
          <div className="amount-box"><span>PAID</span><strong className="ok">{money(supplier.paid ?? 0)}</strong></div>
          <div className="amount-box total"><span>REMAINING</span><strong className={(supplier.remaining ?? 0) > 0 ? "due" : "ok"}>{money(supplier.remaining ?? 0)}</strong><small><StatusBadge {...supplierStatus(supplier)} /></small></div>
        </div>
      )}
      <div className="toolbar"><div className="searchbox"><Search size={17} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this supplier's folders or products..." /></div><span className="record-count">{folders.length} {folders.length === 1 ? "folder" : "folders"}</span></div>
      {folders.length ? (
        <FolderBoard folders={folders} setFolders={setFolders} suppliers={suppliers} showSupplier={false} onChanged={() => void load()} onError={setError} />
      ) : loaded && supplier ? (
        <div className="empty-state panel"><div className="empty-icon"><FolderPlus /></div><strong>{query ? "No matching folders" : `No purchase folders for ${supplier.name} yet`}</strong><p>Create a folder like “Winter collection” to keep its bill, payments, and bill photos together.</p>{!query && <button className="button primary" onClick={() => setShowForm(true)}>Create purchase folder</button>}</div>
      ) : null}
      {showForm && <FolderForm suppliers={suppliers} defaultSupplier={supplierId} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); void load(); }} />}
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
      setSuppliers(await fetchSuppliers());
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

  const searchText = query.trim().toLowerCase();
  const filtered = searchText ? suppliers.filter((supplier) => supplierMatches(supplier, searchText)) : suppliers;

  return (
    <section>
      <div className="page-heading"><div><div className="eyebrow">YOUR BUSINESS CONTACTS</div><h1>Suppliers</h1><p>Add suppliers here, then select them when you create a purchase folder.</p></div><button className="button primary" onClick={() => setShowForm(true)}><Truck size={17} /> Add supplier</button></div>
      {error && <div className="notice error">{error}</div>}{message && <div className="notice success">{message}</div>}
      <div className="toolbar"><div className="searchbox"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search supplier, phone, or products they supply..." /></div><span className="record-count">{filtered.length} suppliers</span></div>
      <div className="table-card">
        {filtered.length ? <div className="table-scroll"><table><thead><tr><th>Supplier</th><th>Contact person</th><th>Phone</th><th>Address</th><th>Purchase folders</th><th>Added</th><th>Actions</th></tr></thead><tbody>{filtered.map((supplier) => <tr key={supplier._id}><td><div className="supplier-cell"><span className="supplier-avatar">{supplier.name.slice(0, 1).toUpperCase()}</span><NavLink to={`/purchases/${supplier._id}`} className="supplier-name-link"><strong>{supplier.name}</strong></NavLink></div></td><td>{supplier.contactPerson || "—"}</td><td>{supplier.phone || "—"}</td><td>{supplier.address || "—"}</td><td><NavLink to={`/purchases/${supplier._id}`} className="text-link"><FolderOpen size={14} /> Open ({supplier.folderCount ?? 0})</NavLink></td><td>{new Date(supplier.createdAt ?? Date.now()).toLocaleDateString("en-PK")}</td><td><button type="button" className="button secondary supplier-delete" onClick={() => void deleteSupplier(supplier)} disabled={deletingId !== null}><Trash2 size={14} />{deletingId === supplier._id ? "Deleting..." : "Delete"}</button></td></tr>)}</tbody></table></div> : <div className="empty-state"><div className="empty-icon"><Truck /></div><strong>No suppliers found</strong><p>Add your suppliers before recording purchases.</p></div>}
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
          <Route path="/purchases" element={<PurchaseHome />} />
          <Route path="/purchases/:supplierId" element={<SupplierPurchases />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
