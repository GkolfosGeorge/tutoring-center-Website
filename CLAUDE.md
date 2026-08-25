# Apex Academy — Φροντιστήριο App

## Stack
- Next.js 16.2.9 (App Router), TypeScript
- Prisma 5 ORM — βάση: Neon PostgreSQL (επιβεβαιωμένο, βλ. "Database connection" παρακάτω)
- NextAuth v5 (auth)
- Tailwind CSS + Framer Motion (styling/animations)
- Recharts (γραφήματα)
- Hosting: Hetzner VPS

## Database connection — γνωστά προβλήματα & λύσεις (ενημερώθηκε 2026-08-18)
- Η env var λέγεται **`DATABASE_URL_SITE`**, ΟΧΙ `DATABASE_URL` — ο χρήστης έχει ένα system-level (Windows User) `DATABASE_URL` δεσμευμένο για άλλο project του (Python/psycopg2). Ποτέ μην ξαναονομάσεις σε `DATABASE_URL` απλό, θα συγκρουστεί σιωπηλά.
- Χρησιμοποιείται το **direct** Neon connection string (χωρίς `-pooler` στο hostname), όχι το pooled/PgBouncer endpoint — το pooled έδινε σποραδικά `Error { kind: Closed }` επειδή η εφαρμογή τρέχει σαν μόνιμο process (Hetzner VPS), όχι serverless.
- Το δίκτυο του dev μηχανήματος έχει σπασμένο IPv6 routing (η IPv6 διεύθυνση αντιστοιχίζεται αλλά δεν δρομολογείται). Χρειάστηκε entry στο `C:\Windows\System32\drivers\etc\hosts` που καρφώνει το τρέχον Neon hostname σε IPv4 — αν αλλάξει ξανά το connection string (host ή IP), ενημέρωσε και το hosts file, αλλιώς θα ξαναφανεί `P1001 Can't reach database server`.
- Το Neon free-tier project μπαίνει σε "archived" state μετά από αδράνεια· ξυπνάει μόνο του με την πρώτη σύνδεση, αλλά αυτή η πρώτη προσπάθεια συνήθως αποτυγχάνει — περίμενε ~30-60s και ξαναδοκίμασε, ή τρέξε ένα `select 1;` στο Neon SQL Editor για να το πυροδοτήσεις χειροκίνητα.
- Ιστορικό: το project ήταν αρχικά σε SQLite (`prisma/dev.db`). Η μετάβαση σε Postgres (πριν 2026-08-18) δημιούργησε νέο "init" migration με άδειους πίνακες, χωρίς να μεταφερθούν δεδομένα. Στις 2026-08-18 μεταφέρθηκαν όλα τα δεδομένα (μαθητές, διαγωνίσματα, βαθμολογίες, ομάδες, πληρωμές, απουσίες, ημερολόγιο, course files) από το `dev.db` στη Neon με custom script· οι λογαριασμοί admin/γραμματείας ΔΕΝ αντικαταστάθηκαν (κρατήθηκαν οι ήδη-seeded στη Neon). Το `prisma/dev.db` παραμένει ως backup, μην το διαγράψεις χωρίς λόγο.
- **Επαληθεύτηκε (2026-08-18) ότι δεν υπήρξε καμία απώλεια δεδομένων**: κατά το διάστημα που η Neon ήταν άδεια (03/08 → 18/08) δεν έγινε καμία επιτυχής σύνδεση από την εφαρμογή (το branch αρχειοθετήθηκε λόγω αδράνειας στις 17/08, ο admin seed δεν ξαναπειράχτηκε ποτέ μετά τη δημιουργία του). Εξαντλητικός έλεγχος όλων των 57 εγγραφών της Neon επιβεβαίωσε ότι όλες προέρχονται είτε από το migration script είτε από το αρχικό admin seed — καμία ανεξήγητη εγγραφή.
- Το table `playing_with_neon` (demo table της Neon) έγινε τελικά `DROP` στις 2026-08-25, μέσα σε migration άσχετου feature (βολεύτηκε τότε).

## Backup στρατηγική (2026-08-18)
Δύο επίπεδα: (α) Neon point-in-time restore (PITR) για γρήγορη ανάκτηση πρόσφατων λαθών, (β) daily `pg_dump` σε Google Drive για ανεξάρτητο, μακροπρόθεσμο αντίγραφο ασφαλείας εκτός Neon.

**(α) Neon PITR** — **επιβεβαιώθηκε: το project είναι σε Free tier (2026-08-18) → μόνο 6 ώρες point-in-time restore**, χωρίς δυνατότητα ρύθμισης σε μεγαλύτερο retention (χρειάζεται paid πλάνο για αυτό — Launch έως 7 μέρες, Scale έως 30 μέρες). 6 ώρες είναι πολύ στενό περιθώριο για πραγματικά δεδομένα μαθητών (αν ένα λάθος/διαγραφή ανακαλυφθεί την επόμενη μέρα, το PITR δεν θα βοηθήσει πια) — το daily backup παρακάτω είναι το πραγματικό δίχτυ ασφαλείας, όχι το Neon PITR. Άξιο σκέψης για το μέλλον: upgrade σε Launch plan όποτε το επιτρέπει ο προϋπολογισμός, αλλά όχι επείγον όσο τρέχει το daily backup.

**(β) Daily pg_dump → Google Drive**: `scripts/backup-db.sh` — τρέχει `pg_dump -Fc` πάνω στο `DATABASE_URL_SITE`, ανεβάζει με `rclone` σε Google Drive (φάκελος `frontistirio-backups`), κρατάει τοπικά αντίγραφα 7 ημερών (ρυθμίσιμο μέσω `RETENTION_DAYS`), προαιρετικό ping σε healthchecks.io (`BACKUP_HEALTHCHECK_URL`) ώστε να έρθει email αν το backup αποτύχει σιωπηλά — δεν χρειάζεται να θυμάσαι να ελέγχεις χειροκίνητα.

**Πλήρως δοκιμασμένο end-to-end στις 2026-08-18** (pg_dump → rclone → πραγματικό Google Drive, όλο το `scripts/backup-db.sh` έτρεξε reference και πέτυχε — υπάρχει ήδη ένα πρώτο πραγματικό backup στο Drive). Σημαντικά ευρήματα από το testing:
- Η Neon τρέχει PostgreSQL **18.4** — χρειάζεται `pg_dump`/`pg_restore` **v18** (όχι v17), αλλιώς "server version mismatch". Στο Hetzner (`apt install postgresql-client`) βεβαιώσου ότι παίρνεις την v18 σειρά (π.χ. PGDG apt repo αν το default Debian/Ubuntu repo έχει παλαιότερη έκδοση).
- Το rclone remote `gdrive-backup` έχει ήδη ρυθμιστεί και εξουσιοδοτηθεί (scope `drive.file` — βλέπει μόνο ό,τι δημιουργεί το ίδιο, όχι όλο το Drive) με **δικό μας** Google Cloud OAuth client_id (project `frontistirio-backup` στο Google Cloud Console), όχι το προεπιλεγμένο/κοινόχρηστο client_id του rclone — αυτό αγνοήθηκε επίτηδες γιατί το shared client_id **καταργείται μέσα στο 2026** και θα σταματούσε να δουλεύει σιωπηλά. Το client_secret ΔΕΝ γράφεται εδώ (μυστικό, το CLAUDE.md είναι committed στο git) — βρίσκεται στο Google Cloud Console του χρήστη, στο ίδιο project.
- Η ρύθμιση (`client_id`, `client_secret`, `refresh_token`) ζει προς το παρόν μόνο τοπικά στο dev μηχάνημα, στο `C:\Users\georg\AppData\Roaming\rclone\rclone.conf`. Όταν γίνει το deployment στο Hetzner, το πιο απλό είναι να αντιγραφεί αυτό το αρχείο (μέσω scp, όχι git) στο VPS ως `~/.config/rclone/rclone.conf` — έτσι δεν χρειάζεται να ξαναγίνει το OAuth consent. Αν προτιμηθεί νέο consent από την αρχή στο VPS, βλ. rclone headless auth flow (`rclone authorize "drive"`).

Υπόλοιπο setup στο Hetzner VPS (εφόσον δεν είναι ακόμα live — προς εκτέλεση όταν γίνει το deployment):
1. `sudo apt install postgresql-client-18 rclone` (βεβαιώσου ότι είναι η v18, βλ. παραπάνω)
2. Αντίγραψε το τοπικό `rclone.conf` στο VPS (βλ. παραπάνω) — ΟΧΙ μέσω git/commit, μυστικό αρχείο
3. Προαιρετικό: λογαριασμός στο [healthchecks.io](https://healthchecks.io) (δωρεάν), δημιουργία ενός check, βάλε το URL του στο `BACKUP_HEALTHCHECK_URL` στο `.env`
4. `chmod +x scripts/backup-db.sh`
5. Crontab: `30 3 * * * /path/to/frontistirio-app/scripts/backup-db.sh >> /var/log/frontistirio-backup.log 2>&1`
6. **Test restore** (ένα backup που δεν έχεις δοκιμάσει να το επαναφέρεις δεν είναι αξιόπιστο backup): `pg_restore --list backup.dump` για γρήγορο sanity check, ή σε ξεχωριστή/δοκιμαστική βάση: `pg_restore -d "<test-db-url>" backup.dump`

## Διδάσκοντες / StaffTeacher (προστέθηκε 2026-08-25)
Νέα καρτέλα admin `/admin/staff`: CRUD καθηγητών (μόνο στοιχεία επικοινωνίας — ΧΩΡΙΣ μισθοδοσία/ωρομίσθιο/ΑΦΜ, ρητός περιορισμός). Καμία δημόσια σελίδα/λογαριασμός γι' αυτούς.

**Το μάθημα ζει στο `TeacherAssignment`, ΟΧΙ στο `StaffTeacher`** (αναθεωρήθηκε αυθημερόν) — ένας καθηγητής μπορεί να διδάσκει διαφορετικό μάθημα σε διαφορετικό τμήμα (π.χ. Μαθηματικά Προσανατολισμού σε ένα τμήμα, Άλγεβρα σε άλλο). `@@unique([groupId, subject])` στο `TeacherAssignment` (όχι `[teacherId, groupId]`) — ένα (τμήμα, μάθημα) έχει έναν καθηγητή, αλλά ο ίδιος καθηγητής μπορεί να έχει 2 διαφορετικές αναθέσεις στο ίδιο τμήμα αν διδάσκει εκεί 2 μαθήματα. Στο `/admin/staff` UI: επιλέγεις πρώτα τμήματα, μετά dropdown μαθήματος ανά επιλεγμένο τμήμα (options βάσει `classYear` του τμήματος, `getAllSubjectsForClassYear()`).

- **Αφαιρέθηκε εντελώς το παλιό δημόσιο `model Teacher`** (bio/photo, `/teachers`, `/admin/teachers`, `/api/teachers*`, homepage preview) — ο πίνακας ήταν άδειος (0 εγγραφές), καμία απώλεια δεδομένων. Ο χρήστης αποφάσισε να μην υπάρχει καθόλου δημόσια προβολή/διαφήμιση καθηγητών στο site πλέον.
- `ClassEvent` (το υπάρχον σύστημα ωρολογίου, `/admin/calendar`) απέκτησε προαιρετικό `teacherId`. Στο `POST /api/class-events`, αν υπάρχει `TeacherAssignment` για το (Τμήμα, μάθημα) του νέου μαθήματος, ο καθηγητής μπαίνει **αυτόματα** — καμία χειροκίνητη επιλογή καθηγητή στο ωρολόγιο. Δεν φτιάχτηκε κανένα νέο παράλληλο σύστημα συνεδριών/κανόνων (το prompt σε αρχικό στάδιο πρότεινε `ClassScheduleRule`/`ClassSession` — απορρίφθηκε ρητά γιατί θα διπλασίαζε το υπάρχον `ClassEvent`, ήδη με recurring σειρές μέσω `recurrenceId`, έκτακτα, ακύρωση μεμονωμένης ημέρας μέσω διαγραφής).
- Μηνιαίες ώρες διδασκαλίας (`/admin/staff/[id]`) υπολογίζονται on-the-fly. **Το `ClassEvent` ΔΕΝ έχει `teacherId` column** (αφαιρέθηκε αυθημερόν, βλ. bug παρακάτω) — ο καθηγητής υπολογίζεται live στο query μέσω (groupName, subject) της κάθε ανάθεσης (`getEventsForAssignments()` στο `src/lib/teachingHours.ts`).
  - **Bug που το προκάλεσε (βρέθηκε 2026-08-25, real production data)**: αρχικά το `teacherId` γραφόταν πάνω στο `ClassEvent` τη στιγμή δημιουργίας του μαθήματος στο ημερολόγιο (`POST /api/class-events`, lookup στο `TeacherAssignment`). Αν το μάθημα στο ημερολόγιο καταχωρήθηκε ΠΡΙΝ την ανάθεση του καθηγητή (πολύ συνηθισμένη σειρά στην πράξη — π.χ. μάθημα Ιουνίου, ανάθεση καθηγητή τον Αύγουστο), το `teacherId` έμενε `null` για πάντα, καμία retroactive ενημέρωση. Λύθηκε αφαιρώντας τελείως το αποθηκευμένο πεδίο — υπολογίζεται πάντα live, οπότε δεν μπαγιατεύει ανεξάρτητα από τη σειρά καταχώρησης.
- **Το `EvaluationTeacher` που είχε φτιαχτεί αρχικά για την αξιολόγηση καταργήθηκε εντελώς** και αντικαταστάθηκε από το `StaffTeacher` — δεν έμεινε ξεχωριστό registry ανά τάξη. Βλ. παρακάτω.

## Αξιολόγηση εκπαιδευτικού έργου (προστέθηκε 2026-08-25)
Ανώνυμο ερωτηματολόγιο αξιολόγησης καθηγητών/φροντιστηρίου/portal από μαθητές. Πηγή: reference αρχεία σε `/αξιολόγηση` (evaluation-schema.prisma, evaluation-questions.json, admin-evaluation-dashboard.jsx — φτιαγμένα με Claude chat, όχι Claude Code). Το `evaluation-demo.jsx` (φόρμα μαθητή) που αναφερόταν ποτέ δεν επισυνάφθηκε· η φόρμα χτίστηκε από το flow που περιγράφει το JSON.

- **Naming collisions με το reference schema** — το evaluation-schema.prisma δεν μπορούσε να μπει αυτούσιο:
  - `enum Grade` → μετονομάστηκε σε `enum ClassYear` (το project έχει ήδη `model Grade` για βαθμούς διαγωνισμάτων· Prisma δεν επιτρέπει enum+model ίδιο όνομα).
  - `model Teacher` (name, subject, grade, active) → μετονομάστηκε σε `model EvaluationTeacher`, ξεχωριστό από το ήδη υπάρχον `model Teacher` (name, subject, bio, photoUrl, order — δημόσια σελίδα καθηγητών). Διαφορετική σημασιολογία: το `EvaluationTeacher` έχει μία εγγραφή ανά (καθηγητής, τάξη) που διδάσκει, όχι ανά άνθρωπο.
  - `enum ClassYear` επεκτάθηκε σε 9 τιμές (Γυμνάσιο+Λύκειο+ΕΠΑΛ, βλ. `src/lib/subjects.ts` CLASS_YEARS) αντί για τις 3 του reference (μόνο Λύκειο) — το φροντιστήριο έχει μαθητές και στις 9 τάξεις. Mapping string↔enum στο `src/lib/evaluationClassYear.ts`.
- **Seed**: ξεχωριστό `prisma/seed-evaluation.ts` (`npm run seed:evaluation`), ΟΧΙ μέσα στο `prisma/seed.ts` — το τελευταίο επαναφέρει τον κωδικό του admin σε *κάθε* εκτέλεση, οπότε δεν πρέπει να ξανατρέξει τυχαία. Πηγή ερωτήσεων: `prisma/seed-data/evaluation-questions.json` (μόνιμο αντίγραφο, όχι το scratch `/αξιολόγηση`). Idempotent — ελέγχει αν υπάρχει ήδη `QuestionSet` (category, version) πριν δημιουργήσει.
- **(Ενημέρωση ίδιας μέρας) Το `EvaluationTeacher` καταργήθηκε** — βλ. ενότητα "Διδάσκοντες / StaffTeacher" παραπάνω. Το βήμα "Αξιολόγηση διδασκόντων" στο `/dashboard/evaluation` υπολογίζει πλέον τους καθηγητές ΤΟΥ ΣΥΓΚΕΚΡΙΜΕΝΟΥ μαθητή (όχι όλους της τάξης) μέσω `getTeachersForStudent()` (`src/lib/evaluationTeachers.ts`): Τμήματα του μαθητή (`StudentGroup`) → `TeacherAssignment` αυτών των τμημάτων → καθηγητές, φιλτραρισμένο ως προς το `StudentGroup.subjects` JSON (ίδιος έλεγχος με το `studentsInGroup()` στο `api/class-events/route.ts`). Το `/api/evaluation/submit` επικυρώνει τις απαντήσεις έναντι της ίδιας λίστας.
- `/admin/evaluation`: τα per-teacher στατιστικά προκύπτουν απευθείας από τις πραγματικές `TeacherAnswer` εγγραφές (group by teacherId) — όχι από ξεχωριστό registry. Δεν υπάρχει πλέον κανένα teacher-CRUD μέσα στο `/admin/evaluation` (μεταφέρθηκε στο `/admin/staff`).
- `/dashboard/evaluation`: πολυβηματική ανώνυμη φόρμα (consent → ανά καθηγητή του μαθητή → αυτοαξιολόγηση → φροντιστήριο+portal μαζί). `/admin/evaluation`: φίλτρο τάξης, per-teacher aggregate με expandable ανάλυση ανά ερώτηση (recharts), CSV export.

## Τμήματα — καρτέλα "Πρόγραμμα" read-only (2026-08-25)
Η καρτέλα Πρόγραμμα μέσα σε ένα τμήμα (`/admin/groups`) είχε δικιά της φόρμα δημιουργίας/διαγραφής μαθήματος (call στο ίδιο `/api/class-events` με το Ημερολόγιο) — δύο σημεία διαχείρισης για το ίδιο πράγμα. Αφαιρέθηκε η φόρμα· η καρτέλα δείχνει πλέον μόνο read-only ό,τι υπάρχει ήδη στο ημερολόγιο, με link προς `/admin/calendar` για αλλαγές. Καταχώρηση/τροποποίηση προγράμματος γίνεται ΜΟΝΟ από το Ημερολόγιο πλέον.

## Dev tooling gotchas (Windows, εντοπίστηκαν 2026-08-25)
- `npx prisma migrate dev` αποτυγχάνει σε αυτό το μηχάνημα: "Prisma Migrate has detected that the environment is non-interactive" (ισχύει και για `--create-only`). Workflow που δουλεύει: χειροκίνητος φάκελος migration + `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script > .../migration.sql` (συγκρίνει live DB state, όχι shadow database) + `npx prisma migrate deploy`.
- Το `migrate diff` βγάζει επίσης diffs άσχετα με την αλλαγή σου αν η live DB έχει αποκλίνει από το schema.prisma (π.χ. έβγαλε `DROP TABLE "playing_with_neon"` επειδή υπάρχει ακόμα στη Neon αλλά όχι στο schema — βλ. σημείωση παρακάτω). Έλεγξε πάντα το παραγόμενο SQL πριν κάνεις deploy, μην το τρέχεις τυφλά.
- npm scripts στο `package.json` με single-quoted `--compiler-options '{"module":"CommonJS"}'` (π.χ. το υπάρχον `"seed"` script) σπάνε σε αυτό το Windows μηχάνημα — το `npm run <script>` περνάει πάντα από cmd.exe (ό,τι shell κι αν το κάλεσε), και το cmd δεν αφαιρεί τα single quotes, οπότε φτάνει literal `'{module:CommonJS}'` στο ts-node → JSON parse error. Δεν έχει διορθωθεί το υπάρχον `"seed"` (εκτός πεδίου), αλλά το νέο `"seed:evaluation"` γράφτηκε με escaped double-quotes ώστε να δουλεύει.
- `npx prisma generate` σκάει με `EPERM ... rename ... query_engine-windows.dll.node` αν τρέχει ήδη `npm run dev` στο ίδιο μηχάνημα (κλειδώνει το αρχείο). Σταμάτα τον dev server πρώτα.

## Δομή
- `/src/app` — Next.js App Router (public pages, /admin, /dashboard, /api)
- `/src/components` — admin, dashboard, home, layout, ui
- `/src/lib` — auth, prisma client, helper constants
- `/prisma` — schema, migrations, seed

## Ρόλοι χρηστών
- ADMIN — πλήρης πρόσβαση
- STUDENT — μόνο /dashboard: βαθμοί, απουσίες, οφειλόμενο υπόλοιπο, αρχεία, πρόγραμμα

(Ο ρόλος ΓΡΑΜΜΑΤΕΙΑ/SECRETARY καταργήθηκε στις 2026-08-18 — αποφασίστηκε να υπάρχουν μόνο δύο ρόλοι. Ό,τι έκανε πριν η γραμματεία καλύπτεται πλέον από τον ADMIN.)

## Design philosophy — "σεμνό ύφος"
- Χωρίς avatars, χωρίς initials circles, χωρίς emoji icons
- Χωρίς trophy banners ή βαθμούς σε δημόσιες σελίδες επιτυχόντων — μόνο όνομα + σχολή
- Απλό, μετρημένο, όχι flashy

## Κανόνες ασφάλειας
- Αποδείξεις/παραστατικά πληρωμών ΔΕΝ εμφανίζονται ποτέ online — μόνο outstanding balance
- Prisma parameterized queries παντού (καμία raw SQL χωρίς λόγο)
- Γενικός έλεγχος `npm run build` + access-control audit έγινε 2026-08-18 πριν την εισαγωγή πραγματικών δεδομένων: βρέθηκαν και διορθώθηκαν 2 προϋπάρχοντα bugs (`GET /api/files` και `GET /api/blog?admin=1` δεν έλεγχαν σωστά `role === ADMIN`, μόνο "logged in"/τίποτα). Δεν ήταν σχετικά με την αφαίρεση του ρόλου γραμματείας — προϋπήρχαν. Κάθε νέο API route κάτω από admin-only λειτουργία πρέπει να καλεί `checkAdmin()`/`checkStaff()`, ποτέ μόνο `if (!session)`.
- Ρόλοι/δικαιώματα ελέγχονται σε κάθε API route, όχι μόνο στο UI
- **Rate limiting στο login** (`src/lib/rateLimiter.ts`, ενσωματωμένο στο `authorize()` του `src/lib/auth.ts`): max 5 αποτυχημένες προσπάθειες ανά 15 λεπτά, ξεχωριστά ανά IP και ανά username (μπλοκάρει αν ξεπεραστεί το ένα από τα δύο). Απλό in-memory Map, χωρίς Redis — επαρκές γιατί η εφαρμογή τρέχει σαν ένα μόνιμο Node process σε ένα VPS, όχι πολλά instances/serverless. **Θα σταματήσει να δουλεύει σωστά αν στο μέλλον τρέξει σε πολλαπλά processes** (π.χ. PM2 cluster mode, ή scaling σε πολλά VPS) — τότε θα χρειαστεί shared store (Redis) γιατί κάθε process θα έχει το δικό του ξεχωριστό Map. Επίσης εξαρτάται από σωστό `X-Forwarded-For` header — αν η εφαρμογή μπει πίσω από reverse proxy (Nginx στο Hetzner), βεβαιώσου ότι το proxy υπερεγγράφει (δεν εμπιστεύεται τυφλά) αυτό το header από τον client.

## Git conventions
- Commit messages στα Ελληνικά
- ΧΩΡΙΣ Co-Authored-By γραμμές
- Μικρά, καθαρά commits ανά task

## Τρέχουσα κατάσταση (ενημέρωσε όποτε αλλάζει κάτι σημαντικό)
- [x] Βάση: Neon PostgreSQL, επιβεβαιωμένο και λειτουργικό (βλ. "Database connection" παραπάνω για gotchas)
- [ ] Deployment στο Hetzner: όχι ακόμα live
- [x] Seed κωδικός admin: αλλαγμένος από default τιμή
- [x] Ρόλος ΓΡΑΜΜΑΤΕΙΑ: καταργήθηκε 2026-08-18, μόνο ADMIN/STUDENT πλέον
- [x] Rate limiting στο login: ενεργό 2026-08-18 (βλ. "Κανόνες ασφάλειας")
- [x] Backup στρατηγική: pg_dump→Google Drive πλήρως δοκιμασμένο 2026-08-18 (δικό μας OAuth client_id, όχι το shared του rclone), υπάρχει ήδη ένα πρώτο πραγματικό backup στο Drive. Neon PITR επιβεβαιωμένο: Free tier = 6 ώρες μόνο.
- [ ] Backup: crontab στο Hetzner ΔΕΝ έχει μπει ακόμα (δεν είναι live) — εκκρεμεί όταν γίνει το deployment (βλ. "Backup στρατηγική" για ακριβή βήματα)
- [x] Ακεραιότητα δεδομένων μετά τη μετάβαση SQLite→Postgres: επαληθεύτηκε 2026-08-18, καμία απώλεια/ανεξήγητη εγγραφή (βλ. "Database connection")
- [x] `playing_with_neon` demo table: έγινε DROP 2026-08-25
- [x] Αξιολόγηση εκπαιδευτικού έργου: μοντέλα+migration+seed+`/dashboard/evaluation`+`/admin/evaluation` έτοιμα 2026-08-25, αναθεωρήθηκαν αυθημερόν ώστε οι καθηγητές να αντλούνται από το πραγματικό `StaffTeacher`/`TeacherAssignment` (βλ. παρακάτω), όχι από ξεχωριστό registry.
- [x] Διδάσκοντες (`StaffTeacher`): `/admin/staff` (CRUD + ανάθεση τμημάτων) έτοιμο 2026-08-25, αυτόματη σύνδεση με `ClassEvent` για μηνιαίες ώρες. Το παλιό δημόσιο `model Teacher`/`/teachers` αφαιρέθηκε εντελώς.
- [x] `npm run build` + `tsc --noEmit` καθαρά, ΚΑΙ δοκιμάστηκε σε πραγματικό browser από τον χρήστη 2026-08-25 (πρόσθεσε καθηγητή, ανάθεση μαθήματος/τμήματος) — βρέθηκε και διορθώθηκε bug στις μηνιαίες ώρες (βλ. "Διδάσκοντες / StaffTeacher"). Commit έγινε αφού επιβεβαιώθηκε ότι δουλεύει.