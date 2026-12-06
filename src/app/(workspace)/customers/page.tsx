import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Customers" table="customers" fields={[
{name:"name",label:"Customer name",required:true},{name:"phone",label:"Phone"},
{name:"address",label:"Address"},{name:"notes",label:"Notes"},
]}/>}
