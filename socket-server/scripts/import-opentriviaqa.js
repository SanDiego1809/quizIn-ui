/**
 * Convert local OpenTriviaQA category files into the classic quiz question bank.
 *
 * Put the category files in:
 *   socket-server/data/trivia/categories/
 *
 * Then run:
 *   npm run import:trivia
 *
 * Optional path / language output:
 *   npm run import:trivia -- path/to/categories
 *   npm run import:trivia -- path/to/es/categories --lang es
 *   npm run import:trivia -- path/to/fr/categories --lang fr
 *
 * Source format: https://github.com/uberspot/OpenTriviaQA (CC BY-SA 4.0)
 */

const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const DEFAULT_OUT_PATH = path.join(DATA_DIR, "questions.json");
const DEFAULT_META_PATH = path.join(DATA_DIR, "questions.meta.json");
const DEFAULT_LOCAL_DIR = path.join(DATA_DIR, "trivia", "categories");

/** Categories that often overlap other packs or are noisier. */
const SKIP_CATEGORIES = new Set(["newest"]);

const CHOICE_RE = /^[A-Z]\s+(.*)$/;

function readLocalText(filePath) {
  const buffer = fs.readFileSync(filePath);
  // Prefer UTF-8 (translated packs); fall back to latin-1 for original OpenTriviaQA.
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return Buffer.from(buffer).toString("latin1");
  }
}

function parseArgs(argv) {
  const args = { path: null, lang: null, out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--lang") {
      args.lang = String(argv[++i] || "")
        .trim()
        .toLowerCase()
        .slice(0, 2);
      continue;
    }
    if (arg === "--out") {
      args.out = argv[++i];
      continue;
    }
    if (!arg.startsWith("--") && !args.path) {
      args.path = arg;
    }
  }
  return args;
}

function resolveOutputPaths(lang, outArg) {
  if (outArg) {
    const outPath = path.resolve(outArg);
    return {
      outPath,
      metaPath: `${outPath.replace(/\.json$/i, "")}.meta.json`,
      idPrefix: lang && lang !== "en" ? `${lang}-` : "",
    };
  }
  if (lang === "es" || lang === "fr") {
    return {
      outPath: path.join(DATA_DIR, `questions-${lang}.json`),
      metaPath: path.join(DATA_DIR, `questions-${lang}.meta.json`),
      idPrefix: `${lang}-`,
    };
  }
  return {
    outPath: DEFAULT_OUT_PATH,
    metaPath: DEFAULT_META_PATH,
    idPrefix: "",
  };
}

function resolveCategoriesDir(argPath) {
  const resolved = path.resolve(argPath || DEFAULT_LOCAL_DIR);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Local path not found: ${resolved}`);
  }

  const asCategories = path.join(resolved, "categories");
  if (fs.existsSync(asCategories) && fs.statSync(asCategories).isDirectory()) {
    return asCategories;
  }
  if (fs.statSync(resolved).isDirectory()) {
    return resolved;
  }
  throw new Error(`Expected a directory: ${resolved}`);
}

function listLocalCategories(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith(".") && !SKIP_CATEGORIES.has(name))
    .sort();
}

function parseCategory(text, category, idPrefix = "") {
  const questions = [];
  let current = null;
  let skipped = 0;

  const flush = () => {
    if (!current) return;

    const options = current.options.filter(Boolean);
    const answer = current.answer?.trim();
    const textValue = current.text?.trim();

    if (!textValue || !answer || options.length < 2) {
      skipped += 1;
      current = null;
      return;
    }

    let correctIndex = options.findIndex(
      (option) => option.trim().toLowerCase() === answer.toLowerCase()
    );
    if (correctIndex < 0) {
      // Some rows put the answer only on the ^ line; append it.
      options.push(answer);
      correctIndex = options.length - 1;
    }

    questions.push({
      id: `${idPrefix}${category}-${questions.length + 1}`,
      category,
      text: textValue.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " "),
      options: options.map((option) => option.trim()),
      correctIndex,
    });
    current = null;
  };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/g, "");

    if (line.startsWith("#Q")) {
      flush();
      current = {
        text: line.replace(/^#Q\d*\s*/, ""),
        answer: null,
        options: [],
      };
      continue;
    }

    if (!current) continue;

    if (line.startsWith("^")) {
      current.answer = line.slice(1).trim();
      continue;
    }

    const choice = line.match(CHOICE_RE);
    if (choice) {
      current.options.push(choice[1]);
      continue;
    }

    if (!line.trim()) {
      flush();
      continue;
    }

    // Continuation of a multi-line question prompt.
    if (current.answer == null && current.options.length === 0) {
      current.text = `${current.text}\n${line.trim()}`;
    }
  }

  flush();
  return { questions, skipped };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const categoriesDir = resolveCategoriesDir(args.path);
  const categories = listLocalCategories(categoriesDir);
  const { outPath, metaPath, idPrefix } = resolveOutputPaths(args.lang, args.out);

  if (!categories.length) {
    throw new Error(`No category files found in ${categoriesDir}`);
  }

  console.log(`Importing ${categories.length} local categories from ${categoriesDir}…`);

  const all = [];
  const stats = {};

  for (const category of categories) {
    const text = readLocalText(path.join(categoriesDir, category));
    const { questions, skipped } = parseCategory(text, category, idPrefix);
    stats[category] = { count: questions.length, skipped };
    all.push(...questions);
    console.log(
      `  ${category}: ${questions.length} questions` +
        (skipped ? ` (${skipped} skipped)` : "")
    );
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(all)}\n`, "utf8");
  fs.writeFileSync(
    metaPath,
    `${JSON.stringify(
      {
        source: "https://github.com/uberspot/OpenTriviaQA",
        license: "CC BY-SA 4.0",
        importSource: categoriesDir,
        lang: args.lang || "en",
        importedAt: new Date().toISOString(),
        totalQuestions: all.length,
        categories: stats,
      },
      null,
      2
    )}\n`,
    "utf8"
  );

  console.log(`\nWrote ${all.length} questions to ${outPath}`);
  console.log(`Wrote import metadata to ${metaPath}`);
}

try {
  main();
} catch (err) {
  console.error(err.message || err);
  process.exit(1);
}
