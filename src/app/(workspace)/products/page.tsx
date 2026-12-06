import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Products" table="products" searchable="sku" fields={[
{name:"name",label:"Product name",required:true},{name:"sku",label:"SKU",required:true},
{name:"size",label:"Size"},{name:"color",label:"Color"},
{name:"unit",label:"Unit"},{name:"default_purchase_price",label:"Purchase price",type:"number"},
{name:"default_selling_price",label:"Selling price",type:"number"},
]}/>}
