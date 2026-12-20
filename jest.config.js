module.exports = {
  projects: ['ios', 'android'].map((platform) => {
    const { watchPlugins, passWithNoTests, ...preset } = require(
      'jest-expo/' + platform + '/jest-preset',
    );
    return {
      ...preset,
      displayName: platform,
      setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
    };
  }),
};
