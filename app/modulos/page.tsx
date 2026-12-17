import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import catalog from "@/lib/catalog.json";
import { allowedMenu } from "@/lib/menu";
import { findListing, reports } from "@/lib/listings";
import { requireUser } from "@/lib/auth";
import { Shell } from "@/components/shell";

const routes = new Map([
  ["clientes.php", "/clientes"], ["tickets.php", "/tickets"], ["franquicias.php", "/franquicias"],
]);

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default async function Modules({searchParams}: {searchParams: Promise<{q?:string}>}) {
  const user = await requireUser();
  const menu = await allowedMenu(user.id);
  const term = String((await searchParams).q ?? "").trim().slice(0,100);
  const groups = new Map<string, {id:number; label:string; href:string}[]>();
  for (const item of menu) {
    if (!item.men_link) continue;
    const group = menu.find(parent => parent.pk_menu === item.fk_menu)?.men_nombre ?? "Otros";
    if (!normalize(group+" "+item.men_nombre).includes(normalize(term))) continue;
    const route = routes.get(item.men_link);
    if (!route && !reports.has(item.men_link) && !findListing(item) && !Object.hasOwn(catalog,item.men_link)) continue;
    if (!groups.has(group)) groups.set(group, []);
    const label = item.men_link === "combinacliente.php" ? "Revisar clientas duplicadas" : item.men_nombre;
    groups.get(group)!.push({id:item.pk_menu,label,href:route ?? "/modulos/"+item.pk_menu});
  }
  return <Shell user={user} active="/modulos">
    <h1>Módulos</h1>
    <form className="search-form surface module-search"><Search size={18}/>
      <input name="q" defaultValue={term} placeholder="Buscar por módulo o área" aria-label="Buscar módulos"/>
      <button>Buscar</button>{term && <Link href="/modulos">Limpiar</Link>}
    </form>
    {[...groups].map(([group,items]) => <section key={group} className="module-group">
      <h2>{group}</h2><div className="module-grid">
      {items.map(item => <Link prefetch={false} key={item.id} className="module-link" href={item.href}>
        {item.label}<ArrowUpRight size={17}/></Link>)}
      </div>
    </section>)}
    {!groups.size && <p className="empty-state">Sin módulos para esta búsqueda.</p>}
  </Shell>;
}
