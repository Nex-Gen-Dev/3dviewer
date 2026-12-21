# Visit statistics

- `../track.js` sends anonymous visit data. `../admin.html` is the owner portal.
- `proxy.mjs` is the Neon Function `stats` (project `gendev-studio-stats`); `database.sql` holds all the rules.

Set or change the portal password in the Neon console, SQL Editor, of that project (12 characters or more):

    select set_admin_password('your long password here');
