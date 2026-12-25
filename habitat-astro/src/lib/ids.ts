// Identificadores para lo que se da de alta desde los paneles.
// Dos personas pueden llamarse igual: cada alta recibe un id propio y se guarda con insertar (nunca reemplaza a otra).
import { q } from "./sem";

export const llano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase().slice(0, 60).replace(/^-|-$/g, "");

/** Un id legible y libre dentro de la colección: "juan-perez", y si ya existe "juan-perez-2", "juan-perez-3"… */
export async function idLibre(col: string, texto: string, sino = "persona"): Promise<string> {
  const base = llano(texto).length > 1 ? llano(texto) : sino;
  for (let i = 1; i < 40; i++) {
    const id = i === 1 ? base : base + "-" + i;
    if (!(await q(col).eq("_id", id).limit(1).find({ consistentRead: true } as never)).items.length) return id;
  }
  return base + "-" + crypto.randomUUID().slice(0, 8);
}
