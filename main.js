import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors());

const PORT = process.env.PORT || 7000;
const MDBLIST_API_KEY = process.env.MDBLIST_API_KEY;

const CATALOGS = [
  {
    type: "Anime",
    id: "anime-movies",
    name: "Anime Movies",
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

function getPoster(imdbId) {
  return `https://api.ratingposterdb.com/t0-free-rpdb-rounded-blocks/imdb/poster-default/${imdbId}.jpg`;
}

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

    catalogs: CATALOGS.map(c => ({
      type: c.type,
      id: c.id,
      name: c.name
    }))
  });

});

app.get("/catalog/:type/:id.json", async (req, res) => {

  const catalog =
    CATALOGS.find(
      c => c.id === req.params.id
    );

  if (!catalog) {
    return res.json({
      metas: []
    });
  }

  try {

    const endpoint =
      `https://api.mdblist.com/lists/${catalog.user}/${catalog.slug}/items?apikey=${MDBLIST_API_KEY}&limit=100`;

    const response =
      await fetch(endpoint);

    const data =
      await response.json();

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

        poster: getPoster(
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

app.get("/", (req, res) => {
  res.redirect("/manifest.json");
});

app.listen(PORT, () => {
  console.log(
    `Anime Hub rodando na porta ${PORT}`
  );
});
