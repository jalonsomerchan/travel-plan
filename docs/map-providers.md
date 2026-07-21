# Proveedores de mapas y puntos de interés

La configuración central de capas vive en `src/config/map-layers.ts`. Los controles reutilizables de Leaflet están en `src/scripts/maps/` y se usan en los mapas del viaje, del plan y del alojamiento.

## Capas base

Las capas disponibles se definen con:

- `id`: identificador estable para persistir la selección local.
- `labelKey`: clave i18n que debe existir para todos los idiomas configurados.
- `urlTemplate`: plantilla pública de tiles compatible con Leaflet.
- `attribution`: atribución visible exigida por el proveedor.
- `theme`: compatibilidad visual aproximada con `light`, `dark` o `mixed`.

No se deben añadir capas que requieran tokens privados en el cliente. Si una capa necesita clave privada, debe implementarse mediante backend/proxy seguro o dejarse documentada como no disponible para frontend estático.

## Proveedor actual

Todos los mapas usan las plantillas XYZ de Google configuradas en un único modulo:

- mapa estandar: `https://mt0.google.com/vt/lyrs=m&x={x}&y={y}&z={z}`;
- satelite: `https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}`;
- hibrido: `https://mt0.google.com/vt/lyrs=y&x={x}&y={y}&z={z}`.

La capa estandar es la predeterminada. El selector comun permite cambiar a satelite o hibrido y conserva la eleccion localmente. Ninguna vista debe crear una `L.tileLayer` directamente: debe usar `addMapLayerSelector` para que proveedor, atribucion y persistencia sigan centralizados.

## Ubicación actual

El botón de ubicación usa `navigator.geolocation.getCurrentPosition()` solo después de una interacción explícita del usuario. Debe manejar navegador no compatible, permiso denegado, timeout, coordenadas inválidas y ubicaciones con precisión baja.

Reglas obligatorias:

- la ubicación actual del usuario no se guarda en Firestore ni en ninguna base de datos;
- se usa solo en memoria local para ordenar planes, acotar filtros por distancia y dibujar el marcador temporal en el mapa;
- la UI debe seguir funcionando en modo lista aunque no haya permiso, soporte o coordenadas válidas;
- si la precisión es baja, debe mostrarse un aviso textual accesible y no solo un cambio de color.

El marcador de usuario usa un icono o estilo propio para diferenciarse de planes, alojamiento y POIs.

## Puntos de interés

La primera implementación usa Overpass API como fuente pública sin secretos privados en cliente. Para no saturar el mapa ni abusar del servicio:

- las búsquedas cercanas del viaje y del plan usan `POST https://overpass-api.de/api/interpreter`;
- las consultas se limitan por coordenadas, radio y categorías OSM conocidas;
- el radio se acota en frontend y el número máximo de resultados también;
- existe cache temporal en memoria por combinación de coordenadas, radio y categorías;
- se muestran estados de carga, vacío, timeout, rate limit y demasiados resultados;
- no se guardan resultados masivos en Firestore.

Si en el futuro el tráfico crece, conviene mover los POIs a un backend propio, cachearlos o usar un proveedor con contrato y cuotas claras.
