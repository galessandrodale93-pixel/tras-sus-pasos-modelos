// Cada devocional nace entero de acá: nombre, tema, la frase con la que arranca el día 1 (tal cual está en la Biblia), siete imágenes, siete pasajes y los dos que lo continúan cuando son 21 días
const DEVS=[
["Todo es gracia","La gracia","es el regalo de Dios,",[1,14,17,9,6,18,10],["Efesios 2:1-10","Lucas 15:11-24","Juan 8:2-11","Romanos 5:1-8","Tito 3:3-7","2 Corintios 12:7-10","Lucas 19:1-10"],[6,9]],
["Hay esperanza","La esperanza","Cada mañana se renuevan sus misericordias; ¡grande es su fidelidad!",[6,4,23,22,10,2,11],["Lamentaciones 3:19-26","Romanos 8:18-28","Salmos 42:1-5","Isaías 40:27-31","1 Pedro 1:3-9","Juan 11:20-27","Jeremías 29:10-14"],[4,14]],
["El Señor es mi pastor","Descansar en Él","El Señor es mi pastor, nada me falta.",[0,11,20,13,14,23,1],["Salmos 23","Salmos 23:2-3","Salmos 23:4","Salmos 23:5","Salmos 23:6","Juan 10:7-15","Lucas 15:3-7"],[8,3]],
["Cerca de Jesús","Conocerlo a Él","la vida era la luz de los hombres.",[2,4,17,0,8,9,10],["Juan 1:1-14","Colosenses 1:15-20","Marcos 2:1-12","Juan 10:7-15","Juan 13:1-15","Lucas 23:33-43","Juan 20:11-18"],[0,10]],
["Pasos de fe","La fe","la fe es la certeza de lo que se espera, la convicción de lo que no se ve.",[5,7,18,4,1,11,17],["Hebreos 11:1-6","Génesis 12:1-5","Marcos 4:35-41","Mateo 14:22-33","Marcos 9:17-27","Habacuc 3:17-19","Lucas 7:1-10"],[1,5]],
["Aprender a orar","La oración","entra en tu cuarto, cierra la puerta, y ora a tu Padre",[3,7,18,19,0,10,12],["Mateo 6:5-15","Lucas 11:5-13","Salmos 63:1-8","1 Samuel 1:9-18","Filipenses 4:4-9","Marcos 14:32-42","Santiago 5:13-18"],[4,10]],
["Libres para perdonar","El perdón","Dichoso aquel a quien se le perdonan sus transgresiones,",[10,1,23,11,8,18,6],["Salmos 32:1-7","Mateo 18:21-35","Colosenses 3:12-15","Génesis 50:15-21","Lucas 7:36-50","Salmos 51:1-12","Miqueas 7:18-20"],[0,7]],
["En casa, con Dios","La familia","Amarás al Señor tu Dios con todo tu corazón,",[13,20,3,0,11,14,12],["Deuteronomio 6:4-9","Josué 24:14-15","Salmos 127","Efesios 6:1-4","Rut 1:14-18","Lucas 2:41-52","1 Corintios 13:4-8"],[6,12]],
["Somos Sus hijos","La identidad","¡Miren qué gran amor nos ha dado el Padre,",[23,7,1,21,6,4,18],["1 Juan 3:1-3","Salmos 139:1-14","Gálatas 4:1-7","1 Pedro 2:9-10","2 Corintios 5:16-21","Isaías 43:1-4","Lucas 3:21-22"],[0,13]],
["Llenos de Su Espíritu","El Espíritu Santo","No los dejaré huérfanos. Vendré a ustedes.",[4,15,22,10,11,18,16],["Juan 14:15-20","Hechos 2:1-13","Romanos 8:12-17","Gálatas 5:16-25","Ezequiel 37:1-10","Juan 16:7-15","Hechos 4:23-31"],[5,12]],
["Solo para Ti","La adoración","postrémonos reverentes, arrodillémonos ante el Señor,",[21,17,3,8,13,6,19],["Salmos 95:1-7","Juan 4:19-26","Salmos 27:4-8","Lucas 10:38-42","Juan 12:1-8","Romanos 12:1-2","Apocalipsis 5:8-14"],[3,5]],
["Manos que sirven","El servicio","el Hijo del Hombre no vino a ser servido, sino a servir,",[8,16,11,14,13,19,12],["Marcos 10:42-45","Juan 13:12-17","Romanos 12:3-8","Mateo 25:34-40","Hechos 6:1-7","Gálatas 6:7-10","1 Pedro 4:8-11"],[12,10]],
["Juntos, un solo cuerpo","La iglesia","Partían el pan en las casas y compartían la comida con alegría y generosidad,",[12,16,21,7,13,2,20],["Hechos 2:42-47","1 Corintios 12:12-20","Efesios 4:1-6","Juan 17:20-23","Hebreos 10:23-25","Romanos 12:9-16","Salmos 133"],[11,9]],
["De día y de noche","La Palabra","He guardado tu palabra en mi corazón,",[19,3,5,1,16,22,11],["Salmos 119:9-16","2 Timoteo 3:14-17","Mateo 7:24-27","Lucas 24:25-32","Nehemías 8:1-8","Isaías 55:8-11","Mateo 13:18-23"],[5,4]],
["Él viene","Jesús vuelve","volveré y los recibiré en mi casa;",[22,6,2,12,4,7,0],["Juan 14:1-6","Hechos 1:6-11","Tito 2:11-14","Mateo 25:1-13","1 Tesalonicenses 5:4-11","2 Pedro 3:8-13","Apocalipsis 21:1-7"],[1,10]]];
// El versículo de cada frase de entrada, y cuál aparece primero al entrar
const VX=[8,23,1,4,1,6,1,5,1,18,6,45,46,11,3],PRI=2;
// Las tres preguntas de la reflexión, una por vez, y cómo arrancar cada respuesta
const TRES=[["¿Qué te muestra de Dios?",["Dios se muestra ","Él es un Dios que ","Jesús "]],["¿Qué te frenó al leerlo?",["Hay algo que me frenó: ","Yo también ","Me sorprende que "]],[p=>`¿Cómo se vive esto un día cualquiera, ${p}?`,["Esta semana, cuando ","Hoy alguien necesita ","En casa, "]]];

// La oración para empezar. A Dios se le habla de «tú». La primera línea cambia según para quién es
const ORI={iglesia:'Señor, aquí está mi iglesia.',jovenes:'Señor, aquí están nuestros jóvenes.',familias:'Señor, aquí están nuestras familias.',grupo:'Señor, aquí está mi grupo.'},ORI0=['Tú conoces cada nombre y cada casa.','Habla primero a mi corazón.','Que estas palabras nazcan de Ti','y nos acerquen más a Jesús.'];
