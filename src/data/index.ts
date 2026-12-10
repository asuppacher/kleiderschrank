import { DexieRepository } from './dexieRepository';
import type { Repository } from './repository';

/** The repository instance used by the app. Swap this line to change the storage backend. */
export const repository: Repository = new DexieRepository();
