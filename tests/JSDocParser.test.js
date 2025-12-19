import { describe, it, expect } from 'vitest'
import { JSDocParser } from '../src/parser.js'

describe('JSDocParser', () => {
	it('should parse simple description', () => {
		// Simulating content inside /** ... */
		const raw = `
			 * Hello world
		`
		const result = JSDocParser.parse(raw)
		expect(result.description).toBe('Hello world')
	})

	it('should parse tags', () => {
		const raw = `
			 * @displayName MyComponent
			 * @author John Doe
		`
		const result = JSDocParser.parse(raw)
		expect(result.tags).toHaveLength(2)
		expect(result.tags[0]).toEqual({ name: 'displayName', content: 'MyComponent' })
		expect(result.tags[1]).toEqual({ name: 'author', content: 'John Doe' })
	})

	it('should handle multiline tags', () => {
		const raw = `
			 * @description
			 * This is a long
			 * description.
		`
		const result = JSDocParser.parse(raw)
		expect(result.tags[0].content).toBe('This is a long\ndescription.')
	})
})
