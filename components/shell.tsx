import Link from "next/link";
import { LayoutDashboard, UsersRound, ContactRound, Store, Ticket, LogOut, Search, Grid2X2, FolderOpen } from "lucide-react";
import { logoutAction } from "@/app/actions";
import type { ReactNode } from "react";

const links = [
  { href: "/", label: "Inicio", Icon: LayoutDashboard },
  { href: "/modulos", label: "Módulos", Icon: Grid2X2 },
];

export function Shell({ user, active, children }: { user: { name: string; login: string; root: boolean }; active: string; children: ReactNode }) {
  const visibleLinks = user.root ? [...links,
    { href: "/documentos", label: "Documentos", Icon: FolderOpen },
    { href: "/contactos", label: "Contactos", Icon: ContactRound },
    { href: "/clientes", label: "Clientes", Icon: UsersRound },
    { href: "/franquicias", label: "Franquicias", Icon: Store },
    { href: "/tickets", label: "Tickets", Icon: Ticket },
  ] : links;
  return <div className="app-shell">
    <aside className="sidebar"><Link href="/" className="sidebar-brand">marcadi<span>+</span><small>Espacio de trabajo</small></Link><nav aria-label="Secciones">{visibleLinks.map(({ href, label, Icon }) => <Link key={href} href={href} className={`nav-link ${active === href ? "active" : ""}`}><Icon size={19} strokeWidth={1.8} /><span>{label}</span>{active === href && <span className="active-indicator" />}</Link>)}</nav><div className="sidebar-bottom"><form action={logoutAction}><button className="logout"><LogOut size={18} /> Salir</button></form></div></aside>
    <div className="main-shell"><header className="topbar"><div className="mobile-brand">marcadi<span>+</span></div><div className="topbar-search"><Search size={17} /><span>Consulta tus datos en cada sección</span></div><div className="user-chip"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.root ? "Administrador" : "Usuario"}</small></div></div></header><main className="content">{children}</main><nav className="mobile-nav" aria-label="Secciones móviles">{visibleLinks.map(({ href, label, Icon }) => <Link key={href} href={href} className={active === href ? "selected" : ""}><Icon size={20} /><span>{label}</span></Link>)}</nav></div>
  </div>;
}
