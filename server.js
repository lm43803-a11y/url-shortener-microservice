const express = require("express");
const cors = require("cors");
const dns = require("dns");
const { URL } = require("url");

const app = express();

// Middlewares
app.use(cors());

// Para poder leer datos de formularios (body parser)
app.use(express.urlencoded({ extended: false }));

// Servir archivos estáticos (index.html)
app.use(express.static("public"));

// Base de datos en memoria (simple) para los URL
// Cada nueva URL tendrá un ID numérico incremental
let urls = [];
let nextId = 1;

// Ruta raíz opcional
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

// POST /api/shorturl
// Espera un body con: url=<URL a acortar>
app.post("/api/shorturl", (req, res) => {
  const originalUrl = req.body.url;

  // 1. Validar que la URL tenga formato correcto
  let urlObj;
  try {
    urlObj = new URL(originalUrl);
  } catch (err) {
    return res.json({ error: "invalid url" });
  }

  // 2. Asegurarnos de que el protocolo sea http o https
  if (urlObj.protocol !== "http:" && urlObj.protocol !== "https:") {
    return res.json({ error: "invalid url" });
  }

  // 3. Usar dns.lookup para verificar el host
  dns.lookup(urlObj.hostname, (err) => {
    if (err) {
      // Host inválido o no resolvible
      return res.json({ error: "invalid url" });
    }

    // 4. Ver si ya tenemos esta URL guardada
    let existing = urls.find((entry) => entry.original_url === originalUrl);
    if (existing) {
      return res.json({
        original_url: existing.original_url,
        short_url: existing.short_url
      });
    }

    // 5. Si no existe, la agregamos
    const newEntry = {
      original_url: originalUrl,
      short_url: nextId
    };

    urls.push(newEntry);
    nextId++;

    res.json(newEntry);
  });
});

// GET /api/shorturl/:short_url
// Redirige a la URL original
app.get("/api/shorturl/:short_url", (req, res) => {
  const id = parseInt(req.params.short_url, 10);

  const entry = urls.find((item) => item.short_url === id);

  if (!entry) {
    return res.json({ error: "No short URL found for given input" });
  }

  res.redirect(entry.original_url);
});

// Levantar el servidor
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log("Server is listening on port " + port);
});
