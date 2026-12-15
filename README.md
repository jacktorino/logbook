# logbook

Department document logbook system (Laravel + Inertia React) for receiving, verifying, encoding, and returning submitted student forms.

## Workflow

1. **Submit (guest)** — students/departments submit the *details* of the document at `/submit` (no file upload). Each subject (Completion or Correction, with term and grade / from→to) becomes its own logbook record with status `Pending`.
2. **Verify & accept (receiver / encoder / admin)** — staff check the submitted details against the physical document, then accept it. The record becomes `Accepted` with the receiver and date/time recorded. If anything is incorrect or missing, the document is flagged for return instead.
3. **Encode (encoder / admin)** — after verifying the details again, the encoder marks the document `Encoded` with the encoder and date/time recorded. Printable encoded analytics are available per encoder/date range.
4. **Return** — documents flagged for return are tracked on the Returned Documents page (who submitted/received/returned them, and where).

Roles are `admin`, `receiver`, and `encoder` (username-based login).

## Development

```bash
composer install
npm install
php artisan migrate --seed
npm run build   # or npm run dev
```

Seeded accounts (password `12345`): `admin`, `receiver`, `encoder`.

## Tests

```bash
php artisan test
npm run types:check
```
