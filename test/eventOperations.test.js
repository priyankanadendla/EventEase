'use strict';

const test=require('node:test');

const assert=require('node:assert/strict');

const Database=require('better-sqlite3');

const {
createEventOperations,
  paging,
  idOf
}
=require('../src/services/eventOperations');

const {
toCsv,
  cell
}
=require('../src/utils/csv');

const FIXED_NOW='2027-04-10T12:00:00.000Z';

const EVENT={
title:'Community Technology Day',
  category:'Technology',
  description:'Practical workshops and talks.',
  venue:'Innovation Hall',
  event_date:'2027-04-01',
  capacity:2,
  price:25
}
;

function fixture(options={

}
){

 const db=new Database(':memory:');
  db.pragma('foreign_keys = ON');

 db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL DEFAULT 'x',role TEXT NOT NULL DEFAULT 'user',created_at TEXT DEFAULT CURRENT_TIMESTAMP);"+
 "CREATE TABLE events(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,venue TEXT NOT NULL,event_date TEXT NOT NULL,capacity INTEGER NOT NULL,price REAL NOT NULL DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);"+
 "CREATE TABLE registrations(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,event_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,event_id),FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(event_id) REFERENCES events(id));");

 const addUser=db.prepare('INSERT INTO users(name,email) VALUES(?,?)');

 for(let i=1;
  i<=6;
  i++)addUser.run('Attendee '+i,
  'attendee'+i+'@example.test');

 const addEvent=db.prepare('INSERT INTO events(title,category,description,venue,event_date,capacity,price) VALUES(@title,@category,@description,@venue,@event_date,@capacity,@price)');

 const eventId=addEvent.run(EVENT).lastInsertRowid;

 const secondEventId=addEvent.run({
...EVENT,
    title:'Design Evening',
    category:'Design',
    capacity:5
  }
).lastInsertRowid;

 const addRegistration=db.prepare('INSERT INTO registrations(user_id,event_id) VALUES(?,?)');

 const firstRegistrationId=addRegistration.run(1,
  eventId).lastInsertRowid;

 const secondRegistrationId=addRegistration.run(2,
  eventId).lastInsertRowid;

 const operations=createEventOperations(db,
  {
now:options.now||(()=>FIXED_NOW)
  }
);

 return{
db,
    operations,
    eventId,
    secondEventId,
    firstRegistrationId,
    secondRegistrationId,
    addRegistration
  }
;

}

function close(f){
f.db.close();

}

function status(expected){
return error=>error.status===expected;

}

test('schema setup is repeatable and creates the event operations tables',
()=>{

 const f=fixture();

 assert.doesNotThrow(()=>createEventOperations(f.db,
  {
now:()=>FIXED_NOW
  }
));

 for(const table of ['event_checkins',
  'event_waitlist',
  'event_announcements',
  'event_feedback',
  'event_audit_log']){

  assert.ok(f.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table));

  }

 close(f);

}
);

test('dashboard returns capacity and attendance metrics before check-in',
()=>{

 const f=fixture();
  const data=f.operations.eventDashboard(f.eventId);

 assert.equal(data.registrations.total,
  2);
  assert.equal(data.registrations.remaining,
  0);

 assert.equal(data.registrations.fillRate,
  100);
  assert.equal(data.attendance.checkedIn,
  0);

 assert.equal(data.attendance.notCheckedIn,
  2);
  assert.equal(data.waitlist.waiting,
  0);

 close(f);

}
);

test('dashboard rejects an unknown event',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.eventDashboard(999),
  status(404));
  close(f);

}
);

test('check-in records an attendee and is idempotent',
()=>{

 const f=fixture();
  const first=f.operations.checkIn(f.firstRegistrationId,
  1,
  'Front desk');

 const second=f.operations.checkIn(f.firstRegistrationId,
  1,
  'Duplicate scan');

 assert.equal(first.registrationId,
  f.firstRegistrationId);
  assert.equal(first.alreadyCheckedIn,
  false);

 assert.equal(second.alreadyCheckedIn,
  true);

 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM event_checkins').get().n,
  1);

 close(f);

}
);

test('check-in rejects invalid registration identifiers',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.checkIn(0,
  1),
  status(400));
  close(f);

}
);

test('check-in rejects registrations that do not exist',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.checkIn(900,
  1),
  status(404));
  close(f);

}
);

test('check-in note is trimmed and bounded',
()=>{

 const f=fixture();
  const result=f.operations.checkIn(f.firstRegistrationId,
  1,
  '  Arrived early  ');

 assert.equal(f.db.prepare('SELECT note FROM event_checkins WHERE registration_id=?').get(f.firstRegistrationId).note,
  'Arrived early');

 close(f);

}
);

test('undo check-in removes an existing record and writes an audit entry',
()=>{

 const f=fixture();
  f.operations.checkIn(f.firstRegistrationId,
  1);

 const result=f.operations.undoCheckIn(f.firstRegistrationId,
  1);

 assert.deepEqual(result,
  {
registrationId:f.firstRegistrationId,
    checkedIn:false
  }
);

 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM event_checkins').get().n,
  0);

 assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM event_audit_log WHERE action='attendee.checkin_reversed'").get().n,
  1);

 close(f);

}
);

test('undo check-in reports when no check-in exists',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.undoCheckIn(f.firstRegistrationId,
  1),
  status(404));
  close(f);

}
);

test('attendee list supports search, check-in state and pagination',
()=>{

 const f=fixture();
  f.operations.checkIn(f.firstRegistrationId,
  1);

 let data=f.operations.attendeeList(f.eventId,
  {
page:1,
    limit:1
  }
);

 assert.equal(data.items.length,
  1);
  assert.equal(data.pagination.total,
  2);

 data=f.operations.attendeeList(f.eventId,
  {
checkin:'checked-in'
  }
);

 assert.equal(data.items.length,
  1);
  assert.equal(data.items[0].user_id,
  1);

 data=f.operations.attendeeList(f.eventId,
  {
checkin:'not-checked-in',
    q:'Attendee 2'
  }
);

 assert.equal(data.items.length,
  1);
  assert.equal(data.items[0].user_id,
  2);

 close(f);

}
);

test('attendee list rejects unsupported check-in filters',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.attendeeList(f.eventId,
  {
checkin:'maybe'
  }
),
  status(400));
  close(f);

}
);

test('waitlist join is only allowed when the event is full',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.joinWaitlist(f.secondEventId,
  3),
  status(409));
  close(f);

}
);

test('waitlist join creates a queue position and repeated joins are idempotent',
()=>{

 const f=fixture();
  const first=f.operations.joinWaitlist(f.eventId,
  3),
  again=f.operations.joinWaitlist(f.eventId,
  3);

 assert.equal(first.position,
  1);
  assert.equal(first.status,
  'waiting');

 assert.equal(again.position,
  1);
  assert.equal(again.alreadyJoined,
  true);

 assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM event_waitlist WHERE event_id=?").get(f.eventId).n,
  1);

 close(f);

}
);

test('waitlist prevents an already registered attendee from joining',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.joinWaitlist(f.eventId,
  1),
  status(409));
  close(f);

}
);

test('waitlist rejects unknown events',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.joinWaitlist(999,
  3),
  status(404));
  close(f);

}
);

test('waitlist queue positions preserve FIFO order',
()=>{

 const f=fixture();
  f.operations.joinWaitlist(f.eventId,
  3);
  const second=f.operations.joinWaitlist(f.eventId,
  4);

 assert.equal(second.position,
  2);

 const page=f.operations.waitlistForEvent(f.eventId);

 assert.deepEqual(page.items.map(item=>item.user_id),
  [3,
  4]);

 close(f);

}
);

test('waitlist can be left and the entry is no longer active',
()=>{

 const f=fixture();
  const joined=f.operations.joinWaitlist(f.eventId,
  3);

 assert.deepEqual(f.operations.leaveWaitlist(f.eventId,
  3),
  {
id:joined.id,
    status:'cancelled'
  }
);

 assert.equal(f.operations.waitlistForEvent(f.eventId).items.length,
  0);

 close(f);

}
);

test('leaving a missing waitlist entry returns not found',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.leaveWaitlist(f.eventId,
  3),
  status(404));
  close(f);

}
);

test('promote next moves the oldest waiting attendee into registrations',
()=>{

 const f=fixture();
  f.operations.joinWaitlist(f.eventId,
  3);
  f.operations.joinWaitlist(f.eventId,
  4);

 f.db.prepare('DELETE FROM registrations WHERE id=?').run(f.firstRegistrationId);

 const promoted=f.operations.promoteNext(f.eventId,
  1);

 assert.equal(promoted.user_id,
  3);

 assert.equal(f.db.prepare("SELECT status FROM event_waitlist WHERE user_id=3 AND event_id=?").get(f.eventId).status,
  'promoted');

 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE event_id=?').get(f.eventId).n,
  2);

 close(f);

}
);

test('promotion returns null when capacity is still full',
()=>{

 const f=fixture();
  f.operations.joinWaitlist(f.eventId,
  3);

 assert.equal(f.operations.promoteNext(f.eventId,
  1),
  null);
  close(f);

}
);

test('promotion returns null when the queue is empty and a seat is open',
()=>{

 const f=fixture();
  f.db.prepare('DELETE FROM registrations WHERE id=?').run(f.firstRegistrationId);

 assert.equal(f.operations.promoteNext(f.eventId,
  1),
  null);
  close(f);

}
);

test('cancelling a registration atomically promotes the next attendee',
()=>{

 const f=fixture();
  f.operations.joinWaitlist(f.eventId,
  3);
  f.operations.joinWaitlist(f.eventId,
  4);

 const result=f.operations.cancelRegistration(1,
  f.eventId);

 assert.equal(result.cancelledRegistrationId,
  f.firstRegistrationId);

 assert.equal(result.promoted.user_id,
  3);

 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE event_id=?').get(f.eventId).n,
  2);

 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM event_checkins WHERE registration_id=?').get(f.firstRegistrationId).n,
  0);

 close(f);

}
);

test('cancelling an event registration also releases booked session seats',()=>{

 const f=fixture();
 f.db.exec("CREATE TABLE event_sessions(id INTEGER PRIMARY KEY,event_id INTEGER NOT NULL); CREATE TABLE session_bookings(id INTEGER PRIMARY KEY,session_id INTEGER NOT NULL,user_id INTEGER NOT NULL);");
 f.db.prepare('INSERT INTO event_sessions(id,event_id) VALUES(1,?)').run(f.eventId);
 f.db.prepare('INSERT INTO session_bookings(session_id,user_id) VALUES(1,1)').run();
 f.operations.cancelRegistration(1,f.eventId);
 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM session_bookings WHERE user_id=1').get().n,0);
 close(f);

}
);

test('cancelling an absent registration returns not found',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.cancelRegistration(6,
  f.eventId),
  status(404));
  close(f);

}
);

test('waitlist listing filters statuses and paginates',
()=>{

 const f=fixture();
  f.operations.joinWaitlist(f.eventId,
  3);
  f.operations.joinWaitlist(f.eventId,
  4);

 f.operations.leaveWaitlist(f.eventId,
  4);

 let data=f.operations.waitlistForEvent(f.eventId,
  {
status:'waiting',
    limit:1
  }
);

 assert.equal(data.pagination.total,
  1);
  assert.equal(data.items[0].user_id,
  3);

 data=f.operations.waitlistForEvent(f.eventId,
  {
status:'all'
  }
);

 assert.equal(data.items.length,
  2);
  close(f);

}
);

test('announcement creation validates title, message and audience',
()=>{

 const f=fixture();
  const created=f.operations.createAnnouncement(f.eventId,
  1,
  {
title:'Venue update',
    message:'Doors open at 9 AM.',
    audience:'registered'
  }
);

 assert.equal(created.title,
  'Venue update');
  assert.equal(created.audience,
  'registered');

 assert.throws(()=>f.operations.createAnnouncement(f.eventId,
  1,
  {
title:'x',
    message:'hello'
  }
),
  status(400));

 assert.throws(()=>f.operations.createAnnouncement(f.eventId,
  1,
  {
title:'Valid title',
    message:'hello',
    audience:'everyone'
  }
),
  status(400));

 close(f);

}
);

test('announcement audience limits visibility to registered attendees and waitlist',
()=>{

 const f=fixture();
  f.operations.joinWaitlist(f.eventId,
  3);

 f.operations.createAnnouncement(f.eventId,
  1,
  {
title:'Attendee note',
    message:'Registered only',
    audience:'registered'
  }
);

 f.operations.createAnnouncement(f.eventId,
  1,
  {
title:'Queue note',
    message:'Waitlist only',
    audience:'waitlist'
  }
);

 f.operations.createAnnouncement(f.eventId,
  1,
  {
title:'Everyone',
    message:'Shared update',
    audience:'all'
  }
);

 assert.deepEqual(f.operations.announcementsForUser(1,
  f.eventId).map(x=>x.title),
  ['Everyone',
  'Attendee note']);

 assert.deepEqual(f.operations.announcementsForUser(3,
  f.eventId).map(x=>x.title),
  ['Everyone',
  'Queue note']);

 assert.throws(()=>f.operations.announcementsForUser(5,
  f.eventId),
  status(403));

 close(f);

}
);

test('announcement creation rejects unknown events',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.createAnnouncement(999,
  1,
  {
title:'A valid title',
    message:'Message'
  }
),
  status(404));
  close(f);

}
);

test('feedback requires a registered attendee and a completed event',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.submitFeedback(f.eventId,
  5,
  {
rating:5
  }
),
  status(403));

 assert.throws(()=>f.operations.submitFeedback(f.secondEventId,
  1,
  {
rating:5
  }
),
  status(403));

 close(f);

}
);

test('feedback validates rating range and comment length',
()=>{

 const f=fixture();
  assert.throws(()=>f.operations.submitFeedback(f.eventId,
  1,
  {
rating:0
  }
),
  status(400));

 assert.throws(()=>f.operations.submitFeedback(f.eventId,
  1,
  {
rating:6
  }
),
  status(400));

 assert.throws(()=>f.operations.submitFeedback(f.eventId,
  1,
  {
rating:4,
    comment:'x'.repeat(1201)
  }
),
  status(400));

 close(f);

}
);

test('feedback can be submitted and updated once per attendee and event',
()=>{

 const f=fixture();
  const first=f.operations.submitFeedback(f.eventId,
  1,
  {
rating:4,
    comment:'Good sessions'
  }
);

 const updated=f.operations.submitFeedback(f.eventId,
  1,
  {
rating:5,
    comment:'Excellent sessions'
  }
);

 assert.equal(first.id,
  updated.id);
  assert.equal(updated.rating,
  5);

 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM event_feedback').get().n,
  1);

 close(f);

}
);

test('feedback is blocked before the event date',
()=>{

 const f=fixture({
now:()=> '2027-03-01T00:00:00.000Z'
  }
);

 assert.throws(()=>f.operations.submitFeedback(f.eventId,
  1,
  {
rating:5
  }
),
  status(409));
  close(f);

}
);

test('feedback report includes average and paginated comments',
()=>{

 const f=fixture();
  f.operations.submitFeedback(f.eventId,
  1,
  {
rating:4,
    comment:'Useful'
  }
);

 f.operations.submitFeedback(f.eventId,
  2,
  {
rating:2,
    comment:'Could improve'
  }
);

 const report=f.operations.feedbackForEvent(f.eventId,
  {
limit:1
  }
);

 assert.equal(report.summary.responses,
  2);
  assert.equal(report.summary.average,
  3);

 assert.equal(report.pagination.total,
  2);
  assert.equal(report.items.length,
  1);

 close(f);

}
);

test('audit trail records operational actions and parses detail JSON',
()=>{

 const f=fixture();
  f.operations.checkIn(f.firstRegistrationId,
  1);

 const result=f.operations.auditTrail(f.eventId);

 assert.equal(result.pagination.total,
  1);
  assert.equal(result.items[0].action,
  'attendee.checked_in');

 assert.deepEqual(result.items[0].details,
  {

  }
);

 close(f);

}
);

test('event summary returns independent aggregate counts without join multiplication',
()=>{

 const f=fixture();
  f.operations.checkIn(f.firstRegistrationId,
  1);

 f.operations.joinWaitlist(f.eventId,
  3);

 f.operations.submitFeedback(f.eventId,
  1,
  {
rating:5
  }
);

 f.operations.submitFeedback(f.eventId,
  2,
  {
rating:3
  }
);

 const summary=f.operations.eventSummary({
q:'Community'
  }
);

 assert.equal(summary.items.length,
  1);

 assert.equal(summary.items[0].registrations,
  2);

 assert.equal(summary.items[0].checked_in,
  1);

 assert.equal(summary.items[0].waiting,
  1);

 assert.equal(summary.items[0].average_rating,
  4);

 close(f);

}
);

test('paging and identifier helpers reject unsafe input',
()=>{

 assert.throws(()=>paging(0,
  10),
  status(400));
  assert.throws(()=>paging(1,
  101),
  status(400));

 assert.throws(()=>idOf('1.5'),
  status(400));
  assert.deepEqual(paging(2,
  10),
  {
page:2,
    limit:10,
    offset:10
  }
);

}
);

test('CSV cells quote delimiters and neutralize spreadsheet formulas',
()=>{

 assert.equal(cell('a,b'),
  '"a,b"');
  assert.equal(cell('say "hi"'),
  '"say ""hi"""');

 assert.equal(cell('=2+2'),
  '"\'=2+2"');

 const csv=toCsv(['name',
  'value'],
  [{
name:'Priya',
    value:'@SUM(A1:A2)'
  }
]);

 assert.equal(csv,
  '"name","value"\r\n"Priya","\'@SUM(A1:A2)"');

}
);

test('CSV serializer rejects non-array input',
()=>{

 assert.throws(()=>toCsv('name',
  []),
  TypeError);
  assert.throws(()=>toCsv(['name'],
  {

  }
),
  TypeError);

}
);
