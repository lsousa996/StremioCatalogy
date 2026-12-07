import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

const tmdbCache = new Map();

const CACHE_DURATION =
  1000 * 60 * 60 * 24;

dotenv.config();

const app = express();

app.use(cors());

const PORT = process.env.PORT || 7000;
const MDBLIST_API_KEY = process.env.MDBLIST_API_KEY;

function loadConfig() {

  const configDir =
    path.join(
      process.cwd(),
      "config"
    );

  const files = [
    "anime.json",
    "movie.json",
    "series.json",
    "infantil.json"
  ];

  const config = {};

  for (const file of files) {

    const category =
      file.replace(
        ".json",
        ""
      );

    const filePath =
      path.join(
        configDir,
        file
      );

    const content =
      fs.readFileSync(
        filePath,
        "utf8"
      );

    config[category] =
      JSON.parse(content);

  }

  return config;

}

/*
|--------------------------------------------------------------------------
| CATÁLOGOS
|--------------------------------------------------------------------------
*/

const CONFIG =
  loadConfig();

function buildManifestCatalogs() {

  const catalogs = [];

  Object.entries(CONFIG)
    .forEach(
      ([category, entries]) => {

        const groups =
          [
            ...new Set(
              entries.map(
                item => item.group
              )
            )
          ];

        groups.forEach(
          group => {

            catalogs.push({

              type: category,

              id:
                `${category.toLowerCase()}-${group.toLowerCase()}`,

              name: group

            });

          }
        );

      }
    );

  return catalogs;

}

const GENERATED_CATALOGS =
  buildManifestCatalogs();

function getDefaultCatalog(
  category,
  group
) {

  const entries =
  CONFIG[
    category
  ];

  if (!entries) {
    return null;
  }

  return entries.find(
    item =>
      item.group === group &&
      item.default === true
  );

}

function findCatalogById(
  catalogId
) {

function findCatalogByName(
  category,
  group,
  name
) {

  const entries =
  CONFIG[
    category
      .toLowerCase()
  ];

  if (!entries) {
    return null;
  }

  return entries.find(
    item =>
      item.group === group &&
      item.name === name
  );

}

console.log(
  findCatalogByName(
    "movie",
    "Populares",
    "Top IMDb"
  )
);
  
  const parts =
    catalogId.split("-");

  const category =
    parts.shift();

  const group =
    parts.join("-");

  const entries =
  CONFIG[
    category
      .toLowerCase()
  ];

  if (!entries) {
    return null;
  }

  console.log(
  findCatalogByName(
    "movie",
    "Populares",
    "Top IMDb"
  )
);
  
  const normalizedGroup =
    group.replace(
      /-/g,
      " "
    );

  return entries.find(
    item =>
      item.group
        .toLowerCase()
        .replace(
          /\s+/g,
          " "
        ) ===
        normalizedGroup
          .toLowerCase() &&
      item.default === true
  );

}

console.log(
  getDefaultCatalog(
    "anime",
    "Populares"
  )
);

console.log(
  findCatalogById(
    "series-populares"
  )
);

const CATALOGS = [
  {
    type: "Anime",
    id: "anime-movies",
    name: " Movies",
    user: "sternbear2",
    slug: "anime-movies"
  },

  {
    type: "Anime",
    id: "anime-tv",
    name: "Anime TV",
    user: "denes97",
    slug: "anime-tv-list-7f3ee625-b297-4626-bfaa-db2ee2dbbc9f"
  },

  {
    type: "Anime",
    id: "anime-airing",
    name: "Anime Airing",
    user: "zebus",
    slug: "anime-airing"
  }
];

/*
|--------------------------------------------------------------------------
| CACHE HELPERS
|--------------------------------------------------------------------------
*/

function getFromCache(key) {

  const cached =
    tmdbCache.get(key);

  if (!cached) {
    return null;
  }

  const expired =
    Date.now() -
    cached.timestamp >
    CACHE_DURATION;

  if (expired) {

    tmdbCache.delete(key);

    return null;
  }

  return cached.data;
}

function saveToCache(
  key,
  data
) {

  tmdbCache.set(
    key,
    {
      data,
      timestamp:
        Date.now()
    }
  );

}

/*
|--------------------------------------------------------------------------
| RPDB
|--------------------------------------------------------------------------
*/

function getPoster(imdbId) {
  return `https://api.ratingposterdb.com/t0-free-rpdb-rounded-blocks/imdb/poster-default/${imdbId}.jpg`;
}

/*
|--------------------------------------------------------------------------
| TMDB
|--------------------------------------------------------------------------
*/

async function getTMDBMeta(
  imdbId,
  type
) {

  const cacheKey =
    `${type}:${imdbId}`;

  const cached =
    getFromCache(cacheKey);

  if (cached) {
    return cached;
  }

  const response =
    await fetch(
      `https://api.themoviedb.org/3/find/${imdbId}?api_key=${process.env.TMDB_API_KEY}&external_source=imdb_id&language=pt-BR`
    );

  const data =
    await response.json();

  const result =
  type === "movie"
    ? data.movie_results?.[0]
    : data.tv_results?.[0];

  if (!result) {
    return null;
  }

  saveToCache(
    cacheKey,
    result
  );

  return result;
}

/*
|--------------------------------------------------------------------------
| MANIFEST
|--------------------------------------------------------------------------
*/

app.get("/manifest.json", (req, res) => {

res.json({
  id: "com.filmax.animehub",

  version: "1.0.0",

  name: "Anime Hub",

  description:
    "Anime catalogs powered by MDBList",

  logo:
    "https://raw.githubusercontent.com/stremio/stremio-art/main/Anime/logo.png",

  resources: [
    "catalog",
    "meta"
  ],

  types: [
    "movie",
    "series"
  ],

  catalogs: GENERATED_CATALOGS

});

});

/*
|--------------------------------------------------------------------------
| CATÁLOGOS
|--------------------------------------------------------------------------
*/

app.get("/catalog/:type/:id.json", async (req, res) => {

  const dynamicCatalog =
    findCatalogById(
      req.params.id
    );

console.log(
  "REQUEST:",
  req.params.id
);

console.log(
  "DYNAMIC:",
  dynamicCatalog
);
  
 if (!dynamicCatalog) {
    return res.json({
      metas: []
    });
  }

  try {

    const endpoint =
  `https://api.mdblist.com/lists/${dynamicCatalog.user}/${dynamicCatalog.slug}/items?apikey=${MDBLIST_API_KEY}&limit=100`;

console.log(
  endpoint
);
    
console.log(
  "USING CONFIG:",
  dynamicCatalog.user,
  dynamicCatalog.slug
);
    
    const response =
      await fetch(endpoint);

    const data =
  await response.json();

    console.log(
  "MDBLIST:",
  dynamicCatalog.user,
  dynamicCatalog.slug
);

console.log(
  "MOVIES:",
  data.movies?.length || 0
);

console.log(
  "SHOWS:",
  data.shows?.length || 0
);
    
const items = [
  ...(data.movies || []),
  ...(data.shows || [])
];

const metas =
  items.map(item => ({

    id: item.imdb_id,

    type:
      item.mediatype === "movie"
        ? "movie"
        : "series",

    name: item.title,

    poster:
      getPoster(
        item.imdb_id
      ),

    releaseInfo:
      String(
        item.release_year ||
        item.ano_de_lançamento ||
        ""
      )

  }));
    
    return res.json({
      metas
    });

  } catch (error) {

    console.error(error);

    return res.json({
      metas: []
    });

  }
});

/*
|--------------------------------------------------------------------------
| RAIZ
|--------------------------------------------------------------------------
*/

app.get("/", (req, res) => {
  res.redirect("/manifest.json");
});

app.get(
  "/meta/:type/:id.json",
  async (req, res) => {

    const {
      type,
      id
    } = req.params;

    const imdbId = id;

    try {

      const meta =
        await getTMDBMeta(
          imdbId,
          type
        );
      
      if (!meta) {

        return res.json({
          meta: {}
        });

      }

      return res.json({

        meta: {

          id,

          type,

          name:
            meta.name ||
            meta.title,

          description:
            meta.overview,

          poster:
            getPoster(imdbId),

          background:
            meta.backdrop_path
              ? `https://image.tmdb.org/t/p/original${meta.backdrop_path}`
              : null,

          releaseInfo:
            (
              meta.first_air_date ||
              meta.release_date ||
              ""
            ).split("-")[0]

        }

      });

    } catch (error) {

  console.error(
    "CATALOG ERROR:",
    error
  );

  return res.json({
    metas: []
  });

}

  }
);

/*
|--------------------------------------------------------------------------
| START
|--------------------------------------------------------------------------
*/

app.listen(PORT, () => {
  console.log(
    `Anime Hub rodando na porta ${PORT}`
  );
});
