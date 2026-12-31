# Οδηγός λειτουργίας του site

Παντού παρακάτω: `ssh ΧΡΗΣΤΗΣ@IP` για να μπεις στον server, και ο κώδικας ζει στο `/var/www/frontistirio`.
Μυστικά (κωδικοί, `.env`) τα γράφεις **μόνο** εσύ στον server με `nano`, ποτέ σε chat ή στο git.

## 0. Πρώτη εγκατάσταση (μία φορά, αφού στηθεί ο server — Φάσεις 4-6)

```bash
sudo mkdir -p /var/www/frontistirio /var/lib/frontistirio/uploads /var/backups/frontistirio /var/log/frontistirio
sudo chown -R $USER:$USER /var/www/frontistirio /var/lib/frontistirio /var/backups/frontistirio /var/log/frontistirio
git clone https://github.com/GkolfosGeorge/tutoring-center-Website.git /var/www/frontistirio
cd /var/www/frontistirio
cp .env.example .env && chmod 600 .env && nano .env     # συμπλήρωσε τις τιμές
```

Στο `.env` του server: `UPLOAD_DIR=/var/lib/frontistirio/uploads`, `AUTH_URL=http://IP` (μετά το domain: `https://...`),
**νέο** `AUTH_SECRET` (`openssl rand -base64 32`), και τα `NEXT_PUBLIC_*` (ψήνονται στο build).

```bash
npm ci
npx prisma generate
npm run build
pm2 start ecosystem.config.js
pm2 save
pm2 startup          # τρέξε την εντολή που θα σου τυπώσει
pm2 install pm2-logrotate

sudo cp deploy/nginx.conf /etc/nginx/sites-available/frontistirio
sudo ln -s /etc/nginx/sites-available/frontistirio /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

Τα υπάρχοντα PDF από τον υπολογιστή σου (από PowerShell, στον φάκελο του project):

```powershell
scp -r private-uploads/* ΧΡΗΣΤΗΣ@IP:/var/lib/frontistirio/uploads/
```

### TeX για τα «Τεστ θεωρίας» (μία φορά)

Μικρή εγκατάσταση TeX Live από τα πακέτα της Ubuntu (όχι `texlive-full`):

```bash
sudo apt install --no-install-recommends texlive-xetex texlive-latex-recommended texlive-latex-extra \
  texlive-pictures texlive-science texlive-lang-greek fonts-texgyre lmodern
sudo apt install --no-install-recommends texlive-fonts-extra   # μόνο αν λείπουν τα New Computer Modern
kpsewhich NewCM10-Book.otf NewCMMath-Book.otf tcolorbox.sty needspace.sty lastpage.sty gloss-greek.ldf
```

Η τελευταία εντολή πρέπει να τυπώσει έξι διαδρομές. Το `texlive-fonts-extra` είναι πολύ μεγάλο: αν
θέλεις μόνο τις γραμματοσειρές, κατέβασε το πακέτο `newcomputermodern` από το CTAN και βάλε τα `.otf`
στο `/usr/local/share/texmf/fonts/opentype/public/newcomputermodern/`, μετά `sudo mktexlsr`.

Στο `.env`: `THEORY_TEST_DIR=/var/lib/frontistirio/theory-tests` (ιδιωτικός φάκελος· τα PDF σβήνονται
μόνα τους μετά από 30 ημέρες και ξαναφτιάχνονται όταν ζητηθούν, άρα δεν χρειάζονται backup).

## 1. Νέο deploy μετά από αλλαγή

Πρώτα `git push` από τον υπολογιστή σου. Μετά στον server:

```bash
cd /var/www/frontistirio
git pull
npm ci
npx prisma generate
npm run build
pm2 restart frontistirio
```

Κατά το build το site μπορεί να κολλήσει για λίγο — κάν' το σε ώρα χωρίς κίνηση.

**Αν η αλλαγή έχει νέο migration** (νέος φάκελος στο `prisma/migrations`): πρώτα πάρε backup
(`./scripts/backup-db.sh`), διάβασε το `migration.sql`, και μόνο τότε `npx prisma migrate deploy` (πριν το build).

## 2. Restart

```bash
pm2 restart frontistirio          # το site
sudo systemctl reload nginx       # ο Nginx, μετά από αλλαγή ρύθμισης (πρώτα: sudo nginx -t)
```

Μετά από αλλαγή στο `.env`: `npm run build` και `pm2 restart frontistirio`.

## 3. Logs

```bash
pm2 status
pm2 logs frontistirio --lines 100
sudo tail -n 50 /var/log/nginx/error.log
tail -n 50 /var/log/frontistirio/backup.log
```

## 4. Backup

Μία φορά: `sudo apt install postgresql-client-18 rclone` (ίσως χρειαστεί το apt repo του PostgreSQL),
και αντέγραψε το `rclone.conf` από τον υπολογιστή σου:

```powershell
scp $env:APPDATA\rclone\rclone.conf ΧΡΗΣΤΗΣ@IP:/home/ΧΡΗΣΤΗΣ/.config/rclone/rclone.conf
```

(πρώτα στον server: `mkdir -p ~/.config/rclone`, μετά `chmod 600` στο αρχείο)

Δοκιμή: `./scripts/backup-db.sh` και έλεγχος ότι εμφανίστηκε στο Drive (`frontistirio-backups`).
Καθημερινά 03:30 ώρα Ελλάδας (`crontab -e`):

```
30 3 * * * /var/www/frontistirio/scripts/backup-db.sh >> /var/log/frontistirio/backup.log 2>&1
```

## 5. Επαναφορά βάσης από backup

**Ποτέ απευθείας πάνω στη ζωντανή βάση.** Φτιάξε στο Neon panel μια **νέα άδεια** βάση και:

```bash
rclone lsf gdrive-backup:frontistirio-backups            # ποια αντίγραφα υπάρχουν
rclone copy gdrive-backup:frontistirio-backups/ΟΝΟΜΑ.dump /tmp/
pg_restore --list /tmp/ΟΝΟΜΑ.dump | head                  # διαβάζεται;
pg_restore --no-owner --no-privileges -d "NEA_VASI_URL" /tmp/ΟΝΟΜΑ.dump
```

Έλεγξε τα δεδομένα, και μόνο τότε άλλαξε το `DATABASE_URL_SITE` στο `.env` και κάνε restart. Σβήσε το `/tmp/ΟΝΟΜΑ.dump`.

Επαναφορά PDF:

```bash
rclone copy gdrive-backup:frontistirio-backups/uploads /var/lib/frontistirio/uploads
```

Κάνε δοκιμαστική επαναφορά τουλάχιστον μία φορά: backup που δεν δοκιμάστηκε δεν είναι backup.

## 6. Το site έπεσε

1. `pm2 status` — αν δεν είναι `online`: `pm2 logs frontistirio --lines 100`, μετά `pm2 restart frontistirio`.
2. `curl -I http://127.0.0.1:3000` — απαντά η εφαρμογή; Αν ναι, φταίει ο Nginx: `sudo nginx -t`, `sudo systemctl status nginx`.
3. Σφάλμα βάσης στα logs (`Can't reach database server`): έλεγξε το Neon panel (όρια free tier, project ενεργό).
4. `df -h` (γέμισε ο δίσκος;) και `free -h` (μνήμη).
5. Αν χάλασε με το τελευταίο deploy: `git log --oneline -5`, `git checkout ΠΡΟΗΓΟΥΜΕΝΟ_COMMIT`, build, restart.
6. Τελευταία λύση: snapshot από το panel του Papaki.

## 7. Προαιρετικά: να μην κοιμάται η Neon στις ώρες λειτουργίας

Η εφαρμογή ξαναδοκιμάζει ήδη αυτόματα. Αν η πρώτη φόρτωση ενοχλεί (`crontab -e`, 15:00-21:59):

```
*/4 15-21 * * * curl -s -o /dev/null http://127.0.0.1:3000/blog
```

Πρόσεξε το μηνιαίο όριο compute του free tier στο Neon panel.
