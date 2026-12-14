"use server";
import { requireUser } from "@/lib/auth";
import { catalogPermissions } from "@/lib/catalog-permissions";
import { execute } from "@/lib/db";
import { revalidatePath } from "next/cache";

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
