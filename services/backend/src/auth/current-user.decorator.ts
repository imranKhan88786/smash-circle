import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { SafeUser } from './auth.types';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<{ user?: SafeUser }>();
    return req.user;
  },
);
