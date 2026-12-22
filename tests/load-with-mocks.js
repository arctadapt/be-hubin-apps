const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Load a CommonJS module with explicit test doubles. Unexpected dependencies fail
// immediately rather than opening a database connection or sending a real email.
module.exports = function loadWithMocks(relativePath, mocks) {
  const filename = path.resolve(__dirname, '..', relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const module = { exports: {} };
  const load = vm.runInThisContext('(function(require,module,exports){' + source + '\n})', { filename });
  load(name => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    throw new Error('Unexpected dependency: ' + name);
  }, module, module.exports);
  return module.exports;
};
