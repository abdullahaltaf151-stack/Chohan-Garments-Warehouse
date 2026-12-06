"use client";

import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

type Field = { name: string; label: string; type?: string; required?: boolean };

export default function ModulePage({ title, table, fields, searchable = "name" }: { title: string; table: string; fields: Field[]; searchable?: string }) {
  const [rows,setRows] = useState<Record<string, unknown>[]>([]);
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState("");
  const [form,setForm] = useState<Record<string,string>>({});
  const [message,setMessage] = useState("");

  async function load() {
    const supabase=createClient();
    if (!supabase) return;
    const { data,error }=await supabase.from(table).select("*").order("created_at",{ascending:false}).limit(200);
    if (!error) setRows(data ?? []);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function save(e:React.FormEvent) {
    e.preventDefault();
    const supabase=createClient();
    if (!supabase) { setMessage("Supabase is not configured."); return; }
    const payload = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value === "" ? null : value])
    );
    const { error }=await supabase.from(table).insert(payload);
    if (error) setMessage(error.message);
    else { setOpen(false);setForm({});setMessage("Record saved successfully.");void load(); }
  }

  const filtered=rows.filter(row=>{
    if(!query)return true;
    return String(row[searchable] ?? "").toLowerCase().includes(query.toLowerCase());
  });

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div><h1 style={{margin:0,fontSize:26}}>{title}</h1><p style={{margin:"5px 0 0",color:"#78859a",fontSize:14}}>Manage {title.toLowerCase()}</p></div>
        <button className="cg-btn cg-btn-primary" onClick={()=>setOpen(true)}><Plus size={16} style={{verticalAlign:"middle",marginRight:6}}/>Add New</button>
      </div>
      {message && <div className="cg-card" style={{padding:"10px 14px",marginBottom:12,fontSize:13}}>{message}</div>}
      <div className="cg-card" style={{overflow:"hidden"}}>
        <div style={{padding:14,borderBottom:"1px solid #edf0f5",display:"flex",alignItems:"center",gap:8}}>
          <Search size={17} color="#8792a4"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${title.toLowerCase()}...`} style={{border:0,outline:0,width:"100%",background:"transparent"}}/>
        </div>
        <div style={{overflowX:"auto"}}>
          <table className="cg-table">
            <thead><tr>{fields.slice(0,5).map(f => <th key={f.name}>{f.label}</th>)}</tr></thead>
            <tbody>
              {filtered.length ? (
                filtered.map((row,index) => (
                  <tr key={String(row.id ?? index)}>
                    {fields.slice(0,5).map(f => <td key={f.name}>{String(row[f.name] ?? "—")}</td>)}
                  </tr>
                ))
              ) : (
                <tr><td colSpan={Math.min(fields.length,5)} style={{textAlign:"center",padding:36,color:"#8792a4"}}>No records found. Add the first record to get started.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {open && <div style={{position:"fixed",inset:0,background:"rgba(10,18,32,.38)",zIndex:50,display:"grid",placeItems:"center",padding:16}} onMouseDown={e=>e.target===e.currentTarget&&setOpen(false)}>
        <form onSubmit={save} className="cg-card" style={{width:"min(560px,100%)",padding:22,maxHeight:"90vh",overflow:"auto"}}>
          <h2 style={{marginTop:0}}>Add {title.slice(0,-1)}</h2>
          <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:12}}>
            {fields.map(f=><label key={f.name} style={{fontSize:13,fontWeight:700}}>{f.label}<input className="cg-input" style={{marginTop:6}} type={f.type ?? "text"} required={f.required} value={form[f.name] ?? ""} onChange={e=>setForm({...form,[f.name]:e.target.value})}/></label>)}
          </div>
          <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:18}}>
            <button type="button" className="cg-btn" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="cg-btn cg-btn-primary">Save Record</button>
          </div>
        </form>
      </div>}
    </div>
  );
}
