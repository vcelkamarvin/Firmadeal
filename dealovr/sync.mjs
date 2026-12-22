import { existsSync, copyFileSync, mkdirSync } from "node:fs";
mkdirSync("shared", { recursive: true });
for (const name of ["firmadeal-model", "firmadeal-input"]) {
  const path = "../src/lib/" + name + ".ts";
  if (existsSync(path)) copyFileSync(path, "shared/" + name + ".ts");
  else if (!existsSync("shared/" + name + ".ts"))
    throw Error("Run sync from the Firmadeal repository before staging");
}
