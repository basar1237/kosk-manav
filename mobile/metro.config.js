// Metro: web projesindeki ortak saf-TS kodu (web/src/shared) doğrudan bundle'a dahil edilir.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, '../web/src/shared');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), sharedRoot];
// Ortak klasör dışarıda olduğu için modüller her zaman mobil node_modules'tan çözülsün
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];

module.exports = config;
