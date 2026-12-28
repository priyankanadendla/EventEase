'use strict';

function badRequest(message,
 field) {

  const error = new Error(message);

  error.status = 400;

  if (field) error.field = field;

  throw error;

}

function dateValue(value, field) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || value.length !== 10 ||
      value[4] !== '-' || value[7] !== '-') {
    badRequest(field + ' must use YYYY-MM-DD format.', field);
  }
  for (let index = 0; index < value.length; index++) {
    if (index === 4 || index === 7) continue;
    if (value[index] < '0' || value[index] > '9') {
      badRequest(field + ' must use YYYY-MM-DD format.', field);
    }
  }
  const parsed = new Date(value + 'T00:00:00.000Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    badRequest(field + ' must be a real calendar date.', field);
  }
  return value;
}

function createEventMetrics(db,
 options = {

}
) {

  const now = options.now || (() => new Date().toISOString());

  function filters(input = {

  }
) {

    const from = dateValue(input.from,
     'from');

    const to = dateValue(input.to,
     'to');

    if (from && to && from > to) badRequest('from must be on or before to.',
     'from');

    return {
 from,
       to
    }
;

  }

  function overview(input = {

  }
) {

    const range = filters(input);

    const clauses = [];

    const params = [];

    if (range.from) {
 clauses.push('e.event_date>=?');
       params.push(range.from);

    }

    if (range.to) {
 clauses.push('e.event_date<=?');
       params.push(range.to);

    }

    const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';

    const totals = db.prepare(
      'SELECT COUNT(*) AS events,' +
      'COALESCE(SUM((SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id)),0) AS registrations,' +
      'COALESCE(SUM((SELECT COUNT(*) FROM registrations r JOIN event_checkins c ON c.registration_id=r.id WHERE r.event_id=e.id)),0) AS checkins,' +
      'COALESCE(SUM(e.price*(SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id)),0) AS grossValue,' +
      'SUM(CASE WHEN e.event_date>=? THEN 1 ELSE 0 END) AS upcoming ' +
      'FROM events e ' + where
    ).get(now().slice(0,
     10),
     ...params);

    const categoryRows = db.prepare(
      'SELECT e.category,COUNT(DISTINCT e.id) AS events,' +
      'COUNT(DISTINCT r.id) AS registrations ' +
      'FROM events e LEFT JOIN registrations r ON r.event_id=e.id ' +
      where + ' GROUP BY e.category COLLATE NOCASE ORDER BY events DESC,e.category'
    ).all(...params);

    const trendRows = db.prepare(
      'SELECT e.event_date AS date,COUNT(DISTINCT e.id) AS events,' +
      'COUNT(DISTINCT r.id) AS registrations ' +
      'FROM events e LEFT JOIN registrations r ON r.event_id=e.id ' +
      where + ' GROUP BY e.event_date ORDER BY e.event_date'
    ).all(...params);

    const topEvents = db.prepare(
      'SELECT e.id,e.title,e.event_date,e.capacity,' +
      '(SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id) AS registrations,' +
      '(SELECT COUNT(*) FROM event_checkins c JOIN registrations r ON r.id=c.registration_id WHERE r.event_id=e.id) AS checkins ' +
      'FROM events e ' + where +
      ' ORDER BY registrations DESC,e.event_date DESC LIMIT 5'
    ).all(...params);

    const registrations = totals.registrations || 0;

    const checkins = totals.checkins || 0;

    return {

      range,

      generatedAt: now(),

      totals: {

        events: totals.events || 0,

        upcoming: totals.upcoming || 0,

        registrations,

        checkins,

        notCheckedIn: registrations - checkins,

        attendanceRate: registrations ? Math.round(checkins / registrations * 10000) / 100 : 0,

        grossValue: Math.round((totals.grossValue || 0) * 100) / 100

      }
,

      categories: categoryRows,

      dailyTrend: trendRows,

      topEvents

    }
;

  }

  function eventDetail(eventValue) {

    const id = Number(eventValue);

    if (!Number.isSafeInteger(id) || id <= 0) badRequest('eventId must be a positive integer.',
     'eventId');

    const event = db.prepare('SELECT * FROM events WHERE id=?').get(id);

    if (!event) {

      const error = new Error('Event not found.');

      error.status = 404;

      throw error;

    }

    const registrations = db.prepare(
      'SELECT COUNT(*) AS total FROM registrations WHERE event_id=?'
    ).get(id).total;

    const checkedIn = db.prepare(
      'SELECT COUNT(*) AS total FROM event_checkins c JOIN registrations r ON r.id=c.registration_id WHERE r.event_id=?'
    ).get(id).total;

    const feedback = db.prepare(
      'SELECT COUNT(*) AS responses,ROUND(AVG(rating),2) AS average,MIN(rating) AS lowest,MAX(rating) AS highest FROM event_feedback WHERE event_id=?'
    ).get(id);

    const sessions = db.prepare(
      'SELECT COUNT(*) AS total FROM event_sessions WHERE event_id=?'
    ).get(id).total;

    const sessionBookings = db.prepare(
      'SELECT COUNT(*) AS total FROM session_bookings b JOIN event_sessions s ON s.id=b.session_id WHERE s.event_id=?'
    ).get(id).total;

    return {

      event: {
 id:event.id,
        title:event.title,
        category:event.category,
        event_date:event.event_date,
        capacity:event.capacity,
        price:event.price
      }
,

      registrations: {
 total:registrations,
         fillRate:event.capacity?Math.round(registrations/event.capacity*10000)/100:0
      }
,

      attendance: {
 checkedIn,
         notCheckedIn:registrations-checkedIn
      }
,

      feedback,

      sessions: {
 total:sessions,
         bookings:sessionBookings
      }

    }
;

  }

  return Object.freeze({
 overview,
     eventDetail,
     filters
  }
);

}

module.exports = {
 createEventMetrics,
   dateValue
}
;
