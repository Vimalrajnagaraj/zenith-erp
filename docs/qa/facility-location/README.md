# Facility location validation

The warehouse create/edit forms now validate optional GSTIN and Indian PIN fields before submission. A pre-service guard on generated Facility create/update/store services also rejects bypassed browser validation. It reuses `zenith.india.GstServices.validate#Gstin` for format, configured state and checksum checks. GSTIN is normalized to uppercase; surrounding whitespace is removed. The GSTIN state must match the facility's GST State Code.

An explicitly international facility keeps its own postal format. Unrelated partial updates do not clear or revalidate omitted location fields. Clearing optional values remains supported.

The supplied signup layout report describes the defect fixed in PR #308, already in master. This change preserves that fix and rechecks uniform field widths, helper text placement, subdomain feedback, and light/dark rendering at desktop/mobile sizes. It never provisions an account.

## Run

Install Playwright outside the repository or expose an existing installation through `NODE_PATH`. Set `FACILITY_QA_USER`, `FACILITY_QA_PASSWORD`, `FACILITY_QA_ORG`, optionally `BROWSER_CHANNEL`, and `FACILITY_QA_OUT`, then run:

```text
node docs/qa/facility-location/verify.cjs
```

The script accepts loopback URLs only. It creates one empty warehouse in the disposable QA organization and captures its ID in `fixture.json` under the output directory. A rerun reuses that exact fixture.

Checks cover invalid create/edit requests, checksum/state mismatch, optional blanks, normalization, valid UI saves, paste handling, field feedback and limits, international postal formats, partial updates, and both rendering surfaces. The GSTIN vector is reused from the existing tax QA fixture; the PIN is the value supplied in the report. No stock, accounting or issued-document operation is performed.

After the checks, verify the captured row's owner/name and blank optional fields directly in the disposable database, confirm that rejected creates produced no extra rows, then purge that exact empty facility ID. Remove `fixture.json` after confirming cleanup. Never run cleanup against a live/customer facility or delete by a broad name predicate.

## Scope

The backend guard runs before CRUD writes, including callers outside these screens. Existing tenant access checks remain in place. The frontend's small attribute observer is scoped to these two forms because the framework's `m-text-line` wrapper can drop native length/accessibility attributes on Vue updates; remove this repair when the wrapper forwards them correctly.

Reference material: [GST registration number structure](https://dor.gov.in/files/inline-documents/Registration_29102015.pdf) and [Department of Posts PIN structure](https://www.pib.gov.in/newsite/PrintRelease.aspx?lang=2&reg=3&relid=99700). These are format checks; they do not perform an external taxpayer-registration lookup.
