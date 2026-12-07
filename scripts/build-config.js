import fs from "fs";
import path from "path";
import xlsx from "xlsx";

/*
|--------------------------------------------------------------------------
| PLANILHA
|--------------------------------------------------------------------------
*/

const workbook =
  xlsx.readFile(
    "./Planner Addons Stremio.xlsx"
  );

const worksheet =
  workbook.Sheets[
    workbook.SheetNames[0]
  ];

const rows =
  xlsx.utils.sheet_to_json(
    worksheet,
    {
      range: 2,
      defval: ""
    }
  );

console.log("ROWS:", rows.length);

if (rows.length > 0) {
  console.log("FIRST ROW:");
  console.log(rows[0]);
}

/*
|--------------------------------------------------------------------------
| CONFIGS
|--------------------------------------------------------------------------
*/

const configs = {};

/*
|--------------------------------------------------------------------------
| LEITURA DAS LINHAS
|--------------------------------------------------------------------------
*/

for (const row of rows) {

  if (!row.Category) {
    continue;
  }

  const category =
    String(
      row.Category
    )
      .trim()
      .toLowerCase();

  if (!configs[category]) {

    configs[category] =
      [];

  }

  const catalogName =
    String(
      row.Name
    )
      .trim()
      .toLowerCase();

  const exists =
    configs[category]
      .some(
        item =>
          item.name ===
          catalogName
      );

  if (exists) {

    console.warn(
      `⚠️ Duplicado ignorado: ${category} / ${catalogName}`
    );

    continue;

  }

  configs[category]
    .push({

      name:
        catalogName,

      user:
        String(
          row.User
        )
          .trim(),

      slug:
        String(
          row.Slug
        )
          .trim(),

      default:

        String(
          row.Default
        )
          .trim()
          .toLowerCase() ===
        "sim"

    });

}

/*
|--------------------------------------------------------------------------
| ORDENAÇÃO
|--------------------------------------------------------------------------
*/

Object.values(
  configs
).forEach(
  items => {

    items.sort(
      (a, b) =>
        a.name.localeCompare(
          b.name
        )
    );

  }
);

/*
|--------------------------------------------------------------------------
| PASTA CONFIG
|--------------------------------------------------------------------------
*/

const configDir =
  path.join(
    process.cwd(),
    "config"
  );

if (
  !fs.existsSync(
    configDir
  )
) {

  fs.mkdirSync(
    configDir
  );

}

/*
|--------------------------------------------------------------------------
| GERAÇÃO DOS JSONS
|--------------------------------------------------------------------------
*/

Object.entries(
  configs
).forEach(
  ([category, data]) => {

    const outputFile =
      path.join(
        configDir,
        `${category}.json`
      );

    fs.writeFileSync(

      outputFile,

      JSON.stringify(
        data,
        null,
        2
      ),

      "utf8"

    );

    console.log(
      `✅ ${category}.json gerado`
    );

  }
);

/*
|--------------------------------------------------------------------------
| FINAL
|--------------------------------------------------------------------------
*/

console.log(
  "\n✅ Configuração gerada com sucesso."
);

console.log(
  `📁 Total de categorias: ${
    Object.keys(
      configs
    ).length
  }`
);
