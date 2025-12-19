import fs from 'fs'
import path from 'path'

export class FileReader {
	read (filePath) {
		if (!fs.existsSync(filePath)) {
			throw new Error(`File not found: ${filePath}`)
		}
		return fs.readFileSync(filePath, 'utf-8')
	}
}

export class FileWriter {
	write (filePath, content) {
		const dir = path.dirname(filePath)
		if (!fs.existsSync(dir)) {
			fs.mkdirSync(dir, { recursive: true })
		}
		fs.writeFileSync(filePath, content, 'utf-8')
		console.log(`Documentation generated at: ${filePath}`)
	}
}

export class DirectoryScanner {
	scan (dir, extensions, excludeDirs = [], excludeFiles = []) {
		let results = []
		if (!fs.existsSync(dir)) { return results }
		
		const list = fs.readdirSync(dir)
		list.forEach((file) => {
			const fullPath = path.resolve(dir, file)
			const stat = fs.statSync(fullPath)
			
			if (stat && stat.isDirectory()) {
				if (!excludeDirs.includes(file)) {
					results = results.concat(this.scan(fullPath, extensions, excludeDirs, excludeFiles))
				}
			} else if (extensions.some(ext => file.endsWith(ext))) {
				// Check excludeFiles patterns
				const isExcluded = excludeFiles.some((pattern) => {
					// Simple glob-to-regex conversion for *
					// Escape special regex chars except *
					const escapeRegex = str => str.replace(/([.+^${}()|\[\]\/\\])/g, '\\$1')
					const regexString = '^' + escapeRegex(pattern).replace(/\*/g, '.*') + '$'
					return new RegExp(regexString).test(file)
				})
				
				if (!isExcluded) {
					results.push(fullPath)
				}
			}
		})
		return results
	}
}
