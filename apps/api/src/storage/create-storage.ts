import type { Config } from '../config.js';
import { LocalStorageService } from './local-storage.service.js';
import { S3StorageService } from './storage.service.js';

export function createStorage(config: Config) {
  const { STORAGE_DIR } = config;
  return STORAGE_DIR
    ? new LocalStorageService({ ...config, STORAGE_DIR })
    : new S3StorageService(config);
}
