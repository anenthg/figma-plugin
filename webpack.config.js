const path = require('path');

module.exports = {
  mode: 'production',
  entry: './code.ts',
  output: {
    filename: 'code.js',
    path: path.resolve(__dirname),
  },
  resolve: {
    extensions: ['.ts', '.js'],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
      {
        test: /\.md$/,
        use: 'raw-loader',
      },
    ],
  },
  plugins: [
    {
      apply: (compiler) => {
        compiler.hooks.emit.tap('FigmaPluginPolyfill', (compilation) => {
          const assets = compilation.assets;
          const codeJs = assets['code.js'];
          const originalSource = codeJs.source();
          // Add polyfill at the beginning to define exports and module in global scope
          const polyfilledSource = `var exports = {}; var module = { exports: exports }; ${originalSource}`;
          compilation.assets['code.js'] = {
            source: () => polyfilledSource,
            size: () => polyfilledSource.length,
          };
        });
      },
    },
  ],
  optimization: {
    minimize: false,
  },
};

