# LegacyUtils

A collection of utilities in pure JavaScript (ES6+).<br>Demonstrates JSDoc support for JS files.

---

## Logic & Methods

### TAX_RATE

Tax rate constant.

- **@type**: {number}
> `const TAX_RATE = 0.20`

---

### calculateTotal

Calculates the total amount including tax.

- **@param**: {number} amount Amount before tax
- **@param**: {string} currency Currency (RUB, USD)
- **@returns**: {string} Formatted string
**Example:**
```vue
calculateTotal(100, 'USD') // "120 USD"
```
> `function calculateTotal (amount, currency = 'RUB') {`

---

### formatDate

Formats a date into a string.

- **@param**: {Date} date Date object
- **@returns**: {string} String in DD.MM.YYYY format
> `const formatDate = (date) => {`

---

### SimpleLogger

Logger class.

> `class SimpleLogger {`

---

### log (message) {...

Logs a message.

- **@param**: {string} message Message text
> `log (message) {`

---

