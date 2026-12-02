# SKU validation review checks

The strict Inventory editor format remains enforced on its create/update transitions, before any barcode sync. Shared Product CRUD retains normalization, length/control-character checks and organization-scoped case-insensitive uniqueness, while allowing printable codes used by POS, barcodes and CSV imports. The internal SECA validator does not require a separate interactive login or Inventory permission; its callers retain their existing write and organization access checks. No role grants were changed.

`verify.groovy` exercises actual services: a pre-authorized no-user writer, existing QA cashier POS create/update, the CSV row upsert, an authorized primary Code128 assignment, unchanged imported-code edits, editor format rejection, shared length/control rejection and organization-scoped duplicates. It also verifies that the cashier's existing direct barcode-management restriction remains enforced. Captured products and barcodes are deleted by exact ID and zero residue is asserted.

Stop localhost, set `REVIEW_QA_RUNTIME` to the existing local Moqui root, `REVIEW_QA_USER`, `REVIEW_QA_CASHIER` and `REVIEW_QA_PASSWORD` to existing disposable QA identities, then run Java 21 from the runtime's `runtime` directory:

```powershell
$rt = $env:REVIEW_QA_RUNTIME
java '-Dh2.bindAddress=127.0.0.1' -cp "$rt/WEB-INF/classes;$rt/WEB-INF/lib/*;$rt/execlib/*" /absolute/path/to/RunReviewChecks.java /absolute/path/to/verify.groovy
```

Local verification: 22 service assertions passed. The actual native and Quasar CSV screens imported/updated one spaced code without skipped rows; an Inventory edit preserved that imported code. Both editors blocked a newly entered trailing-comma code. The temporary UI product and barcode were checked directly in the local database and purged by captured ID; zero review products remained. No stock or issued document was created.

Stock Levels keeps exact SKU matching by default, case-insensitive names and an explicit Contains operator. The new hint explains this choice. A repository scan of StockLevels links in XML/FTL/JS found navigation links without partial-SKU query parameters, so no existing deep-link required conversion. The existing optional PostgreSQL stock fixture suite was not rerun against the H2 service runtime.
