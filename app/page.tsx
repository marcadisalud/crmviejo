import Link from "next/link";
import { ArrowUpRight, ContactRound, UsersRound, Store, Ticket, Clock3 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { allowedMenu } from "@/lib/menu";
import { rows } from "@/lib/db";
import { Shell } from "@/components/shell";
import type { RowDataPacket } from "mysql2";

type CountRow = RowDataPacket & { total: number };
type RecentRow = RowDataPacket & { id: number; name: string; date: string | null; kind: string };

export default async function Dashboard() {
  const user = await requireUser();
  if (!user.root) {
    const menu = await allowedMenu(user.id);
    return <Shell user={user} active="/"><div className="page-heading"><div>
      <p className="eyebrow">Vista general</p><h1>Hola, {user.name.split(" ")[0]}</h1>
      <p className="intro">Tus secciones disponibles según los permisos del CRM.</p>
    </div></div><div className="surface activity"><h2>Tu espacio de trabajo</h2>
      <p>{menu.filter(item => item.men_link).length} secciones asignadas a tu cuenta.</p>
      <Link className="module-link" href="/modulos">Ver mis módulos</Link>
    </div></Shell>;
  }
  const [contacts, clients, franchises, tickets, recent] = await Promise.all([
    rows<CountRow>("SELECT COUNT(*) AS total FROM contacto WHERE conta_borrado=0"),
    rows<CountRow>("SELECT COUNT(*) AS total FROM cliente WHERE cli_borrado=0"),
    rows<CountRow>("SELECT COUNT(*) AS total FROM franquicia WHERE fra_borrado=0 AND fra_activo=1"),
    rows<CountRow>("SELECT COUNT(*) AS total FROM ticket WHERE tic_borrado=0 AND tic_resuelto=0"),
    rows<RecentRow>(`(SELECT pk_contacto AS id, conta_nombre AS name, conta_fechaalta AS date, 'Contacto' AS kind FROM contacto WHERE conta_borrado=0 ORDER BY conta_fechaalta DESC LIMIT 4)
      UNION ALL (SELECT pk_ticket AS id, tic_nombre AS name, tic_fechacreacion AS date, 'Ticket' AS kind FROM ticket WHERE tic_borrado=0 ORDER BY tic_fechacreacion DESC LIMIT 4) ORDER BY date DESC LIMIT 6`),
  ]);
  const cards = [
    { label: "Contactos", count: contacts[0].total, href: "/contactos", Icon: ContactRound, tone: "blue" },
    { label: "Clientes", count: clients[0].total, href: "/clientes", Icon: UsersRound, tone: "mint" },
    { label: "Franquicias activas", count: franchises[0].total, href: "/franquicias", Icon: Store, tone: "lavender" },
    { label: "Tickets abiertos", count: tickets[0].total, href: "/tickets", Icon: Ticket, tone: "peach" },
  ];
  return <Shell user={user} active="/"><div className="page-heading"><div><p className="eyebrow">Vista general</p><h1>Buenos días, {user.name.split(" ")[0]}</h1><p className="intro">Tu actividad de Marcadi, organizada para empezar.</p></div><div className="date-pill"><Clock3 size={16} /> {new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" }).format(new Date())}</div></div>
    <section className="metric-grid" aria-label="Resumen">{cards.map(({ label, count, href, Icon, tone }) => <Link key={href} href={href} className={`metric-card ${tone}`}><div className="metric-top"><Icon size={22} strokeWidth={1.7} /><ArrowUpRight size={18} /></div><strong>{Number(count).toLocaleString("es-ES")}</strong><span>{label}</span></Link>)}</section>
    <section className="dashboard-lower"><div className="surface activity"><div className="section-heading"><div><h2>Actividad reciente</h2><p>Últimos contactos y tickets registrados</p></div></div><div className="activity-list">{recent.map((item) => <Link href={`/${item.kind === "Ticket" ? "tickets" : "contactos"}/${item.id}`} key={`${item.kind}-${item.id}`} className="activity-item"><span className={`activity-icon ${item.kind === "Ticket" ? "peach" : "blue"}`}>{item.kind === "Ticket" ? <Ticket size={18} /> : <ContactRound size={18} />}</span><span className="activity-text"><strong>{item.name || "Sin nombre"}</strong><small>{item.kind}</small></span><time>{item.date ? new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" }).format(new Date(item.date)) : "—"}</time><ArrowUpRight size={17} /></Link>)}</div></div><div className="surface quick-panel"><h2>Acceso rápido</h2><p>Encuentra la información que necesitas.</p><div className="quick-links"><Link href="/contactos">Revisar contactos <ArrowUpRight size={17} /></Link><Link href="/tickets">Ver tickets pendientes <ArrowUpRight size={17} /></Link><Link href="/franquicias">Consultar franquicias <ArrowUpRight size={17} /></Link></div></div></section>
  </Shell>;
}
