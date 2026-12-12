# Online match test support

This folder holds match Object Mothers, focused Test APIs and the HTTP integration API. Clean
domain/application stories use `MatchTestAPI`, `AdmissionTestAPI` or `RacingReportsTestAPI`; these
helpers construct the real subject, provide in-memory collaborators and expose business outcomes.
`MatchHttpTestAPI` wires the HTTP and persistence boundary for integration tests. Helpers prepare
scenarios and report observations; they must not reproduce the rule under test or calculate its
expected result.

Read the linked test story before inspecting its helper. Support is not itself a test catalogue.
