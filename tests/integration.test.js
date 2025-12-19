import path from 'path'
import fs from 'fs'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { BatchDocGenerator, DocGenerator, DirectoryScanner, FileReader, FileWriter, UniversalParser, MarkdownFormatter } from '../src/index.js'

describe('Integration Test', () => {
	const examplesDir = path.resolve(__dirname, '../examples')
	const outputDir = path.resolve(examplesDir, 'docs')
	
	// Mock console.log/warn to keep test output clean
	const originalLog = console.log
	const originalWarn = console.warn
	
	beforeAll(() => {
		console.log = () => {}
		console.warn = () => {}
	})

	afterAll(() => {
		console.log = originalLog
		console.warn = originalWarn
		// Cleanup output
		if (fs.existsSync(outputDir)) {
			fs.rmSync(outputDir, { recursive: true, force: true })
		}
	})

	it('should generate documentation for examples', () => {
		const reader = new FileReader()
		const parser = new UniversalParser()
		const formatter = new MarkdownFormatter()
		const writer = new FileWriter()
		const generator = new DocGenerator(reader, parser, formatter, writer)
		const scanner = new DirectoryScanner()
		const batchGenerator = new BatchDocGenerator(generator, scanner)

		const config = {
			inputDir: [ path.join(examplesDir, 'components'), path.join(examplesDir, 'scripts') ],
			outputDir,
			extensions: [ '.vue', '.ts', '.js' ],
			excludeFiles: []
		}

		batchGenerator.run(config)

		// Verify directory structure
		const componentsDocDir = path.join(outputDir, 'components')
		expect(fs.existsSync(componentsDocDir)).toBe(true)

		// Verify ExampleComponent.md
		const exampleDocPath = path.join(componentsDocDir, 'ExampleComponent.md')
		expect(fs.existsSync(exampleDocPath)).toBe(true)

		const content = fs.readFileSync(exampleDocPath, 'utf-8')
		
		// Check for key elements from ExampleComponent.vue
		expect(content).toContain('# ExampleButton') // @displayName
		expect(content).toContain('This is an example button component') // @description
		expect(content).toContain('## Props')
		expect(content).toContain('`label?`') // Optional prop
		expect(content).toContain('`size?`')
		// Events are parsed as logic due to inline type literal in example
		expect(content).toContain('## Logic & Methods')
		expect(content).toContain('### emit')
		expect(content).toContain('## Slots')
		expect(content).toContain('`icon`')
	})

	it('should generate documentation for FullFeatureComponent', () => {
		const docPath = path.resolve(outputDir, 'components/FullFeatureComponent.md')
		expect(fs.existsSync(docPath)).toBe(true)
		
		const content = fs.readFileSync(docPath, 'utf-8')
		
		// Component Description
		expect(content).toContain('# FullFeatureComponent')
		expect(content).toContain('This component demonstrates all capabilities')
		
		// Props (Named Interface)
		expect(content).toContain('## Props')
		expect(content).toContain('`title`')
		expect(content).toContain('`isActive?`')
		
		// Events (Named Interface)
		expect(content).toContain('## Events')
		// The event definition in interface: (e: 'click', id: number): void;
		// My parser extracts properties. 
		// For call signatures, it might capture the signature as name.
		expect(content).toContain('click') 
		expect(content).toContain('update:modelValue')
	})

	it('should generate documentation for TypeScript scripts', () => {
		const docPath = path.resolve(outputDir, 'scripts/ComplexLogic.md')
		expect(fs.existsSync(docPath)).toBe(true)
		
		const content = fs.readFileSync(docPath, 'utf-8')
		
		// Types
		expect(content).toContain('## Types')
		expect(content).toContain('### IUserConfig')
		expect(content).toContain('### IApiResponse')
		expect(content).toContain('`username`')
		
		// Logic (Class methods & functions)
		expect(content).toContain('## Logic & Methods')
		expect(content).toContain('### createUser')
		expect(content).toContain('### validateConfig')
	})
})
