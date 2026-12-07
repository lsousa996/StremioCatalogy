import fs from "fs";
import path from "path";
import xlsx from "xlsx";

const workbook =
  xlsx.readFile(
    "./Planner Addons Stremio.xlsx"
  );

const sheet =
  workbook.Sheets[
    workbook.SheetNames[0]
  ];

const rows =
  xlsx.utils.sheet_to_json(
    sheet,
    {
      defval: ""
    }
  );

const grouped = {};

for (const row of rows) {

  const category =
    String(
      row.Category
    )
      .trim()
      .toLowerCase();

  if (!grouped[category]) {
    grouped[category] = [];
  }

  grouped[category].push({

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

Object.entries(grouped)
  .forEach(
    ([category, data]) => {

      const filename =
        path.join(
          configDir,
          `${category}.json`
        );

      fs.writeFileSync(
        filename,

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
