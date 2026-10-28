import * as migration_20261028_080513_initial from './20261028_080513_initial';

export const migrations = [
  {
    up: migration_20261028_080513_initial.up,
    down: migration_20261028_080513_initial.down,
    name: '20261028_080513_initial'
  },
];
