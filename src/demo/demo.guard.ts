import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { RolesController } from '../roles/roles.controller';
import { UsersController } from '../users/users.controller';

/** Everyone is an administrator in the demo, so users and roles are read-only. */
@Injectable()
export class DemoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const controller = context.getClass<unknown>();
    const isProtected =
      controller === UsersController || controller === RolesController;

    if (isProtected && context.switchToHttp().getRequest().method !== 'GET') {
      throw new ForbiddenException(
        'Users and roles are read-only in the demo.',
      );
    }
    return true;
  }
}
