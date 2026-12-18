import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, MapPin, CalendarDays } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { resourceMenu } from "@/lib/resource-access";
import { rows } from "@/lib/db";
import { getResource } from "@/lib/resources";
import { saveRecord } from "@/app/actions";
import { Shell } from "@/components/shell";
import type { RowDataPacket } from "mysql2";

type Item = RowDataPacket & { id: number; name: string | null; email: string | null; phone: string | null; place: string | null; date: string | null; note: string | null };

export default async function DetailPage({ params, searchParams }: { params: Promise<{ section: string; id: string }>; searchParams: Promise<{ guardado?: string }> }) {
  const { section, id: rawId } = await params;
  const resource = getResource(section);
  const id = Number(rawId);
  if (!resource || !Number.isSafeInteger(id) || id < 1) notFound();
  const user = await requireUser();
  if (!user.root) {
    const item = await resourceMenu(user.id, section as keyof typeof import("@/lib/resources").resources);
    if (!item) notFound();
    redirect(`/modulos/${item.pk_menu}?record=${encodeURIComponent(rawId)}`);
  }
  const result = await rows<Item>(`SELECT ${resource.id} AS id, ${resource.name} AS name, ${resource.email || "NULL"} AS email, ${resource.phone || "NULL"} AS phone, ${resource.place || "NULL"} AS place, ${resource.date} AS date, ${resource.note} AS note FROM ${resource.table} WHERE ${resource.id}=? AND ${resource.where} LIMIT 1`, [id]);
  const item = result[0];
  if (!item) notFound();
  const { guardado } = await searchParams;
  return <Shell user={user} active={`/${section}`}><Link className="back-link" href={`/${section}`}><ArrowLeft size={17} /> Volver a {resource.label.toLowerCase()}</Link><div className="page-heading detail-heading"><div><p className="eyebrow">{resource.singular} #{id}</p><h1>{item.name || "Sin nombre"}</h1><p className="intro">Información y edición del registro</p></div></div>{guardado && <div className="success-message" role="status">Cambios guardados correctamente.</div>}<div className="detail-grid"><section className="surface detail-card"><h2>Datos principales</h2><div className="detail-facts">{item.email && <div><Mail size={18} /><a href={`mailto:${item.email}`}>{item.email}</a></div>}{item.phone && <div><Phone size={18} /><a href={`tel:${item.phone}`}>{item.phone}</a></div>}{item.place && <div><MapPin size={18} /><span>{item.place}</span></div>}{item.date && <div><CalendarDays size={18} /><span>{new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(new Date(item.date))}</span></div>}</div></section><section className="surface edit-card"><h2>Editar información</h2><form action={saveRecord} className="form-stack"><input type="hidden" name="section" value={section} /><input type="hidden" name="id" value={id} /><label>Nombre<input name="name" defaultValue={item.name || ""} required /></label>{resource.email && <label>Correo electrónico<input name="email" type="email" defaultValue={item.email || ""} /></label>}{resource.phone && <label>Teléfono<input name="phone" defaultValue={item.phone || ""} /></label>}<label>{section === "tickets" ? "Mensaje inicial" : "Observaciones"}<textarea name="note" rows={6} defaultValue={item.note || ""} /></label><button className="primary-button">Guardar cambios</button></form></section></div></Shell>;
}
