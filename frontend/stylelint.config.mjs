export default {
  extends: ['stylelint-config-standard-vue'],
  ignoreFiles: ['**/node_modules/**', '**/dist/**', '**/coverage/**', 'public/vendor/**'],
  rules: {
    'media-feature-range-notation': 'prefix',
  },
}
