# FullFeatureComponent

This component demonstrates all capabilities of the documentation generator.<br>It includes typed props, events, slots, and public methods.<br>Used for testing the documentation parser.

**Example:**
```vue
<FullFeatureComponent
title="Title"
:active="true"
>
<template #icon>ICON</template>
</FullFeatureComponent>
```
---

## Props

Interface for component props.
Used in defineProps.

| Name | Type | Description | Default |
| :--- | :--- | :--- | :--- |
| `title` | `string` | Main title of the component.<br>Required field. | - |
| `description?` | `string` | Additional description.<br>Can be empty. | - |
| `isActive?` | `boolean` | Active flag.<br>Affects visual display. | `false` |
| `count?` | `number` | Number of items.<br>Must be greater than zero. | `10` |
| `mode?` | `'list' \| 'grid'` | Display type.<br>'list' or 'grid'. | `'list'` |

## Events

Interface for component events.
Used in defineEmits.

| Name | Type | Description |
| :--- | :--- | :--- |
| `click` | `(id: number) => void` | Event when an item is clicked.<br>Returns item ID. |
| `update:modelValue` | `(value: string) => void` | Event when value changes.<br>Returns new value. |
| `close` | `() => void` | Close event. |

## Logic & Methods

### /**...



**Example:**
```vue
<FullFeatureComponent
title="Title"
:active="true"
>
<template #icon>ICON</template>
</FullFeatureComponent>
```
> `/**`

---

### handleClick

Internal click handler method.<br>Should not be in public API unless exported,<br>but appears in Logic section.

- **@param**: {number} id Identifier
> `const handleClick = (id: number) => {`

---

