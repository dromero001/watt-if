# Diseño

[In English](../DESIGN.md)

## Partes

| Carpeta | Qué sabe |
|---|---|
| `src/domain` | Calendario, periodos, consumo y facturas. Ni React, ni red, ni ficheros |
| `src/files` | El fichero de las distribuidoras |
| `src/ree` | La respuesta de Red Eléctrica |
| `src/*.tsx` | La página. Todo su estado está en `App.tsx` |

## Decisiones

- **React y TypeScript 7, con un analizador que no los frena.** typescript-eslint todavía no acepta TypeScript 7, así que el analizador es oxlint,
  que no depende del compilador. Es la única dependencia que ha decidido TypeScript 7.
- **Sin bibliotecas de estado ni de gráficos.** Una pantalla y un gráfico de 24 barras: con React y SVG basta.
- **Importes en números enteros.** La energía en Wh por el precio en microeuros por kWh da nanoeuros. Un año de una casa ronda 1e12, y un número es
  exacto hasta 9e15.
- **Cada línea de la factura se redondea a céntimos y el total suma las líneas**, como en papel.
- **Un fichero con algo mal se rechaza, diciendo la línea.** Adivinar daría un resultado creíble y falso:
  tampoco se adivina una columna que no dice que son kWh, ni una coma decimal que parece una columna más.
- **Los precios se piden con un botón**, no al abrir: hasta entonces la página no habla con nadie. Cada mes se
  guarda según llega, y al reintentar solo se piden los días que faltan.

## Reglas que sigue

- Periodos de la tarifa 2.0TD y festivos que cuentan como valle: Circular 3/2020 de la CNMC, artículo 7.
- El impuesto eléctrico se aplica a la energía, la potencia y la financiación del bono social; el IVA, a todo, incluido el alquiler del contador.

## Límites

- Hogares con tarifa 2.0TD, hasta 15 kW. No sirve para Ceuta ni Melilla, que tienen otro horario.
- Precios oficiales por horas de la Península y tres periodos. Sin la tarifa con bono social, el mínimo del impuesto eléctrico ni los excedentes solares.
- Los impuestos son los mismos para todas las fechas del fichero, aunque cambiaran entre medias.
- Los formatos de fichero son los habituales de las distribuidoras y de Datadis. Se han probado con ficheros inventados, no con uno de cada distribuidora.
- El total puede variar uno o dos céntimos respecto a la factura en papel, que redondea por separado la energía de cada lectura.
- Un descuento que acaba a mitad del fichero no se reparte: compara las fechas de cada parte.
- Las ofertas no se guardan al cerrar la página.
