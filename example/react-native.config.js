const path = require('node:path');

module.exports = {
  dependencies: {
    'react-native-brayant-ad': {
      platforms: {
        android: {
          sourceDir: path.resolve(__dirname, '../android'),
          packageImportPath: 'import com.brayantad.BrayantAdPackage;',
          packageInstance: 'new BrayantAdPackage()',
        },
      },
    },
  },
};
