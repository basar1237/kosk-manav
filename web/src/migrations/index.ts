import * as migration_20261028_080513_initial from './20261028_080513_initial';
import * as migration_20261028_090038_blob_object_key from './20261028_090038_blob_object_key';
import * as migration_20261028_094311_brand_colors from './20261028_094311_brand_colors';
import * as migration_20261028_094845_auto_assign_courier from './20261028_094845_auto_assign_courier';
import * as migration_20261028_104932_market_features from './20261028_104932_market_features';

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
    name: '20261028_094311_brand_colors',
  },
  {
    up: migration_20261028_094845_auto_assign_courier.up,
    down: migration_20261028_094845_auto_assign_courier.down,
    name: '20261028_094845_auto_assign_courier',
  },
  {
    up: migration_20261028_104932_market_features.up,
    down: migration_20261028_104932_market_features.down,
    name: '20261028_104932_market_features'
  },
];
