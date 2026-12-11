# Architecture

React Router maps screens to feature components. TanStack Query manages remote reads and invalidation; local React state owns forms and unrevealed moves. The typed API client uses the OpenAPI snapshot as its contract. The backend alone decides round results and match winners.

POST operations retain a UUID and exact payload in session storage before sending. An uncertain response can be retried after reload or navigation in the same tab. A definitive client error clears the operation. Round retries invalidate match, round, history and statistics queries to reconcile replayed responses. This is not a cross-tab or cross-device guarantee. Closing a tab can lose recovery state. Storage failure prevents sending rather than silently dropping recovery information. Local PvP assumes fair play; browser storage is not a security boundary.

Global styles provide shared tokens and controls; insights and arena-specific styles use CSS Modules. The application intentionally avoids a duplicate game engine, global client-state library or charting dependency.
