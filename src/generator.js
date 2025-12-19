import path from 'path'
import fs from 'fs'

export class DocGenerator {
	constructor (reader, parser, formatter, writer) {
		this.reader = reader
		this.parser = parser
		this.formatter = formatter
		this.writer = writer
	}

	generate (inputPath, outputPath) {
		try {
			const content = this.reader.read(inputPath)
			const parsedData = this.parser.parse(content, inputPath)
			
			if (!parsedData || parsedData.length === 0) {
				return
			}

			const formattedContent = this.formatter.format(parsedData, { path: inputPath })
			this.writer.write(outputPath, formattedContent)
		} catch (error) {
			console.error(`Generation failed for ${inputPath}:`, error.message)
		}
	}
}

export class BatchDocGenerator {
	constructor (generator, scanner) {
		this.generator = generator
		this.scanner = scanner
	}

	run (config) {
		const inputDirs = Array.isArray(config.inputDir) ? config.inputDir : [ config.inputDir ]
		const outputDir = path.resolve(process.cwd(), config.outputDir)
		const extensions = config.extensions || [ '.vue', '.ts', '.js' ]
		const excludeDirs = config.excludeDir || config.exclude || [ 'node_modules', '.git', 'dist' ]
		const excludeFiles = config.excludeFiles || []

		console.log('Starting batch generation...')
		console.log(`Output: ${outputDir}`)

		inputDirs.forEach((dirRaw) => {
			const inputDir = path.resolve(process.cwd(), dirRaw)
			
			if (!fs.existsSync(inputDir)) {
				console.warn(`Input directory not found: ${inputDir}`)
				return
			}

			console.log(`Scanning: ${inputDir}`)
			const files = this.scanner.scan(inputDir, extensions, excludeDirs, excludeFiles)
			console.log(`Found ${files.length} files in ${dirRaw}.`)

			// Use the directory name as the root for output to preserve separation
			const inputDirName = path.basename(inputDir)

			files.forEach((file) => {
				const relativePath = path.relative(inputDir, file)
				const parsedPath = path.parse(relativePath)
				// Preserve structure but change extension to .md
				const newRelativePath = path.join(parsedPath.dir, parsedPath.name + '.md')
				// Add inputDirName to path
				const outputPath = path.join(outputDir, inputDirName, newRelativePath)
				
				this.generator.generate(file, outputPath)
			})
		})
		
		console.log('Batch generation completed.')
	}
}
