export const resources = {
  contactos: {
    label: "Contactos",
    singular: "Contacto",
    table: "contacto",
    id: "pk_contacto",
    name: "conta_nombre",
    email: "conta_email",
    phone: "conta_telefono",
    date: "conta_fechaalta",
    place: "conta_localidad",
    note: "conta_observaciones",
    where: "conta_borrado=0",
  },
  clientes: {
    label: "Clientes",
    singular: "Cliente",
    table: "cliente",
    id: "pk_cliente",
    name: "cli_nombre",
    email: "cli_email",
    phone: "cli_telefono",
    date: "cli_fechacreacion",
    place: "cli_poblacion",
    note: "cli_observaciones",
    where: "cli_borrado=0",
  },
  franquicias: {
    label: "Franquicias",
    singular: "Franquicia",
    table: "franquicia",
    id: "pk_franquicia",
    name: "fra_nombre",
    email: "fra_email",
    phone: "fra_telefono",
    date: "fra_fechacreacion",
    place: "fra_poblacion",
    note: "fra_observaciones",
    where: "fra_borrado=0",
  },
  tickets: {
    label: "Tickets",
    singular: "Ticket",
    table: "ticket",
    id: "pk_ticket",
    name: "tic_nombre",
    email: "",
    phone: "",
    date: "tic_fechacreacion",
    place: "",
    note: "tic_mensajeinicial",
    where: "tic_borrado=0",
  },
} as const;

export type ResourceKey = keyof typeof resources;

export function getResource(key: string) {
  return Object.prototype.hasOwnProperty.call(resources, key) ? resources[key as ResourceKey] : null;
}
