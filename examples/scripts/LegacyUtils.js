/**
 * @file LegacyUtils.js
 * @description
 * A collection of utilities in pure JavaScript (ES6+).
 * Demonstrates JSDoc support for JS files.
 */

/**
 * Tax rate constant.
 * @type {number}
 */
const TAX_RATE = 0.20

/**
 * Calculates the total amount including tax.
 * 
 * @param {number} amount Amount before tax
 * @param {string} currency Currency (RUB, USD)
 * @returns {string} Formatted string
 * 
 * @example
 * calculateTotal(100, 'USD') // "120 USD"
 */
function calculateTotal (amount, currency = 'RUB') {
	const total = amount * (1 + TAX_RATE)
	return `${total.toFixed(2)} ${currency}`
}

/**
 * Formats a date into a string.
 * 
 * @param {Date} date Date object
 * @returns {string} String in DD.MM.YYYY format
 */
const formatDate = (date) => {
	return date.toLocaleDateString('en-US')
}

/**
 * Logger class.
 */
class SimpleLogger {
	/**
   * Logs a message.
   * @param {string} message Message text
   */
	log (message) {
		console.log(`[LOG]: ${message}`)
	}
}

module.exports = {
	calculateTotal,
	formatDate,
	SimpleLogger
}
