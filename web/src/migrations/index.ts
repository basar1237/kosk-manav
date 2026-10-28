import * as migration_20261028_080513_initial from './20261028_080513_initial';
import * as migration_20261028_090038_blob_object_key from './20261028_090038_blob_object_key';
import * as migration_20261028_094311_brand_colors from './20261028_094311_brand_colors';

export const migrations = [
  {
    up: migration_20261028_080513_initial.up,
    down: migration_20261028_080513_initial.down,
    name: '20261028_080513_initial',
  },
  {
    up: migration_20261028_090038_blob_object_key.up,
    down: migration_20261028_090038_blob_object_key.down,
    name: '20261028_090038_blob_object_key',
  },
  {
    up: migration_20261028_094311_brand_colors.up,
    down: migration_20261028_094311_brand_colors.down,
    name: '20261028_094311_brand_colors'
  },
];
