# Kcalma — come con calma

Diario de calorías y macros para el móvil (Android e iPhone) como **PWA**: se instala en la pantalla de inicio y funciona sin conexión. La IA solo necesita internet para analizar fotos o descripciones.

## Qué hace

- **Diario del día** en forma de ticket: calorías consumidas frente al objetivo, barra de progreso y proteínas, hidratos y grasas.
- **Apuntar comida** de cinco formas:
  1. **Foto**: Google Gemini detecta los ingredientes y estima los gramos, las kcal y los macros de cada uno.
  2. **Descripción en texto**: por ejemplo, "dos tostadas con aceite y un café con leche".
  3. **Código de barras**: busca el producto en Open Food Facts.
  4. **A mano**.
  5. **Favoritos y recientes**: un toque para repetir una comida.
- **Pantalla de revisión** antes de guardar: puedes editar, añadir o quitar ingredientes, y al cambiar los gramos se recalculan las calorías. También permite ajustar la ración entera (½, ×1,5, ×2) y pedir a la IA los valores de un ingrediente suelto (✦).
- **Calendario** con el color de cada día según si estuviste por debajo, en el objetivo (±10 %) o por encima.
- **Estadísticas** semanales y mensuales: gráfica de barras, media, balance, constancia y reparto de macros.
- **Calculadora del objetivo** con la fórmula de Mifflin-St Jeor, según sexo, edad, peso, altura, actividad y meta.
- **Exportar e importar** una copia de seguridad en JSON.
- **Modo oscuro**, automático o manual.

Los datos se guardan **solo en el móvil** (IndexedDB). La clave de Gemini también se queda en el móvil y no se incluye en las copias de seguridad.

## Clave de Gemini (gratis)

1. Entra en <https://aistudio.google.com/apikey> con tu cuenta de Google.
2. Pulsa **Create API key** y copia la clave.
3. En la app, ve a **Ajustes → Inteligencia artificial**, pega la clave y pulsa **Probar conexión**.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tests unitarios
npm run build      # genera dist/
```

## Publicar (recomendado: GitHub Pages)

El repositorio incluye `.github/workflows/deploy.yml`, que publica la app automáticamente en cada `push` a `main`.

1. Crea un repositorio vacío en GitHub, por ejemplo `kcalma`.
2. Súbelo:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/kcalma.git
   git push -u origin main
   ```
3. En GitHub, ve a **Settings → Pages → Build and deployment → Source** y elige **GitHub Actions**.
4. En un par de minutos estará en `https://TU_USUARIO.github.io/kcalma/`.

**Alternativa sin Git:** ejecuta `npm run build` y arrastra la carpeta `dist` a <https://app.netlify.com/drop>.

## Instalar en el móvil

- **Android (Chrome):** abre la URL, menú ⋮ → **Añadir a pantalla de inicio** (o **Instalar aplicación**).
- **iPhone (Safari):** abre la URL, botón Compartir → **Añadir a pantalla de inicio**.
