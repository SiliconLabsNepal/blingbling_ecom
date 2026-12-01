const { doubleCsrf } = require('csrf-csrf');
console.log('Exports from doubleCsrf:', Object.keys(doubleCsrf({ getSecret: () => 'secret', getSessionIdentifier: () => '' })));
