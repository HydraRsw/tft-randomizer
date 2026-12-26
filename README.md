# TFT Randomizer

Web para sortear qué tiene que jugar cada uno en Teamfight Tactics, con salas en vivo para hasta 8 amigos.

**Jugar:** https://hydrarsw.github.io/tft-randomizer/

## Cómo se juega

1. Uno crea la sala y comparte el enlace o el código. Nadie necesita cuenta.
2. El anfitrión elige dificultad, condiciones por jugador, cambios y tipos de condición, y reparte.
3. Todos ven sus condiciones y las de los demás. Al terminar la partida, cada quien marca lo que cumplió y su puesto.
4. El anfitrión cierra la ronda, se suman los puntos y se reparte otra.

| Dificultad | Puntos |
| --- | --- |
| Fácil | 2 |
| Media | 3 |
| Difícil | 5 |
| Locura | 8 |

Con «Sumar el puesto», el 1.º suma 8 y el 8.º suma 1. Las marcas son de confianza: el anfitrión puede corregirlas.

## Datos

Los traits, umbrales y campeones salen de [lolbuilds](https://github.com/HydraRsw/lolbuilds), que los renueva cada 3 horas. Cuando esos datos pasen a un set nuevo, esta web también. La dificultad de cada umbral se calcula con la frecuencia con que se alcanza en partidas reales. Si la fuente no responde se usa la copia de `public/data` (se renueva con `npm run snapshot`).

Las reglas de partida (oro, aumentos, niveles) están escritas a mano en `src/domain/deal.ts`.

## Salas

GitHub Pages solo sirve archivos, así que los mensajes pasan por dos servidores MQTT públicos y gratuitos (`src/config.ts`), usados a la vez por si uno falla. Todo va cifrado con una clave que sale del código de la sala. Quien tenga el código puede leer y modificar la sala. Las salas se borran tras 7 días sin cambios.

Para usar un servidor propio, compila con `VITE_BROKERS=wss://mi-servidor/mqtt`.

## Desarrollo

```
npm install
npm run dev
npm test
npm run build
```

Para probar con dos jugadores en el mismo navegador, abre la segunda pestaña con `?perfil=2`.

Cada push a `main` publica en GitHub Pages.

Proyecto de fans, sin relación con Riot Games.
