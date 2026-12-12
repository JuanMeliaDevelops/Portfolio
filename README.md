# Portfolio — Juani Melia

Sitio estático (HTML + CSS + JS, sin dependencias). Abrí `index.html` o serví la carpeta con cualquier servidor estático.

```
index.html      Inicio: hero 3D, trabajos, contacto
about.html      Bio + galería con lightbox
contact.html    Contacto: mail, perfiles y link al formulario
terms.html, privacy.html  Términos y privacidad
css/styles.css  Todo el estilo (tokens en :root)
js/main.js      Idioma ES/EN, menú, filtros, hero, formulario, lightbox
correo.php      Envío del formulario (requiere hosting con PHP)
assets/         Imágenes webp, videos y hero
cv/             CVs en español e inglés
```

## Cómo se edita

- **Agregar un trabajo:** copiá un `<article class="card">` en `index.html`. `data-category` acepta
  `destacado`, `diseno`, `desarrollo`, `marketing` (varias separadas por espacio). Las imágenes van en
  `assets/img/` como `.webp` (~1400px de ancho).
- **Traducciones:** el texto en español va en el HTML y el inglés en `data-en="..."`
  (también `data-en-placeholder` y `data-en-aria-label`). Los links con `data-cv` cambian de CV solos.
- **Hero 3D:** los videos salen de `../hero-3d` (Blender → `encode.ps1`). Después de re-renderizar, copiá
  `hero-3d/web/hero-{intro,loop}-{d1080,d720,m720}.{av1,h264}.mp4` y `hero-{start,end}-*` a `assets/hero/`.
  `LAMP_ON` en `js/main.js` es el segundo en que se prende el velador (ahí aparece el texto).

## Formulario

`correo.php` usa `mail()`. En GitHub Pages no hay PHP: el formulario detecta el error y ofrece
mandar el mensaje por mail (mailto) con lo que escribió la persona.

Las imágenes originales sin optimizar están en el historial de git (commit `8d36477`, carpeta `imgs/`).
