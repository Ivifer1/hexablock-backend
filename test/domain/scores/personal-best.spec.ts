import { PersonalBestTestAPI } from '../../support/scores/personal-best.test-api.js';

describe('UC-010 PersonalBest model behavior', () => {
  // D01
  it('should_record_zero_when_the_player_achieves_their_first_result', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI()
      .givenNoPersonalBest()
      .givenNewResult(0, '2026-11-25T12:00:00.000Z');

    // When (Act)
    api.whenResultIsRecorded();

    // Then (Assert)
    api.thenPersonalBestShouldBe(0, '2026-11-25T12:00:00.000Z');
  });

  // D02
  it('should_update_the_score_and_date_when_the_player_beats_their_personal_best', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI()
      .givenPersonalBest(120, '2026-11-25T12:00:00.000Z')
      .givenNewResult(130, '2026-11-25T12:01:00.000Z');

    // When (Act)
    api.whenResultIsRecorded();

    // Then (Assert)
    api.thenPersonalBestShouldBe(130, '2026-11-25T12:01:00.000Z');
  });

  // D03
  it('should_keep_the_original_date_when_the_player_matches_their_personal_best', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI()
      .givenPersonalBest(120, '2026-11-25T12:00:00.000Z')
      .givenNewResult(120, '2026-11-25T12:01:00.000Z');

    // When (Act)
    api.whenResultIsRecorded();

    // Then (Assert)
    api.thenPersonalBestShouldBe(120, '2026-11-25T12:00:00.000Z');
  });

  // D04
  it('should_keep_the_personal_best_when_the_player_achieves_a_lower_score', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI()
      .givenPersonalBest(120, '2026-11-25T12:00:00.000Z')
      .givenNewResult(80, '2026-11-25T12:01:00.000Z');

    // When (Act)
    api.whenResultIsRecorded();

    // Then (Assert)
    api.thenPersonalBestShouldBe(120, '2026-11-25T12:00:00.000Z');
  });

  it('should_preserve_the_achievement_time_when_input_and_output_dates_are_mutated', () => {
    // Given (Arrange)
    const api = new PersonalBestTestAPI().givenAchievementDate();

    // When (Act)
    api.whenExternalDatesAreChanged();

    // Then (Assert)
    api.thenAchievementTimeShouldBe('2026-11-25T12:00:00.000Z');
  });

  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    'should_reject_an_invalid_score_when_given_%s',
    (value) => {
      // Given (Arrange)
      const api = new PersonalBestTestAPI().givenCandidateScore(value);

      // When (Act)
      api.whenScoreIsCreated();

      // Then (Assert)
      api.thenScoreShouldBeRejected();
    },
  );
});
