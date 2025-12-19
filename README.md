# Simple Vue DocGen

[Русская версия](README.ru.md)

A simple, zero-dependency documentation generator for **Vue 3, Nuxt, and TypeScript** projects. It parses JSDoc comments, Vue component metadata (props, slots, emits), and generates Markdown files.

## Code as Documentation

This tool is designed around the **Code as Documentation** paradigm. Instead of maintaining separate wiki pages that become outdated, you write documentation directly in your code.

-   **Single Source of Truth:** Your code _is_ the documentation.
-   **Nuxt Ready:** Perfect for documenting Nuxt 3 layers, modules, and components.
-   **Maintainable:** Updates to code immediately reflect in the generated docs.

## Features

-   **Vue 3 Support:** Parses `defineProps`, `defineEmits`, `slots`, and component descriptions.
-   **TypeScript Support:** Parses interfaces, types, and generic JSDoc blocks.
-   **Zero Dependencies:** Built using standard Node.js libraries (`fs`, `path`).
-   **Batch Processing:** Can scan multiple directories and replicate the structure in the output folder.
-   **Configurable:** Supports exclusion patterns and custom input/output directories.

## Installation

```bash
npm install vue-nuxt-docgen --save-dev
```

## Usage

### 1. CLI Usage

**Single File:**

```bash
npx vue-nuxt-docgen src/components/MyComponent.vue docs/MyComponent.md
```

**Batch Mode (Default Config):**
Run in the root of your project where `docgen.config.js` is located:

```bash
npx vue-nuxt-docgen
```

**Batch Mode (Custom Config):**

```bash
npx vue-nuxt-docgen my-docgen-config.js
```

### 2. Configuration (`docgen.config.js`)

Create a `docgen.config.js` file in your project root:

```javascript
export default {
	// Directories to scan (array or string)
	inputDir: ["src/components", "src/core"],

	// Output directory for markdown files
	outputDir: "docs/codebase",

	// File extensions to parse
	extensions: [".vue", ".ts", ".js"],

	// Directories to ignore during scan
	excludeDir: ["node_modules", ".git", "dist"],

	// File patterns to exclude (supports simple wildcards *)
	excludeFiles: ["*.test.ts", "*.spec.ts", "*.stories.ts"],
};
```

## Documentation Guide

[Полное руководство на русском языке](README.ru.md)

### Supported Tags

The generator parses standard JSDoc tags. Special rendering is applied to the following:

| Tag                 | Context   | Description                                                   |
| :------------------ | :-------- | :------------------------------------------------------------ |
| `@displayName`      | Component | Sets the document title (overrides filename).                 |
| `@description`      | Any       | Main description. Can be implicit (text without tag).         |
| `@example`          | Any       | Renders a formatted code block.                               |
| `@default`          | Props     | Specifies the default value in the Props table.               |
| `@slot`             | Template  | Describes a slot (use in HTML comments `<!-- @slot ... -->`). |
| `@author`           | Any       | Renders author information.                                   |
| `@file` / `@module` | File      | Sets the document title for non-Vue files.                    |

Any other tags (e.g., `@version`, `@deprecated`, `@since`) are listed in a generic "Tags" section.

### Examples

Check the `examples/` folder for complete usage scenarios:

| Source File                                                              | Generated Documentation                                                               | Description                                    |
| :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------ | :--------------------------------------------- |
| [FullFeatureComponent.vue](examples/components/FullFeatureComponent.vue) | [FullFeatureComponent.md](examples/generated-docs/components/FullFeatureComponent.md) | Vue component with Props, Events, Slots.       |
| [ComplexLogic.ts](examples/scripts/ComplexLogic.ts)                      | [ComplexLogic.md](examples/generated-docs/scripts/ComplexLogic.md)                    | TypeScript module with Interfaces and Classes. |

To run the example generation locally:

```bash
npm run example
```

This will generate documentation in `examples/generated-docs/`.

### Writing Component Documentation

**Script Section:**
Use JSDoc comments for the component itself and its props/emits.

```vue
<script setup lang="ts">
/**
 * @displayName MyButton
 * @description A primary button component with various styles.
 * @author John Doe
 */
interface Props {
	/**
	 * The text to display inside the button.
	 * @default 'Submit'
	 */
	label?: string;
}

defineProps<Props>();
</script>
```

**Template Section:**
Document slots using HTML comments immediately before the `<slot>` tag.

```vue
<template>
	<button>
		<!-- @slot Icon to display before text -->
		<slot name="icon"></slot>
	</button>
</template>
```

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a new Pull Request
