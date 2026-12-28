const Database = require('better-sqlite3');
const db = new Database('eventease.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'user',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,venue TEXT NOT NULL,event_date TEXT NOT NULL,capacity INTEGER NOT NULL,price REAL NOT NULL DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS registrations(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,event_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,event_id),FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(event_id) REFERENCES events(id));
CREATE INDEX IF NOT EXISTS idx_registrations_event_id ON registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_user_id ON registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_events_event_date ON events(event_date);
CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,actor_user_id INTEGER NOT NULL,action TEXT NOT NULL,entity_type TEXT NOT NULL,entity_id INTEGER NOT NULL,metadata_json TEXT NOT NULL DEFAULT '{}',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(actor_user_id) REFERENCES users(id));
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type,entity_id);
`);
const count = db.prepare('SELECT COUNT(*) AS count FROM events').get().count;
if (!count) {
 const insert = db.prepare('INSERT INTO events(title,category,description,venue,event_date,capacity,price) VALUES(?,?,?,?,?,?,?)');
 [['Tech Summit 2027','Technology','A full day of talks, demos and networking for developers.','Convention Centre, Hyderabad','2027-02-18',250,299],['Design Meetup','Design','A creative meetup for UI/UX designers and product thinkers.','The WorkHub, Bengaluru','2027-03-06',100,149],['Campus Music Night','Music','An evening of live performances by emerging campus artists.','University Open Grounds, Guntur','2027-03-20',500,99],['Startup Connect','Business','Meet founders, learn from their journeys and build connections.','Innovation Hub, Vijayawada','2027-04-02',180,199]].forEach(event=>insert.run(...event));
}
module.exports = db;
