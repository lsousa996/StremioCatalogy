import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

const CACHE_DIR =
  path.join(
    process.cwd(),
    "cache"
  );

if (
  !fs.existsSync(
    CACHE_DIR
  )
) {

  fs.mkdirSync(
    CACHE_DIR
  );

}

const tmdbCache = new Map();

const catalogMemoryCache =
  new Map();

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
  "movie.json",
  "series.json",
  "animes.json",
  "streaming.json",
  "franquias.json",
  "kdrama.json",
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

  Object.entries(
    CONFIG
  ).forEach(
    ([category, entries]) => {

      entries.forEach(
        entry => {

          catalogs.push({
  type: category,

  id:
    `${category}-${entry.name}`,

  name:
    entry.displayName ||
    entry.name,

  extraSupported: [
    "search",
    "skip"
  ]
});

        }
      );

    }
  );

  return catalogs;

}

const GENERATED_CATALOGS =
  buildManifestCatalogs();

function findCatalog(
  category,
  catalogName
) {

  const entries =
    CONFIG[category];

  if (!entries) {
    return null;
  }

  

  return entries.find(
    item =>
      item.name
        .trim()
        .toLowerCase() ===
      catalogName
        .trim()
        .toLowerCase()
  );

}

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

const CATALOG_CACHE_TTL =
  1000 * 60 * 60 * 24; // 24h

function readCatalogCache(
  cacheKey
) {

  if (
    catalogMemoryCache.has(
      cacheKey
    )
  ) {

    return catalogMemoryCache.get(
      cacheKey
    );

  }

  const filePath =
    path.join(
      CACHE_DIR,
      `${cacheKey}.json`
    );

  if (
    !fs.existsSync(
      filePath
    )
  ) {

    return null;

  }

  const stats =
    fs.statSync(
      filePath
    );

  const age =
    Date.now() -
    stats.mtimeMs;

  if (
    age >
    CATALOG_CACHE_TTL
  ) {

    return null;

  }

  const data =
    JSON.parse(
      fs.readFileSync(
        filePath,
        "utf8"
      )
    );

  catalogMemoryCache.set(
    cacheKey,
    data
  );

  return data;

}

function writeCatalogCache(
  cacheKey,
  data
) {

  catalogMemoryCache.set(
    cacheKey,
    data
  );

  const filePath =
    path.join(
      CACHE_DIR,
      `${cacheKey}.json`
    );

  fs.writeFileSync(

    filePath,

    JSON.stringify(
      data,
      null,
      2
    ),

    "utf8"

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

if (
  type === "series" &&
  result.id
) {

  console.log(
    "TMDB ID:",
    result.id
  );

  const tvResponse =
    await fetch(
      `https://api.themoviedb.org/3/tv/${result.id}?api_key=${process.env.TMDB_API_KEY}&language=pt-BR`
    );
  
  const tvData =
    await tvResponse.json();

  const seasonResponse =
  await fetch(
    `https://api.themoviedb.org/3/tv/${result.id}/season/1?api_key=${process.env.TMDB_API_KEY}&language=pt-BR`
  );

const seasonData =
  await seasonResponse.json();

console.log(
  "EPISODE SAMPLE:"
);

console.log(
  JSON.stringify(
    seasonData.episodes?.[0],
    null,
    2
  )
);
  
  const seasonResponse =
  await fetch(
    `https://api.themoviedb.org/3/tv/${result.id}/season/1?api_key=${process.env.TMDB_API_KEY}&language=pt-BR`
  );

const seasonData =
  await seasonResponse.json();

console.log(
  "EPISODE SAMPLE:"
);

console.log(
  seasonData.episodes?.[0]
);
  
  console.log(
  JSON.stringify(
    tvData.seasons[1],
    null,
    2
  )
);
  
   console.log(
    tvData.seasons
  );
  
  console.log(
    "SEASONS:",
    tvData.number_of_seasons
  );

  console.log(
    "EPISODES:",
    tvData.number_of_episodes
  );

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
  id: "com.filmax.catalogs",

  version: "1.0.0",

  name: "Filmax Catalogs",

  description:
    "MDBList powered movie, series, anime and streaming catalogs",

  logo:
    "https://raw.githubusercontent.com/lsousa996/StremioCatalogy/main/assets/logotipo.png",

  background:
    "https://raw.githubusercontent.com/lsousa996/StremioCatalogy/main/assets/banner.png",
  

  resources: [
    "catalog",
    "meta"
  ],

  types: [
    "movie",
    "series"
  ],

 behaviorHints: {
  configurable: true
},

catalogs: GENERATED_CATALOGS

});

});

/*
|--------------------------------------------------------------------------
| CATÁLOGOS
|--------------------------------------------------------------------------
*/

app.get(
  "/catalog/:type/:id.json",
  async (req, res) => {

    const parts =
      req.params.id.split("-");

    const category =
      parts.shift();

    const catalogName =
      parts.join("-");

    const catalog =
      findCatalog(
        category,
        catalogName
      );

    const search =
  req.query.search || "";

const skip =
  Number(
    req.query.skip || 0
  );
    
    if (!catalog) {

      return res.json({
        metas: []
      });

    }

    const cacheKey =
      `${category}-${catalogName}`;

    try {

      const cached =
        readCatalogCache(
          cacheKey
        );

      if (cached) {

        return res.json(
          cached
        );

      }

      const endpoint =
  `https://api.mdblist.com/lists/${catalog.user}/${catalog.slug}/items?apikey=${MDBLIST_API_KEY}&limit=100&offset=${skip}`;
      
      const response =
        await fetch(
          endpoint
        );

      const data =
        await response.json();

      if (data.error) {

        console.error(
          "MDBLIST ERROR:",
          data.error
        );

        const cachedFallback =
          readCatalogCache(
            cacheKey
          );

        if (cachedFallback) {

          return res.json(
            cachedFallback
          );

        }

        return res.json({
          metas: []
        });

      }

      let items = [
  ...(data.movies || []),
  ...(data.shows || [])
];

if (search) {

  items =
    items.filter(
      item =>
        item.title
          ?.toLowerCase()
          .includes(
            search.toLowerCase()
          )
    );

}
      
      const metas =
        items.map(
          item => ({

            id:
              item.imdb_id,

            type:
              item.mediatype === "movie"
                ? "movie"
                : "series",

            name:
              item.title,

            poster:
              getPoster(
                item.imdb_id
              ),

            releaseInfo:
              String(
                item.release_year ||
                ""
              )

          })
        );

      const responseData = {
        metas
      };

      writeCatalogCache(
        cacheKey,
        responseData
      );

      return res.json(
        responseData
      );

    }
    catch (error) {

      console.error(
        "CATALOG ERROR:",
        error
      );

      const cachedFallback =
        readCatalogCache(
          cacheKey
        );

      if (cachedFallback) {

        return res.json(
          cachedFallback
        );

      }

      return res.json({
        metas: []
      });

    }

  }
);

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

          genres:
            meta.genre_ids || [],

          rating:
            meta.vote_average || null,
        
          popularity:
            meta.popularity || null,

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
