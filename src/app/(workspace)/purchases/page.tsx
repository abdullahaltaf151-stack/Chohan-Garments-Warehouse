import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Purchases" table="purchases" searchable="reference_no" fields={[
{name:"reference_no",label:"Purchase reference",required:true},{name:"supplier_id",label:"Supplier ID",required:true},
{name:"purchase_date",label:"Purchase date",type:"datetime-local",required:true},
{name:"bill_amount",label:"Bill amount",type:"number",required:true},
{name:"bilty_amount",label:"Bilty amount",type:"number"},
{name:"delivery_location",label:"Delivery location"},{name:"notes",label:"Notes"},
]}/>}
