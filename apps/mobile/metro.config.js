// The app shares pure TypeScript modules (quick capture parsing) with the web
// app instead of copying them. Dependencies still resolve from this app only.
const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
config.watchFolders = [path.resolve(__dirname, '../web/src')]
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')]
config.resolver.disableHierarchicalLookup = true

module.exports = config
