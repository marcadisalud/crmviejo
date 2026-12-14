import Link from "next/link";
import catalog from "@/lib/catalog.json";
import { allowedMenu } from "@/lib/menu";
import { requireUser } from "@/lib/auth";
import { Shell } from "@/components/shell";

export default async function Modules() {
  const user = await requireUser();
  const menu = await allowedMenu(user.id);
  const items = menu.filter(item => item.men_link && Object.hasOwn(catalog, item.men_link));
  return <Shell user={user} active="/modulos">
    <h1>Catálogos</h1>
    <div className="module-grid">{items.map(item =>
      <Link key={item.pk_menu} className="module-link" href={`/modulos/${item.pk_menu}`}>{item.men_nombre}</Link>
    )}</div>
  </Shell>;
}
