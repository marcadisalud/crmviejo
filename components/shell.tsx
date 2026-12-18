import Link from "next/link";
import { FolderOpen, Grid2X2, LayoutDashboard, LogOut, Menu, Search, ChevronDown } from "lucide-react";
import { logoutAction } from "@/app/actions";
import { allowedMenu, type MenuItem } from "@/lib/menu";
import type { ReactNode } from "react";

function destination(item: MenuItem) {
  return item.men_link === "archivos.php" ? "/documentos" : `/modulos/${item.pk_menu}`;
}

function MenuTree({ items, active }: { items: MenuItem[]; active: string }) {
  const roots = items.filter(item => item.fk_menu === 0);
  return <div className="menu-tree">
    {roots.map(group => {
      const children = items.filter(item => item.fk_menu === group.pk_menu);
      if (!children.length) return null;
      const selected = children.some(item => destination(item) === active);
      return <details className="menu-group" key={group.pk_menu} open={selected || undefined}>
        <summary className={selected ? "menu-group-label selected" : "menu-group-label"}>
          <span>{group.men_nombre}</span><ChevronDown size={16} aria-hidden="true"/>
        </summary>
        <div className="menu-children">
          {children.map(item => <Link key={item.pk_menu} prefetch={false}
            className={destination(item) === active ? "menu-child active" : "menu-child"}
            href={destination(item)}>{item.men_nombre}</Link>)}
        </div>
      </details>;
    })}
  </div>;
}

export async function Shell({ user, active, children }: {
  user: { id: number; name: string; login: string; root: boolean };
  active: string;
  children: ReactNode;
}) {
  const items = await allowedMenu(user.id);
  const hasDocuments = user.root || items.some(item => item.men_link === "archivos.php");
  return <div className="app-shell">
    <aside className="sidebar">
      <Link href="/" className="sidebar-brand">marcadi<span>+</span><small>Espacio de trabajo</small></Link>
      <nav aria-label="Secciones">
        <Link href="/" className={active === "/" ? "nav-link active" : "nav-link"}><LayoutDashboard size={18}/>Inicio</Link>
        <Link href="/modulos" className={active === "/modulos" ? "nav-link active" : "nav-link"}><Grid2X2 size={18}/>Todos los módulos</Link>
        {hasDocuments && <Link href="/documentos" className={active === "/documentos" ? "nav-link active" : "nav-link"}><FolderOpen size={18}/>Documentos</Link>}
        <MenuTree items={items} active={active}/>
      </nav>
      <div className="sidebar-bottom"><form action={logoutAction}><button className="logout"><LogOut size={18}/>Salir</button></form></div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <div className="mobile-brand">marcadi<span>+</span></div>
        <div className="topbar-search"><Search size={17}/><span>Consulta tus datos en cada sección</span></div>
        <div className="user-chip"><span className="avatar">{user.name.slice(0,1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.root ? "Administrador" : "Usuario"}</small></div></div>
      </header>
      <main className="content">{children}</main>
      <nav className="mobile-nav" aria-label="Navegación móvil">
        <Link href="/"><LayoutDashboard size={20}/>Inicio</Link>
        <Link href="/modulos"><Grid2X2 size={20}/>Módulos</Link>
        {hasDocuments && <Link href="/documentos"><FolderOpen size={20}/>Documentos</Link>}
      </nav>
      <details className="mobile-menu">
        <summary><Menu size={19}/> Menú completo</summary>
        <nav aria-label="Menú completo"><MenuTree items={items} active={active}/></nav>
      </details>
    </div>
  </div>;
}
