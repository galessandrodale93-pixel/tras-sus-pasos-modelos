// Contenido del prototipo: Juan 15:1-8
const V=["Yo soy la [0|verdadera vid], y mi Padre es el [1|viticultor].",
"Todo [2|sarmiento] que en mí no da fruto, lo quita. Todo sarmiento que da fruto, lo [3|poda] para que dé más fruto.",
"Ustedes ya están [3|limpios] por la palabra que les he dicho.",
"[4|Permanezcan] en mí, y yo en ustedes. Como el sarmiento no puede dar fruto por sí mismo si no permanece en la vid, así tampoco ustedes, si no permanecen en mí.",
"Yo soy la vid. Ustedes son los sarmientos. El que [4|permanece] en mí y yo en él da mucho [5|fruto], porque sin mí no pueden hacer nada.",
"El que no permanece en mí, es arrojado como pámpano y se seca; los recogen, los echan al fuego y se queman.",
"Si [4|permanecen] en mí, y mis palabras permanecen en ustedes, pedirán todo lo que quieran, y se les hará.",
"En esto es [6|glorificado] mi Padre, en que den mucho [5|fruto]; y así serán mis discípulos."];
const PAL=[["verdadera","ἀληθινή","alethiné","Real, genuina, la que cumple lo que las otras anunciaban. Jesús es la vid a la que apuntaba toda la historia de Israel."],
["viticultor","γεωργός","georgós","El que trabaja la tierra y cuida la planta con sus manos. Jesús le da ese lugar al Padre."],
["sarmiento","κλῆμα","kléma","La rama de la vid. En el Nuevo Testamento la palabra aparece solamente en este capítulo."],
["podar y limpiar","καθαίρει · καθαροί","kathaírei · katharoí","«Lo poda» (v. 2) y «limpios» (v. 3) salen de la misma raíz. En griego, podar la rama es limpiarla."],
["permanecer","μένω","méno","Quedarse, habitar, seguir en un lugar. Es la palabra de quien hace de un sitio su casa."],
["fruto","καρπός","karpós","Lo que la planta produce por la vida que lleva adentro."],
["glorificar","δοξάζω","doxázo","Mostrar la grandeza de alguien, darle honra. El fruto deja ver cómo es el Padre."]];
const HER={
dato:{n:"Un dato que impacte",i:'<path d="M12 3a6 6 0 0 0-3.500 10.900V17h7v-3.100A6 6 0 0 0 12 3zM9.500 20.500h5"/>',l:[
["v. 4-7","En griego, «permanecer» aparece 7 veces en apenas 4 versículos. Jesús insiste en eso antes que en ninguna otra cosa."],
["v. 2, 5 y 8","El fruto va creciendo: primero «fruto», después «más fruto», y al final «mucho fruto»."],
["v. 2-3","En griego, «lo poda» y «limpios» vienen de la misma raíz. La tijera del Padre es una forma de limpiar."],
["v. 1","Es la última de las grandes frases «Yo soy» con una imagen en Juan. La dice la noche antes de la cruz, a amigos que están por quedarse solos."]]},
textos:{n:"Otros textos que lo dicen",i:'<path d="M9 15l6-6M10.500 6.500l2-2a4.200 4.200 0 0 1 6 6l-2 2M13.500 17.500l-2 2a4.200 4.200 0 0 1-6-6l2-2"/>',l:[
["«Sin mí no pueden hacer nada» → 2 Corintios 3:5","No es que nos consideremos competentes en nosotros mismos para afirmar que algo proviene de nosotros. Nuestra competencia proviene de Dios."],
["«Da mucho fruto» → Salmo 1:3","Es como un árbol plantado junto a corrientes de agua, que da su fruto a su tiempo, y cuyas hojas no se marchitan. Todo lo que hace prospera."],
["«Lo poda» → Hebreos 12:11","Es verdad que ninguna disciplina al presente parece ser causa de gozo, sino de tristeza; pero después da fruto apacible de justicia a los que en ella han sido entrenados."],
["«Yo en él» → Gálatas 2:20","He sido crucificado con Cristo, y ya no vivo yo, sino que Cristo vive en mí."],
["«Fruto» → Gálatas 5:22-23","El fruto del Espíritu es amor, alegría, paz, paciencia, amabilidad, bondad, fidelidad, humildad y dominio propio."],
["«La verdadera vid» → Jeremías 2:21","Yo te había plantado como una vid de la mejor calidad, con una semilla totalmente pura. ¿Cómo es que te has vuelto ante mis ojos una vid extraña y degenerada?"],
["«Glorificado mi Padre» → Mateo 5:16","Así debe brillar su luz delante de los demás, para que vean sus buenas obras y glorifiquen a su Padre que está en los cielos."]]},
palabra:{n:"Qué significa esta palabra",i:'<path d="M4 19L9.500 5h1L16 19M6 14.500h8M17 9.500c3-1 4 .5 4 2.500v7M21 14c-5-.5-5.500 5-2 5 1 0 2-1 2-2"/>',l:PAL.map(p=>[p[0]+" · "+p[2],p[3],p[1]])},
epoca:{n:"Cómo era en esa época",i:'<path d="M3 20h18M5 20V9M19 20V9M9.500 20v-8M14.500 20v-8M3 9l9-6 9 6z"/>',l:[
["La vid era Israel","Los profetas y los salmos hablaban del pueblo como una vid plantada por Dios (Salmo 80:8, Isaías 5:1-7). Cuando Jesús dice «yo soy la vid verdadera», sus discípulos entienden que está diciendo algo enorme."],
["Cómo se trabajaba una viña","El viticultor cortaba las ramas muertas y también podaba las sanas, para que la fuerza de la planta fuera al fruto."],
["La vid de oro del Templo","El historiador judío Josefo cuenta que sobre la entrada del santuario había una vid de oro con racimos enormes. Era la imagen de Israel a la vista de todos."],
["La madera de la vid","Era blanda y no servía para construir. Ezequiel 15 pregunta qué se puede hacer con ella, y la respuesta es: leña. Una rama de vid vive para una sola cosa, dar fruto."]]}};
const ESD=[["Quiero claridad",["Si se llevan una sola frase, ¿cuál es?","¿Alguien que entra por primera vez a la iglesia entendería esto?","¿Qué parte tuviste que explicar dos veces? ¿Cómo la dirías más simple?"]],
["Me cuesta dividirlo",["¿Dónde cambia algo en el pasaje: quién habla, qué pide, qué promete?","¿Podés ponerle a cada parte un título de 5 palabras?","¿Qué tiene que escuchar primero la gente para entender lo que sigue?"]],
["Quiero ser preciso",["¿Esto lo dice el texto, o es una aplicación tuya?","¿Qué entendieron los que estaban sentados con Jesús esa noche?","¿El versículo que sumaste dice eso mismo en su propio pasaje?"]],
["Quiero profundizar",["¿Qué palabra de este pasaje vale la pena abrir en el original?","¿Dónde más aparece esta verdad en la Biblia?","¿Qué te muestra del Padre este texto?"]],
["Quiero llegar al corazón",["¿Dónde se ve a Jesús en este mensaje?","¿A quién de tu iglesia le vas a estar hablando mientras decís esto?","¿Qué esperás que cambie el lunes?"]]];
const CLAS=[["Charles Simeon","Sobre Juan 15:1-2",["Cristo es la vid: nuestra unión con él y nuestra dependencia de él","El Padre es el viticultor","Trata a cada rama según su estado"],"Cierra con una pregunta para examinarse: ¿somos ramas vivas de la vid verdadera?","https://truthaccordingtoscripture.com/commentaries/shh/john-15.php"],
["Alexander Maclaren","Sobre Juan 15:1-4",["La Vid, en la unidad viva de todas sus partes","El Viticultor, y cómo cuida la vid","Las ramas que permanecen en la Vid, y por eso dan fruto"],"Mirá cómo cada punto sale de un personaje de la imagen: la vid, el viticultor, las ramas.","https://biblehub.com/commentaries/maclaren/john/15.htm"],
["Charles Spurgeon","Sobre Juan 15:5, «Sin mí nada», 1881",["Un anhelo de esperanza","Un temblor de temor","Una visión de fracaso total","Una voz de sabiduría","Un canto de contentamiento"],"Tomó una sola frase y la recorrió por lo que despierta en el que escucha.","https://www.spurgeon.org/resource-library/sermons/without-christ-nothing"]];
const USOS=["Todos","Bosquejos","Ilustraciones","Sermones","Homilética","Comentarios","Exégesis","Hermenéutica","Oratoria"];
const LIB=[
["Bosquejos para sermones sobre toda la Biblia","Charles Simeon",1,"#23483b","Más de 2.500 bosquejos que recorren toda la Biblia.","Para ver cómo dividir un pasaje.",1],
["Exposiciones de la Sagrada Escritura","Alexander Maclaren",1,"#5b2a2e","Sermones expositivos con divisiones muy claras.","Para aprender a sacar los puntos del texto mismo.",1],
["Sermones","Charles Spurgeon",3,"#1f3f5b","Miles de sermones predicados en Londres durante casi 40 años.","Para ver cómo un sermón lleva a Jesús.",1],
["El Ilustrador Bíblico","Joseph Exell",2,"#6a4a1e","Ilustraciones, anécdotas y extractos de sermones por versículo.","Para encontrar un ejemplo que ayude a entender.",0],
["El Comentario del Púlpito","Spence y Exell",1,"#3a3355","Explicación del texto y, aparte, ideas para predicarlo.","Para cuando tenés el pasaje y buscás por dónde entrarle.",0],
["Preparación y entrega de sermones","John Broadus",4,"#2f6f6a","El manual clásico de predicación, publicado en 1870.","Para aprender a armar un sermón desde el principio.",0],
["Discursos a mis estudiantes","Charles Spurgeon",[4,8],"#7a3b22","Charlas de Spurgeon a los que se preparaban para predicar. Hay capítulos enteros sobre la voz, la atención de la gente, la postura y los gestos.","Para cuidar el corazón, la voz y la vida del que predica.",0],
["El pastor reformado","Richard Baxter",4,"#33422a","Un llamado de 1656 al que cuida a la iglesia.","Para predicarse primero a uno mismo.",0],
["Grandes textos de la Biblia","James Hastings",1,"#47324a","Los versículos más predicados, desarrollados punto por punto.","Para profundizar un texto conocido.",0],
["Estudios de palabras del Nuevo Testamento","Marvin Vincent",6,"#5b2a2e","Los matices del griego, explicados para el que no sabe griego.","Para abrir una palabra del pasaje.",0],
["Testamento Griego del Expositor","W. Robertson Nicoll",6,"#1f3f5b","Cinco tomos con notas sobre el texto griego, de 1897 a 1910.","Para ir frase por frase.",0],
["Gnomon del Nuevo Testamento","J. A. Bengel",6,"#6a4a1e","Notas muy breves y muy hondas, publicadas en 1742.","Para encontrar mucho en pocas palabras.",0],
["Comentario crítico del Nuevo Testamento","H. A. W. Meyer",6,"#3a3355","Exégesis detallada del texto griego.","Para resolver una frase difícil.",0],
["El Testamento Griego","Henry Alford",6,"#33422a","Notas de gramática y contexto, del siglo XIX.","Para comparar con otros exégetas.",0],
["Sobre la doctrina cristiana","Agustín de Hipona",[7,8],"#7a3b22","Cómo leer la Biblia y cómo enseñarla, desde la iglesia antigua. El libro 4 trata de la elocuencia del que predica.","Para unir la interpretación con el amor.",0],
["Hermenéutica bíblica","Milton Terry",7,"#2f6f6a","Manual clásico de interpretación, de 1883.","Para entender imágenes, parábolas y profecías.",0],
["Sobre la pronunciación y el gesto","John Wesley",8,"#1f3f5b","Doce páginas de 1749 para sus predicadores: la voz, la cara y las manos.","Para empezar por algo corto y muy práctico.",3],
["Diálogos sobre la elocuencia del púlpito","François Fénelon",8,"#47324a","Una conversación sobre cómo hablar para enseñar y llegar al corazón.","Para distinguir entre lucirse y servir.",0],
["Conferencias de Yale sobre la predicación","Henry Ward Beecher",8,"#33422a","Charlas de 1872 sobre la persona y la fuerza del que predica.","Para pensar cómo influye quién sos en lo que decís.",0],
["Conferencias sobre la predicación","Phillips Brooks",8,"#5b2a2e","Para Brooks, predicar es la verdad que llega a través de una persona.","Para predicar con tu propia voz.",0],
["Matthew Henry","Comentario",5,"#23483b","Comentario de toda la Biblia, cálido y pastoral.","Para entender el pasaje completo.",2],
["Juan Calvino","Comentario",5,"#5b2a2e","Explicación clara del sentido del texto.","Para precisar qué dice el autor bíblico.",2],
["John Gill","Comentario",5,"#1f3f5b","Versículo por versículo, con mucho trasfondo judío.","Para el contexto y las costumbres.",2],
["Adam Clarke","Comentario",5,"#6a4a1e","Notas de idioma, historia y costumbres.","Para encontrar datos que abren el texto.",2],
["Jamieson, Fausset y Brown","Comentario",5,"#3a3355","Breve y directo.","Para una consulta rápida.",2],
["Keil y Delitzsch","Comentario",5,"#2f6f6a","Estudio del Antiguo Testamento desde el hebreo.","Para ir a fondo en un pasaje del Antiguo Testamento.",2]];
const EST=["En la lista para traducir","Ya podés ver su bosquejo de Juan 15","Ya está en Everoom","Completo, en español"];
const estL=i=>LEE[i]?(LEE[i].e?"Completo, en español":"Sus primeras 50 páginas, en español"):EST[LIB[i][6]];
