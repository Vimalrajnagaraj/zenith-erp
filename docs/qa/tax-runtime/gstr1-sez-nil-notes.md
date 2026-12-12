# TAX-G1-012 / TAX-G1-013

GSTR-1 generation previously stopped for every unregistered credit/debit note. Invoice lines also lacked a persisted distinction between Nil Rated, Exempt and Non-GST supplies. The current invoice workspace already exposes SEZ and payment flags; its unsaved preview incorrectly treated same-state SEZ supplies as domestic CGST/SGST and discarded the statutory rate on saving without payment.

The fix persists an explicit line classification, separates Table 8 amounts from taxable reporting, and stores CDNUR snapshots for B2CL/export notes. Small consumer notes are netted in B2CS. New credit/debit notes inherit their original invoice's GST identity, place and payment flags. Original invoice date/value determines the B2CL threshold; a small credit against a large invoice must not become B2CS. An ambiguous unlinked note still fails validation rather than disappearing from the return. Existing issued documents are not reclassified or changed.

SEZ with payment uses IGST; without payment retains its GST rate with zero charged tax. These remain B2B `SEZWP`/`SEZWOP`, rather than an invented standalone JSON section. Reverse-charge, foreign-organization access and issued-document guards remain enforced. Zero charged GST alone is not sufficient evidence of Nil Rated/Exempt/Non-GST status.

## Verification

- `verify-gstr1-sez-nil-notes.groovy`: 35 assertions against real services and saved entities, including four Table 8 recipient/jurisdiction combinations, mixed classifications, SEZ payment variants, CDNUR B2CL/export notes, historical threshold, signed B2CS, native credit/debit note writers, original GST identity/payment snapshots, CDNR SEZ types, draft replacement, invalid inputs, unknown-note/payment-mismatch/unissued-original blockers, issued immutability and foreign access. Fixtures are rolled back.
- The guarded disposable Tax acceptance harness runs this check alongside the existing 22 identity/threshold assertions and 72 service cases. CI installs the new helper only in its disposable runtime.
- Local isolation uses the existing synthetic Tax QA fixture. The earlier retained April preview occupied the original regression's period; the local-only copy runs that regression in April 2025 instead, preserving both the scenarios and the old preview. CI uses its original clean April 2026 fixture.
- The report's contact symptom was retested: `/qapps` already retained the dialog and fields after rejection; `/apps` retained values but closed the dialog. The error redirect now reopens the matching person/company dialog using the existing framework dialog recovery parameter. Form values remain in the existing server-side recovery mechanism, not query parameters.
- The prior return-period fix from #491 remains in place. UI verification and preview links are recorded in the PR.

The new invoice item field and GSTR-1 child entities are additive. Existing unclassified issued lines are not guessed from current product masters; historical categorization needs verified source information. JSON is checked against saved statutory categories and documented shapes; no production GSTN filing/upload is performed.

## Reporting references

- [GST portal GSTR-1 user guide](https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm): B2B SEZ payment options, Table 8 categories and registered/unregistered interstate/intrastate rows, CDNUR B2CL/EXPWP/EXPWOP types.
- [Government-published GSTR-1 form](https://www.greentribunal.gov.in/sites/default/files/news_updates/Objection%20by%20R-%2022%20in%20OA%20No.%20622%20of%202024%20%28Varun%20Gulati%20Vs.%20State%20of%20Haryana%20%26%20Ors%29.pdf): Table 7 is net of debit/credit notes for unregistered supplies outside Table 5.
- [GST return JSON field reference](https://docs.koomerce.app/developer-docs/building/gst-returns): secondary cross-check of CDNUR and `nil.inv` field names; not a GSTN certification claim.

Only disposable localhost fixtures are used. The six newly captured preview invoice IDs and May filing are retained in the isolated runtime at the user's request so the module can be inspected; regression fixtures are rolled back. No production documents, pending bills, browser storage or deployment are touched.
