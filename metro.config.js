// metro.config.js
// 앱 번들러(Metro) 설정. functions 폴더(서버 코드)는 앱에 들어가지 않으니 Metro가 보지 않게 막아요.
// (안 막으면 Metro가 functions/node_modules까지 감시해서 설치가 EPERM으로 실패해요)
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const functionsDir = new RegExp(`^${escape(path.resolve(__dirname, "functions"))}[\\\\/].*`);

const existing = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
  functionsDir,
];

module.exports = config;
