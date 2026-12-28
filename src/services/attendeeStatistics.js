function summarizeAttendees(registrations) {
  if (!Array.isArray(registrations)) throw new TypeError('registrations must be an array');
  const uniqueUsers = new Set();
  let valid = 0;
  for (const item of registrations) {
    if (!item || !Number.isSafeInteger(item.user_id) || item.user_id < 1) continue;
    uniqueUsers.add(item.user_id);
    valid += 1;
  }
  return { totalRegistrations: registrations.length, validRegistrations: valid, uniqueAttendees: uniqueUsers.size, duplicateEntries: valid - uniqueUsers.size };
}
module.exports = { summarizeAttendees };