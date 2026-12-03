import { connection } from "next/server";

export async function NowLabel({
  options,
}: {
  options: Intl.DateTimeFormatOptions;
}) {
  await connection();
  return (
    <>
      {new Intl.DateTimeFormat("ar-EG", {
        timeZone: "Africa/Cairo",
        ...options,
      }).format(new Date())}
    </>
  );
}
