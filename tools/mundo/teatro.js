// Tras sus pasos · el teatro de parábolas del multijugador (escenario en el campamento de las tribus).
// Cada parábola tiene 4 papeles; con menos actores, a cada uno le tocan varios (papel % actores).
// Cada paso: [papel, marca (0 centro, 1 izquierda, 2 derecha), línea correcta, otra, otra]. Las líneas cuentan la parábola
// con palabras simples y fieles al texto; las otras dos son las que no corresponden. Las acciones van entre paréntesis.
export const TEA = [
  { n: 'El hijo que volvió', ref: 'Lucas 15:11-32', roles: ['Hijo menor', 'Padre', 'Hijo mayor', 'Siervo'], pasos: [
    [0, 0, 'Padre, dame ahora la parte de la herencia que me toca.', 'Padre, regalame tu casa y tus campos para siempre.', 'Padre, me voy a estudiar para ser sacerdote en el templo.'],
    [0, 1, 'Gasté todo en una vida loca… y ahora cuido cerdos y paso hambre.', 'Me hice rico en otro país y vuelvo para comprar la casa.', 'Encontré un tesoro escondido en un campo.'],
    [0, 1, 'Volveré a mi padre y le diré: pequé contra el cielo y contra ti.', 'Voy a pedir otra herencia: total, mi padre tiene de sobra.', 'Mejor me quedo acá: nadie me va a recibir.'],
    [1, 0, '¡Rápido! Traigan la mejor túnica: mi hijo estaba perdido y lo encontré.', 'Primero vas a trabajar diez años como esclavo.', 'No te conozco: andate de mi casa.'],
    [3, 2, 'Tu hermano volvió, y tu padre mandó preparar el ternero más gordo.', 'Tu hermano volvió a pedir más plata.', 'Tu padre se fue de viaje y no vuelve.'],
    [2, 2, 'Todos estos años te serví, y nunca me diste ni un cabrito para festejar.', '¡Qué alegría! Yo mismo voy a preparar la fiesta.', 'Entonces yo también me voy con mi parte de la herencia.'],
    [1, 2, 'Hijo, siempre estás conmigo; pero tu hermano estaba muerto y volvió a vivir.', 'Tenés razón: voy a echar a tu hermano.', 'Andá vos a cuidar los cerdos ahora.']] },
  { n: 'El buen samaritano', ref: 'Lucas 10:30-37', roles: ['Viajero', 'Sacerdote', 'Levita', 'Samaritano'], pasos: [
    [0, 0, '¡Auxilio! Unos ladrones me golpearon y me dejaron medio muerto.', '¡Qué lindo día para caminar hasta Jericó!', 'Soy un rey y exijo un carro.'],
    [1, 1, '(Lo ve tirado… y pasa por el otro lado del camino.)', '(Lo levanta y lo lleva a su casa.)', '(Le da todo el dinero que tiene.)'],
    [2, 1, '(También lo mira… y sigue de largo por el otro lado.)', '(Se queda toda la noche curándolo.)', '(Llama a los soldados romanos.)'],
    [3, 0, 'Pobre hombre… le voy a vendar las heridas con aceite y vino.', 'No es de mi pueblo: que lo ayude otro.', 'Me llevo lo poco que le quedó.'],
    [3, 2, 'Posadero, cuidalo; si gastás de más, te lo pago a la vuelta.', 'Posadero, echalo cuando se despierte.', 'Que pague él cuando se cure.'],
    [0, 2, '¿Quién fue mi prójimo? El que tuvo compasión de mí.', 'Mi prójimo fue el sacerdote, porque es el más importante.', 'Nadie: me arreglé solo.']] },
  { n: 'El sembrador', ref: 'Mateo 13:3-9, 18-23', roles: ['Sembrador', 'Pájaro', 'Espinos', 'Buena tierra'], pasos: [
    [0, 0, 'Salgo a sembrar: tiro la semilla por todo el campo.', 'Guardo la semilla para que nadie la toque.', 'Siembro solo en una maceta, adentro de casa.'],
    [1, 1, '¡Semillas en el camino! Me las como antes de que broten.', 'Riego con cuidado las semillas del camino.', 'Les hago un nido para que crezcan.'],
    [2, 1, 'Crezco al lado de la planta… y la ahogo.', 'Le doy sombra para que crezca mejor.', 'Me corro a un lado para dejarla crecer.'],
    [3, 2, 'En mí la semilla echa raíz y da fruto: treinta, sesenta y hasta cien.', 'En mí la semilla se seca enseguida.', 'En mí nunca crece nada.'],
    [0, 2, 'La semilla es la palabra de Dios: el que la oye y la entiende da fruto.', 'La semilla es el dinero: gana el que tiene más.', 'La semilla es un secreto que nadie puede entender.']] },
  { n: 'Las dos casas', ref: 'Mateo 7:24-27', roles: ['Hombre sabio', 'Hombre necio', 'Tormenta', 'Vecino'], pasos: [
    [0, 1, 'Cavo hondo y construyo mi casa sobre la roca.', 'Construyo rápido sobre la arena: total, no llueve.', 'No construyo nada: duermo afuera.'],
    [1, 2, 'Yo construyo sobre la arena: así termino antes.', 'Yo cavo hasta la roca, aunque tarde más.', 'Le pido al sabio que me ayude a hacerla bien.'],
    [2, 0, '¡Llegan la lluvia, las crecientes y los vientos contra las casas!', 'Cae una gotita y paro enseguida.', 'Les llevo flores a las casas.'],
    [3, 1, '¡La casa sobre la roca quedó firme!', '¡La casa sobre la roca se cayó!', '¡Las dos casas salieron volando!'],
    [3, 2, '¡Y la casa sobre la arena se derrumbó con gran estruendo!', 'La casa sobre la arena quedó intacta.', 'La arena se convirtió en roca.'],
    [0, 0, 'El que oye las palabras de Jesús y las obedece es como yo.', 'El que tiene más plata es como yo.', 'El que nunca escucha a nadie es como yo.']] }
];
