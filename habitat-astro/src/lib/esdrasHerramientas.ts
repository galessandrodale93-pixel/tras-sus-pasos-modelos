// Lo que Esdras puede consultar en la biblioteca. Sus instrucciones no están acá: las guarda Habitat en una colección privada de Wix (EsdrasGuia).
export const HERRAMIENTAS = [
 {
  "name": "buscar_versiculos",
  "description": "Busca en toda la Reina-Valera 1909 los versículos más citados que contienen una o más palabras o temas en español. Usala varias veces, con sinónimos, para temas amplios.",
  "input_schema": {
   "type": "object",
   "properties": {
    "palabras": {
     "type": "array",
     "items": {
      "type": "string"
     }
    },
    "testamento": {
     "type": "string",
     "enum": [
      "antiguo",
      "nuevo",
      "toda"
     ]
    }
   },
   "required": [
    "palabras"
   ]
  }
 },
 {
  "name": "leer_pasaje",
  "description": "Devuelve el texto de una cita, por ejemplo «Romanos 8:28» o un capítulo entero, «Salmos 23».",
  "input_schema": {
   "type": "object",
   "properties": {
    "cita": {
     "type": "string"
    }
   },
   "required": [
    "cita"
   ]
  }
 },
 {
  "name": "palabra_original",
  "description": "Busca palabras hebreas y griegas por su sentido en español, su transliteración o su número de Strong. Devuelve definición, frecuencia, cómo la traduce la Reina-Valera y dónde aparece.",
  "input_schema": {
   "type": "object",
   "properties": {
    "palabra": {
     "type": "string"
    }
   },
   "required": [
    "palabra"
   ]
  }
 },
 {
  "name": "comentarios_clasicos",
  "description": "Lee qué dicen seis comentarios clásicos (Matthew Henry, Jamieson-Fausset-Brown, Adam Clarke, John Gill, Calvino, Keil y Delitzsch) sobre un versículo, o la introducción a un capítulo si no se indica versículo. Están en inglés. Usala en preguntas de interpretación, teología o cuando nombren a uno de esos autores. En «temas_en_ingles» poné de 2 a 5 palabras clave EN INGLÉS de lo que buscás (por ejemplo vow, sacrifice, virgin): los comentarios largos se recortan alrededor de esas palabras. Con «autor» leés a uno solo, mucho más extenso.",
  "input_schema": {
   "type": "object",
   "properties": {
    "cita": {
     "type": "string"
    },
    "autor": {
     "type": "string"
    },
    "temas_en_ingles": {
     "type": "array",
     "items": {
      "type": "string"
     }
    }
   },
   "required": [
    "cita"
   ]
  }
 },
 {
  "name": "diccionario_clasico",
  "description": "Busca un término EN INGLÉS en cuatro diccionarios bíblicos clásicos (Easton, Smith, Schaff, Hitchcock). Sirve para costumbres, objetos, lugares, personas y el significado de los nombres.",
  "input_schema": {
   "type": "object",
   "properties": {
    "termino_en_ingles": {
     "type": "string"
    },
    "temas_en_ingles": {
     "type": "array",
     "items": {
      "type": "string"
     },
     "description": "Palabras clave en inglés para ir a la parte que importa, por ejemplo death, crucified, Rome"
    }
   },
   "required": [
    "termino_en_ingles"
   ]
  }
 },
 {
  "name": "familia",
  "description": "Dice quiénes son los padres, hijos y hermanos de una persona de la Biblia, y qué parentesco hay entre dos.",
  "input_schema": {
   "type": "object",
   "properties": {
    "persona": {
     "type": "string"
    },
    "otra": {
     "type": "string"
    }
   },
   "required": [
    "persona"
   ]
  }
 },
 {
  "name": "cronologia",
  "description": "Consulta la cronología bíblica: cuándo vivió alguien, qué pasó antes y después, quiénes coincidieron. Pasá uno o varios nombres de personas, hechos, reyes, profetas, libros o imperios. Vacío devuelve las etapas.",
  "input_schema": {
   "type": "object",
   "properties": {
    "nombres": {
     "type": "array",
     "items": {
      "type": "string"
     }
    }
   },
   "required": [
    "nombres"
   ]
  }
 },
 {
  "name": "enciclopedia",
  "description": "Abre artículos de la enciclopedia bíblica por tema, persona o lugar. Si el artículo es largo devuelve el comienzo y la lista de secciones: volvé a llamarla con «seccion» para leer la que necesitás.",
  "input_schema": {
   "type": "object",
   "properties": {
    "tema": {
     "type": "string"
    },
    "seccion": {
     "type": "string"
    }
   },
   "required": [
    "tema"
   ]
  }
 },
 {
  "name": "estudiar_versiculo",
  "description": "Abre un versículo a fondo: el texto hebreo o griego palabra por palabra, las variantes de los manuscritos, varias traducciones, las notas de estudio y las referencias cruzadas. Usala para comparar traducciones, explicar por qué difieren o analizar una palabra en su versículo.",
  "input_schema": {
   "type": "object",
   "properties": {
    "cita": {
     "type": "string"
    }
   },
   "required": [
    "cita"
   ]
  }
 }
];
