#!/usr/bin/env node
const fs = require('fs')
const path = require('path')

// Use the built CJS version
const libPath = path.resolve(__dirname, '../dist/index.cjs')

if (!fs.existsSync(libPath)) {
	console.error('Library not built! Please run "npm run build" first.')
	process.exit(1)
}

const { 
	FileReader, UniversalParser, MarkdownFormatter, FileWriter, 
	DocGenerator, DirectoryScanner, BatchDocGenerator 
} = require(libPath)

// --- Composition Root ---

const reader = new FileReader()
const parser = new UniversalParser()
const formatter = new MarkdownFormatter()
const writer = new FileWriter()

const generator = new DocGenerator(reader, parser, formatter, writer)
const scanner = new DirectoryScanner()
const batchGenerator = new BatchDocGenerator(generator, scanner)

// CLI Args
const args = process.argv.slice(2)

async function main () {
	try {
		// 1. Config Mode
		if (args.length === 1 && args[0].endsWith('.js') && args[0].includes('config')) {
			const configPath = path.resolve(process.cwd(), args[0])
			if (fs.existsSync(configPath)) {
				console.log(`Using config: ${configPath}`)
				const configModule = await import('file://' + configPath)
				const config = configModule.default || configModule
				batchGenerator.run(config)
			} else {
				console.error('Config file not found:', configPath)
				process.exit(1)
			}
		} else if (args.length === 0 && fs.existsSync(path.resolve(process.cwd(), 'docgen.config.js'))) { // 2. Default Config Mode (no args)
			console.log('Using default config: docgen.config.js')
			const configPath = path.resolve(process.cwd(), 'docgen.config.js')
			const configModule = await import('file://' + configPath)
			const config = configModule.default || configModule
			batchGenerator.run(config)
		} else if (args.length > 0) { // 3. Single File Mode
			const INPUT_FILE = path.resolve(process.cwd(), args[0])
			const OUTPUT_FILE = args[1] ? path.resolve(process.cwd(), args[1]) : INPUT_FILE.replace(/\.(vue|ts|js)$/, '.md')
			
			if (!fs.existsSync(INPUT_FILE)) {
				console.error(`Input file not found: ${INPUT_FILE}`)
				process.exit(1)
			}

			generator.generate(INPUT_FILE, OUTPUT_FILE)
		} else { // 4. Help
			console.log('Usage:')
			console.log('  Single file: simple-doc-gen <input_file> [output_file]')
			console.log('  Batch mode:  simple-doc-gen [config_file.js]')
			console.log('               (defaults to docgen.config.js if no args provided)')
		}
	} catch (err) {
		console.error('Error:', err)
		process.exit(1)
	}
}

main()
