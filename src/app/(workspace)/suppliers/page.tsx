import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Suppliers" table="suppliers" fields={[
{name:"name",label:"Supplier name",required:true},{name:"contact_person",label:"Contact person"},
{name:"phone",label:"Phone"},{name:"whatsapp",label:"WhatsApp"},
{name:"address",label:"Address"},{name:"city",label:"City"},
]}/>}
