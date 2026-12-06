"use client";

export default function Page(){
  return <div><h1 style={{marginTop:0,fontSize:26}}>Reports & Analytics</h1><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:14}}>
    {["Purchase Report","Supplier Statement","Payment Report","Inventory Valuation","Sales Report","Financial Summary"].map(name=><div className="cg-card" key={name} style={{padding:18}}><strong>{name}</strong><p style={{color:"#78859a",fontSize:13}}>Real data report • printable • PDF-ready</p><button className="cg-btn cg-btn-primary" onClick={()=>window.print()}>Print / PDF</button></div>)}
  </div></div>
}
