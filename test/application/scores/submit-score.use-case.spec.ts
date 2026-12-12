import { SubmitScoreTestAPI } from '../../support/scores/submit-score.test-api.js';

describe('Submit score business rules', () => {
  // A09
  it('should_return_the_confirmed_record_when_a_game_result_is_submitted', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenGameResult(130)
      .givenConfirmedPreviousRecord(170, '2026-11-25T12:00:00.000Z');

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api
      .thenScoreShouldBeSubmitted(130)
      .thenPreviousRecordShouldBe(170, '2026-11-25T12:00:00.000Z');
  });

  // A09
  it('should_return_the_confirmed_record_when_a_valid_level_result_is_submitted', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenLevelResult(130)
      .givenConfirmedPreviousRecord(170, '2026-11-25T12:00:00.000Z');

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api
      .thenScoreShouldBeSubmitted(130)
      .thenPreviousRecordShouldBe(170, '2026-11-25T12:00:00.000Z');
  });

  // A09
  it('should_report_a_new_record_when_the_confirmation_marks_an_improvement', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenGameResult(130)
      .givenConfirmedNewRecord(130, '2026-11-25T12:01:00.000Z');

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api
      .thenScoreShouldBeSubmitted(130)
      .thenNewRecordShouldBe(130, '2026-11-25T12:01:00.000Z');
  });

  // A10
  it('should_reject_the_score_when_a_global_game_receives_a_level', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenGameResult(130)
      .givenALevelIsSuppliedForTheGlobalGame();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api.thenInvalidLevelScopeShouldBeRejected().thenNoScoreShouldBeRecorded();
  });

  // A10
  it('should_reject_the_score_when_a_level_game_has_no_level', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenLevelResult(130)
      .givenTheLevelIsNotSupplied();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api.thenInvalidLevelScopeShouldBeRejected().thenNoScoreShouldBeRecorded();
  });

  // A10
  it('should_reject_the_score_when_the_level_does_not_exist', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenLevelResult(130)
      .givenTheLevelDoesNotExist();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api.thenInvalidLevelScopeShouldBeRejected().thenNoScoreShouldBeRecorded();
  });

  // A10
  it('should_reject_the_score_when_the_level_belongs_to_another_game', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenLevelResult(130)
      .givenTheLevelBelongsToAnotherGame();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api.thenInvalidLevelScopeShouldBeRejected().thenNoScoreShouldBeRecorded();
  });

  // A10
  it('should_reject_the_score_when_the_game_is_unregistered', async () => {
    // Given (Arrange)
    const api = new SubmitScoreTestAPI()
      .givenGameResult(130)
      .givenTheGameIsUnregistered();

    // When (Act)
    await api.whenScoreIsSubmitted();

    // Then (Assert)
    api.thenUnknownGameShouldBeRejected().thenNoScoreShouldBeRecorded();
  });
});
