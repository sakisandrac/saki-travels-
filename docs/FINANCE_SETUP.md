# Finance foundation

Create a separate Cloudflare D1 database named `planner-finances-db`. Do not apply finance migrations to the travel database. The finance migration directory is `finance-migrations`.

The schema separates recurring templates from monthly occurrences. Amounts use integer cents; NULL means unknown, not zero. Payment sent and bank clearance are independent. Occurrence keys support idempotent generation. Person labels are not access permissions.

No finance endpoints or data import are enabled yet. Before enabling them, bind the new database as FINANCE_DB, enforce verified owner identity and server-side PIN sessions on every finance endpoint, and exclude financial responses from offline caching. Never commit real financial records or secrets.
