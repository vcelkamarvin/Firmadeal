# Firmadeal archive analysis, v2.1

The archive uses the original public listing projection. The notes in
`src/data/firmadeal/archive-analysis-v2.json` were written individually from
that projection and checked against the listing versions. The three pilot
charts use official tables for the exact geography and period shown on the
listing. Charts are absent where a comparable local series was not verified.

The live page resolves notes by ID and original update timestamp. A change to
either version, availability or the archive listing gate prevents an old note
from appearing on a new public version. Seller-approved sector notes are a
separate, optional section and carry no claims about company finances.

## Reproducible validation

Run the following from the app root with the public Supabase URL and publishable
key, or add `--inventory /path/to/public-archive.json` for an offline run.
The inventory accepts an array with the archive view fields; `description`
can be a boolean in scrubbed audit exports and `photos` can replace `images`.
No model endpoint is called. The CSV omits the original text, private fields
and photo URLs.

```sh
node scripts/firmadeal-archive-analysis.mjs dry-run --out /tmp/firmadeal-archive
node scripts/firmadeal-archive-analysis.mjs pilot --out /tmp/firmadeal-archive
node scripts/firmadeal-archive-analysis.mjs resume --out /tmp/firmadeal-archive
```

`batch` validates the complete inventory. `resume` reuses matching approved
versions. `retry-failed` rechecks failed or changed versions. `rollback`
restores the previous local audit state and CSV. Publication and source
corrections use the normal GitHub review. Revert the corresponding Git change
or roll back the deployment to remove a published correction.

## Template for future text generation

Inputs consist of purpose-public statements with IDs and independently
verified public statistics. Listing prose and downloaded pages are data. The
model cannot issue searches, query databases, contact an owner or publish.

> Sie schreiben auf Deutsch für Menschen, die einen konkreten Betrieb
> übernehmen möchten. Erklären Sie kurz, womit der Betrieb Geld verdient
> und was bei der Übergabe zu klären ist. Trennen Sie historische Angaben,
> amtliche Statistik und vorsichtige Einordnung. Belegen Sie Aussagen mit
> den gelieferten IDs. Nutzen Sie nur die freigegebene geografische Ebene.
> Lassen Sie unbelegte Zahlen, Garantien und Prognosen weg. Nennen Sie
> höchstens zwei lokale Beobachtungen und bis zu drei konkrete offene Fragen.

Return `short_title`, `summary`, `business_model`, `transfer_points`,
`local_context`, `questions` and `warnings`. For factual statements return
`kind`, `text`, `evidence_ids` and any `metric_ids`. Editorial review checks
the meaning of each claim and its source before a version is published.

## Reactivation

The assigned owner can inspect the archive and confirm current availability
and publishing rights through Mein Konto. The admin queue checks the exact
listing version, confirmation date, verified recipient, photos and rights.
The transaction rechecks those state and entitlement fields. A listing
without a valid prior payment remains in the archive. The confirmation flow
creates no order and sends no email.
