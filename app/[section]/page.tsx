import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { resourceMenu } from "@/lib/resource-access";
import { rows } from "@/lib/db";
import { getResource } from "@/lib/resources";
import { Shell } from "@/components/shell";
import type { RowDataPacket } from "mysql2";

type Item = RowDataPacket & { id: number; name: string | null; email: string | null; phone: string | null; place: string | null; date: string | null };
type Count = RowDataPacket & { total: number };

export default async function ListPage({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ q?: string; page?: string }> }) {
  const { section } = await params;
  const resource = getResource(section);
  if (!resource) notFound();
  const user = await requireUser();
  if (!user.root) {
    const item = await resourceMenu(user.id, section as keyof typeof import("@/lib/resources").resources);
    if (!item) notFound();
    const query = await searchParams;
    const target = new URLSearchParams();
    if (query.q) target.set("q", query.q.slice(0, 100));
    if (query.page) target.set("page", query.page);
    redirect(`/modulos/${item.pk_menu}${target.size ? "?" + target : ""}`);
  }
  const query = await searchParams;
  const search = (query.q || "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(query.page || "1", 10) || 1);
  const filter = `${resource.where}${search ? ` AND (${resource.name} LIKE ?${resource.email ? ` OR ${resource.email} LIKE ?` : ""})` : ""}`;
  const values = search ? resource.email ? [`%${search}%`, `%${search}%`] : [`%${search}%`] : [];
  const [counts, items] = await Promise.all([
    rows<Count>(`SELECT COUNT(*) AS total FROM ${resource.table} WHERE ${filter}`, values),
    rows<Item>(`SELECT ${resource.id} AS id, ${resource.name} AS name, ${resource.email || "NULL"} AS email, ${resource.phone || "NULL"} AS phone, ${resource.place || "NULL"} AS place, ${resource.date} AS date FROM ${resource.table} WHERE ${filter} ORDER BY ${resource.id} DESC LIMIT 25 OFFSET ?`, [...values, (page - 1) * 25]),
  ]);
  const total = Number(counts[0].total);
  const pageHref = (number: number) => `/${section}?${new URLSearchParams({ ...(search ? { q: search } : {}), page: String(number) })}`;
  return <Shell user={user} active={`/${section}`}><div className="page-heading"><div><p className="eyebrow">Directorio</p><h1>{resource.label}</h1><p className="intro">{total.toLocaleString("es-ES")} registros {search ? "encontrados" : "disponibles"}</p></div></div><div className="surface directory"><form className="search-form" action={`/${section}`}><Search size={19} /><input name="q" defaultValue={search} placeholder={`Buscar ${resource.label.toLowerCase()} por nombre${resource.email ? " o correo" : ""}`} aria-label="Buscar" /><button>Buscar</button></form><div className="table-wrap"><table><thead><tr><th>Nombre</th><th>{resource.email ? "Correo" : "Ubicación"}</th><th>{resource.phone ? "Teléfono" : "Fecha"}</th><th></th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><Link className="record-name" href={`/${section}/${item.id}`}>{item.name || "Sin nombre"}</Link><small>#{item.id}</small></td><td>{item.email || item.place || "—"}</td><td>{item.phone || (item.date ? new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(new Date(item.date)) : "—")}</td><td><Link className="row-arrow" href={`/${section}/${item.id}`} aria-label={`Abrir ${item.name}`}><ArrowRight size={18} /></Link></td></tr>)}</tbody></table>{items.length === 0 && <div className="empty-state">No hay resultados para esta búsqueda.</div>}</div><div className="pagination"><span>Página {page} de {Math.max(1, Math.ceil(total / 25))}</span><div>{page > 1 && <Link href={pageHref(page - 1)}>Anterior</Link>}{page * 25 < total && <Link href={pageHref(page + 1)}>Siguiente</Link>}</div></div></div></Shell>;
}
