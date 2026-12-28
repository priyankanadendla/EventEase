'use strict';

const test=require('node:test');

const assert=require('node:assert/strict');

const Database=require('better-sqlite3');

const {
createEventSessions,
  parseId,
  parseDateTime
}
=require('../src/services/eventSessions');

function setup(){

 const db=new Database(':memory:');
  db.pragma('foreign_keys=ON');

 db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL DEFAULT 'x');"+
 "CREATE TABLE events(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,venue TEXT NOT NULL,event_date TEXT NOT NULL,capacity INTEGER NOT NULL,price REAL NOT NULL DEFAULT 0);"+
 "CREATE TABLE registrations(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,event_id INTEGER NOT NULL,UNIQUE(user_id,event_id),FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(event_id) REFERENCES events(id));");

 db.prepare('INSERT INTO users(name,email) VALUES(?,?)').run('Attendee One',
  'one@example.test');

 db.prepare('INSERT INTO users(name,email) VALUES(?,?)').run('Attendee Two',
  'two@example.test');

 db.prepare('INSERT INTO users(name,email) VALUES(?,?)').run('Visitor Three',
  'three@example.test');

 const eventId=db.prepare("INSERT INTO events(title,category,description,venue,event_date,capacity) VALUES('Tech Day','Technology','Talks','Main Hall','2027-05-20',100)").run().lastInsertRowid;

 const secondEventId=db.prepare("INSERT INTO events(title,category,description,venue,event_date,capacity) VALUES('Design Day','Design','Workshops','Studio','2027-05-21',50)").run().lastInsertRowid;

 db.prepare('INSERT INTO registrations(user_id,event_id) VALUES(1,?)').run(eventId);

 db.prepare('INSERT INTO registrations(user_id,event_id) VALUES(2,?)').run(eventId);

 const service=createEventSessions(db);

 return{
db,
    service,
    eventId,
    secondEventId
  }
;

}

const input={
title:'Accessible Product Design',
  description:'Practical design systems workshop.',
  speaker:'Jordan Lee',
  room:'Studio A',
  startsAt:'2027-05-20T09:00',
  endsAt:'2027-05-20T10:00',
  capacity:1
}
;

const status=n=>error=>error.status===n;

test('session schema is created and session list starts empty',
()=>{

 const f=setup();
  assert.deepEqual(f.service.list(f.eventId),
  []);
  assert.ok(f.db.prepare("SELECT name FROM sqlite_master WHERE name='session_bookings'").get());
  f.db.close();

}
);

test('creates a session with normalized fields and capacity',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  {
...input,
    title:'  Accessible Product Design  '
  }
);
  assert.equal(session.title,
  'Accessible Product Design');
  assert.equal(session.capacity,
  1);
  assert.equal(session.event_id,
  f.eventId);
  f.db.close();

}
);

test('rejects sessions for an unknown event',
()=>{

 const f=setup();
  assert.throws(()=>f.service.create(999,
  input),
  status(404));
  f.db.close();

}
);

test('validates title, speaker, room and description limits',
()=>{

 const f=setup();
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    title:'x'
  }
),
  status(400));
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    speaker:''
  }
),
  status(400));
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    room:''
  }
),
  status(400));
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    description:'x'.repeat(1201)
  }
),
  status(400));
  f.db.close();

}
);

test('validates capacity boundaries',
()=>{

 const f=setup();
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    capacity:0
  }
),
  status(400));
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    capacity:5001
  }
),
  status(400));
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    capacity:1.5
  }
),
  status(400));
  f.db.close();

}
);

test('requires valid local date-time values',
()=>{

 const f=setup();
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    startsAt:'tomorrow'
  }
),
  status(400));
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    endsAt:'2027-05-20T08:00'
  }
),
  status(400));
  f.db.close();

}
);

test('requires end time to follow start time',
()=>{

 const f=setup();
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    endsAt:input.startsAt
  }
),
  status(400));
  f.db.close();

}
);

test('requires session times to fall on the event date',
()=>{

 const f=setup();
  assert.throws(()=>f.service.create(f.eventId,
  {
...input,
    startsAt:'2027-05-21T09:00',
    endsAt:'2027-05-21T10:00'
  }
),
  status(400));
  f.db.close();

}
);

test('allows parallel tracks to overlap in the event agenda',
()=>{

 const f=setup();
  f.service.create(f.eventId,
  input);
  const parallel=f.service.create(f.eventId,
  {
...input,
    title:'Parallel workshop',
    room:'Studio B',
    startsAt:'2027-05-20T09:30',
    endsAt:'2027-05-20T10:30'
  }
);
  assert.equal(parallel.title,'Parallel workshop');
  f.db.close();

}
);

test('allows adjacent sessions without overlap',
()=>{

 const f=setup();
  f.service.create(f.eventId,
  input);
  const second=f.service.create(f.eventId,
  {
...input,
    title:'Next session',
    startsAt:'2027-05-20T10:00',
    endsAt:'2027-05-20T11:00'
  }
);
  assert.equal(second.title,
  'Next session');
  f.db.close();

}
);

test('allows schedules for different events at the same time',
()=>{

 const f=setup();
  f.service.create(f.eventId,
  input);
  const second=f.service.create(f.secondEventId,
  {
...input,
    startsAt:'2027-05-21T09:00',
    endsAt:'2027-05-21T10:00'
  }
);
  assert.equal(second.event_id,
  f.secondEventId);
  f.db.close();

}
);

test('lists sessions with booked and remaining seat counts',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  f.service.book(session.id,
  1);
  const list=f.service.list(f.eventId,
  1);
  assert.equal(list.length,
  1);
  assert.equal(list[0].booked,
  1);
  assert.equal(list[0].remaining,
  0);
  assert.equal(list[0].booked_by_me,
  1);
  f.db.close();

}
);

test('requires event registration before session booking',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  assert.throws(()=>f.service.book(session.id,
  3),
  status(403));
  f.db.close();

}
);

test('books a session once per attendee',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  const first=f.service.book(session.id,
  1),
  again=f.service.book(session.id,
  1);
  assert.equal(first.alreadyBooked,
  false);
  assert.equal(again.alreadyBooked,
  true);
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM session_bookings').get().n,
  1);
  f.db.close();

}
);

test('prevents booking beyond session capacity',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  f.service.book(session.id,
  1);
  assert.throws(()=>f.service.book(session.id,
  2),
  status(409));
  f.db.close();

}
);

test('prevents an attendee from booking overlapping sessions',
()=>{

 const f=setup();
  const first=f.service.create(f.eventId,
  input);
  const second=f.service.create(f.eventId,
  {
...input,
    title:'Second Track',
    room:'Studio B'
  }
);
  f.service.book(first.id,
  1);
  assert.throws(()=>f.service.book(second.id,
  1),
  status(409));
  f.db.close();

}
);

test('allows an attendee to book two non-overlapping sessions',
()=>{

 const f=setup();
  const first=f.service.create(f.eventId,
  input);
  const second=f.service.create(f.eventId,
  {
...input,
    title:'Second Track',
    startsAt:'2027-05-20T10:00',
    endsAt:'2027-05-20T11:00'
  }
);
  f.service.book(first.id,
  1);
  f.service.book(second.id,
  1);
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM session_bookings WHERE user_id=1').get().n,
  2);
  f.db.close();

}
);

test('rejects booking for a missing session',
()=>{

 const f=setup();
  assert.throws(()=>f.service.book(999,
  1),
  status(404));
  f.db.close();

}
);

test('cancels an attendee session booking',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  f.service.book(session.id,
  1);
  assert.deepEqual(f.service.cancelBooking(session.id,
  1),
  {
sessionId:session.id,
    userId:1,
    cancelled:true
  }
);
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM session_bookings').get().n,
  0);
  f.db.close();

}
);

test('reports when an attendee has no booking to cancel',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  assert.throws(()=>f.service.cancelBooking(session.id,
  1),
  status(404));
  f.db.close();

}
);

test('prevents deleting sessions that have bookings',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  f.service.book(session.id,
  1);
  assert.throws(()=>f.service.remove(session.id),
  status(409));
  f.db.close();

}
);

test('deletes an unbooked session',
()=>{

 const f=setup();
  const session=f.service.create(f.eventId,
  input);
  assert.deepEqual(f.service.remove(session.id),
  {
id:session.id,
    deleted:true
  }
);
  assert.deepEqual(f.service.list(f.eventId),
  []);
  f.db.close();

}
);

test('reports missing sessions during deletion',
()=>{

 const f=setup();
  assert.throws(()=>f.service.remove(999),
  status(404));
  f.db.close();

}
);

test('validates identifier helpers',
()=>{

 assert.equal(parseId('4',
  'sessionId'),
  4);
  assert.throws(()=>parseId('0',
  'sessionId'),
  status(400));
  assert.throws(()=>parseId('1.2',
  'sessionId'),
  status(400));

}
);

test('normalizes minute precision date-time values',
()=>{

 assert.equal(parseDateTime('2027-05-20T09:30',
  'startsAt'),
  '2027-05-20T09:30:00');
  assert.throws(()=>parseDateTime('invalid',
  'startsAt'),
  status(400));

}
);
