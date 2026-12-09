# GLOBAL-SEARCH-UI-001

## Confirmed causes

On current master `b02b94db`, the Quasar handler receives ArrowDown, keeps input
focus and advances exactly one `sel` class. The selected link nevertheless has a
transparent computed background. Its CSS styles only mouse hover. This reproduces
the reported visual failure independently of a keyboard or network problem.

The equivalent Bootstrap selector already supports `sel`. Its first ArrowUp,
however, moves from index -1 to the second-last result rather than the last.
For twelve results, this was observed as index 10 instead of 11.

## Change

- Reuse Quasar's existing hover colors for its selected result.
- Make Bootstrap's initial ArrowUp select the final result, matching Quasar.
- Scroll Bootstrap's active result into view, matching Quasar's existing behavior.
- Bump the shared stylesheet URL on both loading paths to avoid a stale cache.

No new search implementation, dependency, data write or permission/routing change.
Both surfaces continue to wrap from the first result to the last and vice versa.

## Localhost verification, 2026-12-09

The actual updated build was loaded in an isolated disposable H2 runtime after a
restart cleared the compiled screen cache; stylesheet version 319 was confirmed.
Twenty-one repeated keyboard cycles passed across these native routes:

| Surface | Dashboard | Sales Invoices |
| --- | ---: | ---: |
| `/apps` | 5 | 6 |
| `/qapps` | 5 | 5 |

Each cycle checks Ctrl+K from another header control, input focus, one-step Down
and Up movement, first/last wrapping, visible selected background without relying
on pointer hover, scrolling, query selection reset, Escape and empty results.
Separate Enter and mouse checks reached their selected invoice destinations.
The selected Quasar row now has background `rgb(234, 242, 255)`, with exactly one
`sel` result, focused input and the result inside the scroll viewport. The narrow
local browser preview was also visually inspected and left open for user review.

Local browser tooling occasionally reported a focus-emulation timeout during
full-page navigation; destination URL and rendered page were inspected afterward.
Those interrupted attempts are excluded from the 21 successful keyboard cycles.

## Repeatable regression

`docs/infra/ci/global-search-keyboard.mjs` is called by the existing
`dashboard-account-regression.mjs` staging check. It runs twenty complete cycles
per surface, alternating Dashboard and Sales Invoices, including navigation to a
different result with Enter. It checks computed selection visibility, not only a
CSS class, with the pointer away from the suggestions. Mouse navigation is also
checked against a different URL so a duplicate SPA route cannot cause a false
navigation timeout.

Node syntax, XML parsing, diff whitespace and all four static guards pass locally.
The Puppeteer staging harness is run in GitHub's disposable stack; local browser
checks use the supported computer-use interface. No test entities were created,
no bills changed and no pending bill/browser data was cleared.

## Staging harness correction

The first staging run passed the new global search regression, rendering and
billing-math checks, then stopped after 3,052 POS checks at product removal. Its
test still expected a directly visible Delete Product button and `window.confirm`,
while the current product editor uses More actions followed by `#pe-delete-dialog`
and sends the request only after its confirmation button. The stale test never
completed that workflow, then timed out waiting for a response. The test now opens
More actions, checks the same history-preservation message in the visible dialog
and clicks its confirmation before awaiting the response.
The existing stock, issued-history, CSRF and tenant-isolation assertions remain.
No product-removal production logic was changed.
The actual dialog and its message were inspected on localhost and cancelled;
the existing product retained its 97 units. No product was removed locally.
The same test's barcode section also used an obsolete exact `Item Code` label;
the current editor uses `Item code`. Local inspection confirmed zero matches for
the old label and one for the named editor field. The test now uses that scoped
field without changing its barcode ownership or history assertions.
The subsequent run passed the confirmation flow and reached 3,117 checks, then
waited for an obsolete shortened success message. This scenario deliberately
keeps an unsaved name edit, so the current editor reports `Item code ... saved.
Other changes are unsaved.` The exact text expectation now includes that warning;
database assertions still require the draft name to remain unpersisted.
The next run passed 4,440 checks and all 100 responsive layouts, then found the
same obsolete label in the product mode form helper. That helper now targets the
current editor fields, opens the Sales mode pricing accordion before editing,
and uses the header submit button associated with `productEditorForm` instead of
the removed save bar. Create Product selectors and all price, inheritance,
duplicate-code, barcode and persistence assertions are retained.
Local browser inspection confirmed one matching code field, barcode field,
pricing summary and current header Save button, and zero old save-bar matches.
Pricing inputs changed from hidden to visible after opening their accordion;
no price or product data was edited in this verification.

The following run passed all 40 search cycles and the main POS suite (4,601
checks, 56 pages and 100 layouts). The separate offline-sync resilience check
then received a PostgreSQL deadlock (`40P01`) for the second sale. The endpoint
correctly acknowledged only the committed sale; the test incorrectly required
both acknowledgements on the first attempt. It now reuses the existing
`sync-acknowledgements.cjs` helper, like the receipt-completion regression:
retry only unacknowledged IDs, at most twice, and reject validation/auth errors,
unexpected IDs and unexplained missing acknowledgements. The test additionally
requires exactly two completed bills and two payments before replay, retaining
the existing no-duplicate replay assertions. No billing service, queue or
database lock was changed; repeated deadlocks still fail the bounded check.
