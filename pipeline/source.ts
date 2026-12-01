/** Pinned Open Repair Data release used to build the model (Open Repair Alliance, CC BY-SA 4.0). */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const RAW_DIR = join(PROJECT_ROOT, 'data', 'raw');

export const DATASET_NAME = 'Open Repair Data v0.3 (aggregate to end of July 2026)';
export const DATASET_URL = 'https://github.com/openrepair/data';
export const DATASET_LICENSE = 'CC BY-SA 4.0';

/** Commit of github.com/openrepair/data that the files below were taken from. */
export const DATA_COMMIT = 'd1b2ab5a7b05c96645f5d4afec7951fc912639e1';

export interface SourceFileSpec {
  name: string;
  sha256: string;
  bytes: number;
}

/** Hashes match the Git LFS pointers in the repo at DATA_COMMIT. */
export const SOURCE_FILES: readonly SourceFileSpec[] = [
  {
    name: 'OpenRepairData_v0.3_aggregate_202607_eee.csv',
    sha256: 'c1362071b53405619e1fa89f8a0b6d0c6ebdfec71b6002e3458223654a29a157',
    bytes: 80391622,
  },
  {
    name: 'OpenRepairData_v0.3_aggregate_202607_non-eee.csv',
    sha256: 'e06c3bd161dae48f55d401837c44c25ed48ba46538b6dfd9a8f6b32da27b0008',
    bytes: 35453245,
  },
];

export function mediaUrl(fileName: string): string {
  return `https://media.githubusercontent.com/media/openrepair/data/${DATA_COMMIT}/${fileName}`;
}
