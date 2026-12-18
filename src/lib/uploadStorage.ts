import { join, basename, extname } from "path";

// Τα ανεβασμένα αρχεία ζουν ΕΚΤΟΣ του public/ — δεν υπάρχει URL που να τα σερβίρει
// απευθείας. Διαβάζονται μόνο μέσω authenticated API routes (έλεγχος ρόλου/εγγραφής).
// Στον server ορίζεται UPLOAD_DIR (π.χ. /var/lib/frontistirio/uploads) ώστε τα αρχεία να
// μένουν εκτός του φακέλου του κώδικα και να μην χάνονται σε νέο deploy.
export function uploadRoot(): string {
  return process.env.UPLOAD_DIR || join(process.cwd(), "private-uploads");
}

export const EXAMS_SUBDIR = "exams";

// Μόνο το όνομα αρχείου (χωρίς φακέλους) — προστασία από path traversal.
export function safeFileName(name: string): string {
  return basename(name);
}

export function courseFilePath(fileName: string): string {
  return join(uploadRoot(), safeFileName(fileName));
}

export function examFilePath(storedPath: string): string {
  return join(uploadRoot(), EXAMS_SUBDIR, safeFileName(storedPath));
}

const MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export function mimeFor(fileName: string): string {
  return MIME[extname(fileName).toLowerCase()] ?? "application/octet-stream";
}
