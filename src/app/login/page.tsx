"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

export default function LoginPage() {
  const router = useRouter();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase is not configured yet.");
      return;
    }
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError(authError.message);
    else router.push("/dashboard");
  }

  return (
    <main style={{ minHeight:"100vh",display:"grid",placeItems:"center",background:"linear-gradient(135deg,#101b35,#1d3159)" }}>
      <form onSubmit={signIn} className="cg-card" style={{ width:"min(410px,calc(100% - 32px))",padding:32 }}>
        <div style={{ width:64,height:64,borderRadius:16,background:"#18284a",color:"#d9bc73",display:"grid",placeItems:"center",fontWeight:900,fontSize:24,margin:"0 auto 14px" }}>CG</div>
        <h2 style={{ textAlign:"center",margin:"0 0 6px" }}>Chohan Garments</h2>
        <p style={{ textAlign:"center",color:"#78859a",margin:"0 0 24px" }}>Sign in to your account</p>
        {error && <div style={{background:"#fff0f0",color:"#9a3030",padding:10,borderRadius:8,fontSize:13,marginBottom:12}}>{error}</div>}
        <label style={{display:"block",fontSize:13,fontWeight:700,marginBottom:7}}>Email address</label>
        <input className="cg-input" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="admin@chohangarments.com" />
        <label style={{display:"block",fontSize:13,fontWeight:700,margin:"14px 0 7px"}}>Password</label>
        <input className="cg-input" type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} />
        <button className="cg-btn cg-btn-primary" style={{width:"100%",marginTop:18}} type="submit">Sign In</button>
        <a href="#" style={{display:"block",textAlign:"center",color:"#68758a",fontSize:13,marginTop:16}}>Forgot password?</a>
      </form>
    </main>
  );
}
