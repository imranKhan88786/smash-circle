import { ROLES_KEY } from '../auth/roles.decorator';
import { UserRole } from '../common/user-role.enum';
import { DailyGamesController } from './daily-games.controller';

describe('DailyGamesController', () => {
  it('allows members to list daily games', () => {
    const roles = Reflect.getMetadata(
      ROLES_KEY,
      DailyGamesController.prototype.listDailyGames,
    );

    expect(roles).toEqual([
      UserRole.MEMBER,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);
  });

  it('restricts daily-game changes to admins', () => {
    const roles = Reflect.getMetadata(
      ROLES_KEY,
      DailyGamesController.prototype.createDailyGame,
    );

    expect(roles).toEqual([UserRole.ADMIN, UserRole.SUPER_ADMIN]);
  });
});
