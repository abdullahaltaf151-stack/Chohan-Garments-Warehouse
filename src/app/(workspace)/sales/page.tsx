import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Sales" table="sales" searchable="reference_no" fields={[
{name:"reference_no",label:"Sale reference",required:true},{name:"customer_id",label:"Customer ID"},
{name:"sale_date",label:"Sale date",type:"datetime-local",required:true},
{name:"subtotal",label:"Subtotal",type:"number",required:true},
{name:"discount",label:"Discount",type:"number"},
{name:"grand_total",label:"Grand total",type:"number",required:true},
{name:"amount_received",label:"Amount received",type:"number"},
{name:"payment_method",label:"Payment method"},
]}/>}
