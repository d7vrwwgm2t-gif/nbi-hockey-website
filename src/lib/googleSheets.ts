
export type SheetResearchItem = {
  title: string;
  author: string;
  year: string;
  category: string;
  type: string;
  description: string;
  url: string;
};

export type SheetBookItem = {
  title: string;
  author: string;
  category: string;
  description: string;
  coverUrl: string;
  amazonUrl: string;
};

const SHEET_ID = "1YMeIyVJXZF14OIc2kx61TVmGmSkRXBsE2DvqYH2NMHA";

const BOOKS_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vS9QQpR6aQpw2Z5Z7eqAnrpRiaVHb27DCWbflNN_CtGadrOisozFvrJTMiG-SRCZwRNcKEURJyfEim4/pub?gid=1481802967&single=true&output=csv";

function parseCsvLine(line: string) {
  return line
    .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    .map((cell) =>
      cell.replace(/^"|"$/g, "").replace(/""/g, '"').trim()
    );
}

function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  csv = csv.replace(/^\uFEFF/, "");

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];

    if (char === '"') {
      if (inQuotes && csv[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      row.push(cell.trim());
      cell = "";
    } else if (
      (char === "\n" || char === "\r") &&
      !inQuotes
    ) {
      if (char === "\r" && csv[i + 1] === "\n") {
        i++;
      }

      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  return rows;
}

export async function getResearchItemsFromSheet(): Promise<
  SheetResearchItem[]
> {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

  const response = await fetch(url, {
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch research sheet");
  }

  const csv = await response.text();
  const rows = csv.trim().split("\n").map(parseCsvLine);

  const [headers, ...dataRows] = rows;

  return dataRows
    .map((row) => {
      const item = Object.fromEntries(
        headers.map((header, index) => [
          header,
          row[index] ?? "",
        ])
      ) as SheetResearchItem;

      return item;
    })
    .filter((item) => item.title && item.url);
}

export async function getBooksFromSheet(): Promise<
  SheetBookItem[]
> {
  const response = await fetch(BOOKS_CSV_URL, {
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch books sheet");
  }

  const csv = await response.text();
  const [headers, ...dataRows] = parseCsv(csv);

  if (!headers) {
    return [];
  }

  const normalizedHeaders = headers.map((header) =>
    header.toLowerCase().replace(/[^a-z0-9]/g, "")
  );

  return dataRows
    .map((row) => {
      const item = Object.fromEntries(
        normalizedHeaders.map((header, index) => [
          header,
          row[index] ?? "",
        ])
      );

      return {
        title: item.title ?? "",
        author: item.author ?? "",
        category: item.category ?? item.catagory ?? "",
        description: item.description ?? item.discription ?? "",
        coverUrl: item.coverurl ?? "",
        amazonUrl: item.amazonurl ?? "",
      };
    })
    .filter((book) => book.title && book.amazonUrl);
}
