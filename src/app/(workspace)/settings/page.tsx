"use client";
import { useEffect,useState } from "react";
import { createClient } from "@/lib/supabase-browser";

export default function Page(){
 const [form,setForm]=useState({business_name:"Chohan Garments",address:"Kalay Mandi Chowk, Haram Gate, Multan",currency:"PKR",timezone:"Asia/Karachi",date_format:"DD/MM/YYYY"});
 async function load(){const s=createClient();if(!s)return;const {data}=await s.from("business_settings").select("*").eq("id",1).maybeSingle();if(data)setForm({...form,...data});}
 useEffect(()=>{
  const timer=window.setTimeout(()=>{void load()},0);
  return ()=>window.clearTimeout(timer);
 },[]);
 async function save(e:React.FormEvent){e.preventDefault();const s=createClient();if(!s)return;await s.from("business_settings").update(form).eq("id",1);}
 return <form onSubmit={save}><h1 style={{marginTop:0,fontSize:26}}>Business Settings</h1><div className="cg-card" style={{padding:22,maxWidth:700}}>
 {Object.entries(form).map(([key,value])=><label key={key} style={{display:"block",fontSize:13,fontWeight:700,textTransform:"capitalize",marginBottom:14}}>{key.replaceAll("_"," ")}<input className="cg-input" style={{marginTop:6}} value={String(value)} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}
 <button className="cg-btn cg-btn-primary">Save Settings</button>
 </div></form>
}
