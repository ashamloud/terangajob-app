/**
 * Script de synchronisation de version.
 * Lancé automatiquement par npm à chaque `npm version patch/minor/major`
 * Copie la version de package.json -> app.json
 */
const fs = require('fs');
const path = require('path');

const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
const newVersion = packageJson.version;

const appJsonPath = path.join(__dirname, '../app.json');
const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));

const oldVersion = appJson.expo.version;
appJson.expo.version = newVersion;

fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n');

console.log(`✅ app.json synchronisé : ${oldVersion} → ${newVersion}`);
