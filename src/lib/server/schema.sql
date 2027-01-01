PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS organizations(id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 institution_type TEXT NOT NULL CHECK(institution_type IN ('church','temple','vihar','custom')), draft_config TEXT NOT NULL, published_config TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS config_history(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, config TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS memberships(org_id INTEGER REFERENCES organizations, user_id INTEGER REFERENCES users,
 role TEXT NOT NULL CHECK(role IN ('owner','admin','treasurer','staff','member')), PRIMARY KEY(org_id,user_id));
CREATE TABLE IF NOT EXISTS households(id INTEGER, org_id INTEGER NOT NULL REFERENCES organizations, name TEXT NOT NULL, PRIMARY KEY(org_id,id));
CREATE TABLE IF NOT EXISTS members(id INTEGER, org_id INTEGER NOT NULL REFERENCES organizations, household_id INTEGER, name TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active', tags TEXT NOT NULL DEFAULT '[]', visibility TEXT NOT NULL DEFAULT 'staff_only' CHECK(visibility IN ('public_in_org','staff_only','hidden')),
 PRIMARY KEY(org_id,id), FOREIGN KEY(org_id,household_id) REFERENCES households(org_id,id));
CREATE TABLE IF NOT EXISTS update_requests(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, member_id INTEGER NOT NULL, changes TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending', FOREIGN KEY(org_id,member_id) REFERENCES members(org_id,id));
CREATE TABLE IF NOT EXISTS events(id INTEGER, org_id INTEGER NOT NULL REFERENCES organizations, title TEXT NOT NULL, starts_at TEXT NOT NULL, rrule TEXT, capacity INTEGER, PRIMARY KEY(org_id,id));
CREATE TABLE IF NOT EXISTS event_exceptions(org_id INTEGER, event_id INTEGER, date TEXT, PRIMARY KEY(org_id,event_id,date), FOREIGN KEY(org_id,event_id) REFERENCES events(org_id,id));
CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, event_id INTEGER NOT NULL, member_id INTEGER NOT NULL, date TEXT NOT NULL, qr_token TEXT NOT NULL UNIQUE,
 FOREIGN KEY(org_id,event_id) REFERENCES events(org_id,id), FOREIGN KEY(org_id,member_id) REFERENCES members(org_id,id));
CREATE TABLE IF NOT EXISTS assignments(org_id INTEGER, event_id INTEGER, member_id INTEGER, duty TEXT NOT NULL, PRIMARY KEY(org_id,event_id,member_id),
 FOREIGN KEY(org_id,event_id) REFERENCES events(org_id,id), FOREIGN KEY(org_id,member_id) REFERENCES members(org_id,id));
CREATE TABLE IF NOT EXISTS donations(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, receipt_no INTEGER NOT NULL, fund TEXT NOT NULL,
 donor TEXT NOT NULL, amount_minor INTEGER NOT NULL CHECK(amount_minor>0), UNIQUE(org_id,receipt_no));
CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, user_id INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS settings(org_id INTEGER PRIMARY KEY REFERENCES organizations, video TEXT, pay_url TEXT, webhook_secret TEXT);
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, title TEXT NOT NULL, amount_minor INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payment_events(org_id INTEGER, payment_id TEXT, PRIMARY KEY(org_id,payment_id));
CREATE TABLE IF NOT EXISTS resets(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS message_log(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, channel TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS verifications(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS verified(user_id INTEGER PRIMARY KEY);
CREATE TABLE IF NOT EXISTS stripe(org_id INTEGER PRIMARY KEY, url TEXT NOT NULL, secret TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS refunds(org_id INTEGER, receipt_no INTEGER, reason TEXT NOT NULL, PRIMARY KEY(org_id,receipt_no));
CREATE TABLE IF NOT EXISTS gateway_payments(org_id INTEGER, receipt_no INTEGER, provider TEXT NOT NULL, ref TEXT NOT NULL, PRIMARY KEY(org_id,receipt_no));
CREATE TABLE IF NOT EXISTS gateway_keys(org_id INTEGER, provider TEXT, key_id TEXT NOT NULL, secret TEXT NOT NULL, PRIMARY KEY(org_id,provider));
CREATE TABLE IF NOT EXISTS receipt_notes(org_id INTEGER PRIMARY KEY, note TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS refund_amounts(org_id INTEGER, receipt_no INTEGER, amount_minor INTEGER NOT NULL, PRIMARY KEY(org_id,receipt_no));
CREATE TABLE IF NOT EXISTS certificates(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, donor TEXT NOT NULL, email TEXT NOT NULL, year TEXT NOT NULL, pdf TEXT NOT NULL, sent_at TEXT);
CREATE TABLE IF NOT EXISTS donor_tax(org_id INTEGER, receipt_no INTEGER, pan TEXT NOT NULL, address TEXT NOT NULL, PRIMARY KEY(org_id,receipt_no));
CREATE TABLE IF NOT EXISTS requests(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, user_id INTEGER NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS hall_bookings(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, user_id INTEGER NOT NULL, hall TEXT NOT NULL, purpose TEXT NOT NULL, starts TEXT NOT NULL, ends TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS inventory(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, item TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity>=0), location TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS campaigns(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, fund TEXT NOT NULL, goal_minor INTEGER NOT NULL, UNIQUE(org_id,fund));
CREATE TABLE IF NOT EXISTS live(org_id INTEGER PRIMARY KEY REFERENCES organizations, source TEXT NOT NULL, title TEXT NOT NULL, starts TEXT NOT NULL, chat INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS videos(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organizations, video TEXT NOT NULL, title TEXT NOT NULL, UNIQUE(org_id,video));
CREATE TABLE IF NOT EXISTS terms_accepted(user_id INTEGER PRIMARY KEY, version TEXT NOT NULL, at TEXT DEFAULT CURRENT_TIMESTAMP);
