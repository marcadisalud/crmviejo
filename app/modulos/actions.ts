"use server";
import { requireUser } from "@/lib/auth";
import { catalogPermissions } from "@/lib/catalog-permissions";
import { execute } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { allowedMenu } from "@/lib/menu";
import { editableFields, findListing } from "@/lib/listings";

export async function saveListing(menuId:number, record:string, form:FormData) {
  const user = await requireUser();
  const item = (await allowedMenu(user.id)).find(entry => entry.pk_menu === menuId);
  if (!item) throw new Error("Acceso denegado");
  const spec = findListing(item);
  const fields = editableFields(item);
  if (!spec || !fields.length) throw new Error("Edición no disponible");
  const sets:string[] = [];
  const checks:string[] = [];
  const values:string[] = [];
  const previous:string[] = [];
  const url = "/modulos/"+menuId+"?record="+encodeURIComponent(record);
  for (const {field,limit} of fields) {
    const raw = form.get(field);
    const before = form.get("before_"+field);
    if (typeof raw !== "string" || typeof before !== "string" || raw === before) continue;
    const value = raw.trim();
    if (value.length > limit || (!value && field.endsWith("_nombre"))) redirect(url+"&status=invalid");
    sets.push("C."+field+"=?");
    checks.push("BINARY COALESCE(C."+field+",'')=BINARY ?");
    values.push(value);
    previous.push(before);
  }
  if (!sets.length) redirect(url);
  const where = ["U.usu_activo=1","U.usu_borrado=0","U.usu_root=1", ...spec.filters, "C."+spec.id+"=?", ...checks];
  const [result] = await execute(`UPDATE ${spec.table} C JOIN usuario U ON U.pk_usuario=?
    SET ${sets.join(",")} WHERE ${where.join(" AND ")}`,[user.id,...values,record,...previous]);
  if (!("affectedRows" in result) || result.affectedRows !== 1) redirect(url+"&status=conflict");
  revalidatePath("/modulos/"+menuId);
  redirect(url+"&status=saved");
}

export async function updateCatalog(menuId:number, recordId:number|null, form:FormData) {
  const user = await requireUser();
  const access = await catalogPermissions(user.id,menuId);
  if (!access) throw new Error("Acceso denegado");
  const {spec,active} = access;
  const op = form.get("op");
  const visible = spec.deleted ? " AND "+spec.deleted+"=0" : "";
  if (op==="remove" && access.remove && recordId) {
    await execute(`UPDATE ${spec.table} SET ${spec.deleted}=1 WHERE ${spec.id}=?${visible}`,[recordId]);
  } else {
    const name=String(form.get("name")??"").trim();
    if (!name) throw new Error("Introduce un nombre");
    const enabled=form.has("active")?1:0;
    if (op==="save" && access.edit && recordId) {
      await execute(`UPDATE ${spec.table} SET ${spec.name}=?,${active}=? WHERE ${spec.id}=?${visible}`,[name,enabled,recordId]);
    } else if (op==="create" && access.create && recordId===null) {
      await execute(`INSERT INTO ${spec.table} (${spec.name},${active}) VALUES (?,?)`,[name,enabled]);
    } else throw new Error("Operación no disponible");
  }
  revalidatePath("/modulos/"+menuId);
}
