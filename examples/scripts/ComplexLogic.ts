/**
 * @file ComplexLogic.ts
 * @description
 * Example TypeScript module with complex business logic.
 * Demonstrates documentation of interfaces, types, and classes.
 */

/**
 * User configuration interface.
 */
interface IUserConfig {
  /** Unique user ID */
  id: number;
  
  /** Username */
  username: string;
  
  /** 
   * Role in the system.
   * Can be admin or user.
   */
  role: 'admin' | 'user';
  
  /** 
   * Display settings.
   * Optional field.
   */
  settings?: Record<string, any>;
}

/**
 * API response interface.
 */
interface IApiResponse<T> {
  /** Response data */
  data: T;
  
  /** Status code */
  status: number;
  
  /** Error message, if any */
  error?: string;
}

/**
 * User manager class.
 * Manages creation and deletion.
 */
class UserManager {
	/**
   * Creates a new user.
   * 
   * @param {IUserConfig} config Configuration
   * @returns {Promise<boolean>} Success status
   */
	async createUser (config: IUserConfig): Promise<boolean> {
		console.log('Creating user', config.username)
		return true
	}
}

/**
 * Utility for config validation.
 * 
 * @param {IUserConfig} config Object to validate
 * @returns {boolean} Validation result
 */
export const validateConfig = (config: IUserConfig): boolean => {
	return config.id > 0 && config.username.length > 0
}
