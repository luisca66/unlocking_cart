# 🎵 Harmonic Runner HD

**Harmonic Runner HD** es un juego musical interactivo en 3D donde debes cantar las notas correctas para superar obstáculos mientras conduces un kart a través de una carretera infinita. Combina entrenamiento auditivo musical con mecánicas de juego adictivas.

![Harmonic Runner HD](https://img.shields.io/badge/version-7.0-blue) ![License](https://img.shields.io/badge/license-MIT-green) ![Made with React](https://img.shields.io/badge/Made%20with-React-61DAFB?logo=react)

---

## 🎮 ¿Qué es Harmonic Runner?

Harmonic Runner es un juego educativo que te ayuda a desarrollar tu **oído absoluto** mientras te diviertes. El juego utiliza tu micrófono para detectar las notas que cantas y compararlas con los obstáculos en la pista. A medida que avanzas, la dificultad aumenta y tus habilidades musicales mejoran.

### Características principales:

- 🎤 **Detección de voz en tiempo real** con análisis de frecuencias (pitch detection)
- 🎹 **5 instrumentos diferentes** (Piano, Cello, Corno, Coro, Fagot)
- 🏎️ **Gráficos 3D** con Three.js (carretera curvada, árboles, nubes, pájaros animados)
- 🎯 **Sistema de puntuación** con multiplicadores según dificultad
- ⏱️ **Modo contrareloj** configurable (1-10 minutos)
- 🏆 **Sistema de récords** guardado en localStorage
- 🔊 **Efectos de sonido** y samples de instrumentos reales

---

## 🕹️ Cómo jugar

1. **Configuración inicial:**
   - Selecciona la dificultad (1-4 notas simultáneas)
   - Elige la duración de la partida (1-10 minutos)
   - Permite el acceso al micrófono cuando el navegador lo solicite

2. **Mecánicas de juego:**
   - El kart avanza automáticamente por la carretera
   - Presiona **ESPACIO** para activar el turbo y moverte más rápido
   - Haz clic en los bloques/obstáculos para iniciar el desafío
   - Escucha atentamente el acorde que suena (3 segundos)
   - Canta la nota indicada dentro del tiempo límite (3 segundos)
   - Si aciertas, ganas puntos y avanzas al siguiente nivel

3. **Puntuación:**
   - Más rápido = más puntos
   - Más notas simultáneas = mayor multiplicador (x1.5, x2.5, x4.0)
   - Máximo de puntos por ronda: 2000

---

## 🚀 Instalación y Despliegue

### Opción 1: Ejecutar localmente

```bash
# Clonar el repositorio
git clone https://github.com/tu-usuario/unlocking_kart.git

# Navegar a la carpeta
cd unlocking_kart

# Abrir index.html en tu navegador
# No requiere servidor local porque usa CDN
```

### Opción 2: GitHub Pages

1. **Sube el proyecto a GitHub:**

```bash
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/tu-usuario/unlocking_kart.git
git push -u origin main
```

2. **Activa GitHub Pages:**
   - Ve a tu repositorio en GitHub
   - Click en **Settings** → **Pages**
   - En "Source", selecciona **main** branch
   - Click en **Save**
   - Tu juego estará disponible en: `https://tu-usuario.github.io/unlocking_kart/`

3. **Nota importante:** Asegúrate de que tu navegador permita el acceso al micrófono en sitios HTTPS (GitHub Pages usa HTTPS automáticamente).

---

## 📁 Estructura del Proyecto

```
unlocking_kart/
├── css/
│   └── styles.css              # Estilos globales (reset, layout)
├── js/
│   └── app.js                  # Aplicación principal React + Three.js
├── .git/                       # Control de versiones Git
├── .gitignore                  # Archivos ignorados por Git
├── index.html                  # Punto de entrada (HTML limpio)
├── README.md                   # Este archivo
└── unlocking_kart.html.bak     # Respaldo del archivo original
```

### Descripción de archivos clave:

- **`index.html`**: HTML minimalista que carga todas las dependencias desde CDN
- **`css/styles.css`**: Estilos básicos para el layout y el contenedor de React
- **`js/app.js`**: Código completo del juego (React, Three.js, Web Audio API)

---

## 🛠️ Tecnologías Utilizadas

| Tecnología | Versión | Propósito |
|-----------|---------|-----------|
| **React** | 18 | Framework UI para componentes interactivos |
| **React-DOM** | 18 | Renderizado de componentes React en el DOM |
| **Three.js** | 0.160.0 | Motor 3D para gráficos (carretera, kart, entorno) |
| **Babel Standalone** | Latest | Transpilación JSX en el navegador |
| **Tailwind CSS** | Latest CDN | Framework CSS para estilos rápidos |
| **Web Audio API** | Nativa | Análisis de frecuencias y síntesis de audio |

### Algoritmos destacados:

- **Autocorrelación** para pitch detection (detección de notas cantadas)
- **Shaders GLSL** personalizados para carretera curvada
- **Sistema de pooling** para decoración infinita (árboles, nubes, pájaros)

---

## 🎨 Capturas de Pantalla

### Menú Principal
> Configuración de dificultad y duración de la partida

### En Juego
> Detector de notas en tiempo real y obstáculos musicales

### Pantalla de Victoria
> Puntuación obtenida y avance al siguiente nivel

---

## 📝 Licencia

Este proyecto está licenciado bajo la **MIT License**. Consulta el archivo `LICENSE` para más detalles.

---

## 📧 Contacto

Desarrollado por **StormStudios**

- 🌐 Website: [https://stormstudios.com.mx](https://stormstudios.com.mx)
- 📧 Email: contacto@stormstudios.com.mx
- 💼 LinkedIn: [StormStudios México](https://linkedin.com/company/stormstudios)

---

## 🙏 Agradecimientos

- Samples de instrumentos musicales alojados en StormStudios CDN
- Comunidad de Three.js por la excelente documentación
- Algoritmo de autocorrelación basado en trabajos de pitch detection de la comunidad Web Audio

---

## 🐛 Reportar Bugs

Si encuentras algún problema o tienes sugerencias, por favor abre un **Issue** en GitHub:

👉 [Crear nuevo Issue](https://github.com/tu-usuario/unlocking_kart/issues/new)

---

## 🚧 Roadmap

- [ ] Agregar más instrumentos (Violín, Trompeta, Flauta)
- [ ] Modo multijugador competitivo
- [ ] Sistema de logros/achievements
- [ ] Exportar estadísticas de entrenamiento
- [ ] Modo libre (práctica sin tiempo límite)
- [ ] Soporte para escalas musicales personalizadas

---

**¡Disfruta del juego y mejora tu oído musical!** 🎵🏎️
