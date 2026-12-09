export class AuthLimitsMother {
  static credentials(username = 'limited_player', password = 'correct-horse') {
    return { username, password };
  }

  static distinctPlayer(index: number) {
    return this.credentials(`limited_${index}`);
  }
}
