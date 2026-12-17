import listings from "./listings.json";
import type { MenuItem } from "./menu";

export const reports = new Set(["graficas_citas.php", "graficas_ventas.php",
  "embudo_conversion.php", "totalclientes.php", "combinacliente.php"]);

export function findListing(item: MenuItem) {
  const link = item.men_link;
  if (!link || !Object.hasOwn(listings, link)) return;
  return listings[link as keyof typeof listings].find(spec => spec.menu === item.pk_menu);
}

const lengths: Record<string,number> = {
  prove_nombre:200, prove_personacontacto:150, prove_telefono:100, prove_telefono2:100,
  cenf_nombre:200, cenf_email:200, cenf_personacontacto:255, cenf_telefono:20, cenf_especialidad:150,
  ori_nombre:100, ori_descripcion:255, equ_nombre:100, sum_nombre:255, sum_descripcion:255,
  prod_nombre:150, prod_descripcion:4000, maq_modelo:150, maq_numeroserie:100, maq_numerolote:100,
  inm_nombre:255, inm_poblacion:255, pro_nombre:150, eve_nombre:200, prom_nombre:150,
  mat_marca:50, mat_modelo:150, gin_nombre:255, comp_nombre:255, comp_descripcion:4000,
  cale_nombre:200, per_nombre:200, per_apellido1:150, per_apellido2:150, per_telefono:20
};

export function editableFields(item: MenuItem) {
  const spec = findListing(item);
  if (!spec || !spec.listing || item.editableListing !== spec.listing) return [];
  return spec.fields.filter(field => Object.hasOwn(lengths,field))
    .map(field => ({field,limit:lengths[field]}));
}
