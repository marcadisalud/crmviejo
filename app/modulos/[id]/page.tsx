import Link from "next/link";
import { notFound } from "next/navigation";
import type { RowDataPacket } from "mysql2";
import { catalogPermissions } from "@/lib/catalog-permissions";
import { updateCatalog } from "../actions";
import catalog from "@/lib/catalog.json";
import { allowedMenu } from "@/lib/menu";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { Shell } from "@/components/shell";
import { Listing } from "./listing";
import { findListing, reports } from "@/lib/listings";
import { Report } from "./report";

export default async function CatalogPage({params,searchParams}: {
  params: Promise<{id:string}>;
  searchParams: Promise<{q?:string,page?:string}>;
}) {
  const user = await requireUser();
  const menu = await allowedMenu(user.id);
  const id = Number((await params).id);
  const item = menu.find(entry => entry.pk_menu === id);
  if (item?.men_link && reports.has(item.men_link)) return <Shell user={user} active={`/modulos/${id}`}>
    <Report item={item} userId={user.id} query={await searchParams}/>
  </Shell>;
  if (item && findListing(item)) return <Shell user={user} active={`/modulos/${id}`}>
    <Listing userId={user.id} item={item} query={await searchParams} />
  </Shell>;
  if (!item?.men_link || !Object.hasOwn(catalog,item.men_link)) notFound();
  const spec = catalog[item.men_link as keyof typeof catalog];
  const access = await catalogPermissions(user.id,id);
  const query = await searchParams;
  const term = String(query.q ?? "").slice(0,120);
  const page = Math.max(1,Math.min(100000,Number.parseInt(query.page ?? "1",10)||1));
  const records = await rows<RowDataPacket>(`SELECT ${spec.id} AS id,${spec.name} AS name, ${access?.active || "NULL"} AS enabled
    FROM ${spec.table} WHERE ${spec.deleted ? spec.deleted+"=0 AND" : ""} COALESCE(${spec.name},'') LIKE ?
    ORDER BY ${spec.name},${spec.id} LIMIT 51 OFFSET ?`, ["%"+term+"%",(page-1)*50]);
  const href = (n:number) => "?"+new URLSearchParams({q:term,page:String(n)});
  return <Shell user={user} active={`/modulos/${id}`}>
    <Link href="/modulos">Volver a módulos</Link><h1>{item.men_nombre}</h1>
    <form className="search-form"><input aria-label="Buscar por nombre" name="q" defaultValue={term} placeholder="Buscar por nombre"/><button>Buscar</button></form>
    <details hidden={!access?.create}><summary>Añadir registro</summary><form action={updateCatalog.bind(null,id,null)}><input name="name" aria-label="Nombre nuevo" required/><label><input type="checkbox" name="active" defaultChecked/> Activo</label><button name="op" value="create">Crear</button></form></details><div className="surface"><table><thead><tr><th>Código</th><th>Nombre</th></tr></thead>
    <tbody>{records.slice(0,50).map(row=><tr key={row.id}><td>{row.id}</td><td>{row.name}{access?.edit && <details><summary>Editar</summary><form action={updateCatalog.bind(null,id,row.id)}><input name="name" aria-label="Nombre" defaultValue={row.name} required/><label><input type="checkbox" name="active" defaultChecked={Boolean(row.enabled)}/> Activo</label><button name="op" value="save">Guardar</button></form></details>}{access?.remove && <details><summary>Dar de baja</summary><form action={updateCatalog.bind(null,id,row.id)}><button name="op" value="remove">Confirmar baja</button></form></details>}</td></tr>)}</tbody></table>
    {!records.length && <p className="empty-state">Sin resultados</p>}
    <nav className="pagination">{page>1 && <Link href={href(page-1)}>Anterior</Link>}Página {page}{records.length>50 && <Link href={href(page+1)}>Siguiente</Link>}</nav></div>
  </Shell>;
}
