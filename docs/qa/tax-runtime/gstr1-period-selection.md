# TAX-G1-001: current-state verification

On master `13540c6e`, the report's second-period persistence failure did not reproduce: service calls and actual Generate-button runs on both `/apps` and `/qapps` saved January and December 2026 with separate filing IDs, correct financial years and matching JSON `fp` values. Existing generation already uses transactional writes and a normal form redirect. This PR does not claim to introduce that persistence fix.

One remaining defect reproduced: generating/opening the January filing resets Return Period/FY to the current December while January details remain selected. The screen now derives the controls from the selected saved filing, preserves the attempted period on validation errors and confirms successful draft generation. Layout, transactional generation and charged-tax reconciliation remain unchanged.

The Tax browser suite now generates both periods independently on both shells, checks each selected period/FY, opens each saved filing and verifies its downloaded snapshot is unchanged by generating the other period. Independent SQL requires two distinct saved IDs and still rejects unexpected periods. Existing issued-only/foreign-access tests remain intact.

Local preview uses only a disposable Tax tenant. Keep this PR separate from TAX-G1-007/008, in draft until the user requests opening. The local preview is retained for that review, then should be discarded; hosted CI removes its whole isolated runtime. No GSTN submission, production deployment or issued-document edits are performed.
