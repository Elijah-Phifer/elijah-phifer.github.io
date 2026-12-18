#!/usr/bin/env node
// Build the CV PDF from the site data with XeLaTeX, in Elijah's Wilson Resume style.
//
//   src/data/site.json  ->  cv/build/cv.tex  ->  public/assets/images/etc/Elijah_Phifer_CV.pdf
//
// Runs after `npm run sync` and before `astro build`. The site links to the PDF this makes.
// If XeLaTeX isn't installed or the PDF can't be made, the build carries on and the site links
// to the CV uploaded on the Notion Profile page instead (the run summary says so).

import { readFile, writeFile, mkdir, copyFile, cp, rm, appendFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildCv } from "../src/lib/cv.mjs";
import { renderCvTex } from "./lib/tex.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(root, "src/data/site.json");
const SRC = path.join(root, "cv");
const BUILD = path.join(SRC, "build");
const PDF_URL = "/assets/images/etc/Elijah_Phifer_CV.pdf";
const PDF_OUT = path.join(root, "public", PDF_URL);

const note = async (line) => {
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
};

async function main() {
  const site = JSON.parse(await readFile(DATA, "utf8"));
  const cv = buildCv(site);

  await rm(BUILD, { recursive: true, force: true });
  await mkdir(BUILD, { recursive: true });
  await copyFile(path.join(SRC, "structure.tex"), path.join(BUILD, "structure.tex"));
  await cp(path.join(SRC, "fonts"), path.join(BUILD, "fonts"), { recursive: true });
  await writeFile(path.join(BUILD, "cv.tex"), renderCvTex(cv));
  console.log("Wrote cv/build/cv.tex");

  let built = false;
  if (process.env.SKIP_LATEX) {
    console.log("SKIP_LATEX is set, so the PDF wasn't rebuilt.");
  } else {
    try {
      // Twice, so "page N of M" knows the last page.
      for (let i = 0; i < 2; i++) {
        execFileSync("xelatex", ["-interaction=nonstopmode", "-halt-on-error", "cv.tex"], { cwd: BUILD, stdio: i ? "inherit" : "ignore" });
      }
      await mkdir(path.dirname(PDF_OUT), { recursive: true });
      await copyFile(path.join(BUILD, "cv.pdf"), PDF_OUT);
      built = true;
      await note(`**CV:** built the PDF with XeLaTeX from Notion (${cv.sections.length} sections).`);
    } catch (e) {
      const missing = e.code === "ENOENT";
      const log = path.join(BUILD, "cv.log");
      if (!missing && existsSync(log)) {
        const lines = (await readFile(log, "utf8")).split("\n");
        const i = lines.findIndex((l) => l.startsWith("!"));
        if (i >= 0) console.error(lines.slice(i, i + 8).join("\n"));
      }
      await note(
        missing
          ? "**CV:** XeLaTeX isn't installed here, so the PDF wasn't rebuilt."
          : "**CV:** the PDF couldn't be built (see the log above), so the site links to the CV uploaded in Notion for now."
      );
    }
  }

  site.cvPdf = built ? PDF_URL : site.profile?.cv || PDF_URL;
  await writeFile(DATA, JSON.stringify(site, null, 2) + "\n");
}

main().catch((e) => {
  console.error(`CV step failed: ${e.message}`);
  process.exit(1);
});
