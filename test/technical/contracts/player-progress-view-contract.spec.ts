import { PlayerProgressTestAPI } from '../../support/progress/player-progress.test-api.js';

describe('Player progress view contract (technical)', () => {
  it('should_keep_the_view_fields_when_progress_is_returned', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSavedProgressForTwoGames()
      .givenPlayerRequestsScoreGameProgress();

    // When (Act)
    await api.whenProgressIsRead();

    // Then (Assert)
    api
      .thenReturnedProgressShouldMatchViewContract()
      .thenReadingShouldNotChangeProgress();
  });

  it('should_keep_the_view_fields_when_progress_is_listed', async () => {
    // Given (Arrange)
    const api = new PlayerProgressTestAPI()
      .givenSavedProgressForTwoGames()
      .givenPlayerRequestsScoreGameProgress();

    // When (Act)
    await api.whenProgressIsListed();

    // Then (Assert)
    api
      .thenListedProgressShouldMatchViewContract()
      .thenReadingShouldNotChangeProgress();
  });
});
