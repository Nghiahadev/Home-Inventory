import { google } from "googleapis";
import { todayMMDDYYYY } from "@/lib/date";

function getSpreadsheetId() {
  const id = process.env.GOOGLE_SHEET_ID;
  if (!id) throw new Error("Missing GOOGLE_SHEET_ID");
  return id;
}

function getAuth() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!clientEmail || !privateKey) {
    throw new Error("Missing GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY");
  }

  return new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

function getSheets() {
  return google.sheets({ version: "v4", auth: getAuth() });
}

/* ---------------- READ ---------------- */

export async function readCategories() {
  const sheets = getSheets();
  const spreadsheetId = getSpreadsheetId();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "Categories!A1:A",
  });

  const rows = res.data.values || [];
  if (rows.length <= 1) return [];

  return rows
    .slice(1)
    .map((r) => (r[0] || "").trim())
    .filter(Boolean);
}

export async function readItems() {
  const sheets = getSheets();
  const spreadsheetId = getSpreadsheetId();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "Items!A1:G",
  });

  const rows = res.data.values || [];
  if (rows.length <= 1) return [];

  const headers = rows[0].map((h) => (h || "").trim());

  return rows.slice(1).map((r, idx) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = r[i] ?? ""));

    obj.qty = Number(obj.qty || 0);
    obj.low_threshold = Number(obj.low_threshold || 2);

    // row number in Google Sheet (1-indexed)
    obj._rowNumber = idx + 2;

    return obj;
  });
}

/* ---------------- WRITE ---------------- */

export async function addItem({ item_name, category, qty = 0, low_threshold = 2 }) {
  const sheets = getSheets();
  const spreadsheetId = getSpreadsheetId();
  const today = todayMMDDYYYY();

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "Items!A:G",
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [[item_name, category, qty, low_threshold, today, today, ""]],
    },
  });
}

export async function updateItemRow({
  rowNumber,
  qty,
  low_threshold,
  lastAddedAt,
  lastUsedAt,
}) {
  const sheets = getSheets();
  const spreadsheetId = getSpreadsheetId();

  const data = [];

  // Columns: C qty, D low_threshold, F lastAddedAt, G lastUsedAt
  if (qty !== undefined) data.push({ range: `Items!C${rowNumber}`, values: [[qty]] });
  if (low_threshold !== undefined)
    data.push({ range: `Items!D${rowNumber}`, values: [[low_threshold]] });
  if (lastAddedAt !== undefined)
    data.push({ range: `Items!F${rowNumber}`, values: [[lastAddedAt]] });
  if (lastUsedAt !== undefined)
    data.push({ range: `Items!G${rowNumber}`, values: [[lastUsedAt]] });

  if (data.length === 0) return;

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data,
    },
  });
}
