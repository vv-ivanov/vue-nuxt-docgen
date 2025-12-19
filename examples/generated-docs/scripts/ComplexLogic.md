# ComplexLogic

Example TypeScript module with complex business logic.<br>Demonstrates documentation of interfaces, types, and classes.

---

## Logic & Methods

### UserManager

User manager class.<br>Manages creation and deletion.

> `class UserManager {`

---

### async createUser (co...

Creates a new user.

- **@param**: {IUserConfig} config Configuration
- **@returns**: {Promise<boolean>} Success status
> `async createUser (config: IUserConfig): Promise<boolean> {`

---

### validateConfig

Utility for config validation.

- **@param**: {IUserConfig} config Object to validate
- **@returns**: {boolean} Validation result
> `export const validateConfig = (config: IUserConfig): boolean => {`

---

## Types

### IUserConfig

User configuration interface.

| Property | Type | Description |
| :--- | :--- | :--- |
| `id` | `number` | Unique user ID |
| `username` | `string` | Username |
| `role` | `'admin' \| 'user'` | Role in the system.<br>Can be admin or user. |
| `settings?` | `Record<string, any>` | Display settings.<br>Optional field. |

---

### IApiResponse

API response interface.

| Property | Type | Description |
| :--- | :--- | :--- |
| `data` | `T` | Response data |
| `status` | `number` | Status code |
| `error?` | `string` | Error message, if any |

---

