import { startOfWeek, endOfWeek, addDays as dfAddDays, addWeeks as dfAddWeeks } from 'date-fns';

/**
 * Format a Date object to YYYY-MM-DD
 */
export function formatDate(date) {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get the start date of a week from any given date
 * @param {Date} date
 * @returns {Date}
 */
export function getWeekStart(date) {
  return startOfWeek(date, { weekStartsOn: 1 }); // 1 = Monday
}

/**
 * Get the end date of a week from any given date
 * @param {Date} date
 * @returns {Date}
 */
export function getWeekEnd(date) {
  return endOfWeek(date, { weekStartsOn: 1 }); // Sunday
}

/**
 * Add N days to a date
 * @param {Date} date
 * @param {number} days
 * @returns {Date}
 */
export function addDays(date, days) {
  return dfAddDays(date, days);
}

/**
 * Add N weeks to a date
 * @param {Date} date
 * @param {number} weeks
 * @returns {Date}
 */
export function addWeeks(date, weeks) {
  return dfAddWeeks(date, weeks);
}