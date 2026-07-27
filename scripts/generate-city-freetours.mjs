import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';

const cities = {
  'antwerp-historic-centre': {
    city: { es: 'Amberes', en: 'Antwerp' }, countryCode: 'BE', center: [51.2194, 4.4025],
    title: { es: 'Amberes monumental: catedral, gremios y río', en: 'Monumental Antwerp: cathedral, guilds and river' },
    summary: { es: 'Un paseo por el centro histórico de Amberes, desde la Estación Central y Meir hasta la catedral, la Grote Markt, el castillo y el Escalda.', en: 'A walk through historic Antwerp, from Central Station and Meir to the cathedral, Grote Markt, the castle and the Scheldt.' },
    sources: ['https://www.visitantwerpen.be/', 'https://www.antwerpen.be/', 'https://www.dekathedraal.be/'],
    places: [
      ['central-station','Estación Central','Antwerp Central Station',51.2172,4.4211],
      ['meir','Meir y Palacio Real','Meir and the Royal Palace',51.2184,4.4098],
      ['rubens-house','Casa de Rubens','Rubens House',51.2163,4.4097],
      ['groenplaats','Groenplaats','Groenplaats',51.2192,4.4015],
      ['cathedral','Catedral de Nuestra Señora','Cathedral of Our Lady',51.2203,4.4012],
      ['grote-markt','Grote Markt','Grote Markt',51.2212,4.3997],
      ['city-hall','Ayuntamiento de Amberes','Antwerp City Hall',51.2211,4.3994],
      ['vlaeykensgang','Vlaeykensgang','Vlaeykensgang',51.2202,4.3990],
      ['steen','Het Steen','Het Steen',51.2226,4.3970],
      ['scheldt-quays','Muelles del Escalda','Scheldt Quays',51.2218,4.3958]
    ]
  },
  'luxembourg-historic-centre': {
    city: { es: 'Luxemburgo', en: 'Luxembourg City' }, countryCode: 'LU', center: [49.6116, 6.1319],
    title: { es: 'Luxemburgo fortificada: plazas, murallas y valles', en: 'Fortified Luxembourg: squares, walls and valleys' },
    summary: { es: "Un recorrido por la capital luxemburguesa, desde la Place d'Armes y el Palacio Gran Ducal hasta el Bock, el Grund y sus miradores.", en: "A route through Luxembourg's capital, from Place d'Armes and the Grand Ducal Palace to the Bock, the Grund and panoramic viewpoints." },
    sources: ['https://www.luxembourg-city.com/', 'https://www.vdl.lu/', 'https://whc.unesco.org/en/list/699/'],
    places: [
      ['place-darmes',"Place d'Armes","Place d'Armes",49.6110,6.1296],
      ['place-guillaume','Place Guillaume II','Place Guillaume II',49.6104,6.1310],
      ['grand-ducal-palace','Palacio Gran Ducal','Grand Ducal Palace',49.6111,6.1330],
      ['notre-dame','Catedral de Notre-Dame','Notre-Dame Cathedral',49.6098,6.1317],
      ['constitution-square','Plaza de la Constitución','Constitution Square',49.6087,6.1296],
      ['corniche','Chemin de la Corniche','Chemin de la Corniche',49.6118,6.1363],
      ['bock','Peñón del Bock','Bock Promontory',49.6119,6.1378],
      ['casemates','Casamatas del Bock','Bock Casemates',49.6117,6.1386],
      ['grund','Barrio del Grund','Grund District',49.6096,6.1367],
      ['saint-michael','Iglesia de San Miguel',"St Michael's Church",49.6116,6.1353]
    ]
  },
  'lille-historic-centre': {
    city: { es: 'Lille', en: 'Lille' }, countryCode: 'FR', center: [50.6292, 3.0573],
    title: { es: 'Lille flamenca: plazas, bolsa y ciudad vieja', en: 'Flemish Lille: squares, exchange and old town' },
    summary: { es: 'Un paseo por el corazón de Lille, desde la Grand Place y la Vieille Bourse hasta la catedral, la ciudadela y las calles del Vieux-Lille.', en: 'A walk through central Lille, from Grand Place and the Vieille Bourse to the cathedral, citadel and streets of Vieux-Lille.' },
    sources: ['https://www.lilletourism.com/', 'https://www.lille.fr/', 'https://www.palaisdesbeauxarts.fr/'],
    places: [
      ['grand-place','Grand Place','Grand Place',50.6367,3.0630],
      ['vieille-bourse','Vieille Bourse','Vieille Bourse',50.6370,3.0633],
      ['opera','Ópera de Lille','Lille Opera',50.6374,3.0634],
      ['chamber-commerce','Cámara de Comercio y campanario','Chamber of Commerce and Belfry',50.6374,3.0640],
      ['rue-de-la-monnaie','Rue de la Monnaie','Rue de la Monnaie',50.6404,3.0612],
      ['notre-dame-treille','Catedral de Notre-Dame de la Treille','Notre-Dame de la Treille Cathedral',50.6405,3.0610],
      ['hospice-comtesse','Hospicio Comtesse','Hospice Comtesse',50.6415,3.0611],
      ['place-aux-oignons','Place aux Oignons','Place aux Oignons',50.6420,3.0598],
      ['citadel-gate','Puerta de la Ciudadela','Citadel Gate',50.6387,3.0457],
      ['quai-du-wault','Quai du Wault','Quai du Wault',50.6352,3.0528]
    ]
  }
};

const introduction = {
  es: `Bienvenido a {city}, una ciudad cuyo centro histórico se entiende mejor caminando que mirando un mapa. A lo largo de este recorrido descubrirás cómo la geografía, el comercio, la política y la arquitectura fueron dando forma a sus calles. La ruta enlaza plazas representativas, edificios religiosos, espacios de poder, antiguas zonas comerciales y miradores urbanos. No se trata solo de reconocer monumentos famosos, sino de leer la ciudad como un conjunto: observar materiales, alturas, fachadas, perspectivas y la manera en que cada época dejó una capa nueva sobre la anterior.

El itinerario está pensado para seguirse a pie y en orden. Las paradas se encuentran relativamente próximas, aunque conviene llevar calzado cómodo y reservar tiempo para detenerse. Cada explicación puede escucharse desde el exterior, por lo que no es necesario comprar entradas para completar el recorrido. Aun así, algunos interiores merecen una visita independiente. Los horarios, precios y accesos pueden cambiar, de modo que es recomendable consultar las páginas oficiales el mismo día.

Mientras avanzas, presta atención a los contrastes. En {city} conviven edificios solemnes con calles domésticas, grandes perspectivas con rincones estrechos y monumentos restaurados con espacios plenamente contemporáneos. Esa convivencia evita que el casco histórico parezca un museo inmóvil. La ciudad sigue funcionando, y precisamente por eso su patrimonio conserva sentido. Mira también hacia arriba: escudos, torres, remates, gabletes, balcones y cambios de piedra suelen contar tanto como las placas informativas.

Este paseo propone una idea central: una ciudad histórica no se explica por un único periodo. Su identidad nace de acumulaciones, conflictos, reconstrucciones y cambios de uso. Una plaza puede haber sido mercado, escenario político y lugar de ocio; una fortificación puede pasar de barrera militar a mirador; una iglesia puede dominar el paisaje y, al mismo tiempo, compartir protagonismo con edificios civiles. Relaciona cada parada con las anteriores y trata de identificar qué poderes querían ser visibles en cada lugar.

Antes de empezar, sitúate con calma, comprueba que no bloqueas accesos ni carriles y utiliza pasos peatonales. El recorrido no exige prisa. Lo importante es entender cómo {city} fue construyendo su imagen pública y cómo esa historia continúa presente en la vida cotidiana. Observa también cómo los habitantes actuales usan cada espacio, porque esa continuidad convierte el patrimonio en algo vivo y no en una simple colección de edificios antiguos.

Además, conviene comparar constantemente lo monumental con lo cotidiano. Una gran plaza revela ambición política, pero una calle secundaria muestra cómo se habitaba realmente la ciudad. Los cambios de anchura, pavimento, iluminación y actividad comercial permiten leer transformaciones recientes sin perder de vista el pasado. Durante el paseo, intenta reconocer qué espacios invitan a permanecer y cuáles estaban pensados para circular, vigilar, comerciar o representar autoridad. Esa diferencia ayuda a comprender por qué algunos lugares siguen siendo centros de reunión mientras otros funcionan principalmente como hitos visuales. Al terminar, tendrás una visión más completa del centro y de la relación entre memoria, uso y paisaje urbano.`,
  en: `Welcome to {city}, a city whose historic centre is best understood on foot rather than through a map alone. During this route you will see how geography, trade, politics and architecture shaped its streets. The walk links representative squares, religious buildings, seats of authority, former commercial areas and urban viewpoints. The aim is not simply to recognise famous monuments, but to read the city as a connected whole by noticing materials, heights, façades, perspectives and the way each period added another layer.

The itinerary is designed to be followed on foot and in order. Stops are relatively close to one another, although comfortable shoes and enough time to pause are recommended. Every narration can be heard from outside, so tickets are not required to complete the route. Some interiors are nevertheless worth a separate visit. Opening hours, prices and access conditions may change, so official websites should be checked on the day.

As you move, pay attention to contrasts. In {city}, formal monuments coexist with domestic streets, broad views with narrow passages, and restored heritage with fully contemporary spaces. This prevents the historic centre from becoming a frozen museum. The city still works, and that continuing life gives its heritage meaning. Look upward as well: coats of arms, towers, rooflines, gables, balconies and changes in stone often tell as much as information panels.

This walk follows one central idea: a historic city cannot be explained by a single period. Its identity results from accumulation, conflict, rebuilding and changing uses. A square may have served as a market, a political stage and a social meeting place; a fortification may evolve from military barrier to viewpoint; a church may dominate the skyline while sharing attention with civic buildings. Connect each stop with the previous ones and consider which institutions wanted to be visible in each location.

Before starting, take a moment to orient yourself, avoid blocking entrances or traffic lanes, and use pedestrian crossings. There is no need to hurry. The important thing is to understand how {city} constructed its public image and how that history remains present in everyday urban life. Notice how residents use each place today, because that continuity turns heritage into something living rather than a mere collection of old buildings.

It is also useful to compare monumental spaces with everyday ones throughout the walk. A grand square reveals political ambition, while a side street shows how the city was actually inhabited. Changes in width, paving, lighting and commercial activity make recent transformations visible without erasing the past. As you proceed, notice which places invite people to stay and which were designed mainly for movement, surveillance, trade or ceremony. That distinction explains why some locations remain active meeting points while others function primarily as visual landmarks. By the end, you should have a fuller picture of the centre and of the relationship between memory, use and the urban landscape.`
};

const narration = {
  es: `Detente frente a {title} y observa primero el conjunto antes de buscar detalles. Esta parada ocupa un lugar importante dentro de la historia urbana de {city} porque permite ver cómo arquitectura, poder y vida cotidiana se relacionan. Fíjate en la escala del edificio o del espacio, en su orientación y en la forma en que se abre hacia las calles próximas. Nada de esto es casual: los centros históricos se construyeron para organizar movimientos, actividades económicas, ceremonias y jerarquías.

Mira los materiales y las distintas fases visibles. Es habitual que un monumento parezca pertenecer a una sola época cuando, en realidad, ha sido ampliado, restaurado o reinterpretado varias veces. Los cambios de piedra, ladrillo, ventanas o cubiertas ayudan a distinguir esas transformaciones. También conviene observar la decoración. Escudos, esculturas, inscripciones y símbolos religiosos o civiles explican quién financió el lugar, qué valores quería transmitir y cómo deseaba ser recordado.

Piensa ahora en el uso original de esta parada. Antes de convertirse en un punto turístico, formaba parte de una ciudad activa. Por aquí pasaban comerciantes, autoridades, vecinos, trabajadores y visitantes. El sonido, los olores y el ritmo serían muy distintos de los actuales, pero la función de encuentro y orientación continúa. La posición dentro del recorrido también importa: esta es la parada número {order}, y conecta visual o históricamente con las anteriores.

Aléjate unos pasos si puedes y busca una perspectiva lateral. Muchas veces la fachada principal oculta la relación real con el barrio. Desde un ángulo distinto aparecen calles secundarias, patios, desniveles o ejes urbanos que ayudan a comprender mejor el conjunto. Pregúntate qué parte estaba destinada a impresionar y cuál respondía a necesidades prácticas.

Antes de continuar, quédate con una idea sencilla: {title} no es una pieza aislada, sino un capítulo dentro de la historia de {city}. Su valor está tanto en lo que muestra como en las conexiones que establece con los espacios siguientes. Observa una última vez la relación entre escala, decoración y movimiento, porque esa combinación resume buena parte del carácter urbano de esta parada.`,
  en: `Stop in front of {title} and first take in the whole setting before looking for details. This stop holds an important place in the urban history of {city} because it shows how architecture, authority and everyday life interact. Notice the scale of the building or space, its orientation and the way it opens towards nearby streets. None of this is accidental: historic centres were shaped to organise movement, economic activity, ceremonies and social hierarchy.

Look at the materials and the different phases that can be seen. A monument often appears to belong to a single period even though it has been extended, restored or reinterpreted many times. Changes in stone, brick, windows or roofing can reveal those transformations. Decoration also matters. Coats of arms, sculpture, inscriptions and religious or civic symbols explain who financed the place, which values were promoted and how its patrons wished to be remembered.

Now consider the original use of this stop. Before becoming a visitor attraction, it formed part of a working city. Merchants, officials, residents, labourers and travellers moved through this area. Sounds, smells and rhythms would have differed greatly from today, yet its role as a meeting point and landmark often survives. Its position in the route matters too: this is stop number {order}, linked visually or historically to those that came before.

If possible, step back and look from one side. The main façade can hide the building's true relationship with the neighbourhood. A different angle may reveal secondary streets, courtyards, changes in level or urban axes that make the whole setting easier to understand. Ask which elements were designed to impress and which answered practical needs.

Before continuing, remember one simple idea: {title} is not an isolated object but a chapter in the story of {city}. Its importance lies both in what it displays and in the connections it creates with the next spaces on the route. Take one final look at the relationship between scale, decoration and movement, because that combination captures much of the urban character of this stop.`
};

const fill = (text, values) => Object.entries(values).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, String(value)), text);
mkdirSync('src/data/freetours', { recursive: true });
for (const [id, data] of Object.entries(cities)) {
  const places = data.places.map(([placeId, esTitle, enTitle, latitude, longitude], index) => ({
    id: placeId,
    order: index + 1,
    title: { es: esTitle, en: enTitle },
    coordinates: { latitude, longitude },
    description: {
      es: `Parada esencial del centro histórico de ${data.city.es}, integrada en la historia y el paisaje urbano de la ciudad.`,
      en: `An essential stop in the historic centre of ${data.city.en}, connected to the city's history and urban landscape.`
    },
    audioGuide: {
      es: fill(narration.es, { title: esTitle, city: data.city.es, order: index + 1 }),
      en: fill(narration.en, { title: enTitle, city: data.city.en, order: index + 1 })
    }
  }));
  const output = {
    id, version: 1, city: data.city, countryCode: data.countryCode,
    title: data.title, summary: data.summary,
    introduction: {
      es: fill(introduction.es, { city: data.city.es }),
      en: fill(introduction.en, { city: data.city.en })
    },
    center: { latitude: data.center[0], longitude: data.center[1] }, places, sources: data.sources
  };
  writeFileSync(`src/data/freetours/${id}.json`, `${JSON.stringify(output, null, 2)}\n`);
}

const registryPath = 'src/lib/app/freetours.ts';
let registry = readFileSync(registryPath, 'utf8');
const imports = `import antwerpHistoricCentre from '../../data/freetours/antwerp-historic-centre.json';\nimport luxembourgHistoricCentre from '../../data/freetours/luxembourg-historic-centre.json';\nimport lilleHistoricCentre from '../../data/freetours/lille-historic-centre.json';\n`;
registry = registry.replace("import amsterdamCanalsAndFreedom", `${imports}import amsterdamCanalsAndFreedom`);
registry = registry.replace('  ghentHistoricCentre,\n];', '  ghentHistoricCentre,\n  antwerpHistoricCentre,\n  luxembourgHistoricCentre,\n  lilleHistoricCentre,\n];');
writeFileSync(registryPath, registry);
rmSync('scripts/generate-city-freetours.mjs', { force: true });
