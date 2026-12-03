import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { MongoClient, ObjectId } = require("../node_modules/mongodb");

const args = process.argv.slice(2);
const applyChanges = args.includes("--apply");
const rollbackChanges = args.includes("--rollback");
const manifestArg = args.find((a) => a.startsWith("--manifest="));
const manifestPath = manifestArg
  ? manifestArg.slice("--manifest=".length)
  : path.resolve(process.cwd(), "attendance-migration-manifest.json");

const boardArg = args.find((a) => a.startsWith("--board-emails="));
const boardEmails = new Set(
  boardArg
    ? boardArg
        .slice("--board-emails=".length)
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [],
);

function loadMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    const match = content.match(/^MONGODB_URI=(.+)$/m);
    if (match) return match[1].trim();
  }
  return "mongodb://127.0.0.1:27017/hra_admin_v2";
}

const uri = loadMongoUri();
const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db();
  const usersCol = db.collection("users");

  if (rollbackChanges) {
    if (!fs.existsSync(manifestPath)) {
      throw new Error(`Manifest file not found: ${manifestPath}`);
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    console.log(`Database: ${db.databaseName} | Mode: ROLLBACK | Entries: ${manifest.changes.length}`);
    for (const entry of manifest.changes) {
      const _id = new ObjectId(entry._id);
      const updateOp =
        entry.oldAttendanceRequired === "MISSING"
          ? { $unset: { attendanceRequired: "" } }
          : { $set: { attendanceRequired: entry.oldAttendanceRequired } };
      // Conditional rollback: only revert if current value still equals what this migration wrote
      const res = await usersCol.updateOne(
        { _id, attendanceRequired: entry.newAttendanceRequired },
        updateOp,
      );
      console.log(
        JSON.stringify({
          email: entry.email,
          matchedCount: res.matchedCount,
          modifiedCount: res.modifiedCount,
        }),
      );
    }
    process.exit(0);
  }

  const users = await usersCol
    .find(
      {},
      {
        projection: {
          passwordHash: 0,
          refreshTokenHash: 0,
          webRefreshTokenHash: 0,
          mobileRefreshTokenHash: 0,
        },
      },
    )
    .sort({ code: 1 })
    .toArray();

  console.log(`Database: ${db.databaseName} | Mode: ${applyChanges ? "APPLY" : "DRY-RUN (NO CHANGES)"}`);
  console.log(`Board emails override: ${boardEmails.size ? [...boardEmails].join(", ") : "(none)"}`);
  console.log("-".repeat(90));

  let pendingCount = 0;
  const appliedChanges = [];

  for (const u of users) {
    const email = String(u.email || "").toLowerCase();
    const isCeo = u.roleId === "ceo";
    const isBoard = boardEmails.has(email);
    const hasWildcard = Array.isArray(u.permissions) && u.permissions.includes("*");
    const needsManualConfirm = !isCeo && !isBoard && (u.roleId === "admin" || hasWildcard);

    let targetValue = u.attendanceRequired;
    if (isCeo || isBoard) {
      targetValue = false;
    } else if (typeof u.attendanceRequired !== "boolean") {
      targetValue = true;
    }

    const willChange = u.attendanceRequired !== targetValue;
    if (willChange) pendingCount++;

    let action = willChange ? "WOULD_UPDATE" : "UNCHANGED";

    if (willChange && applyChanges) {
      // Strictly conditional update: only fill missing field, or explicitly override board/CEO
      const filter =
        typeof u.attendanceRequired !== "boolean"
          ? { _id: u._id, attendanceRequired: { $exists: false } }
          : { _id: u._id, attendanceRequired: u.attendanceRequired };

      const res = await usersCol.updateOne(filter, {
        $set: { attendanceRequired: targetValue },
      });
      if (res.modifiedCount === 1) {
        action = "UPDATED";
        appliedChanges.push({
          _id: String(u._id),
          email: u.email,
          code: u.code,
          oldAttendanceRequired:
            u.attendanceRequired === undefined ? "MISSING" : u.attendanceRequired,
          newAttendanceRequired: targetValue,
        });
      } else {
        action = "SKIPPED_CONDITION_MISMATCH";
      }
    }

    console.log(
      JSON.stringify({
        email: u.email,
        code: u.code,
        roleId: u.roleId,
        oldAttendanceRequired: u.attendanceRequired === undefined ? "MISSING" : u.attendanceRequired,
        newAttendanceRequired: targetValue,
        action,
        needsManualConfirm,
      }),
    );
  }

  if (applyChanges) {
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          database: db.databaseName,
          appliedAt: new Date().toISOString(),
          changes: appliedChanges,
        },
        null,
        2,
      ),
      "utf8",
    );
    console.log(`Rollback manifest saved: ${manifestPath} (${appliedChanges.length} change(s))`);
  }

  console.log("-".repeat(90));
  console.log(`Total users: ${users.length} | Pending/Applied updates: ${applyChanges ? appliedChanges.length : pendingCount}`);
} finally {
  await client.close();
}
