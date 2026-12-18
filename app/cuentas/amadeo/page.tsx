import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { allowedMenu } from "@/lib/menu";
import { Shell } from "@/components/shell";
import { syncAmadeoPassword } from "./actions";

export default async function AmadeoAccess({ searchParams }: {
  searchParams: Promise<{ error?: string; updated?: string }>;
}) {
  const user = await requireUser();
  if (!user.root || !(await allowedMenu(user.id)).some(item => item.men_link === "usuarios.php")) notFound();
  const status = await searchParams;
  return <Shell user={user} active="/modulos">
    <Link href="/modulos">← Volver a módulos</Link>
    <h1>Acceso de Amadeo</h1>
    <p>Escribe aquí la contraseña que funciona ahora en el CRM antiguo. Se actualizará solo su cuenta en esta web.</p>
    {status.error && <p role="alert" className="form-error">Las contraseñas no coinciden o están vacías.</p>}
    {status.updated && <p role="status" className="success-message">Contraseña actualizada. Amadeo ya puede probar el acceso.</p>}
    <form action={syncAmadeoPassword} className="surface activity form-stack">
      <label>Contraseña actual del CRM antiguo<input type="password" name="password" autoComplete="new-password" required maxLength={255}/></label>
      <label>Repetir contraseña<input type="password" name="confirmation" autoComplete="new-password" required maxLength={255}/></label>
      <button className="primary-button">Actualizar acceso</button>
    </form>
  </Shell>;
}
