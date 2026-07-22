# Freetours

Los freetours son recorridos estáticos y revisables incluidos en la aplicación. Cada freetour vive en un único JSON dentro de `src/data/freetours/`. Un viaje puede tener varios asignados mediante el array `freetourIds`.

La vista del viaje presenta en una sola página:

- un selector para alternar entre los freetours asignados cuando hay más de uno;
- una introducción extensa y narrable sobre la ciudad y el enfoque del recorrido, independiente de las paradas;
- un mapa con las paradas numeradas y la línea del recorrido;
- el listado en el orden recomendado;
- la descripción y el texto completo de cada parada;
- un botón para centrar cada parada en el mapa;
- un enlace para abrir indicaciones hasta la parada en Google Maps;
- un reproductor de narración con reproducción y pausa, progreso desplazable, tiempos estimados y velocidades de 1× a 2×, basado en la síntesis de voz disponible en el navegador.

## Esquema

Cada JSON debe mantener esta estructura:

```json
{
  "id": "identificador-estable-en-kebab-case",
  "version": 1,
  "city": { "es": "Ciudad", "en": "City" },
  "countryCode": "XX",
  "title": { "es": "Título", "en": "Title" },
  "summary": { "es": "Resumen", "en": "Summary" },
  "introduction": { "es": "Introducción extensa", "en": "Extensive introduction" },
  "center": { "latitude": 0, "longitude": 0 },
  "places": [
    {
      "id": "parada-estable",
      "order": 1,
      "title": { "es": "Título", "en": "Title" },
      "coordinates": { "latitude": 0, "longitude": 0 },
      "description": { "es": "Descripción", "en": "Description" },
      "audioGuide": { "es": "Narración", "en": "Narration" }
    }
  ],
  "sources": ["https://fuente-oficial.example/"]
}
```

Las claves localizadas deben existir para todos los idiomas configurados en `src/config/site.ts`. `introduction` presenta la ciudad y el enfoque específico del recorrido, pero no es una parada: no lleva orden, coordenadas, descripción ni acciones de mapa. El orden del array `places` y el campo `order` deben coincidir y formar un recorrido razonable a pie. Después de añadir el archivo hay que registrarlo en `src/lib/app/freetours.ts`.

## Prompt para generar un freetour

Sustituye `[CIUDAD]` y `[PAÍS]` antes de usarlo:

```text
Genera un freetour autoguiado, entretenido y documentado para [CIUDAD], [PAÍS], listo para incorporarse al repositorio TravelPlan: https://github.com/jalonsomerchan/travel-plan.

Devuelve exclusivamente un único objeto JSON válido, sin Markdown, comentarios ni texto adicional. Debe respetar exactamente este contrato:

{
  "id": "identificador único del freetour en kebab-case",
  "version": 1,
  "city": { "es": "nombre en español", "en": "name in English" },
  "countryCode": "código ISO 3166-1 alfa-2",
  "title": { "es": "título atractivo", "en": "appealing title" },
  "summary": { "es": "resumen de una frase", "en": "one-sentence summary" },
  "introduction": { "es": "introducción extensa lista para narrar", "en": "extensive narration-ready introduction" },
  "center": { "latitude": número, "longitude": número },
  "places": [
    {
      "id": "identificador estable en kebab-case",
      "order": 1,
      "title": { "es": "título", "en": "title" },
      "coordinates": { "latitude": número, "longitude": número },
      "description": { "es": "descripción breve", "en": "short description" },
      "audioGuide": { "es": "texto listo para narrar", "en": "narration-ready text" }
    }
  ],
  "sources": ["URL oficial consultada"]
}

Requisitos de contenido:
- Investiga primero fuentes oficiales de turismo, patrimonio, museos o administraciones públicas y usa al menos dos URL en sources.
- Selecciona entre 6 y 10 lugares esenciales que puedan formar un recorrido peatonal realista y continuo, evitando saltos innecesarios.
- Ordena places según ese recorrido. order debe empezar en 1, ser consecutivo y coincidir con la posición del lugar en el array.
- Verifica las coordenadas de cada parada. latitude debe estar entre -90 y 90 y longitude entre -180 y 180.
- Escribe title, summary, description y audioGuide completos tanto en español como en inglés; no traduzcas nombres propios que deban conservarse.
- Escribe introduction en español e inglés, con entre 450 y 650 palabras por idioma. Debe presentar la historia, el carácter y las contradicciones de la ciudad; explicar el hilo conductor, alcance y orden general de este freetour; y ofrecer consejos útiles para recorrerlo y escucharlo con seguridad.
- introduction es una narración independiente previa al recorrido: no debe asociarse a ningún lugar, no debe tener coordenadas ni order y no debe duplicarse como primera parada de places.
- Cada description debe tener una o dos frases útiles que permitan reconocer el lugar y entender por qué merece una parada.
- Cada audioGuide debe tener entre 300 y 450 palabras por idioma y estar listo para leer o reproducir mediante síntesis de voz.
- Escribe cada audioGuide como lo contaría un buen guía de freetour: tono cercano, ágil y entretenido; habla directamente a quien está frente al lugar; invítale a observar detalles concretos; combina contexto histórico, personajes, función del edificio o espacio, curiosidades verificadas y una conclusión que explique su relevancia.
- Estructura cada narración en párrafos breves. Empieza situando al visitante, desarrolla una historia con hilo conductor y termina enlazando con la ciudad o con la siguiente parada cuando resulte natural.
- No redactes una enciclopedia ni una lista de fechas. Explica las causas, consecuencias y conexiones de los datos importantes, evita repeticiones y usa anécdotas solo cuando aporten valor.
- No inventes leyendas, fechas, atribuciones ni datos. Cuando una historia sea tradicional o incierta, indícalo expresamente.
- No incluyas precios, horarios ni información efímera dentro de la narración. Si una visita interior depende de ellos, recomienda comprobar la información oficial el mismo día.
- Evita instrucciones peligrosas, zonas no accesibles al público y recorridos que obliguen a cruzar vías de forma insegura.
- No incluyas enlaces de Google Maps en cada parada: la aplicación genera automáticamente «Ver en el mapa» y «Cómo llegar» a partir de coordinates.
- Mantén todas las claves del contrato, no añadas HTML y escapa correctamente cualquier comilla dentro de los textos.

Antes de responder, valida internamente que el resultado puede procesarse con JSON.parse, que todos los ids son únicos, que todos los idiomas están completos y que el recorrido está correctamente ordenado.
```

## Ejemplo incluido

El catálogo incluye estos recorridos de referencia:

- `src/data/freetours/bruges-historic-centre.json`: ocho paradas por Brujas, desde Markt hasta Minnewater.
- `src/data/freetours/brussels-historic-centre.json`: diez paradas por Bruselas, desde Manneken Pis hasta el Mont des Arts.
- `src/data/freetours/brussels-marolles-art-nouveau.json`: seis paradas alternativas por Bruselas, desde la Porte de Hal hasta el Museo Horta.
- `src/data/freetours/amsterdam-canals-and-freedom.json`: diez paradas por Ámsterdam, desde Centraal hasta el Rijksmuseum.
