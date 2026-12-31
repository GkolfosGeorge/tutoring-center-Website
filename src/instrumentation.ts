// Τρέχει μία φορά όταν ξεκινά ο server.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { deleteOldPdfs } = await import("@/lib/theoryTest/pdf");
  // Καθημερινή διαγραφή των παλιών PDF των τεστ.
  const sweep = () => void deleteOldPdfs().catch((e) => console.error("Διαγραφή παλιών PDF", e));
  sweep();
  setInterval(sweep, 86_400_000).unref();
}
