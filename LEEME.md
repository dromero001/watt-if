# Watt If

¿Con qué tarifa de luz habrías pagado menos, con **tu** consumo, hora a hora? ¿Y si la lavadora se pusiera a las tres de la mañana? Una web en
React y TypeScript 7 para hogares de España. [In English](README.md)

**[Ábrela](https://dromero001.github.io/watt-if/)**

**Estado: primera versión.** La aplicación habla español e inglés.

> Las ofertas con las que empieza son inventadas. Es una calculadora, no un consejo, y no tiene relación con ninguna compañía eléctrica.

## Qué hace

- Lee el fichero de consumo por horas que se descarga en cualquier distribuidora española o en datadis.es.
- Calcula lo que habría cobrado cada oferta: un solo precio, tres periodos o un precio distinto cada hora (PVPC).
- Trae de Red Eléctrica el precio oficial de cada hora, cuando se lo pides.
- Enseña qué cambia si mueves parte del consumo fuera de las horas punta.

## Tu fichero se queda contigo

No hay servidor nuestro: GitHub Pages solo entrega la página. El fichero se lee en la página y el CUPS, el código que identifica tu casa, se descarta al leerlo. El propio navegador rechaza
cualquier conexión que no sea con Red Eléctrica (política de seguridad de contenido), y una prueba en el navegador lo comprueba. Al pedir los
precios, Red Eléctrica sabe qué fechas te interesan, y nada más.

## Pruébalo

Con Node 26:

```
npm ci
npm run dev
```

`npm run check` pasa el analizador, los tipos, la compilación y las pruebas; `npm run e2e`, las del navegador (una vez: `npx playwright install chromium`).

## Tres cosas en las que es fácil equivocarse

- **Los días de 23 y 25 horas.** Las horas se numeran por su orden en el día, no por el reloj. Una prueba compara diez años de cambios de hora
  con la base de datos de zonas horarias.
- **Los céntimos.** Todos los importes son números enteros hasta que se cierra una línea de la factura, así que miles de horas suman exacto.
- **Los precios que faltan.** Una oferta sin el precio de todas las horas no entra en la clasificación. A medias parecería la más barata.

[Diseño y límites](docs/es/DESIGN.md)

## Licencia

[MIT](LICENSE)
