'use strict';

const MAX_PAGE_SIZE=100;

function fail(status,
message,
field){
const e=new Error(message);
  e.status=status;
  if(field)e.field=field;
  throw e;

}

function idOf(value,
field='id'){
const n=Number(value);
  if(!Number.isSafeInteger(n)||n<=0)fail(400,
  field+' must be a positive integer.',
  field);
  return n;

}

function paging(page,
limit){
const p=Number(page??1),
  l=Number(limit??25);
  if(!Number.isSafeInteger(p)||p<1)fail(400,
  'page must be a positive integer.',
  'page');
  if(!Number.isSafeInteger(l)||l<1||l>MAX_PAGE_SIZE)fail(400,
  'limit must be between 1 and 100.',
  'limit');
  return{
page:p,
    limit:l,
    offset:(p-1)*l
  }
;

}

function createEventOperations(db,
options={

}
){

 const now=options.now||(()=>new Date().toISOString());

 db.exec("CREATE TABLE IF NOT EXISTS event_checkins(id INTEGER PRIMARY KEY AUTOINCREMENT,registration_id INTEGER NOT NULL UNIQUE,checked_in_by INTEGER,checked_in_at TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',FOREIGN KEY(registration_id) REFERENCES registrations(id) ON DELETE CASCADE);"+
 "CREATE TABLE IF NOT EXISTS event_waitlist(id INTEGER PRIMARY KEY AUTOINCREMENT,event_id INTEGER NOT NULL,user_id INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','promoted','cancelled')),joined_at TEXT NOT NULL,promoted_at TEXT,UNIQUE(event_id,user_id),FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);"+
 "CREATE INDEX IF NOT EXISTS idx_waitlist_event_status ON event_waitlist(event_id,status,id);"+
 "CREATE TABLE IF NOT EXISTS event_announcements(id INTEGER PRIMARY KEY AUTOINCREMENT,event_id INTEGER NOT NULL,author_id INTEGER NOT NULL,title TEXT NOT NULL,message TEXT NOT NULL,audience TEXT NOT NULL DEFAULT 'registered' CHECK(audience IN ('registered','waitlist','all')),created_at TEXT NOT NULL,FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE,FOREIGN KEY(author_id) REFERENCES users(id));"+
 "CREATE INDEX IF NOT EXISTS idx_announcements_event ON event_announcements(event_id,created_at DESC);"+
 "CREATE TABLE IF NOT EXISTS event_feedback(id INTEGER PRIMARY KEY AUTOINCREMENT,event_id INTEGER NOT NULL,user_id INTEGER NOT NULL,rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),comment TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,UNIQUE(event_id,user_id),FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);"+
 "CREATE TABLE IF NOT EXISTS event_audit_log(id INTEGER PRIMARY KEY AUTOINCREMENT,event_id INTEGER,actor_id INTEGER,action TEXT NOT NULL,entity_type TEXT NOT NULL,entity_id INTEGER,details TEXT NOT NULL DEFAULT '{}',created_at TEXT NOT NULL);"+
 "CREATE INDEX IF NOT EXISTS idx_event_audit_event ON event_audit_log(event_id,created_at DESC)");

 const auditStmt=db.prepare('INSERT INTO event_audit_log(event_id,actor_id,action,entity_type,entity_id,details,created_at) VALUES(?,?,?,?,?,?,?)');

 function audit(eventId,
  actorId,
  action,
  type,
  entityId,
  details={

  }
){
auditStmt.run(eventId??null,
    actorId??null,
    action,
    type,
    entityId??null,
    JSON.stringify(details),
    now());

  }

 const regUser=db.prepare('SELECT r.id,r.user_id,r.event_id,r.created_at,u.name,u.email,e.title AS event_title,e.event_date,e.capacity FROM registrations r JOIN users u ON u.id=r.user_id JOIN events e ON e.id=r.event_id WHERE r.user_id=? AND r.event_id=?');

 const regId=db.prepare('SELECT r.id,r.user_id,r.event_id,r.created_at,u.name,u.email,e.title AS event_title,e.event_date FROM registrations r JOIN users u ON u.id=r.user_id JOIN events e ON e.id=r.event_id WHERE r.id=?');

 const countReg=db.prepare('SELECT COUNT(*) AS count FROM registrations WHERE event_id=?');

 const countWaiting=db.prepare("SELECT COUNT(*) AS count FROM event_waitlist WHERE event_id=? AND status='waiting'");

 const promoteTx=db.transaction((eventId,
  actorId)=>{

  const event=db.prepare('SELECT id,capacity FROM events WHERE id=?').get(eventId);
    if(!event)fail(404,
    'Event not found.');

  if(countReg.get(eventId).count>=event.capacity)return null;

  const next=db.prepare("SELECT id,user_id FROM event_waitlist WHERE event_id=? AND status='waiting' ORDER BY id LIMIT 1").get(eventId);
    if(!next)return null;

  const inserted=db.prepare('INSERT INTO registrations(user_id,event_id) VALUES(?,?)').run(next.user_id,
    eventId);

  db.prepare("UPDATE event_waitlist SET status='promoted',promoted_at=? WHERE id=?").run(now(),
    next.id);

  audit(eventId,
    actorId,
    'waitlist.promoted',
    'registration',
    inserted.lastInsertRowid,
    {
waitlistId:next.id,
      userId:next.user_id
    }
);

  return regId.get(inserted.lastInsertRowid);

  }
);

 const joinTx=db.transaction((eventId,
  userId)=>{

  const event=db.prepare('SELECT id,capacity FROM events WHERE id=?').get(eventId);
    if(!event)fail(404,
    'Event not found.');

  if(regUser.get(userId,
    eventId))fail(409,
    'You are already registered for this event.');

  const prior=db.prepare('SELECT id,status FROM event_waitlist WHERE event_id=? AND user_id=?').get(eventId,
    userId);

  if(prior&&prior.status==='waiting'){
const pos=db.prepare("SELECT COUNT(*) AS n FROM event_waitlist WHERE event_id=? AND status='waiting' AND id<=?").get(eventId,
      prior.id).n;
      return{
id:prior.id,
        status:'waiting',
        position:pos,
        alreadyJoined:true
      }
;

    }

  if(prior&&prior.status==='promoted')fail(409,
    'You have already been promoted from the waitlist.');

  if(countReg.get(eventId).count<event.capacity)fail(409,
    'A place is available. Register directly.');

  const result=db.prepare("INSERT INTO event_waitlist(event_id,user_id,status,joined_at) VALUES(?,?,'waiting',?) ON CONFLICT(event_id,user_id) DO UPDATE SET status='waiting',joined_at=excluded.joined_at,promoted_at=NULL").run(eventId,
    userId,
    now());

  const waitId=prior?prior.id:result.lastInsertRowid;

  const pos=db.prepare("SELECT COUNT(*) AS n FROM event_waitlist WHERE event_id=? AND status='waiting' AND id<=?").get(eventId,
    waitId).n;

  audit(eventId,
    userId,
    'waitlist.joined',
    'waitlist',
    waitId,
    {
position:pos
    }
);
    return{
id:waitId,
      status:'waiting',
      position:pos,
      alreadyJoined:false
    }
;

  }
);

 const cancelTx=db.transaction((userId,
  eventId)=>{

  const reg=regUser.get(userId,
    eventId);
    if(!reg)fail(404,
    'Registration not found.');

  const bookingTable=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='session_bookings'").get();
  if(bookingTable)db.prepare('DELETE FROM session_bookings WHERE user_id=? AND session_id IN (SELECT id FROM event_sessions WHERE event_id=?)').run(userId,eventId);

  db.prepare('DELETE FROM registrations WHERE id=?').run(reg.id);

  audit(eventId,
    userId,
    'registration.cancelled',
    'registration',
    reg.id);

  const promoted=promoteTx.immediate(eventId,
    null);

  return{
cancelledRegistrationId:reg.id,
      promoted
    }
;

  }
);

 function attendeeList(eventValue,
  filters={

  }
){
const eventId=idOf(eventValue,
    'eventId'),
    p=paging(filters.page,
    filters.limit),
    q=typeof filters.q==='string'?filters.q.trim().slice(0,
    120):'',
    state=filters.checkin||'all';
    if(!['all',
    'checked-in',
    'not-checked-in'].includes(state))fail(400,
    'Unsupported check-in filter.',
    'checkin');
    const clauses=['r.event_id=?'],
    args=[eventId];
    if(q){
clauses.push('(u.name LIKE ? OR u.email LIKE ?)');
      args.push('%'+q+'%',
      '%'+q+'%');

    }
if(state==='checked-in')clauses.push('c.id IS NOT NULL');
    if(state==='not-checked-in')clauses.push('c.id IS NULL');
    const where=clauses.join(' AND ');
    const total=db.prepare('SELECT COUNT(*) AS n FROM registrations r JOIN users u ON u.id=r.user_id LEFT JOIN event_checkins c ON c.registration_id=r.id WHERE '+where).get(...args).n;
    const items=db.prepare('SELECT r.id AS registration_id,r.user_id,u.name,u.email,r.created_at AS registered_at,c.checked_in_at,c.checked_in_by,c.note FROM registrations r JOIN users u ON u.id=r.user_id LEFT JOIN event_checkins c ON c.registration_id=r.id WHERE '+where+' ORDER BY u.name COLLATE NOCASE,r.id LIMIT ? OFFSET ?').all(...args,
    p.limit,
    p.offset);
    return{
items,
      pagination:{
page:p.page,
        limit:p.limit,
        total,
        totalPages:Math.ceil(total/p.limit)
      }

    }
;

  }

 function checkIn(regValue,
  actorValue,
  note=''){
const rid=idOf(regValue,
    'registrationId'),
    actor=actorValue==null?null:idOf(actorValue,
    'actorId'),
    reg=regId.get(rid);
    if(!reg)fail(404,
    'Registration not found.');
    const old=db.prepare('SELECT * FROM event_checkins WHERE registration_id=?').get(rid);
    if(old)return{
...old,
      alreadyCheckedIn:true
    }
;
    const result=db.prepare('INSERT INTO event_checkins(registration_id,checked_in_by,checked_in_at,note) VALUES(?,?,?,?)').run(rid,
    actor,
    now(),
    typeof note==='string'?note.trim().slice(0,
    300):'');
    audit(reg.event_id,
    actor,
    'attendee.checked_in',
    'registration',
    rid);
    return{
id:result.lastInsertRowid,
      registrationId:rid,
      checkedInAt:now(),
      alreadyCheckedIn:false
    }
;

  }

 function undoCheckIn(regValue,
  actorValue){
const rid=idOf(regValue,
    'registrationId'),
    actor=actorValue==null?null:idOf(actorValue,
    'actorId'),
    reg=regId.get(rid);
    if(!reg)fail(404,
    'Registration not found.');
    const result=db.prepare('DELETE FROM event_checkins WHERE registration_id=?').run(rid);
    if(!result.changes)fail(404,
    'Check-in record not found.');
    audit(reg.event_id,
    actor,
    'attendee.checkin_reversed',
    'registration',
    rid);
    return{
registrationId:rid,
      checkedIn:false
    }
;

  }

 function joinWaitlist(eventValue,
  userValue){
return joinTx.immediate(idOf(eventValue,
    'eventId'),
    idOf(userValue,
    'userId'));

  }

 function leaveWaitlist(eventValue,
  userValue){
const eid=idOf(eventValue,
    'eventId'),
    uid=idOf(userValue,
    'userId'),
    item=db.prepare("SELECT id FROM event_waitlist WHERE event_id=? AND user_id=? AND status='waiting'").get(eid,
    uid);
    if(!item)fail(404,
    'Active waitlist entry not found.');
    db.prepare("UPDATE event_waitlist SET status='cancelled' WHERE id=?").run(item.id);
    audit(eid,
    uid,
    'waitlist.left',
    'waitlist',
    item.id);
    return{
id:item.id,
      status:'cancelled'
    }
;

  }

 function promoteNext(eventValue,
  actorValue){
return promoteTx.immediate(idOf(eventValue,
    'eventId'),
    actorValue==null?null:idOf(actorValue,
    'actorId'));

  }

 function cancelRegistration(userValue,
  eventValue){
return cancelTx.immediate(idOf(userValue,
    'userId'),
    idOf(eventValue,
    'eventId'));

  }

 function waitlistForEvent(eventValue,
  filters={

  }
){
const eid=idOf(eventValue,
    'eventId'),
    p=paging(filters.page,
    filters.limit),
    state=filters.status||'waiting';
    if(!['waiting',
    'promoted',
    'cancelled',
    'all'].includes(state))fail(400,
    'Unsupported waitlist status.',
    'status');
    const where=state==='all'?'event_id=?':'event_id=? AND status=?',
    args=state==='all'?[eid]:[eid,
    state],
    total=db.prepare('SELECT COUNT(*) AS n FROM event_waitlist WHERE '+where).get(...args).n,
    items=db.prepare('SELECT w.id,w.user_id,u.name,u.email,w.status,w.joined_at,w.promoted_at FROM event_waitlist w JOIN users u ON u.id=w.user_id WHERE '+where+' ORDER BY w.id LIMIT ? OFFSET ?').all(...args,
    p.limit,
    p.offset);
    return{
items,
      pagination:{
page:p.page,
        limit:p.limit,
        total,
        totalPages:Math.ceil(total/p.limit)
      }

    }
;

  }

 function createAnnouncement(eventValue,
  actorValue,
  input={

  }
){
const eid=idOf(eventValue,
    'eventId'),
    actor=idOf(actorValue,
    'actorId'),
    title=typeof input.title==='string'?input.title.trim():'',
    message=typeof input.message==='string'?input.message.trim():'',
    audience=input.audience||'registered';
    if(!db.prepare('SELECT id FROM events WHERE id=?').get(eid))fail(404,
    'Event not found.');
    if(title.length<3||title.length>120)fail(400,
    'Title must contain 3 to 120 characters.',
    'title');
    if(!message||message.length>2000)fail(400,
    'Message is required and must be at most 2,000 characters.',
    'message');
    if(!['registered',
    'waitlist',
    'all'].includes(audience))fail(400,
    'Unsupported audience.',
    'audience');
    const result=db.prepare('INSERT INTO event_announcements(event_id,author_id,title,message,audience,created_at) VALUES(?,?,?,?,?,?)').run(eid,
    actor,
    title,
    message,
    audience,
    now());
    audit(eid,
    actor,
    'announcement.created',
    'announcement',
    result.lastInsertRowid,
    {
audience
    }
);
    return db.prepare('SELECT * FROM event_announcements WHERE id=?').get(result.lastInsertRowid);

  }

 function announcementsForUser(userValue,
  eventValue){
const uid=idOf(userValue,
    'userId'),
    eid=idOf(eventValue,
    'eventId'),
    registered=Boolean(regUser.get(uid,
    eid)),
    waitlisted=Boolean(db.prepare("SELECT id FROM event_waitlist WHERE event_id=? AND user_id=? AND status='waiting'").get(eid,
    uid));
    if(!registered&&!waitlisted)fail(403,
    'Join this event to view announcements.');
    const audience=registered?['registered',
    'all']:['waitlist',
    'all'];
    return db.prepare('SELECT id,title,message,audience,created_at FROM event_announcements WHERE event_id=? AND audience IN (?,?) ORDER BY created_at DESC,id DESC').all(eid,
    ...audience);

  }

 function submitFeedback(eventValue,
  userValue,
  input={

  }
){
const eid=idOf(eventValue,
    'eventId'),
    uid=idOf(userValue,
    'userId'),
    reg=regUser.get(uid,
    eid);
    if(!reg)fail(403,
    'Only registered attendees can submit feedback.');
    if(reg.event_date>now().slice(0,
    10))fail(409,
    'Feedback is available after the event date.');
    const rating=Number(input.rating),
    comment=typeof input.comment==='string'?input.comment.trim():'';
    if(!Number.isSafeInteger(rating)||rating<1||rating>5)fail(400,
    'Rating must be a whole number from 1 to 5.',
    'rating');
    if(comment.length>1200)fail(400,
    'Comment must be at most 1,200 characters.',
    'comment');
    const prior=db.prepare('SELECT id FROM event_feedback WHERE event_id=? AND user_id=?').get(eid,
    uid);
    if(prior){
db.prepare('UPDATE event_feedback SET rating=?,comment=?,created_at=? WHERE id=?').run(rating,
      comment,
      now(),
      prior.id);
      audit(eid,
      uid,
      'feedback.updated',
      'feedback',
      prior.id,
      {
rating
      }
);
      return db.prepare('SELECT * FROM event_feedback WHERE id=?').get(prior.id);

    }
const result=db.prepare('INSERT INTO event_feedback(event_id,user_id,rating,comment,created_at) VALUES(?,?,?,?,?)').run(eid,
    uid,
    rating,
    comment,
    now());
    audit(eid,
    uid,
    'feedback.submitted',
    'feedback',
    result.lastInsertRowid,
    {
rating
    }
);
    return db.prepare('SELECT * FROM event_feedback WHERE id=?').get(result.lastInsertRowid);

  }

 function feedbackForEvent(eventValue,
  filters={

  }
){
const eid=idOf(eventValue,
    'eventId'),
    p=paging(filters.page,
    filters.limit),
    total=db.prepare('SELECT COUNT(*) AS n FROM event_feedback WHERE event_id=?').get(eid).n,
    summary=db.prepare('SELECT COUNT(*) AS responses,ROUND(AVG(rating),2) AS average,SUM(CASE WHEN rating=5 THEN 1 ELSE 0 END) AS five_star,SUM(CASE WHEN rating<=2 THEN 1 ELSE 0 END) AS low_scores FROM event_feedback WHERE event_id=?').get(eid),
    items=db.prepare('SELECT f.id,f.user_id,u.name,f.rating,f.comment,f.created_at FROM event_feedback f JOIN users u ON u.id=f.user_id WHERE f.event_id=? ORDER BY f.created_at DESC,f.id DESC LIMIT ? OFFSET ?').all(eid,
    p.limit,
    p.offset);
    return{
summary,
      items,
      pagination:{
page:p.page,
        limit:p.limit,
        total,
        totalPages:Math.ceil(total/p.limit)
      }

    }
;

  }

 function eventDashboard(eventValue){
const eid=idOf(eventValue,
    'eventId'),
    event=db.prepare('SELECT * FROM events WHERE id=?').get(eid);
    if(!event)fail(404,
    'Event not found.');
    const reg=db.prepare('SELECT COUNT(*) AS total,SUM(CASE WHEN c.id IS NOT NULL THEN 1 ELSE 0 END) AS checkedIn FROM registrations r LEFT JOIN event_checkins c ON c.registration_id=r.id WHERE r.event_id=?').get(eid),
    waiting=countWaiting.get(eid).count,
    feedback=db.prepare('SELECT COUNT(*) AS responses,ROUND(AVG(rating),2) AS average FROM event_feedback WHERE event_id=?').get(eid),
    announcements=db.prepare('SELECT COUNT(*) AS n FROM event_announcements WHERE event_id=?').get(eid).n,
    auditCount=db.prepare('SELECT COUNT(*) AS n FROM event_audit_log WHERE event_id=?').get(eid).n,
    total=reg.total||0,
    checked=reg.checkedIn||0;
    return{
event:{
id:event.id,
        title:event.title,
        event_date:event.event_date,
        capacity:event.capacity
      }
,
      registrations:{
total,
        remaining:Math.max(0,
        event.capacity-total),
        fillRate:event.capacity?Math.round(total/event.capacity*10000)/100:0
      }
,
      attendance:{
checkedIn:checked,
        notCheckedIn:total-checked
      }
,
      waitlist:{
waiting
      }
,
      feedback:{
responses:feedback.responses||0,
        averageRating:feedback.average||null
      }
,
      activity:{
announcements,
        auditEntries:auditCount
      }

    }
;

  }

 function auditTrail(eventValue,
  filters={

  }
){
const eid=idOf(eventValue,
    'eventId'),
    p=paging(filters.page,
    filters.limit),
    total=db.prepare('SELECT COUNT(*) AS n FROM event_audit_log WHERE event_id=?').get(eid).n,
    items=db.prepare('SELECT a.*,u.name AS actor_name,u.email AS actor_email FROM event_audit_log a LEFT JOIN users u ON u.id=a.actor_id WHERE a.event_id=? ORDER BY a.created_at DESC,a.id DESC LIMIT ? OFFSET ?').all(eid,
    p.limit,
    p.offset).map(x=>({
...x,
      details:(()=>{
try{
return JSON.parse(x.details);

        }
catch{
return{

          }
;

        }

      }
)()
    }
));
    return{
items,
      pagination:{
page:p.page,
        limit:p.limit,
        total,
        totalPages:Math.ceil(total/p.limit)
      }

    }
;

  }

 function eventSummary(filters={

  }
){
const p=paging(filters.page,
    filters.limit),
    q=typeof filters.q==='string'?filters.q.trim().slice(0,
    120):'',
    where=q?'WHERE e.title LIKE ? OR e.category LIKE ? OR e.venue LIKE ?':'',
    pattern='%'+q+'%',
    args=q?[pattern,
    pattern,
    pattern]:[],
    total=db.prepare('SELECT COUNT(*) AS n FROM events e '+where).get(...args).n,
    items=db.prepare("SELECT e.id,e.title,e.category,e.venue,e.event_date,e.capacity,e.price,(SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id) AS registrations,(SELECT COUNT(*) FROM registrations r JOIN event_checkins c ON c.registration_id=r.id WHERE r.event_id=e.id) AS checked_in,(SELECT COUNT(*) FROM event_waitlist w WHERE w.event_id=e.id AND w.status=?) AS waiting,(SELECT ROUND(AVG(f.rating),2) FROM event_feedback f WHERE f.event_id=e.id) AS average_rating FROM events e "+where+" ORDER BY e.event_date DESC,e.id DESC LIMIT ? OFFSET ?").all('waiting',
    ...args,
    p.limit,
    p.offset);
    return{
items,
      pagination:{
page:p.page,
        limit:p.limit,
        total,
        totalPages:Math.ceil(total/p.limit)
      }

    }
;

  }

 function logSystemEvent(input={

  }
){
audit(input.eventId==null?null:idOf(input.eventId,
    'eventId'),
    input.actorId==null?null:idOf(input.actorId,
    'actorId'),
    String(input.action||'system.event'),
    String(input.entityType||'system'),
    input.entityId==null?null:idOf(input.entityId,
    'entityId'),
    input.details||{

    }
);

  }

 return Object.freeze({
attendeeList,
    checkIn,
    undoCheckIn,
    joinWaitlist,
    leaveWaitlist,
    promoteNext,
    cancelRegistration,
    waitlistForEvent,
    createAnnouncement,
    announcementsForUser,
    submitFeedback,
    feedbackForEvent,
    eventDashboard,
    auditTrail,
    eventSummary,
    logSystemEvent
  }
);

}

module.exports={
createEventOperations,
  idOf,
  paging
}
;
