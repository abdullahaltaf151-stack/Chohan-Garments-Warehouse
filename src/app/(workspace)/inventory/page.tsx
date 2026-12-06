import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Stock Movements" table="stock_movements" searchable="movement_type" fields={[
{name:"product_id",label:"Product ID",required:true},{name:"movement_type",label:"Movement type",required:true},
{name:"quantity",label:"Quantity",type:"number",required:true},{name:"reference_type",label:"Reference type"},
{name:"notes",label:"Notes"},
]}/>}
