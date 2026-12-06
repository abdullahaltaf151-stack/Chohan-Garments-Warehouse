import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Payments" table="purchase_payments" searchable="reference_no" fields={[
{name:"purchase_id",label:"Purchase ID",required:true},{name:"supplier_id",label:"Supplier ID",required:true},
{name:"payment_type",label:"Payment type (bill/bilty)",required:true},{name:"amount",label:"Amount",type:"number",required:true},
{name:"payment_date",label:"Payment date",type:"datetime-local",required:true},
{name:"method",label:"Payment method",required:true},{name:"reference_no",label:"Reference number"},
]}/>}
