import Link from "next/link";

export default function Home() {
  return (
    <main style={{ minHeight:"100vh", display:"grid", placeItems:"center", background:"linear-gradient(135deg,#f7f8fb,#edf1f7)" }}>
      <div className="cg-card" style={{ width:"min(420px,calc(100% - 32px))", padding:34, textAlign:"center" }}>
        <div style={{ width:72,height:72,borderRadius:18,background:"#18284a",color:"#d9bc73",display:"grid",placeItems:"center",fontWeight:900,fontSize:28,margin:"0 auto 16px" }}>CG</div>
        <h1 style={{ marginBottom:4 }}>Chohan Garments</h1>
        <p style={{ color:"#748096",marginBottom:24 }}>Warehouse Management System</p>
        <Link href="/login" className="cg-btn cg-btn-primary" style={{ display:"block",textDecoration:"none" }}>Continue to Sign In</Link>
      </div>
    </main>
  );
}
