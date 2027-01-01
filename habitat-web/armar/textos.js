// En la web hay cuenta y los archivos viven en /armar/. En la prueba, todo se simula
const WEB=!!window.HabitatAuth,RU=WEB?'/armar/':'';
// Textos y planes del armado de devocionales. Todo lo que se lee en pantalla y se puede corregir está acá.
const PARA={iglesia:['Toda la iglesia','De los más nuevos a los que llevan años','en tu iglesia'],jovenes:['Los jóvenes','Con lo que viven hoy','en la vida de un joven'],familias:['Las familias','Para leerlo juntos en la mesa','en una casa'],grupo:['Un grupo pequeño','Para conversarlo cuando se juntan','en tu grupo']};
const DIAS={5:['5 días','De lunes a viernes. Para el primero, es ideal.'],7:['7 días','Una semana entera.'],21:['21 días','Tres semanas. Va muy bien con un ayuno o un comienzo de año.']};
const LIBS=['Salmo 23','Filipenses','Santiago','Rut','Juan'];
// Paso 4. Preguntas para tu gente, según para quién es
const PREG={
iglesia:["¿Dónde ves esto en tu vida esta semana?","¿Qué te cuesta soltar en las manos de Jesús?","¿A quién le haría bien escuchar esto hoy?","¿Qué paso concreto podés dar antes de que termine el día?"],
jovenes:["¿En qué momento de tu día te olvidás de esto?","¿Qué cambiaría en tus amistades si lo vivieras hoy?","¿Qué le preguntarías a Jesús sobre este texto?","¿Con quién te animás a hablar de esto esta semana?"],
familias:["¿Qué le agradecemos a Dios hoy, cada uno con una cosa?","¿Cuándo lo vivimos en casa por última vez?","¿Cómo podemos ayudarnos entre nosotros con esto?","¿Por qué familia oramos esta noche?"],
grupo:["¿Qué frase del texto te quedó, y por qué?","¿Dónde te encuentra hoy este pasaje?","¿Cómo te podemos acompañar en esto?","¿Qué hacemos juntos esta semana con lo que leímos?"]};
// Comienzos para la oración: se completan con palabras propias. A Dios se le habla de «tú»
const ORAC=["Señor, gracias porque Tú ","Padre, enséñanos a ","Jesús, hoy te entregamos ","Espíritu Santo, ayúdanos a "];
const CIG={verde:['#10251d','#2c5a4d','Verde'],bordo:['#3a1519','#7a3238','Bordó'],azul:['#0f2438','#2f5c80','Azul'],marron:['#35230f','#7a5a26','Marrón'],violeta:['#241f3a','#564a86','Violeta'],petroleo:['#0e2f30','#2c7470','Petróleo']};

const S23={d:[]},IGE={};
