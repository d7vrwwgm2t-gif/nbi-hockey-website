
import fs from "node:fs/promises";
import path from "node:path";
import * as XLSX from "xlsx";
import {
  saveMoneyPuckDataset,
  loadMoneyPuckDataset,
  type MoneyPuckDatasetType,
  type MoneyPuckRow,
} from "../src/lib/moneyPuckStorage";

const DATASETS: MoneyPuckDatasetType[] = [
  "skaters",
  "goalies",
  "teams",
];

const DRY_RUN = !process.argv.includes("--write");

function getCurrentSeason() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;

  const startYear = month >= 9 ? year : year - 1;

  return {
    startYear,
    season: `${startYear}-${String(startYear + 1).slice(-2)}`,
  };
}

function normalizeValue(
  value: unknown
): string | number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "number") return value;

  const text = String(value).trim();

  if (text === "") return null;

  const number = Number(text);

  return Number.isNaN(number) ? text : number;
}

function parseCsv(buffer: ArrayBuffer): MoneyPuckRow[] {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  if (!sheet) {
    throw new Error("CSV contains no readable data.");
  }

  return XLSX.utils
    .sheet_to_json<Record<string, unknown>>(sheet, {
      defval: null,
    })
    .map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          normalizeValue(value),
        ])
      )
    );
}

function cleanRows(
  rows: MoneyPuckRow[],
  datasetType: MoneyPuckDatasetType
): MoneyPuckRow[] {
  return rows.filter((row) => {
    const situation = String(row.situation ?? "")
      .trim()
      .toLowerCase();

    if (situation !== "all") return false;

    if (datasetType === "teams") return true;

    return Number(row.games_played ?? 0) >= 10;
  });
}

async function downloadDataset(
  startYear: number,
  datasetType: MoneyPuckDatasetType
) {
  const url =
    `https://moneypuck.com/moneypuck/playerData/seasonSummary/` +
    `${startYear}/regular/${datasetType}.csv`;

  console.log(`Downloading ${datasetType}...`);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    throw new Error(
      `${datasetType}: HTTP ${response.status}`
    );
  }

  const buffer = await response.arrayBuffer();
  const text = new TextDecoder().decode(buffer);

  if (
    !text.trim() ||
    /^\s*</.test(text) ||
    response.headers.get("content-type")?.includes("text/html")
  ) {
    throw new Error(`${datasetType}: Invalid CSV response.`);
  }

  const rows = parseCsv(buffer);

  if (rows.length === 0) {
    throw new Error(`${datasetType}: Empty dataset.`);
  }

  const requiredColumns = [
    "season",
    "situation",
    "games_played",
    "team",
  ];

  if (datasetType !== "teams") {
    requiredColumns.push("playerId", "name");
  }

  for (const column of requiredColumns) {
    if (!(column in rows[0])) {
      throw new Error(
        `${datasetType}: Missing column ${column}`
      );
    }
  }

  if (rows.some((row) => Number(row.season) !== startYear)) {
    throw new Error(`${datasetType}: Incorrect season.`);
  }

  const cleaned = cleanRows(rows, datasetType);

  if (cleaned.length === 0) {
    throw new Error(
      `${datasetType}: No eligible rows after filtering.`
    );
  }

  console.log(
    `${datasetType}: ${rows.length} raw rows, ` +
    `${cleaned.length} eligible rows.`
  );

  return cleaned;
}

async function main() {
  const { startYear, season } = getCurrentSeason();

  console.log("\nMoneyPuck automatic update");
  console.log(`Season: ${season}`);
  console.log(`Mode: ${DRY_RUN ? "DRY RUN" : "WRITE"}\n`);

  const results = new Map<
    MoneyPuckDatasetType,
    MoneyPuckRow[]
  >();

  // Download and validate every dataset before saving.
  for (const datasetType of DATASETS) {
    const rows = await downloadDataset(
      startYear,
      datasetType
    );

    const previous = await loadMoneyPuckDataset({
      season,
      datasetType,
    }).catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });

    if (
      previous.length > 0 &&
      rows.length < previous.length * 0.8
    ) {
      throw new Error(
        `${datasetType}: Unexpected drop in row count. ` +
        `Previous: ${previous.length}, New: ${rows.length}`
      );
    }

    if (datasetType === "teams" && rows.length !== 32) {
      throw new Error(
        `Expected 32 teams, received ${rows.length}.`
      );
    }

    results.set(datasetType, rows);
  }

  console.log("\nAll three datasets passed validation.");

  if (DRY_RUN) {
    console.log("Dry run complete. No files were changed.");
    return;
  }

  // Prepare backup outside the season data directory.
  const seasonFolder = path.join(
    process.cwd(),
    "moneypuck-data",
    season
  );

  const backupFolder = path.join(
    process.cwd(),
    `.moneypuck-backup-${season}-${Date.now()}`
  );

  let hasBackup = false;

  const existingFolder = await fs.stat(seasonFolder)
    .catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });

  if (existingFolder) {
    console.log("\nCreating backup of existing season data...");

    await fs.cp(seasonFolder, backupFolder, {
      recursive: true,
      errorOnExist: true,
      force: false,
    });

    hasBackup = true;

    console.log("Backup created successfully.");
  }

  // Save the validated datasets.
  try {
    for (const datasetType of DATASETS) {
      const rows = results.get(datasetType)!;

      await saveMoneyPuckDataset({
        season,
        displayLabel: season,
        datasetType,
        rows,
      });

      console.log(`Saved ${datasetType}.json`);
    }
  } catch (error) {
    console.error(
      "Update failed. Restoring previous data."
    );

    try {
      await fs.rm(seasonFolder, {
        recursive: true,
        force: true,
      });

      if (hasBackup) {
        await fs.rename(backupFolder, seasonFolder);
      }

      console.log("Rollback completed.");
    } catch (rollbackError) {
      console.error("Rollback failed:", rollbackError);

      if (hasBackup) {
        console.error(`Backup location: ${backupFolder}`);
      }
    }

    throw error;
  }

  // Remove the temporary backup after a successful update.
  if (hasBackup) {
    try {
      await fs.rm(backupFolder, {
        recursive: true,
        force: true,
      });

      console.log("Temporary backup removed.");
    } catch (error) {
      console.warn("Backup cleanup failed:", error);
      console.warn(`Backup location: ${backupFolder}`);
    }
  }

  console.log(`\nSuccessfully updated ${season}.`);
}

main().catch((error) => {
  console.error("\nMoneyPuck update failed:", error);
  process.exitCode = 1;
});
