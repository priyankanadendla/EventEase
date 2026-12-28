const STATES = Object.freeze({ REGISTERED: 'registered', CHECKED_IN: 'checked_in', CANCELLED: 'cancelled' });
function transitionCheckIn(current, action) {
  if (!Object.values(STATES).includes(current)) throw new TypeError('Unknown registration state');
  if (action === 'check_in' && current === STATES.REGISTERED) return { allowed: true, state: STATES.CHECKED_IN };
  if (action === 'cancel' && current === STATES.REGISTERED) return { allowed: true, state: STATES.CANCELLED };
  return { allowed: false, state: current, reason: 'This transition is not allowed.' };
}
module.exports = { STATES, transitionCheckIn };