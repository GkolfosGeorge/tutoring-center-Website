-- Χρήστης βάσης για το GitHub Action της Τράπεζας Ερωτήσεων: γράφει ΜΟΝΟ στους πίνακες αναμονής.
-- Τρέχει μία φορά στο Neon SQL Editor, ΜΕΤΑ το migration 20261231120000_question_bank.
-- Βάλτε δικό σας ισχυρό κωδικό στη θέση του ΚΩΔΙΚΟΣ (μόνο γράμματα/ψηφία, 24+ χαρακτήρες, ώστε
-- να μη χρειάζεται κωδικοποίηση στο URL). Μην τον αποθηκεύσετε στο repo.
-- Ο χρήστης φτιάχνεται με SQL και όχι από το «Roles» του Neon Console, γιατί εκείνοι παίρνουν πλήρη δικαιώματα.
CREATE ROLE qb_ci WITH LOGIN PASSWORD 'ΚΩΔΙΚΟΣ';
GRANT USAGE ON SCHEMA public TO qb_ci;
GRANT SELECT, INSERT, DELETE ON
  "BankStagingQuestion", "BankStagingFigure", "BankStagingUnit", "BankStagingMeta"
TO qb_ci;
