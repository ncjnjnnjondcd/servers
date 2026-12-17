import { ForbiddenException, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { type AuthUser } from '../auth/decorators/current-user.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CategoryService } from '../category/category.service.js';
import { RecordService } from '../record/record.service.js';
import { JSON_RPC_ERRORS, JsonRpcRequest, JsonRpcResponse } from './rpc.types.js';

@Injectable()
export class RpcService {
  constructor(
    private readonly recordService: RecordService,
    private readonly categoryService: CategoryService,
  ) {}

  async handlePayload(payload: unknown, currentUser: AuthUser): Promise<JsonRpcResponse | JsonRpcResponse[] | null> {
    if (Array.isArray(payload)) {
      if (payload.length === 0) {
        return this.errorResponse(null, JSON_RPC_ERRORS.INVALID_REQUEST, 'Invalid Request');
      }

      const results = await Promise.all(payload.map((item) => this.handleSingle(item, currentUser)));
      const filtered = results.filter((res): res is JsonRpcResponse => res !== null);
      return filtered.length > 0 ? filtered : null;
    }

    return this.handleSingle(payload, currentUser);
  }

  private async handleSingle(raw: unknown, currentUser: AuthUser): Promise<JsonRpcResponse | null> {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return this.errorResponse(null, JSON_RPC_ERRORS.INVALID_REQUEST, 'Invalid Request');
    }

    const req = raw as Partial<JsonRpcRequest>;
    const hasId = Object.prototype.hasOwnProperty.call(req, 'id');
    const id = hasId ? (req.id ?? null) : null;

    if (req.jsonrpc !== '2.0' || typeof req.method !== 'string' || !req.method.trim()) {
      return this.errorResponse(id, JSON_RPC_ERRORS.INVALID_REQUEST, 'Invalid Request');
    }

    const params = req.params && typeof req.params === 'object' && !Array.isArray(req.params) ? req.params : {};

    try {
      const result = await this.dispatch(req.method, params, currentUser);
      if (!hasId) {
        return null;
      }
      return {
        jsonrpc: '2.0',
        result,
        id,
      };
    } catch (error) {
      if (!hasId) {
        return null;
      }
      return this.mapError(id, error);
    }
  }

  private async dispatch(method: string, params: Record<string, unknown>, currentUser: AuthUser): Promise<unknown> {
    switch (method) {
      case 'create_record': {
        if (currentUser.role === Role.AUDITOR) {
          throw new ForbiddenException('Auditors have read-only access');
        }

        const userId =
          typeof params.user_id === 'string' && params.user_id.trim() ? params.user_id.trim() : currentUser.userId;

        if (currentUser.role === Role.USER && userId !== currentUser.userId) {
          throw new NotFoundException(`Користувача з ID ${userId} не знайдено`);
        }

        const categoryId = typeof params.category_id === 'string' ? params.category_id.trim() : '';
        const amount = typeof params.amount === 'number' ? params.amount : Number(params.amount);
        const currencyCode = typeof params.currency_code === 'string' ? params.currency_code.trim() : undefined;

        if (!categoryId || !Number.isFinite(amount) || amount <= 0) {
          throw new RpcInvalidParamsError('Valid category_id and positive amount are required');
        }

        const record = await this.recordService.create(
          {
            user_id: userId,
            category_id: categoryId,
            amount,
            currency_code: currencyCode,
          },
          currentUser.accessToken,
        );

        return {
          record_id: record.id,
          status: 'created',
          record,
        };
      }

      case 'get_record': {
        const id = typeof params.id === 'string' ? params.id.trim() : '';
        if (!id) {
          throw new RpcInvalidParamsError("Parameter 'id' is required");
        }
        const record = await this.recordService.findOne(id);
        if (currentUser.role === Role.USER && record.user_id !== currentUser.userId) {
          throw new NotFoundException(`Запис з ID ${id} не знайдено`);
        }
        return record;
      }

      case 'filter_records': {
        const userId = typeof params.user_id === 'string' ? params.user_id.trim() : undefined;
        const categoryId = typeof params.category_id === 'string' ? params.category_id.trim() : undefined;

        if (!userId && !categoryId) {
          throw new RpcInvalidParamsError("At least one parameter ('user_id' or 'category_id') is required");
        }

        if (currentUser.role === Role.USER) {
          if (userId && userId !== currentUser.userId) {
            throw new NotFoundException(`Користувача з ID ${userId} не знайдено`);
          }
          return this.recordService.findByFilter(currentUser.userId, categoryId);
        }

        return this.recordService.findByFilter(userId, categoryId);
      }

      case 'delete_record': {
        if (currentUser.role === Role.AUDITOR) {
          throw new ForbiddenException('Auditors have read-only access');
        }
        const id = typeof params.id === 'string' ? params.id.trim() : '';
        if (!id) {
          throw new RpcInvalidParamsError("Parameter 'id' is required");
        }
        const record = await this.recordService.findOne(id);
        if (currentUser.role === Role.USER && record.user_id !== currentUser.userId) {
          throw new NotFoundException(`Запис з ID ${id} не знайдено`);
        }
        return this.recordService.remove(id);
      }

      case 'get_categories':
        return this.categoryService.findAll(currentUser);

      case 'create_category': {
        if (currentUser.role === Role.AUDITOR) {
          throw new ForbiddenException('Auditors have read-only access');
        }
        const name = typeof params.name === 'string' ? params.name.trim() : '';
        if (!name) {
          throw new RpcInvalidParamsError("Parameter 'name' is required");
        }
        return this.categoryService.createPersonal({ name }, currentUser.userId);
      }

      default:
        throw new RpcMethodNotFoundError(`Method '${method}' not found`);
    }
  }

  private mapError(id: string | number | null, error: unknown): JsonRpcResponse {
    if (error instanceof RpcMethodNotFoundError) {
      return this.errorResponse(id, JSON_RPC_ERRORS.METHOD_NOT_FOUND, error.message);
    }
    if (error instanceof RpcInvalidParamsError) {
      return this.errorResponse(id, JSON_RPC_ERRORS.INVALID_PARAMS, error.message);
    }
    if (error instanceof ForbiddenException) {
      return this.errorResponse(id, JSON_RPC_ERRORS.INVALID_REQUEST, error.message);
    }
    if (error instanceof HttpException) {
      return this.errorResponse(id, JSON_RPC_ERRORS.INVALID_PARAMS, error.message);
    }
    return this.errorResponse(
      id,
      JSON_RPC_ERRORS.INTERNAL_ERROR,
      error instanceof Error ? error.message : 'Internal error',
    );
  }

  private errorResponse(id: string | number | null, code: number, message: string): JsonRpcResponse {
    return {
      jsonrpc: '2.0',
      error: { code, message },
      id,
    };
  }
}

class RpcMethodNotFoundError extends Error {}
class RpcInvalidParamsError extends Error {}
