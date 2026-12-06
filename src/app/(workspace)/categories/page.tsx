import ModulePage from "@/components/ModulePage";
export default function Page(){return <ModulePage title="Categories" table="categories" fields={[
{name:"name",label:"Category name",required:true},{name:"description",label:"Description"},
]}/>}
