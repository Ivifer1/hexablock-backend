import {
  EnvironmentMother,
  EnvironmentTestAPI,
} from '../../support/integration/database/environment-test-api.js';

// Runner regression: the environment must point only to its disposable MongoDB.
describe('Integration runner isolation', () => {
  it('should_use_the_runner_database_and_test_secret_when_storing_an_example', async () => {
    // Arrange
    const database = new EnvironmentTestAPI();
    const example = EnvironmentMother.marker();

    // Act
    const observation = await database.storeAndRead(example);

    // Assert
    expect(observation).toEqual({
      temporaryServer: true,
      isolatedDatabase: true,
      testSigningSecret: true,
      storedName: 'disposable-database-example',
    });
  });
});
