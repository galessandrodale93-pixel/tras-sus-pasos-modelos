// De qué TP es una entrega. En Maranata hay dos (TP 1 «Su casa, su presencia» y TP 2 «Asombro»); en las carreras hay uno solo.
// Se mira el nombre del formulario, después el libro que escribió el alumno y al final el nombre del archivo.
// Si nada alcanza para saberlo, queda como «TP»: el panel de tutores lo muestra igual, para que alguien lo mire.
export function itemTp(programa: string, ...pistas: unknown[]): string {
  if (programa !== "Maranata") return "TP";
  for (const p of pistas) {
    const t = String(p ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), dos = /asombro/.test(t), uno = /su[\W_]*casa|presencia/.test(t);
    if (dos !== uno) return dos ? "TP 2" : "TP 1";
  }
  return "TP";
}
