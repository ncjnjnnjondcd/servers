import { Metadata } from '@grpc/grpc-js';
import { Observable } from 'rxjs';

export const AUTH_PACKAGE_NAME = 'auth';
export const AUTH_SERVICE_NAME = 'AuthService';

export interface ValidateTokenRequest {
  token: string;
}

export interface ValidateTokenResponse {
  is_valid: boolean;
  user_id: string;
  roles: string[];
}

export interface ValidateUserRequest {
  user_id: string;
}

export interface ValidateUserResponse {
  exists: boolean;
  user_id: string;
  role: string;
  default_currency_id: string;
}

export interface AuthServiceGrpcClient {
  validateToken(request: ValidateTokenRequest, metadata?: Metadata): Observable<ValidateTokenResponse>;
  validateUser(request: ValidateUserRequest, metadata?: Metadata): Observable<ValidateUserResponse>;
}
