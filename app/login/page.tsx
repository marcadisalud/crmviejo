"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(loginAction, null);
  return <main className="login-page">
    <div className="login-art"><div className="brand-mark">m<span>+</span></div><div><p>Marcadi</p><h1>Todo tu trabajo, en un solo lugar.</h1></div><div className="art-line" /></div>
    <div className="login-panel"><div className="login-card"><span className="mini-brand">MARCADI<span>+</span></span><h2>Bienvenido de nuevo</h2><p className="muted">Accede con tu cuenta de administrador del CRM.</p>
      <form action={action} className="form-stack"><label>Usuario<input name="login" autoComplete="username" required placeholder="Tu usuario" /></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" required placeholder="Tu contraseña" /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="primary-button" disabled={pending}>{pending ? "Entrando…" : "Entrar al CRM"}</button></form>
    </div></div>
  </main>;
}
