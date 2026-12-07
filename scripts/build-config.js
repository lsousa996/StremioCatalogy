import fs from "fs";
import path from "path";
import xlsx from "xlsx";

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
      defval: ""
    }
  );

const configs = {};

for (const row of rows) {

  const category =
    String(
      row.Category
    )
      .trim()
      .toLowerCase();

  if (!category) {
    continue;
  }

  if (!configs[category]) {
    configs[category] = [];
  }

  configs[
    category
  ].push({

    name:
      String(
        row.Name
      )
        .trim()
        .toLowerCase(),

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
        .toLowerCase() === "sim"

  });

}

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
      `✅ ${category}.json`
    );

  }
);

console.log(
  "\nConfiguração gerada com sucesso."
);
