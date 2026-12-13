import { ErrorCode } from '../../../src/domain/shared/error-code.js';
import { Role } from '../../../src/domain/user/role.js';
import { AuthTestAPI } from '../../support/auth/auth.test-api.js';

describe('UC-001..003 Auth use cases', () => {
  describe('RegisterUseCase (UC-001)', () => {
    it('should_register_player_hash_password_and_issue_token_when_username_is_available', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI().givenCredentials(
        'alice_01',
        'secret_pass_1',
      );

      // When (Act)
      await api.whenUserRegisters();

      // Then (Assert)
      api
        .thenAuthShouldSucceedFor('alice_01', Role.Player)
        .thenStoredPasswordHashShouldBe('hashed:secret_pass_1')
        .thenStoredUserCountShouldBe(1);
    });

    it('should_reject_registration_without_issuing_token_when_username_is_already_taken', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI()
        .givenRegisteredUser('user-existing', 'alice_01', 'original_pass')
        .givenCredentials('alice_01', 'another_pass_1');

      // When (Act)
      await api.whenUserRegisters();

      // Then (Assert)
      api
        .thenErrorCodeShouldBe(ErrorCode.UsernameTaken)
        .thenNoTokenShouldBeIssued()
        .thenStoredUserCountShouldBe(1);
    });

    it('should_reject_registration_when_concurrent_save_reports_duplicate_username', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI()
        .givenCredentials('race_user', 'secret_pass_1')
        .givenConcurrentDuplicateOnSave();

      // When (Act)
      await api.whenUserRegisters();

      // Then (Assert)
      api
        .thenErrorCodeShouldBe(ErrorCode.UsernameTaken)
        .thenNoTokenShouldBeIssued()
        .thenStoredUserCountShouldBe(0);
    });
  });

  describe('LoginUseCase (UC-002)', () => {
    it('should_sign_in_and_issue_token_when_credentials_match_registered_user', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI()
        .givenRegisteredUser('user-42', 'leo_player', 'correct_pass_1')
        .givenCredentials('leo_player', 'correct_pass_1');

      // When (Act)
      await api.whenUserLogsIn();

      // Then (Assert)
      api.thenAuthShouldSucceedFor('leo_player', Role.Player);
    });

    it('should_reject_login_without_issuing_token_when_password_is_incorrect', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI()
        .givenRegisteredUser('user-42', 'leo_player', 'correct_pass_1')
        .givenCredentials('leo_player', 'wrong_password');

      // When (Act)
      await api.whenUserLogsIn();

      // Then (Assert)
      api
        .thenErrorCodeShouldBe(ErrorCode.InvalidCredentials)
        .thenNoTokenShouldBeIssued();
    });

    it('should_reject_login_and_run_constant_time_hash_when_username_is_unknown', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI().givenCredentials(
        'unknown_user',
        'some_password',
      );

      // When (Act)
      await api.whenUserLogsIn();

      // Then (Assert)
      api
        .thenErrorCodeShouldBe(ErrorCode.InvalidCredentials)
        .thenConstantTimeHashShouldHaveRun()
        .thenNoTokenShouldBeIssued();
    });
  });

  describe('GetCurrentUserUseCase (UC-003)', () => {
    it('should_return_stored_user_when_authenticated_user_exists', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI()
        .givenRegisteredUser(
          'admin-1',
          'root_admin',
          'admin_secret_1',
          Role.Admin,
        )
        .givenAuthenticatedUserId('admin-1');

      // When (Act)
      await api.whenCurrentUserIsLoaded();

      // Then (Assert)
      api.thenCurrentUserShouldBe('admin-1', 'root_admin', Role.Admin);
    });

    it('should_reject_with_authentication_required_when_user_no_longer_exists', async () => {
      // Given (Arrange)
      const api = new AuthTestAPI().givenAuthenticatedUserId('deleted-user');

      // When (Act)
      await api.whenCurrentUserIsLoaded();

      // Then (Assert)
      api.thenErrorCodeShouldBe(ErrorCode.AuthenticationRequired);
    });
  });
});
