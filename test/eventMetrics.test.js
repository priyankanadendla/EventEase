'use strict';

const test = require('node:test');

const assert = require('node:assert/strict');

const Database = require('better-sqlite3');

const {
 createEventOperations
}
 = require('../src/services/eventOperations');

const {
 createEventSessions
}
 = require('../src/services/eventSessions');

const {
 createEventMetrics,
   dateValue
}
 = require('../src/services/eventMetrics');

function fixture() {

  const db = new Database(':memory:');

  db.pragma('foreign_keys=ON');

  db.exec(
    "CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL DEFAULT 'x');" +
    "CREATE TABLE events(id INTEGER PRIMARY KEY,title TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,venue TEXT NOT NULL,event_date TEXT NOT NULL,capacity INTEGER NOT NULL,price REAL NOT NULL DEFAULT 0);" +
    "CREATE TABLE registrations(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL,event_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,event_id),FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(event_id) REFERENCES events(id));"
  );

  db.prepare('INSERT INTO users(id,name,email) VALUES(1,?,?)').run('One',
  'one@test.dev');

  db.prepare('INSERT INTO users(id,name,email) VALUES(2,?,?)').run('Two',
  'two@test.dev');

  db.prepare("INSERT INTO events(id,title,category,description,venue,event_date,capacity,price) VALUES(1,'Tech Day','Technology','Talks','Hall A','2027-06-01',10,50)").run();

  db.prepare("INSERT INTO events(id,title,category,description,venue,event_date,capacity,price) VALUES(2,'Design Day','Design','Workshop','Hall B','2027-06-02',20,25)").run();

  db.prepare('INSERT INTO registrations(id,user_id,event_id) VALUES(1,1,1)').run();

  db.prepare('INSERT INTO registrations(id,user_id,event_id) VALUES(2,2,1)').run();

  const operations = createEventOperations(db,
   {
 now: () => '2027-05-01T10:00:00.000Z'
  }
);

  const sessions = createEventSessions(db);

  const metrics = createEventMetrics(db,
   {
 now: () => '2027-05-01T10:00:00.000Z'
  }
);

  return {
 db,
     operations,
     sessions,
     metrics
  }
;

}

const isStatus = expected => error => error.status === expected;

test('dateValue accepts valid dates and normalizes empty filters',
 () => {

  assert.equal(dateValue('2027-06-01',
  'from'),
  '2027-06-01');

  assert.equal(dateValue('',
   'to'),
  null);

  assert.equal(dateValue(null,
   'to'),
  null);

}
);

test('dateValue rejects malformed and impossible dates',
 () => {

  assert.throws(() => dateValue('01-06-2027',
  'from'),
  isStatus(400));

  assert.throws(() => dateValue('2027-02-30',
  'from'),
  isStatus(400));

}
);

test('overview reports empty event portfolio safely',
 () => {

  const f = fixture();

  f.db.prepare('DELETE FROM registrations').run();

  f.db.prepare('DELETE FROM events').run();

  const result = f.metrics.overview();

  assert.equal(result.totals.events,
  0);

  assert.equal(result.totals.registrations,
  0);

  assert.equal(result.totals.attendanceRate,
  0);

  assert.equal(result.totals.grossValue,
  0);

  f.db.close();

}
);

test('overview aggregates event, registration, check-in and gross values',
 () => {

  const f = fixture();

  f.operations.checkIn(1,
  1);

  const result = f.metrics.overview();

  assert.equal(result.totals.events,
  2);

  assert.equal(result.totals.registrations,
  2);

  assert.equal(result.totals.checkins,
  1);

  assert.equal(result.totals.notCheckedIn,
  1);

  assert.equal(result.totals.attendanceRate,
  50);

  assert.equal(result.totals.grossValue,
  100);

  f.db.close();

}
);

test('overview reports upcoming events using the injected clock',
 () => {

  const f = fixture();

  assert.equal(f.metrics.overview().totals.upcoming,
  2);

  f.db.close();

}
);

test('overview filters events by inclusive date range',
 () => {

  const f = fixture();

  const result = f.metrics.overview({
from:'2027-06-02',
    to:'2027-06-02'
  }
);

  assert.equal(result.totals.events,
  1);

  assert.equal(result.categories.length,
  1);

  assert.equal(result.categories[0].category,
  'Design');

  f.db.close();

}
);

test('overview returns category and daily trend breakdowns',
 () => {

  const f = fixture();

  const result = f.metrics.overview();

  assert.equal(result.categories.length,
  2);

  assert.equal(result.dailyTrend.length,
  2);

  assert.equal(result.dailyTrend[0].date,
  '2027-06-01');

  f.db.close();

}
);

test('overview ranks top events by registration count',
 () => {

  const f = fixture();

  const result = f.metrics.overview();

  assert.equal(result.topEvents[0].id,
  1);

  assert.equal(result.topEvents[0].registrations,
  2);

  f.db.close();

}
);

test('overview rejects a reversed date range',
 () => {

  const f = fixture();

  assert.throws(() => f.metrics.overview({
from:'2027-06-10',
    to:'2027-06-01'
  }
),
  isStatus(400));

  f.db.close();

}
);

test('overview rejects malformed date filters',
 () => {

  const f = fixture();

  assert.throws(() => f.metrics.overview({
from:'June 1'
  }
),
  isStatus(400));

  f.db.close();

}
);

test('event detail returns attendance and capacity metrics',
 () => {

  const f = fixture();

  f.operations.checkIn(1,
  1);

  const result = f.metrics.eventDetail(1);

  assert.equal(result.event.title,
  'Tech Day');

  assert.equal(result.registrations.total,
  2);

  assert.equal(result.registrations.fillRate,
  20);

  assert.equal(result.attendance.checkedIn,
  1);

  assert.equal(result.attendance.notCheckedIn,
  1);

  f.db.close();

}
);

test('event detail includes feedback and session utilization',
 () => {

  const f = fixture();
  f.db.prepare("UPDATE events SET event_date='2027-04-01' WHERE id=1").run();

  f.operations.submitFeedback(1,
  1,
  {
rating:5,
    comment:'Excellent'
  }
);

  const session = f.sessions.create(1,
  {

    title:'Opening keynote',

    description:'Welcome',

    speaker:'Taylor',

    room:'Hall A',

    startsAt:'2027-04-01T09:00',

    endsAt:'2027-04-01T10:00',

    capacity:5

  }
);

  f.sessions.book(session.id,
  1);

  const result = f.metrics.eventDetail(1);

  assert.equal(result.feedback.responses,
  1);

  assert.equal(result.feedback.average,
  5);

  assert.equal(result.sessions.total,
  1);

  assert.equal(result.sessions.bookings,
  1);

  f.db.close();

}
);

test('event detail rejects an invalid event ID',
 () => {

  const f = fixture();

  assert.throws(() => f.metrics.eventDetail(0),
  isStatus(400));

  f.db.close();

}
);

test('event detail reports an unknown event',
 () => {

  const f = fixture();

  assert.throws(() => f.metrics.eventDetail(900),
  isStatus(404));

  f.db.close();

}
);

test('overview does not duplicate registration or revenue totals across categories',
 () => {

  const f = fixture();
  f.db.prepare("UPDATE events SET event_date='2027-04-01' WHERE id=1").run();

  f.operations.checkIn(1,
  1);

  f.operations.submitFeedback(1,
  1,
  {
rating:5
  }
);

  f.operations.submitFeedback(1,
  2,
  {
rating:3
  }
);

  const result = f.metrics.overview();

  assert.equal(result.totals.registrations,
  2);

  assert.equal(result.totals.grossValue,
  100);

  f.db.close();

}
);

test('overview returns a generation timestamp for auditability',
 () => {

  const f = fixture();

  assert.equal(f.metrics.overview().generatedAt,
  '2027-05-01T10:00:00.000Z');

  f.db.close();

}
);
